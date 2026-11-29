// Compatibility entry point for existing Pascal/DOS callers. New transports
// use the same compileResponse with an explicit, validated request profile.
import {compileAckToCom} from './compile-ack.js';

export {ackEnv, compileResponse, parseAckErrors} from './compile-ack.js';

export async function compilePascalToCom (source, opts = {}) {
    // Preserve the original direct-call empty-source result. HTTP callers use
    // compileResponse, where malformed input is a 400 request error.
    if (typeof source !== 'string' || !source.trim()) {
        return {ok: false, stderr: 'there is no Pascal to compile', code: null};
    }
    return compileAckToCom({source, language: 'pascal', platform: 'msdos86'}, opts);
}
