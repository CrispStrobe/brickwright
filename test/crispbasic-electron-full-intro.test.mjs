// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createWasmSession} from '../packages/crisp-basic/browser.mjs';
import {loadFullIntro} from '../overlay/scratch-gui/src/lib/bw-basic/electron-full-intro.js';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';

const [{files}, editions] = await Promise.all([createCrispBasicPackage(undefined, {bundled: true}), starterEditions()]);
const base = 'https://local.example/workbench/';
const asset = url => files.get(url.pathname.slice('/workbench/static/crispbasic/'.length));
const launch = async language => {
    const requests = [];
    const intro = await loadFullIntro(language, {base, fetcher: async (url, {redirect}) => {
        assert.equal(redirect, 'error');
        assert.ok(url.href.startsWith(base + 'static/crispbasic/electron/'));
        requests.push(url.href);
        return new Response(asset(url));
    }});
    const children = editions.filter(item => item.id !== 'intro' && item.language === language);
    assert.deepEqual(requests.sort(), children.map(({id}) =>
        base + 'static/crispbasic/electron/' + id + '-' + language + '.bas').sort());
    const menu = files.get('electron/intro-' + language + '.bas').toString('utf8')
        .replace('ELECTRON STARTER"', 'MY MENU"');
    return {intro, children, menu};
};

for (const language of ['en', 'de']) {
    test('full INTRO runs all 18 named companions and keeps edits on return and language switch · ' + language,
        {timeout: 120000}, async t => {
            const {intro, children, menu} = await launch(language);
            const session = createWasmSession({
                moduleURL: new URL('../services/crispbasic-browser/crispbasic.mjs', import.meta.url), sound: false
            });
            t.after(() => session.dispose());
            const steps = children.flatMap(({id, input, anchor}, index) => [
                ['intro', (index === 0 ? ' ' : '') + id + '\r', 'MY MENU'], [id, input, anchor]
            ]);
            const de = language === 'de';
            steps.push(['intro', 'l\r', de ? 'besucht' : 'visited'], ['intro', 'q\r', de ? 'visited' : 'besucht']);
            let remaining = 8 * 1024 * 1024;
            const result = await intro.run(menu, {
                timeoutMs: 90000, maxOutputBytes: remaining, current: () => true,
                async execute (source, options) {
                    const [id, input, anchor] = steps.shift();
                    const locale = steps.length ? language : de ? 'en' : 'de';
                    assert.equal(options.filename, id + '-' + locale + '.bas');
                    assert.equal(options.maxOutputBytes, remaining);
                    const output = await session.run(source, {...options, input});
                    assert.equal(output.status, 'completed', JSON.stringify(output.error));
                    assert.ok(output.text.includes(anchor), options.filename + ' missing ' + anchor);
                    if (id === 'intro') assert.ok(output.text.includes('MY MENU'));
                    remaining -= output.output.length;
                    return output;
                }
            });
            assert.equal(result.status, 'completed');
            assert.equal(steps.length, 0);
            const sdl = intro.sdl(menu);
            assert.equal(sdl.match(/^DATA "(?:menu\/)?[a-z-]+\.bbc",\d+$/gm).length, 38);
            assert.equal(sdl.match(/^DEF PROCstarterMenuReturn$/gm).length, 36);
            assert.equal(sdl.match(/"MY MENU"/g).length, 2);
        });
}

test('a failed companion digest or cancelled request cannot prepare a partial INTRO', async () => {
    await assert.rejects(loadFullIntro('en', {base, fetcher: async url => {
        const bytes = Buffer.from(asset(url));
        if (url.pathname.endsWith('/piano-en.bas')) bytes[0] ^= 1;
        return new Response(bytes);
    }}), /verification/);
    await assert.rejects(loadFullIntro('de', {base, signal: AbortSignal.abort(),
        fetcher: async url => new Response(asset(url))}), {name: 'AbortError'});
});

test('reject unknown menu destinations and do not start a child on Stop or an invalid trailer', async () => {
    const {intro, menu} = await launch('en');
    const bad = menu.replace('menuNames$(2)="piano"', 'menuNames$(2)="other"');
    assert.throws(() => intro.sdl(bad), /menu/i);
    await assert.rejects(intro.run(bad, {}), /menu/i);
    const output = Uint8Array.of(1, 1, 1, 200, 1, 0, 1, 3, 1, 0, 1, 0, 1, 0);
    const execute = () => ({status: 'completed', exitCode: 0, output});
    await assert.rejects(intro.run(menu, {current: () => true, execute, timeoutMs: 1000}), /Invalid INTRO/);
    let active = true;
    const result = await intro.run(menu, {current: () => active, timeoutMs: 1000, execute: () => {
        active = false;
        return execute();
    }});
    assert.equal(result.status, 'cancelled');
});
