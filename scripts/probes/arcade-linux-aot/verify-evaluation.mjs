// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {resolveProjectInputs} from '../../lib/pxt-node.mjs';
import {readArcadeProbeProject} from './project.mjs';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, hostDirectory} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-evaluation.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const source = await readFile(join(hostDirectory, 'ordered-evaluation-game.ts'), 'utf8');
const steps = ['wait=20', '+a@20', '-a@20', '+b@20', '-b@20', 'wait=20', 'wait=20', '+left@20', '-left@20'];
const edges = new Map(steps.flatMap((step, index) => {
    const match = /^([+-])(a|b|left)@20$/.exec(step);
    if (!match) return [];
    return [[index * 2 + 1, {button: match[2].length === 1 ? match[2].toUpperCase() : match[2], down: match[1] === '+'}]];
}));
let pxt;
await recordOriginal(source, [{name: 'evaluation', edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
    {fps: 100, seconds: 0.22, seed: 1}, (_name, result) => { pxt = result; });
assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));

const cases = [];
for (const cc of (process.env.BW_ARCADE_EVALUATION_COMPILERS || 'cc').split(',')) {
    process.env.BW_ARCADE_PROBE_CC = cc;
    const run = await buildArcadeProbe(source, join(output, `compiler-${cases.length}`), 'ordered-evaluation-game.ts');
    const trace = execFileSync(run.elfPath, ['--probe', run.work, ...steps], {env, encoding: 'utf8', timeout: 5000})
        .trim().split('\n').map(line => JSON.parse(line));
    const frames = [];
    for (const [index, frame] of trace.entries()) {
        const sample = pxt.samples[index * 2];
        const expected = pxt.frames[sample.frame];
        const rgb = Buffer.concat(Array.from(expected.pix, pixel => Buffer.from(expected.palette[parseInt(pixel, 16)], 'hex')));
        const actual = await readFile(join(run.work, 'frame-' + index + '.rgb'));
        const nativePoses = frame.sprites.map(({x, y}) => [x, y]);
        const pxtPoses = sample.sprites.map(({x, y}) => [x, y]);
        assert.deepEqual(nativePoses, pxtPoses, `${cc} frame ${index} at PXT ${sample.t} ms`);
        assert.equal(sha256(actual), sha256(rgb), `${cc} frame ${index} at PXT ${sample.t} ms`);
        frames.push({frame: index, pxtMs: sample.t, sha256: sha256(actual), sprites: nativePoses});
    }
    cases.push({compiler: cc, frames});
}
const latin = 'scene.setBackgroundColor(8)\ngame.splash("Veïns a la ciutat", "Útěk a Straße")\n' +
    'game.showLongText("Süd, français, português, için a město", DialogLayout.Bottom)\n';
let localized;
await recordOriginal(latin, [{name: 'latin', edgesAt: index => index === 5 ? [{button: 'A', down: true}] :
    index === 9 ? [{button: 'A', down: false}] : []}],
{fps: 100, seconds: 0.18}, (_name, result) => { localized = result; });
assert.equal(localized.status, 'ok', JSON.stringify(localized).slice(0, 1000));
const latinBuild = await buildArcadeProbe(latin, join(output, 'latin-dialogs'), 'latin-dialogs.ts');
execFileSync(latinBuild.elfPath, ['--probe', latinBuild.work, 'wait=20', 'wait=20', '+a@20', 'wait=20', '-a@20'],
    {env, timeout: 5000});
const localizedFrames = [];
for (const [native, sample] of [[1, 2], [5, 10]]) {
    const marked = localized.samples[sample];
    const expected = localized.frames[marked.frame];
    const rgb = Buffer.concat(Array.from(expected.pix, pixel => Buffer.from(expected.palette[parseInt(pixel, 16)], 'hex')));
    const actual = await readFile(join(latinBuild.work, 'frame-' + native + '.rgb'));
    assert.equal(sha256(actual), sha256(rgb), 'Localized dialog at PXT ' + marked.t + 'ms');
    localizedFrames.push({frame: native, pxtMs: marked.t, sha256: sha256(actual)});
}
const galleryPath = join(hostDirectory, 'project-images');
const galleryProject = Object.fromEntries(await Promise.all(['main.ts', 'images.g.jres', 'pxt.json'].map(async name =>
    [name, await readFile(join(galleryPath, name), 'utf8')])));
const config = JSON.parse(galleryProject['pxt.json']);
const {generatedRootFiles} = await resolveProjectInputs('arcade', galleryProject);
const current = generatedRootFiles['images.g.ts'];
const firstEmpty = current.indexOf('helpers._registerFactory("song"');
assert.ok(firstEmpty > 0, 'Expected the pinned empty factory after the image factory');
const legacy = current.slice(0, firstEmpty) + '}\n';
const legacyConfig = JSON.stringify({...config, targetVersions: {target: '1.3.49', targetId: 'arcade'},
    testFiles: ['test.ts'], files: [...config.files, 'images.g.ts']});
const validate = candidate => readArcadeProbeProject(join(galleryPath, 'pxt.json'), async path => {
    const name = basename(path);
    if (name === 'images.g.ts') return candidate;
    if (name === 'pxt.json') return legacyConfig;
    assert.notEqual(name, 'test.ts', 'Legacy test sources are outside the production manifest');
    return galleryProject[name];
});
await validate(current);
await validate(legacy);
const changed = legacy.replace(/(case ")[^"]+/, '$1stale example');
assert.notEqual(changed, legacy);
await assert.rejects(validate(changed), /Generated companion differs from pinned MakeCode output/);
const nonempty = current.replace(/(helpers\._registerFactory\("song"[\s\S]*?return )null/, '$1img`2`');
assert.notEqual(nonempty, current);
await assert.rejects(validate(nonempty), /Generated companion differs from pinned MakeCode output/);
const galleries = {current: sha256(current), legacy: sha256(legacy), staleResourceRejected: true, nonemptyFactoryRejected: true};
await writeFile(join(output, 'receipt.json'), JSON.stringify({sourceSha256: sha256(source), cases, localizedFrames, galleries}, null, 2) + '\n');
console.log(`${cases.length} C compiler(s), ${cases[0].frames.length} exact PXT frame comparisons each`);
