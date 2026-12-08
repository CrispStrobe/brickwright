// SPDX-License-Identifier: BSD-3-Clause
import {asciiToScancodes} from './keyboard-steer.js';
import {sqliteWorksheetLines} from './sqlite-worksheet.js';

const readyPrompt = 'sqlite> ';
const continuedPrompt = '   ...> ';
const biosData = 0x449;
const vgaText = 0xb8000;
const pollMs = 32;

function promptAtCursor (runner) {
    // BIOS data area for the named FreeDOS VGA text mode, on page zero.
    const data = runner.readMem('mem', biosData, 26);
    if (data?.length !== 26 || data[0] !== 3 || data[1] !== 80 || data[2] ||
        data[5] || data[6] || data[25]) return '';
    const col = data[7];
    const row = data[8];
    if (!Number.isInteger(row) || row < 0 || row >= 25 || col !== readyPrompt.length) return '';
    const cells = runner.readMem('mem', vgaText + 160 * row, col * 2);
    if (cells?.length !== col * 2) return '';
    return String.fromCharCode(...cells.filter((_, index) => index % 2 === 0));
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Submit SQL to the existing SQLite prompt through the real AT keyboard. */
export async function runLiveSqlite (runner, source, {
    isCurrent, delay = sleep, timeoutMs = 60000, now = () => performance.now()
}) {
    const lines = sqliteWorksheetLines(source);
    if (lines.some(line => line.includes('\t') || line.length > 1024)) {
        throw new Error('Use spaces and up to 1,024 characters per line for the live SQLite keyboard.');
    }
    if (lines.some(line => /^ *\.[a-z]/i.test(line))) {
        throw new Error('Enter SQLite dot commands in Controller.');
    }
    while (lines.length > 1 && !lines.at(-1).trim()) lines.pop();
    if (!Number.isFinite(timeoutMs) || timeoutMs < 0) throw new RangeError('Invalid SQLite input timeout.');

    const checkCurrent = () => {
        if (!isCurrent() || runner.state()?.phase !== 'running') {
            throw new Error('The SQLite machine is no longer running.');
        }
    };
    const waitUntil = async (probe, error) => {
        const deadline = now() + timeoutMs;
        for (;;) {
            checkCurrent();
            if (probe()) return;
            const remaining = deadline - now();
            if (remaining <= 0) throw new Error(error);
            await delay(Math.min(pollMs, remaining));
        }
    };
    const waitForPrompt = (allowContinuation, continued) => waitUntil(() => {
        const prompt = promptAtCursor(runner);
        if (prompt === continuedPrompt) {
            if (!allowContinuation) throw new Error(continued);
            return true;
        }
        return prompt === readyPrompt;
    }, 'SQLite did not reach a ready prompt. Check the console in Controller.');
    const send = async code => {
        for (const scan of asciiToScancodes(code)) {
            // Retry just the refused byte, which can be a modifier release.
            await waitUntil(() => runner.keyIn(scan) !== false, 'The SQLite keyboard is busy. Check Controller.');
        }
    };

    await waitForPrompt(false, 'SQLite is waiting for the rest of a statement. Finish or clear it in Controller.');
    for (const [index, line] of lines.entries()) {
        for (const char of line) {
            await send(char.charCodeAt(0));
            await delay(16);
        }
        checkCurrent();
        const prompt = promptAtCursor(runner);
        if (line.length && (prompt === readyPrompt || prompt === continuedPrompt)) {
            throw new Error('SQLite did not receive worksheet input. Check Controller.');
        }
        await send(13);
        // Give the guest a slice before sampling the prompt, especially when
        // an empty line left the old prompt unchanged before Enter.
        await delay(pollMs);
        await waitForPrompt(index < lines.length - 1,
            'SQLite needs more input to finish this worksheet. Check the final statement in Controller.');
    }
}
