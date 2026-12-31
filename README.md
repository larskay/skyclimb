# Skyclimb

A vertical 2D cell game. You climb floating islands. To reach each new island you gather parts on the way up and put them together into a way up: a ladder, a rocket pack, and later a helicopter and more. The view only scrolls up. Fall out of the bottom of it and you lose.

## The climb

| Gap | Way up | Made from |
|---|---|---|
| Ground → 1 → 2 | fixed ladders | – |
| 2 → 3 | ladders, or a rocket pack (one tank) | wood + fiber / iron, crystal, wood |
| 3 → 4 | grappling hook | 2 rope + iron |
| 4 → 5 | bounce pad | spring + cloth + wood |
| 5 → 6 | glider into the wind column | 2 cloth + 2 wood |
| 6 → 7 | hot-air balloon | 3 cloth, 2 rope, 2 wood, crystal |
| 7 → summit | helicopter | seat, rotor, engine and fuel-tank crates (islands 4–7) + 2 iron |

Rope is 2 fiber, cloth is 3 fiber, and a spring is 2 iron. Each island shows a hint the first time you stand on it.

## Run it

Plain HTML, CSS and JS, with no build step. Serve the folder from any static server, for example:

```sh
npx serve .            # or: python -m http.server
```

Then open `index.html`. `preview.html` shows the game at three phone sizes side by side.

## Controls

- **Phone:** ◀ ▶ to move, ▲ ▼ to climb, Jump. Hold on a block to mine it. Tap an empty cell next to something to place a ladder.
- **Keyboard:** A/D to move, Space to jump (hold in the air with a rocket pack), W/S to climb. Hold left click to mine. Click an empty cell (or right-click) to place a ladder. C opens crafting, R restarts.

## How it is built

- `game.js` holds everything: the world grid, physics, mining, crafting, the camera and drawing. Tuning constants are at the top.
- Every screen sees the same 30 rows, so the climb is equally hard on every phone. A narrow screen scrolls sideways, and a wide screen centres the world.
- `AUTO_RISE` makes the view rise on its own; it is 0 for now.
- Levels are hand-placed in `buildWorld()`, and recipes are data in `RECIPES`.

## To the app stores

Wrap the folder with [Capacitor](https://capacitorjs.com/): `npx cap add ios` / `npx cap add android`. iOS needs a Mac with Xcode and an Apple developer account ($99/year). Android needs Android Studio and a Google Play account ($25 once).
