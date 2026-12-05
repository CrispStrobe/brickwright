// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createKim1BasicTerminal} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-basic.js';

const [directory] = process.argv.slice(2);
assert.ok(directory, 'Pass the staged KIM-1 Vercel deployment directory.');
const {default: handler} = await import(pathToFileURL(resolve(directory, 'api/compile.mjs')).href);
const origin = 'tauri://localhost';
process.env.BW_KIM1_EDITOR_ORIGINS = origin;
const server = createServer(handler).listen(0, '127.0.0.1');
await once(server, 'listening');
const root = `http://127.0.0.1:${server.address().port}`;
const endpoint = root + '/compile/kim1';
const post = (body, editor = origin) => fetch(endpoint, {method: 'POST',
    headers: {'Content-Type': 'application/json', Origin: editor}, body});
const program = source => JSON.stringify({source, contract: 1});

try {
    for (const route of ['/compile/kim1', '/api/compile']) {
        const response = await fetch(root + route, {method: 'OPTIONS', headers: {Origin: origin}});
        assert.equal(response.status, 204);
        assert.equal(response.headers.get('access-control-allow-origin'), origin);
    }
    assert.equal((await fetch(root + '/extra', {method: 'OPTIONS', headers: {Origin: origin}})).status, 404);
    assert.equal((await post(program('END'), 'https://other.invalid')).status, 403);
    assert.equal((await post(program('x'.repeat(65_536)))).status, 413);
    assert.equal((await post('{')).status, 400);
    const invalid = await post(program('PRINT 1.25'));
    assert.equal(invalid.status, 422);
    assert.equal((await invalid.json()).line, 1);

    const response = await post(program('PRINT "VERCEL BUNDLE READY"\nEND'));
    const image = await response.json();
    assert.equal(response.status, 200, JSON.stringify(image));
    assert.deepEqual([image.contract, image.target], [1, 'kim1']);
    const terminal = await createKim1BasicTerminal(image.hex);
    try {
        let transcript;
        terminal.subscribe(value => { transcript = value; });
        await terminal.prepare();
        assert.match(transcript, /KIM>[\s\S]*VERCEL BUNDLE READY\r\n\r\nKIM>$/);
    } finally {
        terminal.dispose();
    }
    console.log('The staged Vercel handler compiled with its bundled cc65 and ran in Brickwright’s KIM-1 terminal.');
} finally {
    await new Promise(resolveClose => server.close(resolveClose));
}
