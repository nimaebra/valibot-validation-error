import { formatIssuesToArray } from './message-builder.js';
import { fieldErrorsFromIssues, flatFromIssues, serializeIssues } from './structured.js';
import type {
  FlatValidationErrors,
  MessageBuilderOptions,
  StructuredFormatOptions,
  ValidationErrorJSON,
  ValidationErrorOptions,
  ValiIssueLike,
} from './types.js';

/**
 * Error class wrapping formatted Valibot validation error messages while preserving
 * the original `issues` array in `details` and the original error in `cause`.
 */
export class ValidationError<TIssue extends ValiIssueLike = ValiIssueLike> extends Error {
  override readonly name = 'ValibotValidationError' as const;
  readonly details: readonly TIssue[];
  override readonly cause?: unknown;

  constructor(message: string, options?: ValidationErrorOptions<TIssue>) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    Object.setPrototypeOf(this, new.target.prototype);
    this.details = options?.details ?? [];
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
  }

  /** Returns the formatted human-readable error message. */
  override toString(): string {
    return this.message;
  }

  /**
   * Returns a privacy-safe JSON representation suitable for API responses and structured logs.
   * Never leaks raw `issue.input` or throws on `BigInt`/circular inputs.
   */
  toJSON(
    options?: Pick<
      StructuredFormatOptions,
      'pathFormat' | 'formatPath' | 'includeReceived' | 'redactPaths'
    >,
  ): ValidationErrorJSON {
    return {
      name: this.name,
      message: this.message,
      details: serializeIssues(this.details, options),
    };
  }

  /** Returns formatted per-issue strings without the top-level prefix. */
  toArray(options?: MessageBuilderOptions): string[] {
    return formatIssuesToArray(this.details, options);
  }

  /** Returns `{ root: string[], nested: Record<string, string[]> }`. */
  toFlat(options?: StructuredFormatOptions): FlatValidationErrors {
    return flatFromIssues(this.details, options);
  }

  /** Returns a flat `Record<string, string[]>` map (root issues under `rootKey ?? '_root'`). */
  toFieldErrors(options?: StructuredFormatOptions): Record<string, string[]> {
    return fieldErrorsFromIssues(this.details, options);
  }
}
