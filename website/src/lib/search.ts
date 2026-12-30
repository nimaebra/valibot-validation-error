import type { DocPage } from '../data/docs';
import type { ExampleItem } from '../data/examples';

export interface SearchHit {
  id: string;
  kind: 'Docs' | 'Example';
  title: string;
  /** Where the hit lives, or what it covers. */
  context: string;
  path: string;
  hash?: string;
}

interface Entry extends SearchHit {
  heading: string;
  /** API names from tables and code headings. */
  names: string;
  body: string;
}

const plain = (text: string) => text.replace(/`|\*\*|\[([^\]]+)\]\([^)]+\)/g, '$1');

export function buildIndex(pages: DocPage[], examples: ExampleItem[]): Entry[] {
  const entries: Entry[] = [];
  for (const page of pages) {
    const path = `/docs/${page.slug}`;
    const context = plain(page.summary);
    entries.push({
      id: page.slug,
      kind: 'Docs',
      title: page.title,
      context,
      path,
      heading: page.title.toLowerCase(),
      names: '',
      body: context.toLowerCase(),
    });
    for (const section of page.sections) {
      const groups = section.groups?.flatMap((group) =>
        group.items.flatMap((item) => [item.text, ...item.children]),
      );
      entries.push({
        id: `${page.slug}#${section.id}`,
        kind: 'Docs',
        title: section.heading,
        context: page.title,
        path,
        hash: `#${section.id}`,
        heading: section.heading.toLowerCase(),
        names: (section.table?.rows ?? [])
          .map((row) => plain(row[0] ?? ''))
          .join('\n')
          .toLowerCase(),
        body: [section.body, ...(section.bullets ?? []), ...(groups ?? []), section.code?.content]
          .concat(section.table?.rows.flat())
          .filter((text) => text !== undefined)
          .map(plain)
          .join('\n')
          .toLowerCase(),
      });
    }
  }
  for (const example of examples) {
    entries.push({
      id: `example-${example.id}`,
      kind: 'Example',
      title: example.title,
      context: example.description,
      path: '/examples',
      hash: `#${example.id}`,
      heading: example.title.toLowerCase(),
      names: '',
      body: `${example.category}\n${example.description}\n${example.code.content}`.toLowerCase(),
    });
  }
  return entries;
}

function scoreTerm(entry: Entry, term: string): number {
  if (entry.heading === term) return 100;
  if (entry.heading.startsWith(term)) return 60;
  if (entry.heading.includes(term)) return 40;
  if (entry.names.split('\n').some((name) => name.split('(')[0] === term)) return 35;
  if (entry.names.includes(term)) return 20;
  if (entry.body.includes(term)) return 5;
  return 0;
}

/** Entries matching every word in `query`, best first. The changelog ranks below other pages. */
export function search(index: Entry[], query: string): SearchHit[] {
  const phrase = query.trim().toLowerCase();
  if (!phrase) return index.filter((entry) => entry.kind === 'Docs' && !entry.hash);
  const terms = phrase.split(/\s+/);

  return index
    .map((entry) => {
      const scores = terms.map((term) => scoreTerm(entry, term));
      if (scores.includes(0)) return { entry, score: 0 };
      const total = scores.reduce((sum, score) => sum + score, 0) / terms.length;
      const phraseBonus = terms.length > 1 ? scoreTerm(entry, phrase) : 0;
      const old = entry.path === '/docs/changelog' && entry.hash ? 0.2 : 1;
      // Between equal matches, a whole page is the better starting point.
      const wholePage = entry.kind === 'Docs' && !entry.hash ? 10 : 0;
      return { entry, score: (total + phraseBonus + wholePage) * old };
    })
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((match) => match.entry);
}
