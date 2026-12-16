// SPDX-License-Identifier: BSD-3-Clause
// Public direct-C host boundary for one compiled program per process. This
// supplies no renderer, threading model, package or reusable runtime instance.

export const COMPILED_APP_HOST_HEADER = String.raw`/* SPDX-License-Identifier: BSD-3-Clause
 * CrispBASIC direct native application host ABI 1.
 * Calls must be serialized. A compiled translation unit accepts one valid
 * run for its process lifetime; global BASIC allocations are not reclaimed
 * for reuse. Callbacks run synchronously on the caller's thread and must not
 * escape the call with longjmp or destroy their context while it is active.
 */
#ifndef CRISPBASIC_APP_HOST_H
#define CRISPBASIC_APP_HOST_H
#include <stddef.h>
#include <stdint.h>
#define CRISPBASIC_APP_HOST_ABI_VERSION 1u
#ifdef __cplusplus
extern "C" {
#endif
struct crispbasic_app_host {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    /* Return 0 after consuming the byte, nonzero on failure. */
    int32_t (*write_byte)(void *context, uint8_t byte);
    /* Return one byte (0..255), -1 for EOF, or -2 on failure. */
    int32_t (*read_byte)(void *context);
    /* Elapsed centiseconds supplied by the owning host, modulo 2^32. */
    uint32_t (*time_cs)(void *context);
    /* Graphics ABI 1: ops 1..16 and 21. WIDTH (16) passes raw bytes
     * through args and count is their byte length; all other payloads are
     * counted int32_t values. Results are borrowed writable words. Neither
     * pointer may be retained after return. Consume all preceding VDU bytes
     * before acting. Return 0 for success, 17 for Escape, otherwise failure. */
    int32_t (*request)(void *context, int32_t operation,
        const int32_t *args, int32_t count, int32_t *results, int32_t result_count);
};
/* All four callbacks are required, even if a particular program does not use
 * them. Invalid ABI/size/callbacks return -1 without consuming the first run.
 * A repeat or callback reentry returns -2. A valid run returns the BASIC
 * termination status (0..255). It does not terminate the host process. */
int crispbasic_app_run(const struct crispbasic_app_host *host);

/* Optional cooperative control, kept separate so the original host table
 * and crispbasic_app_run entry retain their ABI 1 layout and behavior. */
#define CRISPBASIC_APP_CONTROL_ABI_VERSION 1u
#define CRISPBASIC_APP_CANCELLED (-3)
struct crispbasic_app_control {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    /* Return nonzero to stop this run. Called synchronously on the program
     * thread; keep it short and synchronize any flag shared with another
     * thread. It must return normally, not longjmp or throw. */
    int32_t (*cancel_requested)(void *context);
};
/* NULL control is equivalent to crispbasic_app_run. A non-NULL table must
 * have the control ABI, full size and callback, or returns -1 without using
 * the first run. Both tables are copied; their contexts remain caller-owned.
 * Cancellation returns CRISPBASIC_APP_CANCELLED directly, bypassing BASIC
 * ON ERROR. The host must wake its own blocked callbacks and let them return.
 * Polls occur at statements/loop boundaries and around host calls; they do
 * not preempt a long runtime primitive or reclaim BASIC allocations. */
int crispbasic_app_run_controlled(const struct crispbasic_app_host *host,
    const struct crispbasic_app_control *control);

/* Optional status-bearing byte input. This separate table and entry keep
 * both existing ABI 1 tables and their error behavior unchanged. Providers
 * may edit/echo a complete line before returning its bytes; the compiled
 * program owns prompts, field parsing and the terminating CR/LF output. */
#define CRISPBASIC_APP_INPUT_ABI_VERSION 1u
struct crispbasic_app_input {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    /* Return 0 and write one byte (0..255), -1 for EOF, 17 for BBC Escape,
     * or any other status on failure. The byte is ignored unless status=0.
     * The result pointer is borrowed only until this callback returns. */
    int32_t (*read_byte)(void *context, int32_t *byte);
};
/* NULL input preserves host.read_byte exactly, including its generic error
 * for values below -1. A supplied table must have the input ABI, full size
 * and callback. It is copied, like host/control, before the first callback.
 * Escape is catchable with ON ERROR; cancellation still takes precedence.
 * An invalid table returns -1 without consuming the one allowed run. */
int crispbasic_app_run_with_input(const struct crispbasic_app_host *host,
    const struct crispbasic_app_control *control,
    const struct crispbasic_app_input *input);
#ifdef __cplusplus
}
#endif
#endif
`;

export const nativeAppRuntime = String.raw`
/* The jump target belongs to the live app entry, independently of BASIC's
 * own error-handler frames. Only this generated translation unit uses it. */
static jmp_buf cb_app_return;
static struct crispbasic_app_host cb_app_host;
static struct crispbasic_app_control cb_app_control;
static struct crispbasic_app_input cb_app_input;
static int cb_app_consumed;
static int cb_app_exit_status;
static void cb_app_poll_cancel(void) {
    if (cb_app_control.cancel_requested &&
            cb_app_control.cancel_requested(cb_app_control.context)) {
        /* Cancellation belongs to the provider, not a catchable BASIC
         * error. Do not mask this distinct negative result to one byte. */
        cb_app_exit_status = CRISPBASIC_APP_CANCELLED;
        longjmp(cb_app_return, 1);
    }
}
static void cb_app_terminate(int status) {
    cb_app_poll_cancel();
    cb_app_exit_status = (int)((unsigned int)status & 255u);
    longjmp(cb_app_return, 1);
}
`;

export const nativeAppEntry = String.raw`
int crispbasic_app_run_with_input(const struct crispbasic_app_host *host,
        const struct crispbasic_app_control *control,
        const struct crispbasic_app_input *input) {
    if (cb_app_consumed) return -2;
    if (!host || host->abi_version != CRISPBASIC_APP_HOST_ABI_VERSION ||
        host->struct_size < sizeof(struct crispbasic_app_host) ||
        !host->write_byte || !host->read_byte || !host->time_cs || !host->request) return -1;
    if (control && (control->abi_version != CRISPBASIC_APP_CONTROL_ABI_VERSION ||
        control->struct_size < sizeof(struct crispbasic_app_control) ||
        !control->cancel_requested)) return -1;
    if (input && (input->abi_version != CRISPBASIC_APP_INPUT_ABI_VERSION ||
        input->struct_size < sizeof(struct crispbasic_app_input) ||
        !input->read_byte)) return -1;
    cb_app_consumed = 1;
    /* Own the table so callbacks cannot change active dispatch by editing
     * the caller's copy. The context itself remains owned by the caller. */
    cb_app_host = *host;
    if (control) cb_app_control = *control;
    if (input) cb_app_input = *input;
    if (setjmp(cb_app_return) == 0) {
        cb_app_poll_cancel();
        cb_platform_init();
        cb_program();
        cb_app_poll_cancel();
        cb_app_exit_status = 0;
    }
    memset(&cb_app_host, 0, sizeof cb_app_host);
    memset(&cb_app_control, 0, sizeof cb_app_control);
    memset(&cb_app_input, 0, sizeof cb_app_input);
    return cb_app_exit_status;
}
int crispbasic_app_run_controlled(const struct crispbasic_app_host *host,
        const struct crispbasic_app_control *control) {
    return crispbasic_app_run_with_input(host, control, NULL);
}
int crispbasic_app_run(const struct crispbasic_app_host *host) {
    return crispbasic_app_run_controlled(host, NULL);
}
`;

export const nativeAppPlatform = String.raw`
/* Synchronous direct calls preserve VDU/request order. The provider owns any
 * display-thread scheduling and must complete each callback before returning. */
static void cb_platform_init(void) { }
static void cb_platform_putchar(unsigned char byte) {
    int32_t status;
    cb_app_poll_cancel();
    status = cb_app_host.write_byte(cb_app_host.context, byte);
    cb_app_poll_cancel();
    if (status != 0)
        cb_fail("application host rejected an output byte");
}
#ifdef CB_HAS_ERROR_TRAPPING
static void cb_raise_error(int32_t code, const unsigned char *msg, size_t len);
#endif
static int cb_platform_getchar(void) {
    int32_t byte = -2;
    cb_app_poll_cancel();
    if (cb_app_input.read_byte) {
        int32_t status = cb_app_input.read_byte(cb_app_input.context, &byte);
        cb_app_poll_cancel();
        if (status == -1) return EOF;
        if (status == 17) {
#ifdef CB_HAS_ERROR_TRAPPING
            static const unsigned char escape[] = "Escape";
            cb_raise_error(17, escape, sizeof escape - 1);
#endif
            cb_fail("Escape");
        }
        if (status != 0 || byte < 0 || byte > 255)
            cb_fail("application host byte input failed");
        return (int)byte;
    }
    byte = cb_app_host.read_byte(cb_app_host.context);
    cb_app_poll_cancel();
    if (byte == -1) return EOF;
    if (byte < 0 || byte > 255) cb_fail("application host byte input failed");
    return (int)byte;
}
static uint32_t cb_platform_time_cs(void) {
    uint32_t time;
    cb_app_poll_cancel();
    time = cb_app_host.time_cs(cb_app_host.context);
    cb_app_poll_cancel();
    return time;
}
static int32_t cb_platform_graphics_call(int32_t operation, const int32_t *args,
        int32_t count, int32_t *results, int32_t result_count) {
    int32_t status;
    cb_app_poll_cancel();
    status = cb_app_host.request(cb_app_host.context,
        operation, args, count, results, result_count);
    cb_app_poll_cancel();
    if (status != 0 && status != 17) cb_fail("application host graphics request failed");
    return status;
}
/* These support-runtime symbols remain defined even when not emitted by
 * source. Admission rejects the board extension calls for this host. */
static uint32_t cb_platform_millis(void) { cb_fail("board clocks are outside the application host"); return 0; }
static void cb_platform_pin_mode(int32_t pin, int32_t mode) {
    (void)pin; (void)mode; cb_fail("board pins are outside the application host");
}
static void cb_platform_write(int32_t pin, int32_t value) {
    (void)pin; (void)value; cb_fail("board pins are outside the application host");
}
static void cb_platform_toggle(int32_t pin) { (void)pin; cb_fail("board pins are outside the application host"); }
static int32_t cb_platform_read(int32_t pin) {
    (void)pin; cb_fail("board pins are outside the application host"); return 0;
}
static void cb_platform_delay(int32_t milliseconds) {
    (void)milliseconds; cb_fail("board delays are outside the application host");
}
`;

/** Close the direct compiler route independently of descriptor admission.
 * Default/native development compilation retains its wider host features. */
export function validateNativeAppSource(parser, main) {
    const unsupported = new Set(['SYS', 'OSCLI', 'EVAL', 'CHAIN', 'RUN', 'INSTALL', 'LIBRARY', 'CALL', 'USR',
        'PAGE', 'HIMEM', 'LOMEM', 'TOP', 'TIME$', 'OPENIN', 'OPENOUT', 'OPENUP', 'BGET', 'BPUT', 'CLOSE',
        'EOF', 'EXT', 'PTR']);
    const first = parser.tokens.find(token => !['eol', 'eof'].includes(token.kind)) ?? parser.tokens[0];
    const refuse = (what, token = first) => parser.error(
        `The direct native application host does not support ${what}`, token, 'unsupported-app-feature');
    for (const token of parser.tokens) {
        if (token.kind === 'oscommand' || token.kind === 'sysvar' ||
            (token.kind === 'keyword' && unsupported.has(token.value))) refuse(token.value, token);
    }
    if (parser.rawMemoryToken || parser.memoryToken)
        refuse('Interpreter memory layouts', parser.rawMemoryToken ?? parser.memoryToken);
    if (parser.hasEvents || parser.hasHostValues || parser.hasOSCommands || parser.hasEval ||
        parser.hasChain || parser.hasFileIO || parser.hasLibraries || parser.hasSys || parser.guest ||
        parser.timeStringToken || parser.hasHostRoutines || parser.hasSystemStrings || parser.hasRoutines)
        refuse('Dynamic host services');
    const boardNames = new Set(['PROCpinMode', 'PROCdigitalWrite', 'PROCdigitalToggle', 'PROCdelay', 'FNdigitalRead', 'FNmillis']);
    const unsupportedNodes = new Set(['event-trap', 'event-value', 'host-value', 'eval', 'chain', 'install',
        'os-command', 'oscli', 'lowercase', 'assembler', 'call-statement', 'routine-address', 'routine-ref',
        'routine-cell', 'indirect-call', 'indirect-procedure', 'fn-entry', 'time-string']);
    const routineKey = node => node.key ?? node.name + ((node.paren ?? (node.kind === 'definition'
        ? node.params.length > 0 : node.args?.length > 0)) ? '(' : '');
    const definitions = new Set(parser.definitions.map(routineKey));
    const seen = new Set();
    const visit = node => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        if (unsupportedNodes.has(node.kind) || /^(?:file-|raw-|sys-|guest-|wasm-)/.test(node.kind ?? ''))
            refuse(node.t?.value ?? node.kind, node.t);
        if (['call', 'procedure'].includes(node.kind) && boardNames.has(node.name) && !definitions.has(routineKey(node)))
            refuse(node.name, node.t);
        if (['graphics-value', 'graphics-command', 'graphics-bytes'].includes(node.kind) &&
            (!Number.isInteger(node.operation) || node.operation < 1 || node.operation > 16))
            refuse('This graphics operation', node.t);
        if (node.kind === 'graphics-value' && node.operation === 3) {
            let value = node.args[0], sign = 1;
            while (value?.kind === 'unary' && ['+', '-'].includes(value.op)) {
                if (value.op === '-') sign = -sign;
                value = value.value;
            }
            const literal = value?.kind === 'number' ? sign * Number(value.value) : NaN;
            if (!Number.isInteger(literal) || literal < -255 || literal > 2147483647)
                refuse('Computed INKEY and interpreter identity queries', node.t);
        }
        for (const [key, value] of Object.entries(node)) if (key !== 't') visit(value);
    };
    visit(main);
    visit(parser.definitions);
}
