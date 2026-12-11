// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {Compartment, EditorState} from '@codemirror/state';
import {ensureSyntaxTree, syntaxTree} from '@codemirror/language';
import {classHighlighter, highlightTree} from '@lezer/highlight';
import {
    immediateCodeMirrorLanguage,
    loadDeferredCodeMirrorLanguage,
    plainTextLanguage
} from '../overlay/scratch-gui/src/lib/codemirror-languages.js';

const stateFor = (source, mode = 'pascal') => EditorState.create({
    doc: source, extensions: [immediateCodeMirrorLanguage(mode)]
});

// Exercise the installed CodeMirror parser and the tags its syntax highlighter
// consumes, rather than calling a duplicate lexer or matching source strings.
const highlights = state => {
    const tree = ensureSyntaxTree(state, state.doc.length, 1000) || syntaxTree(state);
    const result = [];
    highlightTree(tree, classHighlighter, (from, to, classes) => {
        result.push({from, to, text: state.doc.sliceString(from, to), classes: classes.split(' ')});
    });
    return result;
};

const classesAt = (state, offset) => highlights(state)
    .find(range => range.from <= offset && range.to > offset)?.classes || [];
const assertToken = (state, text, token, from = 0) => {
    const offset = state.doc.toString().indexOf(text, from);
    assert.ok(offset >= 0, `fixture contains ${text}`);
    assert.ok(classesAt(state, offset).includes(`tok-${token}`),
        `${JSON.stringify(text)} should be highlighted as ${token}`);
};

test('Pascal uses its own case-insensitive keywords, types and boolean literals', () => {
    const state = stateFor('PROGRAM demo;\nVaR total: INTEGER; flag: boolean;\nBeGiN flag := TRUE; total := 42; END.');
    for (const word of ['PROGRAM', 'VaR', 'BeGiN', 'END']) assertToken(state, word, 'keyword');
    for (const word of ['INTEGER', 'boolean']) assertToken(state, word, 'typeName');
    assertToken(state, 'TRUE', 'bool');
    assertToken(state, 'total', 'variableName');
    assertToken(state, ':=', 'operator');
    assertToken(state, '42', 'number');
    assert.deepEqual(state.languageDataAt('commentTokens', 0), [{block: {open: '{', close: '}'}}]);
});

test('Pascal strings include doubled apostrophes and do not start comments', () => {
    const state = stateFor("begin writeln('It''s Pascal', '{ (* not a comment *) }', ''); end.");
    const strings = highlights(state).filter(range => range.classes.includes('tok-string')).map(range => range.text);
    assert.deepEqual(strings, ["'It''s Pascal'", "'{ (* not a comment *) }'", "''"]);
    assertToken(state, 'end', 'keyword');
    assert.equal(highlights(state).some(range => range.classes.includes('tok-comment')), false);

    const unfinished = stateFor("writeln('unfinished\nbegin\nend.");
    assertToken(unfinished, "'unfinished", 'string');
    assertToken(unfinished, 'begin', 'keyword');
    assertToken(unfinished, 'end', 'keyword');
});

test('Pascal numbers leave subranges and terminating dots outside the number', () => {
    const state = stateFor('1..10; 2.5e-3; 6E+2; 42.');
    const ranges = highlights(state);
    assert.deepEqual(ranges.filter(range => range.classes.includes('tok-number')).map(range => range.text),
        ['1', '10', '2.5e-3', '6E+2', '42']);
    assertToken(state, '..', 'operator');
    assert.ok(!classesAt(state, state.doc.length - 1).includes('tok-number'));
});

test('Pascal block comments persist across lines and end at their matching delimiter', () => {
    const state = stateFor('program demo;\n{ begin\n\nend }\nvar a: integer;\n(* repeat\nuntil *)\nbegin end.');
    assertToken(state, '{ begin', 'comment');
    assertToken(state, 'end }', 'comment');
    assertToken(state, 'var a', 'keyword');
    assertToken(state, '(* repeat', 'comment');
    assertToken(state, 'until *)', 'comment');
    const finalBegin = state.doc.toString().lastIndexOf('begin');
    assert.ok(classesAt(state, finalBegin).includes('tok-keyword'));
    assert.ok(classesAt(state, state.doc.toString().lastIndexOf('end')).includes('tok-keyword'));
});

test('editing a Pascal comment reparses later lines and does not leak state to another document', () => {
    let state = stateFor('{ hidden\nbegin\nend.');
    assertToken(state, 'begin', 'comment');
    state = state.update({changes: {from: 0, to: 1}}).state;
    assertToken(state, 'begin', 'keyword');
    state = state.update({changes: {from: 0, insert: '{'}}).state;
    assertToken(state, 'begin', 'comment');
    assertToken(stateFor('begin end.'), 'begin', 'keyword');
});

test('ACK BASIC uses BASIC tokens and comment metadata', () => {
    const source = '10 PRINT "hello"\n20 REM BEGIN is a comment\n30 END';
    const regular = stateFor(source, 'basic');
    const ack = stateFor(source, 'ack-basic');
    assert.deepEqual(highlights(ack), highlights(regular));
    assertToken(ack, 'PRINT', 'keyword');
    assertToken(ack, 'REM BEGIN', 'comment');
    assert.deepEqual(ack.languageDataAt('commentTokens', 0), [{line: 'REM'}]);
});

test('unimplemented and unknown modes stay plain text instead of receiving pseudocode rules', async () => {
    const modes = ['modula2', 'fortran', 'occam', 'algol68', 'fe', 'forth', 'tcl', 'sql', 'logo',
        'ack-em22', 'ack-em44', 'cp1', 'kim1', 'microtronic', 'future-language', '', undefined, null];
    for (const mode of modes) {
        assert.equal(immediateCodeMirrorLanguage(mode), plainTextLanguage, String(mode));
        assert.equal(await loadDeferredCodeMirrorLanguage(mode), plainTextLanguage, String(mode));
        const state = EditorState.create({doc: 'SPRITE demo:\n# literal text\n"example"',
            extensions: [immediateCodeMirrorLanguage(mode)]});
        assert.deepEqual(highlights(state), [], String(mode));
        assert.deepEqual(state.languageDataAt('commentTokens', 0), [], String(mode));
    }
    assertToken(stateFor('SPRITE demo:\n# comment', 'pseudocode'), 'SPRITE', 'keyword');
});

test('deferred language modes still load their real grammars without replacing the document', async () => {
    for (const [mode, source, keyword] of [
        ['c', 'if (value) return 1;', 'if'],
        ['nqc', 'if (value) return 1;', 'if'],
        ['python', 'if True:\n    print(1)', 'if'],
        ['micropython', 'if True:\n    print(1)', 'if'],
        ['javascript', 'const value = 1;', 'const']
    ]) {
        assert.equal(immediateCodeMirrorLanguage(mode), undefined, mode);
        const compartment = new Compartment();
        let state = EditorState.create({doc: source, selection: {anchor: 2},
            extensions: [compartment.of(plainTextLanguage)]});
        assert.deepEqual(highlights(state), []);
        state = state.update({effects: compartment.reconfigure(await loadDeferredCodeMirrorLanguage(mode))}).state;
        assert.equal(state.doc.toString(), source, mode);
        assert.equal(state.selection.main.anchor, 2, mode);
        assertToken(state, keyword, 'keyword');
    }
});

test('mixed BASIC colouring follows bracket state across comments, strings and incremental edits', async () => {
    assert.equal(immediateCodeMirrorLanguage('bbc6502'), undefined);
    const grammar = await loadDeferredCodeMirrorLanguage('bbc6502');
    const source = '10 REM [LDX]\n20 PRINT "[ ]"\n30 [OPT 2\n\n40 .entry LDA #42 ; ]\n50 EQUS "]":RTS\n60 ]:CALL entry';
    let state = EditorState.create({doc: source, extensions: [grammar]});
    assertToken(state, 'LDX', 'comment');
    assertToken(state, '"[ ]"', 'string');
    assertToken(state, 'PRINT', 'keyword');
    assertToken(state, 'OPT', 'keyword');
    assertToken(state, '.entry', 'labelName');
    assertToken(state, 'LDA', 'keyword');
    assertToken(state, '42', 'number');
    assertToken(state, '; ]', 'comment');
    assertToken(state, '"]"', 'string');
    assertToken(state, 'RTS', 'keyword');
    assertToken(state, 'CALL', 'keyword');
    const bracket = source.indexOf('[OPT');
    state = state.update({changes: {from: bracket, to: bracket + 1}}).state;
    assertToken(state, 'LDA', 'variableName');
    state = state.update({changes: {from: bracket, insert: '['}}).state;
    assertToken(state, 'LDA', 'keyword');
    assertToken(stateFor(source, 'basic'), 'LDA', 'variableName');
});

test('only W65C02 highlights CMOS mnemonics when changing CPU without editing the source', async () => {
    const source = '[STZ &70:SMB3 &70\nBBS3 &70,ok\n.ok RTS]';
    const language = new Compartment();
    let state = EditorState.create({doc: source, extensions: [language.of(plainTextLanguage)]});
    for (const mode of ['bbc6502', 'bbcw65c02', 'electron6502', 'bbc6502']) {
        assert.equal(immediateCodeMirrorLanguage(mode), undefined);
        state = state.update({effects: language.reconfigure(await loadDeferredCodeMirrorLanguage(mode))}).state;
        for (const name of ['STZ', 'SMB3', 'BBS3']) {
            assertToken(state, name, mode === 'bbcw65c02' ? 'keyword' : 'variableName');
        }
        assertToken(state, '.ok', 'labelName');
        assertToken(state, 'RTS', 'keyword');
    }
});

test('Z80 registers and opcodes use distinct tags only inside the mixed BASIC assembly block', async () => {
    const doc = '10 [LD IX,42:SET 5,(IX+1)\n20 .again DJNZ again:EXX:RET]\n30 PRINT IX';
    assert.equal(immediateCodeMirrorLanguage('bbcz80asm'), undefined);
    const state = EditorState.create({doc, extensions: [await loadDeferredCodeMirrorLanguage('bbcz80asm')]});
    for (const name of ['LD', 'SET', 'DJNZ', 'EXX', 'RET']) assertToken(state, name, 'keyword');
    assertToken(state, 'IX', 'typeName');
    assertToken(state, 'IX', 'typeName', doc.indexOf('SET'));
    assertToken(state, 'IX', 'variableName', doc.indexOf('PRINT'));
    assertToken(state, '.again', 'labelName');
});
