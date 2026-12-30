import { DOC_PAGES } from 'virtual:docs';
import { EXAMPLES } from 'virtual:examples';
import { SIZES, VERSION } from 'virtual:site';
import { describe, expect, it } from 'vitest';
import { parseChangelog } from '../build/changelog.ts';
import { getMeta, matchRoute } from '../src/lib/meta';
import { PLAYGROUND_PRESETS } from '../src/playground/presets';

describe('generated content', () => {
  it('fills every placeholder with measured values', () => {
    expect(JSON.stringify(DOC_PAGES)).not.toContain('{{');
    for (const size of Object.values(SIZES)) expect(size).toMatch(/^\d\.\d KB$/);
  });

  it('starts the changelog page with the current version', () => {
    const changelog = DOC_PAGES.find((page) => page.slug === 'changelog');
    expect(changelog?.sections[0]?.heading).toBe(VERSION);
  });

  it('uses unique slugs and section ids', () => {
    const slugs = DOC_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const page of DOC_PAGES) {
      const ids = page.sections.map((section) => section.id);
      expect(new Set(ids).size, page.slug).toBe(ids.length);
    }
  });

  it('has no broken links between docs pages', () => {
    const links = JSON.stringify(DOC_PAGES).matchAll(/\]\((\/[^)#]*)(?:#([^)]+))?\)/g);
    for (const [, path, id] of links) {
      const route = matchRoute(path ?? '');
      expect(route.kind, path).not.toBe('not-found');
      if (id && route.kind === 'docs') {
        const page = DOC_PAGES.find((entry) => entry.slug === route.slug);
        expect(page?.sections.map((section) => section.id)).toContain(id);
      }
    }
  });

  it('links examples to presets that exist', () => {
    const presets = PLAYGROUND_PRESETS.map((preset) => preset.id);
    for (const example of EXAMPLES) {
      if (example.presetId) expect(presets).toContain(example.presetId);
    }
  });
});

describe('getMeta', () => {
  it('gives each docs page its own title, description and canonical URL', () => {
    const metas = DOC_PAGES.map((page) => getMeta(`/docs/${page.slug}`));
    expect(new Set(metas.map((meta) => meta.title)).size).toBe(DOC_PAGES.length);
    expect(new Set(metas.map((meta) => meta.canonical)).size).toBe(DOC_PAGES.length);
    for (const meta of metas) {
      expect(meta.description.length).toBeGreaterThan(20);
      expect(meta.description).not.toContain('`');
    }
  });

  it('does not index unknown pages', () => {
    expect(getMeta('/docs/nope').canonical).toBeNull();
    expect(getMeta('/nope').canonical).toBeNull();
  });
});

describe('parseChangelog', () => {
  it('reads releases, groups, nested bullets and wrapped lines', () => {
    const [release, older] = parseChangelog(
      '# Changelog\n\n## 1.3.0\n\nIntro\nmore.\n\n### Fixes\n\n- One\n  wrapped\n  - Child\n- Two\n\n## 1.2.0\n\n- Plain',
    );
    expect(release).toMatchObject({
      id: 'v1-3-0',
      heading: '1.3.0',
      body: 'Intro more.',
      groups: [
        {
          heading: 'Fixes',
          items: [
            { text: 'One wrapped', children: ['Child'] },
            { text: 'Two', children: [] },
          ],
        },
      ],
    });
    expect(older?.groups?.[0]?.items[0]?.text).toBe('Plain');
  });
});
