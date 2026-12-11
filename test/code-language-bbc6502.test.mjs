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

test('W65C02 help, four-character completion and bit-branch label lookup follow the selected CPU', async () => {
    const wdc = {...profile, runtime: 'bbcw65c02', profile: 'bbcw65c02'};
    for (const invalid of [{...profile, runtime: wdc.runtime}, {...wdc, profile: profile.profile},
        {...wdc, language: 'asm'}, {...wdc, active: false}]) {
        assert.equal(await loadCodeLanguageProvider(invalid), null);
    }
    const source = '[STZ &70:SMB3 &70:bbs3 &70,ok:WAI:STP:BRK\n.ok ADC #3:RTS]';
    const session = new CodeLanguageServiceSession();
    session.update({...wdc, source});
    const request = (operation, token, offset = 1) => session.request(operation,
        {position: source.indexOf(token) + offset, explicit: true});
    const branch = await request('hover', 'bbs3');
    assert.equal(branch.value.signature, 'W65C02 · BBS3');
    assert.match(branch.value.text, /BBS3 &nn,label.*&BF.*5–7 cycles/);
    assert.match((await request('hover', 'ADC')).value.text, /ADC #n.*2–3 cycles/);
    const choices = (await request('completion', 'bbs3', 3)).value;
    assert.deepEqual(choices.options.map(row => row.label), Array.from({length: 8}, (_, i) => 'BBS' + i));
    assert.equal(source.slice(choices.from, choices.to), 'bbs3');
    assert.equal(choices.options[3].detail, 'W65C02');
    assert.deepEqual((await request('completion', ',ok', 2)).value.options.map(row => row.label), ['ok']);
    const definition = (await request('definition', ',ok', 2)).value;
    assert.equal(source.slice(definition.from, definition.to), '.ok');
    const all = (await request('completion', 'STZ', 0)).value.options.map(row => row.label);
    assert.ok(all.includes('STZ') && !all.includes('STP') && !all.includes('WAI'));
    for (const name of ['WAI', 'STP', 'BRK']) {
        assert.match((await request('hover', name)).value.text, /Cannot run in this guest/);
    }
    session.update({...profile, source});
    assert.equal(session.isCurrent(branch), false);
    assert.equal(await request('hover', 'bbs3'), null);
    assert.match((await request('hover', 'ADC')).value.text, /ADC #n.*2 cycles/);
    session.dispose();
});

test('Z80 help follows indexed operand forms, immediate bits and variable branch timing within a BASIC line', async () => {
    const z80 = {...profile, runtime: 'bbcz80asm', profile: 'bbcz80asm'};
    assert.deepEqual(codeLanguageCapabilities({...z80, profile: 'bbc'}), []);
    const source = '10 [OPT 2:LD (IX+1),2:SET 5,(IX+1) ; set a bit\n20 .again ADD HL,DE:DJNZ again\n30 HALT:EXX:RET]';
    const session = new CodeLanguageServiceSession();
    session.update({...z80, source});
    const request = (operation, token, offset = 1) => session.request(operation,
        {position: source.indexOf(token) + offset, explicit: true});
    const load = await request('hover', 'LD');
    assert.equal(load.value.signature, 'Z80 · LD');
    assert.equal(load.value.text, 'LD (IX+d),n  ·  DD 36 d n  ·  19 T');
    assert.equal((await request('hover', 'SET')).value.text, 'SET 5,(IX+d)  ·  DD CB d EE  ·  23 T');
    assert.equal((await request('hover', 'DJNZ')).value.text, 'DJNZ e  ·  10 e  ·  8–13 T');
    assert.equal((await request('hover', 'EXX')).value.text, 'EXX  ·  D9  ·  4 T');
    assert.match((await request('hover', 'HALT')).value.text, /Cannot run in this guest/);
    const labels = (await request('completion', 'LD', 0)).value.options.map(row => row.label);
    assert.ok(labels.includes('EXX') && labels.includes('DJNZ'));
    for (const unavailable of ['HALT', 'OUT', 'RETI', 'STZ', 'LDA']) assert.ok(!labels.includes(unavailable));
    for (const operation of ['completion', 'definition', 'hover']) assert.equal(await request(operation, 'IX'), null);
    const complete = (await request('completion', 'DJNZ', 2)).value;
    assert.deepEqual(complete.options.map(row => row.label), ['DJNZ']);
    assert.equal(complete.options[0].detail, 'Z80');
    assert.deepEqual((await request('completion', ' again', 3)).value.options.map(row => row.label), ['again']);
    const label = (await request('definition', ' again', 3)).value;
    assert.equal(label.kind, 'Z80');
    assert.equal(source.slice(label.from, label.to), '.again');
    session.update({...profile, source});
    assert.equal(session.isCurrent(load), false);
    assert.equal(await request('hover', 'DJNZ'), null);
    session.dispose();
});

test('Electron language services retain NMOS forms and resolve the IRQ handler in BASIC', async () => {
    const source = readFileSync(new URL('../packages/crisp-basic/examples/assembler/electron/irq.bas',
        import.meta.url), 'utf8');
    const session = new CodeLanguageServiceSession();
    session.update({...profile, profile: 'electron6502', runtime: 'electron6502', source});
    const handler = await session.request('definition', {position: source.indexOf('tick AND') + 1});
    assert.equal(source.slice(handler.value.from, handler.value.to), '.tick');
    const position = source.indexOf('STA &FE00') + 2;
    const options = (await session.request('completion', {position, explicit: true})).value.options;
    assert.ok(options.some(option => option.label === 'STA' && option.detail === 'Acorn Electron'));
    assert.ok(!options.some(option => option.label === 'STZ'));
    const hover = (await session.request('hover', {position: source.indexOf('RTI') + 1})).value;
    assert.equal(hover.signature, 'Acorn Electron · RTI');
    assert.match(hover.text, /RTI.*&40.*6 cycles/);
    session.update({...profile, source});
    assert.equal(session.isCurrent(handler), false);
    session.dispose();
});
