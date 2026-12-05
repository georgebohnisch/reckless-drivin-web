// pre.js - runs before the game starts (Emscripten --pre-js).
// Mounts an IndexedDB-backed directory for preferences, high scores and lap
// records, and loads what is already stored before main() runs.
Module.preRun = Module.preRun || [];
Module.preRun.push(function () {
  FS.mkdir('/save');
  FS.mount(IDBFS, {}, '/save');
  addRunDependency('load-saves');
  FS.syncfs(true, function (err) {
    if (err) console.warn('[web] could not load saves', err);
    removeRunDependency('load-saves');
  });
});
