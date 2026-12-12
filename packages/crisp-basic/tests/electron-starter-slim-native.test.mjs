// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {createNativeSession} from '../src/native-session.mjs';
import {packageElectronStarter} from '../scripts/package-electron-starter.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {checkSlimPrograms, journeys, run} from './helpers/electron-starter-slim.mjs';

const make = () => createNativeSession(nativeOptions());
// The console backend omits SOUND. WASM and SDL cover those activities.
await checkSlimPrograms('Native', make, {sound: false});

for (const edition of ['dual', 'single']) {
    test(edition + ' package fits the token and sampled native allocation budgets', async t => {
        const dir = await mkdtemp(join(tmpdir(), 'starter-slim-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        const {manifest, outputDir} = await packageElectronStarter({edition,
            outputDir: join(dir, edition), native: nativeOptions()});
        assert.equal(manifest.edition, edition);
        const programs = manifest.files.filter(file => file.path.endsWith('.bbc'));
        assert.equal(programs.length, 74);
        for (const {path, bytes} of programs) {
            assert.ok(bytes < (edition === 'single' ? 21 : 27) * 1024, path + ' uses ' + bytes + ' token bytes');
        }
        for (const prefix of ['', 'de-']) {
            const standalone = programs.filter(({path}) => !path.includes('/') && path.startsWith('de-') === Boolean(prefix));
            assert.equal(standalone.length, 19);
            const total = standalone.reduce((n, file) => n + file.bytes, 0);
            assert.ok(total < (edition === 'single' ? 235 : 300) * 1024, 'total token bytes ' + total);
            for (const id of ['solver', 'keyboard']) {
                const path = prefix + id;
                const source = await readFile(join(outputDir, path + '.bas'), 'utf8');
                const tokens = standalone.find(file => file.path === path + '.bbc').bytes;
                // DIM -1 samples the allocation above TOP after returning from
                // PROCmain. Exclude probe code. Stack peaks are additional.
                const probe = source.replace('\nPROCmain\nEND\n',
                    '\nPROCmain\nDIM stamp%% -1\nPRINT "AFTER ";stamp%%-TOP\nEND\n');
                const result = await run(make, probe, journeys[id]);
                const sample = Number(result.toString('latin1').match(/AFTER\s*(\d+)/)?.[1]);
                t.diagnostic(`${path} tokens ${tokens}, allocation ${sample}, sum ${tokens + sample}`);
                const kib = id === 'solver' ? (edition === 'single' ? 35 : 41) : (edition === 'single' ? 27 : 33);
                assert.ok(sample > 0 && tokens + sample <= kib * 1024, path + ' exceeds its sampled memory budget');
            }
        }
    });
}
