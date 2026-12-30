import { describe, expect, it } from 'vitest';
import { cleanTeams } from './teams';

describe('teams kept in the browser', () => {
  it('survive whatever is in storage', () => {
    expect(cleanTeams(null)).toEqual({});
    expect(cleanTeams('x')).toEqual({});
    expect(cleanTeams({ team: 7 })).toEqual({});
    expect(cleanTeams({ team: { platinum: 'garchomp', bad: {} } })).toEqual({
      platinum: 'garchomp',
    });
  });

  it('are read from beside what is no longer kept', () => {
    expect(
      cleanTeams({ caught: { platinum: [1] }, team: { emerald: 'mudkip' } })
    ).toEqual({ emerald: 'mudkip' });
  });
});
