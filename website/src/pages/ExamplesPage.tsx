import { Play } from 'lucide-react';
import { useState } from 'react';
import { CodeBlock } from '@/components/CodeBlock';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { EXAMPLE_CATEGORIES, EXAMPLES, type ExampleCategory } from '@/data/examples';

export function ExamplesPage() {
  const [category, setCategory] = useState<ExampleCategory>('All');

  const visible = category === 'All' ? EXAMPLES : EXAMPLES.filter((ex) => ex.category === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Examples
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Practical recipes for privacy redaction, form validation, RFC 9457 APIs, CLI diagnostics,
          i18n presets, and Standard Schema v1. Open any supported example straight in the live
          playground.
        </p>
      </div>

      <div className="mt-8 overflow-x-auto pb-1">
        <ToggleGroup
          value={[category]}
          onValueChange={(values) => {
            const next = values[0] as ExampleCategory | undefined;
            if (next) setCategory(next);
          }}
          spacing={1}
          variant="outline"
          aria-label="Filter examples by category"
        >
          {EXAMPLE_CATEGORIES.map((cat) => (
            <ToggleGroupItem key={cat} value={cat} className="px-3">
              {cat}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div key={category} className="vve-panel-in mt-8 grid gap-6 lg:grid-cols-2">
        {visible.map((ex) => (
          <Card key={ex.id} className="vve-card-hover min-w-0">
            <CardHeader>
              <CardTitle>{ex.title}</CardTitle>
              <CardDescription>{ex.description}</CardDescription>
              {ex.presetId && (
                <CardAction>
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <Link to="/playground" hash={`#preset=${ex.presetId}`}>
                        <Play data-icon="inline-start" />
                        <span>Open</span>
                      </Link>
                    }
                  />
                </CardAction>
              )}
            </CardHeader>

            <CardContent className="flex flex-1 flex-col gap-3">
              <CodeBlock compact title="usage.ts" language="ts" code={ex.code} />
              <CodeBlock compact title="output" code={ex.preview} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
