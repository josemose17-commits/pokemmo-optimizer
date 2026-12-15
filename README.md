# PokeMMO optimizer

A single-page planner for PokeMMO, with two tabs:

- **Team & EVs**: six team slots with natures, abilities, items, IVs, EVs and moves; a Gen 5 damage calc; a speed optimizer (fewest Speed EVs to outspeed a target); a bulk optimizer (fewest HP + Def/SpD EVs to survive a given hit); and a team type check showing weaknesses and move coverage.
- **Money planner**: ranks money methods (gym rematches, Elite Four runs, Pay Day hordes, Pickup, berry farming, GTL flipping, or your own) by profit per hour. Every figure is editable; the starting numbers are samples, so replace them with your own.

Everything you enter is saved in your browser's local storage.

## Use it

Open `index.html` in a browser, or use the GitHub Pages site for this repository. Nothing to install.

## Data

Base stats, moves and the type chart are Gen 5 (no Fairy type), compiled from Pokémon Showdown's public data. PokeMMO makes its own balance changes to some Pokémon and moves, so check close calls in game. The damage formula uses simplified rounding and can be off by a point.

## Rebuilding the data

`tools/build-data.js` turns Showdown's `pokedex.json`, `moves.json` and the Gen 5 `pokedex.ts` / `moves.ts` overrides into the compact arrays inlined in `index.html`. `tools/template.html` is the page with a `/*DATA*/` placeholder where that output goes.

## Previous project

The Umamusume optimizer that used to live here is kept on the `umamusume-backup` branch.
