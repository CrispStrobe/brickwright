// SPDX-License-Identifier: BSD-3-Clause
// Original platform adapters for the clean-room C99 compiler. No interpreter
// implementation or proprietary compiler code is used here.
import {extendedCompilerPlatform} from './extended-platforms.mjs';
import {sdkCompilerPlatform} from './sdk-platform.mjs';
import {freestandingCompilerPlatform, isLinuxCrossTarget} from './freestanding-platforms.mjs';
import {nativeAppPlatform} from './app-host.mjs';
const common = String.raw`
/* CrispBASIC compiled platform ABI. cb_fail is supplied by the C runtime. */
/* Keep fixed diagnostics in flash on AVR. Trapping builds keep RAM
 * strings for BBC BASIC error classification and REPORT$. */
#if defined(__AVR__) && !defined(CB_HAS_ERROR_TRAPPING)
#include <avr/pgmspace.h>
static void cb_fail_flash(PGM_P message);
#define cb_fail_literal(message) cb_fail_flash(PSTR(message))
#else
#define cb_fail_literal(message) cb_fail(message)
#endif
static void cb_platform_check_mode(int32_t mode) {
    if (mode < 0 || mode > 2) cb_fail("pin mode must be input, output or input-pullup");
}
static void cb_platform_check_level(int32_t level) {
    if (level != 0 && level != 1) cb_fail_literal("digital level must be 0 or 1");
}
`;

const nativeEventNotification = String.raw`
#if defined(CB_HAS_EVENTS) && (defined(_WIN32) || defined(__linux__) || defined(__APPLE__))
#ifndef _WIN32
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#endif
#define CB_NATIVE_EVENT_NOTIFICATION 1
/* -1 selects the normal request-based event checks for other providers. */
static int cb_platform_event_pending(void) {
    static const volatile unsigned char *pending;
    static int initialized;
    if (!initialized) {
        initialized = 1;
#ifdef _WIN32
        const wchar_t *path = _wgetenv(L"CRISPBASIC_GFX_EVENT_FILE");
        if (path && *path) {
            LARGE_INTEGER size;
            HANDLE fd = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE,
                NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
            if (fd != INVALID_HANDLE_VALUE) {
                if (GetFileSizeEx(fd, &size) && size.QuadPart == 1) {
                    HANDLE mapping = CreateFileMappingW(fd, NULL, PAGE_READONLY, 0, 0, NULL);
                    if (mapping) {
                        pending = MapViewOfFile(mapping, FILE_MAP_READ, 0, 0, 1);
                        CloseHandle(mapping);
                    }
                }
                CloseHandle(fd);
            }
            if (!pending) cb_fail("cannot map native graphics event notification");
        }
#else
        const char *path = getenv("CRISPBASIC_GFX_EVENT_FILE");
        if (path && *path) {
            struct stat info;
            int fd = open(path, O_RDONLY);
            void *mapping = MAP_FAILED;
            if (fd >= 0) {
                if (fstat(fd, &info) == 0 && S_ISREG(info.st_mode) && info.st_size == 1)
                    mapping = mmap(NULL, 1, PROT_READ, MAP_SHARED, fd, 0);
                close(fd);
            }
            if (mapping == MAP_FAILED) cb_fail("cannot map native graphics event notification");
            pending = mapping;
        }
#endif
    }
    return pending ? *pending != 0 : -1;
}
#endif
`;

const native = (graphicsEvents = false) => String.raw`
#ifdef _WIN32
/* Keep BASIC's byte streams independent of the Windows text translation.
 * TIME is elapsed centiseconds; GetTickCount64 is not a wall clock. */
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0600
#endif
#include <windows.h>
#include <fcntl.h>
#include <io.h>
#else
#include <sys/time.h>
#endif
#ifdef CB_GRAPHICS_HOST
static uint64_t cb_gfx_output_count;
#endif
static unsigned char cb_pin_modes[256], cb_pin_latches[256];
static uint32_t cb_virtual_ms;
#ifdef _WIN32
static ULONGLONG cb_started_ms;
#else
static struct timeval cb_started_at;
#endif
static FILE *cb_trace_file;
static unsigned long cb_trace_sequence;
static void cb_platform_pin(int32_t pin) {
    if (pin < 0 || pin >= 256) cb_fail("unknown logical pin (expected 0..255)");
}
static void cb_platform_init(void) {
    const char *trace = getenv("CRISPBASIC_TRACE");
    memset(cb_pin_modes, 0, sizeof cb_pin_modes);
    memset(cb_pin_latches, 0, sizeof cb_pin_latches);
    cb_virtual_ms = 0;
    cb_trace_sequence = 0;
#ifdef _WIN32
    if (_setmode(_fileno(stdin), _O_BINARY) == -1 ||
        _setmode(_fileno(stdout), _O_BINARY) == -1 ||
        _setmode(_fileno(stderr), _O_BINARY) == -1)
        cb_fail("cannot select binary standard streams");
    cb_started_ms = GetTickCount64();
#else
    if (gettimeofday(&cb_started_at, NULL)) cb_fail("cannot read host clock");
#endif
    if (trace && *trace) {
        cb_trace_file = fopen(trace, "wb");
        if (!cb_trace_file) cb_fail("cannot open CRISPBASIC_TRACE output");
    }
}
static void cb_platform_putchar(unsigned char byte) {
#if defined(CB_GRAPHICS_HOST) && defined(CRISPBASIC_SDL_IN_PROCESS)
    extern void crispbasic_sdl_vdu(unsigned char);
    crispbasic_sdl_vdu(byte);
#elif defined(CB_GRAPHICS_HOST) && defined(CRISPBASIC_SDL_IN_PROCESS_PROBE)
    extern void crispbasic_sdl_probe_vdu(unsigned char);
    crispbasic_sdl_probe_vdu(byte);
#else
#ifdef CB_GRAPHICS_HOST
    if (cb_gfx_output_count == UINT64_MAX) cb_fail("native graphics output counter overflow");
#endif
    if (fputc(byte, stdout) == EOF) cb_fail("cannot write standard output");
#ifdef CB_GRAPHICS_HOST
    ++cb_gfx_output_count;
#endif
#endif
}
static int cb_platform_getchar(void) {
    fflush(stdout);
    return fgetc(stdin);
}
static uint32_t cb_platform_millis(void) { return cb_virtual_ms; }
static uint32_t cb_platform_time_cs(void) {
#ifdef _WIN32
    return (uint32_t)((GetTickCount64() - cb_started_ms) / 10);
#else
    struct timeval now;
    int64_t us;
    if (gettimeofday(&now, NULL)) cb_fail("cannot read host clock");
    us = (int64_t)(now.tv_sec - cb_started_at.tv_sec) * 1000000 + now.tv_usec - cb_started_at.tv_usec;
    return (uint32_t)(us > 0 ? us / 10000 : 0);
#endif
}
static void cb_platform_trace_pin(const char *type, int32_t pin, int32_t value) {
    if (!cb_trace_file) return;
    fprintf(cb_trace_file, "{\"sequence\":%lu,\"atMs\":%lu,\"type\":\"%s\",\"pin\":%ld,\"value\":%ld}\n",
        ++cb_trace_sequence, (unsigned long)cb_virtual_ms, type, (long)pin, (long)value);
    if (fflush(cb_trace_file)) cb_fail("cannot write pin trace");
}
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    static const char *const names[] = {"input", "output", "input-pullup"};
    cb_platform_pin(pin); cb_platform_check_mode(mode);
    cb_pin_modes[pin] = (unsigned char)mode;
    if (cb_trace_file) {
        fprintf(cb_trace_file, "{\"sequence\":%lu,\"atMs\":%lu,\"type\":\"pin-mode\",\"pin\":%ld,\"mode\":\"%s\"}\n",
            ++cb_trace_sequence, (unsigned long)cb_virtual_ms, (long)pin, names[mode]);
        if (fflush(cb_trace_file)) cb_fail("cannot write pin trace");
    }
}
static void cb_platform_write(int32_t pin, int32_t value) {
    cb_platform_pin(pin); cb_platform_check_level(value);
    if (cb_pin_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_pin_latches[pin] = (unsigned char)value;
    cb_platform_trace_pin("digital-write", pin, value);
}
static void cb_platform_toggle(int32_t pin) {
    cb_platform_pin(pin);
    if (cb_pin_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_pin_latches[pin] ^= 1;
    cb_platform_trace_pin("digital-toggle", pin, cb_pin_latches[pin]);
}
static int32_t cb_platform_read(int32_t pin) {
    int32_t value;
    cb_platform_pin(pin);
    if (cb_pin_modes[pin] == 0) cb_fail("floating input has no stimulus or pull-up");
    value = cb_pin_modes[pin] == 1 ? cb_pin_latches[pin] : 1;
    cb_platform_trace_pin("digital-read", pin, value);
    return value;
}
static void cb_platform_delay(int32_t milliseconds) {
    uint32_t from = cb_virtual_ms;
    if (milliseconds < 0 || (uint32_t)milliseconds > INT32_MAX - cb_virtual_ms)
        cb_fail("portable delay exceeds integer-millisecond range");
    cb_virtual_ms += (uint32_t)milliseconds;
    if (cb_trace_file) {
        fprintf(cb_trace_file, "{\"sequence\":%lu,\"atMs\":%lu,\"type\":\"delay\",\"fromMs\":%lu,\"milliseconds\":%ld}\n",
            ++cb_trace_sequence, (unsigned long)cb_virtual_ms, (unsigned long)from, (long)milliseconds);
        if (fflush(cb_trace_file)) cb_fail("cannot write pin trace");
    }
}
#ifdef CB_GRAPHICS_HOST
#if defined(CRISPBASIC_SDL_IN_PROCESS)
static int32_t cb_platform_graphics_call(int32_t operation, const int32_t *args, int32_t arg_count,
        int32_t *results, int32_t result_count) {
    extern int32_t crispbasic_sdl_request(int32_t, const int32_t *, int32_t, int32_t *, int32_t);
    const int32_t status = crispbasic_sdl_request(operation, args, arg_count, results, result_count);
    if (status < 0) cb_fail("in-process SDL request failed");
    return status;
}
#elif defined(CRISPBASIC_SDL_IN_PROCESS_PROBE)
static int32_t cb_platform_graphics_call(int32_t operation, const int32_t *args, int32_t arg_count,
        int32_t *results, int32_t result_count) {
    extern int32_t crispbasic_sdl_probe_request(int32_t, const int32_t *, int32_t, int32_t *, int32_t);
    const int32_t status = crispbasic_sdl_probe_request(operation, args, arg_count, results, result_count);
    if (status < 0) cb_fail("operation is outside the in-process SDL menu probe");
    return status;
}
#else
#include <errno.h>
#ifdef _WIN32
#define cb_gfx_read _read
#define cb_gfx_write _write
typedef int cb_gfx_io_count;
#else
#include <unistd.h>
#include <signal.h>
#define cb_gfx_read read
#define cb_gfx_write write
typedef ssize_t cb_gfx_io_count;
#endif
${graphicsEvents ? nativeEventNotification : ''}
static int cb_gfx_req_fd = -1, cb_gfx_res_fd = -1, cb_gfx_fd_init = 0;
static int cb_gfx_parse_fd(const char *name) {
    const char *raw = getenv(name);
    char *end = NULL;
    long fd;
    if (!raw || !*raw) return -1;
    fd = strtol(raw, &end, 10);
    if (!end || *end || fd < 3 || fd > 1024) return -1;
    return (int)fd;
}
static int cb_gfx_write_all(int fd, const unsigned char *buf, size_t len) {
    size_t off = 0;
    while (off < len) {
        cb_gfx_io_count n = cb_gfx_write(fd, buf + off, (unsigned int)(len - off));
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) return 0;
        off += (size_t)n;
    }
    return 1;
}
static int cb_gfx_read_all(int fd, unsigned char *buf, size_t len) {
    size_t off = 0;
    while (off < len) {
        cb_gfx_io_count n = cb_gfx_read(fd, buf + off, (unsigned int)(len - off));
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) return 0;
        off += (size_t)n;
    }
    return 1;
}
static void cb_gfx_put_i32(unsigned char *dst, int32_t value) {
    uint32_t u = (uint32_t)value;
    dst[0] = (unsigned char)(u & 255u);
    dst[1] = (unsigned char)((u >> 8) & 255u);
    dst[2] = (unsigned char)((u >> 16) & 255u);
    dst[3] = (unsigned char)((u >> 24) & 255u);
}
static int32_t cb_gfx_get_i32(const unsigned char *src) {
    uint32_t u = (uint32_t)src[0] | ((uint32_t)src[1] << 8) | ((uint32_t)src[2] << 16) | ((uint32_t)src[3] << 24);
    return (int32_t)u;
}
static int32_t cb_platform_graphics_call(int32_t operation, const int32_t *args, int32_t arg_count, int32_t *results, int32_t result_count) {
    unsigned char hdr[28], rhdr[12];
    int32_t payload_bytes, status, rcount, i;
    if (fflush(stdout) == EOF) cb_fail("cannot flush standard output before graphics request");
    if (!cb_gfx_fd_init) {
        cb_gfx_req_fd = cb_gfx_parse_fd("CRISPBASIC_GFX_REQ_FD");
        cb_gfx_res_fd = cb_gfx_parse_fd("CRISPBASIC_GFX_RES_FD");
        if (cb_gfx_req_fd < 0 || cb_gfx_res_fd < 0 || cb_gfx_req_fd == cb_gfx_res_fd)
            cb_fail("native graphics host pipe is not connected");
#ifdef _WIN32
        if (_setmode(cb_gfx_req_fd, _O_BINARY) < 0 || _setmode(cb_gfx_res_fd, _O_BINARY) < 0)
            cb_fail("cannot select binary graphics pipes");
        if (!SetHandleInformation((HANDLE)_get_osfhandle(cb_gfx_req_fd), HANDLE_FLAG_INHERIT, 0) ||
            !SetHandleInformation((HANDLE)_get_osfhandle(cb_gfx_res_fd), HANDLE_FLAG_INHERIT, 0))
            cb_fail("cannot protect native graphics pipe handles");
#else
        if (signal(SIGPIPE, SIG_IGN) == SIG_ERR) cb_fail("cannot configure native graphics pipe errors");
#endif
        cb_gfx_fd_init = 1;
    }
    /* Renderer memory (51) and wide host text (54) return 16 words. */
    if (arg_count < 0 || result_count < 0 || result_count > (operation == 51 || operation == 54 ? 16 : 4))
        cb_fail("invalid graphics request arity");
    /* Byte payloads: WIDTH 16, KEY 20, SYS 22, OS command 40, directory 42, CHAIN 80,
     * renderer memory write 52. */
    if (operation == 16 || operation == 20 || operation == 22 || operation == 40 || operation == 42 || operation == 52 || operation == 80) {
        if (arg_count > (operation == 20 ? 1024 : operation == 42 ? 4096 : operation == 52 ? 4104 : 65536)) cb_fail("graphics byte payload exceeds its host limit");
        payload_bytes = arg_count;
    } else {
        if (arg_count > 14) cb_fail("invalid graphics request argument count");
        payload_bytes = arg_count * 4;
    }
    cb_gfx_put_i32(hdr + 0, 0x32474243); /* CBG2: includes stdout watermark */
    cb_gfx_put_i32(hdr + 4, operation);
    cb_gfx_put_i32(hdr + 8, arg_count);
    cb_gfx_put_i32(hdr + 12, result_count);
    cb_gfx_put_i32(hdr + 16, payload_bytes);
    cb_gfx_put_i32(hdr + 20, (int32_t)(uint32_t)cb_gfx_output_count);
    cb_gfx_put_i32(hdr + 24, (int32_t)(uint32_t)(cb_gfx_output_count >> 32));
    if (!cb_gfx_write_all(cb_gfx_req_fd, hdr, sizeof hdr))
        cb_fail("graphics host pipe write failed");
    if (payload_bytes > 0) {
        if (operation == 16 || operation == 20 || operation == 22 || operation == 40 || operation == 42 || operation == 52 || operation == 80) {
            if (!cb_gfx_write_all(cb_gfx_req_fd, (const unsigned char *)(const void *)args, (size_t)payload_bytes))
                cb_fail("graphics host pipe payload write failed");
        } else {
            unsigned char abuf[56];
            for (i = 0; i < arg_count; i++) cb_gfx_put_i32(abuf + i * 4, args[i]);
            if (!cb_gfx_write_all(cb_gfx_req_fd, abuf, (size_t)payload_bytes))
                cb_fail("graphics host pipe argument write failed");
        }
    }
    if (!cb_gfx_read_all(cb_gfx_res_fd, rhdr, 12))
        cb_fail("graphics host pipe response failed");
    if (cb_gfx_get_i32(rhdr + 0) != 0x32524243)
        cb_fail("graphics host pipe protocol mismatch");
    status = cb_gfx_get_i32(rhdr + 4);
    rcount = cb_gfx_get_i32(rhdr + 8);
    /* 17: the host reported Escape (revision 4); no results follow. */
    if (status == 17 && rcount == 0) return 17;
    if (status != 0) cb_fail("graphics host request failed");
    if (rcount != result_count) cb_fail("graphics host result count mismatch");
    if (result_count > 0) {
        unsigned char rbuf[64];
        if (!cb_gfx_read_all(cb_gfx_res_fd, rbuf, (size_t)(result_count * 4)))
            cb_fail("graphics host result read failed");
        for (i = 0; i < result_count; i++) results[i] = cb_gfx_get_i32(rbuf + i * 4);
    }
    return 0;
}
#endif /* native graphics pipes */
#endif /* CB_GRAPHICS_HOST */
`;

const pico = String.raw`
#include "pico/stdlib.h"
#include "hardware/gpio.h"
static unsigned char cb_pin_modes[29], cb_pin_latches[29];
static uint32_t cb_pico_started;
static void cb_platform_pin(int32_t pin) {
    if (pin < 0 || pin > 28 || pin == 23 || pin == 24)
        cb_fail("pin is not exposed by the Raspberry Pi Pico profile");
}
static void cb_platform_init(void) {
    stdio_init_all();
    cb_pico_started = to_ms_since_boot(get_absolute_time());
}
static void cb_platform_putchar(unsigned char byte) { putchar_raw(byte); }
static int cb_platform_getchar(void) { return getchar(); }
static uint32_t cb_platform_millis(void) {
    return to_ms_since_boot(get_absolute_time()) - cb_pico_started;
}
static uint32_t cb_platform_time_cs(void) { return cb_platform_millis() / 10; }
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    cb_platform_pin(pin); cb_platform_check_mode(mode);
    gpio_init((uint)pin);
    gpio_put((uint)pin, cb_pin_latches[pin]);
    gpio_set_dir((uint)pin, mode == 1 ? GPIO_OUT : GPIO_IN);
    if (mode == 2) gpio_pull_up((uint)pin); else gpio_disable_pulls((uint)pin);
    cb_pin_modes[pin] = (unsigned char)mode;
}
static void cb_platform_write(int32_t pin, int32_t value) {
    cb_platform_pin(pin); cb_platform_check_level(value);
    if (cb_pin_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_pin_latches[pin] = (unsigned char)value;
    gpio_put((uint)pin, value);
}
static void cb_platform_toggle(int32_t pin) {
    cb_platform_pin(pin);
    if (cb_pin_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_pin_latches[pin] ^= 1;
    gpio_put((uint)pin, cb_pin_latches[pin]);
}
static int32_t cb_platform_read(int32_t pin) { cb_platform_pin(pin); return gpio_get((uint)pin) ? 1 : 0; }
static void cb_platform_delay(int32_t milliseconds) {
    if (milliseconds < 0) cb_fail("portable delay must be nonnegative");
    sleep_ms((uint32_t)milliseconds);
}
`;

const avr = String.raw`
#if !defined(__WITH_LIBF7_LIBGCC__) || !defined(__WITH_LIBF7_MATH_SYMBOLS__)
#error "CrispBASIC AVR binary64 target requires GCC libf7 arithmetic and math symbols"
#endif
#include <avr/io.h>
#include <avr/interrupt.h>
#include <util/atomic.h>
#ifndef F_CPU
#define F_CPU 16000000UL
#endif
/* Uno resources: UART0 at 9600 baud, Timer0 CTC at 1 kHz, digital GPIO only. */
static volatile uint32_t cb_avr_ms;
static unsigned char cb_pin_modes[20], cb_pin_latches[20];
ISR(TIMER0_COMPA_vect) { ++cb_avr_ms; }
static void cb_platform_pin(int32_t pin) {
    if (pin < 0 || pin >= 20) cb_fail_literal("Arduino Uno pin must be D0..D13 or A0..A5 (14..19)");
}
static volatile uint8_t *cb_avr_port(int32_t pin) { return pin < 8 ? &PORTD : pin < 14 ? &PORTB : &PORTC; }
static volatile uint8_t *cb_avr_ddr(int32_t pin) { return pin < 8 ? &DDRD : pin < 14 ? &DDRB : &DDRC; }
static volatile uint8_t *cb_avr_input(int32_t pin) { return pin < 8 ? &PIND : pin < 14 ? &PINB : &PINC; }
static uint8_t cb_avr_mask(int32_t pin) { return (uint8_t)(1u << (pin < 8 ? pin : pin < 14 ? pin - 8 : pin - 14)); }
static void cb_platform_putchar(unsigned char byte) {
    while (!(UCSR0A & _BV(UDRE0))) { }
    UDR0 = byte;
}
static int cb_platform_getchar(void) {
    while (!(UCSR0A & _BV(RXC0))) { }
    return UDR0;
}
static int cb_avr_stdio_put(char c, FILE *stream) { (void)stream; cb_platform_putchar((unsigned char)c); return 0; }
static int cb_avr_stdio_get(FILE *stream) { (void)stream; return cb_platform_getchar(); }
static FILE cb_avr_stdio = FDEV_SETUP_STREAM(cb_avr_stdio_put, cb_avr_stdio_get, _FDEV_SETUP_RW);
static void cb_platform_init(void) {
    uint16_t baud = (uint16_t)(F_CPU / 16UL / 9600UL - 1);
    UBRR0H = (uint8_t)(baud >> 8); UBRR0L = (uint8_t)baud;
    UCSR0A = 0; UCSR0B = _BV(RXEN0) | _BV(TXEN0); UCSR0C = _BV(UCSZ01) | _BV(UCSZ00);
    stdin = stdout = stderr = &cb_avr_stdio;
    cb_avr_ms = 0;
    TCCR0A = _BV(WGM01); TCCR0B = _BV(CS01) | _BV(CS00);
    TCNT0 = 0; OCR0A = (uint8_t)(F_CPU / 64UL / 1000UL - 1); TIMSK0 = _BV(OCIE0A);
    sei();
}
static uint32_t cb_platform_millis(void) {
    uint32_t now;
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) { now = cb_avr_ms; }
    return now;
}
static uint32_t cb_platform_time_cs(void) { return cb_platform_millis() / 10; }
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    uint8_t mask; volatile uint8_t *port, *ddr;
    cb_platform_pin(pin); cb_platform_check_mode(mode);
    mask = cb_avr_mask(pin); port = cb_avr_port(pin); ddr = cb_avr_ddr(pin);
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
        *ddr &= (uint8_t)~mask;
        if ((mode == 1 && cb_pin_latches[pin]) || mode == 2) *port |= mask;
        else *port &= (uint8_t)~mask;
        if (mode == 1) *ddr |= mask;
    }
    cb_pin_modes[pin] = (unsigned char)mode;
}
static void cb_platform_write(int32_t pin, int32_t value) {
    uint8_t mask; volatile uint8_t *port;
    cb_platform_pin(pin); cb_platform_check_level(value);
    if (cb_pin_modes[pin] != 1) cb_fail_literal("pin is not configured as an output");
    mask = cb_avr_mask(pin); port = cb_avr_port(pin);
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
        if (value) *port |= mask; else *port &= (uint8_t)~mask;
    }
    cb_pin_latches[pin] = (unsigned char)value;
}
static void cb_platform_toggle(int32_t pin) {
    cb_platform_pin(pin);
    if (cb_pin_modes[pin] != 1) cb_fail_literal("pin is not configured as an output");
    cb_platform_write(pin, 1 - cb_pin_latches[pin]);
}
static int32_t cb_platform_read(int32_t pin) {
    cb_platform_pin(pin); return (*cb_avr_input(pin) & cb_avr_mask(pin)) ? 1 : 0;
}
static void cb_platform_delay(int32_t milliseconds) {
    uint32_t start;
    if (milliseconds < 0) cb_fail_literal("portable delay must be nonnegative");
    start = cb_platform_millis();
    while ((uint32_t)(cb_platform_millis() - start) < (uint32_t)milliseconds) { }
}
`;

/** Return an original C99 platform adapter for embedding in the generated C.
 * Native pins are a deterministic logical reference, never physical GPIO.
 * Firmware adapters require their real SDK/toolchain; there is no host fallback.
 */
export function compilerPlatform(target = 'native', {graphicsEvents = false, nativeApp = false} = {}) {
    if (nativeApp) {
        if (target !== 'native') throw new TypeError('The direct application host requires the native target');
        return common + nativeAppPlatform;
    }
    if (target === 'native') return common + native(graphicsEvents);
    if (isLinuxCrossTarget(target)) return common + native();
    if (target === 'pico') return common + pico;
    if (target === 'arduino-uno') return common + avr;
    const extended = extendedCompilerPlatform(target, {avr, native: native()});
    if (extended !== null) return common + extended;
    const sdk = sdkCompilerPlatform(target);
    if (sdk !== null) return common + sdk;
    const freestanding = freestandingCompilerPlatform(target);
    if (freestanding !== null) return common + freestanding;
    throw new TypeError(`Unknown compiler platform ${JSON.stringify(target)}`);
}
