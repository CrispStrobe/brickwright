/* Original CrispBASIC transport instrumentation, BSD-3-Clause.
 * The interpreter writes once; the browser reads the committed byte count.
 * SDL still receives every VDU byte through its unchanged event queue.
 */
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <setjmp.h>
#include <unistd.h>
#include <emscripten/emscripten.h>
#include <emscripten/html5.h>
#include <emscripten/threading.h>
#include <SDL.h>
#include <SDL_ttf.h>
#include "vdu-stream.h"
extern int putkey(char);
extern int crisp_sdl_main(int, char **);
extern void crisp_sdl_shutdown(void);
extern void crisp_web_debug_shutdown(void);
extern void crisp_web_debug_check_stop(void);
extern void oswrch(unsigned char);
extern int vpoint(int, int), vtint(int, int), vgetc(int, int), widths(unsigned char *, int), oskey(int);
extern int vtint_(int, int), getchar_(int, int);
extern void getcsr(int *, int *), mouse(int *, int *, int *);
extern int getcsr_(void);
extern int getwid_(int, char *), nUserEv, bBackground;
extern SDL_sem *Sema4;
extern void crisp_sdl_queue_width_batch(void);
extern void mouseon(int), mouseoff(void), mouseto(int, int);
extern void sound(short, signed char, unsigned char, unsigned char), quiet(void);
extern void envel(signed char *);
extern void trap(void), crisp_sdl_stream_notify_exit(int), error(int, const char *);
extern void crisp_web_oscli(char *, int);
extern char *szLibrary, *szLoadDir, *szUserDir, *szTempDir, *szCmdLine;
extern jmp_buf env;

/* SDL 2.28.4 uses the literal selector #canvas. Bind that selector inside this
 * modularized Emscripten instance so the caller's canvas is authoritative,
 * including custom IDs and multiple independent displays on the same page.
 * The SDK documents specialHTMLTargets for exactly these local mappings. */
EM_JS_DEPS(crisp_canvas_target, "$specialHTMLTargets,$crispInstallPointerLock");
EM_JS(void, crisp_sdl_bind_canvas, (void), {
    specialHTMLTargets['#canvas'] = Module['canvas'];
    crispInstallPointerLock();
});
EM_JS_DEPS(crisp_audio_unlock, "$crispRemoveAudioUnlockListeners");
EM_JS(void, crisp_sdl_remove_audio_unlock_listeners, (void), {
    crispRemoveAudioUnlockListeners();
});
/* The GUI thread owns fullscreen, and disposal releases this canvas's
 * fullscreen state before tearing down the SDL window. */
EM_JS_DEPS(crisp_fullscreen, "$crispSetFullscreen,$crispReleaseFullscreen,$crispReleasePointerLock");
EM_JS(void, crisp_web_set_fullscreen, (int flag), {
    crispSetFullscreen(flag);
});
EM_JS(void, crisp_web_release_fullscreen, (void), {
    crispReleaseFullscreen();
    crispReleasePointerLock();
});

#define CRISP_SDL_CAPTURE_LIMIT (16u * 1024u * 1024u)
static unsigned char crisp_capture[CRISP_SDL_CAPTURE_LIMIT];
static uint32_t crisp_capture_length;
static uint32_t crisp_capture_overflow;
static uint32_t crisp_finished;
static uint32_t crisp_ready_for_input;
static int32_t crisp_exit_code;
static int crisp_capture_enabled;
static int crisp_startup_failed;
static int crisp_disposed;

/* A single request mailbox is ordered against the byte ring's published
 * position. Only the main thread submits; only the SDL interpreter worker
 * executes. Release/acquire publication protects every argument and result. */
/* Words 0-15 arguments, 16-19 results, 20 status (revision 5; revision 4
 * kept the status in word 19 and had at most three results). */
static int32_t crisp_request_buffer[21];
/* WIDTH's byte payload is separate from the fixed integer mailbox. Include
 * trailing zero bytes for the pinned renderer's bounded UTF-8 conversion. */
#define CRISP_SDL_REQUEST_TEXT_CAPACITY 65536u
static unsigned char crisp_request_bytes[CRISP_SDL_REQUEST_TEXT_CAPACITY + 4];
static uint32_t crisp_request_length;
static uint32_t crisp_request_state, crisp_request_operation, crisp_request_boundary;
static uint32_t crisp_stream_signal;
static uint32_t crisp_stream_space_waiter;
static uint32_t crisp_stream_lifecycle;
enum { CRISP_STREAM_SPACE_WAKE_STRIDE = 1024 };
static uint32_t crisp_refresh_signal;
static uint32_t crisp_event_room_signal;
static uint32_t crisp_event_ack_signal;
static uint32_t crisp_foreground_signal;
uint32_t *crisp_sdl_stream_signal_address(void) {
    return &crisp_stream_signal;
}
void crisp_sdl_wake_stream(void) {
    __atomic_add_fetch(&crisp_stream_signal, 1, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_stream_signal, 1);
}
static void crisp_publish_stream_lifecycle(void) {
    __atomic_add_fetch(&crisp_stream_lifecycle, 1, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_stream_lifecycle, 1);
}
static void crisp_wake_stream_writer(void) {
    if (__atomic_load_n(&crisp_stream_space_waiter, __ATOMIC_SEQ_CST)) {
        __atomic_store_n(&crisp_stream_space_waiter, 0, __ATOMIC_SEQ_CST);
        emscripten_futex_wake(&crisp_stream_space_waiter, 1);
    }
}
/* nUserEv drops when the GUI takes an event, before applying its effects. */
static uint32_t crisp_gui_event_active;
void crisp_sdl_gui_event_active(uint32_t active) {
    __atomic_store_n(&crisp_gui_event_active, active, __ATOMIC_RELEASE);
}
static void crisp_request_complete(void) {
    __atomic_store_n(&crisp_request_state, 2, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_request_state, 1);
}
/* Revision 4 Escape reporting. While the compiled program has an error
 * handler it turns report mode on (operation 21). Upstream trap() still
 * detects and acknowledges Escape exactly as the reference does (clear the
 * flag, flush the keyboard queue, quiet(), close *EXEC) and raises error 17;
 * crisp_sdl_stream_run catches that jump and completes the current or next
 * request with status 17 (crisp_request_buffer[20]) instead of ending. */
static int crisp_escape_report, crisp_escape_pending;
static volatile int crisp_request_running;
static uint32_t crisp_dispatch_active;
static SDL_threadID crisp_dispatch_thread;
static const unsigned char crisp_request_counts[24][2] = {
    {2,1}, {2,1}, {1,1}, {0,1}, {0,3}, {1,0},
    {4,0}, {14,0}, {0,0}, {1,0}, {0,0}, {2,0},
    {0,1}, {0,1}, {2,1}, {0,1}, {1,0}, {1,0}, {0,1}, {0,0}, {1,0},
    {0,0} /* 22: SYS, defined by its own slice */, {2,0}, {0,4}
};
/* The pinned interpreter's Boolean flags byte. Its ESCDIS bit is the state
 * that *ESC ON/OFF changes; putkey() then queues byte 27 instead of setting
 * the Escape condition. Revision 3 changes only that bit. */
/* In the pinned WASM headers (bin/wasm/BBC.h) this byte is not a separate
 * object: @flags% lives in the system-variable list at byte offset 183. */
extern int sysvar[];
/* @hwnd% is the SDL window pointer at byte 60 in bin/wasm/bbcsdl.h. */
static int crisp_window_flags_on_gui(void) {
    SDL_Window *window = *(SDL_Window **)((char *)sysvar + 60);
    return (int)SDL_GetWindowFlags(window);
}
static void crisp_window_title_on_gui(void) {
    SDL_Window *window = *(SDL_Window **)((char *)sysvar + 60);
    SDL_SetWindowTitle(window, (const char *)crisp_request_bytes);
}
static int crisp_capture_mouse_on_gui(int enabled) {
    return SDL_CaptureMouse((SDL_bool)enabled);
}
static int crisp_window_matches_on_gui(int candidate) {
    return -(sysvar[60 / 4] == candidate);
}
/* @hpal% names BBCSDL's palette array. Drawing and both mailbox accesses
 * run on the GUI thread so no palette address or unsynchronised read escapes. */
extern unsigned int palette[256];
static int crisp_palette_word_on_gui(int offset) {
    return (int32_t)palette[offset / 4];
}
static void crisp_palette_word_set_on_gui(int offset, int word) {
    palette[offset / 4] = (uint32_t)word;
}
/* @hwo% is the SDL_AudioDeviceID at byte 328 in pinned bin/wasm/bbcsdl.h. */
#define CRISP_SDL_AUDIO_DEVICE sysvar[328 / 4]
static void crisp_close_audio_on_gui(int device) {
    SDL_CloseAudioDevice((SDL_AudioDeviceID)(uint32_t)device);
}
/* @ox% and @oy% are display offsets in the pinned bin/wasm/bbcsdl.h.
 * The mailbox admits only axes 0 and 1 before dispatch. */
static int *crisp_display_origin(int axis) {
    return &sysvar[axis == 0 ? 88 / 4 : 100 / 4];
}
/* pan x, pan y and zoom in pinned bin/wasm/bbcsdl.h. The renderer
 * interprets zoom's 32-bit pattern as an unsigned fixed-point scale. */
static int *crisp_display_transform(int field) {
    static const int offsets[] = {380 / 4, 396 / 4, 212 / 4};
    return &sysvar[offsets[field]];
}
/* Selected scalar fields from the pinned WASM vduvar layout. */
extern int vduvar[];
/* kbdqw and kbdqr in the pinned bin/wasm/bbcsdl.h. Queue producers
 * run on the GUI thread, including ordinary SDL key events. */
static int crisp_key_queue_index_on_gui(int cursor) {
    return ((unsigned char *)vduvar)[203 + cursor];
}
static void crisp_key_queue_push_on_gui(int value) {
    putkey((char)value);
}
/* The GUI thread owns character geometry. Guest code gets a ticket for
 * the saved scalar, so a restore can only write the value we cleared. */
struct crisp_metric_save {
    struct crisp_metric_save *previous;
    int32_t ticket, offset, value;
};
static struct crisp_metric_save *crisp_metric_scope;
static int32_t crisp_metric_ticket;

static int crisp_vdu_metric_scope_on_gui(int offset, int ticket) {
    int *metric = &vduvar[offset / 4];
    struct crisp_metric_save *save = crisp_metric_scope;
    if (ticket == 0) {
        if (crisp_metric_ticket == INT32_MAX) return 0;
        save = malloc(sizeof *save);
        if (!save) return 0;
        save->previous = crisp_metric_scope;
        save->ticket = ++crisp_metric_ticket;
        save->offset = offset;
        save->value = *metric;
        crisp_metric_scope = save;
        *metric = 0;
        return save->ticket;
    }
    if (!save || save->offset != offset || save->ticket != (ticket > 0 ? ticket : -ticket)) return 0;
    if (ticket > 0) *metric = save->value;
    crisp_metric_scope = save->previous;
    free(save);
    return 1;
}
/* vdustr in bin/wasm/bbdata_wasm32.c describes 80 bytes at vduvar.
 * The hfont and hrect pointers stay inside the renderer. hrect points at
 * the renderer's static rectangle. Fonts are held while a save can restore them. */
enum { CRISP_VDU_SNAPSHOT_BYTES = 80, CRISP_VDU_FONT_OFFSET = 56 };
struct crisp_vdu_snapshot {
    struct crisp_vdu_snapshot *next;
    int32_t ticket;
    TTF_Font *font;
    unsigned char state[CRISP_VDU_SNAPSHOT_BYTES];
};
static struct crisp_vdu_snapshot *crisp_vdu_snapshots;
static int32_t crisp_vdu_snapshot_ticket;
extern void crisp_web_clear_vdu_font_cache(void);

static TTF_Font *crisp_vdu_font(void) {
    TTF_Font *font;
    memcpy(&font, (unsigned char *)vduvar + CRISP_VDU_FONT_OFFSET, sizeof font);
    return font;
}
void crisp_web_close_vdu_font(TTF_Font *font) {
    for (const struct crisp_vdu_snapshot *save = crisp_vdu_snapshots; save; save = save->next)
        if (save->font == font) return;
    TTF_CloseFont(font);
}
static void crisp_vdu_snapshot_release(struct crisp_vdu_snapshot **link) {
    struct crisp_vdu_snapshot *save = *link;
    *link = save->next;
    if (save->font && save->font != crisp_vdu_font()) crisp_web_close_vdu_font(save->font);
    free(save);
}
static int crisp_vdu_snapshot_on_gui(int action, int ticket) {
    if (crisp_disposed) return 0;
    if (action == 0) {
        if (crisp_vdu_snapshot_ticket == INT32_MAX) return 0;
        struct crisp_vdu_snapshot *save = malloc(sizeof *save);
        if (!save) return 0;
        memcpy(save->state, vduvar, sizeof save->state);
        save->font = crisp_vdu_font();
        save->ticket = ++crisp_vdu_snapshot_ticket;
        save->next = crisp_vdu_snapshots;
        crisp_vdu_snapshots = save;
        return save->ticket;
    }
    struct crisp_vdu_snapshot **link = &crisp_vdu_snapshots;
    while (*link && (*link)->ticket != ticket) link = &(*link)->next;
    if (!*link) return 0;
    if (action == 2) crisp_vdu_snapshot_release(link);
    else {
        TTF_Font *old = crisp_vdu_font();
        if (old != (*link)->font) {
            crisp_web_clear_vdu_font_cache();
            if (old) crisp_web_close_vdu_font(old);
        }
        memcpy(vduvar, (*link)->state, sizeof (*link)->state);
    }
    return 1;
}
/* hrect and vflags in the pinned bin/wasm/bbcsdl.h. Whole VDU copies
 * restore the reference to ClipRect, while this API copies its contents. */
enum { CRISP_VDU_CLIP_OFFSET = 60, CRISP_VDU_FLAGS_OFFSET = 74, CRISP_VDU_USER_FONT = 64 };
static SDL_Rect *crisp_vdu_clip(void) {
    SDL_Rect *rect;
    memcpy(&rect, (unsigned char *)vduvar + CRISP_VDU_CLIP_OFFSET, sizeof rect);
    return rect;
}
static void crisp_vdu_region_read_on_gui(void) {
    int32_t *args = crisp_request_buffer, *result = args + 16;
    if (args[0] == 0) memcpy(result, palette + 4 * args[1], 16);
    else {
        const SDL_Rect *rect = crisp_vdu_clip();
        if (rect) memcpy(result, rect, 16);
    }
}
static int crisp_vdu_region_write_on_gui(void) {
    const unsigned char *data = crisp_request_bytes + 1;
    if (crisp_request_bytes[0] == 0) {
        memcpy(palette, data, 64);
        return 1;
    }
    SDL_Rect *active = crisp_vdu_clip(), rectangle;
    memcpy(&rectangle, data, sizeof rectangle);
    if (!active || rectangle.x < 0 || rectangle.y < 0 || rectangle.w <= 0 || rectangle.h <= 0 ||
        rectangle.x > INT32_MAX - rectangle.w || rectangle.y > INT32_MAX - rectangle.h) return 0;
    *active = rectangle;
    return 1;
}
static int crisp_vdu_resource_on_gui(int resource, int detach) {
    unsigned char *vdu = (unsigned char *)vduvar;
    if (resource == 0) {
        TTF_Font *font = crisp_vdu_font();
        if (!detach) return font != NULL;
        if (font) {
            crisp_web_clear_vdu_font_cache();
            crisp_web_close_vdu_font(font);
        }
        font = NULL;
        memcpy(vdu + CRISP_VDU_FONT_OFFSET, &font, sizeof font);
        vdu[CRISP_VDU_FLAGS_OFFSET] &= ~CRISP_VDU_USER_FONT;
    } else {
        if (!detach) return crisp_vdu_clip() != NULL;
        SDL_Rect *rect = NULL;
        memcpy(vdu + CRISP_VDU_CLIP_OFFSET, &rect, sizeof rect);
    }
    return 1;
}
static int crisp_display_queue_idle(void) {
    // Read the in-flight flag after the queue count. Taking the last event
    // publishes the active flag before decrementing the count.
    return SDL_AtomicGet((SDL_atomic_t *)&nUserEv) == 0 &&
        !__atomic_load_n(&crisp_gui_event_active, __ATOMIC_ACQUIRE) &&
        !__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE) && ((signed char *)vduvar)[75] <= 0;
}

void crisp_sdl_os_command_fence(void) {
    if (!crisp_display_queue_idle()) getcsr(NULL, NULL);
}

extern TTF_Font *openfont_(char *, int);
extern void crisp_web_apply_refresh(unsigned);

static int crisp_font_on_gui(int path, int settings) {
    if (crisp_disposed || !crisp_display_queue_idle()) return -1;
    return openfont_((char *)(uintptr_t)(uint32_t)path, settings) != NULL;
}

int crisp_web_try_font(char *path, int settings) {
    if (!crisp_display_queue_idle()) return -1;
    return emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_III,
        (void *)crisp_font_on_gui, (int32_t)(uintptr_t)path, settings);
}

static int crisp_refresh_on_gui(int mode) {
    if (crisp_disposed || !crisp_display_queue_idle()) return 0;
    crisp_web_apply_refresh((unsigned)mode);
    return 1;
}

int crisp_web_try_refresh(int mode) {
    return crisp_display_queue_idle() && emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_II,
        (void *)crisp_refresh_on_gui, mode);
}

extern int crisp_web_mouse_if_idle(int *, int *, int *);
static int crisp_mouse_if_idle_on_gui(void) {
    if (crisp_disposed || !crisp_display_queue_idle()) return 0;
    int32_t *r = crisp_request_buffer + 16;
    return crisp_web_mouse_if_idle(&r[0], &r[1], &r[2]);
}

static int crisp_display_idle_on_gui(void) {
    return !crisp_disposed && crisp_display_queue_idle() && !SDL_HasEvents(SDL_FIRSTEVENT, SDL_LASTEVENT);
}

static int crisp_caret_if_idle_on_gui(void) {
    if (!crisp_display_idle_on_gui()) return 0;
    const uint32_t xy = (uint32_t)getcsr_();
    crisp_request_buffer[16] = crisp_request_operation == 13 ? xy & 0xFFFFu : xy >> 16;
    return 1;
}

enum { CRISP_READBACK_DEFERRED = -2 }; // The renderer returns -1 or a nonnegative value.

static int crisp_readback_if_idle_on_gui(int x, int y, int character) {
    if (!crisp_display_idle_on_gui()) return CRISP_READBACK_DEFERRED;
    return character ? getchar_(x, y) : vtint_(x, y);
}

int crisp_web_try_readback(int x, int y, int character, int *result) {
    if (!crisp_display_queue_idle()) return 0;
    const int value = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_IIII,
        (void *)crisp_readback_if_idle_on_gui, x, y, character);
    if (value == CRISP_READBACK_DEFERRED) return 0;
    *result = value;
    return 1;
}

static int crisp_measure_idle_width_on_gui(void) {
    if (crisp_disposed || !crisp_display_queue_idle()) return 0;
    crisp_request_buffer[16] = getwid_((int)crisp_request_length, (char *)crisp_request_bytes);
    return 1;
}

static int crisp_measure_idle_width(void) {
    // The mailbox already terminates the packet. Let upstream widths()
    // handle control bytes and their parameters.
    for (uint32_t i = 0; i < crisp_request_length; ++i)
        if (crisp_request_bytes[i] < ' ') return 0;
    return emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_I,
        (void *)crisp_measure_idle_width_on_gui);
}

void crisp_sdl_width_batch_on_gui(void) {
    char *text = (char *)crisp_request_bytes;
    for (int i = 0; i < 4; i++) {
        const int length = (int)strlen(text);
        crisp_request_buffer[16 + i] = getwid_(length, text);
        text += length + 1;
    }
}

static int crisp_measure_idle_width_batch_on_gui(void) {
    if (crisp_disposed || !crisp_display_queue_idle()) return 0;
    crisp_sdl_width_batch_on_gui();
    return 1;
}

static void crisp_font_size_on_gui(void) {
    int32_t *r = crisp_request_buffer + 16;
    TTF_Font *font = crisp_vdu_font();
    int width = 0, height = 0;
    r[0] = font ? TTF_SizeUTF8(font, (const char *)crisp_request_bytes, &width, &height) : -1;
    if (r[0] == 0) {
        r[1] = width;
        r[2] = height;
    }
}
#include "web-text.h"
extern int bChanged;

static void crisp_text_request_on_gui(void) {
    int32_t *r = crisp_request_buffer + 16;
    if (crisp_disposed) return;
    if (crisp_request_operation == 88) {
        r[0] = crisp_text_render(crisp_vdu_font(), crisp_request_bytes);
        return;
    }
    SDL_Renderer *renderer;
    memcpy(&renderer, (unsigned char *)sysvar + 12, sizeof renderer);
    crisp_text_operation(renderer, crisp_request_buffer, r);
    if (r[0] == 0 && (crisp_request_buffer[0] == CRISP_TEXT_COPY || crisp_request_buffer[0] == CRISP_TEXT_COPY_CROP))
        bChanged = 1;
}

static void crisp_backdrop_request_on_gui(void);

static int crisp_vdu_field_width(int offset, int writing) {
    switch (offset) {
        case 68: case 69: case 72: case 73: case 74: case 78: return 1;
        case 8: case 12: case 16: case 20: case 48: case 52: case 64: case 252: return 4;
        case 0: case 4: case 208: case 212: case 216: case 220: return writing ? 0 : 4;
        default: return 0;
    }
}
static int32_t crisp_vdu_field_read(int offset) {
    return crisp_vdu_field_width(offset, 0) == 1
        ? ((unsigned char *)vduvar)[offset] : vduvar[offset / 4];
}
static void crisp_vdu_field_write(int offset, int32_t value) {
    if (crisp_vdu_field_width(offset, 1) == 1) ((unsigned char *)vduvar)[offset] = (unsigned char)value;
    else vduvar[offset / 4] = value;
}
#define CRISP_SDL_FLAGS ((unsigned char *)((char *)sysvar + 183))
#define CRISP_SDL_ESCDIS 0x40
/* *KEY strings: (char ***)(stavar + 424) in bin/wasm/bbcsdl.h. */
extern int stavar[];
#define CRISP_SDL_KEYSTR (*(char ***)((char *)stavar + 424))
#define CRISP_SDL_KEYPTR (*(unsigned char **)((char *)stavar + 436))
/* *SYS stores its value in the char at sysvar+181 (bin/wasm/bbcsdl.h). */
#define CRISP_SDL_SYSFLG ((volatile char *)((char *)sysvar + 181))
/* Revision 5 host OS services. errtxt (stavar+364, bin/wasm/BBC.h) is the
 * message the reference's error() stored; platform is sysvar+348. */
#define CRISP_SDL_ERRTXT (*(const char **)((char *)stavar + 364))
#define CRISP_SDL_PLATFORM (*(unsigned int *)((char *)sysvar + 348))
static unsigned char crisp_os_error[256];
static uint32_t crisp_os_error_length;
static char crisp_os_cwd[4100];
static int crisp_chain_pending;
static int crisp_child_running;
extern int crisp_web_chain_stage(const unsigned char *, size_t, const char **);
extern int crisp_web_chain_run(void);
/* Revision 5 events (bin/wasm/bbcsdl.h): timtrp, clotrp, siztrp, systrp and
 * moutrp are consecutive heapptrs at stavar+388..404; eventq is the int ring
 * at stavar+432; evtqw/evtqr are the bytes at vduvar+205/206. The upstream
 * SDL thread queues events with putevt() only while the matching trap is
 * nonzero, so operation 23 stores the compiled handler id there in place of
 * a BASIC text address, and the unchanged event code does the rest. */
#define CRISP_SDL_TRAP(kind) (*(volatile int *)((char *)stavar + 384 + 4 * (kind)))
#define CRISP_SDL_EVENTQ (*(int **)((char *)stavar + 432))
#define CRISP_SDL_EVTQW (*(volatile unsigned char *)((char *)vduvar + 205))
#define CRISP_SDL_EVTQR (*(volatile unsigned char *)((char *)vduvar + 206))

static int crisp_request_cancelled(void) {
    return __atomic_load_n(&crisp_stream_cancelled, __ATOMIC_ACQUIRE) != 0;
}

/* Called by the pinned event-queue adapter. A shutdown wake must never be
 * lost to a later synchronous request.
 * Only the owning worker may jump to the frame established by stream_run. */
void crisp_sdl_stream_check_cancelled(void) {
    if (crisp_request_cancelled() && __atomic_load_n(&crisp_dispatch_active, __ATOMIC_ACQUIRE) &&
        SDL_ThreadID() == crisp_dispatch_thread)
        longjmp(env, crisp_child_running ? ~130 : 130);
}

void crisp_web_notify_refresh(void) {
    __atomic_add_fetch(&crisp_refresh_signal, 1, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_refresh_signal, 1);
}

void crisp_web_wait_refresh(void) {
    const unsigned char *refresh = (const unsigned char *)sysvar + 182;
    for (;;) {
        const uint32_t signal = __atomic_load_n(&crisp_refresh_signal, __ATOMIC_ACQUIRE);
        crisp_sdl_stream_check_cancelled();
        crisp_web_debug_check_stop();
        if (!(__atomic_load_n(refresh, __ATOMIC_ACQUIRE) & 1)) return;
        // Service the queued callbacks that SDL_Delay processes on this worker.
        emscripten_current_thread_process_queued_calls();
        emscripten_futex_wait(&crisp_refresh_signal, signal, INFINITY);
    }
}

void crisp_web_notify_event_room(void) {
    __atomic_add_fetch(&crisp_event_room_signal, 1, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_event_room_signal, 1);
}

void crisp_web_wait_event_room(int limit) {
    for (;;) {
        // A dequeue or shutdown racing the capacity check changes this generation.
        const uint32_t signal = __atomic_load_n(&crisp_event_room_signal, __ATOMIC_ACQUIRE);
        crisp_sdl_stream_check_cancelled();
        if (SDL_AtomicGet((SDL_atomic_t *)&nUserEv) < limit) return;
        emscripten_current_thread_process_queued_calls();
        emscripten_futex_wait(&crisp_event_room_signal, signal, INFINITY);
    }
}

static void crisp_web_wake_event_ack(void) {
    __atomic_add_fetch(&crisp_event_ack_signal, 1, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_event_ack_signal, 1);
}

void crisp_web_post_event_ack(void) {
    if (SDL_SemPost(Sema4) == 0) crisp_web_wake_event_ack();
}

void crisp_web_wait_event_ack(void) {
    for (;;) {
        const uint32_t signal = __atomic_load_n(&crisp_event_ack_signal, __ATOMIC_ACQUIRE);
        crisp_sdl_stream_check_cancelled();
        if (SDL_SemTryWait(Sema4) != SDL_MUTEX_TIMEDOUT) break;
        emscripten_futex_wait(&crisp_event_ack_signal, signal, INFINITY);
    }
    crisp_sdl_stream_check_cancelled();
}

void crisp_web_wake_foreground(void) {
    __atomic_add_fetch(&crisp_foreground_signal, 1, __ATOMIC_RELEASE);
    emscripten_futex_wake(&crisp_foreground_signal, 1);
}

void crisp_web_set_background(int background) {
    __atomic_store_n(&bBackground, background, __ATOMIC_RELEASE);
    if (!background) crisp_web_wake_foreground();
}

void crisp_web_wait_foreground(void) {
    while (__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE)) {
        const uint32_t signal = __atomic_load_n(&crisp_foreground_signal, __ATOMIC_ACQUIRE);
        crisp_sdl_stream_check_cancelled();
        crisp_web_debug_check_stop();
        if (!__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE)) return;
        emscripten_futex_wait(&crisp_foreground_signal, signal, INFINITY);
    }
}

void crisp_web_wait_centiseconds(int32_t centiseconds) {
    if (centiseconds < 0) {
        SDL_Delay(0);
        return;
    }
    if (centiseconds == 0) {
        trap();
        SDL_Delay(1);
        return;
    }
    const uint64_t start = SDL_GetTicks64(), duration = (uint64_t)(uint32_t)centiseconds * 10u;
    for (;;) {
        // Take the generation before checking for Escape, Stop or cancellation.
        const uint32_t signal = __atomic_load_n(&crisp_stream_signal, __ATOMIC_ACQUIRE);
        crisp_sdl_stream_check_cancelled();
        trap();
        emscripten_current_thread_process_queued_calls();
        const uint64_t elapsed = SDL_GetTicks64() - start;
        if (elapsed >= duration) break;
        emscripten_futex_wait(&crisp_stream_signal, signal, (double)(duration - elapsed));
    }
}

int crisp_web_read_key(int32_t wait, int indefinitely) {
    if (!indefinitely && wait <= 0) return oskey(wait);
    const uint64_t start = indefinitely ? 0 : SDL_GetTicks64();
    const uint64_t duration = (uint64_t)(uint32_t)wait * 10u;
    const int pending = oskey(0);
    if (pending >= 0) return pending;
    for (;;) {
        // Snapshot before the predicates so input or Stop cannot race the wait.
        const uint32_t signal = __atomic_load_n(&crisp_stream_signal, __ATOMIC_ACQUIRE);
        crisp_sdl_stream_check_cancelled();
        trap();
        emscripten_current_thread_process_queued_calls();
        const int key = oskey(0);
        if (key >= 0) return key;
        double remaining = INFINITY;
        if (!indefinitely) {
            const uint64_t elapsed = SDL_GetTicks64() - start;
            if (elapsed >= duration) return -1;
            remaining = (double)(duration - elapsed);
        }
        emscripten_futex_wait(&crisp_stream_signal, signal, remaining);
    }
}

static void crisp_request_run(void) {
    int32_t *a = crisp_request_buffer, *r = crisp_request_buffer + 16;
    r[0] = r[1] = r[2] = r[3] = r[4] = 0;
    if (crisp_request_operation == 82 && a[0] == 2) {
        /* Dropping a snapshot can run while BASIC is unwinding an error.
         * Leave a pending Escape for the next executable request. */
        r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_III,
            (void *)crisp_vdu_snapshot_on_gui, a[0], a[1]);
        crisp_request_complete();
        return;
    }
    if (crisp_request_operation == 21 && !a[0] && crisp_escape_pending) {
        /* The handler is gone: an Escape still pending ends the program as
         * an untrapped error 17, exactly as without report mode. */
        crisp_escape_report = crisp_escape_pending = 0;
        error(17, NULL);
    }
    if (crisp_request_operation == 21) crisp_escape_report = a[0] != 0;
    if (crisp_request_operation == 41) {
        /* Host text needs no display fence and never raises an error. */
        const unsigned char *text = NULL;
        uint32_t length = 0, platform;
        char cwd[4100];
        switch (a[0]) {
            case 0: text = crisp_os_error; length = crisp_os_error_length; break;
            case 1: text = (const unsigned char *)szLibrary; break;
            case 2: text = (const unsigned char *)szLoadDir; break;
            case 3: text = (const unsigned char *)szUserDir; break;
            case 4: text = (const unsigned char *)szTempDir; break;
            case 5: text = (const unsigned char *)szCmdLine; break;
            case 6: platform = CRISP_SDL_PLATFORM; text = (const unsigned char *)&platform; length = 4; break;
            case 7: if (getcwd(cwd, sizeof cwd)) text = (const unsigned char *)cwd; break;
        }
        if (text && a[0] >= 1 && a[0] != 6) length = (uint32_t)strlen((const char *)text);
        if (length > 65536u) length = 0;
        r[0] = (int32_t)length;
        for (uint32_t i = 0; i < 8; ++i) {
            const uint32_t at = (uint32_t)a[1] + i;
            if (a[1] >= 0 && at < length) r[1 + i / 4] |= (int32_t)((uint32_t)text[at] << (8 * (i % 4)));
        }
        crisp_request_complete();
        return;
    }
    /* Operation 23 only changes trap state and never reports Escape; a
     * pending Escape stays pending for the next other request. */
    if (crisp_escape_report && crisp_escape_pending && crisp_request_operation != 23) {
        /* An Escape that arrived between requests interrupts the statement
         * that issues the next request, before it takes effect. */
        crisp_escape_pending = 0;
        r[4] = 17;
        crisp_request_complete();
        return;
    }
    crisp_request_running = 1;
    /* Operations that queue their own SDL event already observe earlier
     * drawing. Width checks the queue on the GUI and queues a measurement
     * when it is busy. Other operations need a fence only while graphics
     * are pending or SDL is deferring display events. OS commands apply
     * the fence after parsing, since FONT and REFRESH synchronize directly. */
    // A nonblocking key poll never reads display state. Earlier VDU bytes
    // are already submitted in order and may finish while the poll runs.
    const int key_poll = crisp_request_operation == 3 && a[0] <= 0;
    if (!key_poll && crisp_request_operation != 1 && crisp_request_operation != 2 &&
        crisp_request_operation != 5 && crisp_request_operation != 12 &&
        crisp_request_operation != 13 && crisp_request_operation != 14 &&
        crisp_request_operation != 15 && crisp_request_operation != 16 &&
        crisp_request_operation != 23 && crisp_request_operation != 24 &&
        crisp_request_operation != 40 && crisp_request_operation != 91 && !crisp_display_queue_idle()) getcsr(NULL, NULL);
    crisp_sdl_stream_check_cancelled();
    switch (crisp_request_operation) {
        case 1: r[0] = vpoint(a[0], a[1]); break;
        case 2: r[0] = vtint(a[0], a[1]); break;
        case 3: r[0] = crisp_web_read_key(a[0], 0); break;
        case 4: r[0] = crisp_web_read_key(0, 1); break;
        case 5:
            if (!crisp_display_queue_idle() || !emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_I,
                    (void *)crisp_mouse_if_idle_on_gui))
                mouse(&r[0], &r[1], &r[2]);
            break;
        case 6: crisp_web_wait_centiseconds(a[0]); break;
        case 7: sound((short)a[0], (signed char)a[1], (unsigned char)a[2], (unsigned char)a[3]); break;
        case 8: {
            signed char envelope[14];
            for (int i = 0; i < 14; ++i) envelope[i] = (signed char)a[i];
            envel(envelope); break;
        }
        case 9: quiet(); break;
        case 10: mouseon(a[0]); break;
        case 11: mouseoff(); break;
        case 12: mouseto(a[0], a[1]); break;
        case 13: case 14:
            if (!crisp_display_queue_idle() || !emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_I,
                    (void *)crisp_caret_if_idle_on_gui)) {
                if (crisp_request_operation == 13) getcsr(&r[0], NULL);
                else getcsr(NULL, &r[0]);
            }
            break;
        case 15: r[0] = vgetc(a[0], a[1]); break;
        case 16:
            if (!crisp_measure_idle_width()) r[0] = widths(crisp_request_bytes, (int)crisp_request_length);
            break;
        case 17:
            if (a[0]) __atomic_or_fetch(CRISP_SDL_FLAGS, CRISP_SDL_ESCDIS, __ATOMIC_SEQ_CST);
            else __atomic_and_fetch(CRISP_SDL_FLAGS, (unsigned char)~CRISP_SDL_ESCDIS, __ATOMIC_SEQ_CST);
            break;
        case 18: *CRISP_SDL_SYSFLG = (char)a[0]; break;
        /* @flags% is the int at sysvar+180: tempo, *SYS, *REFRESH, flags. */
        case 19: memcpy(&r[0], (char *)sysvar + 180, sizeof r[0]); break;
        case 20: {
            /* As bbccli.c *KEY: replace slot n with malloc'd parsed bytes
             * plus a NUL, or leave it empty for an empty definition. */
            if (crisp_request_bytes[0] < 1 || crisp_request_bytes[0] > 24) break;
            char **slot = CRISP_SDL_KEYSTR + crisp_request_bytes[0];
            free(*slot); *slot = NULL;
            if (crisp_request_length > 1) {
                *slot = malloc(crisp_request_length);
                if (*slot) {
                    memcpy(*slot, crisp_request_bytes + 1, crisp_request_length - 1);
                    (*slot)[crisp_request_length - 1] = 0;
                }
            }
            break;
        }
        case 21: break;
        case 40: case 66: {
            /* The reference oscli() or CHAIN file setup. Their BASIC
             * errors complete this request with the error number; the text
             * stays for operation 41. Escape, cancellation and QUIT jumps
             * continue to the outer handler. */
            jmp_buf saved;
            int code;
            crisp_os_error_length = 0;
            memcpy(&saved, &env, sizeof env);
            code = setjmp(env);
            if (code == 0 && crisp_request_operation == 40) {
                crisp_request_bytes[crisp_request_length] = 13;
                crisp_web_oscli((char *)crisp_request_bytes, 1);
            } else if (code == 0) {
                const char *text;
                r[0] = crisp_web_chain_stage(crisp_request_bytes, crisp_request_length, &text);
                if (r[0]) {
                    crisp_os_error_length = (uint32_t)strlen(text);
                    memcpy(crisp_os_error, text, crisp_os_error_length);
                } else __atomic_store_n(&crisp_chain_pending, 1, __ATOMIC_RELEASE);
            }
            memcpy(&env, &saved, sizeof env);
            if (code != 0) {
                if (code < 0 || code > 255 || code == 17 || crisp_request_cancelled()) longjmp(env, code);
                const char *text = CRISP_SDL_ERRTXT;
                uint32_t n = 0;
                while (text && n < sizeof crisp_os_error && text[n]) { crisp_os_error[n] = (unsigned char)text[n]; ++n; }
                crisp_os_error_length = n;
                r[0] = code;
            }
            break;
        }
        case 42:
            memcpy(crisp_os_cwd, crisp_request_bytes, crisp_request_length);
            crisp_os_cwd[crisp_request_length] = 0;
            r[0] = chdir(crisp_os_cwd) != 0;
            break;
        case 55: r[0] = *crisp_display_origin(a[0]); break;
        case 56: *crisp_display_origin(a[0]) = a[1]; break;
        case 57: r[0] = CRISP_SDL_AUDIO_DEVICE; break;
        case 58:
            /* The @memhdc% marker in BBCSDL's SYS sends the close to the
             * GUI thread. The device slot is cleared by the next BASIC store. */
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_VI,
                (void *)crisp_close_audio_on_gui, CRISP_SDL_AUDIO_DEVICE);
            break;
        case 59: CRISP_SDL_AUDIO_DEVICE = 0; break;
        case 60: r[0] = *crisp_display_transform(a[0]); break;
        case 61: *crisp_display_transform(a[0]) = a[1]; break;
        case 62:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_I,
                (void *)crisp_window_flags_on_gui);
            break;
        case 63:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_VI,
                (void *)crisp_web_set_fullscreen, a[0]);
            r[0] = 0;
            break;
        case 64: r[0] = crisp_vdu_field_read(a[0]); break;
        case 65: crisp_vdu_field_write(a[0], a[1]); break;
        case 77:
            r[0] = crisp_vdu_field_read(a[0]);
            crisp_vdu_field_write(a[0], 0);
            break;
        case 67:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_V, (void *)crisp_window_title_on_gui);
            break;
        case 68: {
            const uint64_t counter = SDL_GetPerformanceCounter();
            r[0] = (int32_t)(uint32_t)counter;
            r[1] = (int32_t)(counter >> 32);
            break;
        }
        case 69:
            r[0] = SDL_SetHint(SDL_HINT_RENDER_SCALE_QUALITY, (const char *)crisp_request_bytes);
            break;
        case 70:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_II,
                (void *)crisp_palette_word_on_gui, a[0]);
            break;
        case 71:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_VII,
                (void *)crisp_palette_word_set_on_gui, a[0], a[1]);
            break;
        case 72: r[0] = ((unsigned char *)vduvar)[a[0]]; break;
        case 73:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_II,
                (void *)crisp_capture_mouse_on_gui, a[0]);
            break;
        case 74:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_II,
                (void *)crisp_window_matches_on_gui, a[0]);
            break;
        case 78:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_II,
                (void *)crisp_key_queue_index_on_gui, a[0]);
            break;
        case 79:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_VI,
                (void *)crisp_key_queue_push_on_gui, a[0]);
            break;
        case 81:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_III,
                (void *)crisp_vdu_metric_scope_on_gui, a[0], a[1]);
            break;
        case 82:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_III,
                (void *)crisp_vdu_snapshot_on_gui, a[0], a[1]);
            break;
        case 83:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_V, (void *)crisp_vdu_region_read_on_gui);
            break;
        case 84:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_I, (void *)crisp_vdu_region_write_on_gui);
            break;
        case 85:
            r[0] = emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_III,
                (void *)crisp_vdu_resource_on_gui, a[0], a[1]);
            break;
        case 86:
            r[0] = (int32_t)SDL_ComposeCustomBlendMode(a[0], a[1], a[2], a[3], a[4], a[5]);
            break;
        case 87:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_V, (void *)crisp_font_size_on_gui);
            break;
        case 88:
        case 89:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_V, (void *)crisp_text_request_on_gui);
            break;
        case 90: r[0] = CRISP_SDL_KEYPTR != NULL; break;
        case 92:
            emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_V, (void *)crisp_backdrop_request_on_gui);
            break;
        case 91:
            if (!emscripten_sync_run_in_main_runtime_thread(EM_FUNC_SIG_I,
                (void *)crisp_measure_idle_width_batch_on_gui))
                crisp_sdl_queue_width_batch();
            break;
        case 23:
            if (a[0] >= 1 && a[0] <= 5) __atomic_store_n(&CRISP_SDL_TRAP(a[0]), a[1], __ATOMIC_SEQ_CST);
            break;
        case 24: {
            /* getevt() in bbcmos.c, which is static: dequeue one (handler,
             * @msg%, @wparam%, @lparam%) entry from the 32-slot ring. */
            unsigned char al = CRISP_SDL_EVTQR;
            int *queue = CRISP_SDL_EVENTQ;
            if (al == CRISP_SDL_EVTQW || queue == NULL) break;
            const int index = al >> 2;
            r[3] = queue[index];
            r[1] = queue[index + 1];
            r[2] = queue[index + 64];
            r[0] = queue[index + 65];
            CRISP_SDL_EVTQR = (unsigned char)(al + 8);
            break;
        }
    }
    crisp_request_running = 0;
    crisp_request_complete();
}

#include "web-backdrop.h"

void crisp_sdl_capture(unsigned char byte) {
    if (!crisp_capture_enabled) return;
    uint32_t length = __atomic_load_n(&crisp_capture_length, __ATOMIC_RELAXED);
    if (length == CRISP_SDL_CAPTURE_LIMIT) {
        if (!__atomic_exchange_n(&crisp_capture_overflow, 1, __ATOMIC_ACQ_REL))
            crisp_publish_stream_lifecycle();
        return;
    }
    crisp_capture[length] = byte;
    __atomic_store_n(&crisp_capture_length, length + 1, __ATOMIC_RELEASE);
}

void crisp_sdl_complete(int32_t code) {
    // Both callers run on the GUI thread. The retained canvas continues
    // ticking after completion, but the terminal status is published once.
    if (__atomic_load_n(&crisp_finished, __ATOMIC_RELAXED)) return;
    crisp_exit_code = code;
    __atomic_store_n(&crisp_finished, 1, __ATOMIC_RELEASE);
    crisp_publish_stream_lifecycle();
}

void crisp_sdl_input_ready(void) {
    const char *capture = getenv("CRISP_BASIC_CAPTURE_VDU");
    crisp_capture_enabled = capture && strcmp(capture, "1") == 0;
    __atomic_store_n(&crisp_ready_for_input, 1, __ATOMIC_RELEASE);
}

EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_output(void) { return crisp_capture; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_output_length(void) {
    return __atomic_load_n(&crisp_capture_length, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_output_overflow(void) {
    return __atomic_load_n(&crisp_capture_overflow, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_finished(void) {
    return __atomic_load_n(&crisp_finished, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE int32_t crisp_sdl_exit_code(void) { return crisp_exit_code; }
EMSCRIPTEN_KEEPALIVE int crisp_sdl_startup_failed(void) { return crisp_startup_failed; }
EMSCRIPTEN_KEEPALIVE int crisp_sdl_write_key(int value) {
    if (!__atomic_load_n(&crisp_ready_for_input, __ATOMIC_ACQUIRE)) return 0;
    return putkey((char)value);
}
int crisp_sdl_stream_enabled(void) {
    const char *stream = getenv("CRISP_BASIC_VDU_STREAM");
    return stream && strcmp(stream, "1") == 0;
}

/* This runs on the interpreter worker after the full SDL host initializes.
 * It shares oswrch and its display event queue with ordinary source execution.
 * It does not interpret producer bytes as BASIC, keys, strings or UTF-8. */
static int crisp_sdl_stream_finish(int code) {
    /* Keep the owning jump frame live through the final queue push. Shutdown
     * may cancel the main loop while that queue is full, just as for a query. */
    if (!crisp_request_cancelled()) crisp_sdl_stream_notify_exit(code);
    __atomic_store_n(&crisp_dispatch_active, 0, __ATOMIC_RELEASE);
    return code;
}

int crisp_sdl_stream_run(void) {
    /* Upstream SOUND and display calls can trap during shutdown. The normal
     * BASIC evaluator owns this jump target in source mode; the compiled
     * bridge establishes its own target without running a BASIC program. */
    const int trapped = setjmp(env);
    if (trapped == 17 && crisp_escape_report && !crisp_request_cancelled()) {
        /* trap() has acknowledged the Escape. Report it to the compiled
         * program and keep dispatching, as a trapped BASIC error would. */
        if (crisp_request_running) {
            crisp_request_running = 0;
            crisp_request_buffer[16] = crisp_request_buffer[17] = crisp_request_buffer[18] = 0;
            crisp_request_buffer[19] = 0;
            crisp_request_buffer[20] = 17;
            crisp_request_complete();
        } else crisp_escape_pending = 1;
    } else if (trapped) {
        return crisp_sdl_stream_finish(crisp_request_cancelled() ? 130 :
            trapped > 0 && trapped < 256 ? trapped : 1);
    }
    crisp_dispatch_thread = SDL_ThreadID();
    __atomic_store_n(&crisp_dispatch_active, 1, __ATOMIC_RELEASE);
    __atomic_store_n(&crisp_stream_ready, 1, __ATOMIC_RELEASE);
    crisp_publish_stream_lifecycle();
    for (;;) {
        // Snapshot before checking for work. A submission racing the wait
        // changes the signal, even if it wakes before we go to sleep.
        const uint32_t signal = __atomic_load_n(&crisp_stream_signal, __ATOMIC_ACQUIRE);
        if (crisp_request_cancelled()) {
            return crisp_sdl_stream_finish(130);
        }
        trap();
        if (__atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE) == 1 &&
            __atomic_load_n(&crisp_stream_tail, __ATOMIC_RELAXED) == crisp_request_boundary)
            crisp_request_run();
        uint32_t consumed;
        const int byte = crisp_stream_read(&consumed);
        if (byte >= 0) {
            // Give the producer room for a block, avoiding wakes for single bytes.
            if (consumed % CRISP_STREAM_SPACE_WAKE_STRIDE == 0) crisp_wake_stream_writer();
            oswrch((unsigned char)byte);
        }
        else if (byte == -1) {
            // SDL also signals this word after publishing Escape or shutdown.
            emscripten_futex_wait(&crisp_stream_signal, signal, INFINITY);
        }
        else {
            if (byte == -2 && __atomic_load_n(&crisp_chain_pending, __ATOMIC_ACQUIRE)) {
                jmp_buf saved;
                memcpy(&saved, &env, sizeof env);
                crisp_child_running = 1;
                const int code = crisp_web_chain_run();
                crisp_child_running = 0;
                memcpy(&env, &saved, sizeof env);
                return crisp_sdl_stream_finish(crisp_request_cancelled() ? 130 : code);
            }
            return crisp_sdl_stream_finish(byte == -2 ? 0 : 130);
        }
    }
}

EMSCRIPTEN_KEEPALIVE int32_t *crisp_sdl_request_buffer(void) { return crisp_request_buffer; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_revision(void) { return 27; }
EMSCRIPTEN_KEEPALIVE uint32_t *crisp_sdl_request_state_address(void) { return &crisp_request_state; }
/* Test hook: post an SDL event that the browser cannot produce itself into
 * the upstream event loop. The reference interpreter and compiled programs
 * then see it through the same unchanged bbcsdl.c code. 1: SDL_QUIT (window
 * close; Emscripten turns a page close into SDL_APP_TERMINATING instead).
 * 2: SDL_WINDOWEVENT a with data1 b, data2 c. 3: SDL_MULTIGESTURE with
 * dDist a/65536 at normalized (b, c)/65536. 4/5: enter background/foreground. */
EMSCRIPTEN_KEEPALIVE int crisp_sdl_test_push_event(int kind, int a, int b, int c) {
    SDL_Event event;
    memset(&event, 0, sizeof event);
    if (kind == 1) event.type = SDL_QUIT;
    else if (kind == 2) {
        event.type = SDL_WINDOWEVENT;
        event.window.event = (Uint8)a;
        event.window.data1 = b;
        event.window.data2 = c;
        SDL_Window *window = *(SDL_Window **)((char *)sysvar + 60);
        event.window.windowID = window ? SDL_GetWindowID(window) : 0;
    } else if (kind == 3) {
        event.type = SDL_MULTIGESTURE;
        event.mgesture.dDist = (float)a / 65536.0f;
        event.mgesture.x = (float)b / 65536.0f;
        event.mgesture.y = (float)c / 65536.0f;
        event.mgesture.numFingers = 2;
    } else if (kind == 4) event.type = SDL_APP_WILLENTERBACKGROUND;
    else if (kind == 5) event.type = SDL_APP_DIDENTERFOREGROUND;
    else return -1;
    event.common.timestamp = SDL_GetTicks();
    return SDL_PushEvent(&event);
}
EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_request_bytes_buffer(void) { return crisp_request_bytes; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_bytes_capacity(void) { return CRISP_SDL_REQUEST_TEXT_CAPACITY; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_request_state(void) {
    return __atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE int crisp_sdl_request_submit(int operation, int arguments, int results) {
    if (operation == 66 || operation == 67 || operation == 69) {
        if (arguments < 0 || (uint32_t)arguments > CRISP_SDL_REQUEST_TEXT_CAPACITY || results != 1) return -1;
    } else if (operation == 68) {
        if (arguments != 0 || results != 2) return -1;
    } else if (operation == 70 || operation == 71) {
        const int writing = operation == 71;
        const int offset = crisp_request_buffer[0];
        if (arguments != 1 + writing || results != 1 - writing ||
            offset < 0 || offset > 1020 || offset % 4) return -1;
    } else if (operation == 72) {
        const int offset = crisp_request_buffer[0];
        if (arguments != 1 || results != 1 ||
            (offset != 65 && offset != 70 && offset != 71 && offset != 207)) return -1;
    } else if (operation == 73 || operation == 74) {
        if (arguments != 1 || results != 1) return -1;
    } else if (operation == 78 || operation == 79) {
        const int arg = crisp_request_buffer[0];
        if (arguments != 1 || results != (operation == 78) ||
            arg < 0 || arg > (operation == 78 ? 1 : 255)) return -1;
    } else if (operation == 81) {
        const int offset = crisp_request_buffer[0];
        if (arguments != 2 || results != 1 || (offset != 216 && offset != 220) ||
            crisp_request_buffer[1] == INT32_MIN) return -1;
    } else if (operation == 82) {
        const int action = crisp_request_buffer[0], ticket = crisp_request_buffer[1];
        if (arguments != 2 || results != 1 || action < 0 || action > 2 ||
            (action == 0 ? ticket != 0 : ticket <= 0)) return -1;
    } else if (operation == 83) {
        const int region = crisp_request_buffer[0], block = crisp_request_buffer[1];
        if (arguments != 2 || results != 4 || region < 0 || region > 1 ||
            block < 0 || block > (region == 0 ? 3 : 0)) return -1;
    } else if (operation == 84) {
        if (results != 1 || !((arguments == 65 && crisp_request_bytes[0] == 0) ||
            (arguments == 17 && crisp_request_bytes[0] == 1))) return -1;
    } else if (operation == 85) {
        if (arguments != 2 || results != 1 || crisp_request_buffer[0] < 0 || crisp_request_buffer[0] > 1 ||
            crisp_request_buffer[1] < 0 || crisp_request_buffer[1] > 1) return -1;
    } else if (operation == 86) {
        if (arguments != 6 || results != 1) return -1;
    } else if (operation == 87) {
        if (arguments < 0 || arguments > 65534 || results != 3 ||
            memchr(crisp_request_bytes, 0, (size_t)arguments)) return -1;
    } else if (operation == 88) {
        if (arguments < 10 || arguments > 65534 || results != 1 || crisp_request_bytes[0] > 1 ||
            memchr(crisp_request_bytes + 9, 0, (size_t)arguments - 9)) return -1;
    } else if (operation == 89) {
        if (arguments != 10 || results != 3 || crisp_request_buffer[0] < CRISP_TEXT_CREATE ||
            crisp_request_buffer[0] > CRISP_TEXT_DESTROY || crisp_request_buffer[1] < 0) return -1;
    } else if (operation == 90) {
        if (arguments != 0 || results != 1) return -1;
    } else if (operation == 92) {
        if (arguments != 6 || results != 1 || crisp_request_buffer[0] < 0 || crisp_request_buffer[0] > 1)
            return -1;
    } else if (operation == 91) {
        if (arguments < 3 || (uint32_t)arguments > CRISP_SDL_REQUEST_TEXT_CAPACITY || results != 4) return -1;
        int separators = 0;
        for (int i = 0; i < arguments; i++) {
            if (crisp_request_bytes[i] == 0) separators++;
            else if (crisp_request_bytes[i] < ' ') return -1;
        }
        if (separators != 3) return -1;
    } else if (operation == 62 || operation == 63) {
        if (arguments != (operation == 63) || results != 1) return -1;
    } else if (operation == 64 || operation == 65 || operation == 77) {
        const int setting = operation == 65;
        const int writing = operation != 64;
        if (arguments != 1 + setting || results != 1 - setting ||
            !crisp_vdu_field_width(crisp_request_buffer[0], writing)) return -1;
    } else if (operation >= 57 && operation <= 59) {
        if (arguments != 0 || results != (operation == 57)) return -1;
    } else if (operation == 55 || operation == 56 || operation == 60 || operation == 61) {
        const int writing = operation == 56 || operation == 61;
        const int fields = operation >= 60 ? 3 : 2;
        if (arguments != 1 + writing || results != 1 - writing) return -1;
        if (crisp_request_buffer[0] < 0 || crisp_request_buffer[0] >= fields) return -1;
    } else if (operation >= 40 && operation <= 42) {
        /* Revision 5: 40 and 42 carry bytes, 41 two integers. */
        if (operation == 41 ? arguments != 2 || results != 3
            : arguments < 0 || (uint32_t)arguments > (operation == 42 ? 4096u : CRISP_SDL_REQUEST_TEXT_CAPACITY) || results != 1)
            return -1;
    } else if (operation < 1 || operation > 24 || operation == 22 || (operation == 16 || operation == 20
        ? arguments < (operation == 20) || (uint32_t)arguments > (operation == 20 ? 1024u : CRISP_SDL_REQUEST_TEXT_CAPACITY)
        : arguments != crisp_request_counts[operation - 1][0]) ||
        results != crisp_request_counts[operation - 1][1]) return -1;
    if (!__atomic_load_n(&crisp_stream_ready, __ATOMIC_ACQUIRE) ||
        __atomic_load_n(&crisp_request_state, __ATOMIC_ACQUIRE) == 1 ||
        __atomic_load_n(&crisp_stream_closed, __ATOMIC_ACQUIRE) ||
        __atomic_load_n(&crisp_chain_pending, __ATOMIC_ACQUIRE) || crisp_request_cancelled()) return 0;
    crisp_request_operation = (uint32_t)operation;
    if (operation == 16 || operation == 20 || operation == 40 || operation == 42 ||
            operation == 66 || operation == 67 || operation == 69 || operation == 84 || operation == 87 ||
            operation == 88 || operation == 91) {
        crisp_request_length = (uint32_t)arguments;
        memset(crisp_request_bytes + crisp_request_length, 0, 4);
    }
    crisp_request_boundary = __atomic_load_n(&crisp_stream_head, __ATOMIC_ACQUIRE);
    __atomic_store_n(&crisp_request_state, 1, __ATOMIC_RELEASE);
    crisp_sdl_wake_stream();
    return 1;
}

EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_stream_buffer(void) { return crisp_stream_staging; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_capacity(void) { return CRISP_SDL_STREAM_CAPACITY; }
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_is_ready(void) {
    return __atomic_load_n(&crisp_stream_ready, __ATOMIC_ACQUIRE);
}
EMSCRIPTEN_KEEPALIVE uint32_t *crisp_sdl_stream_lifecycle_address(void) {
    return &crisp_stream_lifecycle;
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_write_slice(uint32_t start, uint32_t length) {
    if (__atomic_load_n(&crisp_chain_pending, __ATOMIC_ACQUIRE)) return 0;
    const uint32_t written = crisp_stream_write(start, length);
    if (written) crisp_sdl_wake_stream();
    return written;
}
EMSCRIPTEN_KEEPALIVE uint32_t crisp_sdl_stream_write(uint32_t length) {
    return crisp_sdl_stream_write_slice(0, length);
}
EMSCRIPTEN_KEEPALIVE uint32_t *crisp_sdl_stream_wait_space(void) {
    __atomic_store_n(&crisp_stream_space_waiter, 1, __ATOMIC_SEQ_CST);
    const uint32_t head = __atomic_load_n(&crisp_stream_head, __ATOMIC_RELAXED);
    const uint32_t tail = __atomic_load_n(&crisp_stream_tail, __ATOMIC_SEQ_CST);
    if ((uint32_t)(head - tail) < CRISP_SDL_STREAM_CAPACITY || crisp_request_cancelled()) {
        __atomic_store_n(&crisp_stream_space_waiter, 0, __ATOMIC_SEQ_CST);
        return NULL;
    }
    return &crisp_stream_space_waiter;
}
EMSCRIPTEN_KEEPALIVE void crisp_sdl_stream_close(void) {
    __atomic_store_n(&crisp_stream_closed, 1, __ATOMIC_RELEASE);
    crisp_sdl_wake_stream();
}
EMSCRIPTEN_KEEPALIVE void crisp_sdl_stop(void) {
    crisp_web_debug_shutdown();
    __atomic_store_n(&crisp_stream_cancelled, 1, __ATOMIC_RELEASE);
    crisp_sdl_wake_stream();
    crisp_wake_stream_writer();
    crisp_web_notify_refresh();
    crisp_web_notify_event_room();
    crisp_web_wake_event_ack();
    crisp_web_wake_foreground();
    emscripten_cancel_main_loop();
    SDL_PauseAudio(1);
}

/* Run before PThread.terminateAllThreads: SDL owns joinable interpreter and
 * timer threads. The upstream shutdown releases its queue/semaphore waits,
 * joins those threads, and destroys its renderer, timers and audio devices.
 * Joining them after forcibly destroying the JS workers is invalid. */
EMSCRIPTEN_KEEPALIVE void crisp_sdl_dispose(void) {
    if (crisp_disposed) return;
    crisp_disposed = 1;
    crisp_sdl_stop();
    crisp_web_release_fullscreen();
    crisp_sdl_remove_audio_unlock_listeners();
    while (crisp_vdu_snapshots) crisp_vdu_snapshot_release(&crisp_vdu_snapshots);
    crisp_text_dispose();
    crisp_sdl_shutdown();
    while (crisp_metric_scope) {
        struct crisp_metric_save *save = crisp_metric_scope;
        crisp_metric_scope = save->previous;
        free(save);
    }
    /* BBCSDL adds a window fullscreen handler outside SDL's window handler
     * table. Remove every handler belonging to this Emscripten module. */
    emscripten_html5_remove_all_event_listeners();
}

int main(int argc, char **argv) {
    crisp_sdl_bind_canvas();
    /* Successful startup enters emscripten_set_main_loop and unwinds.
     * Early return must publish failure despite noExitRuntime=true. */
    int code = crisp_disposed ? 130 : crisp_sdl_main(argc, argv);
    crisp_startup_failed = 1;
    crisp_sdl_complete(code);
    return code;
}
