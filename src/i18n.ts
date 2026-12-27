import { createMessageBuilder } from './message-builder.js';
import type { MessageBuilder, MessageBuilderOptions } from './types.js';

/** Built-in locale codes with connector and overflow presets complementing `@valibot/i18n`. */
export type SupportedLocale =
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

/** Arabic (`ar`) connector and overflow preset. */
export const ar: LocalePreset = {
  prefix: 'خطأ في التحقق',
  prefixSeparator: ': ',
  issueSeparator: '؛ ',
  unionSeparator: ' أو ',
  pathSeparator: ' في ',
  capitalize: false,
  showOverflowCount: (n) => `… و ${n} ${n === 1 ? 'خطأ آخر' : 'أخطاء أخرى'}`,
};

/** Italian (`it`) connector and overflow preset. */
export const it: LocalePreset = {
  prefix: 'Errore di validazione',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' o ',
  pathSeparator: ' in ',
  capitalize: false,
  showOverflowCount: (n) => `...e altr${n === 1 ? 'o 1 errore' : `i ${n} errori`}`,
};

/** Korean (`ko`) connector and overflow preset. */
export const ko: LocalePreset = {
  prefix: '유효성 검사 오류',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' 또는 ',
  pathSeparator: ' 위치: ',
  capitalize: false,
  showOverflowCount: (n) => `…외 ${n}개의 오류`,
};

/** Dutch (`nl`) connector and overflow preset. */
export const nl: LocalePreset = {
  prefix: 'Validatiefout',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' of ',
  pathSeparator: ' bij ',
  capitalize: false,
  showOverflowCount: (n) => `...en nog ${n} ${n === 1 ? 'fout' : 'fouten'}`,
};

/** Polish (`pl`) connector and overflow preset. */
export const pl: LocalePreset = {
  prefix: 'Błąd walidacji',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' lub ',
  pathSeparator: ' w ',
  capitalize: false,
  showOverflowCount: (n) => `...i jeszcze ${n} ${n === 1 ? 'błąd' : 'błędów'}`,
};

/** Russian (`ru`) connector and overflow preset. */
export const ru: LocalePreset = {
  prefix: 'Ошибка валидации',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' или ',
  pathSeparator: ' в ',
  capitalize: false,
  showOverflowCount: (n) => `...и ещё ${n}`,
};

/** Turkish (`tr`) connector and overflow preset. */
export const tr: LocalePreset = {
  prefix: 'Doğrulama hatası',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' veya ',
  pathSeparator: ' konumunda ',
  capitalize: false,
  showOverflowCount: (n) => `...ve ${n} hata daha`,
};

/** Ukrainian (`uk`) connector and overflow preset. */
export const uk: LocalePreset = {
  prefix: 'Помилка валідації',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' або ',
  pathSeparator: ' у ',
  capitalize: false,
  showOverflowCount: (n) => `...і ще ${n}`,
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
  ar,
  it,
  ko,
  nl,
  pl,
  ru,
  tr,
  uk,
};

/**
 * Resolves a BCP-47 language tag (e.g. `'de-DE'`, `'zh_CN'`, `'fa-IR'`) to its
 * matching built-in `LocalePreset`, falling back to `en` when unknown.
 *
 * @example
 * ```ts
 * import { getLocalePreset } from 'valibot-validation-error/i18n';
 * const preset = getLocalePreset('nl-NL');
 * ```
 */
export function getLocalePreset(lang?: string): LocalePreset {
  if (!lang) return en;
  const base = lang.trim().toLowerCase().split(/[-_]/)[0];
  if (base && Object.hasOwn(localePresets, base)) {
    return localePresets[base as SupportedLocale];
  }
  return en;
}

/**
 * Creates a reusable message builder initialized with a built-in locale preset
 * (or custom `LocalePreset`) and optional overrides.
 *
 * @example
 * ```ts
 * import { createLocalizedMessageBuilder, de } from 'valibot-validation-error/i18n';
 * const build = createLocalizedMessageBuilder(de, { maxIssuesInMessage: 5 });
 * ```
 */
export function createLocalizedMessageBuilder(
  lang: string | LocalePreset,
  overrides?: MessageBuilderOptions,
): MessageBuilder {
  const preset = typeof lang === 'string' ? getLocalePreset(lang) : lang;
  return createMessageBuilder({ ...preset, ...overrides });
}
