// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-startup-budget.mjs');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};

function run (build, inputs = []) {
    const result = spawnSync(build.elfPath, ['--probe', build.work, ...inputs], {env, encoding: 'utf8', timeout: 10000});
    assert.ifError(result.error);
    return result;
}

const ordinary = await buildArcadeProbe(`
let total = 0
function count() {
    for (let i = 0; i < 6000; i++) { total += 1 }
}
count()
count()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    count()
    count()
})
`, join(output, 'shared-ordinary-budget'), 'shared-ordinary-budget.ts', null, host);
assert.equal(run(ordinary, ['wait=20']).status, 0);
const ordinaryFailure = run(ordinary, ['+a']);
assert.equal(ordinaryFailure.status, 1, ordinaryFailure.stderr);
assert.match(ordinaryFailure.stderr, /shared-ordinary-budget\.ts:4: Arcade loop budget exceeded in one event/);

const resumed = await buildArcadeProbe(`
let total = 0
for (let i = 0; i < 1000001; i++) { total += 1 }
pause(10)
for (let i = 0; i < 1000000; i++) { total += 1 }
scene.setBackgroundColor(8)
`, join(output, 'shared-startup-budget'), 'shared-startup-budget.ts', null, host);
const startupFailure = run(resumed, ['wait=20']);
assert.equal(startupFailure.status, 1, startupFailure.stderr);
assert.match(startupFailure.stderr, /shared-startup-budget\.ts:5: Arcade startup loop budget exceeded/);

const closing = await buildArcadeProbe(`
let total = 0
while (true) { total += 1 }
`, join(output, 'startup-quit'), 'startup-quit.ts', null, host);
const entry = 'void arcade_start(void) {';
assert.ok(closing.c.includes(entry));
const queueQuit = 'SDL_Event quit = {.type = SDL_QUIT}; if (SDL_PushEvent(&quit) != 1) exit(EXIT_FAILURE);';
const quitSource = join(closing.work, 'quit.c');
await writeFile(quitSource, '#include <SDL.h>\n' + closing.c.replace(entry, entry + '\n    ' + queueQuit));
execFileSync(host.cc, [...host.flags, quitSource, host.object, ...host.libraries, '-lm', '-o', closing.elfPath]);
const quitResult = run(closing, ['wait=20']);
assert.equal(quitResult.status, 0, quitResult.stderr);
assert.equal(quitResult.stdout, '');

const budgets = {eventDiagnostic: ordinaryFailure.stderr.trim(), startupDiagnostic: startupFailure.stderr.trim(),
    startupQuit: 'exited successfully before first frame'};
const receipt = {budgets};
const archivePath = process.env.BW_ARCADE_DATETIME_FILES;
if (archivePath) {
    const archive = JSON.parse(await readFile(archivePath, 'utf8'));
    const library = archive['main.ts'];
    const initialization = 'setup(1,5000)';
    assert.ok(library.includes(initialization));
    const display = `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 45)
`;
    const small = library.replace(initialization, 'setup(1,35)') + display + `
if (datetime.datetimet[0].length === 12053) marker.x += 8
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    datetime.getdateinzone(0, (a, b, c, d, e, f, g) => {
        marker.x += a + b + c
        marker.y += d + e + f + g
    })
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    datetime.getdateinzone(12052, (a, b, c, d, e, f, g) => {
        marker.x += a % 10 + b + c % 10
        marker.y += d + e + f % 10 + g % 10
    })
})
`;
    receipt.small = await replay('datetime-small-native-and-makecode', small, 18, {5: '+a', 6: '-a', 12: '+b', 13: '-b'});
    const full = library + display + `
let correct = true
for (const row of datetime.datetimet) {
    if (row.length !== 1825520) correct = false
}
if (datetime.datetimet.length === 7 && correct) marker.x += 8
datetime.getdateinzone(0, (a, b, c, d, e, f, g) => {
    if (a === 1 && b === 1 && c === 3 && d === 7 && e === 7 && f === 1 && g === 1) marker.x += 11
})
datetime.getdateinzone(1825519, (a, b, c, d, e, f, g) => {
    if (a === 31 && b === 12 && c === 5000 && d === 1 && e === 1 && f === 377 && g === 1890492) marker.y += 14
})
`;
    const build = await buildArcadeProbe(full, join(output, 'datetime-full'), 'datetime-full.ts', null, host);
    const statistics = join(build.work, 'time.txt');
    const result = spawnSync('/usr/bin/time', ['-f', '%M %e', '-o', statistics, build.elfPath,
        '--probe', build.work, 'wait=20'], {env, encoding: 'utf8', timeout: 10000});
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    const observations = result.stdout.trim().split('\n').map(line => JSON.parse(line));
    assert.deepEqual(observations.map(frame => frame.sprites.map(({x, y}) => [x, y])), [[[39, 59]], [[39, 59]]]);
    const [peakRSSKiB, elapsedSeconds] = (await readFile(statistics, 'utf8')).trim().split(/\s+/).map(Number);
    assert.ok(peakRSSKiB > 0 && peakRSSKiB < 105000 && Number.isFinite(elapsedSeconds));
    receipt.full = {rows: 7, entriesPerRow: 1825520, first: [1, 1, 3, 7, 7, 1, 1],
        last: [31, 12, 5000, 1, 1, 377, 1890492], peakRSSKiB, elapsedSeconds};
}
await writeFile(join(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify({budgets, full: receipt.full}));
