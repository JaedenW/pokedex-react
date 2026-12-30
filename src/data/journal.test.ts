import { describe, expect, it } from 'vitest';
import { cleanJournal, EMPTY, POCKET, reduce } from './journal';

describe('what is kept in the browser', () => {
  it('marks and unmarks what is caught, game by game', () => {
    const one = reduce(EMPTY, {
      do: 'catch',
      game: 'platinum',
      ids: [387, 390],
      on: true,
    });
    expect(one.caught).toEqual({ platinum: [387, 390] });
    const two = reduce(one, {
      do: 'catch',
      game: 'platinum',
      ids: [387],
      on: false,
    });
    expect(two.caught.platinum).toEqual([390]);
    expect(two.caught['red-blue']).toBeUndefined();
  });

  it('keeps a pocket of a few, dropping the oldest', () => {
    const full = Array.from(
      { length: POCKET + 1 },
      (_, i) => `mon-${i}`
    ).reduce((journal, slug) => reduce(journal, { do: 'pocket', slug }), EMPTY);
    expect(full.pocket).toHaveLength(POCKET);
    expect(full.pocket[0]).toBe('mon-1');
    expect(reduce(full, { do: 'pocket', slug: 'mon-1' }).pocket).not.toContain(
      'mon-1'
    );
    expect(reduce(full, { do: 'empty' }).pocket).toEqual([]);
  });

  it('remembers the last few pages, newest first and once each', () => {
    const visit = (journal: typeof EMPTY, to: string) =>
      reduce(journal, { do: 'visit', page: { to, label: to } });
    const seen = ['/a', '/b', '/a'].reduce(visit, EMPTY).recent;
    expect(seen.map((p) => p.to)).toEqual(['/a', '/b']);
  });

  it('survives whatever is in storage', () => {
    expect(cleanJournal(null)).toEqual(EMPTY);
    expect(cleanJournal('x')).toEqual(EMPTY);
    expect(
      cleanJournal({
        caught: { platinum: [1, 'x', 2.5, 2], bad: 7 },
        team: { platinum: 'garchomp', bad: {} },
        pocket: ['a', 3],
        recent: [
          { to: 'https://elsewhere', label: 'x' },
          { to: '/a', label: 'A' },
        ],
      })
    ).toEqual({
      caught: { platinum: [1, 2] },
      team: { platinum: 'garchomp' },
      pocket: ['a'],
      recent: [{ to: '/a', label: 'A' }],
    });
  });
});
