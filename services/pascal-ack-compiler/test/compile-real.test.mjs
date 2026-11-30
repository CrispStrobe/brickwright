// Optional REAL ACK compilation checks. No generated binary is executed here.
// Enable explicitly with ACKDIR=/path/to/staging or ACK_BIN=/path/to/ack.
// ACK_REQUIRE_REAL=1 prevents skips in CI. A configured but broken compiler
// always fails; only optional absent configuration skips.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileResponse} from '../lib/compile-ack.js';
import {compilePascalToCom} from '../lib/compile-pascal.js';

const enabled = Boolean(process.env.ACKDIR || process.env.ACK_BIN);
const required = process.env.ACK_REQUIRE_REAL === '1';
const options = {skip: enabled || required ? false : 'real ACK not configured (set ACKDIR or ACK_BIN)'};
const SOURCES = {
    c: '#include <stdio.h>\nint main(void) { puts("ACK service ok"); return 0; }\n',
    pascal: "program hello(output); begin writeln('ACK service ok') end.\n",
    modula2: "MODULE hello; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString('ACK service ok'); WriteLn END hello.\n",
    basic: '10 PRINT "ACK service ok"\n20 END\n'
};

for (const platform of ['msdos86', 'cpm', 'z80bench']) {
    for (const [language, source] of Object.entries(SOURCES)) {
        test(`real ACK compiles ${language}/${platform} (compile only)`, options, async () => {
            const {status, body} = await compileResponse({source, language, platform});
            assert.equal(status, 200, JSON.stringify(body));
            assert.equal(body.success, true, JSON.stringify(body));
            assert.equal(body.language, language);
            assert.equal(body.platform, platform);
            assert.equal(body.abi, platform === 'msdos86' ? 'dos' : platform);
            assert.equal(body.format, platform === 'z80bench' ? 'bin' : 'com');
            assert.equal(body.stage, 'compile');
            assert.equal(body.executionVerified, false);
            const bytes = Buffer.from(body.base64, 'base64');
            assert.equal(bytes.length, body.bytes);
            assert.ok(bytes.length > 0 && bytes.length <= (platform === 'z80bench' ? 0x8000 : 0xff00));
            assert.notEqual(bytes.subarray(0, 4).toString('hex'), '7f454c46');
            assert.notEqual(bytes.subarray(0, 2).toString(), 'MZ');
        });
    }
}

test('real ACK preserves the direct Pascal wrapper', options, async () => {
    const result = await compilePascalToCom(SOURCES.pascal);
    assert.equal(result.ok, true, result.stderr);
    assert.ok(result.com instanceof Uint8Array && result.com.length > 0);
});

test('real ACK Pascal syntax diagnostics are learner errors', options, async () => {
    const {status, body} = await compileResponse('program x; begin writeln(');
    assert.equal(status, 200);
    assert.equal(body.success, false);
    assert.ok(body.errors.length > 0);
    assert.equal(body.base64, undefined);
});
