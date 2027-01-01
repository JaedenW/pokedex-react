import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useSelection } from '../Utils/selection';
import { fontsHref } from './fonts';
import { GAME_DESIGNS, designName, type GameDesign } from './games';
import { modernTokens } from './modern';
import { readPreferences, type Preferences } from './preferences';

const STORAGE_KEY = 'pokedex.appearance';
/** What index.html puts back before the first paint */
const PAINT_KEY = 'pokedex.paint';

const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null; // storage can be unavailable
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // the choice simply won't outlive the visit
    }
  },
};

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');
const useSystemDark = () =>
  useSyncExternalStore(
    (changed) => {
      const query = darkQuery();
      query.addEventListener('change', changed);
      return () => query.removeEventListener('change', changed);
    },
    () => darkQuery().matches
  );

interface ThemeContextValue extends Preferences {
  /** The design of the chosen game; null in the modern look */
  design: GameDesign | null;
  update: (change: Partial<Preferences>) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(() =>
    readPreferences(storage.get(STORAGE_KEY))
  );
  const { look, mode, accent } = preferences;
  // as named in the header, so the two change together
  const { shownGame: game } = useSelection();
  const systemDark = useSystemDark();
  const shade = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
  const name = designName(game);
  const design = look === 'game' ? GAME_DESIGNS[name] : null;

  useLayoutEffect(() => {
    const root = document.documentElement;
    const tokens = design?.tokens ?? modernTokens(shade, accent);
    const css = Object.entries(tokens)
      .map(([token, value]) => `--${token}:${value}`)
      .join(';');
    const data = {
      look,
      family: design?.family ?? 'modern',
      pattern: design?.pattern ?? 'plain',
      game: design ? name : '',
    };
    root.style.cssText = css;
    // light or dark follows the page itself, as two games are dark
    root.style.colorScheme = isDark(tokens.page) ? 'dark' : 'light';
    Object.assign(root.dataset, data);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', tokens.bar);

    const fonts = fontsHref(data.family, name);
    let link = document.querySelector<HTMLLinkElement>('#theme-fonts');
    if (!link) {
      link = document.createElement('link');
      link.id = 'theme-fonts';
      link.rel = 'stylesheet';
      document.head.append(link);
    }
    if (link.getAttribute('href') !== fonts) link.href = fonts;

    const paint = JSON.stringify({
      css: root.style.cssText,
      data,
      fonts,
      bar: tokens.bar,
    });
    storage.set(PAINT_KEY, paint);
    try {
      sessionStorage.setItem(PAINT_KEY, paint); // tabs can differ in game
    } catch {
      // only the first paint after a reload is affected
    }
  }, [design, look, name, shade, accent]);

  const update = useCallback(
    (change: Partial<Preferences>) =>
      setPreferences((previous) => {
        const next = { ...previous, ...change };
        storage.set(STORAGE_KEY, JSON.stringify(next));
        return next;
      }),
    []
  );

  const value = useMemo(
    () => ({ ...preferences, design, update }),
    [preferences, design, update]
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

const isDark = (hex: string) => parseInt(hex.slice(3, 5), 16) < 0x80;

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return context;
}
