// SPDX-License-Identifier: BSD-3-Clause
import {sendConsoleLine} from '../bw-debug/console-6502.js';

export function parseTaliRecovery (source) {
    if (source.length > 4096 || /[^\x09\x0a\x0d\x20-\x7e]/.test(source)) {
        throw new Error('Tali Forth recovery requires an ASCII worksheet up to 4 KiB.');
    }
    const commands = [];
    let expected = null;
    const prefix = '\\ expect:';
    for (const [index, raw] of source.split(/\r\n|\n|\r/).entries()) {
        const line = raw.trim();
        if (line.startsWith(prefix)) {
            const receipt = line.slice(prefix.length).trim();
            if (!receipt || expected !== null) throw new Error('Use one receipt per Tali Forth worksheet command.');
            expected = receipt;
            continue;
        }
        if (!line || line.startsWith('\\')) continue;
        if (line.length > 79 || /[^\x20-\x7e]/.test(line) || commands.length === 64) {
            throw new Error('Tali Forth recovery supports up to 64 commands of 79 printable characters each.');
        }
        commands.push({line, expected, number: index + 1});
        expected = null;
    }
    if (!commands.length || expected !== null) throw new Error('The Tali Forth worksheet has an incomplete command.');
    return commands;
}

export function createTaliWorksheetCode (config, text, title) {
    return {
        language: 'forth', machine: 'eater6502', title, text, taliWorksheet: true,
        rebuild (source, signal) {
            signal?.throwIfAborted();
            return {config, taliRecovery: parseTaliRecovery(source)};
        }
    };
}

export async function runTaliRecovery (runner, commands, isCurrent) {
    const read = () => runner.state().serialOutput?.join('\n') || '';
    async function waitFor (ready, message) {
        const deadline = performance.now() + 6000;
        while (isCurrent()) {
            if (ready()) return true;
            const state = runner.state();
            if (state.phase === 'error') throw new Error(state.message || message);
            if (performance.now() >= deadline) throw new Error(message);
            await new Promise(resolve => setTimeout(resolve, 16));
        }
        return false;
    }

    if (!await waitFor(() => read().includes("Type 'bye' to exit"), 'Tali Forth did not reach its console.')) {
        return false;
    }
    let compiling = false;
    for (const {line, expected, number} of commands) {
        if (!isCurrent()) return false;
        const before = read().length;
        if (!sendConsoleLine(runner, line)) throw new Error('Tali Forth did not accept worksheet input.');
        const received = await waitFor(() => {
            const lines = read().slice(before).split('\n').slice(0, -1);
            const echo = lines.findIndex(reply => reply.startsWith(line));
            if (echo < 0) return false;
            lines[echo] = lines[echo].slice(line.length);
            for (const reply of lines.slice(echo)) {
                if (expected !== null && reply.trim() !== expected) continue;
                const prompt = reply.match(/(?:^| {2,})(ok|compiled) *$/)?.[1];
                if (expected === null && !prompt) continue;
                compiling = prompt === 'compiled';
                return true;
            }
            return false;
        }, `Tali Forth worksheet line ${number} did not return ${expected ?? 'a completion prompt'}.`);
        if (!received) return false;
    }
    if (compiling) throw new Error('The Tali Forth worksheet ends in an unfinished definition.');
    return true;
}
