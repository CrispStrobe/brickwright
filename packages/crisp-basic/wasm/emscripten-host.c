/* CrispBASIC JavaScript bridge. Original code, BSD-3-Clause. */
#include <emscripten.h>
#include "crisp-host.h"

EM_JS(void, crisp_host_output, (uint8_t byte), {
    Module.crispHost.output(byte);
});

EM_JS(void, crisp_host_input_event, (int method), {
    Module.crispHost.inputEvent(method);
});

/* Asyncify preserves the C stack, including nested PROC/FN execution and
 * setjmp/longjmp error state, across asynchronous input. The enclosing worker
 * is independently terminable even when BASIC never reaches a host hook. */
EM_ASYNC_JS(int, crisp_host_read_byte, (int wait_ms), {
    return await Module.crispHost.readByte(wait_ms);
});

EM_ASYNC_JS(void, crisp_host_sleep_ms, (int milliseconds), {
    await new Promise(resolve => setTimeout(resolve, milliseconds));
});

EM_ASYNC_JS(int, crisp_host_simulation_request, (int operation, int argument1, int argument2), {
    const result = await Module.crispHost.simulationRequest(operation, argument1, argument2);
    /* Check before Emscripten coerces a JavaScript value to int32. A malformed
     * reply is a worker failure, never an error BASIC can catch and ignore. */
    const validValue = operation === 3 ? result <= 1 :
        operation === 5 ? result <= 2147483647 :
        operation === 7 ? result <= 257 :
        operation === 8 || operation === 9 ? result === 0 || result === 256 || result === 257 :
        operation === 11 ? result <= 255 : result === 0;
    if (!Number.isInteger(result) || result < -9 || (result >= 0 && !validValue)) {
        throw new Error('Invalid CrispBASIC simulation reply');
    }
    return result;
});

/* The worker's BBC queue model decides when a full channel has room; SOUND
 * suspends until then, exactly like BBC BASIC, with or without audio output. */
EM_ASYNC_JS(void, crisp_host_sound, (int channel, int amplitude, int pitch, int duration), {
    await Module.crispHost.sound(channel, amplitude, pitch, duration);
});

EM_JS(void, crisp_host_envelope, (int n, int t, int pi1, int pi2, int pi3, int pn1, int pn2, int pn3,
    int aa, int ad, int as, int ar, int ala, int ald), {
    Module.crispHost.envelope([n, t, pi1, pi2, pi3, pn1, pn2, pn3, aa, ad, as, ar, ala, ald]);
});

EM_JS(int, crisp_host_sound_free, (int channel), {
    return Module.crispHost.soundFree(channel) | 0;
});

EM_JS(void, crisp_host_sound_off, (void), {
    Module.crispHost.soundOff();
});

EM_JS(uint32_t, crisp_host_now_ms, (void), {
    return Module.crispHost.now() >>> 0;
});

EM_JS(void, crisp_host_error, (int code, const char *message, unsigned short basic_line), {
    /* BASIC error messages are Latin-1 bytes, just like program strings. */
    let text = "";
    for (let i = 0; i < 1024 && HEAPU8[message + i]; ++i) {
        text += String.fromCharCode(HEAPU8[message + i]);
    }
    Module.crispHost.runtimeError(code, text, basic_line);
});

EM_JS(void, crisp_host_exit, (int code), {
    Module.crispHost.setExit(code);
});
