import type { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
      <label htmlFor={id} className="mb-1 block font-mono text-xs">
        {label}
      </label>
      {children}
    </div>
  );
}

export function OptionsPanel({ options, onChange }: OptionsPanelProps) {
  const check = (key: KeysOf<boolean>, label: string) => (
    // biome-ignore lint/a11y/noLabelWithoutControl: Checkbox renders the labelled input
    <label className="flex min-h-8 cursor-pointer items-center gap-2.5 font-mono text-xs max-md:min-h-11 pointer-coarse:min-h-11">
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
        className="font-mono"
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
        className="font-mono"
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
        <SelectTrigger id={`option-${key}`} className="w-full font-mono">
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
          {check('includeReceived', 'includeReceived')}
          {field('redactPathsText', 'redactPaths (comma separated)', 'password, auth.*')}
        </>
      ),
    },
    {
      id: 'message',
      label: 'Message',
      controls: (
        <>
          {field('prefix', 'prefix', 'Empty uses the language default')}
          {choice('locale', 'locale', LOCALES)}
          {number('maxIssuesInMessage', 'maxIssuesInMessage', 1, 99)}
          {check('capitalize', 'capitalize')}
          {check('deduplicate', 'deduplicate')}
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
          {number('httpStatus', 'status', 100, 599)}
          {field('httpInstance', 'instance')}
          {check('cliGroupByPath', 'groupByPath')}
          {check('cliShowMetadata', 'showMetadata')}
        </>
      ),
    },
  ];

  return groups.map((group) => (
    <fieldset key={group.id} className="grid gap-3 border-border not-first:mt-5 not-first:border-t">
      <legend className="float-left w-full pt-4 text-sm font-semibold">{group.label}</legend>
      {group.controls}
    </fieldset>
  ));
}
