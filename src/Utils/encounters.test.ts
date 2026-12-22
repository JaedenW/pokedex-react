import { describe, expect, it } from 'vitest';
import { summarise } from './encounters';
import type { EncounterDetail } from '../types/pokeapi';

const named = (name: string) => ({ name, url: '' });
const row = (
  chance: number,
  conditions: string[] = [],
  level = 5,
  method = 'walk'
): EncounterDetail => ({
  chance,
  min_level: level,
  max_level: level,
  method: named(method),
  condition_values: conditions.map(named),
});
const lines = (rows: EncounterDetail[]) =>
  summarise(rows).map((line) => [line.when, line.chance]);

describe('summarise', () => {
  it('adds up slots that need nothing special', () => {
    expect(summarise([row(60, [], 20), row(30, [], 25)])).toEqual([
      { method: 'walk', when: '', minLevel: 20, maxLevel: 25, chance: 90 },
    ]);
  });

  it('counts the usual state of the game as nothing special', () => {
    expect(
      lines([row(20, ['swarm-no']), row(5), row(4, ['slot2-none'])])
    ).toEqual([['', 29]]);
  });

  it('leaves out states that change nothing', () => {
    expect(
      lines([row(4, ['slot2-none']), row(4, ['slot2-ruby']), row(5)])
    ).toEqual([['', 9]]);
  });

  it('gives the whole chance in each state', () => {
    expect(lines([row(40), row(10, ['time-day'])])).toEqual([
      ['Day', 50],
      ['Otherwise', 40],
    ]);
  });

  it('joins states with the same chance', () => {
    expect(lines([row(10, ['time-night']), row(10, ['time-morning'])])).toEqual(
      [['Night or Morning', 10]]
    );
  });

  it('never adds up states that exclude each other', () => {
    const rows = ['weather-normal', 'weather-raining'].flatMap((weather) => [
      row(100, [weather, 'story-progress-before-hall-of-fame'], 42),
      row(100, [weather, 'story-progress-hall-of-fame'], 60),
    ]);
    expect(summarise(rows)).toEqual([
      {
        method: 'walk',
        when: 'Normal weather or Raining, Before Hall Of Fame',
        minLevel: 42,
        maxLevel: 42,
        chance: 100,
      },
      {
        method: 'walk',
        when: 'Normal weather or Raining, Hall Of Fame',
        minLevel: 60,
        maxLevel: 60,
        chance: 100,
      },
    ]);
  });

  it('never goes over 100%', () => {
    expect(lines([row(100, [], 10), row(100, [], 20)])).toEqual([['', 100]]);
  });

  it('words conditions for a reader', () => {
    expect(lines([row(20, ['swarm-yes'])])).toEqual([['During a swarm', 20]]);
    expect(lines([row(20, ['radar-on'])])).toEqual([
      ['With the Poké Radar', 20],
    ]);
    expect(lines([row(4, ['slot2-firered'])])).toEqual([
      ['FireRed in the GBA slot', 4],
    ]);
  });
});
