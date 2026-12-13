#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const examples = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const verifier = fileURLToPath(new URL('./verify-crisplib-display-sensor-servo.mjs', import.meta.url));
const index = JSON.parse(await readFile(new URL('index.json', examples), 'utf8'));
const parts = ['bmp280', 'servo', 'lcd20', 'oled-text', 'sh1106-text'];
const platforms = {
    uno: 'avr',
    nano: 'avr',
    'microbit-v2': 'microbit-v2',
    stm32f030: 'stm32',
    stm32g030: 'stm32g030',
    pico: 'pico'
};
const selected = process.argv.slice(2);
assert.ok(selected.every(profile => Object.hasOwn(platforms, profile)),
    `Usage: node ${process.argv[1]} [${Object.keys(platforms).join('|')} ...]`);
let routes = 0;
let cases = 0;
let failures = 0;
for (const profile of new Set(selected.length ? selected : Object.keys(platforms))) {
    const platform = platforms[profile];
    for (const device of parts) {
        const name = `crisplib-${platform}-${device}`;
        const entries = index.filter(entry => entry.id.startsWith(`${name}-`) && entry.files?.rom);
        assert.equal(entries.length, 5, name);
        for (const {id, files: {rom}} of entries) {
            const result = spawnSync(process.execPath, [verifier, profile, device, fileURLToPath(new URL(rom, examples))],
                {encoding: 'utf8'});
            ++routes;
            if (result.status !== 0) {
                ++failures;
                console.error(`${profile} ${id}: ${result.error || result.stderr}`);
                continue;
            }
            const receipt = JSON.parse(result.stdout);
            cases += Object.keys(receipt.results).length;
            console.log(JSON.stringify({id, ...receipt}));
        }
    }
}
console.log(JSON.stringify({routes, cases, failures}));
process.exitCode = failures ? 1 : 0;
