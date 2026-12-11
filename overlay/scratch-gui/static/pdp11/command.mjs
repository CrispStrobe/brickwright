// SPDX-License-Identifier: BSD-3-Clause
import create from './pdp11.mjs';

const RL02_BYTES = 10 * 1024 * 1024;
const MAX_OUTPUT = 128 * 1024;

const shellQuote = text => "'" + text.replaceAll("'", "'\\''") + "'";
// Encode every character so neither SIMH quoting nor its command-file substitution sees guest input.
const simhText = text => Array.from(text, char => '\\x' + char.charCodeAt(0).toString(16).padStart(2, '0')).join('');

export async function runV7Command (disk, command) {
    if (!(disk instanceof Uint8Array) || disk.length !== RL02_BYTES) throw new Error('Expected an RL02 disk image.');
    if (typeof command !== 'string' || !command.trim() || command.length > 128 || /[^\x20-\x7e]/.test(command)) {
        throw new Error('Enter one command of up to 128 ASCII characters.');
    }
    const token = 'BW' + crypto.randomUUID().slice(0, 8);
    const begin = token + 'BEGIN';
    const status = token + 'STATUS';
    const done = token + 'END';
    const shell = 'sh -c ' + shellQuote(command) + '; bws=$?; sync; echo; echo ' + status + '-$bws; echo ' + done;
    if (shell.length > 240) throw new Error('The quoted command is too long for the V7 console.');

    let line = '', stdout = '', bytes = 0, exitCode, started = false, completed = false, previousCR = false;
    const write = byte => {
        if (completed) return;
        if (++bytes > MAX_OUTPUT) throw new Error('PDP-11 console output limit reached.');
        if (previousCR && byte === 10) { previousCR = false; return; }
        previousCR = byte === 13;
        if (byte !== 10 && byte !== 13) {
            line += String.fromCharCode(byte);
            return;
        }
        if (exitCode !== undefined && line === done) {
            completed = true;
        } else if (exitCode !== undefined) {
            line = '';
            return;
        } else if (started && line.startsWith(status + '-')) {
            const code = line.slice(status.length + 1);
            if (/^\d{1,3}$/.test(code) && Number(code) <= 255) exitCode = Number(code);
        } else if (started) {
            stdout += line + '\n';
        } else if (line === begin || line === '# ' + begin) {
            started = true;
        }
        line = '';
    };

    const vm = await create({noInitialRun: true, stdin: () => null, stdout: write, stderr: write});
    vm.FS.writeFile('/v7.dsk', disk);
    vm.FS.writeFile('/boot.ini', [
        'set cpu 11/45', 'set cpu u18', 'set rl0 rl02', 'attach rl0 /v7.dsk',
        'expect "@" send "boot\\r"; go', 'expect ": " send "rl(0,0)rl2unix\\r"; go',
        'expect "# " do /terminal.ini', 'boot rl0', ''
    ].join('\n'));
    vm.FS.writeFile('/terminal.ini', 'send "stty -echo\\r"\nexpect "# " do /command.ini\ngo\n');
    vm.FS.writeFile('/command.ini', 'echo ' + begin + '\nexpect "' + done + '\\r" quit\nsend "' +
        simhText(shell + '\r') + '"\ngo\n');
    vm.callMain(['/boot.ini']);
    if (!completed) throw new Error('PDP-11 stopped before the command finished.');
    return {stdout: stdout.replace(/\n$/, ''), exitCode, disk: vm.FS.readFile('/v7.dsk')};
}
