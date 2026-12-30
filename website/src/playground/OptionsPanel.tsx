import { type ReactNode, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { PlaygroundOptions } from './types';

const LOCALES = [
  'en',
  'de',
  'es',
  'fr',
  'pt',
  'ja',
  'zh',
  'fa',
  'ar',
  'it',
  'ko',
  'nl',
  'pl',
  'ru',
  'tr',
  'uk',
] as const;

type KeysOf<T> = {
  [K in keyof PlaygroundOptions]: PlaygroundOptions[K] extends T ? K : never;
}[keyof PlaygroundOptions];

interface OptionsPanelProps {
  options: PlaygroundOptions;
  onChange: (patch: Partial<PlaygroundOptions>) => void;
}

function Labelled({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

export function OptionsPanel({ options, onChange }: OptionsPanelProps) {
  const [open, setOpen] = useState<string | null>('privacy');

  const check = (key: KeysOf<boolean>, label: string) => (
    // biome-ignore lint/a11y/noLabelWithoutControl: Checkbox renders the labelled input
    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm max-md:min-h-11 pointer-coarse:min-h-11">
      <Checkbox
        checked={options[key]}
        onCheckedChange={(checked) => onChange({ [key]: checked })}
      />
      {label}
    </label>
  );

  const field = (key: KeysOf<string>, label: string, placeholder?: string) => (
    <Labelled id={`option-${key}`} label={label}>
      <Input
        id={`option-${key}`}
        value={options[key]}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) => onChange({ [key]: event.target.value })}
      />
    </Labelled>
  );

  const number = (key: KeysOf<number>, label: string, min: number, max: number) => (
    <Labelled id={`option-${key}`} label={label}>
      <Input
        id={`option-${key}`}
        type="number"
        min={min}
        max={max}
        value={options[key]}
        onChange={(event) =>
          onChange({ [key]: Math.min(max, Math.max(min, Number(event.target.value) || min)) })
        }
      />
    </Labelled>
  );

  const choice = <K extends 'pathFormat' | 'unionStrategy' | 'locale'>(
    key: K,
    label: string,
    values: readonly PlaygroundOptions[K][],
  ) => (
    <Labelled id={`option-${key}`} label={label}>
      <Select
        value={options[key]}
        onValueChange={(value) => value && onChange({ [key]: value } as Partial<PlaygroundOptions>)}
      >
        <SelectTrigger id={`option-${key}`} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {values.map((value) => (
            <SelectItem key={value} value={value}>
              {value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Labelled>
  );

  const groups = [
    {
      id: 'privacy',
      label: 'Privacy',
      controls: (
        <>
          {check('includeReceived', 'includeReceived: show typed values')}
          {field('redactPathsText', 'redactPaths, separated by commas', 'password, auth.*')}
        </>
      ),
    },
    {
      id: 'message',
      label: 'Message',
      controls: (
        <>
          {field('prefix', 'prefix', 'Empty uses the language default')}
          {choice('locale', 'Language preset', LOCALES)}
          {number('maxIssuesInMessage', 'maxIssuesInMessage', 1, 99)}
          <div>
            {check('capitalize', 'capitalize')}
            {check('deduplicate', 'deduplicate')}
          </div>
        </>
      ),
    },
    {
      id: 'paths',
      label: 'Paths and unions',
      controls: (
        <>
          {choice('pathFormat', 'pathFormat', ['dot', 'bracket', 'pointer'])}
          {choice('unionStrategy', 'unionStrategy', ['smart', 'parent', 'flatten'])}
          {check('includePath', 'includePath')}
        </>
      ),
    },
    {
      id: 'output',
      label: 'API and terminal',
      controls: (
        <>
          {number('httpStatus', 'API status', 100, 599)}
          {field('httpInstance', 'API instance')}
          {check('cliGroupByPath', 'Terminal: groupByPath')}
          {check('cliShowMetadata', 'Terminal: showMetadata')}
        </>
      ),
    },
  ];
  const active = groups.find((group) => group.id === open);

  return (
    <section
      aria-label="Options"
      className="@container rounded-lg border border-border bg-card p-3 lg:p-2"
    >
      <div className="flex flex-wrap gap-1">
        {groups.map((group) => (
          <button
            key={group.id}
            type="button"
            aria-expanded={group.id === open}
            aria-controls="option-group"
            onClick={() => setOpen(group.id === open ? null : group.id)}
            className={cn(
              'min-h-10 cursor-pointer rounded-md px-3 text-sm font-medium text-muted-foreground hover:text-foreground max-md:min-h-11 pointer-coarse:min-h-11',
              group.id === open && 'bg-secondary text-foreground',
            )}
          >
            {group.label}
          </button>
        ))}
      </div>
      <div
        id="option-group"
        hidden={!active}
        className={cn(active && 'grid items-end gap-x-5 gap-y-3 px-2 pt-3 pb-2 @md:grid-cols-2')}
      >
        {active?.controls}
      </div>
    </section>
  );
}
