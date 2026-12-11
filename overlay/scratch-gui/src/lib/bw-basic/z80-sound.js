// SPDX-License-Identifier: BSD-3-Clause
import {integerArgs} from './z80-call.js';
import {BbcSoundScheduler} from '../../../../../packages/crisp-basic/src/bbc-sound.mjs';
import {createWebAudioSoundPlayer} from '../../../../../packages/crisp-basic/src/web-audio-sound.mjs';

// Private CP/M service. BBCBASIC.COM recognises SOUND and ENVELOPE but
// reports "Sorry" on execution. Use normal BBCZ80 integer formal parameters
// and CALL 5 to keep all expression evaluation on the emulated processor.
export const SOUND_SERVICE = 247;
const operations = {note: 4, off: 0, envelope: 14};

function definition (name) {
    const args = Array.from({length: operations[name]}, (_, i) => 'bw' + i + '%').join(',');
    return 'DEF PROCbw' + name + (args ? '(' + args + ')' : '') +
        ':LOCAL C%:C%=' + SOUND_SERVICE + ':CALL 5' + (args ? ',' + args : '') + ':ENDPROC';
}

// Translate only the run copy. Leave strings, REMs and DATA alone, including
// BYE's printed example of SOUND. Preserve original line numbers for errors.
export function withSound (program) {
    if (!/SOUND|ENVELOPE/.test(program)) return program;
    const used = new Set();
    let last = 0;
    let reserved = false;
    const lines = program.split(/\r\n?|\n/).map(line => {
        const prefix = /^\s*\d+\s*/.exec(line);
        if (!prefix) return line;
        last = Math.max(last, parseInt(prefix[0], 10));
        const body = line.slice(prefix[0].length);
        const code = body.replace(/"(?:[^"]|"")*(?:"|$)|\b(?:REM|DATA)\b.*/g, s => ' '.repeat(s.length));
        if (/PROCbw(?:note|off|envelope)\b/.test(code)) reserved = true;
        let from = 0;
        let result = prefix[0];
        for (const match of code.matchAll(/\b(SOUND|ENVELOPE)(?=\s|[0-9&(+\-])\s*([^:]*?)(?=ELSE\b|:|$)/g)) {
            const end = match.index + match[0].length;
            const args = body.slice(match.index + match[0].length - match[2].length, end).trim();
            const name = match[1] === 'ENVELOPE' ? 'envelope' : args === 'OFF' ? 'off' : 'note';
            used.add(name);
            result += body.slice(from, match.index) + 'PROCbw' + name + (name === 'off' ? '' : '(' + args + ')');
            if (code.startsWith('ELSE', end)) result += ' ';
            from = end;
        }
        result += body.slice(from);
        if (from && result.length > 238) throw new Error('Z80 sound line too long at ' + prefix[0].trim());
        return result;
    });
    if (!used.size) return program;
    if (last + used.size + 1 > 65535 || reserved) {
        throw new Error('Reserve space after the program and the PROCbw sound names for Z80 audio');
    }
    lines.push(++last + ' END');
    for (const name of used) lines.push(++last + ' ' + definition(name));
    return lines.join('\n');
}

export function serviceSound (scheduler, mem, ix) {
    const values = integerArgs(mem, ix);
    if (!values) return true;
    const count = values.length;
    if (count === 4) return scheduler.sound(...values);
    if (count === 14) scheduler.envelope(values);
    else if (count === 0) scheduler.off();
    return true;
}

// The scheduler can announce several future notes at once. Keep unplayed
// notes cancellable until their start tick. Web Audio owns only the current
// voice on each channel, so Stop, SOUND OFF and channel flush cannot leak
// a later note. No timers or device are needed in a headless run.
export function z80Sound ({now, onSound, audio}) {
    const player = audio && createWebAudioSoundPlayer({latencyMs: 0});
    const pending = new Map();
    const cancel = channel => {
        for (const [timer, note] of pending) {
            if (channel === undefined || note.channel === channel) {
                clearTimeout(timer);
                pending.delete(timer);
            }
        }
    };
    let released = false;
    const play = record => {
        // Timers already placed the note. Do not apply the offset twice.
        player.restart();
        player.handle(record);
        if (released) player.release();
    };
    const emit = record => {
        if (onSound) onSound(record);
        if (!player) return;
        if (record.action === 'off') {
            cancel();
            player.stop();
            return;
        }
        if (record.action === 'flush') cancel(record.channel);
        const delay = record.at - now();
        if (delay <= 0) return play(record);
        const timer = setTimeout(() => {
            pending.delete(timer);
            play(record);
        }, delay);
        pending.set(timer, record);
    };
    return {
        scheduler: new BbcSoundScheduler({now, emit}),
        release () {
            released = true;
            if (player) player.release();
        },
        stop () {
            cancel();
            if (player) player.stop();
        }
    };
}
