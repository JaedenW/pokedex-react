import { describe, expect, it } from 'vitest';
import { nameOf, parentOf, sectionOf } from './pages';

describe('pages', () => {
  it('belong to one of the places in the dock', () => {
    expect(sectionOf('/')).toBe('journey');
    expect(sectionOf('/location/valley-windworks')).toBe('journey');
    expect(sectionOf('/battle/milotic')).toBe('team');
    expect(sectionOf('/pokemon/garchomp')).toBe('dex');
    expect(sectionOf('/games')).toBeNull();
  });
  it('have a page above them when nothing led there', () => {
    expect(parentOf('/pokemon/garchomp')).toBe('/dex');
    expect(parentOf('/move/surf')).toBe('/dex?kind=moves');
    expect(parentOf('/battle/milotic')).toBe('/team');
    expect(parentOf('/dex')).toBeNull();
  });
  it('are named without waiting for anything', () => {
    expect(nameOf('/dex?type=ice')).toEqual({ label: 'Dex' });
    expect(nameOf('/dex?kind=moves')).toEqual({ label: 'Moves' });
    expect(nameOf('/pokemon/mr-mime')).toEqual({ label: 'Mr. Mime' });
    expect(nameOf('/battle/milotic')).toEqual({ label: 'Against Milotic' });
    expect(nameOf('/games')).toEqual({ label: 'Choose a game' });
    expect(nameOf('/guide/egg-group/monster')).toEqual({ label: 'Monster' });
  });
});
