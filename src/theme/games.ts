import { buildTokens, type Seeds, type Tokens } from './tokens';

/** The hardware, or art style, a game's menus are drawn after. */
export type Family =
  'gb' | 'gbc' | 'gba' | 'gamecube' | 'ds' | 'bw' | '3ds' | 'switch' | 'hisui';

export type Pattern =
  | 'plain'
  | 'dots'
  | 'stripes'
  | 'lattice'
  | 'scanlines'
  | 'hexagons'
  | 'slashes'
  | 'grid'
  | 'waves'
  | 'rays'
  | 'grain';

export interface GameDesign {
  family: Family;
  console: string;
  pattern: Pattern;
  tokens: Tokens;
  /** Where the game's own pictures are; null when it has none */
  sprites: {
    /** Folder in the sprites repository, and key in a Pokémon's `versions` */
    generation: string;
    game: string;
    /** In the folder of see-through copies */
    transparent?: boolean;
    extension: 'png' | 'gif' | 'webp';
    /** Drawn dot by dot, so it is enlarged without smoothing */
    pixels: boolean;
    /** A moving picture too big to use in lists */
    heavy?: boolean;
  };
}

type Sprites = GameDesign['sprites'];
const dots = (
  generation: string,
  game: string,
  transparent = false
): Sprites => ({
  generation: `generation-${generation}`,
  game,
  transparent,
  extension: 'png',
  pixels: true,
});
const model = (
  generation: string,
  game: string,
  extension: 'png' | 'gif' | 'webp' = 'webp'
): Sprites => ({
  generation: `generation-${generation}`,
  game,
  extension,
  pixels: false,
  heavy: extension !== 'png',
});

const design = (
  family: Family,
  console: string,
  pattern: Pattern,
  sprites: Sprites,
  seeds: Seeds
): GameDesign => ({
  family,
  console,
  pattern,
  sprites,
  tokens: buildTokens(seeds),
});

/** Paper and ink shared by the games on one system. */
const GB = { page: '#f8f4e6', surface: '#fffdf4', ink: '#23201c' };
const GBC = { page: '#f6f5ee', surface: '#ffffff', ink: '#25252c' };
const GBA = { page: '#e8f0d8', surface: '#f8f8e8', ink: '#304840' };
const DS = { page: '#e4e8f1', surface: '#ffffff', ink: '#262a38' };
const BW = { page: '#ebecef', surface: '#ffffff', ink: '#1a1b20' };
const N3DS = { page: '#e8f6fa', surface: '#ffffff', ink: '#183440' };
const SWITCH = { page: '#f2f3f6', surface: '#ffffff', ink: '#1c1d26' };

/** A design for every game (version group) in PokeAPI. */
export const GAME_DESIGNS: Record<string, GameDesign> = {
  // Game Boy: four tones, tinted the way a Super Game Boy did
  'red-green-japan': design(
    'gb',
    'Game Boy',
    'dots',
    dots('i', 'red-green-japan'),
    {
      ...GB,
      backdrop: '#4c8a57',
      bar: '#1f5a34',
      strong: '#2b6b40',
      accent: '#e8705f',
    }
  ),
  'blue-japan': design('gb', 'Game Boy', 'dots', dots('i', 'red-blue', true), {
    ...GB,
    page: '#eef2f8',
    surface: '#fbfcff',
    backdrop: '#4468b8',
    bar: '#1d3474',
    strong: '#2c4c9c',
    accent: '#7fa9f2',
  }),
  'red-blue': design('gb', 'Game Boy', 'dots', dots('i', 'red-blue', true), {
    ...GB,
    backdrop: '#bf463c',
    bar: '#8a2420',
    strong: '#a82e27',
    accent: '#5b83dc',
  }),
  yellow: design('gb', 'Game Boy', 'dots', dots('i', 'yellow', true), {
    ...GB,
    page: '#fdf6d8',
    backdrop: '#efc33a',
    bar: '#6b3f12',
    strong: '#8a5216',
    accent: '#f7cf2e',
  }),
  // Game Boy Color
  'gold-silver': design(
    'gbc',
    'Game Boy Color',
    'stripes',
    dots('ii', 'gold', true),
    {
      ...GBC,
      page: '#f8f1dc',
      backdrop: '#c29a3c',
      bar: '#5c4310',
      strong: '#7a5a17',
      accent: '#ecc04b',
    }
  ),
  crystal: design(
    'gbc',
    'Game Boy Color',
    'lattice',
    dots('ii', 'crystal', true),
    {
      ...GBC,
      page: '#e6f3f7',
      backdrop: '#5fb2c6',
      bar: '#1f4f74',
      strong: '#2a6590',
      accent: '#f3a8c6',
    }
  ),
  // Game Boy Advance
  'ruby-sapphire': design(
    'gba',
    'Game Boy Advance',
    'stripes',
    dots('iii', 'ruby-sapphire'),
    {
      ...GBA,
      page: '#ece9f0',
      surface: '#faf9f4',
      ink: '#38303c',
      backdrop: '#b84a48',
      bar: '#74202c',
      strong: '#9c3038',
      accent: '#6f9ff0',
    }
  ),
  emerald: design(
    'gba',
    'Game Boy Advance',
    'stripes',
    dots('iii', 'emerald'),
    {
      ...GBA,
      backdrop: '#48a088',
      bar: '#286858',
      strong: '#307860',
      accent: '#f0a030',
    }
  ),
  'firered-leafgreen': design(
    'gba',
    'Game Boy Advance',
    'grid',
    dots('iii', 'firered-leafgreen'),
    {
      ...GBA,
      page: '#f3ecd9',
      surface: '#fdfaf0',
      ink: '#40342c',
      backdrop: '#dc7440',
      bar: '#8f2f1c',
      strong: '#b0451f',
      accent: '#7fc25c',
    }
  ),
  // GameCube, with the art of the games they trade with
  colosseum: design(
    'gamecube',
    'GameCube',
    'grain',
    dots('iii', 'ruby-sapphire'),
    {
      page: '#2b241d',
      surface: '#3a3127',
      ink: '#f7ecdb',
      backdrop: '#16110d',
      bar: '#1f1813',
      strong: '#9c5414',
      accent: '#f0a24a',
      link: '#f5b56a',
      frame: '#8a6a45',
    }
  ),
  xd: design('gamecube', 'GameCube', 'hexagons', dots('iii', 'ruby-sapphire'), {
    page: '#1e1a33',
    surface: '#2b2547',
    ink: '#efeaff',
    backdrop: '#0d0a1b',
    bar: '#151027',
    strong: '#6d4bd0',
    accent: '#b79bff',
    link: '#c6b0ff',
    frame: '#6a5aa8',
  }),
  // Nintendo DS
  'diamond-pearl': design(
    'ds',
    'Nintendo DS',
    'lattice',
    dots('iv', 'diamond-pearl'),
    {
      ...DS,
      backdrop: '#5d7cc0',
      bar: '#33508f',
      strong: '#3d63b4',
      accent: '#f6a9c4',
    }
  ),
  platinum: design('ds', 'Nintendo DS', 'scanlines', dots('iv', 'platinum'), {
    ...DS,
    backdrop: '#2b2f3b',
    bar: '#3a3f4f',
    strong: '#3d68be',
    accent: '#f7983a',
    frame: '#4d556b',
  }),
  'heartgold-soulsilver': design(
    'ds',
    'Nintendo DS',
    'rays',
    dots('iv', 'heartgold-soulsilver'),
    {
      ...DS,
      page: '#f4eee0',
      ink: '#352a22',
      backdrop: '#c08d34',
      bar: '#7c2f26',
      strong: '#a63f30',
      accent: '#f3c14b',
    }
  ),
  'black-white': design(
    'bw',
    'Nintendo DS',
    'slashes',
    dots('v', 'black-white'),
    {
      ...BW,
      backdrop: '#2a2b31',
      bar: '#111216',
      strong: '#26282f',
      accent: '#5bb8ec',
      link: '#1b6f9f',
    }
  ),
  'black-2-white-2': design(
    'bw',
    'Nintendo DS',
    'grid',
    dots('v', 'black-white'),
    {
      ...BW,
      page: '#e6eff1',
      backdrop: '#14414f',
      bar: '#0c2731',
      strong: '#17586b',
      accent: '#45cdd0',
    }
  ),
  // Nintendo 3DS
  'x-y': design('3ds', 'Nintendo 3DS', 'waves', model('vi', 'x-y', 'png'), {
    ...N3DS,
    page: '#eaf0fb',
    ink: '#1b2a4a',
    backdrop: '#3b72cc',
    bar: '#1b438c',
    strong: '#2458b4',
    accent: '#f46a8c',
  }),
  'omega-ruby-alpha-sapphire': design(
    '3ds',
    'Nintendo 3DS',
    'hexagons',
    model('vi', 'omega-ruby-alpha-sapphire', 'png'),
    {
      ...N3DS,
      backdrop: '#2ba0b8',
      bar: '#0f5f7a',
      strong: '#10708c',
      accent: '#ff7a58',
    }
  ),
  'sun-moon': design(
    '3ds',
    'Nintendo 3DS',
    'rays',
    model('vii', 'ultra-sun-ultra-moon', 'gif'),
    {
      ...N3DS,
      page: '#fff4e2',
      ink: '#33254a',
      backdrop: '#f2993a',
      bar: '#3d2f80',
      strong: '#5140a0',
      accent: '#ffbb3a',
    }
  ),
  'ultra-sun-ultra-moon': design(
    '3ds',
    'Nintendo 3DS',
    'hexagons',
    model('vii', 'ultra-sun-ultra-moon', 'gif'),
    {
      ...N3DS,
      page: '#f1edfa',
      ink: '#2a2050',
      backdrop: '#44388f',
      bar: '#221a54',
      strong: '#5a3ea8',
      accent: '#ff9254',
    }
  ),
  // Nintendo Switch
  'lets-go-pikachu-lets-go-eevee': design(
    'switch',
    'Nintendo Switch',
    'dots',
    model('vii', 'lets-go-pikachu-lets-go-eevee', 'gif'),
    {
      ...SWITCH,
      page: '#fff8e0',
      ink: '#3b2a1c',
      backdrop: '#f8d458',
      bar: '#7a4a2a',
      strong: '#96592f',
      accent: '#ffd23c',
    }
  ),
  'sword-shield': design(
    'switch',
    'Nintendo Switch',
    'slashes',
    model('viii', 'sword-shield'),
    {
      ...SWITCH,
      backdrop: '#191a24',
      bar: '#0d0e14',
      strong: '#b8155a',
      accent: '#1fc0ea',
    }
  ),
  'the-isle-of-armor': design(
    'switch',
    'Nintendo Switch',
    'waves',
    model('viii', 'sword-shield'),
    {
      ...SWITCH,
      page: '#f4f5ea',
      backdrop: '#24604b',
      bar: '#12332a',
      strong: '#1f6b4e',
      accent: '#f5c93a',
    }
  ),
  'the-crown-tundra': design(
    'switch',
    'Nintendo Switch',
    'lattice',
    model('viii', 'sword-shield'),
    {
      ...SWITCH,
      page: '#eef5fb',
      backdrop: '#5c8fc4',
      bar: '#17335a',
      strong: '#5b3a8a',
      accent: '#9adcf5',
    }
  ),
  'brilliant-diamond-shining-pearl': design(
    'switch',
    'Nintendo Switch',
    'lattice',
    model('viii', 'brilliant-diamond-shining-pearl'),
    {
      ...SWITCH,
      page: '#eff6fd',
      ink: '#1f3050',
      backdrop: '#8ec5ea',
      bar: '#2b5fa8',
      strong: '#2f69b8',
      accent: '#f8b4cd',
    }
  ),
  'legends-arceus': design(
    'hisui',
    'Nintendo Switch',
    'grain',
    model('viii', 'legends-arceus'),
    {
      page: '#f4ead2',
      surface: '#fcf6e6',
      ink: '#2c2a25',
      backdrop: '#cdb98d',
      bar: '#2f3e4e',
      strong: '#34495c',
      accent: '#d9694c',
      frame: '#5b5344',
    }
  ),
  'scarlet-violet': design(
    'switch',
    'Nintendo Switch',
    'rays',
    model('ix', 'scarlet-violet'),
    {
      ...SWITCH,
      page: '#faf3f2',
      backdrop: '#d5402f',
      bar: '#5a2580',
      strong: '#7634a6',
      accent: '#ffb03a',
    }
  ),
  'the-teal-mask': design(
    'switch',
    'Nintendo Switch',
    'waves',
    model('ix', 'scarlet-violet'),
    {
      ...SWITCH,
      page: '#eef6f3',
      backdrop: '#2b8a80',
      bar: '#124c48',
      strong: '#17695f',
      accent: '#efbf4c',
    }
  ),
  'the-indigo-disk': design(
    'switch',
    'Nintendo Switch',
    'hexagons',
    model('ix', 'scarlet-violet'),
    {
      ...SWITCH,
      page: '#eff1fc',
      backdrop: '#343da6',
      bar: '#1a1f62',
      strong: '#3640b0',
      accent: '#6fdcf6',
    }
  ),
  'legends-za': design(
    'switch',
    'Nintendo Switch',
    'grid',
    model('ix', 'legends-za'),
    {
      ...SWITCH,
      page: '#f0f5f2',
      backdrop: '#16382f',
      bar: '#0d1f1a',
      strong: '#14604a',
      accent: '#3ddc97',
    }
  ),
  'mega-dimension': design(
    'switch',
    'Nintendo Switch',
    'hexagons',
    model('ix', 'legends-za'),
    {
      page: '#1d1533',
      surface: '#2a1f48',
      ink: '#f6efff',
      backdrop: '#0d0820',
      bar: '#150d2b',
      strong: '#b0318c',
      accent: '#ff7ad0',
      link: '#ff9adb',
      frame: '#7a4fa8',
    }
  ),
  champions: design(
    'switch',
    'Nintendo Switch',
    'slashes',
    model('ix', 'champions'),
    {
      ...SWITCH,
      page: '#f1f3fa',
      backdrop: '#17213f',
      bar: '#0c1224',
      strong: '#2a49b8',
      accent: '#f0c44a',
    }
  ),
};

/** Drawn while no game is chosen. */
export const DEFAULT_DESIGN = 'platinum';
// a game PokeAPI adds later looks like the newest until it is given its own
const NEWEST_DESIGN = 'scarlet-violet';

export const designName = (game: string | null) =>
  game === null
    ? DEFAULT_DESIGN
    : Object.hasOwn(GAME_DESIGNS, game)
      ? game
      : NEWEST_DESIGN;
