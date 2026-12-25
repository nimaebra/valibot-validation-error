import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { formatPath, fromResult } from '../src/index.js';
import type { IssuePathItemLike } from '../src/index.js';

describe('formatPath', () => {
  it('returns undefined for missing or empty path', () => {
    expect(formatPath(undefined)).toBeUndefined();
    expect(formatPath([])).toBeUndefined();
  });

  it('formats object identifiers, special keys, and empty keys across all formats', () => {
    const path: IssuePathItemLike[] = [
      { type: 'object', origin: 'value', input: {}, key: 'meta', value: {} },
      { type: 'object', origin: 'value', input: {}, key: 'content-type', value: '' },
      { type: 'object', origin: 'value', input: {}, key: 'a~b/c', value: '' },
      { type: 'object', origin: 'value', input: {}, key: '', value: '' },
    ];

    expect(formatPath(path, 'dot')).toBe('meta["content-type"]["a~b/c"][""]');
    expect(formatPath(path, 'bracket')).toBe('["meta"]["content-type"]["a~b/c"][""]');
    expect(formatPath(path, 'pointer')).toBe('/meta/content-type/a~0b~1c/');
  });

  it('escapes quotes and backslashes in bracket strings', () => {
    const path: IssuePathItemLike[] = [
      { type: 'object', origin: 'value', input: {}, key: 'a"b\\c', value: 1 },
    ];
    expect(formatPath(path, 'dot')).toBe('["a\\"b\\\\c"]');
    expect(formatPath(path, 'bracket')).toBe('["a\\"b\\\\c"]');
  });

  it('formats root array items and nested arrays/tuples', () => {
    const rootArr: IssuePathItemLike[] = [
      { type: 'array', origin: 'value', input: [], key: 0, value: 'bad' },
    ];
    expect(formatPath(rootArr, 'dot')).toBe('[0]');
    expect(formatPath(rootArr, 'bracket')).toBe('[0]');
    expect(formatPath(rootArr, 'pointer')).toBe('/0');

    const nested: IssuePathItemLike[] = [
      { type: 'object', origin: 'value', input: {}, key: 'items', value: [] },
      { type: 'array', origin: 'value', input: [], key: 2, value: {} },
      { type: 'object', origin: 'value', input: {}, key: 'price', value: -1 },
    ];
    expect(formatPath(nested, 'dot')).toBe('items[2].price');
    expect(formatPath(nested, 'bracket')).toBe('["items"][2]["price"]');
    expect(formatPath(nested, 'pointer')).toBe('/items/2/price');
  });

  it('distinguishes key failures in v.record and v.map', () => {
    const RecordSchema = v.record(v.pipe(v.string(), v.minLength(3)), v.number());
    const recRes = v.safeParse(RecordSchema, { ab: 1 });
    expect(fromResult(recRes)?.message).toBe(
      'Validation error: Invalid length: Expected >=3 but received 2 at "ab (key)"',
    );

    const recSpecialRes = v.safeParse(RecordSchema, { 'a-': 1 });
    expect(fromResult(recSpecialRes)?.message).toBe(
      'Validation error: Invalid length: Expected >=3 but received 2 at "["a-"] (key)"',
    );

    const MapSchema = v.map(v.pipe(v.string(), v.minLength(3)), v.number());
    const mapKeyRes = v.safeParse(MapSchema, new Map([['x', 1]]));
    expect(fromResult(mapKeyRes)?.message).toBe(
      'Validation error: Invalid length: Expected >=3 but received 1 at "["x"] (key)"',
    );

    const mapValRes = v.safeParse(MapSchema, new Map([['valid', 'bad' as unknown as number]]));
    expect(fromResult(mapValRes)?.message).toBe(
      'Validation error: Invalid type: Expected number but received string at "["valid"]"',
    );
  });

  it('formats map keys of type number, symbol, and object without leaking object contents', () => {
    const sym = Symbol('token');
    const path: IssuePathItemLike[] = [
      { type: 'object', origin: 'value', input: {}, key: 'cache', value: new Map() },
      { type: 'map', origin: 'value', input: new Map(), key: sym, value: 'bad' },
    ];
    expect(formatPath(path, 'dot')).toBe('cache[Symbol(token)]');
    expect(formatPath(path, 'pointer')).toBe('/cache/Symbol(token)');

    const objPath: IssuePathItemLike[] = [
      { type: 'map', origin: 'value', input: new Map(), key: { secret: '123' }, value: 'bad' },
    ];
    expect(formatPath(objPath, 'dot')).toBe('[<object>]');
    expect(formatPath(objPath, 'pointer')).toBe('/<object>');
    expect(formatPath(objPath, 'dot')).not.toContain('123');
  });

  it('computes Set element index from item.input or falls back cleanly', () => {
    const SetSchema = v.object({
      tags: v.set(v.pipe(v.string(), v.minLength(3))),
    });
    const res = v.safeParse(SetSchema, { tags: new Set(['good', 'x']) });
    expect(fromResult(res)?.message).toBe(
      'Validation error: Invalid length: Expected >=3 but received 1 at "tags[1]"',
    );

    const fallback: IssuePathItemLike[] = [
      { type: 'object', origin: 'value', input: {}, key: 'tags', value: new Set() },
      { type: 'set', origin: 'value', input: 'not-a-set', key: null, value: 'x' },
    ];
    expect(formatPath(fallback, 'dot')).toBe('tags[*]');
    expect(formatPath(fallback, 'pointer')).toBe('/tags/-');
  });

  it('handles unknown PathItem types including symbol keys without throwing', () => {
    const sym = Symbol('custom');
    const path: IssuePathItemLike[] = [
      { type: 'unknown', origin: 'value', input: {}, key: 'root', value: {} },
      { type: 'unknown', origin: 'value', input: {}, key: sym, value: 1 },
      { type: 'unknown', origin: 'value', input: {}, key: undefined, value: 2 },
    ];
    expect(formatPath(path, 'dot')).toBe('root[Symbol(custom)][<unknown>]');
    expect(formatPath(path, 'pointer')).toBe('/root/Symbol(custom)/<unknown>');
  });
});
