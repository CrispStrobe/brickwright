// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('Tactics starts at setup, corrects a miss, reveals both threats, retries and returns to normal play', async t => {
    const {text} = await runSDL(t, 'gomoku', '', {main: true, keys: 'tav h trh utf1vq'});
    assert.match(text, /T tactics[\s\S]*Tactics 1\/6[\s\S]*Complete the broken four[\s\S]*Winning cells: \+ you[\s\S]*Try again/);
    assert.match(text, /Hint: Complete five[\s\S]*Solved 1\/6[\s\S]*Correct![\s\S]*Tactics 2\/6[\s\S]*Block the broken four/);
    assert.match(text, /Solved 2\/6[\s\S]*Move taken back[\s\S]*Tactics 3\/6[\s\S]*Wins: you 0[\s\S]*Winning cells/);
});

test('Bugzap Storm is reachable by keyboard and independent of ten tries', async t => {
    const {text} = await runSDL(t, 'bugzap', '', {main: true, keys: 'bhh3cbbq'});
    assert.match(text, /B storm[\s\S]*STORM Best[\s\S]*Storm: dodge[\s\S]*QUICK[\s\S]*TEN TRIES/);
    assert.match(text, /TEN TRIES[\s\S]*STORM Best[\s\S]*B normal[\s\S]*HIT RATE[\s\S]*Bugzap signed off/);
});

test('Bugzap shows when to move, when to stay clear and what ended the storm', async t => {
    const {text} = await runSDL(t, 'bugzap', `
MODE 1:OFF
PROCsetup:storm%=TRUE:PROCnew
REPEAT:PROCphysics(0.02):UNTIL stormPhase%=1
PROCdraw:PROCcontrol("X")
REPEAT:PROCphysics(0.02):UNTIL stormPhase%=2
PROCdraw:REPEAT:PROCphysics(0.02):UNTIL lost%
PROCdraw
`);
    assert.match(text, /DODGE NOW![\s\S]*Stay clear[\s\S]*CAUGHT BY A SPARK/);
});

test('Fivefold independently selects contrasting markers and carries both choices to the next board', async t => {
    const {text} = await runSDL(t, 'gomoku', '', {main: true, keys: 'do1cq'});
    assert.match(text, /You cyan dot[\s\S]*CPU white ring[\s\S]*You cyan dot[\s\S]*CPU red ring/);
    assert.match(text, /Moves 0[\s\S]*You red dot[\s\S]*CPU gold ring[\s\S]*Night/);
});

test('Fivefold switches opponents and previews both future wins before the first move', async t => {
    const {text} = await runSDL(t,'gomoku','',{main:true,keys:'llttthe q'});
    assert.match(text,/3 Tactician[\s\S]*1 Builder[\s\S]*2 Guard/);
    assert.match(text,/One block fails[\s\S]*Your wins 2[\s\S]*L10 J12[\s\S]*Solved 1\/6/);
});

test('Bugzap lab teaches a bounce and a breach and returns to a clean quick ten-try game', async t => {
    const {text} = await runSDL(t,'bugzap','',{main:true,keys:'3ct2z jjjj3jjjrtllq'});
    assert.match(text,/T lab[\s\S]*TIMING LAB 2[\s\S]*Miss in 1260 ms[\s\S]*Fire now +Hit \+90 in 700 ms/);
    assert.match(text,/In flight +Hit \+90 in 100 ms[\s\S]*Frame 35[\s\S]*Result +Hit \+90[\s\S]*Drop \+15/);
    assert.match(text,/Last pass![\s\S]*Frame 25[\s\S]*Too late[\s\S]*TIMING LAB 3 +FROZEN/);
    assert.match(text,/Too late[\s\S]*TEN TRIES +\.{10}[\s\S]*QUICK[\s\S]*No attempts to review yet/);
});

test('Bugzap German lab runs frame by frame and returns to Storm without entering the practice result', async t => {
    const {text} = await runSDL(t, 'bugzap', '', {
        main: true, keys: 'btpnnr3 jjtllq', de: true
    });
    assert.match(text,/ZEITLABOR 1 +LÄUFT[\s\S]*ZEITLABOR 1 +PAUSE[\s\S]*Im Flug +Treffer \+170 in 160 ms/);
    assert.match(text,/Ergebnis +Treffer \+170[\s\S]*STURM Rekord 0[\s\S]*Noch keine Versuche/);
});

const lap = aim => ['jjjjjj jjjjjj', aim + ' jjjj', ' jj'].join('\r');
for (const de of [false, true]) {
    test('BUGZAP relay plays both laps, retries and restores Storm in ' + (de ? 'German' : 'English'), async t => {
        const {text} = await runSDL(t, 'bugzap', '', {
            main: true, de, keys: 'btm' + lap('z') + '\r' + lap('x') + 'rmtlq'
        });
        const labels = de ? [
            'M Staffel', 'STAFFEL 1/6', 'Zeitfenster in Bildern 90', 'Treffer +25', 'Enter für den nächsten Lauf',
            'STAFFEL 4/6', 'Gespiegelt!', 'STAFFELERGEBNIS', 'Treffer 6/6', 'Gesamt 640', 'Rekord 640',
            'Neuer Rekord in dieser Sitzung!', 'STAFFEL 1/6', 'Gesamt 0', 'Rekord 640', 'Bestbild 60', 'ZEITLABOR 1',
            'STURM Rekord 0', 'Noch keine Versuche', 'Bugzap beendet.'
        ] : [
            'M Relay', 'RELAY 1/6', 'Frames left to fire 90', 'Hit +25', 'Return for the next leg',
            'RELAY 4/6', 'Mirrored!', 'RELAY RESULTS', 'Hits 6/6', 'Total 640', 'Best 640',
            'New personal best this session!', 'RELAY 1/6', 'Total 0', 'Best 640', 'Best at 60', 'TIMING LAB 1',
            'STORM Best 0', 'No attempts to review yet', 'Bugzap signed off.'
        ];
        let offset = 0;
        for (const label of labels) {
            const next = text.indexOf(label, offset);
            assert.ok(next >= 0, 'Missing ' + label);
            offset = next + label.length;
        }
    });
}
