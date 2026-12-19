// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFile, execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {copyFile, mkdir, readFile, readdir, stat, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {promisify} from 'node:util';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';
import {packageArcadeProbe, verifyArcadePackageDirectory} from './package.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-persistent-scores.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const source = `let candidate = -10
let win = true
controller.right.onEvent(ControllerButtonEvent.Pressed, () => { candidate = 42 })
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    candidate = -20
    game.setGameOverScoringType(game.ScoringType.LowScore)
})
controller.up.onEvent(ControllerButtonEvent.Pressed, () => { candidate = 88; win = false })
controller.down.onEvent(ControllerButtonEvent.Pressed, () => {
    candidate = 99
    game.setGameOverScoringType(game.ScoringType.None)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    info.setScore(info.highScore())
    game.gameOver(false)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    info.setScore(candidate)
    game.gameOver(win)
})
`;
const input = join(output, 'game.ts'), archive = join(output, 'game.tar.gz');
await writeFile(input, source);
await packageArcadeProbe({input, output: archive});
execFileSync('tar', ['-xzf', archive, '-C', output]);
const app = join(output, 'arcade-app');
const manifest = await verifyArcadePackageDirectory(app);
const executable = join(app, 'arcade-probe'), relocated = join(output, 'renamed-game');
await copyFile(executable, relocated);
const rebuilt = join(output, 'rebuilt-from-archive');
const compilerArgs = manifest.buildInputs.arguments.map(arg => arg.replaceAll('$RUNTIME', join(app, 'runtime'))
    .replaceAll('$SDL_PREFIX', process.env.BW_ARCADE_PROBE_SDL_PREFIX || ''));
execFileSync(process.env.BW_ARCADE_PROBE_CC || 'cc', [...compilerArgs.slice(0, -1), rebuilt], {cwd: app});
const host = compileArcadeProbeHost(join(output, 'host.o'));
const changed = await buildArcadeProbe(source.replace('candidate = -10', 'candidate = -9'),
    join(output, 'changed'), 'changed.ts', null, host);

const env = (data, persist = true) => ({...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy',
    XDG_DATA_HOME: data, BW_ARCADE_RESTART_BEST: '', BW_ARCADE_PROBE_PERSIST_SCORES: persist ? '1' : ''});
const execute = promisify(execFile);
const records = [];
const data = join(output, 'score-data');
await mkdir(data);
const directory = join(data, 'Brickwright', 'Arcade');
async function run (name, commands, binary = executable, home = data, persist = true) {
    const frames = join(output, name);
    await mkdir(frames);
    const result = await execute(binary, ['--probe', frames, ...commands],
        {env: env(home, persist), encoding: 'utf8', timeout: 5000});
    const last = JSON.parse(result.stdout.trim().split('\n').at(-1));
    records.push({name, last, stderr: result.stderr});
    return {...last, stderr: result.stderr};
}
async function ranked (name, commands, expected, binary, home) {
    const {score, bestScore, newBest} = await run(name, commands, binary, home);
    assert.deepEqual([score, bestScore, newBest], expected, name);
}

await ranked('first-negative', ['a'], [-10, -10, true]);
const [scoreFile] = (await readdir(directory)).filter(name => name.endsWith('.score'));
const scorePath = join(directory, scoreFile);
assert.match(scoreFile, /^[0-9a-f]{64}\.score$/);
assert.equal((await stat(scorePath)).mode & 0o777, 0o600);
assert.equal(await readFile(scorePath, 'utf8'), 'BWAS1 -10\n');
assert.equal((await run('read-on-reopen', ['b'], relocated)).score, -10);
assert.equal((await run('read-on-rebuild', ['b'], rebuilt)).score, -10);
await ranked('equal-is-not-new', ['a'], [-10, -10, false], relocated);
await ranked('higher-replaces', ['right', 'a'], [42, 42, true]);
await ranked('lower-ignored', ['a'], [-10, 42, false]);
const loss = await run('loss-ignored', ['up', 'a']);
assert.equal(loss.win, false);
assert.equal(loss.bestScore, undefined);
const unranked = await run('unranked-ignored', ['down', 'a']);
assert.equal(unranked.score, 99);
assert.equal(unranked.bestScore, undefined);
assert.equal(await readFile(scorePath, 'utf8'), 'BWAS1 42\n');
await ranked('low-ranking', ['left', 'a'], [-20, -20, true]);
assert.equal((await run('read-low-on-reopen', ['b'])).score, -20);

await ranked('different-game-isolated', ['a'], [-9, -9, true], changed.elfPath);
assert.equal(await readFile(scorePath, 'utf8'), 'BWAS1 -20\n');
assert.equal((await run('probe-no-persistence', ['b'], executable, data, false)).score, 0);
await writeFile(scorePath, 'BWAS1 2147483648\n');
const temporary = scorePath.replace(/\.score$/, '.tmp');
await writeFile(temporary, 'abandoned temporary bytes\n');
assert.equal((await run('invalid-score-defaults-zero', ['b'])).score, 0);
await ranked('repair-invalid-score', ['a'], [-10, -10, true]);
assert.equal(await readFile(scorePath, 'utf8'), 'BWAS1 -10\n');
assert.ok(!(await readdir(directory)).some(name => name.endsWith('.tmp')));

const concurrent = join(output, 'concurrent-data');
await mkdir(concurrent);
await Promise.all([
    run('concurrent-low', ['a'], executable, concurrent),
    run('concurrent-high', ['right', 'a'], executable, concurrent)
]);
assert.equal((await run('concurrent-result', ['b'], executable, concurrent)).score, 42);

const blocked = join(output, 'blocked-data');
await writeFile(blocked, 'regular file');
const fallback = await run('unavailable-storage', ['a'], executable, blocked);
assert.equal(fallback.bestScore, -10);
assert.match(fallback.stderr, /could not save the best score/);
for (const [mode, home] of [['persistent', concurrent], ['session-only', blocked]]) {
    const afterRestart = join(output, mode + '-restart-output');
    await mkdir(afterRestart);
    const result = await run(mode + '-restart',
        ['right', 'a', 'wait=1000', '+b@20', 'restart:' + afterRestart, 'b'], executable, home);
    assert.deepEqual([result.score, result.win], [42, false], mode);
}

const startup = await buildArcadeProbe('info.setScore(17)\ngame.gameOver(true)\n',
    join(output, 'startup'), 'startup.ts', null, host);
const ordinaryHome = join(output, 'ordinary-data');
await mkdir(ordinaryHome);
const ordinary = spawn(startup.elfPath, [], {env: env(ordinaryHome, false), stdio: 'ignore'});
const exited = once(ordinary, 'exit');
try {
    const path = join(ordinaryHome, 'Brickwright', 'Arcade');
    let scores = [];
    for (let attempt = 0; attempt < 100 && !scores.length; attempt++) {
        scores = (await readdir(path).catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return [];
        })).filter(name => name.endsWith('.score'));
        if (!scores.length) await delay(25);
    }
    assert.equal(scores.length, 1);
    assert.equal(await readFile(join(path, scores[0]), 'utf8'), 'BWAS1 17\n');
} finally {
    ordinary.kill();
    await exited;
}
await ranked('ordinary-startup-reopen', ['wait=20'], [17, 17, false], startup.elfPath, ordinaryHome);

await writeFile(join(output, 'receipt.json'), JSON.stringify({records}, null, 2) + '\n');
console.log(`${records.length} persistent-score process checks passed.`);
