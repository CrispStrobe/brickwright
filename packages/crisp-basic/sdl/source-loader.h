/* CrispBASIC source transport for the full SDL interpreter core.
 * Tokenisation is performed by BBCSDL's own lexan. Callers prepare explicit
 * increasing line numbers and Latin-1 source bytes. BSD-3-Clause. */
#ifndef CRISP_SDL_SOURCE_LOADER_H
#define CRISP_SDL_SOURCE_LOADER_H
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stddef.h>
#ifdef _WIN32
#include <windows.h>
#include <wchar.h>
#include <direct.h>
static wchar_t *crisp_sdl_wide(const char *text) {
    int n = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, text, -1, NULL, 0);
    if (!n) return NULL;
    wchar_t *wide = malloc((size_t)n * sizeof(wchar_t));
    if (!wide || !MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, text, -1, wide, n)) { free(wide); return NULL; }
    return wide;
}
static FILE *crisp_sdl_source_file(const char *name) {
    wchar_t *wide = crisp_sdl_wide(name); if (!wide) return NULL;
    FILE *file = _wfopen(wide, L"rb"); free(wide); return file;
}
static const char *crisp_sdl_getenv(const char *name) {
    static char values[3][4096];
    int index = !strcmp(name, "CRISP_BASIC_SOURCE") ? 0 : !strcmp(name, "CRISP_BASIC_PROGRAM_PATH") ? 1 : 2;
    wchar_t *wide_name = crisp_sdl_wide(name); if (!wide_name) return NULL;
    const wchar_t *value = _wgetenv(wide_name); free(wide_name);
    if (!value) return NULL;
    if (!WideCharToMultiByte(CP_UTF8, 0, value, -1, values[index], sizeof(values[index]), NULL, NULL))
        return "CrispBASIC-path-exceeds-Windows-UTF8-limit";
    return values[index];
}
static int crisp_sdl_chdir(const char *name) {
    wchar_t *wide = crisp_sdl_wide(name); if (!wide) return -1;
    int result = _wchdir(wide); free(wide); return result;
}
static char *crisp_sdl_realpath(const char *name, char *output) {
    wchar_t *wide = crisp_sdl_wide(name), resolved[32768];
    if (!wide) return NULL;
    wchar_t *result = _wfullpath(resolved, wide, 32768); free(wide);
    if (!result || !WideCharToMultiByte(CP_UTF8, 0, resolved, -1, output, 260, NULL, NULL)) return NULL;
    return output;
}
#else
#define crisp_sdl_source_file(name) fopen((name), "rb")
#define crisp_sdl_getenv(name) getenv(name)
#define crisp_sdl_chdir(name) chdir(name)
#endif
/* Bounded C99 line transport, including the final unterminated line. A full
 * buffer is returned and diagnosed by the existing 4096-byte line guard. */
static ptrdiff_t crisp_sdl_read_line(char *line, size_t capacity, FILE *file) {
    size_t length = 0;
    while (length + 1 < capacity) {
        int c = fgetc(file);
        if (c == EOF) { if (!length) return -1; break; }
        line[length++] = (char)c;
        if (c == '\n') break;
    }
    line[length] = 0;
    return (ptrdiff_t)length;
}
extern char *lexan(char *, char *, unsigned char);
static int crisp_sdl_source_error(unsigned long line, const char *message)
{
    fprintf(stderr, "CrispBASIC SDL source line %lu: %s\n", line, message);
    return 0;
}
static int crisp_sdl_load_source(const char *filename, unsigned char *destination, size_t capacity)
{
    FILE *source = crisp_sdl_source_file(filename);
    char line[4099];
    size_t total = 0, used = 0;
    unsigned long previous = 0;
    ptrdiff_t length;
    int ok = 1;
    if (!source) return crisp_sdl_source_error(0, "Cannot open source file");
    while ((length = crisp_sdl_read_line(line, sizeof(line), source)) >= 0) {
        char *body, *end;
        unsigned long number;
        char input[4098], tokens[16400];
        size_t body_length, token_length;
        total += (size_t)length;
        if (total > (4u << 20)) { ok = crisp_sdl_source_error(previous, "Source exceeds 4 MiB"); break; }
        while (length && (line[length - 1] == '\n' || line[length - 1] == '\r')) --length;
        if (!length) continue;
        if (length > 4096 || memchr(line, 0, (size_t)length)) {
            ok = crisp_sdl_source_error(previous, "Invalid source line length or NUL byte"); break;
        }
        line[length] = 0;
        errno = 0;
        number = strtoul(line, &end, 10);
        if (errno || end == line || !number || number > 65279 || number <= previous) {
            ok = crisp_sdl_source_error(number, "Expected increasing line numbers in 1..65279"); break;
        }
        previous = number;
        body = end;
        while (*body == ' ' || *body == '\t') ++body;
        {
            int quoted = 0, comment = 0;
            for (char *p = body; *p; ++p) {
                unsigned char c = (unsigned char)*p;
                if ((c < 32 && c != '\t') || c == 127) {
                    ok = crisp_sdl_source_error(number, "Control byte in source"); break;
                }
                if (!comment && c == '"') quoted = !quoted;
                if (!quoted && !comment && !strncmp(p, "REM", 3) &&
                    (p == body || p[-1] == ' ' || p[-1] == ':')) comment = 1;
                if (!quoted && !comment && c >= 128) {
                    ok = crisp_sdl_source_error(number, "Non-ASCII byte outside string or comment"); break;
                }
                if (!quoted && !comment && c == '\t') *p = ' ';
            }
        }
        if (!ok) break;
        body_length = strlen(body);
        memcpy(input, body, body_length);
        input[body_length] = '\r'; input[body_length + 1] = 0;
        token_length = (size_t)(lexan(input, tokens, 1) - tokens);
        if (token_length + 3 > 255 || used + token_length + 4 >= capacity) {
            ok = crisp_sdl_source_error(number, "Tokenized line or program exceeds capacity"); break;
        }
        destination[used++] = (unsigned char)(token_length + 3);
        destination[used++] = (unsigned char)number;
        destination[used++] = (unsigned char)(number >> 8);
        memcpy(destination + used, tokens, token_length); used += token_length;
    }
    if (ferror(source)) ok = crisp_sdl_source_error(previous, "Error reading source");
    if (capacity) destination[used] = 0;
    fclose(source); return ok;
}
#endif
