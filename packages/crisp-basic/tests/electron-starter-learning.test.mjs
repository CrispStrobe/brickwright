// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {learningSource, progressBook, receiveProgress, validProgress} from '../examples/electron-starter/web/learning.mjs';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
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
        const messages = JSON.parse(await readFile(new URL('de/' + id + '.json', suiteRoot)));
        const ok = Array(count).fill(1);
        for (const listing of [source, germanStarterSource(source,id,messages)]) {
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
