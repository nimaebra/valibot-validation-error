import { type HighlighterCore, createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import langBash from 'shiki/langs/bash.mjs';
import langJson from 'shiki/langs/json.mjs';
import langTs from 'shiki/langs/typescript.mjs';
import themeDark from 'shiki/themes/github-dark-default.mjs';
import themeLight from 'shiki/themes/github-light-default.mjs';

export type CodeLanguage = 'typescript' | 'json' | 'bash' | 'text';

let highlighterPromise: Promise<HighlighterCore> | null = null;

export function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [themeLight, themeDark],
      langs: [langTs, langJson, langBash],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighterPromise;
}

export function normalizeLanguage(code: string, language?: string, title?: string): CodeLanguage {
  const explicit = language?.toLowerCase().trim();
  if (explicit === 'ts' || explicit === 'tsx' || explicit === 'js' || explicit === 'typescript') {
    return 'typescript';
  }
  if (explicit === 'json' || explicit === 'jsonc') return 'json';
  if (explicit === 'bash' || explicit === 'sh' || explicit === 'shell' || explicit === 'terminal') {
    return 'bash';
  }
  if (explicit === 'text' || explicit === 'plain' || explicit === 'txt') return 'text';

  const t = title?.toLowerCase() ?? '';
  if (t.endsWith('.ts') || t.endsWith('.tsx') || t.endsWith('.js')) return 'typescript';
  if (t.includes('json') || t.includes('problem+json') || t.includes('raw valibot')) return 'json';
  if (t === 'terminal' || t === 'shell' || t === 'bash') return 'bash';

  const trimmed = code.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (/^(pnpm|npm|yarn|bun|npx)\s/.test(trimmed) || trimmed.startsWith('# or')) {
    return 'bash';
  }
  if (/\b(import|export|const|let|function|return|if|try|catch)\b/.test(trimmed)) {
    return 'typescript';
  }
  return 'text';
}

export async function highlightCode(code: string, lang: CodeLanguage): Promise<string | null> {
  if (lang === 'text') return null;
  const highlighter = await getHighlighter();
  return highlighter.codeToHtml(code, {
    lang,
    themes: {
      light: 'github-light-default',
      dark: 'github-dark-default',
    },
    defaultColor: false,
  });
}
