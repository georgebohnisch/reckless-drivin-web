# Upstream

`game/src` and `game/include` are vendored from
[DarrCoh/reckless-drivin-sdl](https://github.com/DarrCoh/reckless-drivin-sdl)
at commit `294836c` (2026-09-30), which is itself a port of
[jechter/RecklessDrivin](https://github.com/jechter/RecklessDrivin), the original
source released by Jonas Echterhoff. Both are MIT licensed; see `LICENSE`.

Web-specific changes are guarded by `#ifdef __EMSCRIPTEN__` so the code still
builds natively. `git log -- game/` shows every change made after vendoring.
