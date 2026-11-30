// SPDX-License-Identifier: BSD-3-Clause
// Original platform bindings for CrispBASIC-generated C, independent of other
// language runtimes. The linked board support owns startup and libc syscalls.
const declarations = String.raw`
extern void cb_board_init(void);
extern void cb_board_putchar(unsigned char byte);
extern int cb_board_getchar(void);
extern uint32_t cb_board_millis(void);
extern void cb_board_delay(uint32_t milliseconds);
static void cb_platform_init(void) { cb_board_init(); }
static void cb_platform_putchar(unsigned char byte) { cb_board_putchar(byte); }
static int cb_platform_getchar(void) { return cb_board_getchar(); }
static uint32_t cb_platform_millis(void) { return cb_board_millis(); }
static uint32_t cb_platform_time_cs(void) { return cb_board_millis() / 10; }
static void cb_platform_delay(int32_t milliseconds) {
    if (milliseconds < 0) cb_fail("portable delay must be nonnegative");
    cb_board_delay((uint32_t)milliseconds);
}
`;

const rp2040 = String.raw`
extern void cb_board_pin_mode(uint32_t pin, uint32_t mode);
extern void cb_board_write(uint32_t pin, uint32_t value);
extern int cb_board_read(uint32_t pin);
static unsigned char cb_pin_modes[29], cb_pin_latches[29];
static void cb_platform_pin(int32_t pin) {
    if (pin < 2 || pin > 28 || pin == 23 || pin == 24)
        cb_fail("RP2040 SRAM pin must be GPIO2..22 or GPIO25..28; UART0 uses GPIO0/1");
}
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    cb_platform_pin(pin); cb_platform_check_mode(mode);
    cb_board_write((uint32_t)pin, cb_pin_latches[pin]);
    cb_board_pin_mode((uint32_t)pin, (uint32_t)mode);
    cb_pin_modes[pin] = (unsigned char)mode;
}
static void cb_platform_write(int32_t pin, int32_t value) {
    cb_platform_pin(pin); cb_platform_check_level(value);
    if (cb_pin_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_pin_latches[pin] = (unsigned char)value;
    cb_board_write((uint32_t)pin, (uint32_t)value);
}
static void cb_platform_toggle(int32_t pin) {
    cb_platform_pin(pin);
    if (cb_pin_modes[pin] != 1) cb_fail("pin is not configured as an output");
    cb_platform_write(pin, 1 - cb_pin_latches[pin]);
}
static int32_t cb_platform_read(int32_t pin) {
    cb_platform_pin(pin); return cb_board_read((uint32_t)pin) ? 1 : 0;
}
`;

const riscv = String.raw`
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    (void)pin; (void)mode; cb_fail("RV32 console target has no GPIO interface");
}
static void cb_platform_write(int32_t pin, int32_t value) {
    (void)pin; (void)value; cb_fail("RV32 console target has no GPIO interface");
}
static void cb_platform_toggle(int32_t pin) {
    (void)pin; cb_fail("RV32 console target has no GPIO interface");
}
static int32_t cb_platform_read(int32_t pin) {
    (void)pin; cb_fail("RV32 console target has no GPIO interface"); return 0;
}
`;

/** Body only: the caller prepends the common pin-mode/value validation ABI. */
export function freestandingCompilerPlatform(target) {
    if (target === 'rp2040-sram') return declarations + rp2040;
    if (target === 'riscv32') return declarations + riscv;
    return null;
}

export function isLinuxCrossTarget(target) {
    return ['lx386', 'lxthumb2', 'lxppc', 'lx68k'].includes(target);
}
