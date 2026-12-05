# Reckless Drivin' web build (Emscripten + SDL2)
#   make          release build into dist/
#   make debug    debug build with assertions and sanitizer-style heap checks
#   make serve    serve dist/ at http://localhost:8080
#   make clean
#
# Requires the Emscripten SDK (emcc on PATH). See README.md.

EMCC     ?= emcc
OUT      := dist
SRC      := $(wildcard game/src/*.c)
INCLUDES := -Igame/include

COMMON_FLAGS := -sUSE_SDL=2 -std=gnu11 -Wno-dangling-else -Wno-shift-op-parentheses -Wno-absolute-value
LINK_FLAGS   := -sASYNCIFY -sASYNCIFY_STACK_SIZE=65536 \
                -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=64MB -sSTACK_SIZE=1MB \
                -sEXIT_RUNTIME=0 -lidbfs.js \
                -sEXPORTED_RUNTIME_METHODS=FS,addRunDependency,removeRunDependency \
                --preload-file assets/Data@/Data \
                --pre-js web/pre.js --shell-file web/shell.html

RELEASE_FLAGS := -O3 -flto
DEBUG_FLAGS   := -O1 -g -sASSERTIONS=2 -sSAFE_HEAP=1

.PHONY: all release debug serve clean

all: release

release: CFLAGS := $(COMMON_FLAGS) $(RELEASE_FLAGS)
release: $(OUT)/index.html

debug: CFLAGS := $(COMMON_FLAGS) $(DEBUG_FLAGS)
debug: $(OUT)/index.html

$(OUT)/index.html: $(SRC) $(wildcard game/include/*.h) web/shell.html web/pre.js web/about.html $(wildcard web/fonts/*) assets/Data Makefile
	@mkdir -p $(OUT)
	$(EMCC) $(SRC) $(INCLUDES) $(CFLAGS) $(LINK_FLAGS) -o $@
	cp web/about.html assets/icon.png $(OUT)/
	cp -r web/fonts $(OUT)/

serve:
	cd $(OUT) && python3 -m http.server 8080

clean:
	rm -rf $(OUT)
