// SPDX-License-Identifier: BSD-3-Clause
// Original C99 support for OS commands (P20-C5, W5) and the host string and
// platform values (P20-C2, W1a). The command lookup is an independent port of
// the model in os-command.mjs, which is checked against the pinned bbccli.c;
// the filesystem commands follow the documented behaviour of that file. No
// interpreter code is embedded.

/* Needs POSIX declarations that strict ISO C99 mode hides on glibc/musl.
 * Must precede every header (as memoryProfilePrelude). */
export const osPrelude = `#if defined(__linux__) && !defined(_DEFAULT_SOURCE)
#define _DEFAULT_SOURCE 1
#endif
`;

export const osRuntime = String.raw`
/* OS commands. The command text is the OSCLI string (or the literal star
 * command) up to its first CR, as the reference copies it. */
#if !defined(_WIN32)
#include <unistd.h>
#include <sys/types.h>
#include <sys/stat.h>
#endif
#ifdef CB_OS_NATIVE
#include <errno.h>
#endif
#if defined(CB_OS_FS_LOCAL) && (!defined(_WIN32) || defined(CRISPBASIC_SDL_IN_PROCESS))
#include <dirent.h>
#ifdef _WIN32
#include <direct.h>
#endif
#endif
static void cb_os_refuse(const char *what, const char *why) {
    fflush(stdout);
    fprintf(stderr, "BASIC line %lu: %s%s\n", cb_line, what, why);
    exit(1);
}
static const char *const cb_os_names[51] = {
    "bye", "cd", "chdir", "copy", "del", "delete", "dir", "display",
    "dump", "ega", "era", "erase", "esc", "exec", "float", "font", "fx",
    "gsave", "help", "hex", "input", "key", "list", "load", "lock", "lowercase",
    "md", "mdisplay", "mkdir", "noega", "osk", "output", "quit", "rd", "refresh",
    "ren", "rename", "rmdir", "run", "save", "screensave", "spool", "spoolon",
    "stereo", "sys", "tempo", "timer", "tv", "type", "unlock", "voice"};
enum { CB_OS_BYE, CB_OS_CD, CB_OS_CHDIR, CB_OS_COPY, CB_OS_DEL, CB_OS_DELETE, CB_OS_DIR, CB_OS_DISPLAY,
    CB_OS_DUMP, CB_OS_EGA, CB_OS_ERA, CB_OS_ERASE, CB_OS_ESC, CB_OS_EXEC, CB_OS_FLOAT, CB_OS_FONT, CB_OS_FX,
    CB_OS_GSAVE, CB_OS_HELP, CB_OS_HEX, CB_OS_INPUT, CB_OS_KEY, CB_OS_LIST, CB_OS_LOAD, CB_OS_LOCK, CB_OS_LOWERCASE,
    CB_OS_MD, CB_OS_MDISPLAY, CB_OS_MKDIR, CB_OS_NOEGA, CB_OS_OSK, CB_OS_OUTPUT, CB_OS_QUIT, CB_OS_RD, CB_OS_REFRESH,
    CB_OS_REN, CB_OS_RENAME, CB_OS_RMDIR, CB_OS_RUN, CB_OS_SAVE, CB_OS_SCREENSAVE, CB_OS_SPOOL, CB_OS_SPOOLON,
    CB_OS_STEREO, CB_OS_SYS, CB_OS_TEMPO, CB_OS_TIMER, CB_OS_TV, CB_OS_TYPE, CB_OS_UNLOCK, CB_OS_VOICE };
#ifndef CB_GRAPHICS_HOST
/* A program without the graphics host runs as the console interpreter
 * (bbccos.c), whose table lacks the nine SDL-only names. The binary search
 * and abbreviation run over that table; the selected name is then mapped to
 * its index in cb_os_names, which only names the dispatcher cases. */
static const char *const cb_os_console_names[42] = {
    "bye", "cd", "chdir", "copy", "del", "delete", "dir", "dump", "era", "erase",
    "esc", "exec", "float", "fx", "help", "hex", "input", "key", "list", "load",
    "lock", "lowercase", "md", "mkdir", "output", "quit", "rd", "refresh", "ren", "rename",
    "rmdir", "run", "save", "spool", "spoolon", "stereo", "tempo", "timer", "tv", "type",
    "unlock", "voice"};
#define CB_OS_TABLE cb_os_console_names
#define CB_OS_TABLE_SIZE 42
#else
#define CB_OS_TABLE cb_os_names
#define CB_OS_TABLE_SIZE 51
#endif
/* cmd is CR-terminated (and NUL-terminated after the CR). Returns -1 for a
 * blank or | comment command, otherwise the selected table index; *arg is
 * the first argument byte after spaces. Mirrors the binary search, '.'
 * abbreviation and RUN fallback; the search copy ends at the first NUL. */
static int cb_os_lookup(const unsigned char *cmd, size_t *arg) {
    size_t start = 0, length = 0, p = 0, q = 0, dot = 0;
    int b = 0, h = 32, has_dot = 0;
    unsigned char *copy;
    const char *name;
    while (cmd[start] == ' ') start++;
    if (cmd[start] == 13 || cmd[start] == '|') return -1;
    while (cmd[start + length] != 13 && cmd[start + length] != 0) length++;
    copy = cb_allocate(length + 1);
    for (p = 0; p < length; p++) {
        unsigned char c = cmd[start + p];
        copy[p] = c >= 'A' && c <= 'Z' ? (unsigned char)(c + 32) : c;
    }
    copy[length] = 0;
    p = 0;
    do {
        if (b + h < CB_OS_TABLE_SIZE && strcmp((const char *)copy, CB_OS_TABLE[b + h]) >= 0) b += h;
        h /= 2;
    } while (h > 0);
    for (dot = 0; dot < length; dot++) if (copy[dot] == '.') { has_dot = 1; break; }
    if (has_dot && dot > 0 && b + 1 < CB_OS_TABLE_SIZE && dot <= strlen(CB_OS_TABLE[b + 1]) &&
        strncmp((const char *)copy, CB_OS_TABLE[b + 1], dot) == 0) b++;
    name = CB_OS_TABLE[b];
#ifndef CB_GRAPHICS_HOST
    b = 0;
    while (strcmp(cb_os_names[b], name) != 0) b++;
#endif
    while (copy[p] && name[q] && copy[p] == (unsigned char)name[q]) { p++; q++; }
    if (copy[p] == '.') p++;
    else if (name[q]) {
        b = CB_OS_RUN;
        p = copy[0] == '*' || copy[0] == '/' ? 1 : 0;
    }
    if (has_dot && dot == 0) b = CB_OS_DIR;
    free(copy);
    p += start;
    while (cmd[p] == ' ') p++;
    *arg = p;
    return b;
}
static void cb_os_error(int32_t code, const char *message) {
    cb_basic_error(code, cb_string_value((const unsigned char *)message, strlen(message)));
}
/* The reference onoff(): skip one byte whose bits match 'O', then %x. */
static int cb_os_onoff(const unsigned char *p) {
    unsigned int n = 0;
    if ((*p & 0x5F) == 'O') p++;
    if (sscanf((const char *)p, "%x", &n) != 1) n = 0;
    return !n;
}
static int cb_os_integer(const unsigned char *p) {
    int n = 0;
    if (sscanf((const char *)p, "%i", &n) != 1) n = 0;
    return n;
}
static void cb_os_unsupported(int index, const char *why) {
    char what[64];
    size_t i, n = strlen(cb_os_names[index]);
    what[0] = 'O'; memcpy(what + 1, "S command *", 11);
    for (i = 0; i < n; i++) what[12 + i] = (char)(cb_os_names[index][i] - 32);
    what[12 + n] = 0;
    cb_os_refuse(what, why);
}
/* The reference setup(): parse one file name from CR-terminated text into a
 * 0x100-byte limit, appending ext when the leaf has no '.' and dropping a
 * single trailing '.'. Returns the terminator (or the text after a closing
 * quote and its spaces). */
static const unsigned char *cb_os_setup(unsigned char *dst, const unsigned char *src, const char *ext,
    unsigned char term, unsigned char *pflag) {
    unsigned char flag = 0;
    unsigned char *start = dst, *limit = dst + 0x100;
    while (*src == ' ') src++;
    if (*src == '"' && term != '"') {
        const unsigned char *ret = cb_os_setup(dst, src + 1, ext, '"', pflag);
        if (*ret++ != '"') cb_os_error(253, "Bad string");
        while (*ret == ' ') ret++;
        return ret;
    }
    for (;;) {
        unsigned char ch = *src++;
        if ((ch == ',' && term == ' ') || ch == 13 || ch == term) break;
        flag |= 1;
        if (ch == '.') flag |= 128;
        if (ch == '/' || ch == '\\') { flag &= (unsigned char)~(1 | 128); flag |= 2; }
        *dst++ = ch;
        if (dst >= limit) cb_os_error(204, "Bad name");
    }
    if (flag & 128) {
        if (dst - start >= 1 && dst[-1] == '.' && (dst - start < 2 || dst[-2] != '.')) dst--;
    } else if (flag & 1) {
        size_t n = strlen(ext);
        if (dst + n >= limit) cb_os_error(204, "Bad name");
        memcpy(dst, ext, n);
        dst += n;
    }
    if (pflag) *pflag = flag;
    *dst = 0;
    return src - 1;
}
#ifdef CB_GRAPHICS_HOST
static unsigned char cb_host_text_bytes[65536];
/* An older pipe host returns two words of text with operation 41.
 * The in-process renderer and an opted-in pipe host can use operation 54. */
static size_t cb_host_text_read(int32_t selector) {
#if defined(_WIN32) && defined(CRISPBASIC_SDL_IN_PROCESS)
    if (selector == 2 || selector == 3) {
        /* TouchIDE's initial file list belongs in its writable workspace.
         * Both editors keep preferences outside the installed resources. */
        const wchar_t *variable = selector == 2 ? L"CRISPBASIC_IDE_WORK" : L"CRISPBASIC_IDE_PREFS";
        wchar_t directory[256];
        DWORD length = GetEnvironmentVariableW(variable, directory, 256);
        if (length >= 256) cb_fail("Windows IDE directory is too long");
        if (length) {
            int bytes = WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, directory, (int)length,
                (char *)cb_host_text_bytes, 254, NULL, NULL);
            if (!bytes) cb_fail("Windows IDE directory exceeds the 255-byte BASIC limit");
            cb_host_text_bytes[bytes] = '\\';
            return (size_t)bytes + 1;
        }
    }
#endif
#if defined(CRISPBASIC_SDL_IN_PROCESS)
    const int wide = 1;
#elif defined(__wasm__)
    const int wide = 0;
#else
    const char *capability = getenv("CRISPBASIC_GFX_WIDE_TEXT");
    const int wide = capability && capability[0] == '1' && capability[1] == 0;
#endif
    const int operation = wide ? 54 : 41, result_words = wide ? 16 : 3;
    const size_t chunk_bytes = (result_words - 1) * 4;
    int32_t args[2], results[16];
    size_t length = 0, offset = 0, i;
    do {
        args[0] = selector; args[1] = (int32_t)offset;
        cb_platform_graphics_request(operation, args, 2, results, result_words);
        if (results[0] < 0 || results[0] > 65536 || (offset && (size_t)results[0] != length))
            cb_fail("graphics host text length is invalid");
        length = (size_t)results[0];
        for (i = 0; i < chunk_bytes && offset + i < length; i++)
            cb_host_text_bytes[offset + i] = (unsigned char)((uint32_t)results[1 + i / 4] >> (8 * (i % 4)));
        offset += chunk_bytes;
    } while (offset < length);
    return length;
}
#ifdef CB_OS_NATIVE
static int cb_os_directory_dirty = 1;
#endif
/* Operation 42: before a host command, a SYS call or CHAIN, the host takes
 * this program's current directory, where the reference interpreter's own
 * process would resolve relative names. */
static void cb_os_sync_directory(void) {
#ifdef CB_OS_NATIVE
    if (cb_os_directory_dirty) {
        int32_t results[1] = {0};
        char cwd[4096];
        if (!getcwd(cwd, sizeof cwd)) cb_os_refuse("the current directory", " cannot be read for a graphics host command");
        cb_platform_graphics_request(42, (const int32_t *)(const void *)cwd, (int32_t)strlen(cwd), results, 1);
        if (results[0]) cb_fail("graphics host cannot enter the program's current directory");
        cb_os_directory_dirty = 0;
    }
#endif
}
/* Operation 40: the host runs the reference oscli() on these bytes. A
 * nonzero result is the reference error number; its text is selector 0. */
static void cb_os_host(const unsigned char *text, size_t length) {
    int32_t results[1] = {0};
    size_t n;
    cb_os_sync_directory();
    cb_platform_graphics_request(40, (const int32_t *)(const void *)(length ? text : (const unsigned char *)""),
        (int32_t)length, results, 1);
    if (results[0] == 0) return;
    if (results[0] < 0 || results[0] > 255) cb_fail("graphics host reported an invalid OS command error");
    n = cb_host_text_read(0);
    cb_basic_error(results[0], cb_string_value(cb_host_text_bytes, n));
}
#endif
#ifdef CB_WASM_FILE_IO
/* Spool raw VDU output, including wrapping, carriage returns and output
 * while the display is off. Leave the regular BASIC file slots untouched. */
static cb_stream cb_workspace_spool;
static void cb_workspace_spool_byte(unsigned char ch) {
    if (cb_workspace_spool && cb_stream_write(&ch, 1, cb_workspace_spool) != 1) {
        cb_stream_close(cb_workspace_spool);
        cb_workspace_spool = 0;
    }
}
static void cb_os_spool(const unsigned char *p, int append) {
    unsigned char path[256];
    if (cb_workspace_spool) cb_stream_close(cb_workspace_spool);
    cb_workspace_spool = 0;
    if (*p == 13) return;
    cb_os_setup(path, p, ".bbc", ' ', NULL);
    cb_workspace_spool = cb_stream_open((const char *)path, append ? 4 : 1);
    if (!cb_workspace_spool) cb_os_error(189, append ? "Couldn't open file" : "Couldn't create file");
}
#endif
#if defined(CB_WASM_FILE_IO) || (defined(CB_OS_FS_LOCAL) && (!defined(_WIN32) || defined(CRISPBASIC_SDL_IN_PROCESS)))
/* The reference wild(): the first string may hold ? and * wildcards; each
 * byte is compared with bit 5 set (so a pattern end also matches a space). */
static int cb_os_wild(const unsigned char *ebx, const unsigned char *edx) {
    const unsigned char *ecx = NULL;
    if (*ebx == 0) return 1;
    if (strcmp((const char *)ebx, "*.*") == 0) return 1;
    for (;;) {
        unsigned char al = (unsigned char)(0x20 | *ebx++), ah = (unsigned char)(0x20 | *edx++);
        if (al == '?') { if (edx[-1] == 0) return 0; continue; }
        if (al == ah) { if (ebx[-1] == 0) return 1; continue; }
        if (al != '*') { if (ecx == NULL) return 0; ebx = ecx; edx--; }
        ecx = ebx;
        if (edx[-1] == 0) return 0;
        al = *ebx++;
        if (al == 0) return 1;
        al |= 0x20;
        do { ah = *edx++; if (ah == 0) return 0; ah |= 0x20; } while (al != ah);
    }
}
/* *DIR, as bbccli.c and bbccos.c DIRCMD: a header naming the directory and
 * pattern, then each matching readdir() name in readdir() order, padded to
 * the next 20-column stop through the program's own output (COUNT, WIDTH).
 * Escape is seen at the program's next graphics request or check, not
 * between entries as the reference polls it. */
static void cb_os_dir_entry(const unsigned char *pattern, const unsigned char *name) {
    if (!cb_os_wild(pattern, name)) return;
    cb_put(' '); cb_put(' ');
    cb_bytes(name, strlen((const char *)name));
    do cb_put(' '); while (cb_column != 0 && cb_column != 20 && cb_column != 40 && cb_column < 60);
    if (cb_column > 60) { cb_newline(); cb_column = 0; }
}
static void cb_os_dir(const unsigned char *p) {
    unsigned char path1[260], path2[260], flag = 0, dd;
    unsigned char *q, *pattern;
    cb_os_setup(path1, p, ".bbc", ' ', &flag);
    if ((flag & 1) == 0) {
        /* strcat into the reference's MAX_PATH (260) buffer */
        if (strlen((const char *)path1) > 254) cb_os_refuse("*DIR", " with a directory name of 255 bytes overflows the reference's path buffer");
        strcat((char *)path1, "*.bbc");
    }
    if (flag & 2) {
        pattern = path1 + strlen((const char *)path1);
        q = path1;
        while (*pattern != '/' && *pattern != '\\') pattern--;
        if (pattern == path1 || pattern[-1] == ':') { dd = 0; *++pattern = 0; }
        else { dd = *pattern; *pattern++ = 0; }
    } else {
#if defined(CB_WASM_FILE_IO)
        memcpy(path2, "/workspace", sizeof "/workspace");
        dd = '/';
#elif defined(_WIN32)
        wchar_t current[260];
        if (!_wgetcwd(current, 260) || !WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, current, -1,
                (char *)path2, sizeof path2, NULL, NULL))
            cb_os_refuse("*DIR", " cannot list a current directory longer than 259 bytes");
        dd = '\\';
#else
        if (!getcwd((char *)path2, sizeof path2)) cb_os_refuse("*DIR", " cannot list a current directory longer than 259 bytes");
        dd = '/';
#endif
        pattern = path1;
        q = path2;
    }
    cb_bytes((const unsigned char *)"Directory of ", 13);
    cb_bytes(q, strlen((const char *)q));
    cb_put(dd);
    cb_bytes(pattern, strlen((const char *)pattern));
    cb_newline(); cb_column = 0;
#if defined(CB_WASM_FILE_IO)
    unsigned char name[256];
    cb_stream directory = cb_stream_open((const char *)q, 3);
    if (!directory) cb_os_error(254, "Bad command");
    while (cb_stream_read(name, sizeof name, directory))
        cb_os_dir_entry(pattern, name);
    cb_stream_close(directory);
#elif defined(_WIN32)
    wchar_t directory[260];
    unsigned char name[4 * 260];
    if (!MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)q, -1, directory, 260))
        cb_os_error(204, "Bad name");
    _WDIR *d = _wopendir(directory);
    if (d == NULL) { cb_os_error(254, "Bad command"); }
    struct _wdirent *r;
    while ((r = _wreaddir(d)) != NULL) {
        if (WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, r->d_name, -1,
                (char *)name, sizeof name, NULL, NULL))
            cb_os_dir_entry(pattern, name);
    }
    _wclosedir(d);
#else
    DIR *d = opendir((const char *)q);
    if (d == NULL) { cb_os_error(254, "Bad command"); }
    struct dirent *r;
    while ((r = readdir(d)) != NULL)
        cb_os_dir_entry(pattern, (const unsigned char *)r->d_name);
    closedir(d);
#endif
    cb_newline(); cb_column = 0;
}
#endif
/* Owned command buffers. A BASIC error or Escape may leave a command early;
 * the next command (or none) releases what it left, so a trapped error never
 * accumulates allocations. */
static unsigned char *cb_os_text, *cb_os_cmd;
static void cb_os_command_bytes(const unsigned char *text, size_t length) {
    unsigned char *cmd;
    const unsigned char *p;
    size_t end = 0, argument;
    int index;
    while (end < length && text[end] != 13) end++;
    if (end > 65535) cb_os_refuse("OSCLI strings longer than 65535 bytes", " exceed the reference string limit");
#ifndef CB_GRAPHICS_HOST
    {
        /* The console interpreter copies the command into a MAX_PATH (260)
         * buffer after leading spaces and raises String too long when no CR
         * falls inside it; blank and | commands return before the check. */
        size_t start = 0;
        while (start < end && text[start] == ' ') start++;
        if (start < end && text[start] != '|' && end - start >= 260) cb_os_error(19, "String too long");
    }
#endif
    free(cb_os_cmd);
    cb_os_cmd = cmd = cb_allocate(end + 2);
    if (end) memcpy(cmd, text, end);
    cmd[end] = 13; cmd[end + 1] = 0;
    index = cb_os_lookup(cmd, &argument);
    p = cmd + argument;
    switch (index) {
    case -1: case CB_OS_TV:
        break;
    case CB_OS_HEX: {
        int n = cb_os_integer(p);
        if (n == 64) cb_os_refuse("*HEX 64", " changes run-time hexadecimal literal, shift and ~ formatting semantics; only *HEX 32 is compiled");
        if (n != 32) { cb_os_error(254, "Bad command"); }
        break;
    }
    case CB_OS_FLOAT: {
        int n = cb_os_integer(p);
        if (n == 32 || n == 64 || n == 80) cb_os_refuse("*FLOAT 32, 64 and 80", " change the run-time number format of INPUT# and | indirection; only *FLOAT 40 is compiled");
        if (n != 40) { cb_os_error(254, "Bad command"); }
        break;
    }
    case CB_OS_LOWERCASE:
#ifdef CB_HAS_LOWERCASE
        cb_lowercase = cb_os_onoff(p);
#else
        /* The program has a literal such as 1e3 whose reading the flag would change. */
        if (cb_os_onoff(p)) cb_os_refuse("*LOWERCASE ON", " changes how con() reads this program's literals with a lowercase e; it is compiled only for programs without one");
#endif
        break;
    case CB_OS_SPOOL: case CB_OS_SPOOLON:
#ifdef CB_WASM_FILE_IO
        cb_os_spool(p, index == CB_OS_SPOOLON);
        break;
#endif
    case CB_OS_DISPLAY: case CB_OS_EGA: case CB_OS_ESC: case CB_OS_FONT: case CB_OS_FX: case CB_OS_GSAVE:
    case CB_OS_KEY: case CB_OS_NOEGA: case CB_OS_OSK: case CB_OS_REFRESH: case CB_OS_SCREENSAVE:
    case CB_OS_STEREO: case CB_OS_SYS: case CB_OS_TEMPO:
    case CB_OS_TIMER: case CB_OS_VOICE:
#ifdef CB_GRAPHICS_HOST
        cb_os_host(text, end);
#else
        cb_os_unsupported(index, " needs the graphics host, which runs the reference command");
#endif
        break;
    case CB_OS_CD: case CB_OS_CHDIR: case CB_OS_DEL: case CB_OS_DELETE: case CB_OS_ERA: case CB_OS_ERASE:
    case CB_OS_LOCK: case CB_OS_MD: case CB_OS_MKDIR: case CB_OS_RD: case CB_OS_REN: case CB_OS_RENAME:
    case CB_OS_RMDIR: case CB_OS_UNLOCK: {
#ifdef CB_WASM_FILE_IO
        if (index == CB_OS_DEL || index == CB_OS_DELETE || index == CB_OS_ERA || index == CB_OS_ERASE) {
            unsigned char path[0x100];
            cb_os_setup(path, p, ".bbc", ' ', NULL);
            int status = cb_workspace_request(6, 0, (int32_t)(uintptr_t)path, (int32_t)strlen((const char *)path));
#ifdef CB_GRAPHICS_HOST
            if (status == -2) { cb_os_host(text, end); break; }
#endif
            if (status) cb_os_error(254, "Bad command");
            break;
        }
#endif
#if defined(CB_OS_FS_LOCAL) && !defined(_WIN32)
        unsigned char path1[0x200], path2[0x200], flag = 0;
        int failed = 0;
        switch (index) {
        case CB_OS_CD: case CB_OS_CHDIR:
            cb_os_setup(path1, p, "", ' ', &flag);
            if (flag == 0) {
                char cwd[260];
                if (!getcwd(cwd, sizeof cwd)) cb_os_refuse("*CD", " cannot print a current directory longer than 259 bytes");
                cb_bytes((const unsigned char *)cwd, strlen(cwd));
                cb_newline();
                break;
            }
            if (chdir((const char *)path1)) { cb_os_error(206, "Bad directory"); }
#ifdef CB_GRAPHICS_HOST
            cb_os_directory_dirty = 1;
#endif
            break;
        case CB_OS_DEL: case CB_OS_DELETE: case CB_OS_ERA: case CB_OS_ERASE:
            cb_os_setup(path1, p, ".bbc", ' ', NULL);
            failed = remove((const char *)path1) != 0;
            break;
        case CB_OS_LOCK: case CB_OS_UNLOCK:
            cb_os_setup(path1, p, ".bbc", ' ', NULL);
            failed = chmod((const char *)path1, index == CB_OS_LOCK ? 0x0100 : 0x0180) != 0;
            break;
        case CB_OS_MD: case CB_OS_MKDIR:
            cb_os_setup(path1, p, "", ' ', NULL);
            failed = mkdir((const char *)path1, 0777) != 0;
            break;
        case CB_OS_RD: case CB_OS_RMDIR:
            cb_os_setup(path1, p, "", ' ', NULL);
            failed = rmdir((const char *)path1) != 0;
            break;
        default: { /* REN, RENAME */
            FILE *existing;
            p = cb_os_setup(path1, p, ".bbc", ' ', NULL);
            cb_os_setup(path2, p, ".bbc", ' ', NULL);
            existing = fopen((const char *)path2, "rb");
            if (existing) { fclose(existing); cb_os_error(196, "File exists"); }
            if (rename((const char *)path1, (const char *)path2)) { cb_os_error(196, "File exists"); }
            break;
        }
        }
        if (failed) { cb_os_error(254, "Bad command"); }
#elif defined(CB_GRAPHICS_HOST) && (!defined(CB_OS_NATIVE) || defined(CRISPBASIC_SDL_IN_PROCESS))
        /* The graphics host supplies file commands outside the managed workspace subset.
         * *CD without a name prints the host's directory through this
         * program's own output, so COUNT and the stream order stay exact. */
        unsigned char path1[0x200], flag = 0;
        if (index == CB_OS_CD || index == CB_OS_CHDIR) cb_os_setup(path1, p, "", ' ', &flag);
        if ((index == CB_OS_CD || index == CB_OS_CHDIR) && flag == 0) {
            size_t n = cb_host_text_read(7);
            if (n == 0 || n > 259) cb_os_refuse("*CD", " cannot print the graphics host's current directory");
            cb_bytes(cb_host_text_bytes, n);
            cb_newline();
        } else cb_os_host(text, end);
#else
        cb_os_unsupported(index, " needs hosted file I/O (the native target with file I/O enabled on a POSIX host) or a WASM graphics host");
#endif
        break;
    }
    case CB_OS_DIR:
#if defined(CB_WASM_FILE_IO) || (defined(CB_OS_FS_LOCAL) && (!defined(_WIN32) || defined(CRISPBASIC_SDL_IN_PROCESS)))
        cb_os_dir(p);
#elif defined(CB_GRAPHICS_HOST) && defined(CRISPBASIC_SDL_IN_PROCESS)
        cb_os_host(text, end);
#else
        cb_os_unsupported(index, " prints a listing laid out by the interpreter's own COUNT and WIDTH; it needs hosted file I/O on a POSIX native host");
#endif
        break;
    case CB_OS_BYE: case CB_OS_QUIT: cb_os_unsupported(index, " ends the interpreter session; it is outside the compiled subset"); break;
    case CB_OS_RUN:
#if defined(CB_OS_FS_LOCAL) && defined(CB_OS_NATIVE) && !defined(_WIN32)
#ifdef CB_GRAPHICS_HOST
        /* The SDL interpreter's own oscli() runs system() in its process,
         * in this program's directory (operation 42 first). */
        cb_os_host(text, end);
#else
    {
        /* bbccos.c RUN: the argument up to its CR (strncpy stops at a NUL),
         * a final ';' becomes '&', then system(); nonzero is Bad command. */
        char path[260];
        size_t n = 0;
        int status;
        while (n < sizeof path - 1 && p[n] && p[n] != 13) { path[n] = (char)p[n]; n++; }
        path[n] = 0;
        if (n && path[n - 1] == ';') path[n - 1] = '&';
        fflush(stdout);
        status = system(path);
        if (status != 0) cb_os_error(254, "Bad command");
    }
#endif
#else
        cb_os_unsupported(index, " launches a host process; it needs the native target with hosted file I/O on a POSIX host");
#endif
        break;
    default: cb_os_unsupported(index, " is outside the compiled subset"); break;
    }
    free(cb_os_cmd);
    cb_os_cmd = NULL;
}
static void cb_os_command(cb_value value) {
    cb_string *text = cb_text(value);
    size_t length = text->length;
    free(cb_os_text);
    cb_os_text = cb_allocate(length ? length : 1);
    if (length) memcpy(cb_os_text, text->data, length);
    cb_release(value);
    cb_os_command_bytes(cb_os_text, length);
    free(cb_os_text);
    cb_os_text = NULL;
}
`;

export const webRunRuntime = String.raw`
static void cb_web_run(cb_value file, cb_value flags) {
    unsigned char path[255];
    int32_t result[1] = {0};
    int error = 0;
    size_t length = 0;
    if (!file.string || !flags.string) error = 6;
    else if (flags.text->length) error = 255;
    else if (!file.text->length || file.text->length > sizeof path) error = 204;
    else {
        length = file.text->length;
        memcpy(path, file.text->data, length);
    }
    cb_release(file);
    cb_release(flags);
    if (!error) {
        cb_platform_graphics_request(75, (const int32_t *)(const void *)path, (int32_t)length, result, 1);
        error = result[0];
    }
    switch (error) {
    case 0: return;
    case 6: cb_os_error(6, "Type mismatch"); break;
    case 189: cb_os_error(189, "Bad program"); break;
    case 204: cb_os_error(204, "Bad name"); break;
    case 214: cb_os_error(214, "File or path not found"); break;
    case 255: cb_os_error(255, "Requested launch is unavailable in this browser host"); break;
    default: cb_fail("graphics host reported an invalid BASIC launch error");
    }
}
`;

export const webURLRuntime = String.raw`
static void cb_web_open_url(cb_value value) {
    unsigned char url[4096];
    int32_t result[1] = {0};
    int error = 0;
    size_t length = 0;
    if (!value.string) error = 6;
    else if (!value.text->length || value.text->length > sizeof url) error = 204;
    else {
        length = value.text->length;
        memcpy(url, value.text->data, length);
    }
    cb_release(value);
    if (!error) {
        cb_platform_graphics_request(76, (const int32_t *)(const void *)url, (int32_t)length, result, 1);
        error = result[0];
    }
    switch (error) {
    case 0: return;
    case 6: cb_os_error(6, "Type mismatch"); break;
    case 204: cb_os_error(204, "Bad URL"); break;
    case 255: cb_os_error(255, "Opening links is unavailable in this browser host"); break;
    default: cb_fail("graphics host reported an invalid URL error");
    }
}
`;

/* Host strings and @platform%. Selector numbers are operation 41's. */
export function hostValueRuntime(wasmDirectory = false) {
    return String.raw`
static int cb_os_argc;
static char **cb_os_argv;
#if defined(CB_OS_NATIVE) && !defined(_WIN32)
#if defined(__APPLE__)
extern int _NSGetExecutablePath(char *buf, uint32_t *bufsize);
#endif
/* The pinned console interpreter's start-up (bbccon.c main) for a bundled
 * program: the executable stands for the program file, so @dir$ is its
 * directory and @cmd$ the arguments. Each value must fit the reference's
 * 0x100-byte slot; a longer value is refused when it is read. */
static char cb_host_lib[256], cb_host_dir[256], cb_host_usr[256], cb_host_tmp[256];
static int cb_host_lib_ok, cb_host_dir_ok, cb_host_usr_ok, cb_host_tmp_ok, cb_host_ready;
static int cb_host_bounded_cat(char *slot, int ok, const char *text) {
    if (!ok || strlen(slot) + strlen(text) > 255) return 0;
    strcat(slot, text);
    return 1;
}
static void cb_host_values_init(void) {
    char exe[4096], autorun[4096], *slash, *dot;
    const char *env;
    int length;
    if (cb_host_ready) return;
    cb_host_ready = 1;
    exe[0] = 0;
    length = -1;
#if defined(__linux__)
    {
        ssize_t got = readlink("/proc/self/exe", exe, 255);
        if (got > 0) { exe[got] = 0; length = got == 255 ? -2 : (int)got; }
    }
#elif defined(__APPLE__)
    {
        uint32_t size = 256;
        if (_NSGetExecutablePath(exe, &size) == 0) length = (int)strlen(exe);
    }
#endif
    if (length == -1 && cb_os_argc > 0) {
        char *resolved = realpath(cb_os_argv[0], NULL);
        if (resolved) {
            length = strlen(resolved) < 256 ? (int)strlen(resolved) : -2;
            if (length >= 0) strcpy(exe, resolved);
            free(resolved);
        }
    }
    if (length == -1) { exe[0] = 0; length = 0; }
    cb_host_lib_ok = length >= 0 && length < 256;
    if (cb_host_lib_ok) {
        /* szAutoRun: the executable path with its extension made .bbc. */
        strcpy(autorun, exe);
        slash = strrchr(autorun, '/');
        if (!slash) slash = strrchr(autorun, '\\');
        dot = strrchr(autorun, '.');
        if (dot && (!slash || dot > slash)) *dot = 0;
        strcat(autorun, ".bbc");
        strcpy(cb_host_lib, exe);
        slash = strrchr(cb_host_lib, '/');
        if (!slash) slash = strrchr(cb_host_lib, '\\');
        if (slash) *slash = 0;
        cb_host_lib_ok = cb_host_bounded_cat(cb_host_lib, 1, "/lib/");
        /* SetLoadDir(szAutoRun) */
        slash = strrchr(autorun, '/');
        if (!slash) slash = strrchr(autorun, '\\');
        if (slash) {
            char resolved[4096];
            *slash = 0;
            cb_host_dir_ok = realpath(autorun, resolved) != NULL && strlen(resolved) < 256;
            if (cb_host_dir_ok) strcpy(cb_host_dir, resolved);
        } else {
            cb_host_dir_ok = getcwd(cb_host_dir, sizeof cb_host_dir) != NULL;
        }
        cb_host_dir_ok = cb_host_bounded_cat(cb_host_dir, cb_host_dir_ok, "/");
    }
    env = getenv("TMPDIR");
    if (!env) env = getenv("TMP");
    if (!env) env = getenv("TEMP");
    if (!env) env = "/tmp";
    cb_host_tmp_ok = strlen(env) < 256;
    if (cb_host_tmp_ok) strcpy(cb_host_tmp, env);
    cb_host_tmp_ok = cb_host_bounded_cat(cb_host_tmp, cb_host_tmp_ok, "/");
    env = getenv("HOME");
    if (!env) env = getenv("APPDATA");
    if (!env) env = getenv("HOMEPATH");
    cb_host_usr_ok = !env || strlen(env) < 256;
    if (env && cb_host_usr_ok) strcpy(cb_host_usr, env);
    cb_host_usr_ok = cb_host_bounded_cat(cb_host_usr, cb_host_usr_ok, "/bbcbasic/");
}
#endif
#if defined(CB_OS_NATIVE)
static cb_value cb_host_local_string(int32_t selector) {
#if !defined(_WIN32) || defined(CRISPBASIC_SDL_IN_PROCESS)
    if (selector == 5) {
        /* @cmd$: arguments joined by spaces, after the reference removes the
         * first -quit/-load/-help option argument. */
        int i, removed = -1, mode = 0;
        size_t total = 0;
        unsigned char *joined;
        cb_value result;
#ifdef CB_GRAPHICS_HOST
        /* BBCSDL (bbcsdl.c main): a bundled program runs when there are no
         * arguments or the first starts with '-'; @cmd$ is then every
         * argument joined by spaces. Any other first argument is loaded as
         * the program instead. */
        if (cb_os_argc >= 2 && cb_os_argv[1][0] != '-')
            cb_os_refuse("@cmd$", " whose first argument does not start with '-': BBCSDL would load that argument as the program");
#else
        for (i = 1; i < cb_os_argc; i++) {
            if (strstr(cb_os_argv[i], "-quit")) mode = -1;
            if (strstr(cb_os_argv[i], "-load")) mode = 1;
            if (strstr(cb_os_argv[i], "-help")) mode = 2;
            if (mode) { removed = i; break; }
        }
        if (mode > 0)
            cb_os_refuse("@cmd$", " with a -load or -help argument: the reference would not run the program");
#endif
        for (i = 1; i < cb_os_argc; i++) if (i != removed) total += strlen(cb_os_argv[i]) + 1;
        joined = cb_allocate(total ? total : 1);
        total = 0;
        for (i = 1; i < cb_os_argc; i++) {
            size_t n;
            if (i == removed) continue;
            if (total) joined[total++] = ' ';
            n = strlen(cb_os_argv[i]);
            memcpy(joined + total, cb_os_argv[i], n);
            total += n;
        }
        result = cb_string_value(joined, total);
        free(joined);
        return result;
    }
#endif
#if defined(_WIN32)
    (void)selector;
    cb_os_refuse("host directory values", " are defined only for POSIX native hosts (Linux, macOS)");
    return cb_string_value((const unsigned char *)"", 0);
#else
    const char *value = NULL;
    int ok = 0;
    cb_host_values_init();
    switch (selector) {
    case 1: value = cb_host_lib; ok = cb_host_lib_ok; break;
    case 2: value = cb_host_dir; ok = cb_host_dir_ok; break;
    case 3: value = cb_host_usr; ok = cb_host_usr_ok; break;
    default: value = cb_host_tmp; ok = cb_host_tmp_ok; break;
    }
    if (!ok) cb_os_refuse("host directory value", " does not fit the reference's 255-byte slot or could not be resolved");
    return cb_string_value((const unsigned char *)value, strlen(value));
#endif
}
static int32_t cb_host_local_platform(void) {
#if defined(__linux__) || defined(__APPLE__)
    int32_t platform =
#if defined(__linux__)
        1;
#else
        2;
#endif
#if defined(__x86_64__) || defined(__aarch64__)
    platform |= 0x40;
#endif
    return platform;
#else
    cb_os_refuse("@platform%", " is defined only for Linux and macOS native hosts");
    return 0;
#endif
}
#endif
/* @lib$ 1, @dir$ 2, @usr$ 3, @tmp$ 4, @cmd$ 5. A graphics program reads the
 * SDL host's directories; a native one keeps its own @dir$ and @cmd$. */${wasmDirectory ? String.raw`
static int cb_wasm_directory_ready;
static cb_value cb_wasm_directory_value(void);` : ''}
static cb_value cb_host_string(int32_t selector) {
${wasmDirectory ? '    if (selector == 2 && cb_wasm_directory_ready) return cb_wasm_directory_value();\n' : ''}#ifdef CB_HAS_SYSSTR
    /* Once the program has the strings' addresses, their descriptors and
     * slots are the values (PTR(@dir$), ^@dir$). */
    if (cb_sysstr_ready) return cb_sysstr_value(selector);
#endif
#ifdef CB_GRAPHICS_HOST
#ifdef CB_OS_NATIVE
#if defined(CRISPBASIC_SDL_IN_PROCESS)
    if (selector != 5)
#else
    if (selector != 2 && selector != 5)
#endif
#endif
    {
        size_t n = cb_host_text_read(selector);
        return cb_string_value(cb_host_text_bytes, n);
    }
#endif
#ifdef CB_OS_NATIVE
    return cb_host_local_string(selector);
#else
    cb_os_refuse("host directory values", " need the graphics host on this target");
    return cb_string_value((const unsigned char *)"", 0);
#endif
}
static cb_value cb_host_platform(void) {
#ifdef CB_GRAPHICS_HOST
    size_t n = cb_host_text_read(6);
    if (n != 4) cb_fail("graphics host @platform% value is invalid");
    return cb_integer_value((int32_t)((uint32_t)cb_host_text_bytes[0] | ((uint32_t)cb_host_text_bytes[1] << 8) |
        ((uint32_t)cb_host_text_bytes[2] << 16) | ((uint32_t)cb_host_text_bytes[3] << 24)));
#elif defined(CB_OS_NATIVE)
    return cb_integer_value(cb_host_local_platform());
#else
    cb_os_refuse("@platform%", " needs the graphics host on this target");
    return cb_integer_value(0);
#endif
}
`;
}

/* The reference creates @usr$ at start-up; a native console program that
 * reads @usr$ does the same before its first statement. */
export const hostStartupRuntime = String.raw`
static void cb_host_startup(void) {
#if defined(CB_OS_NATIVE) && !defined(_WIN32) && !defined(CB_GRAPHICS_HOST)
    cb_host_values_init();
    if (cb_host_usr_ok) (void)mkdir(cb_host_usr, 0777);
#endif
}
`;

/* GET$#ch [BY count | TO terminator] (P20-C5): the reference's single read
 * loop. Without BY or TO the terminator is &100: NUL, CR or LF ends the
 * string and is consumed. TO t stops at byte t AND &FF, and also at CR when
 * t AND &8100 and at LF when t AND &100; a negative t has no terminator. BY n
 * reads n bytes (a negative n reads to the end of the file); BY 0 reads
 * nothing and never looks at the channel. */
export const fileGetRuntime = String.raw`
static cb_value cb_file_get_bytes(int64_t channel, int mode, int32_t operand) {
    struct cb_file_state *file;
    size_t capacity = 64, length = 0;
    int32_t term = mode == 1 ? -1 : mode == 2 ? operand : 0x100;
    int64_t count = mode == 1 ? operand : INT32_MAX;
    unsigned char *bytes;
    cb_value result;
    int byte, at_end;
    if (count == 0) return cb_string_value((const unsigned char *)"", 0);
    file = cb_file_handle(channel);
    bytes = cb_allocate(capacity);
    cb_file_line_bytes = bytes;
    while (count < 0 || count-- > 0) {
        byte = cb_file_read_byte(file, &at_end);
        if (at_end) break;
        if (term >= 0) {
            if (byte == (term & 0xFF)) break;
            if (byte == 13 && (term & 0x8100)) break;
            if (byte == 10 && (term & 0x100)) break;
        }
        if (length == capacity) {
            unsigned char *larger;
            if (capacity > SIZE_MAX / 2) cb_file_unsupported("out of memory");
            capacity *= 2;
            larger = realloc(bytes, capacity);
            if (!larger) cb_file_unsupported("out of memory");
            bytes = larger;
            cb_file_line_bytes = bytes;
        }
        bytes[length++] = (unsigned char)byte;
    }
    result = cb_string_value(bytes, length);
    cb_file_cleanup();
    return result;
}
`;

/* CHAIN name$ (P20-C5; graphics ABI revision 5, operation 80). The native
 * SDL renderer is the pinned BBCSDL interpreter: it loads and runs the file
 * itself, in the same window, as the reference's CHAIN does in its own
 * process (bbexec.c TCHAIN: osload, clrtrp, clear, run). This program sends
 * what that interpreter keeps across CHAIN and ends:
 *   u32 flags (bit 0: HIMEM was moved), i32 HIMEM-PAGE,
 *   27 x i32 @% A%..Z%, i32 ERR, u32 length + REPORT$ bytes,
 *   u8 mask (bit s-1: host string s follows), per set bit i32 length and
 *   the 256-byte slot, then the name bytes.
 * Reply: 0 when the renderer accepted the file (it now runs it), otherwise
 * the reference's error from its own OPENIN/CHAIN, with REPORT$ as host
 * text 0. State that cannot cross into another process is refused. */
export const chainRuntime = (wasm, wasmDirectory) => String.raw`
#ifdef CB_HAS_CHAIN
static int32_t cb_chain_static(int index);
static unsigned char cb_chain_bytes[65536];
static void cb_chain_refuse(const char *why) {
    fflush(stdout);
    fprintf(stderr, "BASIC line %lu: CHAIN %s\n", cb_line, why);
    exit(1);
}
static size_t cb_chain_put(size_t at, uint32_t value) {
    int i;
    for (i = 0; i < 4; i++) cb_chain_bytes[at + i] = (unsigned char)((value >> (8 * i)) & 255u);
    return at + 4;
}
static void cb_chain(cb_value value) {
    cb_string *name;
    size_t at = 0, mask_at, n;
    uint32_t flags = 0, himem = 0;
    int32_t results[1] = {0};
    int i;
    if (!value.string) { cb_release(value); cb_os_error(6, "Type mismatch"); }
    name = cb_text(value);
#ifdef CB_HAS_FILE_IO
    for (i = 0; i < CB_FILE_COUNT; i++)
        if (cb_files[i].stream) { cb_release(value); cb_chain_refuse("with a file open: the chained program would inherit channels that belong to this compiled program"); }
#endif
#ifdef CB_HAS_LIBRARIES
    if (cb_library_path_count) { cb_release(value); cb_chain_refuse("with libraries still INSTALLed (HIMEM was not raised above them): the reference keeps them for the chained program, and here they exist only as compiled code"); }
#endif
#ifdef CB_HAS_LOWERCASE
    /* bbccli.c keeps liston across CHAIN; the renderer's interpreter has its own. */
    if (cb_lowercase) { cb_release(value); cb_chain_refuse("with *LOWERCASE ON: the reference keeps the flag for the chained program, and the renderer's interpreter that runs it has its own"); }
#endif
${wasm ? String.raw`    flags |= 1u;
#ifdef CB_HAS_MEMORY_PROFILE
    himem = (uint32_t)(cb_memory_himem_value() - cb_memory_page());
#else
    himem = UINT32_C(0x2000000);
#endif` : String.raw`#ifdef CB_HAS_MEMORY_PROFILE
    if (cb_memory_base && cb_memory_himem != (uint32_t)CB_MEMORY_DEFAULT_RAM) {
        flags |= 1u;
        himem = cb_memory_himem - (uint32_t)CB_MEMORY_PAGE_OFFSET;
    }
#endif`}
    at = cb_chain_put(at, flags);
    at = cb_chain_put(at, himem);
    for (i = 0; i < 27; i++) at = cb_chain_put(at, (uint32_t)cb_chain_static(i));
#ifdef CB_HAS_ERROR_TRAPPING
    at = cb_chain_put(at, (uint32_t)cb_err_code);
    n = cb_err_code && cb_err_report ? cb_err_report->length : 0;
    if (n > 255) { cb_release(value); cb_chain_refuse("after an error whose REPORT$ is longer than 255 bytes"); }
    at = cb_chain_put(at, (uint32_t)n);
    if (n) memcpy(cb_chain_bytes + at, cb_err_report->data, n);
    at += n;
#else
    at = cb_chain_put(at, 0);
    at = cb_chain_put(at, 0);
#endif
    mask_at = at++;
    cb_chain_bytes[mask_at] = 0;
    for (i = 1; i <= 5; i++) {
        unsigned char *slot = cb_chain_bytes + at + 4;
#ifdef CB_HAS_SYSSTR
        if (cb_sysstr_ready) {
            /* The program may have written the slots and lengths. */
            uintptr_t start = cb_sysstr_slot(i - 1);
            int32_t length = cb_sysstr_desc[i - 1].length;
            if (cb_sysstr_desc[i - 1].offset != (uint32_t)(start - cb_raw_zero) || length < 0 ||
                    (uint64_t)length > (uint64_t)(cb_raw_page - start)) {
                cb_release(value);
                cb_chain_refuse("after a host string descriptor was pointed outside its reference slot");
            }
            memcpy(slot, cb_raw_host(start), 256);
            cb_chain_put(at, (uint32_t)length);
        } else
#endif
${wasmDirectory ? String.raw`        if (i == 2 && cb_wasm_directory_ready) {
            memcpy(slot, cb_wasm_directory_bytes, sizeof cb_wasm_directory_bytes);
            cb_chain_put(at, (uint32_t)cb_wasm_directory_length);
        } else
` : ''}        {
            cb_value text;
            cb_string *bytes;
            /* @lib$ @usr$ @tmp$ are the renderer's own; @dir$ and @cmd$ are
             * this program's (W1a) and replace the renderer's. */
            if (i != 2 && i != 5) continue;
            text = cb_host_string(i);
            bytes = cb_text(text);
            if (bytes->length > 255) { cb_release(text); cb_release(value); cb_chain_refuse("when @dir$ or @cmd$ is longer than the reference's 255-byte slot"); }
            memset(slot, 0, 256);
            if (bytes->length) memcpy(slot, bytes->data, bytes->length);
            cb_chain_put(at, (uint32_t)bytes->length);
            cb_release(text);
        }
        cb_chain_bytes[mask_at] |= (unsigned char)(1u << (i - 1));
        at += 260;
    }
    if (name->length > sizeof cb_chain_bytes - at) { cb_release(value); cb_chain_refuse("names longer than the renderer request limit"); }
    if (name->length) memcpy(cb_chain_bytes + at, name->data, name->length);
    at += name->length;
    cb_release(value);
${wasm ? '' : '    cb_os_sync_directory();\n'}    cb_platform_graphics_request(${wasm ? 66 : 80}, (const int32_t *)(const void *)cb_chain_bytes, (int32_t)at, results, 1);
    if (results[0]) {
        if (results[0] < 0 || results[0] > 255) cb_fail("graphics host reported an invalid CHAIN error");
        n = cb_host_text_read(0);
        cb_basic_error(results[0], cb_string_value(cb_host_text_bytes, n));
    }
    /* The renderer's interpreter now runs the chained program; this one
     * has nothing left to do and must send nothing more. */
    fflush(stdout);
    exit(0);
}
#endif
`;
