#ifndef __WEB_H
#define __WEB_H

/*
 * web.h - Browser (Emscripten) integration for the web build.
 * Every function is a no-op in native builds.
 */

#include "compat.h"

/* Yield to the browser until the next animation frame. Called once per
 * presented frame so blocking loops in the original code never freeze the
 * tab. Time spent suspended (hidden tab) is removed from the game clock. */
void Web_WaitFrame(void);

/* Microseconds the game clock should subtract (time spent suspended). */
UInt64 Web_SuspendedMicroseconds(void);

/* Directory (with trailing slash) for persistent saves, or NULL natively. */
const char *Web_SaveDir(void);

/* Flush the save directory to IndexedDB. */
void Web_SyncSaves(void);

/* Tell the page the game loop has ended (Quit button). */
void Web_NotifyExit(void);

#endif
