// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {CodeLanguageServiceSession, codeLanguageCapabilities, loadCodeLanguageProvider}
    from '../overlay/scratch-gui/src/lib/code-language-service.js';

const profile = {language: 'basic', runtime: 'bbc6502', profile: 'bbc6502', sourceIdentity: 'editor-1', revision: 1};
const query = async (operation, fixture, explicit = true) => {
    const source = fixture.replace('¦', '');
    const session = new CodeLanguageServiceSession({onError: error => assert.fail(error)});
    session.update({...profile, source});
    const reply = await session.request(operation, {position: fixture.indexOf('¦'), explicit});
    session.dispose();
    return reply?.value ?? null;
};
const labels = async text => (await query('completion', text))?.options.map(option => option.label) || [];

test('only the explicit mixed BASIC route offers 6502 language services', async () => {
    const provider = await loadCodeLanguageProvider(profile);
    assert.equal(provider.id, 'bbc6502');
    assert.deepEqual(codeLanguageCapabilities(profile), provider.capabilities);
    for (const patch of [{language: 'asm'}, {language: 'ack-basic'}, {runtime: null}, {profile: 'bbc'},
        {profile: 'ms'}, {active: false}]) {
        const context = {...profile, ...patch};
        assert.deepEqual(codeLanguageCapabilities(context), []);
        assert.equal(await loadCodeLanguageProvider(context), null);
    }
});

test('completion distinguishes NMOS opcodes, directives and forward references in incomplete source', async () => {
    const result = await query('completion', '10 [OPT 2:.entry ld¦x #42');
    assert.deepEqual(result.options.map(row => row.label), ['LDA', 'LDX', 'LDY']);
    assert.equal('10 [OPT 2:.entry ldx #42'.slice(result.from, result.to), 'ldx');
    assert.match(result.options[0].info, /LDA #n.*&A9.*2 cycles/);
    assert.deepEqual(await labels('[LDA¦'), ['LDA']);
    assert.deepEqual(await labels('[LDA¦X'), ['LDA']);
    assert.deepEqual(await labels('[.start¦'), []);
    const atStart = await query('completion', '[¦LDX #42]');
    assert.equal('[LDX #42]'.slice(atStart.from, atStart.to), 'LDX');
    assert.deepEqual(await labels('[STZ¦'), []);
    assert.deepEqual(await labels('[EQ¦'), ['EQUB', 'EQUD', 'EQUS', 'EQUW']);
    assert.deepEqual(await labels('[BNE e¦\n.finish RTS:.entry% RTS]'), ['entry%']);
    assert.deepEqual(await labels('[BNE ¦\n.finish RTS:.entry% RTS]'), ['finish', 'entry%']);
    assert.equal(await query('completion', '[BNE ¦\n.finish RTS]', false), null);
    for (const fixture of ['10 REM [LD¦', 'PRINT "[LD¦]"', '[EQUS "LD¦"', '[; LD¦', '[LDA #3]:LD¦']) {
        assert.deepEqual(await labels(fixture), []);
    }
});

test('CPU timing help is bound to the mnemonic token and reports variable cycle costs', async () => {
    const help = await query('hover', '10 [ld¦a (&70),Y:RTS]');
    assert.match(help.text, /LDA \(&nn\),Y.*&B1.*5–6 cycles/);
    assert.match((await query('hover', '[BNE¦ loop]')).text, /BNE label.*&D0.*2–4 cycles/);
    assert.equal(await query('hover', 'L¦DA=7'), null);
    assert.equal(await query('hover', '[ST¦Z &42]'), null);
    assert.equal(await query('hover', 'REM [LD¦A]'), null);
});

test('label navigation from both BASIC and assembly uses exact UTF-16 positions and avoids duplicates', async () => {
    const source = '10 PRINT "🚀"\r\n20 [BEQ done\n30 .done RTS]:CALL done';
    const position = source.indexOf('.done');
    const label = {name: 'done', kind: '6502', from: position, to: position + 5};
    assert.deepEqual(await query('definition', source.replace('BEQ done', 'BEQ do¦ne')), label);
    assert.deepEqual(await query('definition', `${source}¦`), label);
    assert.equal(await query('definition', source.replace('BEQ done', 'BEQ DO¦NE')), null);
    assert.equal(await query('definition', '[.x RTS:.x RTS]:CALL x¦'), null);
    assert.deepEqual(await query('outline', 'REM [.ghost]\n[.x RTS:.x RTS:.ok RTS]'), [
        {name: 'ok', kind: '6502', from: 28, to: 31, detail: '', depth: 0}
    ]);
    assert.equal(await query('definition', '[.x RTS]:PRINT "x¦"'), null);
    assert.deepEqual(await query('outline', '[.a RTS]' + ' '.repeat(65536)), []);
});

test('the pinned Multiply lesson resolves its BASIC entry and changes profile without retaining navigation', async () => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/nmos6502/multiply.bas',
        import.meta.url), 'utf8');
    const session = new CodeLanguageServiceSession();
    session.update({...profile, source});
    const reply = await session.request('definition', {position: source.indexOf('USR(entry)') + 5});
    assert.equal(source.slice(reply.value.from, reply.value.to), '.entry');
    assert.deepEqual((await session.request('outline')).value.map(row => row.name), ['entry', 'again', 'done']);
    assert.ok(session.isCurrent(reply));
    session.update({...profile, source, runtime: null});
    assert.equal(session.isCurrent(reply), false);
});
