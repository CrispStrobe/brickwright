import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackInAppRoutes, ackRouteAvailable, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runLinux68k} from '../overlay/scratch-gui/static/musashi/linux68k.mjs';

const loadCompiler = () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
const programs = {
    c: '#include <stdio.h>\nint main(void) { puts("68000"); return 0; }',
    pascal: "program verify(output); begin writeln('68000') end.",
    modula2: "MODULE Verify; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString('68000'); WriteLn END Verify.",
    'ack-basic': '10 PRINT "68000"\n20 END\n'
};

test('Musashi package verifies against the fork manifest', async () => {
    const base = new URL('../overlay/scratch-gui/static/musashi/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('manifest.json', base)));
    assert.match(manifest.source, /^[a-f0-9]{40}$/);
    for (const [file, info] of Object.entries(manifest.files)) {
        const bytes = await readFile(new URL(file, base));
        assert.equal(bytes.length, info.bytes, file);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), info.sha256, file);
    }
});

test('each ACK Linux 68K profile compiles and executes with the packaged tools', async t => {
    for (const [language, source] of Object.entries(programs)) {
        await t.test(language, async () => {
            const route = ackInAppRoutes(language).find(item => item.platform === 'linux68k');
            assert.ok(route);
            assert.equal(ackRouteAvailable(language, 'i8086', 'linux68k'), false);
            const bytes = await compileAck(source, route, {loadCompiler});
            const result = await runLinux68k(bytes);
            assert.equal(result.exitCode, 0);
            assert.equal(result.stderr, '');
            assert.equal(result.stdout, '68000\n');
        });
    }
});
