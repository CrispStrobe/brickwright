// SPDX-License-Identifier: BSD-3-Clause
// The opt-in reference font layer: the lock names the pinned BBCSDL lib/
// fonts, each with the notice embedded in its own name table, and the
// stager refuses outputs that exist or overlap its inputs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdir, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {REFERENCE_FONT_LOCK, stageReferenceFonts, validateReferenceFontLock} from '../src/sdl-reference-fonts.mjs';

const lock = JSON.parse(readFileSync(REFERENCE_FONT_LOCK, 'utf8'));
const copy = () => structuredClone(lock);

test('the reference font lock names the pinned lib/ fonts, each with its embedded notice', () => {
    validateReferenceFontLock(lock);
    assert.equal(lock.bbcSDL.commit.length, 40);
    assert.deepEqual(lock.files.map(file => file.path), ['lib/Bedstead-ext.otf', 'lib/Bedstead.otf', 'lib/DejaVuSans-Oblique.ttf',
        'lib/DejaVuSans.ttf', 'lib/DejaVuSansMono.ttf', 'lib/FreeMono.ttf', 'lib/FreeSans.ttf', 'lib/FreeSerif.ttf', 'lib/Unifont.otf']);
    assert.equal(lock.files.length, 9);
    // Copyleft fonts are recorded as such: this layer stays opt-in.
    assert.ok(lock.files.filter(file => /GPL/.test(file.license)).length >= 3);
});

test('tampered font locks are refused', () => {
    const cases = [
        lock => { lock.files[0].path = 'fonts/x.ttf'; lock.files[0].sourcePath = 'fonts/x.ttf'; },
        lock => { lock.files[0].path = 'lib/other.ttf'; },
        lock => { lock.files[0].sha256 = 'x'; },
        lock => { lock.files.push({...lock.files[0]}); },
        lock => { lock.embeddedNotices.pop(); },
        lock => { lock.embeddedNotices[0].text += ' '; },
        lock => { lock.embeddedNotices[0].path = 'lib/notice.txt'; },
        lock => { lock.embeddedNotices[0].sourceNameId = 1; },
        lock => { lock.bbcSDL.commit = 'main'; }];
    for (const [i, tamper] of cases.entries()) {
        const changed = copy(); tamper(changed);
        assert.throws(() => validateReferenceFontLock(changed), Error, String(i));
    }
});

test('font staging refuses an existing output and outputs that overlap an input', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-fonts-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const pack = join(directory, 'pack'), upstream = join(directory, 'upstream');
    await mkdir(pack); await mkdir(upstream); await mkdir(join(directory, 'exists'));
    await assert.rejects(stageReferenceFonts({upstream, runtimePack: pack, output: join(directory, 'exists')}), /already exists/);
    await assert.rejects(stageReferenceFonts({upstream, runtimePack: pack, output: join(pack, 'inside')}), /overlap/);
    await assert.rejects(stageReferenceFonts({upstream, runtimePack: pack, output: join(upstream, 'inside')}), /overlap/);
    await assert.rejects(stageReferenceFonts({upstream, runtimePack: pack}), TypeError);
});
