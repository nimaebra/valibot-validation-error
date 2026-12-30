import { EXAMPLES } from 'virtual:examples';
import { useState } from 'react';
import { CodeBlock } from '@/components/CodeBlock';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import { EXAMPLE_CATEGORIES, type ExampleCategory } from '@/data/examples';
import { useHashScroll } from '@/lib/useHashScroll';

export function ExamplesPage() {
  const [category, setCategory] = useState<ExampleCategory>('All');
  useHashScroll();
  const visible = EXAMPLES.filter((item) => category === 'All' || item.category === category);

  return (
    <div className="wrap py-12">
      <h1 className="text-4xl sm:text-5xl">Examples</h1>
      <p className="mt-4 max-w-[58ch] text-lg text-muted-foreground">
        Short recipes to copy into your project. Most open in the playground, where you can change
        the schema and input.
      </p>

      <fieldset className="mt-8 flex flex-wrap gap-2">
        <legend className="sr-only">Show examples about</legend>
        {EXAMPLE_CATEGORIES.map((name) => (
          <Button
            key={name}
            type="button"
            variant={name === category ? 'default' : 'outline'}
            aria-pressed={name === category}
            onClick={() => setCategory(name)}
          >
            {name}
          </Button>
        ))}
      </fieldset>

      <div className="mt-10">
        {visible.map((item) => (
          <article
            key={item.id}
            id={item.id}
            className="grid gap-x-12 gap-y-5 border-t border-border py-9 lg:grid-cols-[2fr_3fr]"
          >
            <div>
              <h2 className="text-2xl">{item.title}</h2>
              <p className="mt-2 max-w-[48ch] text-muted-foreground">{item.description}</p>
              {item.presetId && (
                <Link
                  to="/playground"
                  hash={`#preset=${item.presetId}`}
                  className="text-link mt-2 inline-flex min-h-11 items-center"
                >
                  Open in the playground
                </Link>
              )}
            </div>
            <div className="grid min-w-0 gap-3">
              <CodeBlock title={item.code.title} code={item.code.content} html={item.code.html} />
              <CodeBlock
                title={item.preview.title}
                code={item.preview.content}
                html={item.preview.html}
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
