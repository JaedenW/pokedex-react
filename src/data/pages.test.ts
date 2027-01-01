import { describe, expect, it } from 'vitest';
import { nameOf, parentOf, sectionOf } from './pages';

describe('pages', () => {
  it('belong to one of the places in the dock', () => {
    expect(sectionOf('/dex')).toBe('dex');
    expect(sectionOf('/location/valley-windworks')).toBe('dex');
    expect(sectionOf('/battle/milotic')).toBe('team');
    expect(sectionOf('/pokemon/garchomp')).toBe('dex');
    expect(sectionOf('/games')).toBeNull();
  });
  it('have a page above them when nothing led there', () => {
    expect(parentOf('/pokemon/garchomp')).toBe('/dex');
    expect(parentOf('/location/route-201')).toBe('/dex?kind=places');
    expect(parentOf('/move/surf')).toBe('/dex?kind=moves');
    expect(parentOf('/battle/milotic')).toBe('/team');
    expect(parentOf('/dex')).toBeNull();
  });
  it('are named without waiting for anything', () => {
    expect(nameOf('/dex?type=ice')).toEqual({ label: 'Dex' });
    expect(nameOf('/dex?kind=moves')).toEqual({ label: 'Moves' });
    expect(nameOf('/pokemon/mr-mime')).toEqual({ label: 'Mr. Mime' });
    expect(nameOf('/battle/milotic')).toEqual({ label: 'Against Milotic' });
    expect(nameOf('/generation/generation-iv')).toEqual({
      label: 'Generation IV',
    });
    expect(nameOf('/guide/egg-group')).toEqual({ label: 'Egg groups' });
    expect(nameOf('/games')).toEqual({ label: 'Choose a game' });
    expect(nameOf('/guide/egg-group/monster')).toEqual({ label: 'Monster' });
  });
});

it('takes names every object has for plain addresses', () => {
  expect(parentOf('/constructor')).toBeNull();
  expect(sectionOf('/toString')).toBe('dex');
  expect(typeof nameOf('/constructor').label).toBe('string');
});
