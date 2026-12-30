/** Google Fonts families for each look; index.css names the same ones. */
const FAMILIES: Record<string, string[]> = {
  modern: ['Geist:wght@400..700'],
  gb: ['Press+Start+2P', 'VT323'],
  gbc: ['Press+Start+2P', 'Jersey+10'],
  gba: ['Jersey+10'],
  gamecube: ['Exo+2:wght@400..800'],
  ds: ['Jersey+15'],
  bw: ['Jersey+20'],
  '3ds': ['M+PLUS+Rounded+1c:wght@500;700;800'],
  switch: ['Outfit:wght@400..800'],
  hisui: ['Alegreya:wght@500..800', 'Alegreya+Sans:wght@400;500;700'],
};

/** The families one game uses in place of its console's. */
const GAME_FAMILIES: Record<string, string[]> = {
  'lets-go-pikachu-lets-go-eevee': FAMILIES['3ds'],
  'brilliant-diamond-shining-pearl': FAMILIES['3ds'],
  'legends-za': ['Chakra+Petch:wght@400;500;600;700'],
  'mega-dimension': ['Chakra+Petch:wght@400;500;600;700'],
};

export function fontsHref(family: string, game: string) {
  const families =
    (family === 'modern' ? undefined : GAME_FAMILIES[game]) ??
    FAMILIES[family] ??
    FAMILIES.modern;
  return `https://fonts.googleapis.com/css2?${families
    .map((name) => `family=${name}`)
    .join('&')}&display=swap`;
}
