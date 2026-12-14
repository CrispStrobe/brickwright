// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {verifyWired386DXBuild} from '../scripts/lib/wired-386dx-build.mjs';

const base = 'http://127.0.0.1:8242/preview/';
const build = 'brickwright-build.json';
const sources = 'static/licenses/bw-packages.sources.json';
const app = 'a'.repeat(40);
const board = 'b'.repeat(40);
const ui = 'c'.repeat(40);
const env = {CI: 'true', GITHUB_SHA: app, BW_WIRED_386DX_BOARD_SHA: board, BW_WIRED_386DX_UI_SHA: ui};

function serveCandidate () {
    const manifest = {schema: 2, product: 'Brickwright', commit: app.slice(0, 7)};
    const notices = {schemaVersion: 1, packages: [
        {name: 'bw-board', commit: board}, {name: 'bw-circuit-ui', commit: ui}
    ]};
    const requests = [];
    const fetchImpl = async (url, options) => {
        requests.push(url.href);
        assert.equal(options.cache, 'no-store');
        assert.equal(options.redirect, 'error');
        assert.equal(options.signal.aborted, false);
        if (url.href === base + build) return Response.json(manifest);
        if (url.href === base + sources) return Response.json(notices);
        return new Response(null, {status: 404});
    };
    return {manifest, notices, requests, fetchImpl};
}

test('reads the app and both emitted pins from the same deployed subdirectory', async () => {
    const {requests, fetchImpl} = serveCandidate();
    assert.deepEqual(await verifyWired386DXBuild(base, {env, fetchImpl}), {commit: 'aaaaaaa', board, ui});
    assert.deepEqual(requests, [base + build, base + sources]);
});

test('allows an unbound local build when no CI metadata was supplied', async () => {
    const {manifest, fetchImpl} = serveCandidate();
    manifest.commit = '12345678';
    assert.deepEqual(await verifyWired386DXBuild(base, {env: {}, fetchImpl}), {commit: '12345678', board, ui});
});

for (const variable of ['GITHUB_SHA', 'BW_WIRED_386DX_BOARD_SHA', 'BW_WIRED_386DX_UI_SHA']) {
    test(`rejects missing CI ${variable} before fetching or starting the browser`, async () => {
        const {requests, fetchImpl} = serveCandidate();
        await assert.rejects(verifyWired386DXBuild(base, {env: {...env, [variable]: ''}, fetchImpl}),
            /Expected a full .* commit/);
        assert.deepEqual(requests, []);
    });
}

test('rejects a stale app build before reading package notices', async () => {
    const {manifest, requests, fetchImpl} = serveCandidate();
    manifest.commit = '1234567';
    await assert.rejects(verifyWired386DXBuild(base, {env, fetchImpl}), /Brickwright build belongs to a different commit/);
    assert.deepEqual(requests, [base + build]);
});

test('rejects another product even with a matching commit', async () => {
    const {manifest, fetchImpl} = serveCandidate();
    manifest.product = 'Other app';
    await assert.rejects(verifyWired386DXBuild(base, {env, fetchImpl}), /schema-2 Brickwright build/);
});

for (const [index, name] of ['bw-board', 'bw-circuit-ui'].entries()) {
    test(`rejects a stale ${name} even when the app commit matches`, async () => {
        const {notices, fetchImpl} = serveCandidate();
        notices.packages[index].commit = 'f'.repeat(40);
        await assert.rejects(verifyWired386DXBuild(base, {env, fetchImpl}),
            error => error.message.includes(`Served ${name} belongs to a different commit`));
    });
}

test('rejects a duplicate notice regardless of which entry has the expected pin', async () => {
    const {notices, fetchImpl} = serveCandidate();
    notices.packages.unshift({name: 'bw-board', commit: 'f'.repeat(40)});
    await assert.rejects(verifyWired386DXBuild(base, {env, fetchImpl}), /exactly one notice for bw-board/);
});

test('rejects a missing notice when the other supplier pin matches', async () => {
    const {notices, fetchImpl} = serveCandidate();
    notices.packages.pop();
    await assert.rejects(verifyWired386DXBuild(base, {env, fetchImpl}), /exactly one notice for bw-circuit-ui/);
});

test('rejects a truncated supplier hash even in a local run', async () => {
    const {notices, fetchImpl} = serveCandidate();
    notices.packages[1].commit = ui.slice(0, 7);
    await assert.rejects(verifyWired386DXBuild(base, {env: {}, fetchImpl}), /Invalid commit in the bw-circuit-ui notice/);
});

test('reports the URL and status when the server omits the package notices', async () => {
    const {fetchImpl} = serveCandidate();
    const fetchWithoutNotices = (url, options) => url.href === base + sources ?
        new Response(null, {status: 404}) : fetchImpl(url, options);
    await assert.rejects(verifyWired386DXBuild(base, {env, fetchImpl: fetchWithoutNotices}),
        /static\/licenses\/bw-packages\.sources\.json \(HTTP 404\)/);
});

test('the hosted workflow exercises all three lessons from its existing app server when requested', () => {
    const workflow = readFileSync(new URL('../.github/workflows/kim1-app.yml', import.meta.url), 'utf8');
    assert.match(workflow, /workflow_dispatch:\s+inputs:\s+wired_386dx:\s+description: [^\n]+\s+type: boolean\s+default: false/);
    assert.match(workflow, /npm run verify:bwboard-ci/);
    const step = workflow.split('      - name: Exercise all three wired 386DX lessons in the built app\n')[1]?.split('\n      - ')[0];
    assert.ok(step);
    assert.match(step, /!cancelled\(\) && steps\.serve_app\.outcome == 'success' && inputs\.wired_386dx == true/);
    assert.match(step, /BW_WIRED_386DX_BOARD_SHA: \$\{\{ steps\.pins\.outputs\.bw-board \}\}/);
    assert.match(step, /BW_WIRED_386DX_UI_SHA: \$\{\{ steps\.pins\.outputs\.bw-circuit-ui \}\}/);
    assert.match(step, /set -euo pipefail/);
    assert.match(step, /verify-wired-386dx-com1-browser\.mjs http:\/\/127\.0\.0\.1:8242\/ --irq 2>&1 \| tee artifacts\/kim1-app\/wired-386dx-browser\.log/);
    assert.ok(workflow.indexOf('id: serve_app') < workflow.indexOf(step));
    assert.ok(workflow.indexOf(step) < workflow.indexOf('uses: actions/upload-artifact'));
});
