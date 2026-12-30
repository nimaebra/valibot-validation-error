export type CodeLanguage = 'typescript' | 'json' | 'bash' | 'text';

const ALIASES: Record<string, CodeLanguage> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'typescript',
  typescript: 'typescript',
  json: 'json',
  bash: 'bash',
  sh: 'bash',
  terminal: 'bash',
  text: 'text',
};

/** Picks a grammar from an explicit name, else from a file-like title. */
export function resolveLanguage(language?: string, title?: string): CodeLanguage {
  const explicit = ALIASES[language?.toLowerCase() ?? ''];
  if (explicit) return explicit;
  const extension = title?.toLowerCase().split('.').pop() ?? '';
  return ALIASES[extension] ?? 'text';
}
