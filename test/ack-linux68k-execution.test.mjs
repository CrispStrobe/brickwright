import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackInAppRoutes, ackRouteAvailable, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runLinux68k} from '../overlay/scratch-gui/static/musashi/linux68k.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack-frontends.js';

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
    assert.equal(manifest.source, '5314281ae0992237bba50e14565e245a744f328a');
    assert.ok(manifest.files['SoftFloat-3e-LICENSE.txt']);
    for (const [file, info] of Object.entries(manifest.files)) {
        const bytes = await readFile(new URL(file, base));
        assert.equal(bytes.length, info.bytes, file);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), info.sha256, file);
    }
});

for (const language of ['fortran', 'occam', 'algol68']) {
    test(`${language} Linux 68K gallery runs both lessons at both optimization levels`, async () => {
        const route = ackInAppRoutes(language).find(item => item.platform === 'linux68k');
        const lessons = examples.filter(item => item.language === language && item.routes.includes('ack:linux68k'));
        assert.equal(lessons.length, 2);
        assert.equal(ackRouteAvailable(language, 'i8086', 'linux68k'), false);
        for (const lesson of lessons) {
            assert.equal(lesson.machine, null);
            assert.equal(lesson.runProfile, 'bw-ack-in-app-linux68k-run');
            for (const optimize of [0, 1]) {
                const bytes = await compileAck(lesson.source.trimEnd(), route, {loadCompiler, optimize});
                const {stdout, stderr, exitCode} = await runLinux68k(bytes);
                const text = lesson.id.endsWith('-greeting') ? 'HELLO\n' : '14\n';
                assert.deepEqual({stdout, stderr, exitCode}, {stderr: '', exitCode: 0,
                    stdout: language === 'algol68' ?
                        `STARTING ...\n${text}\n ... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION\n` : text});
            }
        }
    });
}

test('Linux 68K guest cannot open files through the console runner', async () => {
    const route = ackInAppRoutes('c').find(item => item.platform === 'linux68k');
    const source = `#include <fcntl.h>
#include <stdio.h>
int main(void) {
    if (open("guest-test.txt", O_RDONLY) != -1) return 7;
    puts("guest open denied");
    return 0;
}`;
    const bytes = await compileAck(source, route, {loadCompiler});
    const {stdout, stderr, exitCode} = await runLinux68k(bytes);
    assert.deepEqual({stdout, stderr, exitCode}, {stdout: 'guest open denied\n', stderr: '', exitCode: 0});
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
