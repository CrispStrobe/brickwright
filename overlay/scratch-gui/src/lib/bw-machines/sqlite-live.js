// SPDX-License-Identifier: BSD-3-Clause
import {asciiToScancodes} from './keyboard-steer.js';

const prompts = ['sqlite> ', '   ...> '];
const biosData = 0x449;
const vgaText = 0xb8000;

function promptAtCursor (runner) {
    // BIOS data area for the named FreeDOS VGA text mode, on page zero.
    const data = runner.readMem('mem', biosData, 26);
    if (data.length !== 26 || data[0] !== 3 || data[1] !== 80 || data[2] ||
        data[5] || data[6] || data[25]) return '';
    const col = data[7];
    const row = data[8];
    if (row >= 25 || col !== prompts[0].length) return '';
    const cells = runner.readMem('mem', vgaText + 160 * row, col * 2);
    return String.fromCharCode(...cells.filter((_, index) => index % 2 === 0));
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Submit SQL to the existing SQLite prompt through the real AT keyboard. */
export async function runLiveSqlite (runner, source, {isCurrent, delay = sleep, timeoutMs = 60000}) {
    const lines = source.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
    if (!source.trim() || source.length > 16 * 1024 ||
        lines.some(line => line.length > 1024 || /[^\x20-\x7e]/.test(line) || /^\s*\./.test(line))) {
        throw new Error('Use plain ASCII SQL in Code. Enter SQLite dot commands in Controller.');
    }
    const owned = () => isCurrent() && runner.state().phase === 'running';
    const waitForPrompt = async acceptable => {
        for (let elapsed = 0; elapsed <= timeoutMs; elapsed += 32) {
            if (!owned()) throw new Error('The SQLite machine is no longer running.');
            const prompt = promptAtCursor(runner);
            if (acceptable.includes(prompt)) return;
            await delay(32);
        }
        throw new Error('SQLite did not reach a ready prompt. Check the console in Controller.');
    };
    await waitForPrompt([prompts[0]]);
    for (const [index, line] of lines.entries()) {
        for (const char of line) {
            if (!owned()) throw new Error('The SQLite machine is no longer running.');
            for (const scan of asciiToScancodes(char.charCodeAt(0))) runner.keyIn(scan);
            await delay(16);
        }
        // Confirm that the input left the prompt before issuing Enter. This
        // avoids mistaking a stalled guest's previous prompt for completion.
        if (!owned() || (line.length && prompts.includes(promptAtCursor(runner)))) {
            throw new Error('SQLite did not receive worksheet input. Check Controller.');
        }
        for (const scan of asciiToScancodes(13)) runner.keyIn(scan);
        await waitForPrompt(index === lines.length - 1 ? [prompts[0]] : prompts);
    }
}
