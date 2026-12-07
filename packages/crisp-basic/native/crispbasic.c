/* CrispBASIC native batch host, 2026.
 * Runs the pinned BBCSDL interpreter; it does not implement a BASIC dialect.
 * One process owns one interpreter. This trusted local backend is not a sandbox.
 */
#define _GNU_SOURCE
#include <errno.h>
#include <limits.h>
#include <poll.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>
#include "bbccon.h"

#if defined(__APPLE__)
#if !defined(__aarch64__)
#error "CrispBASIC native on macOS requires arm64 (Apple silicon)"
#endif
#include <mach-o/dyld.h>
#elif !defined(__linux__) || !(defined(__x86_64__) || defined(__aarch64__) || defined(__arm__))
#error "CrispBASIC native requires Linux x64, ARM64 or ARMv7 hard-float, or macOS arm64"
#endif
#ifdef __arm__
#if __ARM_ARCH < 7 || !defined(__ARM_PCS_VFP)
#error "The 32-bit ARM port requires ARMv7-A with the hard-float ABI"
#endif
_Static_assert(sizeof(void *) == 4, "ARMv7 requires the 32-bit upstream layout");
#else
_Static_assert(sizeof(void *) == 8, "x64 and ARM64 require the 64-bit upstream layout");
#endif

#define SOURCE_LINE_LIMIT 4096
#define SOURCE_LIMIT (4 * 1024 * 1024)
#define BASIC_LINE_MAX 65279
#include "bundle.h"

extern int entry(void *);
extern char *crisp_lexan_text(char *, char *, unsigned char);
extern void error(int, const char *);
extern unsigned char errnum;
extern intptr_t MaximumRAM;
#ifdef __linux__
extern void *crisp_find_mapping(uintptr_t);
#endif
extern unsigned int GetTicks(void);
extern char *szCmdLine, *szLoadDir, *szLibrary, *szUserDir, *szTempDir;

static int failed = 0, failure_code = 0, failure_line = 0, completed_exit = 0;
static char failure_message[1024];
static int cursor_x = 0, cursor_y = 0, vdu_command = 0, vdu_left = 0, vdu_size = 0;
static unsigned char vdu_args[9];
static int pending_lf = 0;

/* Called only for an unhandled interpreter error, after ON ERROR processing. */
void crisp_runtime_error(int code, const char *message, unsigned short line)
{
    failed = 1;
    failure_code = code;
    failure_line = line;
    snprintf(failure_message, sizeof failure_message, "%s", message ? message : "BASIC error");
}

void crisp_set_exit(int code) { completed_exit = code; }

static void json_string(FILE *stream, const char *value)
{
    fputc('"', stream);
    for (const unsigned char *p = (const unsigned char *) value; *p; ++p) {
        if (*p == '"' || *p == '\\') { fputc('\\', stream); fputc(*p, stream); }
        else if (*p < 32 || *p >= 127) fprintf(stream, "\\u%04x", *p);
        else fputc(*p, stream);
    }
    fputc('"', stream);
}

static FILE *protocol(void)
{
    /* dup keeps each event independent from the lifetime of descriptor 3. */
    int fd = dup(3);
    return fd < 0 ? NULL : fdopen(fd, "w");
}

static void input_event(const char *method)
{
    FILE *stream = protocol();
    if (!stream) return;
    fprintf(stream, "{\"type\":\"input\",\"version\":1,\"method\":\"%s\"}\n", method);
    fclose(stream);
}

static void result_event(void)
{
    FILE *stream = protocol();
    if (!stream) return;
    fprintf(stream, "{\"type\":\"result\",\"version\":1,\"status\":\"%s\",\"exitCode\":%d",
            failed ? "error" : "completed", failed ? 1 : (completed_exit & 255));
    if (failed) {
        fprintf(stream, ",\"error\":{\"code\":%d,\"message\":", failure_code);
        json_string(stream, failure_message);
        fprintf(stream, ",\"basicLine\":%d}", failure_line);
    }
    fputs("}\n", stream);
    fclose(stream);
}

/* The upstream console translates VDU to ANSI. CrispBASIC streams the original
 * bytes for a host renderer, retaining basic text cursor queries locally. */
void oswrch(unsigned char byte)
{
    if (fwrite(&byte, 1, 1, stdout) != 1) error(189, "Output stream closed");
    if (vdu_left) {
        vdu_args[vdu_size - vdu_left--] = byte;
        if (!vdu_left) {
            if (vdu_command == 22) { modeno = vdu_args[0]; cursor_x = cursor_y = 0; }
            if (vdu_command == 31) { cursor_x = vdu_args[0]; cursor_y = vdu_args[1]; }
        }
        return;
    }
    if (byte >= 32) { if (byte != 127) cursor_x++; return; }
    static const unsigned char lengths[32] = {
        0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,5,0,0,1,9,8,5,0,1,4,4,0,2
    };
    vdu_command = byte;
    vdu_left = vdu_size = lengths[byte];
    switch (byte) {
    case 8: if (cursor_x) cursor_x--; break;
    case 9: cursor_x++; break;
    case 10: cursor_y++; break;
    case 11: if (cursor_y) cursor_y--; break;
    case 12: case 30: cursor_x = cursor_y = 0; break;
    case 13: cursor_x = 0; break;
    }
}

void getcsr(int *x, int *y)
{
    if (x) *x = cursor_x;
    if (y) *y = cursor_y;
}

static int read_input(void)
{
    int c = fgetc(stdin);
    if (pending_lf) {
        pending_lf = 0;
        if (c == '\n') c = fgetc(stdin);
    }
    if (c == EOF) error(254, ferror(stdin) ? "Input stream failed" : "End of input");
    return c;
}

void osline(char *buffer)
{
    input_event("line");
    size_t length = 0;
    for (;;) {
        int c = read_input();
        if (c == '\r' || c == '\n') {
            pending_lf = c == '\r';
            buffer[length] = '\r';
            return;
        }
        if (length >= 255) error(19, "Input line too long");
        if (c == 0) error(254, "NUL is not supported in line input");
        buffer[length++] = (char) c;
    }
}

unsigned char osrdch(void)
{
    input_event("key");
    return (unsigned char) read_input();
}

int oskey(int wait)
{
    if (wait < 0) return wait == -256 ? 's' : 0;
    unsigned int start = GetTicks();
    unsigned int timeout = wait > INT_MAX / 10 ? INT_MAX : (unsigned int)wait * 10;
    for (;;) {
        unsigned int elapsed = GetTicks() - start;
        int remaining = elapsed < timeout ? (int)(timeout - elapsed) : 0;
        struct pollfd pfd = { STDIN_FILENO, POLLIN, 0 };
        int available = poll(&pfd, 1, remaining);
        if (available < 0 && errno == EINTR) continue;
        if (available < 0) error(254, "Input stream failed");
        if (!available) return -1;
        int c = fgetc(stdin);
        if (c == EOF) {
            if (ferror(stdin)) error(254, "Input stream failed");
            return -1; /* INKEY is a query; a closed stream has no key. */
        }
        if (pending_lf) {
            pending_lf = 0;
            if (c == '\n') continue; /* Repoll within the original deadline. */
        }
        return c;
    }
}

/* Sound is advertised as unsupported. Do not silently accept a no-op. */
void sound(short channel, signed char amplitude, unsigned char pitch, unsigned char duration)
{
    (void)channel; (void)amplitude; (void)pitch; (void)duration;
    error(255, "SOUND is not available in the CrispBASIC native backend");
}

void envel(signed char *parameters)
{
    (void)parameters;
    error(255, "ENVELOPE is not available in the CrispBASIC native backend");
}

static int source_error(int code, const char *message, unsigned short line)
{
    crisp_runtime_error(code, message, line);
    return 0;
}

/* Loading through the actual upstream tokenizer preserves BBCSDL semantics.
 * The JS frontend supplies explicit, increasing line numbers and Latin-1. */
static int load_source_stream(FILE *source)
{
    char *line = NULL;
    size_t capacity = 0, total = 0;
    unsigned int previous = 0;
    unsigned char *destination = progRAM;
    ssize_t length;
    int ok = 1;
    while ((length = getline(&line, &capacity, source)) >= 0) {
        total += (size_t) length;
        if (total > SOURCE_LIMIT) { ok = source_error(0, "Source exceeds 4 MiB limit", 0); break; }
        while (length && (line[length - 1] == '\n' || line[length - 1] == '\r')) --length;
        if (!length) continue;
        if (length > SOURCE_LINE_LIMIT) { ok = source_error(19, "Source line exceeds 4096 bytes", 0); break; }
        if (memchr(line, 0, (size_t)length)) { ok = source_error(16, "NUL in BASIC source", 0); break; }
        line[length] = 0;
        char *body;
        errno = 0;
        unsigned long number = strtoul(line, &body, 10);
        if (errno || body == line || number == 0 || number > BASIC_LINE_MAX || number <= previous) {
            ok = source_error(41, "Source must have increasing line numbers in 1..65279", 0); break;
        }
        previous = (unsigned int)number;
        while (*body == ' ' || *body == '\t') ++body;
        for (char *p = body; *p; ++p) {
            unsigned char c = (unsigned char)*p;
            if ((c < 32 && c != '\t') || c == 127) {
                ok = source_error(16, "Control byte in BASIC source", (unsigned short)number); break;
            }
        }
        if (!ok) break;
        char input[SOURCE_LINE_LIMIT + 2];
        char tokenized[4 * SOURCE_LINE_LIMIT + 16];
        size_t body_length = strlen(body);
        memcpy(input, body, body_length);
        input[body_length] = '\r'; input[body_length + 1] = 0;
        char *token_end = crisp_lexan_text(input, tokenized, 1);
        if (!token_end) {
            ok = source_error(16, "Non-ASCII byte outside a string, DATA, REM or star command", (unsigned short)number); break;
        }
        size_t token_length = (size_t)(token_end - tokenized);
        if (token_length + 3 > 255) {
            ok = source_error(19, "Tokenized BASIC line exceeds 255 bytes", (unsigned short)number); break;
        }
        if (destination + token_length + 4 >= (unsigned char *)userTOP) {
            ok = source_error(0, "No room for BASIC program", (unsigned short)number); break;
        }
        *destination++ = (unsigned char)(token_length + 3);
        *destination++ = (unsigned char)number;
        *destination++ = (unsigned char)(number >> 8);
        memcpy(destination, tokenized, token_length);
        destination += token_length;
    }
    if (ferror(source)) ok = source_error(189, "Failed reading BASIC source", 0);
    *destination = 0;
    free(line);
    fclose(source);
    return ok;
}

static void set_dir_from_env(char *dest, const char *env_name)
{
    const char *val = getenv(env_name);
    if (val && *val) {
        size_t len = strlen(val);
        int needs_slash = val[len - 1] != '/';
        if (len + (size_t)needs_slash < 0x100) {
            memcpy(dest, val, len);
            if (needs_slash) dest[len++] = '/';
            dest[len] = 0;
            return;
        }
    }
    strcpy(dest, "./");
}

/* BBCSDL puts installed modules above the initial HIMEM, inside the same
 * virtual reservation. Keep that initial BASIC workspace size independent
 * of the total address space the host managed to reserve. */
static void *map_basic_memory(size_t bytes)
{
#ifdef __APPLE__
    /* Apple silicon may refuse RWX without MAP_JIT. */
    void *memory = mmap(NULL, bytes, PROT_READ | PROT_WRITE | PROT_EXEC, MAP_PRIVATE | MAP_ANON, -1, 0);
    if (memory == MAP_FAILED)
        memory = mmap(NULL, bytes, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANON, -1, 0);
    return memory;
#else
    void *base = crisp_find_mapping(bytes);
    return base ? mmap(base, bytes, PROT_READ | PROT_WRITE | PROT_EXEC,
                       MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE | MAP_NORESERVE, -1, 0) : MAP_FAILED;
#endif
}

int crisp_room_above_himem(const void *start, uint64_t bytes)
{
    uintptr_t base = (uintptr_t)userRAM, address = (uintptr_t)start;
    if (address < base || address - base > (uintptr_t)MaximumRAM) return 0;
    return bytes <= (uintptr_t)MaximumRAM - (address - base);
}

int main(int argc, char **argv)
{
    char *embedded_source = NULL, *bundle_metadata = NULL;
    size_t embedded_length = 0;
    int bundled = crisp_bundle_read(&embedded_source, &embedded_length, &bundle_metadata);
    if (bundled < 0) {
        fprintf(stderr, "CrispBASIC: invalid embedded program\n");
        return 1;
    }
    if (bundled && argc == 2 && strcmp(argv[1], "--bundle-info") == 0) {
        puts(bundle_metadata);
        free(embedded_source); free(bundle_metadata);
        return 0;
    }
    if ((!bundled && argc != 2) || (bundled && argc != 1)) {
        if (bundled) fprintf(stderr, "Usage: %s [--bundle-info]\n", argv[0]);
        else
        fprintf(stderr, "Usage: crispbasic-native numbered-program.bas\n");
        free(embedded_source); free(bundle_metadata);
        return 2;
    }
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stdin, NULL, _IONBF, 0);
    /* Isolated local native backend, including upstream's native SYS/CALL.
     * A future WASM backend will use a separate restricted host implementation. */
    for (MaximumRAM = MAXIMUM_RAM; MaximumRAM >= (MINIMUM_RAM); MaximumRAM /= 2) {
        userRAM = map_basic_memory((size_t)MaximumRAM);
        if (userRAM != MAP_FAILED) break;
    }
    if (userRAM == MAP_FAILED) {
        userRAM = NULL;
        source_error(0, "Cannot allocate interpreter memory", 0);
        result_event();
        return 1;
    }
    userTOP = (char *)userRAM + (MaximumRAM < (DEFAULT_RAM) ? MaximumRAM : (DEFAULT_RAM));
    progRAM = (char *)userRAM + PAGE_OFFSET;
    szCmdLine = (char *)progRAM - 0x100;
    szTempDir = szCmdLine - 0x100;
    szUserDir = szTempDir - 0x100;
    szLibrary = szUserDir - 0x100;
    szLoadDir = szLibrary - 0x100;
    set_dir_from_env(szLoadDir, "CRISPBASIC_LOAD_DIR");
    set_dir_from_env(szLibrary, "CRISPBASIC_LIB_DIR");
    strcpy(szUserDir, "./"); strcpy(szTempDir, "./");
    *szCmdLine = 0;
#ifdef __APPLE__
    platform = 0x42; /* MacOS (2), as upstream; bit 6 denotes 64-bit. */
#else
    platform = sizeof(void *) == 8 ? 0x41 : 1; /* Linux; upstream bit 6 denotes 64-bit. */
#endif
    liston = 0x30;
    /* macOS fmemopen refuses a zero-length buffer; an empty bundle is still valid. */
    FILE *source = !bundled ? fopen(argv[1], "rb") : embedded_length ?
        fmemopen(embedded_source, embedded_length, "rb") : fopen("/dev/null", "rb");
    int loaded = source ? load_source_stream(source) : source_error(214, "Cannot open BASIC source", 0);
    free(embedded_source); free(bundle_metadata);
    if (loaded) {
        flags = 0;
        (void)entry((void *)-1);
    }
    result_event();
    if (bundled && failed) fprintf(stderr, "CrispBASIC: line %d: %s (error %d)\n",
                                  failure_line, failure_message, failure_code);
    munmap(userRAM, (size_t)MaximumRAM);
    return failed ? 1 : (completed_exit & 255);
}
