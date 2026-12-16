// SPDX-License-Identifier: BSD-3-Clause
// The native SDL SYS provider table (graphics ABI revision 5, operation 22).
// A SYS call executes in the renderer process that owns the SDL window: the
// pinned BBCSDL interpreter there resolves the name with its own sysadr()
// (dlsym) and calls the function with its own SYS statement. The compiled
// program is a separate process, so only values can cross: integers, strings
// copied into the renderer, and handles or pointers that the renderer itself
// produced. The table is closed. It lists the names the two locked IDEs use,
// each with a class that says how far it can be reproduced exactly.
//
// - 'call': the call is executed. `params` are the arguments the function
//   reads: 'int' (an integer value, handle or renderer pointer), 'cstr' (a
//   string read up to its first NUL, or a renderer pointer) and 'bytes' (a
//   string read by length, or a renderer pointer). Further arguments are
//   passed as the reference passes them and are ignored by the function; the
//   IDEs append @memhdc% so that BBCSDL runs the call on its GUI thread.
//   Two parameter kinds are pointers to bytes the function uses:
//   'ptr4' (an int or Uint32 the function writes, such as TTF_SizeUTF8's
//   width) and 'rect' (an SDL_Rect of 16 bytes it reads). A pointer
//   argument may be 0 (NULL) or an address in renderer memory, which the
//   provider admits only inside a region it knows; an address in the
//   compiled program's own memory (^W%, ^rc.w%) is copied into a renderer
//   block for the call and, for 'ptr4', back afterwards.
// - 'absent': a Windows, Emscripten or Android name that the IDEs call only
//   on another platform. The renderer resolves it exactly as the reference
//   does. When it is missing, the program gets the reference's error 51
//   before any argument is evaluated, so the argument text is never compiled.
//   When this host does export the name (macOS has a ShowWindow), calling it
//   would not be the IDE's intent and is refused at run time.
// - 'refused': present on the host, but not reproducible from another
//   process. The compiler refuses it with the reason.
const call = (params, note) => Object.freeze({kind: 'call', params: Object.freeze(params), note});
const absent = platform => Object.freeze({kind: 'absent', platform});
const refused = reason => Object.freeze({kind: 'refused', reason});

export const SYS_PROVIDERS = Object.freeze({
    // SDL 2 functions the IDEs call on SDL platforms.
    SDL_CaptureMouse: call(['int']),
    SDL_CloseAudioDevice: call(['int']),
    SDL_free: call(['int']),
    SDL_GetClipboardText: call([], 'returns a renderer pointer'),
    SDL_GetPerformanceCounter: call([]),
    SDL_GetWindowFlags: call(['int']),
    SDL_HasClipboardText: call([]),
    SDL_IsChromebook: call([], 'exported only on Android'),
    SDL_malloc: call(['int'], 'returns a renderer pointer'),
    SDL_MaximizeWindow: call(['int']),
    SDL_memcpy: call(['int', 'bytes', 'int']),
    SDL_PushEvent: call(['int']),
    SDL_SetClipboardText: call(['cstr']),
    SDL_SetHint: call(['cstr', 'cstr']),
    SDL_SetWindowFullscreen: call(['int', 'int']),
    SDL_SetWindowTitle: call(['int', 'cstr']),
    crisp_sdl_graphics_text_advances: call(['ptr380', 'int'], 'writes 95 printable ASCII advances in graphics units'),
    // The script library (lib/script.bbc, INSTALLed by SDLIDE): SDL_ttf
    // 2.24.0, linked statically into the pinned renderer and resolved, like
    // every name, with dlsym(RTLD_DEFAULT) (bbcmos.c sysadr). Fonts, surfaces
    // and textures are renderer pointers; colours are SDL_Color values
    // packed into one integer register.
    SDL_ComposeCustomBlendMode: call(['int', 'int', 'int', 'int', 'int', 'int']),
    SDL_CreateTextureFromSurface: call(['int', 'int']),
    SDL_DestroyTexture: call(['int']),
    SDL_FreeSurface: call(['int']),
    SDL_QueryTexture: call(['int', 'ptr4', 'ptr4', 'ptr4', 'ptr4']),
    SDL_RenderCopy: call(['int', 'int', 'rect', 'rect']),
    SDL_SetTextureBlendMode: call(['int', 'int']),
    TTF_RenderUTF8_Blended: call(['int', 'cstr', 'int'], 'returns a renderer pointer'),
    TTF_RenderUTF8_Shaded: call(['int', 'cstr', 'int', 'int'], 'returns a renderer pointer'),
    TTF_SetFontDirection: call(['int', 'int']),
    TTF_SetFontScriptName: call(['int', 'cstr']),
    TTF_SizeUTF8: call(['int', 'cstr', 'ptr4', 'ptr4']),
    // Android only (TouchIDE's storage lookup).
    SDL_AndroidGetActivity: absent('android'),
    SDL_AndroidGetJNIEnv: absent('android'),
    // Windows API names in BB4W branches.
    CloseClipboard: absent('windows'),
    DeleteObject: absent('windows'),
    EmptyClipboard: absent('windows'),
    GetClipboardData: absent('windows'),
    GetForegroundWindow: absent('windows'),
    GetPaletteEntries: absent('windows'),
    GetProcAddress: absent('windows'),
    GlobalAlloc: absent('windows'),
    GlobalLock: absent('windows'),
    GlobalUnlock: absent('windows'),
    IsClipboardFormatAvailable: absent('windows'),
    IsZoomed: absent('windows'),
    LoadLibraryA: absent('windows'),
    MultiByteToWideChar: absent('windows'),
    OpenClipboard: absent('windows'),
    QueryPerformanceCounter: absent('windows'),
    SelectObject: absent('windows'),
    SendMessage: absent('windows'),
    SetClipboardData: absent('windows'),
    SetPaletteEntries: absent('windows'),
    SetStretchBltMode: absent('windows'),
    SetWindowText: absent('windows'),
    ShellExecute: absent('windows'),
    ShellExecuteA: absent('windows'),
    ShowWindow: absent('windows'),
    WideCharToMultiByte: absent('windows'),
    WinExec: absent('windows'),
    // Browser builds only.
    emscripten_run_script_string: absent('emscripten'),
    // C system(): a shell, run by the renderer's interpreter as the
    // reference's SYS runs it in its own process. The renderer first enters
    // this program's directory (operation 42), so relative names resolve as
    // in the reference; the environment and standard streams are those of
    // the BBCSDL process, as in the reference (P20-C5).
    system: Object.freeze({...call(['cstr'], 'runs a shell in the BBCSDL renderer process, in the program\'s directory'), shell: true})
});

/** Bytes a pointer parameter names, and whether the function writes them;
 * null for a value parameter. */
export const SYS_POINTER_PARAMS = Object.freeze({ptr4: Object.freeze({bytes: 4, write: true}),
    rect: Object.freeze({bytes: 16, write: false}), ptr380: Object.freeze({bytes: 380, write: true})});
export const sysPointerParam = kind => Object.hasOwn(SYS_POINTER_PARAMS, kind) ? SYS_POINTER_PARAMS[kind] : null;

/** The table entry for a literal name, or null. Own properties only: a
 * name such as "constructor" is not an entry. */
export function sysProvider(name) {
    return typeof name === 'string' && Object.hasOwn(SYS_PROVIDERS, name) ? SYS_PROVIDERS[name] : null;
}

// Literal SYS lookups for these names return zero in the pinned SDL web
// interpreter. Linking SDL functionality into the web host does not make
// it discoverable by the interpreter's SYS resolver.
const wasmMissingSymbols = new Set([
    'SDL_IsChromebook', 'SDL_AndroidGetActivity', 'SDL_AndroidGetJNIEnv',
    'SDL_MaximizeWindow', 'SDL_PushEvent',
    'TTF_RenderUTF8_Blended', 'TTF_RenderUTF8_Shaded', 'TTF_SetFontDirection',
    'TTF_SetFontScriptName', 'TTF_SizeUTF8',
    'CloseClipboard', 'DeleteObject', 'EmptyClipboard', 'GetClipboardData',
    'GetForegroundWindow', 'GetPaletteEntries', 'GetProcAddress', 'GlobalAlloc',
    'GlobalLock', 'GlobalUnlock', 'IsClipboardFormatAvailable', 'IsZoomed',
    'LoadLibraryA', 'MultiByteToWideChar', 'OpenClipboard', 'QueryPerformanceCounter',
    'SelectObject', 'SendMessage', 'SetClipboardData', 'SetPaletteEntries',
    'SetStretchBltMode', 'SetWindowText', 'ShellExecute', 'ShellExecuteA',
    'ShowWindow', 'WideCharToMultiByte', 'WinExec', 'system'
]);

export function wasmMissingSysSymbol(name) {
    return wasmMissingSymbols.has(name);
}

// Operation 22 payload: one sub-operation byte, then its fields. All
// integers are little-endian. Replies carry two signed 32-bit words: the
// low and high halves of a 64-bit value.
export const SYS_RESOLVE = 1;   // name bytes            -> address, 0 if absent
export const SYS_CALL = 2;      // int64 address, u8 count, arguments -> 64-bit result
export const SYS_VARIABLE = 3;  // u8 variable (1-9)     -> 64-bit value
export const SYS_SET_VARIABLE = 4; // u8 variable (4-9), int32 -> 0
export const SYS_ARG_INTEGER = 1; // int64
export const SYS_ARG_REAL = 2;    // binary64 bits; never admitted by the table
export const SYS_ARG_STRING = 3;  // u32 length, bytes (the renderer appends NUL)
// Renderer handles (inventory W1c): the window, the renderer, the palette
// (a renderer pointer, 64-bit like the first two) and the 32-bit audio
// device. Only @hwo% of these may be assigned: TouchIDE clears it after
// closing the device, as the reference does. The others would replace the
// renderer's own window, renderer or palette and stay refused.
// The display variables 5-9 are 32-bit integers the renderer's GUI thread
// reads when it draws: the output origin @ox% @oy% (scroll offsets) and the
// zoom @zoom% (&8000 = 1:1) with its pan @panx% @pany%. TouchIDE resets them
// (37, 70-72, 354); each read and assignment is one ordered request.
export const SYS_VARIABLES = Object.freeze({'@hwnd%': 1, '@memhdc%': 2, '@hpal%': 3, '@hwo%': 4,
    '@ox%': 5, '@oy%': 6, '@zoom%': 7, '@panx%': 8, '@pany%': 9});
export const SYS_SETTABLE_VARIABLES = Object.freeze(new Set(['@hwo%', '@ox%', '@oy%', '@zoom%', '@panx%', '@pany%']));
export const SYS_MAX_NAME_BYTES = 255;
// A BBCSDL string holds 65,535 bytes; the renderer's copy adds the NUL.
export const SYS_MAX_STRING_BYTES = 65534;
// The reference raises error 31 beyond 16 integer or 8 real arguments.
export const SYS_MAX_ARGUMENTS = 16;

/** Decode an operation-22 payload (a Uint8Array). Throws a TypeError for a
 * malformed one. Strings stay bytes; names are Latin-1. */
export function decodeSysRequest(bytes) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError('SYS request: payload must be bytes');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const fail = message => { throw new TypeError(`SYS request: ${message}`); };
    if (bytes.length < 1) fail('empty payload');
    const sub = bytes[0];
    if (sub === SYS_RESOLVE) {
        const name = bytes.subarray(1);
        if (!name.length || name.length > SYS_MAX_NAME_BYTES || name.includes(0)) fail('invalid name');
        return {sub, name: String.fromCharCode(...name)};
    }
    if (sub === SYS_VARIABLE) {
        if (bytes.length !== 2 || bytes[1] < 1 || bytes[1] > 9) fail('invalid system variable');
        return {sub, variable: bytes[1]};
    }
    if (sub === SYS_SET_VARIABLE) {
        if (bytes.length !== 6 || bytes[1] < 4 || bytes[1] > 9) fail('invalid system variable assignment');
        return {sub, variable: bytes[1], value: view.getInt32(2, true)};
    }
    if (sub !== SYS_CALL) fail('unknown sub-operation');
    if (bytes.length < 10) fail('short call');
    const address = view.getBigInt64(1, true), count = bytes[9], args = [];
    let offset = 10;
    for (let i = 0; i < count; i++) {
        if (offset >= bytes.length) fail('short argument list');
        const tag = bytes[offset++];
        if (tag === SYS_ARG_INTEGER || tag === SYS_ARG_REAL) {
            if (offset + 8 > bytes.length) fail('short numeric argument');
            args.push(tag === SYS_ARG_INTEGER ? {kind: 'int', value: view.getBigInt64(offset, true)}
                : {kind: 'real', value: view.getFloat64(offset, true)});
            offset += 8;
        } else if (tag === SYS_ARG_STRING) {
            if (offset + 4 > bytes.length) fail('short string length');
            const length = view.getUint32(offset, true);
            offset += 4;
            if (length > SYS_MAX_STRING_BYTES || offset + length > bytes.length) fail('invalid string length');
            args.push({kind: 'string', value: bytes.slice(offset, offset + length)});
            offset += length;
        } else fail('unknown argument kind');
    }
    if (offset !== bytes.length) fail('trailing bytes');
    return {sub, address, args};
}

/** Check a decoded call against a 'call' entry. Returns null when admitted,
 * otherwise the reason. The reference passes every argument; a function
 * that reads fewer is unaffected, one that reads more would read registers
 * the reference leaves undefined, so the call is refused. */
export function sysCallRefusal(name, entry, args) {
    if (args.length < entry.params.length)
        return `SYS "${name}" needs ${entry.params.length} argument${entry.params.length === 1 ? '' : 's'}; with fewer it reads undefined registers`;
    for (let i = 0; i < args.length; i++) {
        const param = entry.params[i], arg = args[i];
        if (arg.kind === 'real')
            return `SYS "${name}" argument ${i + 1} is a floating-point value; BBCSDL passes it in a floating-point register, which no admitted parameter reads`;
        if (arg.kind === 'string' && (param === 'int' || sysPointerParam(param)))
            return `SYS "${name}" argument ${i + 1} is a string where the function takes an integer or pointer`;
        if (arg.kind === 'string' && param === 'bytes' && arg.value.length && arg.value[arg.value.length - 1] === 0)
            return `SYS "${name}" argument ${i + 1} ends with NUL; BBCSDL then passes the string in place and the function reads past it`;
    }
    return null;
}
