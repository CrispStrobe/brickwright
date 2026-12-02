// Original transport instrumentation layered over the pinned full SDL host.
// No language implementation or graphics/audio behavior is replaced.
export function patchSDLWebSource(path, original) {
    let source = original;
    const replace = (before, after) => {
        const count = source.split(before).length - 1;
        if (count !== 1) throw new Error(`${path}: SDL web patch expected one match, found ${count}`);
        source = source.replace(before, after);
    };
    if (path === 'src/bbcmos.c') {
        replace('void pushev (int code, void *data1, void *data2)\n{',
`extern void crisp_sdl_stream_check_cancelled(void);
void pushev (int code, void *data1, void *data2)
{
    crisp_sdl_stream_check_cancelled();`);
        replace('while (BBC_PushEvent (&event) <= 0)\n\t\tSDL_Delay (1) ;',
`while (BBC_PushEvent (&event) <= 0) {
        crisp_sdl_stream_check_cancelled();
        SDL_Delay(1);
    }`);
        replace('while (nUserEv >= MAX_EVENTS)\n\t\tSDL_Delay (1) ;',
`while (nUserEv >= MAX_EVENTS) {
        crisp_sdl_stream_check_cancelled();
        SDL_Delay(1);
    }`);
        replace('size_t waitev (void)\n{\n\tSDL_SemWait (Sema4) ;',
`size_t waitev (void)
{
    /* A preceding pushev can consume shutdown's final wake. A bounded wait
     * checks the compiled stream's cancellation even in that interleaving. */
    crisp_sdl_stream_check_cancelled();
    while (SDL_SemWaitTimeout(Sema4, 5) == SDL_MUTEX_TIMEDOUT)
        crisp_sdl_stream_check_cancelled();
    crisp_sdl_stream_check_cancelled();`);
        replace('while (bBackground)\n\t\t\tSDL_Delay (5) ;',
`while (bBackground) {
            crisp_sdl_stream_check_cancelled();
            SDL_Delay(5);
        }`);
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
    } else if (path === 'src/bbcsdl.c') {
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
        replace('static int exitcode = 0, running = 1 ;',
            'extern void crisp_sdl_complete(int);\nstatic int exitcode = 0, running = 1 ;');
        replace('exitcode = (size_t) ev.user.data2 ;',
            'exitcode = (size_t) ev.user.data2 ;\n                if (reflag != 2) bChanged = 1; /* Include final caret-only movement. */');
        replace('void mainloop (void)\n{\n\twhile (maintick()) ;\n}',
`void mainloop (void)
{
    while (maintick()) ;
    /* EVT_QUIT follows the final VDU event, but its changed bitmap may not
     * have been presented yet. Completion must not stop that final frame.
     * Explicitly disabled automatic refresh keeps upstream behavior. */
    if (!running && (reflag == 2 || (!bChanged && bBackground == 0)))
        crisp_sdl_complete(exitcode);
}`);
    } else if (path === 'src/bbasmb_wasm32.c') {
        // The pinned source tree does not contain the optional Box2D object.
        // Remove its name/address pair so SYS reports an unknown call, rather
        // than installing a stub which could silently pretend to work.
        replace('#define NSYS 144', '#define NSYS 143');
        replace('\t"B2D_GetProcAddress",\n', '');
        replace('\tB2D_GetProcAddress,\n', '');
    }
    return source === original ? original :
        '/* Modified by CrispBASIC: sdl/patch-web.mjs; original notice follows. */\n' + source;
}
