// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {basicProfilesFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {picoBasicProfileCommands} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';
import {createRetroSession} from '../overlay/scratch-gui/src/lib/retro-chips.js';
import {asciiText, exportPico, probeProfiles, starterEditions} from '../scripts/probe-electron-profiles.mjs';

const assets = new URL('../overlay/scratch-gui/static/', import.meta.url);
const bytes = name => readFile(new URL(name, assets));

test('the profile report separates editor admission from firmware evidence for both languages', async () => {
    const report = await probeProfiles();
    assert.equal(new Set(report.map(row => row.id)).size, 19);
    assert.equal(new Set(report.map(row => row.id + row.language)).size, 38);
    for (const {id, language, input, anchor, admission, sdl, pico, cpc} of report) {
        assert.ok(input.includes('Q') && anchor, id);
        assert.deepEqual([sdl, pico, cpc], [undefined, undefined, undefined]);
        for (const route of ['pico-bbcbasic', 'pico-crispbasic']) {
            const {readable, slim, asciiNumbered} = admission[route];
            assert.equal(readable.status, 'refused');
            assert.equal(slim.status, language === 'en' ? 'admitted' : 'refused');
            assert.equal(asciiNumbered.status, 'admitted');
            assert.ok(asciiNumbered.maxLine <= 240);
        }
        assert.equal(admission['crispbasic-cpc'].asciiNumbered.status, 'admitted');
        assert.equal(admission['cpc6128-basic'].asciiNumbered.status, 'refused');
    }
    await assert.rejects(probeProfiles({activity: 'missing'}), /Unknown activity/);
});

test('PicoBB export preserves the tested command stream and refuses to overwrite a directory', async t => {
    const root = await mkdtemp(join(tmpdir(), 'electron-uart-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const out = join(root, 'listings');
    const editions = await starterEditions();
    await exportPico(out, editions);
    const files = await readdir(out);
    assert.equal(files.length, 34);
    assert.ok(!files.some(name => /intro|piano/.test(name)));
    const profiles = basicProfilesFor('pico').filter(profile => profile.media === 'picobb-rp2040');
    assert.deepEqual(profiles.map(profile => profile.id).sort(), ['pico-bbcbasic', 'pico-crispbasic']);
    await Promise.all(files.map(async file => {
        const {numbered} = editions.find(({id, language}) => (language === 'de' ? 'de-' : '') + id + '.bas' === file);
        const source = await readFile(join(out, file), 'utf8');
        assert.equal(source, asciiText(numbered) + '\n');
        assert.match(source, /^1 REM SPDX-License-Identifier: BSD-3-Clause\n2 PROCmain\n/);
        assert.doesNotMatch(source, /[^\x20-\x7e\n]/);
        for (const profile of profiles) {
            assert.deepEqual(picoBasicProfileCommands(source, profile), [...source.trimEnd().split('\n'), 'RUN']);
        }
    }));
    await assert.rejects(exportPico(out, editions), {code: 'EEXIST'});
});

test('CPC firmware and CPCBasic give different diagnostics for the same MESSAGE listing', async () => {
    const report = await probeProfiles({activity: 'message', cpc: true});
    assert.equal(report.length, 2);
    for (const {cpc} of report) {
        assert.match(cpc.cpcbasic.diagnostic, /Expected = in 2/);
        // CrispBASIC CPC a427a51 (re-vendored with #2647) accepts the slim
        // listing's line 8 that the earlier ROM rejected; it now reaches its menu.
        assert.equal(cpc.slim.error, undefined);
        assert.notEqual(cpc.slim.status, 'interpreter-error');
        assert.equal(cpc.translated.status, 'text-action');
        assert.equal(cpc.translated.observed, true);
        assert.equal(cpc.translated.prompt, true);
    }
});

test('the shared PROCmain entry is rejected by Compact CPC, Compact C64 and the open C64 BASIC ROM', async () => {
    const [{default: create}, os, slot0, slot1, slot2, ext, kernal, basic, chars, prg, charset] = await Promise.all([
        import(new URL('chips/bw-chips.mjs', assets)), bytes('cpc-open/cpc-firmware.rom'),
        bytes('cpc-open/compact-cpc-slot0.rom'), bytes('cpc-open/compact-cpc-slot1.rom'),
        bytes('cpc-open/compact-cpc-slot2.rom'), bytes('cpc-open/cpc-ext.rom'),
        bytes('c64-open/kernal.bin'), bytes('c64-open/basic.bin'), bytes('c64-open/chargen.bin'),
        bytes('c64-open/compact-c64.prg'), bytes('cpcbasic/cpcCharset.js')
    ]);
    const core = await create();
    const glyphs = runInNewContext(charset.toString() + '\n;cpcBasicCharset');
    const byRows = new Map(glyphs.slice(32, 127).map((g, i) => [g.join(','), String.fromCharCode(i + 32)]).reverse());
    const source = '1 REM SPDX-License-Identifier: BSD-3-Clause\n2 PROCmain\n3 END\n4 DEF PROCmain\n5 PRINT 42\n6 ENDPROC';
    for (const profile of ['compact-cpc', 'compact-c64', 'c64-basic']) {
        const cpc = profile === 'compact-cpc';
        // The re-vendored Compact CPC needs all three upper slots plus the firmware's
        // extension ROM in slot 7, as loadCompactCpcRoms ships them (#2647).
        const roms = cpc ? {os, basic: slot0, upper: [{slot: 1, bytes: slot1}, {slot: 2, bytes: slot2}, {slot: 7, bytes: ext}]} :
            {kernal, basic, chars, prg: profile === 'compact-c64' ? prg : null};
        let tick;
        const session = await createRetroSession({profile, core, roms, source, audio: false,
            schedule: fn => { tick = fn; return 1; }, unschedule: () => {}});
        try {
            for (let i = 0; i < 100; i++) tick();
            const screen = Array.from({length: 1000}, (_, index) => {
                if (!cpc) {
                    const b = session.peek(0x400 + index);
                    return b >= 1 && b <= 26 ? String.fromCharCode(b + 64) :
                        b >= 32 && b <= 90 ? String.fromCharCode(b) : ' ';
                }
                const glyph = Array.from({length: 8}, (_, line) => {
                    const a = 0xc000 + 0x800 * line + 2 * index;
                    return (session.screen(a) & 0xf0) | (session.screen(a + 1) >> 4);
                });
                return byRows.get(glyph.join(',')) ?? '?';
            }).join('');
            assert.match(screen, /syntax +error in 2\b/i, profile);
        } finally {
            session.stop();
        }
    }
});
