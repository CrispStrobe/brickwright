// SPDX-License-Identifier: BSD-3-Clause
// CrispBASIC's C ABI for board hosts. Generated C owns the BASIC program
// and runtime. The host supplies device I/O.
import configuration from './sdk-boards.json' with {type: 'json'};

export const SDK_BOARDS = configuration.boards;

// This source target uses an external nRF51 simulator host. It must not be
// listed as an Arduino SDK build target.
const calliopeMiniV1 = {inputPins: [0, 1, 2, 3], outputPins: [0, 1, 2, 3]};

export function sdkCompilerPlatform(target) {
    const board = target === 'calliope-mini-v1' ? calliopeMiniV1 : SDK_BOARDS[target];
    if (!board) return null;
    const capacity = Math.max(...board.inputPins) + 1;
    const valid = pins => pins.map(pin => `pin == ${pin}`).join(' || ') || '0';
    const pullups = [...board.outputPins, ...(board.extraPullupPins || [])]
        .filter(pin => !(target === 'esp8266' && pin === 16));
    return `
#include <stdarg.h>
/* CrispBASIC host ABI, supplied by the board support. */
${target === 'microbit-v2' ? `#define CB_SDK_MICROBIT_MATRIX 1
extern void crispbasic_microbit_matrix_plot(unsigned x, unsigned y, unsigned brightness);
extern void crispbasic_microbit_matrix_clear(void);
` : ''}extern void crispbasic_sdk_init(void);
extern void crispbasic_sdk_putchar(unsigned char byte);
extern int crispbasic_sdk_getchar(void);
extern void crispbasic_sdk_mode(int pin, int mode, int latch);
extern void crispbasic_sdk_write(int pin, int value);
extern int crispbasic_sdk_read(int pin);
extern unsigned long crispbasic_sdk_millis(void);
extern void crispbasic_sdk_delay(unsigned long milliseconds);
extern void crispbasic_sdk_exit(int status);
static unsigned char cb_sdk_modes[${capacity}], cb_sdk_latches[${capacity}];
static uint32_t cb_sdk_started;
static void cb_platform_pin(int32_t pin) {
    if (!(${valid(board.inputPins)})) cb_fail("pin is unavailable or reserved by the board console");
}
static void cb_platform_init(void) {
    crispbasic_sdk_init();
    memset(cb_sdk_modes, 0, sizeof cb_sdk_modes);
    memset(cb_sdk_latches, 0, sizeof cb_sdk_latches);
    cb_sdk_started = (uint32_t)crispbasic_sdk_millis();
}
static void cb_platform_putchar(unsigned char byte) { crispbasic_sdk_putchar(byte); }
static int cb_platform_getchar(void) { return crispbasic_sdk_getchar(); }
static uint32_t cb_platform_millis(void) { return (uint32_t)crispbasic_sdk_millis() - cb_sdk_started; }
static uint32_t cb_platform_time_cs(void) { return cb_platform_millis() / 10; }
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    cb_platform_pin(pin); cb_platform_check_mode(mode);
    if (mode == 1 && !(${valid(board.outputPins)})) cb_fail("pin is input-only");
    if (mode == 2 && !(${valid(pullups)})) cb_fail("pin does not support an internal pull-up");
    crispbasic_sdk_mode((int)pin, (int)mode, cb_sdk_latches[pin]);
    cb_sdk_modes[pin] = (unsigned char)mode;
}
static void cb_platform_write(int32_t pin, int32_t level) {
    cb_platform_pin(pin); cb_platform_check_level(level);
    if (cb_sdk_modes[pin] != 1) cb_fail("pin is not configured as an output");
    crispbasic_sdk_write((int)pin, (int)level);
    cb_sdk_latches[pin] = (unsigned char)level;
}
static void cb_platform_toggle(int32_t pin) {
    cb_platform_pin(pin);
    if (cb_sdk_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_platform_write(pin, 1 - cb_sdk_latches[pin]);
}
static int32_t cb_platform_read(int32_t pin) { cb_platform_pin(pin); return crispbasic_sdk_read((int)pin) ? 1 : 0; }
static void cb_platform_delay(int32_t milliseconds) {
    if (milliseconds < 0) cb_fail("portable delay must be nonnegative");
    crispbasic_sdk_delay((unsigned long)milliseconds);
}
static int cb_sdk_fprintf(FILE *stream, const char *format, ...) {
    char buffer[192]; int count, i; va_list args;
    (void)stream; va_start(args, format); count = vsnprintf(buffer, sizeof buffer, format, args); va_end(args);
    if (count < 0) return count;
    for (i = 0; i < count && i < (int)sizeof buffer - 1; ++i) crispbasic_sdk_putchar((unsigned char)buffer[i]);
    return count;
}
static int cb_sdk_fputc(int byte, FILE *stream) {
    (void)stream; crispbasic_sdk_putchar((unsigned char)byte); return (unsigned char)byte;
}
static size_t cb_sdk_fwrite(const void *data, size_t size, size_t count, FILE *stream) {
    const unsigned char *bytes = (const unsigned char *)data; size_t i, length;
    (void)stream;
    if (!size || !count || count > SIZE_MAX / size) return 0;
    length = size * count;
    for (i = 0; i < length; ++i) crispbasic_sdk_putchar(bytes[i]);
    return count;
}
#define fprintf cb_sdk_fprintf
#define fputc cb_sdk_fputc
#define fwrite cb_sdk_fwrite
#define exit crispbasic_sdk_exit
#define main crispbasic_sdk_main
`;
}
