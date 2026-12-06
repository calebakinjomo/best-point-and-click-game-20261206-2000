# Keeper of the Last Light

[![Best Point-and-Click Game](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/calebakinjomo/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/calebakinjomo/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A cozy point-and-click mystery, built for the [make.fun Best Point-and-Click Game bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

You are **Wren**, apprentice keeper of Gull's Rest lighthouse. Nine bells, and the great lamp has gone dark — on the very night the supply ship *Merryweather* is due. Old Tom, the retired keeper, dozes by the stove, and he remembers everything you do. Read the logbook, find the oil, trim the wick, and relight the lamp before midnight.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step.

- **Click a hotspot** — the lamp, the logbook, the cupboard, the storm window, the desk drawer, Old Tom — and Wren walks over and answers at once.
- **Click an inventory item** to hold it, then click a hotspot to use it there. You start with a **Brass Key** and a **Box of Matches**.
- **Hover** anything usable: the cursor turns to a pointer and a label tells you what will answer back.
- **Talk to Old Tom.** His lines change with what you have already done — he remembers the logbook, the oil, and the match that sputtered.
- **Find 3 clues** for the journal, solve the 7-step puzzle chain, and light the lamp to win.

Sounds are synthesized live with WebAudio (wind, rain, a distant foghorn) — press `M` or the ♪ button to mute. `Esc` dismisses dialogue.

## The game, file by file

| File | Job |
| --- | --- |
| `game/index.html` | The page shell: canvas, status line, nothing else |
| `game/src/main.js` | Bootstrap and the frame loop; keeps Wren walking |
| `game/src/state.js` | Game state: flags, inventory, clues, the win check |
| `game/src/scene.js` | The lamp room: hotspot rects, layout, walk targets |
| `game/src/render.js` | All canvas painting: the room, the people, the UI |
| `game/src/dialogue.js` | Every line anyone says, chosen by the story so far |
| `game/src/puzzles.js` | The puzzle chain: use-item logic, solved from the story |
| `game/src/audio.js` | Synthesized sound: clicks, chimes, wind, foghorn |
| `game/src/input.js` | Pointer input: hover labels, cursor, click-to-walk |
| `game/src/shots.js` | Staged states for screenshots (`?shot=start\|play\|end&seed=N`) |

Screenshots live in `screenshots/` (cover first). `main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library. Run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

All art is drawn in canvas code, all sounds are synthesized, all names are original. Nothing here copies any commercial game.
