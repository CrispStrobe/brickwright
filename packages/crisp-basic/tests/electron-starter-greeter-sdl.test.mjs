// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('guided greeter takes a mood before each name, asks new visitors for a phrase and recalls it on return', async t => {
    const {text} = await runSDL(t, 'greeter', '', {
        main: true, keys: '\r2Chris\rTime to draw!\rS3N1Alex\rTake a bow.\rN3CHRIS\rQ'
    });
    assert.equal(text.match(/Teach me a greeting/g)?.length, 2);
    assert.equal(text.match(/How is today going\?/g)?.length, 3);
    assert.match(text, /What happens if you change my words\?/);
    assert.match(text, /Let's put that energy into a tune\./);
    const last = text.slice(text.lastIndexOf('I remember you!'));
    assert.match(last, /Playful voice +\/ +Visit 2[\s\S]*Cheers for Chris![\s\S]*Time to draw!/);
    assert.match(last, /We can sit quietly for a while\./);
    assert.doesNotMatch(last, /Take a bow\./);
});

test('greeter offers short direct visits, editing, cancelling a removal and forgetting before re-entry', async t => {
    const {text} = await runSDL(t, 'greeter', '', {
        main: true, keys: 'Maya\rTBlue\rTGold\rM2FNGFYmaya\rQ'
    });
    assert.match(text, /Current greeting[\s\S]*Blue/);
    assert.match(text, /Shall we put the kettle on\?[\s\S]*Gold/);
    const last = text.slice(text.lastIndexOf('A new visitor'));
    assert.match(last, /Warm voice +\/ +Visit 1[\s\S]*Hello, maya!/);
    assert.doesNotMatch(last, /Gold|Blue|What happens if you change my words\?/);
});

test('greeter line input refuses overlong names and phrases until the extra key is removed', async t => {
    const name = 'ABCDEFGHIJKLMNOPQRSTUVWX';
    const phrase = '1234567890123456789012345678901234';
    const {text} = await runSDL(t, 'greeter', '', {
        main: true, keys: name + 'Z\r\x08\rT' + phrase + '9\r\x7f\rQ'
    });
    assert.ok(text.match(/Backspace to remove excess: 1/g)?.length >= 4);
    const last = text.slice(text.lastIndexOf('A new visitor'));
    assert.ok(last.includes('Hello, ' + name + '!'));
    assert.ok(last.includes(phrase));
});

test('the collection tour goes straight to guided chat and can quit immediately', async t => {
    const {text} = await runSDL(t, 'greeter', 'Z%=&454C53:T%=1:PROCmain', {keys: 'q'});
    assert.match(text, /How is today going\?/);
    assert.doesNotMatch(text, /Visitor book/);
});

test('German visitor and greeting survive Latin-1 key input, ignored arrows and a return visit', async t => {
    const {text} = await runSDL(t, 'greeter', '', {
        main: true, keys: 'Jö\x88rg\rTGrüße aus Köln!\rNJÖRG\rQ'
    });
    assert.match(text, /I remember you![\s\S]*Hello, Jörg[\s\S]*Grüße aus Köln!/);
});
