// SPDX-License-Identifier: BSD-3-Clause
// The simulator owns the DWARF reader. Use its statement PCs, without
// projecting intervening runtime code or other files onto the editor.
import {firmwareLineDebugInfo, sourceDigest} from '../code-debug-info.js';

const FILE = '/src/editor.c';
const imageText = bytes => {
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return text;
};

export const stm32DebugBinding = (elf, source, identity) => {
    if (sourceDigest(source) !== identity?.digest) throw new Error('STM32 source changed during compilation');
    return {identity, lines: source.split(/\r\n?|\n/).length, digest: sourceDigest(imageText(elf))};
};

export function stm32SourceMap (sim, elf, binding) {
    if (!binding || typeof sim?.source_lines !== 'function' || typeof sim.source_line_to_pc !== 'function') return null;
    const image = imageText(elf);
    if (binding.digest !== sourceDigest(image)) return null;
    const sites = [];
    for (const line of sim.source_lines(FILE)) {
        if (!Number.isSafeInteger(line) || line < 1 || line > binding.lines) continue;
        const hit = sim.source_line_to_pc(FILE, line);
        // The engine supports suffix matching and nearest-line lookups. Only
        // exact hits qualify as authored, even for a C #line directive.
        if (hit?.file !== FILE || hit.line !== line) continue;
        for (const pc of hit.pcs) {
            if (!Number.isSafeInteger(pc) || pc < 0x08000000 || pc >= 0x08010000 || pc % 2) continue;
            const where = sim.source_location(pc);
            if (where?.file !== FILE || where.line !== line) continue;
            // The first halfword is the only verified instruction address.
            sites.push({start: pc, end: pc + 2, line});
        }
    }
    if (!sites.length) return null;
    return {debugInfo: firmwareLineDebugInfo(sites, {source: binding.identity, imageText: image,
        authoredFile: 'editor.c', architecture: 'thumb', producer: 'clang-dwarf', imageFormat: 'elf'}),
    debugImageText: image};
}
