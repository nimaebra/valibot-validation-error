import { DOC_PAGES } from 'virtual:docs';
import { EXAMPLES } from 'virtual:examples';
import { describe, expect, it } from 'vitest';
import { buildIndex, search } from '../src/lib/search';

const index = buildIndex(DOC_PAGES, EXAMPLES);
const first = (query: string) => search(index, query)[0];

describe('search', () => {
  it('puts the best match first', () => {
    expect(first('redactPaths')?.hash).toBe('#redact-paths');
    expect(first('playground')).toBeDefined();
    expect(first('privacy')?.path).toBe('/docs/privacy-and-security');
    expect(first('unions')?.path).toBe('/docs/unions-and-variants');
    expect(first('hono')?.hash).toBe('#hono');
  });

  it('finds functions that only appear in tables', () => {
    expect(first('isValiErrorLike')?.path).toMatch(/^\/docs\//);
    expect(first('includeNested')?.hash).toBe('#nested-lookups');
  });

  it('needs every word to match, in any order', () => {
    expect(search(index, 'standard parse').length).toBeGreaterThan(0);
    expect(search(index, 'redactPaths zzzz')).toEqual([]);
  });

  it('returns all matches instead of a fixed number', () => {
    expect(search(index, 'error').length).toBeGreaterThan(14);
  });

  it('lists the docs pages when the query is empty', () => {
    expect(search(index, '  ')).toHaveLength(DOC_PAGES.length);
  });
});
