import React, { type ReactNode } from 'react';
import { PartBoundary } from '../Components/ErrorBoundary';
import type { GameMove, Mon, Place } from '../data/decode';
import { useTheme } from '../theme/ThemeProvider';
import type { Family } from '../theme/games';
import { isFamily, loadFamily } from './families';

const loadConsole = () => import('./Console');
const Console = React.lazy(loadConsole);

// index.html has already put the last look back, so there's no need to wait
// for a page to ask
const { look: lastLook, family: lastFamily } =
  globalThis.document?.documentElement.dataset ?? {};
if (lastLook === 'game' && isFamily(lastFamily)) {
  loadConsole().catch(() => {});
  loadFamily(lastFamily).catch(() => {});
}

export interface Answer {
  to: string;
  name: string;
  note?: string;
  type?: string;
}
export type ScreenProps =
  | { name: 'journey' | 'box' }
  | { name: 'dex'; mons?: Mon[] }
  | { name: 'entry'; mon: Mon }
  | { name: 'team'; mons: Mon[] }
  | {
      name: 'battle';
      mon: Mon;
      fighters: { mon: Mon; moves?: string[] }[];
    }
  | { name: 'place'; place: Place }
  | { name: 'move'; move: GameMove }
  | { name: 'pocket'; mons: Mon[] }
  | {
      name: 'ask';
      words: string;
      answers: Answer[];
      onWords: (words: string) => void;
    };

/** Width over height of a console's two screens, to hold their place. */
const SHAPE: Record<Family, [number, number]> = {
  gb: [160 / 144, 160 / 144],
  gbc: [160 / 144, 160 / 144],
  gba: [240 / 160, 240 / 160],
  gamecube: [320 / 240, 320 / 240],
  ds: [256 / 192, 256 / 192],
  bw: [256 / 192, 256 / 192],
  '3ds': [400 / 240, 320 / 240],
  switch: [320 / 220, 320 / 220],
  hisui: [320 / 220, 320 / 220],
};

const Dark = ({ family }: { family: Family }): ReactNode => (
  <div className="console-duo" data-family={family} aria-hidden="true">
    {SHAPE[family].map((ratio, index) => (
      <div
        key={index}
        style={{ aspectRatio: ratio }}
        className="rounded bg-black/40"
      />
    ))}
  </div>
);

/** Whether a console is drawn above the page, so it needn't show faces again. */
export function useDrawn() {
  const { look, design } = useTheme();
  return look === 'game' && Boolean(design);
}

/**
 * A page as the chosen game would have drawn it, on the console's own screens.
 * It shows what the page is showing and leads to the same places; everything
 * on it is in the page below as well. Only in the game look, and only then is
 * any of it fetched.
 */
export default function Screen(props: ScreenProps) {
  const { look, design } = useTheme();
  if (look !== 'game' || !design) return null;
  // alongside the rest rather than after it
  loadFamily(design.family).catch(() => {});
  return (
    <PartBoundary resetKey={props.name}>
      <React.Suspense fallback={<Dark family={design.family} />}>
        <Console {...props} design={design} />
      </React.Suspense>
    </PartBoundary>
  );
}
