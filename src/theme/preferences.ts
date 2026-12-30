import { ACCENTS, MODES, type Accent, type Mode } from './modern';

export type Look = 'modern' | 'game';

export interface Preferences {
  look: Look;
  mode: Mode;
  accent: Accent;
}

/** Reads stored preferences, ignoring anything it doesn't recognise. */
export function readPreferences(stored: string | null): Preferences {
  let saved: Partial<Record<keyof Preferences, unknown>> = {};
  try {
    saved = Object(JSON.parse(stored ?? 'null'));
  } catch {
    // junk in storage; start fresh
  }
  return {
    look: saved.look === 'game' ? 'game' : 'modern',
    mode: MODES.find((mode) => mode === saved.mode) ?? 'system',
    accent:
      typeof saved.accent === 'string' && Object.hasOwn(ACCENTS, saved.accent)
        ? (saved.accent as Accent)
        : 'ink',
  };
}
