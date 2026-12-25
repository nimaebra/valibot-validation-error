import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
  createLocalizedMessageBuilder,
  de,
  en,
  es,
  fa,
  fr,
  getLocalePreset,
  ja,
  localePresets,
  pt,
  zh,
} from '../src/i18n.js';
import type { SupportedLocale } from '../src/i18n.js';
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
  it('exports all 8 locale presets cleanly', () => {
    const expectedLocales: SupportedLocale[] = ['en', 'de', 'es', 'fr', 'pt', 'ja', 'zh', 'fa'];
    expect(Object.keys(localePresets).sort()).toEqual(expectedLocales.sort());
    expect(localePresets.en).toBe(en);
    expect(localePresets.de).toBe(de);
    expect(localePresets.es).toBe(es);
    expect(localePresets.fr).toBe(fr);
    expect(localePresets.pt).toBe(pt);
    expect(localePresets.ja).toBe(ja);
    expect(localePresets.zh).toBe(zh);
    expect(localePresets.fa).toBe(fa);
  });

  it('normalizes BCP-47 tags and falls back to en for unknown locales', () => {
    expect(getLocalePreset('de-DE')).toBe(de);
    expect(getLocalePreset('ZH_cn')).toBe(zh);
    expect(getLocalePreset(' fa-IR ')).toBe(fa);
    expect(getLocalePreset('fr-CA')).toBe(fr);
    expect(getLocalePreset('pt-BR')).toBe(pt);
    expect(getLocalePreset('ja-JP')).toBe(ja);
    expect(getLocalePreset('es-MX')).toBe(es);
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
});
