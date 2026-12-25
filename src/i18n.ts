import { createMessageBuilder } from './message-builder.js';
import type { MessageBuilder, MessageBuilderOptions } from './types.js';

/** Built-in locale codes with connector and overflow presets complementing `@valibot/i18n`. */
export type SupportedLocale = 'en' | 'de' | 'es' | 'fr' | 'pt' | 'ja' | 'zh' | 'fa';

/** Subset of `MessageBuilderOptions` covering localized connectors, casing, and overflow copy. */
export type LocalePreset = Pick<
  MessageBuilderOptions,
  | 'prefix'
  | 'prefixSeparator'
  | 'issueSeparator'
  | 'unionSeparator'
  | 'pathSeparator'
  | 'capitalize'
  | 'showOverflowCount'
>;

/** English (`en`) connector and overflow preset. */
export const en: LocalePreset = {
  prefix: 'Validation error',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' or ',
  pathSeparator: ' at ',
  capitalize: true,
  showOverflowCount: (n) => `...and ${n} more ${n === 1 ? 'issue' : 'issues'}`,
};

/** German (`de`) connector and overflow preset. */
export const de: LocalePreset = {
  prefix: 'Validierungsfehler',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' oder ',
  pathSeparator: ' bei ',
  capitalize: false,
  showOverflowCount: (n) => `...und ${n} weitere${n === 1 ? 'r Fehler' : ' Fehler'}`,
};

/** Spanish (`es`) connector and overflow preset. */
export const es: LocalePreset = {
  prefix: 'Error de validación',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' o ',
  pathSeparator: ' en ',
  capitalize: false,
  showOverflowCount: (n) => `...y ${n} ${n === 1 ? 'error más' : 'errores más'}`,
};

/** French (`fr`) connector and overflow preset. */
export const fr: LocalePreset = {
  prefix: 'Erreur de validation',
  prefixSeparator: ' : ',
  issueSeparator: ' ; ',
  unionSeparator: ' ou ',
  pathSeparator: ' à ',
  capitalize: false,
  showOverflowCount: (n) => `...et ${n} autre${n === 1 ? ' erreur' : 's erreurs'}`,
};

/** Portuguese (`pt`) connector and overflow preset. */
export const pt: LocalePreset = {
  prefix: 'Erro de validação',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' ou ',
  pathSeparator: ' em ',
  capitalize: false,
  showOverflowCount: (n) => `...e mais ${n} ${n === 1 ? 'erro' : 'erros'}`,
};

/** Japanese (`ja`) connector and overflow preset. */
export const ja: LocalePreset = {
  prefix: '検証エラー',
  prefixSeparator: '：',
  issueSeparator: '；',
  unionSeparator: ' または ',
  pathSeparator: ' 場所：',
  capitalize: false,
  showOverflowCount: (n) => `…他${n}件のエラー`,
};

/** Simplified Chinese (`zh`) connector and overflow preset. */
export const zh: LocalePreset = {
  prefix: '验证错误',
  prefixSeparator: '：',
  issueSeparator: '；',
  unionSeparator: ' 或 ',
  pathSeparator: ' 位于 ',
  capitalize: false,
  showOverflowCount: (n) => `…以及另外 ${n} 个错误`,
};

/** Persian (`fa`) connector and overflow preset. */
export const fa: LocalePreset = {
  prefix: 'خطای اعتبارسنجی',
  prefixSeparator: ': ',
  issueSeparator: '؛ ',
  unionSeparator: ' یا ',
  pathSeparator: ' در ',
  capitalize: false,
  showOverflowCount: (n) => `… و ${n} مورد دیگر`,
};

/** Map of all built-in locale presets keyed by ISO 639-1 code. */
export const localePresets: Readonly<Record<SupportedLocale, LocalePreset>> = {
  en,
  de,
  es,
  fr,
  pt,
  ja,
  zh,
  fa,
};

/**
 * Resolves a BCP-47 language tag (e.g. `'de-DE'`, `'zh_CN'`, `'fa-IR'`) to its
 * matching built-in `LocalePreset`, falling back to `en` when unknown.
 */
export function getLocalePreset(lang?: string): LocalePreset {
  if (!lang) return en;
  const base = lang.trim().toLowerCase().split(/[-_]/)[0];
  if (base && Object.prototype.hasOwnProperty.call(localePresets, base)) {
    return localePresets[base as SupportedLocale];
  }
  return en;
}

/**
 * Creates a reusable message builder initialized with a built-in locale preset
 * (or custom `LocalePreset`) and optional overrides.
 */
export function createLocalizedMessageBuilder(
  lang: string | LocalePreset,
  overrides?: MessageBuilderOptions,
): MessageBuilder {
  const preset = typeof lang === 'string' ? getLocalePreset(lang) : lang;
  return createMessageBuilder({ ...preset, ...overrides });
}
