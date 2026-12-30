import { EXAMPLES } from 'virtual:examples';
import { Play } from 'lucide-react';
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
      <h1 className="text-3xl font-extrabold sm:text-4xl">Examples</h1>
      <p className="mt-3 max-w-[60ch] text-muted-foreground">
        Short recipes to copy into your project. Most open in the playground, where you can change
        the schema and input.
      </p>

      <fieldset className="mt-8 flex flex-wrap gap-2">
        <legend className="sr-only">Show examples about</legend>
        {EXAMPLE_CATEGORIES.map((name) => (
          <Button
            key={name}
            type="button"
            variant="outline"
            aria-pressed={name === category}
            onClick={() => setCategory(name)}
            className="aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground dark:aria-pressed:border-primary dark:aria-pressed:bg-accent"
          >
            {name}
          </Button>
        ))}
      </fieldset>

      <div key={category} className="panel-in mt-8 grid items-start gap-6 lg:grid-cols-2">
        {visible.map((item) => (
          <article
            key={item.id}
            id={item.id}
            className="card-hover min-w-0 rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold">{item.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              </div>
              {item.presetId && (
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link
                      to="/playground"
                      hash={`#preset=${item.presetId}`}
                      aria-label={`Open ${item.title} in the playground`}
                    >
                      <Play />
                      Open
                    </Link>
                  }
                />
              )}
            </div>
            <div className="mt-4 grid gap-3">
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
