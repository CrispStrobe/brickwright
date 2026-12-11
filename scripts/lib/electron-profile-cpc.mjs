// SPDX-License-Identifier: BSD-3-Clause
// Diagnostic only. Observe the CPC firmware's text entry point BEFORE rasterisation.
// Such output can look correct in this trace while the CPC screen is illegible.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createCpcBasicWorkerSource} from '../../overlay/scratch-gui/src/lib/code-execution-workers.js';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {createRetroSession} from '../../overlay/scratch-gui/src/lib/retro-chips.js';
import {liveListing} from './electron-z80.mjs';

const assets = new URL('../../overlay/scratch-gui/static/', import.meta.url);
const bytes = name => readFile(new URL(name, assets));

// Both ROMs use BBCZ80 records. Let BBCBASIC.COM tokenise the whole file
// then ask for its bounds in direct mode instead of executing it on CP/M.
class Tokeniser extends BbcZ80Runner {
    _type (text) {
        super._type(text === 'RUN\r' ? 'PRINT PAGE,TOP\r' : text);
    }
}

export function cpcRecords (com, source) {
    const runner = new Tokeniser({com}).start(source);
    assert.equal(runner.runToCompletion().reason, 'ok');
    const bounds = /PRINT PAGE,TOP\r\n *(\d+) +(\d+)\r\n>$/.exec(runner.rawOutput);
    assert.ok(bounds, 'No tokenised program bounds');
    const data = runner.mem.slice(Number(bounds[1]), Number(bounds[2]));
    let offset = 0;
    for (const line of source.trimEnd().split('\n')) {
        const length = data[offset];
        assert.ok(length >= 4 && data[offset + length - 1] === 13, 'Incomplete BBCZ80 record');
        assert.equal(data[offset + 1] | data[offset + 2] << 8, parseInt(line, 10), 'Dropped BASIC line');
        offset += length;
    }
    assert.deepEqual([...data.slice(offset)], [0, 255, 255], 'Unexpected BBCZ80 program terminator');
    return data;
}

const TXT_OUTPUT = 0xbb5a;

// Breakpoints stop chips before the end of the requested time slice. Resume
// to the same 300 Hz firmware clock deadline, with a bound for stalled clocks.
function captureText (core) {
    let handle, output = '';
    const observed = Object.create(core);
    observed._bw_create = (...args) => (handle = core._bw_create(...args));
    observed._bw_exec = (h, us) => {
        const tick = () => core._bw_mem_read(h, 0xb804);
        const start = tick();
        let left = us;
        for (let attempt = 0; attempt < 4096; attempt++) {
            core._bw_exec(h, left);
            if (!core._bw_stopped(h)) return;
            assert.equal(core._bw_cpu_op_pc(h), TXT_OUTPUT);
            output += String.fromCharCode((core._bw_cpu_reg(h, 2) >> 8) & 255);
            left = us - ((tick() - start) & 255) * 3333;
            if (left <= 0) return;
        }
        throw new Error('CPC firmware clock stalled during text capture');
    };
    return {
        observed,
        start: () => core._bw_set_breakpoint(handle, TXT_OUTPUT),
        text: () => output
    };
}

async function boot (core, roms, source, files) {
    let tick;
    const session = await createRetroSession({profile: 'crispbasic-cpc', source, core, roms, files,
        audio: false, schedule: fn => { tick = fn; return 1; }, unschedule: () => {}});
    const run = frames => { for (let i = 0; i < frames; i++) tick(); };
    const type = keys => {
        for (const ch of keys) {
            const key = ch === '\r' ? 'Enter' : ch;
            session.keyDown(key);
            session.keyUp(key);
        }
    };
    return {run, type, stop: session.stop};
}

async function checkTransfer (core, roms, com) {
    const source = '1 REM CONTROL\n2 PRINT PAGE,TOP,HIMEM\n3 PRINT "HELLO"\n4 END';
    const files = new Map();
    const machine = await boot(core, roms, source, files);
    try {
        machine.run(50);
        machine.type('SAVE "TEST"\r');
        machine.run(100);
        assert.deepEqual(files.get('TEST'), cpcRecords(com, source), 'CPC SAVE differs from BBCZ80 tokenisation');
    } finally {
        machine.stop();
    }
}

async function probeChain (core, roms, data, {anchor, input}, translated) {
    const trace = captureText(core);
    let loaded = false;
    const files = {get: name => {
        if (name !== 'STARTER') return null;
        trace.start();
        loaded = true;
        return data;
    }};
    const machine = await boot(trace.observed, roms, '10 CHAIN "STARTER"', files);
    try {
        machine.run(translated ? 400 : 100);
        assert.ok(loaded, 'The CPC ROM never requested the program');
        const fault = () => trace.text().match(/[A-Za-z][A-Za-z ]* at line \d+/)?.[0];
        if (translated && !fault()) {
            const action = input.slice(0, input.lastIndexOf('Q'));
            machine.type(action);
            machine.run(400);
            if (!fault()) {
                machine.type(input.slice(action.length));
                machine.run(160);
            }
        }
        const text = trace.text();
        const error = fault();
        const observed = text.includes(anchor);
        const prompt = /\r\n>$/.test(text);
        const status = error ? 'interpreter-error' : observed && prompt ? 'text-action' : 'inconclusive';
        return {status, error, observed, prompt, tokenBytes: data.length, outputBytes: text.length};
    } finally {
        machine.stop();
    }
}

// The separate CPCBasic profile compiles Locomotive syntax in a worker.
// Stop at the first compiler error, input request or completion.
function cpcBasic (worker, code) {
    const scope = {setTimeout, clearTimeout, console: {warn () {}, log () {}, error () {}}};
    scope.self = scope;
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('CPCBasic worker timed out')), 5000);
        scope.postMessage = ({type, text}) => {
            if (!['error', 'input', 'done', 'output-limit'].includes(type)) return;
            clearTimeout(timeout);
            resolve({status: type, diagnostic: text?.split('\n')[0]});
        };
        runInNewContext(worker, scope);
        scope.onmessage({data: {type: 'run', runId: 1, code, maxOutputChars: 8192}});
    });
}

export async function probeCpc (editions, record) {
    const [{default: create}, os, basic, assembler, ext, com, worker] = await Promise.all([
        import(new URL('chips/bw-chips.mjs', assets)), bytes('cpc-open/cpc-firmware.rom'),
        bytes('cpc-open/crispbasic-cpc.rom'), bytes('cpc-open/crispbasic-cpc-asm.rom'), bytes('cpc-open/cpc-ext.rom'),
        bytes('roms/bbcbasic.com'),
        createCpcBasicWorkerSource('http://localhost/', async url => ({
            ok: true, text: () => readFile(new URL('cpcbasic/' + url.pathname.split('/').at(-1), assets), 'utf8')
        }))
    ]);
    const core = await create();
    // As loadOpenCpcRoms ships them: the firmware's extension ROM sits in slot 7 (#2647).
    const roms = {os, basic, upper: [{slot: 1, bytes: assembler}, {slot: 7, bytes: ext}]};
    await checkTransfer(core, roms, com);
    for (const edition of editions) {
        const {id, language, readable, numbered} = edition;
        const slim = await probeChain(core, roms, cpcRecords(com, numbered), edition, false);
        let translated;
        if (id !== 'intro') {
            const source = liveListing(readable, id, language, {records: false});
            assert.doesNotMatch(source, /\bCALL 5\b/, 'Private CP/M services cannot run on the CPC');
            translated = await probeChain(core, roms, cpcRecords(com, source), edition, true);
        }
        record({id, language, slim, translated, cpcbasic: await cpcBasic(worker, numbered)});
    }
}
