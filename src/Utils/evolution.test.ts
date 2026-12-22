import { describe, expect, it } from 'vitest';
import { describeEvolution, evolutionWays } from './evolution';

const named = (name: string) => ({ name, url: '' });

describe('describeEvolution', () => {
  it('describes a level requirement', () => {
    expect(
      describeEvolution({ trigger: named('level-up'), min_level: 16 })
    ).toBe('Level 16');
  });

  it('describes item use', () => {
    expect(
      describeEvolution({
        trigger: named('use-item'),
        item: named('thunder-stone'),
      })
    ).toBe('Use Thunder Stone');
  });

  it('describes trades, with and without a held item', () => {
    expect(describeEvolution({ trigger: named('trade') })).toBe('Trade');
    expect(
      describeEvolution({
        trigger: named('trade'),
        held_item: named('metal-coat'),
      })
    ).toBe('Trade, holding Metal Coat');
  });

  it('combines friendship with the time of day', () => {
    expect(
      describeEvolution({
        trigger: named('level-up'),
        min_happiness: 160,
        time_of_day: 'day',
      })
    ).toBe('Level up, friendship 160+, during the day');
  });

  it('describes stat-based branches like Tyrogue', () => {
    expect(
      describeEvolution({
        trigger: named('level-up'),
        min_level: 20,
        relative_physical_stats: 1,
      })
    ).toBe('Level 20, Attack higher than Defense');
    expect(
      describeEvolution({
        trigger: named('level-up'),
        min_level: 20,
        relative_physical_stats: 0,
      })
    ).toBe('Level 20, Attack equal to Defense');
  });

  it('describes move and gender requirements', () => {
    expect(
      describeEvolution({
        trigger: named('level-up'),
        known_move_type: named('fairy'),
        min_affection: 2,
      })
    ).toBe('Level up, knowing a Fairy-type move, affection 2+');
    expect(
      describeEvolution({
        trigger: named('level-up'),
        min_level: 32,
        gender: 1,
      })
    ).toBe('Level 32, female only');
  });

  it('falls back to a plain level up', () => {
    expect(describeEvolution({ trigger: named('level-up') })).toBe('Level up');
  });
});

describe('newer evolution methods', () => {
  const describeTrigger = (trigger: string, rest = {}) =>
    describeEvolution({ trigger: named(trigger), ...rest });

  it('says what to do instead of "Level up"', () => {
    expect(
      describeTrigger('use-move', {
        used_move: named('rage-fist'),
        min_move_count: 20,
      })
    ).toBe('Use Rage Fist 20 times, then level up');
    expect(
      describeTrigger('strong-style-move', {
        used_move: named('barb-barrage'),
        min_move_count: 20,
      })
    ).toBe('Use Barb Barrage 20 times in Strong Style');
    expect(describeTrigger('gimmighoul-coins')).toBe(
      'Level up with 999 Gimmighoul Coins'
    );
    expect(describeTrigger('three-defeated-bisharp')).toBe(
      "Defeat three Bisharp that hold a Leader's Crest, then level up"
    );
    expect(describeTrigger('meltan-candies')).toBe(
      'Use 400 Meltan Candies in Pokémon GO'
    );
    expect(describeTrigger('level-up', { min_steps: 1000 })).toBe(
      'Level up, after walking 1000 steps together'
    );
    expect(
      describeTrigger('level-up', { min_level: 38, needs_multiplayer: true })
    ).toBe('Level 38, while playing with others');
    expect(describeTrigger('recoil-damage', { min_damage_taken: 294 })).toBe(
      'Lose 294 HP to recoil without fainting'
    );
  });
});

describe('evolutionWays', () => {
  const way = (version_group: string, rest: object, is_default = false) => ({
    version_group: named(version_group),
    is_default,
    trigger: named('level-up'),
    ...rest,
  });
  const stone = (item: string) => ({
    trigger: named('use-item'),
    item: named(item),
  });
  const slowbro = [
    way('red-blue', { min_level: 37 }, true),
    way(
      'the-isle-of-armor',
      {
        ...stone('galarica-cuff'),
        required_pokemon_form: named('slowpoke-galar'),
        evolved_pokemon_form: named('slowbro-galar'),
      },
      true
    ),
  ];
  const magnezone = [
    way('diamond-pearl', { location: named('mt-coronet') }),
    way('black-white', { location: named('chargestone-cave') }),
    way('sword-shield', stone('thunder-stone'), true),
  ];

  it('keeps forms apart', () => {
    expect(evolutionWays(slowbro, 'slowbro', 'slowpoke', null).ways).toEqual([
      { form: null, text: 'Level 37' },
      { form: 'Galar', text: 'Use Galarica Cuff' },
    ]);
  });

  it('hides forms that did not exist in the game', () => {
    expect(
      evolutionWays(slowbro, 'slowbro', 'slowpoke', 'platinum').ways
    ).toEqual([{ form: null, text: 'Level 37' }]);
  });

  it('names the form it evolves from when only that form can', () => {
    const details = [
      way(
        'sword-shield',
        { min_level: 28, required_pokemon_form: named('meowth-galar') },
        true
      ),
    ];
    expect(evolutionWays(details, 'perrserker', 'meowth', null).ways).toEqual([
      { form: 'From Galar', text: 'Level 28' },
    ]);
  });

  it('uses the method of the chosen game', () => {
    const inGame = (game: string) =>
      evolutionWays(magnezone, 'magnezone', 'magneton', game).ways.map(
        (w) => w.text
      );
    expect(inGame('platinum')).toEqual(['Level up, at Mt Coronet']);
    expect(inGame('black-2-white-2')).toEqual([
      'Level up, at Chargestone Cave',
    ]);
    expect(inGame('scarlet-violet')).toEqual(['Use Thunder Stone']);
  });

  it('shows the current method without a game, and says there are others', () => {
    expect(evolutionWays(magnezone, 'magnezone', 'magneton', null)).toEqual({
      ways: [{ form: null, text: 'Use Thunder Stone' }],
      varies: true,
    });
  });

  it('joins forms that share a method', () => {
    const wormadam = ['plant', 'sandy'].map((cloak) =>
      way(
        'diamond-pearl',
        { min_level: 20, evolved_pokemon_form: named(`wormadam-${cloak}`) },
        true
      )
    );
    expect(evolutionWays(wormadam, 'wormadam', 'burmy', null).ways).toEqual([
      { form: null, text: 'Level 20' },
    ]);
  });

  it('sums up a long list of forms', () => {
    const alcremie = ['a', 'b', 'c', 'd', 'e', 'f'].map((sweet) =>
      way(
        'sword-shield',
        {
          trigger: named('spin'),
          held_item: named(`${sweet}-sweet`),
          evolved_pokemon_form: named(`alcremie-${sweet}`),
        },
        true
      )
    );
    expect(evolutionWays(alcremie, 'alcremie', 'milcery', null).ways).toEqual([
      { form: null, text: 'Spin around while holding a sweet (6 forms)' },
    ]);
  });
});
