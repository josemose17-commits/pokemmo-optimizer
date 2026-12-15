# PokeMMO optimizer

A single-page planner for PokeMMO, with two tabs:

- **My Pokémon**: save the Pokémon you own with nature, ability, level, IVs, EVs, item and moves, one at a time or by pasting a list (`Crash Out (Primeape) Lv50 Gentle Anger Point 17/17/18/18/1/11 EVs 17/252/15/17/7/202 @ Black Belt | Strength, Fire Punch`). Each gets a grade out of 100 for the best role of its final evolution. *Is it an upgrade?* grades a new catch against the ones you own from the same evolution line and says whether it would make your best team. *Build my best team* picks six, judging unevolved ones as their final form, and keeps each one's real nature and IVs.
- **Optimize**: set your goal (PvP singles or PvE gyms and Elite Four) and the Pokémon you own. *Optimize this Pokémon* picks a role from its stats and your IVs, then sets nature, EVs, item, ability and the four best moves it can learn, scored against every fully evolved Pokémon. *Optimize whole team* does all six and weights each member's moves toward Pokémon the rest of the team handles badly. *Teammates that fit* ranks Pokémon (only ones you own, if you tick the box) by how well they cover your team's weak spots.
- **Team & EVs**: six team slots with natures, abilities, items, IVs, EVs and moves; a Gen 5 damage calc; a speed optimizer (fewest Speed EVs to outspeed a target); a bulk optimizer (fewest HP + Def/SpD EVs to survive a given hit); and a team type check showing weaknesses and move coverage.
- **Money planner**: ranks money methods (gym rematches, Elite Four runs, Pay Day hordes, Pickup, berry farming, GTL flipping, or your own) by profit per hour. Every figure is editable; the starting numbers are samples, so replace them with your own.

Everything you enter is saved in your browser's local storage.

## Use it

Open `index.html` in a browser, or use the GitHub Pages site for this repository. Nothing to install.

## Data

Base stats, moves and the type chart are Gen 5 (no Fairy type), compiled from Pokémon Showdown's public data. PokeMMO makes its own balance changes to some Pokémon and moves, so check close calls in game. The damage formula uses simplified rounding and can be off by a point.

## Rebuilding the data

`tools/build-data.js` turns Showdown's `pokedex.json`, `moves.json`, `learnsets.json` and the Gen 8 → Gen 5 `pokedex.ts` / `moves.ts` override chain into `data.js` (stats, abilities, Gen 1–5 learnsets, damaging moves). The page loads `data.js` beside `index.html`. `tools/template.html`, `tools/opt.js`, `tools/box.js`, `tools/box.html` and `tools/patch.py` are the sources `index.html` is assembled from.

## Previous project

The Umamusume optimizer that used to live here is kept on the `umamusume-backup` branch.
