// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {learningSource, progressBook, receiveProgress, validProgress} from '../examples/electron-starter/web/learning.mjs';
import {starterSource} from '../scripts/electron-starter-locale.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';

function fixture() {
    const data = new Map();
    const store = {
        setItem: (key, value) => data.set(key, value),
        getItem: key => data.get(key),
        removeItem: key => data.delete(key)
    };
    return {data, store, open: () => progressBook(() => store)};
}

test('lessons reject broken or nonnumeric data before generating either edition', async () => {
    const {data, open} = fixture();
    const book = open();
    for (const [id, count] of [['keyboard',328],['greeter',8],['rivergame',8]]) {
        const source = await readFile(new URL(id + '.bas', suiteRoot), 'utf8');
        const ok = Array(count).fill(1);
        for (const listing of [source, starterSource(source, id, 'de')]) {
            assert.match(learningSource(listing,id,ok), /learn%\(0\)=1/);
            for (const value of [-1, '999:PRINT 1234', null, 1.5, 100000000]) {
                const bad = [value, ...ok.slice(1)];
                assert.equal(validProgress(id,bad), false);
                assert.equal(learningSource(listing,id,bad), learningSource(listing,id,null));
            }
        }
        book.write(id,'1',ok);
        assert.deepEqual(open().read(id,'1'), ok);
        assert.equal(open().read(id,'2'), undefined);
        const key = [...data.keys()].at(-1);
        for (const junk of ['{','[]','false','x'.repeat(4097)]) {
            data.set(key, junk);
            assert.equal(book.read(id,'1'), undefined);
        }
    }
    assert.equal(validProgress('rivergame',[0,0,0,0,0,0,0,32]),false);
    assert.equal(validProgress('keyboard',Array(328).fill(3)),false);
});

test('training checkpoints ignore tour trailers and incomplete or impossible counts', () => {
    const records = [];
    const feed = receiveProgress('greeter', v => records.push(v));
    const message = [211,76, 4,1,0,0, ...Array(28).fill(0)];
    [3,4,1,5,55,2,0, ...message, ...message, 211,76,255,255,255,255, ...Array(28).fill(0),
        ...message.slice(0,-1)].forEach(feed);
    assert.deepEqual(records, Array(2).fill([260,0,0,0,0,0,0,0]));
});

test('disabled or exhausted browser storage keeps the current visit usable and isolates learners', () => {
    const {store, open} = fixture();
    const working = open();
    store.setItem = () => { throw Error('quota'); };
    for (const book of [working,open(),progressBook(() => { throw Error('disabled'); })]) {
        const row = Array(8).fill(1);
        book.write('greeter','1',row);
        book.write('greeter','2',row);
        book.write('greeter','1',null);
        assert.equal(book.persistent,false);
        assert.deepEqual(book.read('greeter','2'),row);
        assert.equal(book.read('greeter','1'),undefined);
        assert.equal(book.read('rivergame','2'),undefined);
    }
});

test('KEYBOARD keeps old totals and loads the local civil day independently of the tour clock', async () => {
    const source = await readFile(new URL('keyboard.bas', suiteRoot), 'utf8');
    const {open} = fixture();
    const old = Array(328).fill(0);
    old[0] = 73;
    old[7] = 2;
    old[36] = 135;
    open().write('keyboard','1',old);
    for (const [year, month, day, hour] of [[2026,2,29,0],[2026,2,29,23],[2026,2,30,0],[2028,1,29,23]]) {
        const date = new Date(year,month,day,hour,30);
        const listing = learningSource(source,'keyboard',open().read('keyboard','1'),date);
        const restore = listing.split('DEF PROCwebLoad\n')[1].split('ENDPROC')[0].trim().split('\n');
        assert.deepEqual(restore, ['practiceDay%=' + Date.UTC(year,month,day) / 86400000,
            'learn%(0)=73','learn%(7)=2','learn%(36)=135']);
        assert.match(listing, /FOR webIndex%=0 TO 581/);
    }
});

test('KEYBOARD commits whole, validated history records and leaves other learners intact', () => {
    const {open} = fixture();
    const values = [...Array(575).fill(0),1,3,7,14,30,60,2];
    values[335] = 200042;
    values[408] = 2;
    values.splice(435,10,20001,1,0,50,1,20000,1,1,73,0);
    const invalid = (i, v) => {
        const copy = values.slice();
        copy[i] = v;
        assert.equal(validProgress('keyboard',copy),false);
    };
    assert.equal(validProgress('keyboard',values.slice(0,575)),true);
    invalid(575,0);
    invalid(576,8);
    invalid(580,61);
    invalid(581,21);
    invalid(335,200040); // zero interval
    invalid(335,200047); // unknown interval
    invalid(435,1000000);
    invalid(440,20001); // repeated day
    invalid(446,1); // hits without a day
    invalid(448,'1:PRINT 123');
    assert.equal(validProgress('keyboard',Array(575)),false);
    const send = row => {
        const data = Buffer.alloc(row.length * 4);
        row.forEach((v,i) => data.writeUInt32LE(v,4*i));
        return [211,76,...data];
    };
    const book = open();
    const feed = receiveProgress('keyboard',row => book.write('keyboard','1',row));
    const bytes = send(values);
    bytes.slice(0,-1).forEach(feed);
    assert.equal(open().read('keyboard','1'),undefined);
    feed(bytes.at(-1));
    send(values.with(440,20001)).forEach(feed);
    assert.deepEqual(open().read('keyboard','1'),values);
    book.write('keyboard','2',values);
    book.write('keyboard','1',null);
    assert.equal(open().read('keyboard','1'),undefined);
    assert.deepEqual(open().read('keyboard','2'),values);
});

test('KEYBOARD retains two years of unique dated totals and clears both stores on reset', () => {
    const {open,data} = fixture();
    const book = open(), values = Array(575).fill(0);
    for (let day=20000; day<=20730; day++) {
        values.splice(435,5,day,1,2,123,0);
        book.write('keyboard','1',values);
    }
    values[436]=4;
    book.write('keyboard','1',values);
    assert.equal(open().days('1').length,730);
    assert.deepEqual(open().days('1')[0],[20730,4,2,123,0]);
    assert.equal(open().days('1').at(-1)[0],20001);
    assert.deepEqual(open().days('2'),[]);
    book.write('keyboard','1',Array(575).fill(0));
    assert.deepEqual(open().days('1'),[]);
    assert.equal(data.size,1);
    book.write('keyboard','1',values);
    data.set('crisp-starter-v1-1-keyboard-days','[["junk"],[20729,1,-1,1,0],[20731,1,0,3,1]]');
    assert.deepEqual(open().days('1'),[[20730,4,2,123,0]]);
    book.write('keyboard','1',null);
    assert.equal(data.size,0);
});

test('report windows pool attempts and elapsed ticks while ignoring gaps and neighbouring days', async () => {
    const {period} = await import('../examples/electron-starter/web/report.mjs');
    const days = [[301,50,0,10,6],[300,99,0,5900,4],[294,1,1,100,0],[293,0,10,0,0]];
    assert.deepEqual(period(days,300,7),{start:294,end:300,active:2,hits:100,misses:1,
        lessons:4,accuracy:99,rate:100});
    assert.equal(period(days,293,7).accuracy,0);
    assert.equal(period(days,293,7).rate,null);
    assert.equal(period(days,292,365).accuracy,null);
});

test('GREETER transports all seven replies at maximum length and rejects invalid workshop data', async () => {
    const {captureWork,validateWork,workshopSource} = await import('../examples/electron-starter/web/projects.mjs');
    const text = 'Grüße, "Ada":PRINT'.padEnd(34,'Ä');
    const row = [...Buffer.from(text,'latin1'),0];
    const stream = [210,3,...Array(4).fill([4,...row]).flat(),...Array(3).fill([4,3,3,...row]).flat(),212];
    const capture = captureWork('greeter');
    for (const n of stream.slice(0,-1)) assert.equal(capture(n),undefined);
    const data = capture(stream.at(-1));
    assert.deepEqual(data.moods,Array(4).fill([4,text]));
    assert.deepEqual(data.items,Array(3).fill([4,3,3,text]));
    const source = await readFile(new URL('greeter.bas',suiteRoot),'utf8');
    const listing = workshopSource(source,'greeter',data);
    assert.ok(!listing.includes(text));
    assert.ok(listing.split('DEF PROCopenWork').at(-1).split('\n').every(s=>s.length<255));
    for (const bad of [text+'A','x\r','-','Q','🦊',' x','']) {
        assert.throws(()=>validateWork('greeter',{...data,moods:data.moods.with(2,[4,bad])}));
    }
    assert.throws(()=>validateWork('greeter',{...data,voice:0}));
    assert.throws(()=>validateWork('greeter',{...data,items:data.items.with(1,[4,4,1,text])}));
    assert.throws(()=>validateWork('rivergame',data));
    const puzzle = {format:data.format,activity:'rivergame',items:[[0,15,7]]};
    assert.deepEqual(validateWork('rivergame',puzzle),puzzle);
    for (const bad of [[-1,15,1],[0,16,1],[0,15,8],[0,15,2.5],[0,15,'1'],[0,15,1,0]]) {
        assert.throws(()=>validateWork('rivergame',{...puzzle,items:[bad]}));
    }
});
