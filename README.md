# Reckless Drivin' for the web

A browser version of **Reckless Drivin'**, the 2000 Mac shareware game by Jonas
Echterhoff. It runs the original C game code (physics, AI, software renderer)
compiled to WebAssembly with Emscripten, on top of
[DarrCoh/reckless-drivin-sdl](https://github.com/DarrCoh/reckless-drivin-sdl).

This is the `sdl` branch: the faithful port through SDL2. A hand-written WebGL
renderer may be compared against it later on another branch.

## Play locally

```sh
brew install emscripten      # or install the emsdk: https://emscripten.org/docs/getting_started/downloads.html
make                         # builds dist/
make serve                   # http://localhost:8080
```

`dist/` must be served over HTTP; opening `index.html` from disk will not load
the game data. `make debug` builds with assertions and heap checks.

Controls: arrows drive, Shift kickdown, Space brake, Z mine, X missile, P pause,
Esc abandons the race, F or F11 toggles fullscreen. Shift+Enter on the main menu
opens the level and vehicle select. Gamepads work through the browser Gamepad API.

## Layout

| Path | What |
| --- | --- |
| `game/src`, `game/include` | Game code vendored from DarrCoh/reckless-drivin-sdl at `294836c` (see `game/UPSTREAM.md`) |
| `game/src/web.c` | Browser integration: per-frame yield, suspended-tab clock, save sync |
| `assets/Data` | The original game data (Mac resource fork: packs, sprites, sounds, levels, menu pictures) |
| `web/shell.html` | The page around the canvas: scaling, start overlay, fullscreen |
| `web/pre.js` | Mounts IndexedDB storage at `/save` before the game starts |
| `web/about.html` | Credits and license, copied into `dist/` |
| `scratch/` | Gitignored. Reference clones of the upstream repositories |

## How the web port works

- **Asyncify.** The original game runs its own blocking loops (menus, pause,
  fades, the race). Built with `-sASYNCIFY`, those loops suspend at each
  presented frame (`Web_WaitFrame`, which waits for `requestAnimationFrame`)
  and at each `SDL_Delay`, so the tab never freezes.
- **Timing.** Physics stays at the original fixed 60 Hz. When the tab is hidden
  the game clock is frozen, so the race does not jump ahead on return.
- **Rendering.** The C code draws a 640x480 ARGB1555 frame on the CPU; SDL
  uploads it to a WebGL texture and the page scales the canvas with crisp pixels.
- **Audio.** DarrCoh's 18-channel mixer runs as an SDL audio callback on Web
  Audio. Browsers keep audio suspended until the first click or key press.
- **Saves.** Preferences, key bindings, high scores and lap records are written
  to `/save/Preferences` and synced to IndexedDB, per browser.
- **Registration.** Levels 4 to 10 are decrypted with the free key the author
  published when the game became freeware (name `Free`, code `B3FB09B1EB`).

## Credits and license

- Original game and data: Copyright (c) 2000 Jonas Echterhoff, MIT License
  ([jechter/RecklessDrivin](https://github.com/jechter/RecklessDrivin)).
- SDL2 port: Copyright (c) 2026 Darren Cohen, MIT License.
- LZRW3-A decompressor: Ross Williams, public domain.
- Web port: George Böhnisch ([georgebohnisch/reckless-drivin-web](https://github.com/georgebohnisch/reckless-drivin-web)): the original game code compiled to WebAssembly, with per-frame yielding to the browser, a paused clock in background tabs, browser-stored saves, and the page shell.

See `game/LICENSE` for the full license text.
