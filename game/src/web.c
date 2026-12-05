/*
 * web.c - Browser (Emscripten) integration for the web build.
 *
 * The original game runs its own blocking loops (menus, pause, fades, the
 * race itself). The build uses Asyncify, so these loops can suspend the C
 * stack and give control back to the browser. Web_WaitFrame is that yield
 * point: it resumes on the next requestAnimationFrame, which also paces
 * presentation to the display.
 */

#include "web.h"
#include <SDL.h>

#ifdef __EMSCRIPTEN__
#include <emscripten.h>

/* Resolves on the next animation frame. Returns the milliseconds waited.
 * If the tab is hidden, rAF stops firing; a timeout keeps the wait bounded
 * so audio callbacks and input polling still run occasionally. */
EM_ASYNC_JS(double, web_wait_animation_frame, (void), {
    const start = performance.now();
    await new Promise((resolve) => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        requestAnimationFrame(finish);
        setTimeout(finish, document.hidden ? 1000 : 100);
    });
    return performance.now() - start;
});

static UInt64 sSuspendedUs = 0;

/* Any wait longer than this is treated as the tab being suspended, and the
 * excess is removed from the game clock so the simulation does not try to
 * catch up hundreds of frames at once. */
#define kMaxFrameGapMs 100.0

void Web_WaitFrame(void)
{
    double waited = web_wait_animation_frame();
    if (waited > kMaxFrameGapMs)
        sSuspendedUs += (UInt64)((waited - 1000.0 / 60.0) * 1000.0);
}

UInt64 Web_SuspendedMicroseconds(void)
{
    return sSuspendedUs;
}

const char *Web_SaveDir(void)
{
    return "/save/";
}

void Web_SyncSaves(void)
{
    EM_ASM({
        if (typeof FS !== 'undefined' && FS.syncfs) {
            FS.syncfs(false, (err) => { if (err) console.warn('[web] save sync failed', err); });
        }
    });
}

void Web_NotifyExit(void)
{
    EM_ASM({ if (Module.onGameExit) Module.onGameExit(); });
}

#else /* native builds */

void Web_WaitFrame(void) {}
UInt64 Web_SuspendedMicroseconds(void) { return 0; }
const char *Web_SaveDir(void) { return NULL; }
void Web_SyncSaves(void) {}
void Web_NotifyExit(void) {}

#endif
