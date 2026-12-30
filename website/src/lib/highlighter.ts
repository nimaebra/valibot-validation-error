import { createCssVariablesTheme, createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import langBash from 'shiki/langs/bash.mjs';
import langJson from 'shiki/langs/json.mjs';
import langTs from 'shiki/langs/typescript.mjs';
import type { CodeLanguage } from './language.ts';

// Colours come from the CSS variables in index.css, so one pass serves both themes.
const theme = createCssVariablesTheme({ name: 'site', variablePrefix: '--code-' });

let highlighterPromise: Promise<HighlighterCore> | null = null;

function getHighlighter(): Promise<HighlighterCore> {
  highlighterPromise ??= createHighlighterCore({
    themes: [theme],
    langs: [langTs, langJson, langBash],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighterPromise;
}

export type Highlight = (code: string, lang: CodeLanguage) => string | null;

/** Loads Shiki once and returns a synchronous highlighter. */
export async function loadHighlight(): Promise<Highlight> {
  const highlighter = await getHighlighter();
  return (code, lang) =>
    lang === 'text'
      ? null
      : highlighter.codeToHtml(code, { lang, theme: 'site' }).replace(' tabindex="0"', '');
}

/**
 * Highlighted markup for `code`, or `null` for plain text. The build runs this for static
 * snippets; in the browser it is imported on demand, so only the playground downloads Shiki.
 */
export async function highlightCode(code: string, lang: CodeLanguage): Promise<string | null> {
  return lang === 'text' ? null : (await loadHighlight())(code, lang);
}
