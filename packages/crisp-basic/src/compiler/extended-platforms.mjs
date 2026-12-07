// SPDX-License-Identifier: BSD-3-Clause
// Additional real C99 platform adapters. The original Uno adapter is reused
// verbatim except for each board's explicit CPU and digital-header mapping.

function replaceExactly(source, before, after) {
    if (typeof source !== 'string' || !source.includes(before) || source.indexOf(before) !== source.lastIndexOf(before))
        throw new Error('The shared AVR adapter changed; review the extended board mapping');
    return source.replace(before, after);
}

const megaMapping = String.raw`
/* Arduino Mega 2560 header numbering, including extended I/O ports H/J/K/L.
 * UART0 owns pins 0/1. Port-register adjacency is specified by the AVR MCU. */
static volatile uint8_t *cb_avr_port(int32_t pin) {
    cb_platform_pin(pin);
    if (pin >= 62) return &PORTK;
    if (pin >= 54) return &PORTF;
    if (pin >= 50) return &PORTB;
    if (pin >= 42) return &PORTL;
    if (pin >= 39) return &PORTG;
    if (pin == 38) return &PORTD;
    if (pin >= 30) return &PORTC;
    if (pin >= 22) return &PORTA;
    if (pin >= 18) return &PORTD;
    if (pin >= 16) return &PORTH;
    if (pin >= 14) return &PORTJ;
    if (pin >= 10) return &PORTB;
    if (pin >= 6) return &PORTH;
    return pin == 4 ? &PORTG : &PORTE;
}
static volatile uint8_t *cb_avr_ddr(int32_t pin) { return cb_avr_port(pin) - 1; }
static volatile uint8_t *cb_avr_input(int32_t pin) { return cb_avr_port(pin) - 2; }
static uint8_t cb_avr_mask(int32_t pin) {
    unsigned int bit;
    cb_platform_pin(pin);
    if (pin >= 62) bit = (unsigned int)pin - 62;
    else if (pin >= 54) bit = (unsigned int)pin - 54;
    else if (pin >= 50) bit = 53 - (unsigned int)pin;
    else if (pin >= 42) bit = 49 - (unsigned int)pin;
    else if (pin >= 39) bit = 41 - (unsigned int)pin;
    else if (pin == 38) bit = 7;
    else if (pin >= 30) bit = 37 - (unsigned int)pin;
    else if (pin >= 22) bit = (unsigned int)pin - 22;
    else if (pin >= 18) bit = 21 - (unsigned int)pin;
    else if (pin >= 16) bit = 17 - (unsigned int)pin;
    else if (pin >= 14) bit = 15 - (unsigned int)pin;
    else if (pin >= 10) bit = (unsigned int)pin - 6;
    else if (pin >= 6) bit = (unsigned int)pin - 3;
    else bit = pin == 2 ? 4 : pin == 5 ? 3 : 5;
    return (uint8_t)(1u << bit);
}
`;

function avrPlatform(target, base) {
    const mega = target === 'arduino-mega';
    const cpu = mega ? '__AVR_ATmega2560__' : target === 'atmega168p' ? '__AVR_ATmega168P__' : '__AVR_ATmega328P__';
    let source = replaceExactly(base,
        '/* Uno resources: UART0 at 9600 baud, Timer0 CTC at 1 kHz, digital GPIO only. */',
        `#if !defined(${cpu})\n#error "CrispBASIC ${target} requires its selected AVR CPU"\n#endif\n` +
        `/* ${target}: UART0 9600 baud, Timer0 CTC 1 kHz, digital GPIO only. */`);
    source = replaceExactly(source,
        'if (pin < 0 || pin >= 20) cb_fail_literal("Arduino Uno pin must be D0..D13 or A0..A5 (14..19)");',
        `if (pin < 2 || pin >= ${mega ? 70 : 20}) cb_fail_literal("${target} GPIO requires pins 2..${mega ? 69 : 19}; pins 0/1 are reserved for serial");`);
    if (mega) {
        source = replaceExactly(source, 'cb_pin_modes[20], cb_pin_latches[20]', 'cb_pin_modes[70], cb_pin_latches[70]');
        const begin = source.indexOf('static volatile uint8_t *cb_avr_port(');
        const end = source.indexOf('static void cb_platform_putchar(', begin);
        if (begin < 0 || end <= begin) throw new Error('The shared AVR pin adapter changed; review the Mega map');
        source = source.slice(0, begin) + megaMapping + source.slice(end);
    }
    return source;
}

const wasiCommon = String.raw`
#if !defined(__wasm32__)
#error "The CrispBASIC WebAssembly platform requires wasm32"
#endif
/* Keep the clock at the WASI ABI boundary: libc clocks in some Emscripten
 * releases otherwise introduce a JavaScript-only env import. */
__attribute__((import_module("wasi_snapshot_preview1"), import_name("clock_time_get")))
extern uint16_t cb_wasi_clock_time_get(int32_t clock, uint64_t precision, uint64_t *time);
static uint64_t cb_wasi_started_ns;
static uint64_t cb_wasi_now_ns(void) {
    uint64_t now;
    if (cb_wasi_clock_time_get(1, 1000000, &now)) cb_fail("cannot read WASI monotonic clock");
    return now;
}
static void cb_platform_init(void) { cb_wasi_started_ns = cb_wasi_now_ns(); }
static void cb_platform_putchar(unsigned char byte) {
    if (fputc(byte, stdout) == EOF) cb_fail("cannot write standard output");
}
static int cb_platform_getchar(void) { fflush(stdout); return fgetc(stdin); }
static uint32_t cb_platform_time_cs(void) {
    return (uint32_t)((cb_wasi_now_ns() - cb_wasi_started_ns) / UINT64_C(10000000));
}
#ifdef CB_GRAPHICS_HOST
/* Optional two-way display ABI. Ordinary console applications introduce no
 * graphics import. The host request follows every earlier stdio/VDU byte. */
__attribute__((import_module("crispbasic_graphics"), import_name("request")))
extern int32_t cb_graphics_request(int32_t operation, const int32_t *args,
    int32_t arg_count, int32_t *results, int32_t result_count);
/* Returns 0, or 17 when the host reports Escape (revision 4). The runtime's
 * cb_platform_graphics_request turns 17 into BASIC error 17. */
static int32_t cb_platform_graphics_call(int32_t operation, const int32_t *args,
    int32_t arg_count, int32_t *results, int32_t result_count) {
    int32_t status;
    if (fflush(stdout)) cb_fail("cannot flush output before graphics request");
    status = cb_graphics_request(operation, args, arg_count, results, result_count);
    if (status != 0 && status != 17) cb_fail("graphics host rejected request");
    return status;
}
#endif
`;

const wasiConsole = String.raw`
static uint32_t cb_platform_millis(void) {
    return (uint32_t)((cb_wasi_now_ns() - cb_wasi_started_ns) / UINT64_C(1000000));
}
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    (void)pin; (void)mode; cb_fail("GPIO requires the wasm32-brickwright target and its host callbacks");
}
static void cb_platform_write(int32_t pin, int32_t value) {
    (void)pin; (void)value; cb_fail("GPIO requires the wasm32-brickwright target and its host callbacks");
}
static void cb_platform_toggle(int32_t pin) {
    (void)pin; cb_fail("GPIO requires the wasm32-brickwright target and its host callbacks");
}
static int32_t cb_platform_read(int32_t pin) {
    (void)pin; cb_fail("GPIO requires the wasm32-brickwright target and its host callbacks"); return 0;
}
static void cb_platform_delay(int32_t milliseconds) {
    uint64_t start;
    if (milliseconds < 0) cb_fail("portable delay must be nonnegative");
    start = cb_wasi_now_ns();
    while ((cb_wasi_now_ns() - start) / UINT64_C(1000000) < (uint32_t)milliseconds) { }
}
`;

const brickwright = String.raw`
/* CrispBASIC's typed host ABI. All arguments/results are WebAssembly i32;
 * the host owns the simulation state and must supply every used callback. */
#define CB_BW_IMPORT(name) __attribute__((import_module("crispbasic"), import_name(#name)))
CB_BW_IMPORT(pin_mode) extern void cb_bw_pin_mode(int32_t pin, int32_t mode);
CB_BW_IMPORT(digital_write) extern void cb_bw_write(int32_t pin, int32_t value);
CB_BW_IMPORT(digital_read) extern int32_t cb_bw_read(int32_t pin);
CB_BW_IMPORT(digital_toggle) extern void cb_bw_toggle(int32_t pin);
CB_BW_IMPORT(delay) extern void cb_bw_delay(int32_t milliseconds);
CB_BW_IMPORT(millis) extern int32_t cb_bw_millis(void);
#undef CB_BW_IMPORT
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    cb_platform_check_mode(mode); cb_bw_pin_mode(pin, mode);
}
static void cb_platform_write(int32_t pin, int32_t value) {
    cb_platform_check_level(value); cb_bw_write(pin, value);
}
static void cb_platform_toggle(int32_t pin) { cb_bw_toggle(pin); }
static int32_t cb_platform_read(int32_t pin) {
    int32_t result = cb_bw_read(pin); cb_platform_check_level(result); return result;
}
static uint32_t cb_platform_millis(void) {
    int32_t result = cb_bw_millis();
    if (result < 0) cb_fail("Brickwright milliseconds must be nonnegative");
    return (uint32_t)result;
}
static void cb_platform_delay(int32_t milliseconds) {
    if (milliseconds < 0) cb_fail("portable delay must be nonnegative");
    cb_bw_delay(milliseconds);
}
`;

/** Return the adapter only; compilerPlatform supplies its shared validators.
 * null means that this module does not own the requested target. */
export function extendedCompilerPlatform(target, {avr} = {}) {
    if (['arduino-nano', 'arduino-mega', 'atmega168p'].includes(target)) return avrPlatform(target, avr);
    if (target === 'wasm32-wasi') return wasiCommon + wasiConsole;
    if (target === 'wasm32-brickwright') return wasiCommon + brickwright;
    return null;
}
