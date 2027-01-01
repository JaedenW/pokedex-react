import { describe, expect, it } from 'vitest';
import {
  formGeneration,
  isFormOffered,
  isTeamForm,
  preEvolutionForm,
} from './forms';

describe('isTeamForm', () => {
  it('takes forms you can have, not ones only seen in battle', () => {
    for (const name of [
      'growlithe-hisui',
      'raichu-alola',
      'rotom-wash',
      'darmanitan-galar-standard',
      'tauros-paldea-aqua-breed',
      'urshifu-rapid-strike',
    ]) {
      expect(isTeamForm(name), name).toBe(true);
    }
    for (const name of [
      'charizard-mega-x',
      'pikachu-gmax',
      'pikachu-hoenn-cap',
      'marowak-totem',
      'raticate-totem-alola',
      'darmanitan-galar-zen',
      'groudon-primal',
      'minior-red',
      'koraidon-gliding-build',
    ]) {
      expect(isTeamForm(name), name).toBe(false);
    }
  });
});

describe('formGeneration', () => {
  it('dates a form', () => {
    expect(formGeneration(10001)).toBe(3); // Deoxys Attack
    expect(formGeneration(10009)).toBe(4); // Rotom Wash
    expect(formGeneration(10100)).toBe(7); // Alolan Raichu
    expect(formGeneration(10181)).toBe(7); // Zygarde 10%
    expect(formGeneration(10229)).toBe(8); // Hisuian Growlithe
    expect(formGeneration(10253)).toBe(9); // Paldean Wooper
  });
});

describe('isFormOffered', () => {
  const forms = new Set([10009, 10100, 10034]);
  it('goes by the forms a game has', () => {
    expect(isFormOffered('rotom-wash', 10009, forms)).toBe(true);
    expect(isFormOffered('ponyta-galar', 10162, forms)).toBe(false);
  });
  it('leaves out what only appears in battle', () => {
    expect(isFormOffered('charizard-mega-x', 10034, forms)).toBe(false);
  });
});

describe('preEvolutionForm', () => {
  it('keeps to the same regional form', () => {
    const growlithe = ['growlithe', 'growlithe-hisui'];
    expect(preEvolutionForm('arcanine-hisui', growlithe)).toBe(
      'growlithe-hisui'
    );
    expect(preEvolutionForm('arcanine', growlithe)).toBe('growlithe');
    expect(preEvolutionForm('raichu-alola', ['pikachu', 'pikachu-gmax'])).toBe(
      'pikachu'
    );
  });

  it('knows species that only evolve from a regional form', () => {
    expect(preEvolutionForm('obstagoon', ['linoone', 'linoone-galar'])).toBe(
      'linoone-galar'
    );
    expect(
      preEvolutionForm('basculegion-female', [
        'basculin-red-striped',
        'basculin-blue-striped',
        'basculin-white-striped',
      ])
    ).toBe('basculin-white-striped');
  });
});
