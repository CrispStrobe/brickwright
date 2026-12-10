// SPDX-License-Identifier: BSD-3-Clause
// Optional research only. No network, ROMs, emulator or cassette included.
// Emulate key presses, cassette transport and display. Do not read guest RAM.
const {readFileSync, writeFileSync, mkdirSync} = require('node:fs');
const {resolve, join} = require('node:path');
const {gunzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
const {runInThisContext} = require('node:vm');
const assert = require('node:assert/strict');

const [, , checkout, image, destination, trials] = process.argv;
if (!destination) throw Error('Usage: node observe.cjs /path/to/elkjs /path/to/Intro_E.uef /scratch/output [trials.json]');
const output = resolve(destination);
mkdirSync(output, {recursive: true});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sources = ['elkjs', 'processor', 'display', 'tape', 'keyboard', 'sheila', 'memory', 'sound',
    'js-unzip', 'uef_file'].map(name => [name + '.js', readFileSync(join(checkout, name + '.js'))]);
const emulator = sha(Buffer.concat(sources.map(([, bytes]) => bytes)));
assert.equal(emulator, '31160f93e4d4bb5a4a0ea4fbfa362cec5e6a8069da1d963048b43d1a2217f107', 'Expected dmcoles/elkjs ff123355407f79a91f808e31222dcca5d51ea87f');
const tape = readFileSync(image);
assert.equal(sha(tape), 'f935988b2c30a87c6bb57d5e35f2e4bd71d816a3986e78c89fdaeebeef1cccf6');
const media = {tape: gunzipSync(tape), './os.rom': readFileSync(join(checkout, 'os.rom')),
    './basic.rom': readFileSync(join(checkout, 'basic.rom'))};
assert.equal(sha(media['./os.rom']), 'b63f851d79498f598999d923b7c9f62e2525c34f0b9cd2d4b328b89d622dcda4');
assert.equal(sha(media['./basic.rom']), '45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079');

// This one-shot process stands in for the browser's timer, canvas and local file requests.
let next, pixels;
global.window = global;
global.setTimeout = callback => { next = callback; };
global.document = {getElementById: () => ({getContext: () => ({
    createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}),
    putImageData: frame => { pixels = frame.data; }
})})};
global.XMLHttpRequest = class {
    open(method, file) { assert.ok(Object.hasOwn(media, file)); this.response = media[file]; }
    send() { this.onload(); }
};
for (const [filename, source] of sources) runInThisContext(source.toString('utf8'), {filename});
function advance(frames) { for (let i = 0; i < frames; i++) next(); }
function key(codes, hold = 4, release = 4) {
    for (const keyCode of codes) document.onkeydown({keyCode});
    advance(hold);
    for (const keyCode of codes) document.onkeyup({keyCode});
    advance(release);
}
function type(text) {
    for (const c of text) key(({'"': [16, 50], '\r': [13], '/': [191], '(': [16, 56], ')': [16, 57], ':': [222], ',': [188], '.': [190],
        '?': [16, 191], '%': [16, 53], '$': [16, 52], '=': [16, 189], '+': [16, 186], '*': [16, 222], '-': [189], ';': [186]})[c] ||
        [c.charCodeAt(0)]);
}

// Positions are counts of the emulator's forward button from rewind. They refer
// only to the checked image. Each case starts a fresh virtual machine.
const confirm = ['Y', 745, '!', [32], 830, '!'];
// Elapsed units are callbacks in this specific emulator. Each held-key
// interval, like a key press, also includes four release callbacks.
const hold = (frames, ...keys) => ({frames, keys});
const drive = keys => [238, 'Y', 745, [32], 465, '!', hold(114, ...keys), '!', 120, '!', 100, '!'];
const opening = first => [350, 'Y', 745, [32], 830, '\r', 300, 'A', 80, '\r', 300, 'AA', 140,
    '\r', 300, first, 640, '!', ...Array(4).fill(['X', 80, '\r', 850, '!']).flat()];
const flight = inputs => [690, 'Y', 745, [32], 380, ...inputs, '!', 200, '!', 200, '!'];
const fire = wait => [738, 'Y', 745, [32], wait, hold(45, 88), '!', hold(65, 32), '!',
    hold(320, 32), '!', hold(1800, 32), '!'];
const cases = [
    ['intro', 0, '!', 'Y', 3300, '!', [32], 600, '!', [27], 150, '!', [32], 80, '12\r34\r56\r', 100, '!'],
    ['keyboard', 40, 'Y', 600, [32], 200, '!', [32], 300, '!', [32], 300, '!', [32], 300, '!'],
    ['sketch', 154, ...confirm, '4', [39], [38], '8', [40], '!'],
    ['piano', 186, 'Y', 600, [32], 70, 'CXZSFVGJ', 100, '!', [38], 40, 'COZ', 80, '!', [27], 250, '!'],
    ['dodgems', 238, ...confirm],
    ['biorhythms', 284, 'Y', 600, [32], 160, [32], 100, '1\r2\r1980\r', 180, '!', '2\r3\r1988\r', 500, '!', [32], 350, '!'],
    ['clock', 322, 'Y', 630, '!', [27], 200, '!', '2\r', 300, '!'],
    ['gomoku', 350, ...confirm],
    ['message', 406, ...confirm],
    ['greeter', 424, '!', 'FINE\r', 100, '!', 'CHRIS\r', 130, '!', 'HELLO\r', 140, '!', 'SAD\rCHRIS\r', 200, '!'],
    ['rivergame', 438, '!', [32], 300, '!', 'C\rB\r', 150, '!'],
    ['turtle', 536, '!', 'PROCFORWARD(3)\r', 120, '!', 'PROCRIGHT(90)\rPROCFORWARD(5)\r', 180, '!',
        'PROCPENUP\rPROCLEFT(90)\rPROCFORWARD(3)\r', 130, '!', 'PROCPENDOWN\rPROCFORWARD(2)\r', 130, '!'],
    ['solver', 588, '!', 'PROCGETMAZE(1)\r', 400, '!', 'PROCFORWARD(5)\r', 130, '!', 'PROCFORWARD(1)\rPROCRIGHT(90)\rPROCFORWARD(3)\r', 200, '!',
        'PROCGETMAZE(1)\r', 400, 'PROCRIGHT(90)\rPROCFORWARD(17)\rPROCLEFT(90)\rPROCFORWARD(12)\r', 200,
        'PROCLEFT(90)\rPROCFORWARD(15)\r', 250, '!'],
    ['patterns', 666, ...confirm, [32], 220, '34', 500, '!'],
    ['marslander', 690, ...confirm], ['bugzap', 738, ...confirm],
    ['island', 776, 'Y', 3745, '!', 3000, '!'], ['planets', 910, 'Y', 3745, '!', 138, '!'],
    ['drive-coast', ...drive([])], ['drive-turn', ...drive([191])], ['drive-fast', ...drive([191, 32])],
    ['computer-first', ...opening('Y')], ['player-first', ...opening('N')],
    ['fall', ...flight([hold(55)])], ['burn', ...flight([hold(55, 32)])],
    ['rotate', ...flight([hold(35, 90), hold(55, 32)])],
    ...[10, 20, 35, 55].map(wait => ['fire-' + wait, ...fire(wait)]),
    ['turtle-paint', 536, '!', 'PROCCHANGEPAINT("O")\r', 140, '!', 'PROCRIGHT(45):PROCFORWARD(5)\r', 140, '!',
        'PROCCHANGEPAINT("R")\r', 140, '!', 'PROCLEFT(45):PROCFORWARD(2)\r', 140, '!',
        'PROCRIGHT(135):PROCFORWARD(3)\r', 140, '!', 'PROCLEFT(225):PROCFORWARD(2)\r', 140, '!',
        'PROCRIGHT(12)\r', 140, '!', 'PROCRIGHT(315)\r', 140, '!', 'PROCFORWARD(30)\r', 140, '!',
        'PROCCHANGEPAINT("AB")\r', 140, '!'],
    ['solver-paint', 588, '!', 'PROCGETMAZE(1)\r', 400, '!', 'PROCCHANGEPAINT("X")\r', 140, '!',
        'PROCRIGHT(45):PROCFORWARD(3)\r', 140, '!', 'PROCPENUP:PROCFORWARD(3)\r', 140, '!',
        'PROCPENDOWN:PROCLEFT(45):PROCFORWARD(1)\r', 140, '!'],
    ['bye', 1018, ...confirm, [32], 120, '!']
];
const hashes = {};
const selected = trials ? JSON.parse(readFileSync(trials, 'utf8')) : cases;
const seen = new Set();
for (const [id, position, ...steps] of selected) {
    assert.ok(typeof id === 'string' && /^[a-z0-9-]+$/.test(id) && !seen.has(id), 'Expected a unique trial slug');
    seen.add(id);
    assert.ok(position === 'basic' || (Number.isSafeInteger(position) && position >= 0 && position <= 1018));
    const machine = ElkJs('screen');
    machine.setAutoLoad(false);
    machine.openFile('tape');
    advance(100);
    key([17, 123], 5); // Control + Break
    advance(100);
    // A BASIC prompt trial needs no cassette command. Use the same ROMs,
    // display and keyboard timing to measure free space or test syntax.
    if (position !== 'basic') {
        for (let n = 0; n < position; n++) machine.tapeFwd();
        type('CHAIN""\r');
        advance(2100);
    }
    let number = 0;
    for (const step of steps) {
        if (step === '!') {
            const name = id + '-' + (++number);
            assert.equal(pixels.length, 640 * 512 * 4);
            hashes[name] = sha(pixels);
            if (id === 'island' || id === 'planets') {
                // The partial loads had a completely black strip below row 459.
                let blue = 0;
                for (let i = 460 * 640 * 4; i < pixels.length; i += 4) {
                    if (pixels[i + 2] && !pixels[i]) blue++;
                }
                assert.ok(blue > 1000, name + ': expected water or a planet near the bottom');
                if (number === 2) assert.notEqual(hashes[name], hashes[id + '-1'], id + ': expected motion');
            }
            writeFileSync(join(output, name + '.rgba'), pixels);
        } else if (typeof step === 'number') advance(step);
        else if (Array.isArray(step)) key(step, 5);
        else if (step.down) {
            for (const keyCode of step.down) document.onkeydown({keyCode});
        } else if (step.up) {
            for (const keyCode of step.up) document.onkeyup({keyCode});
        } else if (typeof step === 'object') key(step.keys, step.frames, step.release);
        else type(step);
    }
    console.log(id, number);
}
writeFileSync(join(output, 'frames.json'), JSON.stringify({emulator, image: sha(tape), hashes}, null, 2) + '\n');
