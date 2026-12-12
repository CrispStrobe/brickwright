// SPDX-License-Identifier: BSD-3-Clause
import {normalizeCpcZ80Source} from './cowgol-wasm/cpc-asm-syntax.js';
import {Z80_ASM_TARGET} from './cowgol-wasm/pipeline.js';
import {CPC_ASSEMBLY_CAPACITY, CPC_ASSEMBLY_ORIGIN} from './retro-chips.js';

/** Assemble a callable listing into the RAM window reserved for the CPC Code route. */
export async function assembleCpcProgram (source, toolchain, {signal} = {}) {
    const {source: normalized} = normalizeCpcZ80Source(source);
    const line = normalized.split('\n').map(record => record.split(';', 1)[0].trim()).find(Boolean);
    const origin = line?.match(/^org\s+(0x[\da-f]+|\d+)$/i)?.[1];
    if (Number(origin) !== CPC_ASSEMBLY_ORIGIN) {
        throw new Error('Start the listing at ORG &8000.');
    }
    const result = await toolchain.compile({target: Z80_ASM_TARGET, code: source}, {signal});
    if (!result.success) throw new Error(result.error);
    const bytes = Uint8Array.from(atob(result.base64), char => char.charCodeAt(0));
    if (!bytes.length || bytes.length > CPC_ASSEMBLY_CAPACITY) {
        throw new Error('The assembly image must fit in &8000–&9FFF.');
    }
    return {bytes, listing: result.log};
}
