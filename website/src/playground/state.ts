import { decodePlaygroundState } from '../lib/share';
import { PLAYGROUND_PRESETS } from './presets';
import {
  DEFAULT_PLAYGROUND_OPTIONS,
  type PlaygroundOptions,
  type PlaygroundOutputTab,
  type PlaygroundPreset,
} from './types';

export interface PlaygroundState {
  /** `null` once the schema or input differs from every preset. */
  presetId: string | null;
  schema: string;
  input: string;
  options: PlaygroundOptions;
  tab: PlaygroundOutputTab;
}

export function fromPreset(preset: PlaygroundPreset): PlaygroundState {
  return {
    presetId: preset.id,
    schema: preset.schema,
    input: preset.input,
    options: { ...DEFAULT_PLAYGROUND_OPTIONS, ...preset.options },
    tab: preset.defaultTab,
  };
}

export function findPreset(id: string | null): PlaygroundPreset {
  const preset = PLAYGROUND_PRESETS.find((entry) => entry.id === id) ?? PLAYGROUND_PRESETS[0];
  if (!preset) throw new Error('The playground needs at least one preset');
  return preset;
}

/** Reads `#preset=`, `#z=` and the older `#s=` links. Resolves to `null` for anything else. */
export async function stateFromHash(hash: string): Promise<PlaygroundState | null> {
  if (hash.startsWith('#preset=')) {
    const preset = PLAYGROUND_PRESETS.find((entry) => entry.id === hash.slice(8));
    return preset ? fromPreset(preset) : null;
  }
  const shared = await decodePlaygroundState(hash);
  if (!shared) return null;
  return {
    presetId: null,
    schema: shared.schema,
    input: shared.input,
    options: { ...DEFAULT_PLAYGROUND_OPTIONS, ...shared.options },
    tab: shared.tab ?? 'string',
  };
}
