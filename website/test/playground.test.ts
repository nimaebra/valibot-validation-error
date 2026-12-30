import { describe, expect, it, vi } from 'vitest';
import { stripBase } from '../src/lib/router';
import { decodePlaygroundState, encodePlaygroundState } from '../src/lib/share';
import { generateUsageCode } from '../src/playground/codegen';
import { PLAYGROUND_PRESETS } from '../src/playground/presets';
import { fromPreset, stateFromHash } from '../src/playground/state';
import { DEFAULT_PLAYGROUND_OPTIONS } from '../src/playground/types';

const payload = {
  schema: "v.object({ name: v.pipe(v.string(), v.nonEmpty('Name fehlt 🙃')) })",
  input: '{ "name": "" }',
  options: { ...DEFAULT_PLAYGROUND_OPTIONS, pathFormat: 'pointer' as const },
  tab: 'http' as const,
};

describe('share links', () => {
  it('round-trips a compressed link', async () => {
    const hash = await encodePlaygroundState(payload);
    expect(hash).toMatch(/^#z=[\w-]+$/);
    expect(await decodePlaygroundState(hash)).toEqual(payload);
  });

  it('round-trips the uncompressed fallback', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    const hash = await encodePlaygroundState(payload);
    vi.unstubAllGlobals();
    expect(hash).toMatch(/^#s=/);
    expect(await decodePlaygroundState(hash)).toEqual(payload);
  });

  it('opens links created on the 1.2.0 site', async () => {
    const json = JSON.stringify({ schema: 'v.string()', input: '1', options: { locale: 'de' } });
    const hash = `#s=${Buffer.from(json).toString('base64url')}`;
    expect(await stateFromHash(hash)).toEqual({
      presetId: null,
      schema: 'v.string()',
      input: '1',
      options: { ...DEFAULT_PLAYGROUND_OPTIONS, locale: 'de' },
      tab: 'string',
    });
  });

  it('keeps every preset link from 1.2.0 working', async () => {
    for (const id of [
      'signup-privacy',
      'nested-order',
      'discriminated-union',
      'http-rfc9457',
      'cli-diagnostics',
      'i18n-multilingual',
      'selective-redaction',
    ]) {
      expect((await stateFromHash(`#preset=${id}`))?.presetId).toBe(id);
    }
  });

  it('ignores damaged and unrelated links', async () => {
    for (const hash of ['', '#z=', '#z=@@@', '#s=bm90LWpzb24', '#preset=nope', '#other']) {
      expect(await stateFromHash(hash)).toBeNull();
    }
  });
});

describe('generated code', () => {
  it('is valid JavaScript for every preset and tab', () => {
    for (const preset of PLAYGROUND_PRESETS) {
      const { schema, input, options } = fromPreset(preset);
      for (const tab of ['string', 'fields', 'nested', 'json', 'compare', 'http', 'cli'] as const) {
        const code = generateUsageCode(schema, input, options, tab);
        const body = code.replace(/^import .*$/gm, '');
        expect(() => new Function('process', `async () => { ${body} }`), preset.id).not.toThrow();
      }
    }
  });

  it('includes redactPaths only when values are shown', () => {
    const { schema, input, options } = fromPreset(PLAYGROUND_PRESETS[0] as never);
    expect(generateUsageCode(schema, input, options, 'string')).not.toContain('redactPaths');
    expect(
      generateUsageCode(schema, input, { ...options, includeReceived: true }, 'string'),
    ).toContain('redactPaths: ["password","auth.token"]');
  });
});

describe('stripBase', () => {
  it('removes the base and trailing slashes', () => {
    const base = '/valibot-validation-error';
    expect(stripBase(`${base}/`, base)).toBe('/');
    expect(stripBase(base, base)).toBe('/');
    expect(stripBase(`${base}/playground/`, base)).toBe('/playground');
    expect(stripBase(`${base}-other/docs`, base)).toBe(`${base}-other/docs`);
  });
});
