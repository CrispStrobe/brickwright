// Adapt the pinned host's launch transport and platform-specific rendering.
export function patchSDLSource(path, original, {platform} = {}) {
    let source = original;
    const replace = (before, after, expected = 1) => {
        const count = source.split(before).length - 1;
        if (count !== expected) throw new Error(`${path}: SDL patch expected ${expected} matches, found ${count}`);
        source = source.split(before).join(after);
    };
    if (path === 'src/bbcsdl.c') {
        replace('#include "bbcsdl.h"', '#include "bbcsdl.h"\n#include "source-loader.h"\nint crisp_sdl_batch_mode = 0;');
        if (platform === 'win32') replace('#define realpath(N,R) _fullpath((R),(N),_MAX_PATH)',
            '#define realpath(N,R) crisp_sdl_realpath((N),(R))');
        if (platform === 'darwin') {
            replace('int bBackground = 0 ;', `int bBackground = 0 ;
static SDL_atomic_t crisp_mode_resize;

/* A VDU mode change requests its own window size on the display thread.
 * Keep resize notifications, but leave the live-resize delay for window
 * events raised outside this synchronous call. */
void crisp_sdl_set_mode_window_size(SDL_Window *window, int width, int height)
{
    SDL_AtomicSet(&crisp_mode_resize, 1);
    SDL_SetWindowSize(window, width, height);
    SDL_AtomicSet(&crisp_mode_resize, 0);
}`);
            replace('case SDL_WINDOWEVENT_SIZE_CHANGED:\n\t\t\tbBackground = -FGDLY ;',
                'case SDL_WINDOWEVENT_SIZE_CHANGED:\n\t\t\tif (!SDL_AtomicGet(&crisp_mode_resize)) bBackground = -FGDLY ;');
        }
        if (platform === 'darwin') replace('GetTempPath (MAX_PATH, szTempDir) ;',
            `/* The IDE and its debugger share files in @tmp$. Keep child
     * interpreters in the same private directory as their launcher. */
    const char *crisp_tmp = getenv("CRISPBASIC_SDL_TEMP_DIR") ;
    if (crisp_tmp && crisp_tmp[0] == '/' && strlen(crisp_tmp) <= 254)
        snprintf(szTempDir, 256, "%s%s", crisp_tmp, crisp_tmp[strlen(crisp_tmp)-1] == '/' ? "" : "/") ;
    else
        GetTempPath (256, szTempDir) ;`);
        replace('if (*szAutoRun && (NULL != (ProgFile = SDL_RWFromFile (szAutoRun, "rb"))))',
`const char *crisp_source = crisp_sdl_getenv("CRISP_BASIC_SOURCE");
if (crisp_source && *crisp_source)
{
    const char *crisp_program = crisp_sdl_getenv("CRISP_BASIC_PROGRAM_PATH");
    if (!crisp_program || !*crisp_program) crisp_program = crisp_source;
    if (strlen(crisp_program) >= MAX_PATH ||
        !crisp_sdl_load_source(crisp_source, progRAM, (size_t)(userTOP - progRAM)))
        return 65;
    strcpy(szAutoRun, crisp_program);
    immediate = 0;
}
else if (*szAutoRun && (NULL != (ProgFile = SDL_RWFromFile (szAutoRun, "rb"))))`);
        replace('SetDir (szAutoRun) ;',
`SetDir (szAutoRun) ;
/* Keep @dir$ at the program/resources while preserving external file cwd. */
const char *crisp_cwd = crisp_sdl_getenv("CRISP_BASIC_CWD");
if (crisp_cwd && *crisp_cwd && crisp_sdl_chdir(crisp_cwd))
{
    perror("CrispBASIC SDL working directory");
    return 66;
}
/* Snapshot lifetime before clearing launch-only state. SDL_CreateThread below
 * publishes this value to the interpreter; descendant programs use their own
 * arguments and ordinary upstream lifetime unless their launcher opts in. */
const char *crisp_batch = crisp_sdl_getenv("CRISP_BASIC_BATCH");
crisp_sdl_batch_mode = crisp_batch && strcmp(crisp_batch, "1") == 0;
if (crisp_sdl_clear_launch_environment())
{
    perror("CrispBASIC SDL launch environment");
    return 67;
}`);
    } else if (path === 'src/bbcvdu.c') {
        // The IDE uses the caret query as a display barrier. A font or
        // viewport transition can leave either cell dimension at zero.
        replace('int getcsr_ (void) \n{\n\tunsigned short x, y ;',
            'int getcsr_ (void) \n{\n\tunsigned short x, y ;\n\tif (charx <= 0 || chary <= 0) return 0 ;');
        const advance = `	int dx = charx ;    // character width (default if not ufont)

	if (vflags & UFONT)
	{
		int sp ;
		Uint16 tmp[3] = {ch, 0x20, 0} ;
		TTF_SizeUNICODE (hfont, tmp, &dx, NULL) ;
		TTF_SizeUNICODE (hfont, tmp + 1, &sp, NULL) ;
		dx = dx - sp + tweak ;
	}`;
        replace('static void sendg (short ch)\n{\n' + advance,
            `static int graphics_advance (short ch)
{
${advance}
	return dx ;
}

/* Snapshot the active graphics font's printable ASCII advances on the
 * GUI thread. Values are in BASIC graphics units, as used by menu layout. */
long long crisp_sdl_graphics_text_advances (unsigned char *out, SDL_Renderer *renderer)
{
	if (renderer != memhdc || out == NULL) return 0 ;
	for (int ch = 32; ch <= 126; ch++)
	{
		Sint32 width = 2 * graphics_advance (ch) ;
		memcpy (out + 4 * (ch - 32), &width, sizeof width) ;
	}
	return -1 ;
}

static void sendg (short ch)
{
	int dx = graphics_advance (ch) ;`);
        if (platform === 'darwin') {
            replace('SDL_SetWindowSize (hwndProg, wx, wy) ;',
                'extern void crisp_sdl_set_mode_window_size(SDL_Window *, int, int);\n' +
                '        crisp_sdl_set_mode_window_size(hwndProg, wx, wy);');
        }
        if (platform === 'darwin' || platform === 'linux') {
            const softwareOnly = platform === 'linux' ? `
    SDL_RendererInfo renderer;
    if (SDL_GetRendererInfo(memhdc, &renderer) != 0 ||
        !(renderer.flags & SDL_RENDERER_SOFTWARE)) return 0;
` : '';
            replace('static void plotns (', `/* SDL's arithmetic blend modes cannot implement bitwise GCOL. SDL can
 * also render without an active GL context even when glLogicOp resolves.
 * Apply the exact operation to the existing pixels for filled rectangles,
 * used by SDLIDE for menu labels, selected rows and toolbar icons. */
static int crisp_logic_rectangle (int rop, Uint32 colour, int x1, int y1, int x2, int y2)
{
    SDL_Rect rect, viewport;
    SDL_Texture *pixels;
    void *data;
    int right, bottom, pitch, result;
${softwareOnly}
    if (rop == 5) return 1;
    SDL_RenderGetViewport(memhdc, &viewport);
    rect.x = SDL_max(0, SDL_min(x1, x2));
    rect.y = SDL_max(0, SDL_min(y1, y2));
    right = SDL_min(viewport.w - 1, SDL_max(x1, x2));
    bottom = SDL_min(viewport.h - 1, SDL_max(y1, y2));
    if (right < rect.x || bottom < rect.y) return 1;
    rect.w = right - rect.x + 1;
    rect.h = bottom - rect.y + 1;
    if (hrect && !SDL_IntersectRect(&rect, hrect, &rect)) return 1;
    pixels = SDL_CreateTexture(memhdc, SDL_PIXELFORMAT_ABGR8888,
                              SDL_TEXTUREACCESS_STREAMING, rect.w, rect.h);
    if (!pixels) return 0;
    if (SDL_LockTexture(pixels, NULL, &data, &pitch) != 0)
    {
        SDL_DestroyTexture(pixels);
        return 0;
    }
    result = SDL_RenderReadPixels(memhdc, &rect, SDL_PIXELFORMAT_ABGR8888, data, pitch);
    if (result == 0)
    {
        for (int y = 0; y < rect.h; y++)
        {
            Uint32 *row = (Uint32 *)((Uint8 *)data + y * pitch);
            for (int x = 0; x < rect.w; x++)
            {
                Uint32 value = row[x];
                switch (rop)
                {
                    case 1: value |= colour; break;
                    case 2: value &= colour; break;
                    case 3: value ^= colour; break;
                    case 4: value = ~value; break;
                    case 6: value &= ~colour; break;
                    case 7: value |= ~colour; break;
                }
                row[x] = (value & 0xFFFFFF) | (row[x] & 0xFF000000);
            }
        }
    }
    SDL_UnlockTexture(pixels);
    if (result == 0)
    {
        SDL_SetTextureBlendMode(pixels, SDL_BLENDMODE_NONE);
        result = SDL_RenderCopy(memhdc, pixels, NULL, &rect);
    }
    SDL_DestroyTexture(pixels);
    return result == 0;
}

static void plotns (`);
            replace('if ((al & 0xC3) == 0)', `if ((al >> 3) == 12 && rop != 0 &&
        crisp_logic_rectangle(rop, palette[col], lx, ly, cx, cy))
    {
        bChanged = 1;
        return;
    }

    if ((al & 0xC3) == 0)`);
        }
    } else if (path === 'src/bbcmos.c') {
        replace('void oswrch (unsigned char vdu)\n{',
`void oswrch (unsigned char vdu)
{
    /* Optional byte-exact VDU tee for source-versus-bundle evidence. */
    const char *crisp_capture = getenv("CRISP_BASIC_VDU_STDOUT");
    if (crisp_capture && strcmp(crisp_capture, "1") == 0) fputc(vdu, stdout);`);
        replace('pushev (EVT_QUIT, NULL, (void *)(intptr_t) basic (progRAM, userTOP, immediate)) ;',
`/* Batch lifetime is opt-in; ordinary BBCSDL REPL startup remains intact. */
    extern int crisp_sdl_batch_mode;
    int crisp_result = basic(progRAM, userTOP,
        crisp_sdl_batch_mode ? (void *)-1 : immediate);
    fflush(stdout);
    pushev(EVT_QUIT, NULL, (void *)(intptr_t)(crisp_result == 256 ? 0 : crisp_result));`);
    } else if (path === 'src/bbmain.c') {
        replace('int basic (void *ecx, void *edx, void *prompt)\n{',
            'int basic (void *ecx, void *edx, void *prompt)\n{\n    const int crisp_batch = (prompt == (void *)-1);');
        replace('if (prompt == (void *) -1)', 'if (crisp_batch)', 2);
    } else if (path === 'src/bbdata_arm_64.s' && platform !== 'darwin') {
        source = source.replace(/_([a-z]*)/g, '$1');
    }
    return source === original ? original :
        '/* Modified by CrispBASIC: sdl/patch-upstream.mjs; original notice follows. */\n' + source;
}
