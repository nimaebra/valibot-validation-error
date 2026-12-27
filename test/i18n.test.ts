import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import type { SupportedLocale } from '../src/i18n.js';
import {
  ar,
  createLocalizedMessageBuilder,
  de,
  en,
  es,
  fa,
  fr,
  getLocalePreset,
  it as itLocale,
  ja,
  ko,
  localePresets,
  nl,
  pl,
  pt,
  ru,
  tr,
  uk,
  zh,
} from '../src/i18n.js';
import type { ValiIssueLike } from '../src/index.js';

function makeIssue(message: string, key?: string): ValiIssueLike {
  return {
    kind: 'validation',
    type: 'custom',
    input: 'x',
    expected: null,
    received: '"x"',
    message,
    path: key ? [{ type: 'object', origin: 'value', input: {}, key, value: 'x' }] : undefined,
  };
}

describe('i18n subpath', () => {
  it('exports all 16 locale presets cleanly', () => {
    const expectedLocales: SupportedLocale[] = [
      'en',
      'de',
      'es',
      'fr',
      'pt',
      'ja',
      'zh',
      'fa',
      'ar',
      'it',
      'ko',
      'nl',
      'pl',
      'ru',
      'tr',
      'uk',
    ];
    expect(Object.keys(localePresets).sort()).toEqual(expectedLocales.sort());
    expect(localePresets.en).toBe(en);
    expect(localePresets.de).toBe(de);
    expect(localePresets.es).toBe(es);
    expect(localePresets.fr).toBe(fr);
    expect(localePresets.pt).toBe(pt);
    expect(localePresets.ja).toBe(ja);
    expect(localePresets.zh).toBe(zh);
    expect(localePresets.fa).toBe(fa);
    expect(localePresets.ar).toBe(ar);
    expect(localePresets.it).toBe(itLocale);
    expect(localePresets.ko).toBe(ko);
    expect(localePresets.nl).toBe(nl);
    expect(localePresets.pl).toBe(pl);
    expect(localePresets.ru).toBe(ru);
    expect(localePresets.tr).toBe(tr);
    expect(localePresets.uk).toBe(uk);
  });

  it('normalizes BCP-47 tags and falls back to en for unknown locales', () => {
    expect(getLocalePreset('de-DE')).toBe(de);
    expect(getLocalePreset('ZH_cn')).toBe(zh);
    expect(getLocalePreset(' fa-IR ')).toBe(fa);
    expect(getLocalePreset('fr-CA')).toBe(fr);
    expect(getLocalePreset('pt-BR')).toBe(pt);
    expect(getLocalePreset('ja-JP')).toBe(ja);
    expect(getLocalePreset('es-MX')).toBe(es);
    expect(getLocalePreset('ar-EG')).toBe(ar);
    expect(getLocalePreset('it-IT')).toBe(itLocale);
    expect(getLocalePreset('ko-KR')).toBe(ko);
    expect(getLocalePreset('nl-NL')).toBe(nl);
    expect(getLocalePreset('pl-PL')).toBe(pl);
    expect(getLocalePreset('ru-RU')).toBe(ru);
    expect(getLocalePreset('tr-TR')).toBe(tr);
    expect(getLocalePreset('uk-UA')).toBe(uk);
    expect(getLocalePreset('xx-YY')).toBe(en);
    expect(getLocalePreset(undefined)).toBe(en);
  });

  it('formats localized prefixes, separators, paths, and overflow counts', () => {
    const issues = [
      makeIssue('mindestens 2 Zeichen', 'name'),
      makeIssue('ungültige E-Mail', 'email'),
      makeIssue('Pflichtfeld', 'role'),
    ];

    const deBuilder = createLocalizedMessageBuilder('de-DE', { maxIssuesInMessage: 2 });
    expect(deBuilder(issues)).toBe(
      'Validierungsfehler: mindestens 2 Zeichen bei "name"; ungültige E-Mail bei "email"; ...und 1 weiterer Fehler',
    );

    const jaBuilder = createLocalizedMessageBuilder(ja, { maxIssuesInMessage: 1 });
    expect(jaBuilder(issues)).toBe('検証エラー：mindestens 2 Zeichen 場所："name"；…他2件のエラー');

    const faBuilder = createLocalizedMessageBuilder('fa-IR', { maxIssuesInMessage: 1 });
    expect(faBuilder(issues)).toBe(
      'خطای اعتبارسنجی: mindestens 2 Zeichen در "name"؛ … و 2 مورد دیگر',
    );

    const frBuilder = createLocalizedMessageBuilder('fr', { maxIssuesInMessage: 1 });
    expect(frBuilder(issues)).toBe(
      'Erreur de validation : mindestens 2 Zeichen à "name" ; ...et 2 autres erreurs',
    );
  });

  it('works cleanly with custom Valibot messages and overrides', () => {
    const Schema = v.object({
      tag: v.pipe(v.string(), v.minLength(3, 'mínimo 3 caracteres')),
    });
    const res = v.safeParse(Schema, { tag: 'a' });
    expect(res.success).toBe(false);
    if (res.success) return;

    const builder = createLocalizedMessageBuilder('es-ES', { prefix: 'Solicitud inválida' });
    expect(builder(res.issues)).toBe('Solicitud inválida: mínimo 3 caracteres en "tag"');
  });

  it('provides singular and plural overflow summaries and unionSeparators for all 16 locales', () => {
    const expected: Record<SupportedLocale, { one: string; three: string; union: string }> = {
      en: { one: '...and 1 more issue', three: '...and 3 more issues', union: ' or ' },
      de: { one: '...und 1 weiterer Fehler', three: '...und 3 weitere Fehler', union: ' oder ' },
      es: { one: '...y 1 error más', three: '...y 3 errores más', union: ' o ' },
      fr: { one: '...et 1 autre erreur', three: '...et 3 autres erreurs', union: ' ou ' },
      pt: { one: '...e mais 1 erro', three: '...e mais 3 erros', union: ' ou ' },
      ja: { one: '…他1件のエラー', three: '…他3件のエラー', union: ' または ' },
      zh: { one: '…以及另外 1 个错误', three: '…以及另外 3 个错误', union: ' 或 ' },
      fa: { one: '… و 1 مورد دیگر', three: '… و 3 مورد دیگر', union: ' یا ' },
      ar: { one: '… و 1 خطأ آخر', three: '… و 3 أخطاء أخرى', union: ' أو ' },
      it: { one: '...e altro 1 errore', three: '...e altri 3 errori', union: ' o ' },
      ko: { one: '…외 1개의 오류', three: '…외 3개의 오류', union: ' 또는 ' },
      nl: { one: '...en nog 1 fout', three: '...en nog 3 fouten', union: ' of ' },
      pl: { one: '...i jeszcze 1 błąd', three: '...i jeszcze 3 błędów', union: ' lub ' },
      ru: { one: '...и ещё 1', three: '...и ещё 3', union: ' или ' },
      tr: { one: '...ve 1 hata daha', three: '...ve 3 hata daha', union: ' veya ' },
      uk: { one: '...і ще 1', three: '...і ще 3', union: ' або ' },
    };

    for (const [locale, exp] of Object.entries(expected)) {
      const preset = getLocalePreset(locale);
      expect(typeof preset.showOverflowCount).toBe('function');
      if (typeof preset.showOverflowCount === 'function') {
        expect(preset.showOverflowCount(1)).toBe(exp.one);
        expect(preset.showOverflowCount(3)).toBe(exp.three);
      }
      expect(preset.unionSeparator).toBe(exp.union);
    }

    expect(getLocalePreset('')).toBe(en);
    expect(getLocalePreset('   ')).toBe(en);
  });
});
