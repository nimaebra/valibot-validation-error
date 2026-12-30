import * as v from 'valibot';
import {
  createFormatter,
  fromResult,
  toFieldErrors,
  toFirstFieldError,
  toFlat,
  toNestedErrors,
} from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';
import { toProblemDetails } from 'valibot-validation-error/http';
import { getLocalePreset } from 'valibot-validation-error/i18n';
import type { WorkerEvalRequest, WorkerEvalResponse } from './types';

function parseRedactPaths(raw: string): string[] | undefined {
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

function compileSchema(code: string): v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>> {
  const trimmed = code.trim();
  const body = /\breturn\b/.test(trimmed) ? trimmed : `return (\n${trimmed}\n);`;
  // Intentionally sandboxed inside a dedicated Web Worker with a main-thread timeout watchdog.
  const factory = new Function('v', `"use strict";\n${body}`);
  const schema: unknown = factory(v);
  if (!schema || typeof schema !== 'object' || !('~standard' in schema)) {
    throw new Error('Schema code must return a valid Valibot v1 schema (e.g. v.object({ ... })).');
  }
  return schema as v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
}

function safeJsonClone(value: unknown): unknown {
  try {
    return JSON.parse(
      JSON.stringify(value, (_key, val: unknown) => {
        if (typeof val === 'bigint') return `${val.toString()}n`;
        if (typeof val === 'function') return `[Function: ${val.name || 'anonymous'}]`;
        if (val instanceof RegExp) return val.toString();
        if (typeof val === 'symbol') return val.toString();
        return val;
      }),
    );
  } catch {
    return '[Unserializable]';
  }
}

self.onmessage = (event: MessageEvent<WorkerEvalRequest>) => {
  const { id, schemaCode, inputJson, options } = event.data;
  const started = performance.now();

  let schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
  try {
    schema = compileSchema(schemaCode);
  } catch (err) {
    const res: WorkerEvalResponse = {
      id,
      ok: false,
      stage: 'schema',
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(res);
    return;
  }

  let parsedInput: unknown;
  try {
    parsedInput = JSON.parse(inputJson);
  } catch (err) {
    const res: WorkerEvalResponse = {
      id,
      ok: false,
      stage: 'json',
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(res);
    return;
  }

  try {
    const result = v.safeParse(schema, parsedInput);
    const durationMs = Math.round((performance.now() - started) * 100) / 100;

    if (result.success) {
      const res: WorkerEvalResponse = {
        id,
        ok: true,
        valid: true,
        issueCount: 0,
        durationMs,
        parsedOutput: JSON.stringify(safeJsonClone(result.output), null, 2),
        formattedString: '',
        fieldErrors: {},
        firstFieldError: {},
        flatErrors: { root: [], nested: {} },
        errorJson: {},
        valibotSummary: '',
        valibotFlatten: {},
        nestedErrors: {},
        problemDetails: {},
        cliAnsi: '',
        rawIssues: [],
      };
      self.postMessage(res);
      return;
    }

    const redactPaths = parseRedactPaths(options.redactPathsText);
    const localePreset = getLocalePreset(options.locale);
    const sharedOpts = {
      ...localePreset,
      prefix:
        options.prefix === ''
          ? options.locale === 'en'
            ? null
            : localePreset.prefix
          : options.prefix,
      pathFormat: options.pathFormat,
      includePath: options.includePath,
      includeReceived: options.includeReceived,
      redactPaths,
      unionStrategy: options.unionStrategy,
      capitalize: options.capitalize,
      deduplicate: options.deduplicate,
      maxIssuesInMessage: options.maxIssuesInMessage,
    };

    const fmt = createFormatter(sharedOpts);
    const err = fmt.fromResult(result) ?? fromResult(result, sharedOpts);
    const problemDetails = toProblemDetails(result, {
      status: options.httpStatus,
      instance: options.httpInstance || undefined,
      includeReceived: options.includeReceived,
      redactPaths,
      unionStrategy: options.unionStrategy,
      capitalize: options.capitalize,
      deduplicate: options.deduplicate,
      extensions: { requestId: 'req_demo_01' },
    });
    const cliAnsi = formatCliError(result, {
      locale: localePreset,
      colors: true,
      pathFormat: options.pathFormat,
      includeReceived: options.includeReceived,
      redactPaths,
      unionStrategy: options.unionStrategy,
      capitalize: options.capitalize,
      deduplicate: options.deduplicate,
      groupByPath: options.cliGroupByPath,
      showMetadata: options.cliShowMetadata,
    });

    const valibotSummary = v.summarize(result.issues);
    const valibotFlatten = v.flatten(result.issues);

    const res: WorkerEvalResponse = {
      id,
      ok: true,
      valid: false,
      issueCount: result.issues.length,
      durationMs,
      parsedOutput: '',
      formattedString: err ? err.toString() : '',
      fieldErrors: toFieldErrors(result, sharedOpts),
      firstFieldError: toFirstFieldError(result, sharedOpts),
      flatErrors: toFlat(result, sharedOpts),
      errorJson: safeJsonClone(
        err
          ? err.toJSON({
              pathFormat: options.pathFormat,
              includeReceived: options.includeReceived,
              redactPaths,
            })
          : {},
      ) as Record<string, unknown>,
      valibotSummary,
      valibotFlatten: safeJsonClone(valibotFlatten) as Record<string, unknown>,
      nestedErrors: toNestedErrors(result, sharedOpts),
      problemDetails: safeJsonClone(problemDetails) as Record<string, unknown>,
      cliAnsi,
      rawIssues: safeJsonClone(result.issues) as unknown[],
    };
    self.postMessage(res);
  } catch (err) {
    const res: WorkerEvalResponse = {
      id,
      ok: false,
      stage: 'runtime',
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(res);
  }
};

// The page starts its time limit only once the worker has loaded.
self.postMessage({ ready: true });
