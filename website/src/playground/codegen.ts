import type { PlaygroundOptions, PlaygroundOutputTab } from './types';

function formatRedactList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function generateUsageCode(
  schemaCode: string,
  inputJson: string,
  options: PlaygroundOptions,
  tab: PlaygroundOutputTab,
): string {
  const redact = formatRedactList(options.redactPathsText);
  const optLines: string[] = [];

  if (options.locale !== 'en') {
    optLines.push(`  ...${options.locale},`);
  }
  if (options.prefix !== 'Validation error' && options.locale === 'en') {
    optLines.push(`  prefix: ${options.prefix === '' ? 'null' : JSON.stringify(options.prefix)},`);
  } else if (options.prefix && options.locale !== 'en') {
    optLines.push(`  prefix: ${JSON.stringify(options.prefix)},`);
  }
  if (options.pathFormat !== 'dot') {
    optLines.push(`  pathFormat: '${options.pathFormat}',`);
  }
  if (!options.includePath) optLines.push('  includePath: false,');
  if (options.includeReceived) optLines.push('  includeReceived: true,');
  if (options.includeReceived && redact.length > 0) {
    optLines.push(`  redactPaths: ${JSON.stringify(redact)},`);
  }
  if (options.unionStrategy !== 'smart') {
    optLines.push(`  unionStrategy: '${options.unionStrategy}',`);
  }
  if (!options.capitalize) optLines.push('  capitalize: false,');
  if (!options.deduplicate) optLines.push('  deduplicate: false,');
  if (options.maxIssuesInMessage !== 99) {
    optLines.push(`  maxIssuesInMessage: ${options.maxIssuesInMessage},`);
  }

  const imports: string[] = ["import * as v from 'valibot';"];
  if (tab === 'http') {
    imports.push("import { toProblemDetailsResponse } from 'valibot-validation-error/http';");
  } else if (tab === 'cli') {
    imports.push("import { formatCliError } from 'valibot-validation-error/cli';");
  } else {
    const core = ['createFormatter'];
    if (tab === 'nested') core.push('toNestedErrors');
    if (tab === 'fields') core.push('toFieldErrors', 'toFirstFieldError');
    imports.push(`import { ${core.join(', ')} } from 'valibot-validation-error';`);
  }
  if (options.locale !== 'en' && tab !== 'http' && tab !== 'cli') {
    imports.push(`import { ${options.locale} } from 'valibot-validation-error/i18n';`);
  }

  const optsBlock = optLines.length > 0 ? `{\n${optLines.join('\n')}\n}` : '{}';

  let handlerBlock: string;
  if (tab === 'http') {
    handlerBlock = `if (!result.success) {
  return toProblemDetailsResponse(result.issues, {
    status: ${options.httpStatus},
    instance: ${JSON.stringify(options.httpInstance || '/api/endpoint')},${
      options.includeReceived ? '\n    includeReceived: true,' : ''
    }${
      options.includeReceived && redact.length > 0
        ? `\n    redactPaths: ${JSON.stringify(redact)},`
        : ''
    }
    extensions: { requestId: 'req_demo_01' },
  });
}`;
  } else if (tab === 'cli') {
    handlerBlock = `if (!result.success) {
  console.error(
    formatCliError(result, {
      groupByPath: ${options.cliGroupByPath},
      showMetadata: ${options.cliShowMetadata},
      pathFormat: '${options.pathFormat}',${
        options.includeReceived ? '\n      includeReceived: true,' : ''
      }${
        options.includeReceived && redact.length > 0
          ? `\n      redactPaths: ${JSON.stringify(redact)},`
          : ''
      }
    }),
  );
  process.exitCode = 1;
}`;
  } else if (tab === 'nested') {
    handlerBlock = `if (!result.success) {
  const tree = toNestedErrors(result.issues, ${optsBlock});
  console.log(tree);
}`;
  } else if (tab === 'fields') {
    handlerBlock = `if (!result.success) {
  const allErrors = toFieldErrors(result.issues, ${optsBlock});
  const firstErrors = toFirstFieldError(result.issues, ${optsBlock});
  console.log({ allErrors, firstErrors });
}`;
  } else {
    handlerBlock = `const fmt = createFormatter(${optsBlock});

if (!result.success) {
  const err = fmt.fromResult(result);
  console.error(err.toString());
}`;
  }

  return `${imports.join('\n')}

const Schema = ${schemaCode.trim()};

const payload = ${inputJson.trim()};

const result = v.safeParse(Schema, payload);

${handlerBlock}
`;
}
