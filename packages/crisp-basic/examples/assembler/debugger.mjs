// SPDX-License-Identifier: BSD-3-Clause
// This small console frontend uses synchronous callbacks in the running
// WASM instance. BASIC stops before a statement. CPU steps report the
// instruction just retired and the state before the next instruction.
const hex = (v, n = 2) => v.toString(16).toUpperCase().padStart(n, '0');

export function mixedDebugger({read, write, assembler = 'nmos6502'}) {
    const basic = new Set(), code = new Set(), watches = new Set();
    let mode = 'step';

    function toggle(set, value) {
        if (set.has(value)) { set.delete(value); write('Cleared'); }
        else { set.add(value); write('Set'); }
    }
    function prompt(inCPU) {
        for (;;) {
            const command = read().trim().toLowerCase();
            if (command === 'q') throw new Error('Debugger stopped by user');
            if (command === 's' || command === '') { mode = 'step'; return 'step'; }
            if (command === 'n' || command === 'o') { mode = 'basic'; return 'step'; }
            if (command === 'c') { mode = 'continue'; return 'step'; }
            if (!inCPU && command === 'v') return 'inspect';
            let match = /^b +([1-9][0-9]{0,5})$/.exec(command);
            if (match) { toggle(basic, Number(match[1])); continue; }
            match = /^([aw]) +&?([a-f0-9]{1,4})$/.exec(command);
            if (match) { toggle(match[1] === 'a' ? code : watches, parseInt(match[2], 16)); continue; }
            write('s step | n next BASIC | o out to BASIC | c continue | q quit');
            write('b LINE physical BASIC line | a HEX retired PC | w HEX write | v BASIC variables');
        }
    }
    return {
        assembler,
        onDebug(event) {
            if (event.event === 'variables') write(JSON.stringify(event.variables));
            else {
                // Keep the BASIC hooks active while running. A CPU watchpoint
                // can request a stop at the next BASIC statement at any time.
                if (mode === 'continue' && !basic.has(event.line)) return 'step';
                write('BASIC ' + event.line + ' (number ' + event.basicLine + ', depth ' + event.depth + ')');
            }
            return prompt(false);
        },
        onGuestStep({before, after, text, source, writes}) {
            const hit = writes.some(w => watches.has(w.address));
            if (mode !== 'step' && !hit && !code.has(before.pc)) return;
            const where = source ? 'line ' + source.line : 'no matching source';
            const bytes = writes.map(w => ' &' + hex(w.address, 4) + '=' + hex(w.value)).join('');
            const cpu = {nmos6502: '6502', w65c02: 'W65C02', z80: 'Z80'}[assembler];
            const registers = assembler === 'z80'
                ? ['af', 'bc', 'de', 'hl', 'af_', 'bc_', 'de_', 'hl_', 'ix', 'iy', 'sp', 'i', 'r']
                    .map(name => name.toUpperCase().replace('_', '′') + '=' + hex(after[name], name.length === 1 ? 2 : 4)).join(' ')
                : 'A=' + hex(after.a) + ' X=' + hex(after.x) + ' Y=' + hex(after.y) +
                  ' P=' + hex(after.p) + ' S=' + hex(after.s);
            write(cpu + ' &' + hex(before.pc, 4) + ' ' + text + ' (' + where + ')' +
                '  ' + registers + ' cycles=' + after.cycles + bytes);
            if (after.done) write('Returned ' + after.result);
            prompt(true);
        }
    };
}
