// Original transport instrumentation layered over the pinned full SDL host.
// No language implementation or graphics/audio behavior is replaced.
function sourceEdits(path, original) {
    let source = original;
    const replace = (before, after, expected = 1) => {
        const count = source.split(before).length - 1;
        if (count !== expected) throw new Error(`${path}: SDL web patch expected ${expected} match(es), found ${count}`);
        source = source.replaceAll(before, after);
    };
    return {replace, result: () => source};
}

export function patchSDLWebEventQueue(original) {
    const {replace, result} = sourceEdits('src/bbcmos.c', original);
    replace('void pushev (int code, void *data1, void *data2)\n{',
`extern void crisp_sdl_stream_check_cancelled(void);
extern void crisp_web_wait_event_room(int);
extern void crisp_web_wait_event_ack(void);
extern void crisp_web_wait_foreground(void);
void pushev (int code, void *data1, void *data2)
{
    crisp_sdl_stream_check_cancelled();`);
    replace('while (BBC_PushEvent (&event) <= 0)\n\t\tSDL_Delay (1) ;',
`while (BBC_PushEvent (&event) <= 0) {
        crisp_sdl_stream_check_cancelled();
        SDL_Delay(1);
    }`);
    replace('while (nUserEv >= MAX_EVENTS)\n\t\tSDL_Delay (1) ;',
        'if (SDL_AtomicGet((SDL_atomic_t *)&nUserEv) >= MAX_EVENTS) crisp_web_wait_event_room(MAX_EVENTS);');
    replace('size_t waitev (void)\n{\n\tSDL_SemWait (Sema4) ;',
        'size_t waitev (void)\n{\n    crisp_web_wait_event_ack();');
    replace('while (bBackground)\n\t\t\tSDL_Delay (5) ;',
        'if (__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE)) crisp_web_wait_foreground();');
    replace('void oswrch (unsigned char vdu)\n{',
`extern void crisp_sdl_capture(unsigned char);
extern void crisp_sdl_input_ready(void);
extern int crisp_sdl_stream_enabled(void);
extern int crisp_sdl_stream_run(void);
/* Compiled completion still enters the original event queue, but while its
 * worker's cancellation jump frame is alive. Source completion is unchanged. */
void crisp_sdl_stream_notify_exit(int code)
{
    pushev(EVT_QUIT, NULL, (void *)(intptr_t)(code == 256 ? 0 : code));
}
void oswrch (unsigned char vdu)
{
    crisp_sdl_capture(vdu);`);
    replace('int crisp_result = basic(progRAM, userTOP,',
        'crisp_sdl_input_ready();\n    const int crisp_stream_mode = crisp_sdl_stream_enabled();\n    int crisp_result = crisp_stream_mode ? crisp_sdl_stream_run() : basic(progRAM, userTOP,');
    replace('pushev(EVT_QUIT, NULL, (void *)(intptr_t)(crisp_result == 256 ? 0 : crisp_result));',
        'if (!crisp_stream_mode) pushev(EVT_QUIT, NULL, (void *)(intptr_t)(crisp_result == 256 ? 0 : crisp_result));');
    return result();
}

export function patchSDLWebSource(path, original) {
    const {replace, result} = sourceEdits(path,
        path === 'src/bbcmos.c' ? patchSDLWebEventQueue(original) : original);
    if (path === 'src/bbcmos.c') {
        replace('reflag = 0 ;\t// *REFRESH ON', '__atomic_store_n(&reflag, 0, __ATOMIC_RELEASE); // *REFRESH ON');
        replace('#include "bbcsdl.h"',
            '#include <emscripten/emscripten.h>\n#include <emscripten/threading.h>\n#include "bbcsdl.h"\n' +
            'extern void crisp_sdl_wake_stream(void);');
        replace('kbdqw = al ;\n\t\treturn 1 ;',
            'kbdqw = al ;\n\t\tcrisp_sdl_wake_stream();\n\t\treturn 1 ;');
        replace(`int oskey (int wait)
{
\tif (wait >= 0)
\t    {
\t\tunsigned int start = SDL_GetTicks () ;
\t\twhile (1)
\t\t    {
\t\t\tunsigned char key ;
\t\t\tif (rdkey (&key))
\t\t\t\treturn (int) key ;
\t\t\tif ((unsigned int)(SDL_GetTicks () - start) >= wait * 10)
\t\t\t\treturn -1 ;
\t\t\tSDL_Delay (5) ;
\t\t\ttrap () ;
\t\t    }
\t    }`, `extern int crisp_web_read_key(int32_t, int);
int oskey (int wait)
{
    if (wait > 0) return crisp_web_read_key(wait, 0);
    if (wait == 0) {
        unsigned char key;
        return rdkey(&key) ? (int)key : -1;
    }`);
        replace(`\toskon () ;
\twhile (!rdkey (&key))
\t{
\t\tSDL_Delay (5) ;
\t\tif (SDL_GetMouseState (NULL, NULL) & 1) oskon () ;
\t\ttrap () ;
\t}
\treturn key ;`, `    oskon();
    return (unsigned char)crisp_web_read_key(0, 1);`);
        replace(`void oswait (int cs)
{
\tunsigned int start = SDL_GetTicks () ;
\tif (cs < 0)
\t    {
\t\tSDL_Delay (0) ;
\t\treturn ;
\t    }
\tcs *= 10 ;
\tdo
\t    {
\t\ttrap () ;
\t\tSDL_Delay (1) ;
\t    }
\twhile ((unsigned int)(SDL_GetTicks () - start) < cs) ;
}`, `extern void crisp_web_wait_centiseconds(int32_t);
void oswait (int cs)
{
    crisp_web_wait_centiseconds(cs);
}`);
        replace('// Check for Escape (if enabled) and kill:\nvoid trap (void)\n{',
`extern void trap(void);
#include "web-debug.h"

// Check for Escape (if enabled) and kill:
void trap (void)
{
    if (crisp_web_debug_active) crisp_web_debug_check_stop();`);
        replace('if ((flags & PAUSE) && (curlin < breakhi) && (curlin >= breakpt))',
            'if (!crisp_web_debug_active && (flags & PAUSE) && (curlin < breakhi) && (curlin >= breakpt))');
        replace('n = sndqr[n] - sndqw[n] ;',
            'n = __atomic_load_n(sndqr + n, __ATOMIC_ACQUIRE) - __atomic_load_n(sndqw + n, __ATOMIC_ACQUIRE);');
        replace('sndqw[ch] = sndqr[ch] ; // might be interrupted\n\t\twhile (sndqw[ch] != sndqr[ch]) ;',
            '__atomic_store_n(sndqw + ch, __atomic_load_n(sndqr + ch, __ATOMIC_ACQUIRE), __ATOMIC_RELEASE);\n' +
            '        while (__atomic_load_n(sndqw + ch, __ATOMIC_RELAXED) != __atomic_load_n(sndqr + ch, __ATOMIC_ACQUIRE));');
        replace('al = sndqw[ch] ;', 'al = __atomic_load_n(sndqw + ch, __ATOMIC_RELAXED);');
        replace(`\twhile (al == sndqr[ch])
\t    {
\t\tSDL_Delay (1) ;
\t\ttrap () ;
\t    }
\tsndqw[ch] = al ;`, `    if (al == __atomic_load_n(sndqr + ch, __ATOMIC_ACQUIRE)) {
        uint32_t *const signal = crisp_sdl_stream_signal_address();
        for (;;) {
            const uint32_t generation = __atomic_load_n(signal, __ATOMIC_ACQUIRE);
            crisp_sdl_stream_check_cancelled();
            trap();
            emscripten_current_thread_process_queued_calls();
            if (al != __atomic_load_n(sndqr + ch, __ATOMIC_ACQUIRE)) break;
            emscripten_futex_wait(signal, generation, INFINITY);
        }
    }
    __atomic_store_n(sndqw + ch, al, __ATOMIC_RELEASE);`);
        replace('sndqw[i] = 0 ;\n\t\tsndqr[i] = 0 ;',
            '__atomic_store_n(sndqw + i, 0, __ATOMIC_RELEASE);\n\t\t__atomic_store_n(sndqr + i, 0, __ATOMIC_RELEASE);');
        replace('((al = sndqr[ch]) != sndqw[ch])',
            '((al = __atomic_load_n(sndqr + ch, __ATOMIC_RELAXED)) != __atomic_load_n(sndqw + ch, __ATOMIC_ACQUIRE))');
        replace('sndqr[ch] = al ;',
            '__atomic_store_n(sndqr + ch, al, __ATOMIC_RELEASE);\n\t\t\t\t\tcrisp_sdl_wake_stream();');
        replace('int widths (unsigned char *s, int l)',
`void crisp_sdl_queue_width_batch(void)
{
    pushev(EVT_WIDTH, NULL, NULL);
    waitev();
}

int widths (unsigned char *s, int l)`);
        replace('int vtint (int x, int y)\n{\n\tpushev (EVT_TINT, (void *)(intptr_t)x, (void *)(intptr_t)y) ;\n\treturn waitev () ;\n}',
`extern int crisp_web_try_readback(int, int, int, int *);

int vtint (int x, int y)
{
    int rgb;
    if (crisp_web_try_readback(x, y, 0, &rgb)) return rgb;
    pushev(EVT_TINT, (void *)(intptr_t)x, (void *)(intptr_t)y);
    return waitev();
}`);
        replace('pushev (EVT_TINT, (void *)(intptr_t)x, (void *)(intptr_t)y) ;\n\ti = waitev () ;', 'i = vtint(x, y);');
        replace('pushev (EVT_CHAR, (void *)(intptr_t)x, (void *)(intptr_t)y) ;\n\teax = waitev () ;',
            'if (!crisp_web_try_readback(x, y, 1, &eax)) {\n' +
            '        pushev(EVT_CHAR, (void *)(intptr_t)x, (void *)(intptr_t)y);\n        eax = waitev();\n    }');
        replace('const int crisp_stream_mode = crisp_sdl_stream_enabled();',
            'const int crisp_stream_mode = crisp_sdl_stream_enabled();\n    if (!crisp_stream_mode) crisp_web_debug_begin();');
        replace('if (!crisp_stream_mode) pushev(EVT_QUIT, NULL, (void *)(intptr_t)(crisp_result == 256 ? 0 : crisp_result));',
            'if (!crisp_stream_mode) {\n        crisp_web_debug_finish();\n        pushev(EVT_QUIT, NULL, (void *)(intptr_t)(crisp_result == 256 ? 0 : crisp_result));\n    }');
    } else if (path === 'src/bbccli.c') {
        replace('void oscli (char *cmd)\n{', `extern void crisp_sdl_os_command_fence(void);
extern int crisp_web_try_font(char *, int);
extern int crisp_web_try_refresh(int);
extern void crisp_web_wait_refresh(void);
void crisp_web_oscli(char *, int);

static void crisp_web_refresh(int mode)
{
    if (!crisp_web_try_refresh(mode)) {
        pushev(EVT_REFLAG, (void *)(intptr_t)mode, NULL);
        waitev();
    }
    if (mode == 0x201) crisp_web_wait_refresh();
}

void oscli(char *cmd)
{
    crisp_web_oscli(cmd, 0);
}

void crisp_web_oscli(char *cmd, int ordered)
{`);
        replace('\twhile (*p == \' \') p++ ;\t\t// Skip leading spaces\n\n\tswitch (b)',
            '\twhile (*p == \' \') p++ ;\t\t// Skip leading spaces\n' +
            '    if (ordered && b != FONT && b != REFRESH) crisp_sdl_os_command_fence();\n\n\tswitch (b)');
        replace('if ((size == 0) && flag) size = abs (chary) ;',
            `if ((size == 0) && flag) {
                    if (ordered) crisp_sdl_os_command_fence();
                    size = abs(chary);
                }`);
        replace(`pushev (EVT_FONT, path1, (void *)(intptr_t)((style << 16) | size)) ;
\t\t\t\tif ((waitev() == 0) && (size != 0))`, `int settings = (style << 16) | size;
                int opened = crisp_web_try_font(path1, settings);
                if (opened < 0) {
                    pushev(EVT_FONT, path1, (void *)(intptr_t)settings);
                    opened = waitev() != 0;
                }
                if (!opened && size != 0)`);
        replace(`if (onoff (p))
\t\t\t\t\tpushev (EVT_REFLAG, NULL, NULL) ;
\t\t\t\telse
\t\t\t\t\tpushev (EVT_REFLAG, (void *)2, NULL) ;
\t\t\t\twaitev () ;`, 'crisp_web_refresh(onoff(p) ? 0 : 2);');
        replace(`pushev (EVT_REFLAG, (void *)0x201, NULL) ;
\t\t\twaitev () ;
\t\t\twhile (reflag & 1)
\t\t\t\tSDL_Delay (1) ;`, 'crisp_web_refresh(0x201);');
        replace(`pushev (EVT_REFLAG, (void *) 0x201, 0) ;
\t\t\t\twaitev () ;
\t\t\t\twhile (reflag & 1)
\t\t\t\t\tSDL_Delay (1) ;`, 'crisp_web_refresh(0x201);');
    } else if (path === 'src/bbexec.c') {
        replace('VAR xeq (void)\n{',
            'extern int crisp_web_debug_active;\nextern void crisp_web_debug_statement(void);\nextern void crisp_web_debug_profile_chain(void);\nVAR xeq (void)\n{');
        replace('\t\tal = nxt () ;\n\t\ttmpesi = esi ;\n\t\tcurlin = esi - (signed char *) zero ;',
            '\t\tal = nxt () ;\n\t\ttmpesi = esi ;\n\t\tcurlin = esi - (signed char *) zero ;\n' +
            "        if (crisp_web_debug_active && al != ':' && al != '\\r' && al != 0) crisp_web_debug_statement();");
        replace('osload (accs, vpage + zero, \n\t\t\t\t\t\t(signed char *)esp - (signed char *)zero - vpage - STACK_NEEDED) ;',
            'osload (accs, vpage + zero, \n\t\t\t\t\t\t(signed char *)esp - (signed char *)zero - vpage - STACK_NEEDED) ;\n' +
            '                    if (crisp_web_debug_active) crisp_web_debug_profile_chain();');
    } else if (path === 'src/bbmain.c') {
        replace('#include "BBC.h"', '#include <emscripten/emscripten.h>\n#include "BBC.h"');
        replace('// Try to locate variable (etc.) in static or dynamic variables.',
            '#include "web-debug-variables.h"\n\n// Try to locate variable (etc.) in static or dynamic variables.');
        replace('int basic (void *ecx, void *edx, void *prompt)',
            'extern void crisp_web_chain_restore(void);\nextern void crisp_web_debug_recover(void);\nint basic (void *ecx, void *edx, void *prompt)');
        replace('if (errcode == 0) errcode = setjmp (env) ; // >0 = error, <0 = QUIT, 256 = END/STOP',
            'if (errcode == 0) errcode = setjmp (env) ; // >0 = error, <0 = QUIT, 256 = END/STOP\n\tif (errcode == 0) crisp_web_chain_restore();\n\telse crisp_web_debug_recover();');
    } else if (path === 'src/bbcsdl.c') {
        replace('#include <emscripten/emscripten.h>', '#include <emscripten/emscripten.h>\n#include <emscripten/threading.h>\n' +
            'extern void crisp_sdl_wake_stream(void);\nextern void crisp_web_notify_event_room(void);\n' +
            'extern void crisp_web_post_event_ack(void);\nextern void crisp_web_set_background(int);');
        replace('SDL_SemPost (Sema4) ;', 'crisp_web_post_event_ack();', 18);
        replace('int main(int argc, char* argv[])', 'int crisp_sdl_main(int argc, char* argv[])');
        replace('static int BBC_PeepEvents(',
`/* Explicit web disposal must join SDL-owned threads before the JS pool is
 * terminated. Early startup failures may never have created the worker. */
void crisp_sdl_shutdown(void)
{
    if (Thread) {
        ShutDown();
        Thread = NULL;
    } else {
        SDLNet_Quit();
        TTF_Quit();
        SDL_Quit();
    }
}

static int BBC_PeepEvents(`);
        replace('static int maintick (void)\n{', `void crisp_web_apply_refresh(unsigned mode)
{
    const unsigned char previous = __atomic_load_n(&reflag, __ATOMIC_RELAXED);
    const unsigned char next = (previous & ((mode >> 8) & 255)) ^ (mode & 255);
    __atomic_store_n(&reflag, next, __ATOMIC_RELEASE);
    if ((previous & 1) && !(next & 1)) crisp_web_notify_refresh();
}

static void crisp_web_display_destination(SDL_Rect *rect, float scale)
{
    *rect = (SDL_Rect){-panx * scale, -pany * scale, sizex * scale, sizey * scale};
}

static int crisp_web_mouse_state(const SDL_Rect *dest, int ptsx, int ptsy, int winx, int winy,
        int *px, int *py)
{
    if (ptsx <= 0 || ptsy <= 0 || dest->w <= 0 || dest->h <= 0) {
        *px = *py = 0;
        return 0;
    }
    int x, y;
    const int buttons = SDL_GetMouseState(&x, &y);
    const int64_t mapped_x = (int64_t)x * winx / ptsx - dest->x;
    const int64_t mapped_y = (int64_t)y * winy / ptsy - dest->y;
    *px = (int)((mapped_x * sizex / dest->w + offsetx) * 2 - origx);
    *py = (int)((sizey - 1 - (mapped_y * sizey / dest->h + offsety)) * 2 - origy);
    return (buttons & 0x1A) | (((buttons & BIT0) != 0) << 2) | ((buttons & BIT2) != 0);
}

/* The GUI only takes this route if there is no event that must run first. */
int crisp_web_mouse_if_idle(int *px, int *py, int *pb)
{
    SDL_PumpEvents();
    if (SDL_HasEvents(SDL_FIRSTEVENT, SDL_LASTEVENT)) return 0;
    int ptsx, ptsy, winx, winy;
    SDL_Rect destination;
    SDL_GetWindowSize(window, &ptsx, &ptsy);
    SDL_GL_GetDrawableSize(window, &winx, &winy);
    crisp_web_display_destination(&destination, (float)zoom / 32768.0f);
    *pb = crisp_web_mouse_state(&destination, ptsx, ptsy, winx, winy, px, py);
    return 1;
}

static int maintick (void)
{`);
        replace(`\tDestRect.x = -panx * scale ;
\tDestRect.w = sizex * scale ;
#if defined __ANDROID__ || defined __IPHONEOS__
\tDestRect.x += (winx - DestRect.w) >> 1 ;
#endif
#ifdef __IPHONEOS__
\tif (SDL_GetWindowFlags(window) & SDL_WINDOW_FULLSCREEN)
\t\tbackbutton.y = 0 ;
\telse
\t\tbackbutton.y = 50 ; // Move down to avoid status bar
\tDestRect.y = -pany * scale + backbutton.y ;
\tDestRect.h = sizey * scale - backbutton.y ;
\tyscale = (float)DestRect.h / (float)sizey ;
#else
\tDestRect.y = -pany * scale ;
\tDestRect.h = sizey * scale ;
#endif`, '\tcrisp_web_display_destination(&DestRect, scale);');
        replace(`\t\t\t\tcase EVT_MOUSE :
\t\t\t\t{
\t\t\t\tint x, y, b ;
\t\t\t\tb = SDL_GetMouseState (&x, &y) ;
\t\t\t\tx = (x * winx) / ptsx ;
\t\t\t\ty = (y * winy) / ptsy ;
\t\t\t\t*(int *)ev.user.data1 = ((((x - DestRect.x) * sizex / DestRect.w)
\t\t\t\t\t\t\t+ offsetx) << 1) - origx ;
\t\t\t\t*(int *)ev.user.data2 = ((sizey + ~(((y - DestRect.y) * sizey / DestRect.h)
\t\t\t\t\t\t\t+ offsety)) << 1) - origy ;
\t\t\t\tiResult = (b & 0x1A) | (((b & BIT0) != 0) << 2) | ((b & BIT2) != 0) ;
\t\t\t\t}`, `\t\t\t\tcase EVT_MOUSE :
                    iResult = crisp_web_mouse_state(&DestRect, ptsx, ptsy, winx, winy,
                        ev.user.data1, ev.user.data2);`);
        replace('static int exitcode = 0, running = 1 ;',
            'extern void crisp_sdl_complete(int);\nextern void crisp_sdl_width_batch_on_gui(void);\n' +
            'extern void crisp_sdl_gui_event_active(uint32_t);\nextern void crisp_sdl_discard_backdrops(void);\n' +
            'extern void crisp_web_notify_refresh(void);\n' +
            'static int exitcode = 0, running = 1 ;');
        replace('reflag &= 2 ;',
            'if (__atomic_fetch_and(&reflag, 2, __ATOMIC_ACQ_REL) & 1) crisp_web_notify_refresh();');
        replace('nUserEv = 0 ;\n\t\treflag',
            'SDL_AtomicSet((SDL_atomic_t *)&nUserEv, 0);\n\t\tcrisp_web_notify_event_room();\n\t\treflag');
        replace('reflag = 0 ;\n\t\tbBackground = 0 ;',
            '__atomic_store_n(&reflag, 0, __ATOMIC_RELEASE);\n\t\tcrisp_web_notify_refresh();\n\t\tcrisp_web_set_background(0);');
        replace('reflag = 0 ;          // Worker thread may be waiting on reflag',
            '__atomic_store_n(&reflag, 0, __ATOMIC_RELEASE);\n\tcrisp_web_notify_refresh();');
        replace('nUserEv = 0 ;         // Worker thread may be waiting on nUserEv',
            'SDL_AtomicSet((SDL_atomic_t *)&nUserEv, 0);\n\tcrisp_web_notify_event_room();');
        replace('bBackground = 0 ;     // Worker thread may be waiting on bBackground',
            'crisp_web_set_background(0);\n\tcrisp_sdl_wake_stream();');
        replace('bBackground = 1 ;', 'crisp_web_set_background(1);');
        // The native foreground countdown uses PollTimerCallback, absent on the web.
        replace('bBackground = -FGDLY ;\n\t\t\tbChanged = 1 ;', 'bChanged = 1 ;');
        replace('\n\t\t\tbreak ;\n\n\t\tcase SDL_RENDER_DEVICE_RESET:', '\n\t\t\tcrisp_web_set_background(0);\n\t\t\tbreak ;\n\n\t\tcase SDL_RENDER_DEVICE_RESET:');
        replace('if (bBackground)', 'if (__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE))');
        replace('(bBackground == 0)', '(__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE) == 0)', 3);
        replace('if (bBackground ||', 'if (__atomic_load_n(&bBackground, __ATOMIC_ACQUIRE) ||');
        replace('flags |= ESCFLG ;\n\t\t\t\t\tc = 0 ;',
            'flags |= ESCFLG ;\n\t\t\t\t\tcrisp_sdl_wake_stream();\n\t\t\t\t\tc = 0 ;');
        replace('case SDL_RENDER_TARGETS_RESET:\n\t\t\t{',
            'case SDL_RENDER_TARGETS_RESET:\n\t\t\t{\n                crisp_sdl_discard_backdrops();');
        replace('case SDL_USEREVENT:\n\t\t\tSDL_AtomicDecRef ((SDL_atomic_t*) &nUserEv) ;',
            'case SDL_USEREVENT:\n\t\t\tcrisp_sdl_gui_event_active(1);\n' +
            '\t\t\tif (SDL_AtomicAdd((SDL_atomic_t *)&nUserEv, -1) == MAX_EVENTS)\n' +
            '\t\t\t\tcrisp_web_notify_event_room();');
        replace('if ((ev.user.code >> 8) == 25)\n\t\t\t\t\tlastusrev = SDL_GetTicks() ;',
            'crisp_sdl_gui_event_active(0);');
        replace('bYield = 0 ;\n\t\t\t\t\treturn 0 ; // Force yield when SDL_GL_SwapWindow',
            'bYield = 0 ;\n\t\t\t\t\tcrisp_sdl_gui_event_active(0);\n\t\t\t\t\treturn 0 ; // Force yield when SDL_GL_SwapWindow');
        replace('\n\t\t\t}\n\t\t\tbreak ;\n\n\t\tcase SDL_KEYDOWN:',
            '\n\t\t\t}\n\t\t\tcrisp_sdl_gui_event_active(0);\n\t\t\tbreak ;\n\n\t\tcase SDL_KEYDOWN:');
        replace(`reflag = ((reflag & ((size_t)ev.user.data1 & 0xFF00) >> 8)
\t\t\t\t\t^  ((size_t)ev.user.data1 & 0x00FF)) ;`,
            'crisp_web_apply_refresh((unsigned)(uintptr_t)ev.user.data1);');
        replace('iResult = getwid_ (ev.user.data1, ev.user.data2) ;',
            'if (ev.user.data2) iResult = getwid_ (ev.user.data1, ev.user.data2) ;\n\t\t\t\telse crisp_sdl_width_batch_on_gui();');
        replace('exitcode = (size_t) ev.user.data2 ;',
            'exitcode = (size_t) ev.user.data2 ;\n                if (reflag != 2) bChanged = 1; /* Include final caret-only movement. */');
        // The native loop spins for 40 ms after output. In the browser that
        // holds the main thread while it is needed to submit the next request.
        // Keep draining queued SDL events and yield as soon as the queue is empty.
        replace('static unsigned int lastpaint, lastusrev, lastpump ;', 'static unsigned int lastpaint, lastpump ;');
        replace('return ((unsigned int)(now - lastusrev) < BUSYT) ; // Yield if idle', 'return 0 ; // Yield if idle');
        replace('void mainloop (void)\n{\n\twhile (maintick()) ;\n}',
`void mainloop (void)
{
    while (maintick()) ;
    /* EVT_QUIT follows the final VDU event, but its changed bitmap may not
     * have been presented yet. Completion must not stop that final frame.
     * Explicitly disabled automatic refresh keeps upstream behavior. */
    if (!running && (reflag == 2 || (!bChanged && __atomic_load_n(&bBackground, __ATOMIC_ACQUIRE) == 0)))
        crisp_sdl_complete(exitcode);
}`);
    } else if (path === 'src/bbcvdu.c') {
        replace(`TTF_Font *openfont_ (char *filename, int sizestyle)
{
	SDL_Texture **p ;
	if (hfont)
		{
			TTF_CloseFont (hfont) ;
			hfont = NULL ;
		}

	for (p = TTFcache; p < TTFcache + 65536; p++)
		if (*p != NULL)
		{
			SDL_DestroyTexture (*p) ;
			*p = NULL ;
		}
`, `extern void crisp_web_close_vdu_font(TTF_Font *font);
void crisp_web_clear_vdu_font_cache(void)
{
    for (SDL_Texture **p = TTFcache; p < TTFcache + 65536; p++) {
        if (*p) SDL_DestroyTexture(*p);
        *p = NULL;
    }
}
TTF_Font *openfont_ (char *filename, int sizestyle)
{
    if (hfont) {
        crisp_web_close_vdu_font(hfont);
        hfont = NULL;
    }
    crisp_web_clear_vdu_font_cache();
`);
    } else if (path === 'src/bbasmb_wasm32.c') {
        // The pinned source tree does not contain the optional Box2D object.
        // Remove its name/address pair so SYS reports an unknown call, rather
        // than installing a stub which could silently pretend to work.
        replace('#define NSYS 144', '#define NSYS 143');
        replace('\t"B2D_GetProcAddress",\n', '');
        replace('\tB2D_GetProcAddress,\n', '');
    }
    let source = result();
    if (path === 'src/bbcsdl.c') {
        const idleTimestamp = /^\t+lastusrev = SDL_GetTicks\(\) ;\n/gm;
        if ([...source.matchAll(idleTimestamp)].length !== 8)
            throw new Error(`${path}: SDL web idle loop no longer matches`);
        source = source.replaceAll(idleTimestamp, '');
        // Report the reason before shutdown can emit unrelated diagnostics.
        // The browser application owns how the error appears on the page.
        const message = /SDL_ShowSimpleMessageBox\(SDL_MESSAGEBOX_ERROR,\s*szVersion, ([^\n]+), NULL\) ;/g;
        if ([...source.matchAll(message)].length !== 9)
            throw new Error(`${path}: SDL web startup diagnostics no longer match`);
        source = source.replaceAll(message, 'fprintf(stderr, "CrispBASIC SDL startup: %s\\n", $1);');
    }
    return source === original ? original :
        '/* Modified by CrispBASIC: sdl/patch-web.mjs; original notice follows. */\n' + source;
}
