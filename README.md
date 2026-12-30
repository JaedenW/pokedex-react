# Pokédex

A game companion Pokédex built on [PokeAPI](https://pokeapi.co): browse every
Pokémon, move, ability and item, check type matchups, and theorycraft a team
for any game. Built with React, TypeScript, Vite and Tailwind CSS.

## Features

Pick the game you are playing and the whole site reads as it was in that game,
on later visits too: Pokédex numbers, types, stats, abilities, moves, encounters
and the type chart. With no game picked it covers all of them.

**Three places**, in the bar along the bottom of every page

- Journey: what you still have to find, where to look next, and your team
- Dex: every Pokémon, move, ability, item, type and nature, narrowed by whatever
  matters: type, stat, who learns what, where it lives, what it is weak to
- Team: six for your game, their moves, what hurts them and what they cover. The
  team lives in the link, so it can be shared

**Two tools**

- Ask (`/` or Ctrl/⌘ + K): find anything by name, or ask in words, such as
  "fast water types", "who learns surf" or "electric moves over 80 power"
- Pocket: set Pokémon aside from any page and compare them side by side

**Pages**

- A Pokémon: how to get one in your game, its matchups, stats, moves, family,
  forms, Pokédex entries and how it has changed over the generations
- A battle: who on your team should face a Pokémon, and with which move
- Caught: tick off the Pokédex of your game, box by box
- Places, moves, abilities, items, berries, natures, games, regions,
  generations and the rest of the reference, all linked to each other
- On a wide screen what you open from a Pokémon sits beside it, and the trail in
  the header leads back the way you came
- Filters live in the address, and addresses from before still work

**Two looks**, switched in the header

- Modern: a clean wiki in light, dark or whatever the system uses, with a choice
  of eight accent colours
- Game: each main page also appears as your game would have drawn it, on the
  screens of its own console, from the Game Boy to the Switch. The screens are
  live: use the arrow keys and Enter, or tap. All 32 games in PokeAPI have a
  design, and everything on a console is also in the page below it

What you have caught, your teams and your pocket are kept in your browser and
nowhere else.

### What PokeAPI doesn't have

- Where Pokémon live in Brilliant Diamond and Shining Pearl, Legends: Arceus,
  Scarlet and Violet, Legends: Z-A or Champions. Those games show what is left
  to find instead of where
- Maps, trainers' teams, or the order of routes and gyms
- Moves for most downloadable content, which uses its main game's lists

Damage in battles is worked out at level 50 with average stats.

## Development

```bash
npm install
npm start          # dev server at http://localhost:3000
npm test           # unit tests
npm run typecheck  # TypeScript
npm run build      # type-check, then build to build/
npm run index      # rebuild the search index from PokeAPI
```

## Project layout

```
scripts/        builds the index
src/
  api/          PokeAPI hooks and image URLs
  Components/   UI; pokemon/ and team/ hold the larger features
  console/      the screens of each console, for the game look
  data/         the index, and what is worked out from it: filters, questions,
                battles, the trail and what you have caught
  Hooks/        scrolling, loading, the selected game, document title
  Pages/        one file per route
  Utils/        pure logic (type chart, team rules, history by game, stats,
                evolution text) and the list of reference resources
  theme/        the two looks: tokens, accents, game designs and fonts
  types/        PokeAPI response types
```

### The index

`npm run index` reads PokeAPI once and writes `src/data/index/`: a short file of
what every game shares and one for each game. Lists, filters and questions read
those, so they answer at once; a page's details come from PokeAPI as it opens.
Run it again when PokeAPI gains Pokémon or a game.

### The consoles

A screen in `src/console/` is laid out on its console's own pixel grid (160 × 144
for the Game Boy) and scaled to fit. Each console has a file for its Pokédex,
entry, team and battle; `common.tsx` draws the rest for all of them. They are
drawn in CSS with sprites from PokeAPI, and only the chosen console is fetched.

### Theming

Components only use the semantic colours in `src/theme/tokens.ts` (`bg-surface`,
`text-muted`, `bg-accent`…) and the shared shapes in `src/index.css` (`frame`,
`row`, `key`, `field`, `bar`), so a look is just a set of values for them.

- `modern.ts` holds the light and dark neutrals and the accents. Add an accent
  there and it appears in the picker
- `games.ts` holds a design per game: its console, colours, backdrop and sprites.
  A test fails if a game in PokeAPI has none, or if its text is hard to read
- `looks.css` holds what each console shares: type, corners, borders and shadows
