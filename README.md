# PokeMMO optimizer

A single-page planner for PokeMMO with three tabs.

## Team & EVs

- **Auto-picked team.** The six slots fill with the best team that can be built from the Pokémon you own. Each member gets its best nature-compatible EV spread, item, ability and four moves, then the set is tuned for the team: a member can give up some of its own rating to cover what the other five lose to, or to set Stealth Rock for everyone. Your own nature and IVs are always used as they are.
- **Locks.** The padlock on a slot keeps that Pokémon on the team while the rest is re-picked around it. Changing anything on a slot by hand also locks it as *your set*; *Let the optimizer set it* gives it back.
- **Why panel.** For the selected slot: its battle rating, what it beats and struggles with, where each move comes from (level up, TM, move tutor, already known), the EVs to train compared with what it has now, and the item to give it.
- **Worth catching next.** Pick a region (or all of them) to see every Pokémon you can catch there, most useful for your team first, with the ones you already have at the end. Tick *Caught* as you go: ticked Pokémon move to the Caught list, stop being suggested, and count toward each region's progress (Pokémon in your box count by themselves). The top 12 get full cards: Pokémon that would raise your team rating the most, the Pokémon each one would replace, and its set (tuned for your team) using the moves a wild one can learn without breeding. *Try it on my team* puts one in a slot to compare. Each card lists where to catch it (or its earlier forms): place, region, method, levels, rate, and season or time of day when that matters.
- **Settings.** Goal (PvP singles at level 50, or PvE gyms and Elite Four), *Give Metronome to all that can learn it* plus how often you click it, *Always bring Ditto*, and move types to leave out of every set (Psychic, Dark and Fairy to start with; PokeMMO has no Fairy type, so Fairy means Charm, Sweet Kiss and Moonlight).
- Also: a Gen 5 damage calc, a speed optimizer (fewest Speed EVs to outspeed a target), a bulk optimizer (fewest HP + Def/SpD EVs to survive a hit) and a team type check.

## My Pokémon

Save the Pokémon you own, one at a time or by pasting a list (`Crash Out (Primeape) Lv50 Gentle Anger Point 17/17/18/18/1/11 EVs 17/252/15/17/7/202 @ Black Belt | Strength, Fire Punch`). Each gets a rating out of 100 for its best set (as its final evolution if it can still evolve) and its key IVs are marked. *Catch a better one* means a wild one with a better nature and IVs around 20 would rate clearly higher, and names the best place to catch it. *Lock on team* keeps it on the team. *Is it an upgrade?* rates a new catch against the ones you own and says whether it would make your best team.

## Money planner

Ranks money methods (gym rematches, Elite Four runs, Pay Day hordes, Pickup, berry farming, GTL flipping, or your own) by profit per hour. Every figure is editable; the starting numbers are samples, so replace them with your own.

Everything you enter is saved in your browser's local storage.

## How the ratings work

Every set is played out turn by turn against the 320 Pokémon you're most likely to meet at level 50, with their usual moves, items, setup moves and status. Most of the rating comes from fresh 1-on-1s. The rest comes from switching in on one of their attacks, so bulk and resistances count. Choice items lose points for locking into one move. Metronome is clicked as often as you set. Speed ties, Sturdy and Focus Sash, Intimidate, weather, Truant and Imposter are modelled. The team rating rewards six that cover each other's losses (per opponent: the best answer plus half the second best), and team tuning aims at exactly that number. It counts each support role (Rapid Spin, Heal Bell, pivoting with U-turn, phazing, Wish, Trick and similar) once, and a teammate's Stealth Rock is counted when it is on the team.

The battle simulator runs in a Web Worker so the page stays responsive. Results are cached in your browser, so only Pokémon you add or change need new work.

## Use it

Open `index.html` in a browser, or use the GitHub Pages site for this repository. Nothing to install.

## Data

Base stats, moves, learnsets and the type chart are Gen 5 (no Fairy type), compiled from Pokémon Showdown's public data. PokeMMO makes its own balance changes to some Pokémon and moves, and its tutors and TMs differ from the original games, so check move availability in game. The damage formula uses simplified rounding and can be off by a point.

Catch spots (place, method, levels, rates, seasons, times of day, hordes) come from the [PokeMMO Wiki](https://pokemmo.shoutwiki.com/)'s encounter data and may lag behind game updates.

## Rebuilding

The page is `index.html`, `data.js`, `engine.js` and `worker.js`. The sources are in `tools/`:

```bash
node tools/build-data.js <showdown-data-dir> tools/gen5.js   # Gen 5 stats, moves, learnsets with sources
python3 tools/mkengine.py                                     # engine.js from base.js, dex.js, sim.js, pipeline.js
node tools/precompute.js pvp tools/catch_pvp.txt              # best wild-catch sets: also pve, "nometro", and
                                                              # avoid=Dark,Fairy,Psychic into tools/catch_*_x.txt
python3 -I tools/mklocs.py <wiki dir> tools/locations.json  # catch spots from the PokeMMO Wiki's encounter modules
python3 tools/mkdata.py data.js                               # data.js: gen5.js + catch sets (+ cache, once made)
DATA=../data.js node tools/mkseed.js                          # cached results for the sample box; then mkdata.py again
python3 tools/patch.py index.html                             # index.html from template.html, ui.js, box.js, box.html
```

## Previous project

The Umamusume optimizer that used to live here is kept on the `umamusume-backup` branch.
