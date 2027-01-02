import type { ComponentType } from 'react';
import type { Mon } from '../data/decode';
import type { Family } from '../theme/games';
import type { Fight } from './facts';

/** The screens each console has a drawing of its own for. */
export interface Own {
  Dex: ComponentType<{ mons: Mon[] }>;
  Entry: ComponentType<{ mon: Mon }>;
  Team: ComponentType<{ mons: Mon[] }>;
  Battle: ComponentType<{ fight: Fight }>;
}

const LOADERS: Record<Family, () => Promise<Own>> = {
  gb: () => import('./gb'),
  gbc: () => import('./gbc'),
  gba: () => import('./gba'),
  gamecube: () => import('./gamecube'),
  ds: () => import('./ds'),
  bw: () => import('./bw'),
  '3ds': () => import('./n3ds'),
  switch: () => import('./switch'),
  hisui: () => import('./hisui'),
};

const loaded = new Map<Family, Promise<Own>>();

const failed = new Set<Family>();
/** Lets what failed be fetched again. Until then it stays failed: a fresh
    promise each time it is drawn would ask for it without end. */
export function retryFamilies() {
  failed.forEach((family) => loaded.delete(family));
  failed.clear();
}

/** One console's screens, fetched once. */
export function loadFamily(family: Family) {
  let own = loaded.get(family);
  if (!own) {
    own = LOADERS[family]();
    loaded.set(family, own);
    own.catch(() => failed.add(family));
  }
  return own;
}

export const isFamily = (name: string | undefined): name is Family =>
  name !== undefined && Object.hasOwn(LOADERS, name);
