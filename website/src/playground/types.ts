export type PathFormatOption = 'dot' | 'bracket' | 'pointer';
export type UnionStrategyOption = 'smart' | 'parent' | 'flatten';
export type SupportedLocaleOption =
  | 'en'
  | 'de'
  | 'es'
  | 'fr'
  | 'pt'
  | 'ja'
  | 'zh'
  | 'fa'
  | 'ar'
  | 'it'
  | 'ko'
  | 'nl'
  | 'pl'
  | 'ru'
  | 'tr'
  | 'uk';
export type PlaygroundOutputTab =
  'string' | 'fields' | 'nested' | 'json' | 'compare' | 'http' | 'cli' | 'raw' | 'code';

export interface PlaygroundOptions {
  prefix: string;
  pathFormat: PathFormatOption;
  includePath: boolean;
  includeReceived: boolean;
  redactPathsText: string;
  unionStrategy: UnionStrategyOption;
  capitalize: boolean;
  deduplicate: boolean;
  maxIssuesInMessage: number;
  locale: SupportedLocaleOption;
  httpStatus: number;
  httpInstance: string;
  cliGroupByPath: boolean;
  cliShowMetadata: boolean;
}

export const DEFAULT_PLAYGROUND_OPTIONS: PlaygroundOptions = {
  prefix: 'Validation error',
  pathFormat: 'dot',
  includePath: true,
  includeReceived: false,
  redactPathsText: 'password, *.token, users[*].ssn',
  unionStrategy: 'smart',
  capitalize: true,
  deduplicate: true,
  maxIssuesInMessage: 99,
  locale: 'en',
  httpStatus: 422,
  httpInstance: '/api/orders',
  cliGroupByPath: true,
  cliShowMetadata: true,
};

export interface PlaygroundPreset {
  id: string;
  name: string;
  description: string;
  schema: string;
  input: string;
  options: Partial<PlaygroundOptions>;
  defaultTab: PlaygroundOutputTab;
}

export interface PlaygroundSharePayload {
  schema: string;
  input: string;
  options?: Partial<PlaygroundOptions>;
  tab?: PlaygroundOutputTab;
}

export interface WorkerEvalRequest {
  id: number;
  schemaCode: string;
  inputJson: string;
  options: PlaygroundOptions;
}

export interface WorkerEvalSuccess {
  id: number;
  ok: true;
  valid: boolean;
  issueCount: number;
  durationMs: number;
  parsedOutput: string;
  formattedString: string;
  fieldErrors: Record<string, string[]>;
  firstFieldError: Record<string, string>;
  flatErrors: { root: string[]; nested: Record<string, string[]> };
  errorJson: Record<string, unknown>;
  valibotSummary: string;
  valibotFlatten: Record<string, unknown>;
  nestedErrors: Record<string, unknown>;
  problemDetails: Record<string, unknown>;
  cliAnsi: string;
  rawIssues: unknown[];
}

export interface WorkerEvalError {
  id: number;
  ok: false;
  stage: 'schema' | 'json' | 'runtime';
  error: string;
}

export type WorkerEvalResponse = WorkerEvalSuccess | WorkerEvalError;
