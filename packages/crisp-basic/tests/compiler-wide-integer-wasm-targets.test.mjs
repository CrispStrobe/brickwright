// SPDX-License-Identifier: BSD-3-Clause
// Real wasm32-wasi and wasm32-brickwright builds of the %% storage,
// restored-binding and string descriptor fixtures.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {describe, test} from 'node:test';
import {createWasmSession} from '../index.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {compileTokenizedSource} from '../src/tokenized-compile.mjs';
import {buildExtendedCompiledC} from '../src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {restoredBindingCases, wideIntegerBinary64Cases, wideIntegerCases} from './compiler-wide-integer-cases.mjs';

const compiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const available = (() => {
    try {
        const command = resolveToolCommand(compiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable'};
const fixtures = [...wideIntegerCases, ...wideIntegerBinary64Cases, ...restoredBindingCases];
const descriptorOracle = JSON.parse(await readFile(new URL(
    '../validation/ide-memory-20261204/oracles/reference-crisp-darwin-arm64.json', import.meta.url), 'utf8'));
const descriptorMoves = descriptorOracle.results.filter(fixture => fixture.id.startsWith('descriptor-shift-'));

async function build(t, target, c) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-wide-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    await writeFile(sourcePath, c);
    await buildExtendedCompiledC({sourcePath, target, output, cc: compiler});
    return readFile(output);
}

async function run(t, target, fixture) {
    const compiled = compileSource(fixture.source, {target, filename: `${fixture.id}.bas`, libraries: fixture.libraries});
    const result = await runCompiledWasm(await build(t, target, compiled.c));
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr ?? []).toString());
    return Buffer.from(result.stdout);
}

function record(line, ...parts) {
    const body = Buffer.concat(parts.map(part => typeof part === 'number' ? Buffer.of(part) : Buffer.from(part, 'latin1')));
    return Buffer.concat([Buffer.of(body.length + 4, line & 255, line >> 8), body, Buffer.of(13)]);
}

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    describe(`${target}: %% storage and restored bindings`, {...options, concurrency: 4}, () => {
        for (const fixture of fixtures) {
            test(`${target}: ${fixture.id}`, async t => {
                const session = createWasmSession();
                t.after(() => session.dispose());
                const reference = await session.run(fixture.source, {filename: `${fixture.id}.bas`});
                assert.equal(reference.status, 'completed', JSON.stringify(reference));
                assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
                assert.deepEqual(await run(t, target, fixture), Buffer.from(reference.output));
            });
        }
    });

    test(`${target}: tokenized procedure text can seed a binary file`, options, async t => {
        const first = record(150, 0xf1, ' "hello!"');
        const second = record(160, 0xe0);
        const source = Buffer.concat([
            record(10, 0xf2, 'seed'),
            record(20, 'F%=', 0xae, '("new.bbc")'),
            record(30, 0xf1, ' #F%,$(', 0x8f, '(', 0xf2, 'init)+1),$(',
                0x8f, '(', 0xf2, 'init)+1+', 0x8f, '#F%) : ', 0xd5, '#F%,0'),
            record(40, 0xd9, '#F%'),
            record(50, 0xee, ' ', 0x85, ' ', 0xf1, ' ;', 0x9f, ' : ', 0xe0),
            record(60, 0xf1, ' $(', 0x8f, '(', 0xf2, 'init)+65536)'),
            record(70, 0xe0),
            record(100, 0xdd, ' ', 0xf2, 'seed'),
            record(110, 0xe1),
            record(140, 0xdd, ' ', 0xf2, 'init'),
            first, second, record(170, 0xe1), Buffer.of(0)
        ]);
        const compiled = compileTokenizedSource(source, {target, allowFileIO: true, filename: 'seed-file.bbc'});
        assert.equal(compiled.metadata.graphicsHostABI, undefined);
        const result = await runCompiledWasm(await build(t, target, compiled.c), {workspace: {}});
        assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
        assert.deepEqual(Buffer.from(result.workspace['new.bbc']), Buffer.concat([first, second, Buffer.of(0)]));
        assert.equal(Buffer.from(result.stdout).toString('latin1'), '8\r\n');
    });

    test(`${target}: clipboard buffers copy, terminate and reject freed addresses`, options, async t => {
        const source = `a$="a"+CHR$0+"B"
SYS "SDL_GetClipboardText" TO t%%
PRINT ;(t%%<>0);":";LEN($$t%%)
SYS "SDL_free",t%%
SYS "SDL_malloc",LEN(a$)+1 TO p%%
p%%=!^p%%
SYS "SDL_memcpy",p%%,a$,LEN(a$)+1 TO r%%
PRINT ;(r%%=p%%);":";$$p%%;":";$$(p%%+2)
$$(p%%+1)="XY"
PRINT $$p%%
SYS "SDL_free",p%% TO r%
PRINT ;r%
ON ERROR PRINT ;ERR : END
PRINT $$p%%
END
`;
        const result = await run(t, target, {id: 'clipboard-buffers', source});
        assert.equal(result.toString('latin1'), '-1:0\r\n-1:a:B\r\naXY\r\n0\r\n8\r\n');
    });

    test(`${target}: indirect SDL allocation shares the named heap and rejects invalid handles`, options, async t => {
        const source = `calls%=0
DIM edit{link%%,line1%,line2%,op&}
DIM mix{x,y#,str$,c&(2),point{r%,w%%}}
PRINT ;DIM(edit{});":";DIM(mix{});":";DIM(mix.point{})
PRINT ;(FNalloc<>0);":";(FNfree<>0);":";(FNalloc<>FNfree)
SYS FNalloc,DIM(edit{}) TO p%%
p%%=!^p%%
SYS "SDL_memcpy",p%%,"node",5
PRINT $$p%%
SYS FNfree,p%%
PROCexpired(p%%)
SYS "SDL_malloc",16 TO q%%
$$q%%="new"
SYS FNfree,q%%
PROCundimensioned
ON ERROR PRINT ;ERR;":";calls% : END
SYS FNalloc+1,FNsize
END
DEF FNalloc
=SYS("SDL_malloc")
DEF FNfree
=SYS("SDL_free")
DEF FNsize
calls%+=1
=16
DEF PROCexpired(p%%)
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PRINT $$p%%
ENDPROC
DEF PROCundimensioned
LOCAL s{}
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PRINT DIM(s{})
ENDPROC
`;
        const result = await run(t, target, {id: 'indirect-sdl-heap', source});
        assert.equal(result.toString('latin1'), '17:41:12\r\n-1:-1:-1\r\nnode\r\n8\r\n56\r\n8:0\r\n');
    });

    test(`${target}: structure bindings reverse SDLIDE's allocated edit list`, options, async t => {
        const source = `DIM edit{link%%,line1%,line2%,op&}
DIM entry{}=edit{},ep{}=edit{},behind{}=edit{},ahead{}=edit{}
head%%=0
FOR i%=1 TO 3
  SYS FNalloc,DIM(edit{}) TO next%%
  next%%=!^next%%
  PROC_setptr(entry{},next%%)
  entry.link%%=head%% : entry.line1%=i% : entry.line2%=i%*10 : entry.op&=i%+64
  head%%=next%%
NEXT
PROC_setptr(ahead{},head%%)
PROC_setptr(ep{},0)
WHILE ahead{}
  PROC_setptr(behind{},ep{})
  PROC_setptr(ep{},ahead{})
  PROC_setptr(ahead{},ahead.link%%)
  ep.link%%=behind{}
ENDWHILE
WHILE ep{}
  PRINT ;ep.line1%;":";ep.line2%;":";CHR$ep.op&
  link%%=ep{}
  PROC_setptr(ep{},ep.link%%)
  SYS FNfree,link%%
ENDWHILE
PRINT ;PTR(ep{});":";DIM(ep{})
END
DEF FNalloc
=SYS("SDL_malloc")
DEF FNfree
=SYS("SDL_free")
DEF PROC_setptr(RETURN d{},p%%)
PTR(d{})=p%%
ENDPROC
`;
        const result = await run(t, target, {id: 'structure-edit-list', source});
        assert.equal(result.toString('latin1'), '1:10:A\r\n2:20:B\r\n3:30:C\r\n0:17\r\n');
    });

    test(`${target}: structure aliases share bytes and check null and block bounds`, options, async t => {
        const source = `DIM owner{kind&,tail{value%}}, alias{value%}, small{value%}
owner.tail.value%=7
PTR(alias{})=owner{}+owner.tail{}
alias.value%+=5
PRINT ;owner.tail.value%;":";(owner{}>=PAGE AND owner{}<HIMEM)
SYS "SDL_malloc",DIM(small{}) TO p%%
PTR(small{})=p%%
small.value%=19
PROCshort(p%%)
PRINT ;small.value%
SYS "SDL_free",p%%
PROCexpired
PTR(owner{})=0
PROCnull
PRINT ;DIM(owner{})
END
DEF PROCshort(p%%)
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PTR(small{})=p%%+1
ENDPROC
DEF PROCexpired
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PRINT ;small.value%
ENDPROC
DEF PROCnull
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PRINT ;owner.tail.value%
ENDPROC
`;
        const result = await run(t, target, {id: 'structure-view-lifetime', source});
        assert.equal(result.toString('latin1'), '12:-1\r\n8\r\n19\r\n8\r\n56\r\n5\r\n');
    });

    test(`${target}: large error-handling frames preserve GOTO targets and error locations`, options, async t => {
        const source = [
            '10 count%=0',
            '20 ON ERROR PRINT ;ERR;":";ERL;":";count% : GOTO 3000',
            '30 GOTO 60',
            '40 count%=900',
            '50 count%=901',
            ...Array.from({length: 144}, (_, index) => `${60 + index * 10} count%+=1`),
            '1990 IF count%<>144 THEN PRINT "wrong count"',
            '2000 IF count%=144 THEN value%=2',
            '2010 value%=1 DIV (value%-2)',
            '2020 PRINT "unreachable"',
            '3000 PRINT "recovered:";count%',
            '3010 PROCexercise(1)',
            '3020 PRINT "after local:";count%',
            '3030 END',
            '4000 DEF PROCexercise(seed%)',
            '4010 LOCAL count%',
            '4020 count%=seed%',
            '4030 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";count% : ENDPROC',
            ...Array.from({length: 80}, (_, index) => `${4100 + index * 10} count%+=1`),
            '5000 IF 4 DIV (seed%-1) THEN PRINT "unreachable"',
            '5010 ENDPROC'
        ].join('\n') + '\n';
        const expected = '18:2010:144\r\nrecovered:144\r\n18:5000:81\r\nafter local:144\r\n';
        const session = createWasmSession();
        t.after(() => session.dispose());
        const reference = await session.run(source);
        assert.equal(reference.text, expected);
        const {c} = compileSource(source, {target});
        assert.match(c, /static __attribute__\(\(noinline\)\) void cb_statement_group_/);
        assert.match(c, /cb_line_\d+_60:;\n\s+cb_statement_group_\d+\(\);/);
        assert.match(c, /if \(!cb_condition_\d+\(\)\) goto/);
        const result = await runCompiledWasm(await build(t, target, c));
        assert.equal(result.exitCode, 0, Buffer.from(result.stderr ?? []).toString());
        assert.equal(Buffer.from(result.stdout).toString('latin1'), expected);
    });

    test(`${target}: packed dialog records outlive their creator and dispatch stored callbacks`, options, async t => {
        const source = `id%=FNmake("original")
PROCalias(id%)
PROCalias(id%)
END
DEF FNmake(label$)
LOCAL address%%,dlg{}
DIM dlg{x%,y%,w%,h%,link%%,focus%%,nctrl%,backcall%%,bmp$,title$,scale,userdata%%,mouse%%,butt%%}
DIM address%% DIM(dlg{}) + 2 : address%% = (address%% + 3) AND -4
PROC_setptr(dlg{},address%%)
dlg.x%=17 : dlg.title$=label$ : dlg.scale=1.5
dlg.backcall%%=^FNaction()
PROCregister(dlg{},FNaction())
PRINT ;DIM(dlg{});":";(address%% AND 3);":";(!340=PAGE)
=address%%-PAGE+!340
DEF PROCalias(id%)
LOCAL dlg{},short{}
DIM dlg{x%,y%,w%,h%,link%%,focus%%,nctrl%,backcall%%,bmp$,title$,scale,userdata%%,mouse%%}
DIM short{x%}
PROC_setptr(dlg{},id%+PAGE-!340)
PROC_setptr(short{},id%+PAGE-!340)
PRINT ;short.x%;":";dlg.title$;":";dlg.scale;":";FN(dlg.backcall%%)(7);":";FN(^dlg.userdata%%)(8)
short.x%+=1 : dlg.title$+="!"
ENDPROC
DEF PROC_setptr(RETURN d{},p%%) : PTR(d{}) = p%% : ENDPROC
DEF PROCregister(d{},RETURN callback%%) : d.userdata%%=callback%% : ENDPROC
DEF FNaction(value%)=value%*2
`;
        const result = await run(t, target, {id: 'dialog-records', source});
        assert.equal(result.toString('latin1'), '94:0:-1\r\n17:original:1.5:14:16\r\n18:original!:1.5:14:16\r\n');
    });

    test(`${target}: invalid routine handles and exhausted dialog storage fail at their boundaries`, options, async t => {
        const source = `PROCtest
PROCaltered
PROCspace
END
DEF PROCtest
ON ERROR LOCAL PRINT ;ERR : ENDPROC
p%%=0
PRINT FN(p%%)(FNarg)
ENDPROC
DEF PROCaltered
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PROCreplace(FNtwice())
ENDPROC
DEF PROCreplace(RETURN target%%) : target%%=0 : ENDPROC
DEF PROCspace
ON ERROR LOCAL PRINT ;ERR : ENDPROC
HIMEM=PAGE+512
DIM record{count%,title$}
DIM address%% DIM(record{}) + 512
ENDPROC
DEF FNtwice(x%)=x%*2
DEF FNarg : PRINT "unexpected argument" : =1
`;
        const result = await run(t, target, {id: 'dialog-callback-errors', source});
        assert.equal(result.toString('latin1'), '8\r\n255\r\n11\r\n');
    });

    test(`${target}: HIMEM discards installed library callbacks`, options, async t => {
        const source = `limit%%=HIMEM
HIMEM=limit%%-65536
INSTALL "callback"
original%%=FNentry
program%%=^FNprogram()
PRINT ;FN(original%%)(6)
HIMEM=limit%%
PRINT ;FN(program%%)(3)
PROCexpired
HIMEM=limit%%-65536
INSTALL "callback"
fresh%%=FNentry
PRINT ;(fresh%%<>original%%);":";FN(fresh%%)(7)
END
DEF PROCexpired
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PRINT ;FN(original%%)(8)
ENDPROC
DEF FNprogram(value%)=value%+1
`;
        const libraries = {'callback.bbc': {
            filename: 'lib/callback.bbc', sha256: 'a'.repeat(64),
            source: 'DEF FNentry = ^FN_double@callback()\nDEF FN_double@callback(value%)=value%*2\n'
        }};
        const result = await run(t, target, {id: 'dialog-library-callback', source, libraries});
        assert.equal(result.toString('latin1'), '12\r\n4\r\n8\r\n-1:14\r\n');
    });

    test(`${target}: dialog array handles share edits and copy back through a RETURN scalar`, options, async t => {
        const source = `DIM labels$(1), replacement$(1), original$(1), choices%(2)
labels$()="Alpha","Beta"
replacement$()="New","List"
choices%()=4,5,6
PTR(original$())=PTR(labels$())
p%%=PTR(labels$())
PROC_update(labels$())
PRINT labels$(0);":";labels$(1);":";original$(1);":";(p%%=PTR(original$()));":";(PTR(labels$())=PTR(replacement$()))
PROC_numeric(PTR(choices%()))
PRINT ;choices%(1)
END
DEF PROC_update(RETURN address%%)
LOCAL view$()
PTR(view$())=address%%
view$(1)="Edited"
address%%=PTR(replacement$())
ENDPROC
DEF PROC_numeric(address%%)
LOCAL view%()
PTR(view%())=address%%
view%(1)+=10
ENDPROC
`;
        const result = await run(t, target, {id: 'dialog-array-handles', source});
        assert.equal(result.toString('latin1'), 'New:List:Edited:-1:-1\r\n15\r\n');
    });

    test(`${target}: array handles reject stale storage, mismatched types and unknown targets`, options, async t => {
        const source = `DIM labels$(0)
p%%=PTR(labels$())
PROC_wrong_type
PTR(labels$())=0
PROC_stale
PROC_missing
END
DEF PROC_wrong_type
ON ERROR LOCAL PRINT ;ERR : ENDPROC
LOCAL numbers%()
PTR(numbers%())=p%%
ENDPROC
DEF PROC_stale
ON ERROR LOCAL PRINT ;ERR;":";PTR(labels$()) : ENDPROC
LOCAL view$()
PTR(view$())=p%%
ENDPROC
DEF PROC_missing
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PTR(absent$())=FNsideeffect
ENDPROC
DEF FNsideeffect : PRINT "unexpected" : =0
`;
        const result = await run(t, target, {id: 'dialog-array-handle-errors', source});
        assert.equal(result.toString('latin1'), '6\r\n8:0\r\n26\r\n');
    });

    test(`${target}: string byte views preserve record fields and expire with their string`, options, async t => {
        const source = `DIM f$(1)
f$(0)=CHR$5+CHR$&34+CHR$&12+CHR$&FF
p%%=PTR(f$(0))
PRINT ;((!(p%%+1)) AND &FFFF);":";p%%?3;":";(!p%% < 0);":";(p%%=PTR(f$(0)))
a$="X"
q%%=PTR(a$)
PRINT ;!q%%;":";?(q%%+1)
a$="changed"
ON ERROR PRINT ;ERR : END
PRINT ?q%%
END
`;
        const result = await run(t, target, {id: 'string-byte-views', source});
        assert.equal(result.toString('latin1'), '4660:255:-1:-1\r\n88:0\r\n8\r\n');
    });

    test(`${target}: editing a tokenized line through PTR preserves ordinary string copies`, options, async t => {
        const source = `DIM f$(0)
f$(0)="abc"
a$=f$(0)
p%%=PTR(a$)
b$=a$
p%%?1=88
PRINT a$;":";f$(0);":";b$
f$(0)=a$
ON ERROR PRINT ;ERR;":";a$ : END
p%%?LEN(a$)=13
END
`;
        const result = await run(t, target, {id: 'edit-string-byte-view', source});
        assert.equal(result.toString('latin1'), 'aXc:abc:abc\r\n8:aXc\r\n');
    });

    test(`${target}: Undo records use a bounded byte array and the SDL workspace path`, options, async t => {
        const source = `DIM b&(7), out&(7)
b&()=7,0,128,255,13,91,92,93
out&()=99
F%=OPENOUT("/workspace/undo.tmp")
PRINT #F%,11,-2,LEFT$($^b&(0),4)
CLOSE #F%
F%=OPENIN("/workspace/undo.tmp")
INPUT #F%,X%,Y%,$^out&(2)
PRINT ;X%;":";Y%;":";LEN$^out&(2);":";out&(1);":";out&(2);":";out&(3);":";out&(4);":";out&(5);":";out&(6);":";out&(7)
PRINT ;LEN$^out&(7)
CLOSE #F%
PRINT ;OPENIN("/workspace/../undo.tmp")
OSCLI "DELETE /workspace/stale.bbc"
F%=OPENIN("undo.tmp")
INPUT #F%,X%,Y%
ON ERROR PRINT ;ERR;":";out&(5);":";out&(6);":";out&(7) : END
INPUT #F%,$^out&(5)
END
`;
        const {c, metadata} = compileSource(source, {target, allowFileIO: true, filename: 'undo-record.bas'});
        assert.equal(metadata.memoryProfile, 2);
        const result = await runCompiledWasm(await build(t, target, c), {workspace: {'stale.bbc': Uint8Array.of(42)}});
        assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
        assert.equal(Buffer.from(result.stdout).toString('latin1'), '11:-2:4:99:7:0:128:255:13:99\r\n1\r\n0\r\n8:255:13:99\r\n');
        assert.deepEqual(Object.keys(result.workspace), ['undo.tmp']);
    });

    test(`${target}: popup array initializers call a parameterized FN inside a routine`, options, async t => {
        const source = `DIM menu%(2)
PROCpopup
PRINT ;menu%(0);":";menu%(1);":";menu%(2)
END
DEF PROCpopup
menu%()=FNitem(7), FNitem(8)
ENDPROC
DEF FNitem(value%)
PRINT "called";
=value%
`;
        const result = await run(t, target, {id: 'popup-initializer', source});
        assert.equal(result.toString('latin1'), 'calledcalled7:8:0\r\n');
    });

    test(`${target}: an unavailable Android provider raises 51 before reading its arguments`, options, async t => {
        const source = `calls%=0
ON ERROR PRINT ;ERR;":";calls% : END
card$=FNsdcard$
END
DEF FNarg%
calls%+=1
=calls%
DEF FNsdcard$
LOCAL env%%
SYS "SDL_AndroidGetJNIEnv", FNarg% TO env%%
=STR$(]env%%)
`;
        const result = await run(t, target, {id: 'unavailable-android-provider', source});
        assert.equal(result.toString('latin1'), '51:0\r\n');
        for (const program of [
            source.replace('LOCAL env%%\n', 'LOCAL env%%\nenv%%=0\n'),
            source + 'DATA 42\n'
        ]) assert.throws(() => compileSource(program, {target}), {code: 'unsupported-memory-profile'});
    });

    test(`${target}: desktop printer command reports failure without a host request`, options, async t => {
        const source = `ON ERROR PRINT ;ERR;":";calls%;":";REPORT$ : END
OSCLI "RUN lp -c """ + FNfile$ + """"
END
DEF FNfile$
calls%+=1
="listing.txt"
`;
        const result = await run(t, target, {id: 'desktop-printer-command', source});
        assert.equal(result.toString('latin1'), '255:1:Printing is unavailable in this browser host\r\n');
    });

    test(`${target}: direct and GUI window flags preserve unsigned wide results`, options, async t => {
        const source = `SYS "SDL_GetWindowFlags", @hwnd% TO direct%%
SYS "SDL_GetWindowFlags", @hwnd%, @memhdc% TO gui%%
SYS "SDL_GetWindowFlags", @hwnd% TO narrow%
PRINT ;(direct%%=4294967295);":";(gui%%=4294967295);":";narrow%
`;
        const compiled = compileSource(source, {target, filename: 'window-flags.bas'});
        const requests = [];
        const result = await runCompiledWasm(await build(t, target, compiled.c), {
            onGraphics(operation, args) {
                requests.push([operation, args]);
                return [-1];
            }
        });
        assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
        assert.equal(Buffer.from(result.stdout).toString('latin1'), '-1:-1:-1\r\n');
        assert.deepEqual(requests, [[62, []], [62, []], [62, []]]);
    });

    describe(`${target}: logical string array descriptors`, options, () => {
        for (const fixture of descriptorMoves) {
            test(`${target}: ${fixture.id}`, async t => {
                assert.equal((await run(t, target, fixture)).toString('latin1').replaceAll('\r\n', '\n'), fixture.output);
            });
        }
        test(`${target}: descriptor aliases, length overrides and stale addresses`, async t => {
            const source = `DIM a$(2,2)
a$(1,2)="LONG"
PROCmove(a$())
PRINT a$(1,1);":";LEN(a$(1,2))
PRINT SUM(a$());":";SUMLEN(a$())
a$(1,1)="replaced"
PRINT ;LEN(a$(1,1));":";LEN(a$(1,2))
DIM s$(1)
s$(0)="Z" : s$(1)="AB"
r%%=^s$(0) : r%%!4=0
C%=2 : CALL @fn%(14), s$(0)
PRINT ;LEN(s$(0));":";s$(1)
ON ERROR PRINT ;ERR;":";REPORT$ : END
a%%=^a$(0,0)
PRINT old%%!4
END
DEF PROCmove(v$())
LOCAL b$()
DIM b$(0)
old%%=^b$(0)
p%%=^v$(1,1)
q%%=^v$(1,2)
p%%!0=q%%!0 : p%%!4=2
q%%!0=0 : q%%!4=0
ENDPROC
`;
            const result = await run(t, target, {id: 'descriptor-lifetime', source});
            assert.equal(result.toString('latin1'), 'LO:0\r\nLO:2\r\n8:0\r\n0:AB\r\n8:Address out of range\r\n');
        });
    });
}
