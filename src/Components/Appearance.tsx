import { createContext, useContext, useState, type ReactNode } from 'react';
import { ACCENTS, MODES, type Accent, type Mode } from '../theme/modern';
import type { Look } from '../theme/preferences';
import { useTheme } from '../theme/ThemeProvider';
import { useSelection } from '../Utils/selection';
import { versionGroupLabel } from '../Utils/text';
import { cn } from '../Utils/cn';
import {
  CheckIcon,
  GamepadIcon,
  MoonIcon,
  PaletteIcon,
  SparkleIcon,
  SunIcon,
  SystemIcon,
} from './Icons';
import { Modal, buttonClass } from './ui';

const LOOKS: Record<Look, { label: string; short: string; about: string }> = {
  modern: {
    label: 'Modern',
    short: 'Modern',
    about: 'A clean wiki, in light or dark.',
  },
  game: {
    label: 'Game themed',
    short: 'Game',
    about: 'Drawn like the menus of the game you pick.',
  },
};
const LOOK_ICONS = { modern: SparkleIcon, game: GamepadIcon };
const LOOK_NAMES = Object.keys(LOOKS) as Look[];

const MODE_LABELS: Record<Mode, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};
const MODE_ICONS = { system: SystemIcon, light: SunIcon, dark: MoonIcon };

const DialogContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
} | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <DialogContext value={{ open, setOpen }}>{children}</DialogContext>;
}

function useAppearanceDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('Appearance needs an <AppearanceProvider>');
  }
  return context;
}

/** The header's switch between the two looks, with its settings beside it. */
export function LookPicker() {
  const { look, update } = useTheme();
  const { setOpen } = useAppearanceDialog();
  const Icon = LOOK_ICONS[look];

  return (
    <>
      <div
        role="group"
        aria-label="Site look"
        className="hidden shrink-0 gap-0.5 rounded-key bg-on-bar/10 p-1 lg:flex"
      >
        {LOOK_NAMES.map((name) => {
          const LookIcon = LOOK_ICONS[name];
          return (
            <button
              key={name}
              type="button"
              aria-pressed={look === name}
              aria-label={LOOKS[name].label}
              title={LOOKS[name].label}
              onClick={() => update({ look: name })}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-key px-2.5 t-small font-bold transition',
                look === name
                  ? 'bg-accent text-on-accent'
                  : 'text-on-bar hover:bg-on-bar/10'
              )}
            >
              <LookIcon className="size-5" />
              <span className="hidden xl:inline">{LOOKS[name].short}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Appearance: ${LOOKS[look].label}`}
        title="Appearance"
        className="flex size-[min(2.75rem,12vw)] shrink-0 items-center justify-center rounded-key bg-on-bar/10 transition hover:bg-on-bar/20"
      >
        <Icon className="size-[min(1.5rem,6vw)] lg:hidden" />
        <PaletteIcon className="hidden size-6 lg:block" />
      </button>
    </>
  );
}

function ModernSettings() {
  const { mode, accent, update } = useTheme();
  return (
    <>
      <fieldset>
        <legend className="mb-2 t-h3">Light or dark</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((name) => {
            const Icon = MODE_ICONS[name];
            return (
              <button
                key={name}
                type="button"
                aria-pressed={mode === name}
                onClick={() => update({ mode: name })}
                className={cn(
                  buttonClass(mode === name ? 'primary' : 'secondary', 'md'),
                  'px-2'
                )}
              >
                <Icon className="size-5 shrink-0" />
                {MODE_LABELS[name]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 t-h3">Accent colour</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(ACCENTS) as Accent[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={accent === name}
              onClick={() => update({ accent: name })}
              className={cn(
                'flex items-center gap-2.5 row row-hover p-2 text-left t-small font-bold transition',
                accent === name && 'border-link!'
              )}
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: `linear-gradient(135deg, ${ACCENTS[name].light} 50%, ${ACCENTS[name].dark} 50%)`,
                }}
              >
                {accent === name && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-surface text-ink">
                    <CheckIcon className="size-3.5" />
                  </span>
                )}
              </span>
              {ACCENTS[name].label}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}

function GameSettings() {
  const { design } = useTheme();
  const { shownGame, openSelector } = useSelection();
  const { setOpen } = useAppearanceDialog();
  return (
    <section>
      <h3 className="mb-2 t-h3">
        {shownGame ? versionGroupLabel(shownGame) : 'No game chosen'}
      </h3>
      <p className="mb-3 t-body text-muted">
        {shownGame
          ? `Every game has its own design. This one follows the ${design?.console}.`
          : 'Every game has its own design. Until you pick one, the site looks like Platinum.'}
      </p>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          openSelector();
        }}
        className={buttonClass('primary', 'md')}
      >
        Choose a game
      </button>
    </section>
  );
}

export function AppearanceDialog() {
  const { look, update } = useTheme();
  const { open, setOpen } = useAppearanceDialog();
  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Appearance">
      <div className="space-y-6">
        <div
          role="group"
          aria-label="Look"
          className="grid gap-3 sm:grid-cols-2"
        >
          {LOOK_NAMES.map((name) => {
            const Icon = LOOK_ICONS[name];
            return (
              <button
                key={name}
                type="button"
                aria-pressed={look === name}
                onClick={() => update({ look: name })}
                className={cn(
                  'flex items-center gap-3 row row-hover p-4 text-left transition',
                  look === name && 'border-link! ring-2 ring-link'
                )}
              >
                <Icon className="size-8 shrink-0" />
                <span>
                  <span className="block t-h3">{LOOKS[name].label}</span>
                  <span className="mt-1 block t-small text-muted">
                    {LOOKS[name].about}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {look === 'modern' ? <ModernSettings /> : <GameSettings />}
      </div>
    </Modal>
  );
}
