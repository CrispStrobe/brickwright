#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const examples = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const verifier = fileURLToPath(new URL('./verify-crisplib-display-sensor-servo.mjs', import.meta.url));
const stcDisplay = fileURLToPath(new URL('./verify-crisplib-stc89-displays.mjs', import.meta.url));
const stcSensorServo = fileURLToPath(new URL('./verify-crisplib-stc89-sensor-servo.mjs', import.meta.url));
const index = JSON.parse(await readFile(new URL('index.json', examples), 'utf8'));
const displays = ['lcd20', 'oled-text', 'sh1106-text'];
const parts = ['bmp280', 'servo', ...displays];
const platforms = {
    uno: 'avr',
    nano: 'avr',
    'microbit-v2': 'microbit-v2',
    stm32f030: 'stm32',
    stm32g030: 'stm32g030',
    pico: 'pico',
    pico2: 'pico2',
    z80: 'z80',
    via: 'via',
    stc89: 'stc89'
};
const selected = process.argv.slice(2);
const boards = Object.keys(platforms);
assert.ok(selected.every(value => boards.includes(value) || parts.includes(value)),
    `Usage: node ${process.argv[1]} [${boards.join('|')} ...] [${parts.join('|')} ...]`);
const selectedBoards = selected.filter(value => boards.includes(value));
const selectedParts = selected.filter(value => parts.includes(value));
let routes = 0;
let cases = 0;
let failures = 0;
for (const profile of new Set(selectedBoards.length ? selectedBoards : boards)) {
    const platform = platforms[profile];
    for (const device of ['z80', 'via'].includes(profile) ? displays : parts) {
        if (selectedParts.length && !selectedParts.includes(device)) continue;
        const name = `crisplib-${platform}-${device}`;
        const entries = index.filter(entry => entry.id.startsWith(`${name}-`) && entry.files?.rom);
        assert.equal(entries.length, profile === 'pico2' ? 3 : 5, name);
        for (const {id, machinePreset, files: {rom}} of entries) {
            const board = profile === 'via' ? machinePreset === 'ack-eater65c02' ? 'gpascal' : 'eater' : profile;
            const image = fileURLToPath(new URL(rom, examples));
            const args = profile === 'stc89' ?
                [displays.includes(device) ? stcDisplay : stcSensorServo, device, image] :
                [verifier, board, device, image];
            const result = spawnSync(process.execPath, args, {encoding: 'utf8'});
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
assert.ok(routes, 'No packaged firmware matches the selected boards and devices');
console.log(JSON.stringify({routes, cases, failures}));
process.exitCode = failures ? 1 : 0;
