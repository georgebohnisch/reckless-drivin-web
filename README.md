# Reckless Drivin' for the Web

Reckless Drivin' running in the browser. It is the 2000 Mac shareware game by
Jonas Echterhoff, built from his original C source and game data, compiled to
WebAssembly with Emscripten.

## Play on the Web
Play it at [www.recklessdrivin.com](https://www.recklessdrivin.com).

<p>
  <img src="docs/screenshot-menu.png" width="400" alt="Main menu">
  <img src="docs/screenshot-race.png" width="400" alt="Racing on level 1">
</p>

All 10 levels, every menu screen, high scores, preferences, key remapping and
gamepad support carry over from the SDL2 port this is built on. The game logic
and renderer are the original C code, so the physics and graphics match the
original game. On phones and tablets the page adds on-screen touch controls.

## Play locally

The build needs the [Emscripten SDK](https://emscripten.org/docs/getting_started/downloads.html)
(`emcc` on your `PATH`) and `make`. Python 3 is used for the local web server.

```sh
brew install emscripten   # macOS; on other systems install the emsdk
make                      # builds dist/
make serve                # serves dist/ at http://localhost:8080
```

Open http://localhost:8080. `dist/` has to be served over HTTP: opening
`dist/index.html` straight from disk will not load the game data.

The first build downloads the SDL2 port for Emscripten and takes a minute or two.
Later builds take about 20 seconds.

| Target | Result |
| --- | --- |
| `make` | Optimised build (`-O3`, LTO) into `dist/` |
| `make debug` | Build with assertions and heap checks (`-sASSERTIONS=2 -sSAFE_HEAP=1`) |
| `make serve` | Serves `dist/` on port 8080, with caching turned off |
| `make clean` | Removes `dist/` |

## Controls

| Action | Key |
| --- | --- |
| Accelerate / brake / steer | Arrow keys |
| Kickdown | Left Shift |
| Handbrake | Space |
| Drop mine | Z |
| Fire missile | X |
| Pause | P |
| Abandon race | Esc |
| Fullscreen | F or F11 |
| Level and vehicle select | Shift+Enter on the main menu |

Driving keys can be remapped in Preferences. Gamepads work through the browser
Gamepad API. The menus also work with the mouse.

### Touch controls

On a touch device the page shows on-screen controls during a race (add
`?touch=1` to the URL to show them anywhere, `?touch=0` to hide them). Taps on
the game work in the menus. The controls send the same key events as a
keyboard, so the game code is unchanged.

- **Layouts.** The Touch controls page offers two layouts. Split pads (the
  default) has steering on one side and gas and brake on the other. Thumbstick
  has one stick for gas, brake and steering. Either can be flipped left to
  right. The choice is saved in the browser.
- **Buttons.** Mine, missile, kickdown and handbrake have their own buttons.
  Pause and Quit are in the top corners.
- **Vibration.** Controls give a short vibration when pressed, where the
  browser supports it (Android). It can be turned off on the Touch controls page.
- **Keyboard.** During a game, the Keyboard button opens the phone keyboard
  and passes what you type to the game, for entering a high score name.
- **Fullscreen.** In fullscreen the game can be kept at 4:3 or stretched to
  fill the screen. The choice is remembered.

## Hosting

`dist/` is a static site: `index.html`, `index.js`, `index.wasm`, `index.data`
(the game data, 5.8 MB), `about.html`, `touch.html`, `touch.js`, `touch.css`,
`fonts/` and `icon.png`. The build tags every file reference with a build id
(`?v=...`), so browsers never mix cached files from different builds. Any static host works,
for example GitHub Pages, Netlify or Cloudflare Pages. Serve `.wasm` as
`application/wasm`, and enable gzip or Brotli if the host offers it.

The deploy workflow adds an Umami analytics script to the published pages when
the repository variable `UMAMI_WEBSITE_ID` is set. The source and local builds
contain no tracking.

## How it works

- **Game code.** `game/` holds the C source vendored from
  [DarrCoh/reckless-drivin-sdl](https://github.com/DarrCoh/reckless-drivin-sdl)
  at commit `294836c`. That port replaced the classic Mac OS APIs (DrawSprocket,
  InputSprocket, Sound Manager, Resource Manager) with SDL2. Emscripten's SDL2
  port maps it to a canvas, WebGL, Web Audio, DOM input events and the Gamepad API.
- **Game data.** `assets/Data` is the original resource file: LZRW3-A
  compressed packs of sprites, textures, sounds and levels, plus the menu
  pictures. It is loaded into Emscripten's virtual file system and decoded at
  startup, exactly as the native game does it.
- **Blocking loops.** The original code runs its own loops for menus, pause,
  fades and the race. The build uses Asyncify (`-sASYNCIFY`), and
  `game/src/web.c` yields to the browser once per presented frame by waiting
  for `requestAnimationFrame`. `SDL_Delay` also yields.
- **Timing.** Physics runs at the original fixed 60 Hz. While the tab is hidden
  the game clock is stopped, so the race does not jump ahead when you come back.
- **Rendering.** The game draws each 640x480 frame on the CPU in 16-bit colour.
  SDL uploads it as one WebGL texture, and the page scales the canvas with crisp
  pixels.
- **Audio.** The port's 18-channel software mixer runs in an SDL audio callback.
  Browsers keep audio off until the first click or key press, so the start
  screen asks for one.
- **Saves.** Preferences, key bindings, high scores and lap records are written
  to `/save/Preferences` and synced to IndexedDB. Saves are per browser.
- **Registration.** Levels 4 to 10 are encrypted in the data file. They are
  unlocked with the free key the author published when the game became
  freeware (name `Free`, code `B3FB09B1EB`).

Every change to the vendored code is guarded by `#ifdef __EMSCRIPTEN__`, so
`game/` still builds natively. `git log -- game/` lists them.

## Project layout

| Path | Contents |
| --- | --- |
| `game/src`, `game/include` | Game code (see `game/UPSTREAM.md`) |
| `game/src/web.c` | Browser integration: per-frame yield, hidden-tab clock, save sync |
| `assets/Data` | Original game data |
| `assets/icon.png` | Page icon |
| `web/shell.html` | The page: canvas scaling, start overlay, fullscreen, buttons |
| `web/pre.js` | Mounts IndexedDB storage at `/save` before the game starts |
| `web/about.html` | Credits and license page |
| `web/touch.js`, `web/touch.css` | On-screen touch controls, Keyboard button |
| `web/touch.html` | Touch controls settings page |
| `web/stamp.py` | Tags file references in `dist/index.html` with a build id |
| `web/serve.py` | Local web server used by `make serve` |
| `docs/` | Screenshots for this README |
| `scratch/` | Ignored by git; for local reference clones |

## Known limitations

- Touch controls have been tested only on an Android phone, in a
  Chromium-based browser. iPhone and iPad are untested.
- iPhone browsers have no fullscreen mode for web pages and do not support
  vibration, so the Fullscreen button does nothing there and the vibration
  setting is hidden.
- Gamepads are supported by the SDL2 port but have not been tested in the
  browser.
- The `Cl16` colour table used for some particle colours is missing from the
  data file. The SDL port generates a stand-in.
- The original credits picture uses QuickDraw text commands, so the SDL port
  draws its own credits screen in a bitmap font.

## Credits and license

- Original game, source code and data: Copyright (c) 2000 Jonas Echterhoff,
  released under the MIT License at
  [jechter/RecklessDrivin](https://github.com/jechter/RecklessDrivin).
- SDL2 port: Copyright (c) 2026 Darren Cohen, MIT License,
  [DarrCoh/reckless-drivin-sdl](https://github.com/DarrCoh/reckless-drivin-sdl).
- Data formats: Nate Craddock's
  [Open Reckless Drivin'](https://github.com/natecraddock/open-reckless-drivin)
  project and [blog posts](https://nathancraddock.com/blog/open-reckless-drivin/)
  worked out how the game's data file is compressed, encrypted and laid out.
  The SDL2 port, and so this web port, relies on that work.
- LZRW3-A decompressor: Ross Williams, public domain.
- Web port: George Böhnisch.

The full license text is in `game/LICENSE`.
