// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test, {after, before} from 'node:test';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';

const cxx = process.env.CXX || 'c++';
const cc = process.env.CC || 'cc';
const hostCompiler = tool => spawnSync(tool, ['--version'], {stdio: 'ignore'}).status === 0;
const haveCxx = hostCompiler(cxx);
const unavailable = haveCxx ? false : 'A host C++ compiler is needed for the TFT renderer test.';
const harness = fileURLToPath(new URL('./fixtures/tft-basic-vdu.cpp', import.meta.url));
const cxxFlags = ['-std=c++11', '-O2', '-Wall', '-Wextra', '-Werror'];
const black = 0, red = 0xf800, magenta = 0xf81f, green = 0x07e0, white = 0xffff, blue = 0x001f;

let work;
let renderer;
before(() => {
    if (!haveCxx) return;
    work = mkdtempSync(join(tmpdir(), 'bw-tft-vdu-'));
    renderer = join(work, 'render');
    execFileSync(cxx, [...cxxFlags, harness, '-o', renderer]);
});
after(() => {
    if (work) rmSync(work, {recursive: true, force: true});
});

const word = value => [value & 255, (value >> 8) & 255];
const plot = (kind, x, y) => [25, kind, ...word(x), ...word(y)];
const move = (x, y) => plot(4, x, y);
const draw = (x, y) => plot(5, x, y);
const color = value => [18, 0, value];
const origin = (x, y) => [29, ...word(x), ...word(y)];
const viewport = (left, bottom, right, top) => [24, ...[left, bottom, right, top].flatMap(word)];

function framebuffer (executable, input) {
    const bytes = execFileSync(executable, [], {input, timeout: 5000});
    assert.equal(bytes.length, 128 * 160 * 2);
    return {
        at: (x, y) => bytes.readUInt16LE(2 * (128 * y + x)),
        logical: (x, y) => bytes.readUInt16LE(2 * (128 * (159 - Math.floor(y * 160 / 1024)) + Math.floor(x * 128 / 1280)))
    };
}

function pixels (...packets) {
    return framebuffer(renderer, Buffer.from(packets.flat()));
}

const check = (name, callback) => test(name, {skip: unavailable}, callback);

check('existing mode 1 examples keep the baseline and filled rectangle colors', () => {
    const frame = pixels([22, 1], color(1), move(0, 0), draw(1279, 0),
        color(2), move(100, 400), plot(97, 200, 100));
    assert.equal(frame.at(0, 159), magenta);
    assert.equal(frame.at(127, 159), magenta);
    assert.equal(frame.at(20, 86), green);
    assert.equal(frame.at(0, 0), black);
});

check('MOVE BY changes the cursor without leaving a mark', () => {
    const frame = pixels([22, 1], color(2), move(100, 100), plot(0, 100, 100), plot(65, 0, 0));
    assert.equal(frame.logical(100, 100), black);
    assert.equal(frame.logical(200, 200), green);
});

check('DRAW BY accepts a signed displacement and paints both endpoints', () => {
    const frame = pixels(color(1), move(300, 100), plot(1, -200, 0));
    assert.equal(frame.logical(100, 100), red);
    assert.equal(frame.logical(200, 100), red);
    assert.equal(frame.logical(300, 100), red);
    assert.equal(frame.logical(90, 100), black);
});

check('the four relative outline segments from RECTANGLE leave its interior clear', () => {
    const frame = pixels(move(100, 100), plot(9, 200, 0), plot(9, 0, 200), plot(9, -200, 0), plot(9, 0, -200));
    for (const [x, y] of [[100, 100], [200, 100], [300, 100], [300, 200], [300, 300], [200, 300], [100, 200]]) {
        assert.equal(frame.logical(x, y), white);
    }
    assert.equal(frame.logical(200, 200), black);
});

for (const [start, travel, omitted] of [[200, 100, 300], [300, -100, 200]]) {
    check(`outline lines omit their final pixel from ${start} to ${omitted}`, () => {
        const frame = pixels(move(start, 100), plot(9, travel, 0));
        assert.equal(frame.logical(start, 100), white);
        assert.equal(frame.logical(250, 100), white);
        assert.equal(frame.logical(omitted, 100), black);
    });
}

check('ORIGIN offsets absolute coordinates and does not change a relative displacement', () => {
    const frame = pixels(origin(640, 512), move(0, 0), plot(65, 100, 100), plot(69, -100, -100));
    assert.equal(frame.logical(740, 612), white);
    assert.equal(frame.logical(540, 412), white);
    assert.equal(frame.logical(640, 512), black);
});

check('off-screen point coordinates do not light the nearest edge pixel', () => {
    const frame = pixels(plot(69, -1, 0), plot(69, 0, -1), plot(69, 1280, 0), plot(69, 0, 1024));
    assert.equal(frame.at(0, 159), black);
    assert.equal(frame.at(127, 159), black);
    assert.equal(frame.at(0, 0), black);
});

check('a clipped diagonal retains its original slope through the left pixel edge', () => {
    const frame = pixels(move(-200, 0), draw(200, 256));
    assert.equal(frame.at(0, 139), white);
    assert.equal(frame.at(20, 119), white);
    assert.equal(frame.at(0, 159), black);
});

check('filled rectangles intersect the panel without smearing wholly outside shapes', () => {
    const frame = pixels(color(1), move(-20, 0), plot(97, -100, 200),
        color(2), move(-100, 300), plot(97, 200, 100));
    assert.equal(frame.logical(0, 100), black);
    assert.equal(frame.logical(0, 350), green);
    assert.equal(frame.logical(100, 350), green);
    assert.equal(frame.logical(110, 350), black);
});

check('a viewport is relative to ORIGIN and bounds both plotting and CLG', () => {
    const frame = pixels(color(1), move(0, 0), plot(97, 1279, 1023),
        origin(200, 200), viewport(0, 0, 200, 200), color(128 + 4), [16],
        color(2), move(-100, 100), draw(300, 100));
    assert.equal(frame.logical(190, 250), red);
    assert.equal(frame.logical(200, 250), blue);
    assert.equal(frame.logical(400, 250), blue);
    assert.equal(frame.logical(410, 250), red);
    assert.equal(frame.logical(200, 300), green);
    assert.equal(frame.logical(400, 300), green);
    assert.equal(frame.logical(410, 300), red);
});

check('restoring the default viewport also restores the origin and graphics cursor', () => {
    const frame = pixels(origin(400, 400), viewport(0, 0, 200, 200), move(100, 100), [26], plot(65, 0, 0), plot(69, 900, 600));
    assert.equal(frame.logical(0, 0), white);
    assert.equal(frame.logical(900, 600), white);
    assert.equal(frame.logical(500, 500), black);
});

check('background plots use the background pen without changing the foreground', () => {
    const frame = pixels(color(1), move(100, 100), draw(300, 100), color(128 + 4),
        plot(71, 200, 100), plot(69, 400, 100));
    assert.equal(frame.logical(100, 100), red);
    assert.equal(frame.logical(200, 100), blue);
    assert.equal(frame.logical(400, 100), red);
});

check('VDU 20 restores the foreground and background colors without erasing the drawing', () => {
    const frame = pixels(color(128 + 4), [16], color(1), plot(69, 100, 100), [20],
        plot(69, 200, 200), plot(71, 300, 300));
    assert.equal(frame.logical(100, 100), red);
    assert.equal(frame.logical(200, 200), white);
    assert.equal(frame.logical(300, 300), black);
    assert.equal(frame.logical(900, 800), blue);
});

check('MODE restores the whole panel including its origin', () => {
    const frame = pixels(color(128 + 4), [16], color(1), plot(69, 100, 100),
        origin(400, 400), viewport(0, 0, 100, 100), [22, 1], plot(69, 0, 0));
    assert.equal(frame.logical(100, 100), black);
    assert.equal(frame.logical(900, 800), black);
    assert.equal(frame.logical(0, 0), white);
});

check('reversed viewport bounds preserve the existing clipping window', () => {
    const frame = pixels(viewport(200, 200, 300, 300), viewport(101, 100, 100, 110),
        plot(69, 250, 250), plot(69, 100, 100));
    assert.equal(frame.logical(250, 250), white);
    assert.equal(frame.logical(100, 100), black);
});

check('a triangle fills the interior for either vertex order', () => {
    for (const swap of [false, true]) {
        const a = [100, 100], b = [400, 100];
        const frame = pixels(color(2), move(...(swap ? b : a)), move(...(swap ? a : b)), plot(85, 250, 400));
        assert.equal(frame.logical(250, 200), green);
        assert.equal(frame.logical(250, 400), green);
        assert.equal(frame.logical(100, 350), black);
    }
});

check('a circle outline and filled circle render their centre differently', () => {
    const outline = pixels(move(640, 512), plot(145, 100, 0));
    const disk = pixels(move(640, 512), plot(153, 100, 0));
    assert.equal(outline.at(64, 79), black);
    assert.equal(outline.at(74, 79), white);
    assert.equal(outline.at(64, 63), white);
    assert.equal(disk.at(64, 79), white);
    assert.equal(disk.at(75, 79), black);
});

check('an ellipse uses the two previous move positions and distinct radii', () => {
    const drawEllipse = kind => pixels(move(640, 512), plot(0, 200, 0), plot(kind, 0, 64));
    const outline = drawEllipse(193);
    const filled = drawEllipse(201);
    assert.equal(outline.at(64, 79), black);
    assert.equal(outline.at(84, 79), white);
    assert.equal(outline.at(64, 69), white);
    assert.equal(filled.at(64, 79), white);
    assert.equal(filled.at(64, 68), black);
});

check('a huge filled circle clips its drawing to one bounded panel', () => {
    const frame = pixels(move(0, 0), plot(153, 32767, 32767));
    assert.equal(frame.at(0, 159), white);
    assert.equal(frame.at(127, 0), white);
});

check('ignored VDU packets consume their payload without clearing the diagram', () => {
    const frame = pixels(plot(69, 200, 200), [1, 16], [23, 16, 25, 16, 22, 16, 16, 16, 16, 16]);
    assert.equal(frame.logical(200, 200), white);
    assert.equal(frame.logical(0, 0), black);
});

for (const target of ['microbit-v2', 'pybadge']) {
    test(`CrispBASIC compiles a ${target} graphics program that the firmware renderer can draw`, {
        skip: unavailable || (!hostCompiler(cc) && 'A host C compiler is needed to run the generated BASIC program.')
    }, () => {
        const program = join(work, `${target}.c`);
        const object = join(work, `${target}.o`);
        const executable = join(work, target);
        const source = `MODE 1
ORIGIN 100,100
GCOL 0,1
RECTANGLE 0,0,200,200
GCOL 0,2
MOVE 50,50
DRAW BY 100,0
CIRCLE FILL 400,400,40
GCOL 0,3
ELLIPSE 650,500,100,64
END`;
        writeFileSync(program, compileSource(source, {target, filename: 'tft.bas'}).c);
        execFileSync(cc, ['-std=c99', '-O2', '-c', program, '-o', object]);
        execFileSync(cxx, [...cxxFlags, '-DBW_COMPILED_BASIC', harness, object, '-lm', '-o', executable]);
        const frame = framebuffer(executable);
        assert.equal(frame.logical(100, 100), magenta);
        assert.equal(frame.logical(300, 200), magenta);
        assert.equal(frame.logical(200, 150), green);
        assert.equal(frame.logical(500, 500), green);
        assert.equal(frame.logical(500, 590), black);
        assert.equal(frame.logical(850, 600), white);
        assert.equal(frame.logical(750, 600), black);
    });
}
