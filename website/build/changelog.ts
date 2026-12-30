import type { DocSection } from '../src/data/docs.ts';

/** Turns `CHANGELOG.md` into docs sections, one per release. */
export function parseChangelog(markdown: string): DocSection[] {
  const sections: DocSection[] = [];
  let section: DocSection | undefined;
  let group: NonNullable<DocSection['groups']>[number] | undefined;

  for (const line of markdown.split('\n')) {
    const release = /^## (.+)$/.exec(line);
    if (release?.[1]) {
      const heading = release[1].trim();
      section = {
        id: `v${heading.replace(/[^0-9a-z]+/gi, '-').toLowerCase()}`,
        heading,
        body: '',
        groups: [],
      };
      group = undefined;
      sections.push(section);
      continue;
    }
    if (!section) continue;

    const subheading = /^### (.+)$/.exec(line);
    if (subheading?.[1]) {
      group = { heading: subheading[1].trim(), items: [] };
      section.groups?.push(group);
      continue;
    }

    const bullet = /^(\s*)- (.+)$/.exec(line);
    if (bullet?.[2]) {
      if (!group) {
        group = { heading: '', items: [] };
        section.groups?.push(group);
      }
      const parent = group.items.at(-1);
      if (bullet[1] && parent) parent.children.push(bullet[2]);
      else group.items.push({ text: bullet[2], children: [] });
      continue;
    }

    const text = line.trim();
    if (!text) continue;
    if (group) {
      const last = group.items.at(-1);
      if (last) last.text += ` ${text}`;
      else group.intro = group.intro ? `${group.intro} ${text}` : text;
    } else {
      section.body = section.body ? `${section.body} ${text}` : text;
    }
  }
  return sections;
}
