#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Run from any directory after building the full native SDL runtime:
//   node validation/electron-starter-20261210/capture.mjs
// Pillow is required. CRISP_BASIC_CAPTURE_PYTHON overrides the Python executable;
// otherwise use CODEX_PRIMARY_RUNTIME_PYTHON, then python3 on PATH.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hostSDLTarget, sdlNativeTarget} from '../../scripts/sdl-native-targets.mjs';
import {runSDL} from '../../tests/helpers/electron-starter-sdl.mjs';

const output = dirname(fileURLToPath(import.meta.url));
const root = resolve(output, '../..');
const sourceRoot = join(root, 'examples/electron-starter');
const digest = value => createHash('sha256').update(value).digest('hex');
const target = sdlNativeTarget(process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget());
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK ||
    join(root, '.build/sdl/native', target.name, 'runtime'));
const runtime = join(runtimePack, target.runtime);
const python = process.env.CRISP_BASIC_CAPTURE_PYTHON || process.env.CODEX_PRIMARY_RUNTIME_PYTHON || 'python3';

// These are deterministic states of the shipped BASIC procedures, not edited
// screenshots, historical reference images, or claims about a full user journey.
const scenes = [
    {id: 'intro', caption: 'INTRO - the welcome demonstration', body: `
PROCmenuPalette
PROCwelcome
`},
    {id: 'keyboard', caption: 'KEYBOARD - exact case and visible key guidance', body: `
PROCkeyboardLesson(2,0)
PROCtypeKey("a")
keyboardLast$="x":PROCtypeKey("x"):keyboardWrong%=TRUE
PROCkeyboardDraw(450,FALSE)
`},
    {id: 'sketch', caption: 'SKETCH - retained strokes in three inks', body: `
PROCsketchInit
sketchPen%=FALSE:PROCsketchMove(-320,-192):sketchPen%=TRUE
PROCsketchMove(0,320):PROCsketchMove(240,192):PROCsketchMove(240,-192)
PROCsketchMove(0,-320):PROCsketchMove(-480,0)
sketchPen%=FALSE:PROCsketchMove(80,176):sketchPen%=TRUE
PROCsketchKey("2")
PROCsketchMove(112,0):PROCsketchMove(0,96):PROCsketchMove(-112,0):PROCsketchMove(0,-96)
sketchPen%=FALSE:PROCsketchMove(240,0):sketchPen%=TRUE
PROCsketchMove(112,0):PROCsketchMove(0,96):PROCsketchMove(-112,0):PROCsketchMove(0,-96)
sketchPen%=FALSE:PROCsketchMove(-120,-176):sketchPen%=TRUE
PROCsketchKey("3")
PROCsketchMove(0,128):PROCsketchMove(96,0):PROCsketchMove(0,-128)
sketchPen%=FALSE:PROCsketchMove(256,304):sketchPen%=TRUE
FOR captureStep%=1 TO 8
  PROCsketchMove(48*COS(captureStep%*PI/4),48*SIN(captureStep%*PI/4))
NEXT
PROCsketchScreen:PROCsketchCursor
`},
    {id: 'piano', caption: 'PIANO - octaves, retained notes and replay', body: `
PROCpianoInit
captureKeys$="ASDFGHJKJHGFDSAWSEDFTGYHU"
FOR captureStep%=1 TO LEN(captureKeys$)
  IF captureStep%=13 PROCpianoAction("]")
  PROCpianoAction(MID$(captureKeys$,captureStep%,1))
NEXT
PROCpianoDraw(pianoLast%)
`},
    {id: 'dodgems', caption: 'DODGEMS - dots, queued turns and speed control', body: `
PROCsetup:PROCnew:PROCsetSpeed(6)
FOR captureStep%=1 TO 6:PROCstep:NEXT
PROCturn("W")
FOR captureStep%=1 TO 4:PROCstep:NEXT
PROCturn("D")
FOR captureStep%=1 TO 4:PROCstep:NEXT
PROCdraw
`},
    {id: 'gomoku', caption: 'GOMOKU - 19 by 19 cells and a winning line', body: `
PROCsetup:PROCnew
FOR captureStep%=0 TO 3
  PROCplace(6+captureStep%,8,1)
  PROCplace(6+captureStep%,9,2)
NEXT
PROCplace(10,8,1)
cursorx%=10:cursory%=8
PROCdraw
`},
    {id: 'marslander', caption: 'MARSLANDER - safe touchdown and the next pad', body: `
PROCsetup:PROCnew
x=315:y=188:vy=-12:fuel=62
PROCphysics(0.20)
PROCdraw
`},
    {id: 'bugzap', caption: 'BUGZAP - an active beam in the sparse playfield', body: `
PROCsetup:PROCnew
launcher=300:PROCfire
FOR captureStep%=1 TO 90:PROCphysics(0.01):NEXT
PROCdraw
`},
    {id: 'clock', caption: 'CLOCK - analogue hands and shared digital time', body: `
PROCclockSet(14,35,10,0)
PROCclockDraw
`},
    {id: 'island', caption: 'ISLAND - palms, a filled beach and animated water', body: `
PROCislandScene
PROCislandSea(600)
COLOUR 3:PRINT TAB(1,28);"Sea: calm"
`},
    {id: 'planets', caption: 'PLANETS - turning latitude and longitude grids', body: `
PROCplanetsInit
planetTick%=360
PROCplanetsHeading
PROCplanetsUpdate(planetTick%)
PROCplanetsDraw
`}
];

function mainGraphicsSetup(source) {
    const main = source.slice(source.indexOf('\nDEF PROCmain') + 1).split('\nDEF ').slice(0, 1)[0];
    const firstCall = main.search(/^\s*PROC[a-zA-Z]/m);
    assert.ok(firstCall >= 0, 'main must have an explicit setup/drawing procedure');
    // Reuse the actual main palette and mode. INTRO and ISLAND configure their
    // palette in named procedures, which their scene bodies call unchanged.
    return main.slice(0, firstCall).split('\n').map(line => line.trim())
        .filter(line => /^(?:MODE |OFF$|COLOUR )/.test(line)).join('\n');
}

const work = await mkdtemp(join(tmpdir(), 'crisp-starter-visual-'));
const cleanups = [];
const harness = {after(callback) { cleanups.push(callback); }};
try {
    const receiptBytes = await readFile(join(runtimePack, 'runtime.json'));
    const receipt = JSON.parse(receiptBytes);
    const runtimeSha256 = digest(await readFile(runtime));
    const captures = [];
    for (const scene of scenes) {
        const sourceFile = join(sourceRoot, scene.id + '.bas');
        const sourceBytes = await readFile(sourceFile);
        const setup = mainGraphicsSetup(sourceBytes.toString('utf8'));
        const body = setup + '\n' + scene.body.trim() + '\n';
        const {frame} = await runSDL(harness, scene.id, body, {capture: true});
        assert.equal(frame.toString('ascii', 0, 2), 'BM');
        assert.equal(frame.readUInt16LE(28), 24);
        assert.deepEqual(await readFile(sourceFile), sourceBytes,
            `${scene.id}: source changed while rendering; rerun the capture`);
        await writeFile(join(work, scene.id + '.bmp'), frame);
        captures.push({id: scene.id, caption: scene.caption,
            source: relative(root, sourceFile).replaceAll('\\', '/'), sourceSha256: digest(sourceBytes),
            file: `screenshots/${scene.id}.png`, width: frame.readInt32LE(18),
            height: Math.abs(frame.readInt32LE(22)), body, bodySha256: digest(body)});
        console.log(`Captured ${scene.id}`);
    }
    const contactIds = ['piano', 'keyboard', 'gomoku', 'marslander', 'island', 'planets'];
    const conversion = JSON.parse(execFileSync(python, ['-c', `
import json, platform, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, __version__ as pillow_version
data = json.load(sys.stdin)
work = Path(data["work"])
captions = {item["id"]: item["caption"] for item in data["captures"]}
for item in data["captures"]:
    with Image.open(work / (item["id"] + ".bmp")) as image:
        image.convert("RGB").save(work / (item["id"] + ".png"), compress_level=9)
sheet = Image.new("RGB", (1280, 1632), (20, 25, 34))
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default(size=18)
for index, name in enumerate(data["contactIds"]):
    x, y = (index % 2) * 640, (index // 2) * 544
    draw.text((x + 12, y + 7), captions[name], font=font, fill=(235, 239, 244))
    with Image.open(work / (name + ".png")) as image:
        if image.size != (640, 512):
            image = image.resize((640, 512), Image.Resampling.NEAREST)
        sheet.paste(image, (x, y + 32))
sheet.save(work / "preview.png", compress_level=9)
print(json.dumps({"python": platform.python_version(), "pillow": pillow_version}))
`], {input: JSON.stringify({work, captures, contactIds}), encoding: 'utf8'}));
    // An earlier frame must not be published with a stale source hash if another
    // activity was being edited while later frames were captured.
    for (const capture of captures) assert.equal(digest(await readFile(join(root, capture.source))),
        capture.sourceSha256, `${capture.id}: source changed during the capture set; rerun`);
    assert.equal(digest(await readFile(runtime)), runtimeSha256, 'SDL runtime changed during capture; rerun');
    await mkdir(join(output, 'screenshots'), {recursive: true});
    for (const capture of captures) {
        const png = await readFile(join(work, capture.id + '.png'));
        capture.bytes = png.length;
        capture.sha256 = digest(png);
        await writeFile(join(output, capture.file), png);
    }
    const preview = await readFile(join(work, 'preview.png'));
    await writeFile(join(output, 'preview.png'), preview);
    const metadata = {
        schemaVersion: 1,
        scope: 'Deterministic scripted frames of the independently authored starter programs. No historical images. Interactive journeys are qualified separately.',
        command: 'node validation/electron-starter-20261210/capture.mjs',
        runtime: {profile: 'bbcsdl-full-native', target: target.name,
            binary: relative(root, runtime).replaceAll('\\', '/'), sha256: runtimeSha256,
            receiptSha256: digest(receiptBytes), upstreamCommit: receipt.upstreamCommit,
            videoDriver: process.env.SDL_VIDEODRIVER || (target.platform === 'linux' ? 'offscreen' : 'platform default'),
            renderer: process.env.SDL_RENDER_DRIVER || 'software', audioDriver: process.env.SDL_AUDIODRIVER || 'dummy'},
        tools: {node: process.version, ...conversion,
            captureScriptSha256: digest(await readFile(fileURLToPath(import.meta.url))),
            sdlHelperSha256: digest(await readFile(join(root, 'tests/helpers/electron-starter-sdl.mjs'))),
            sourcePreparationSha256: digest(await readFile(join(root, 'src/source.mjs')))},
        captures,
        preview: {file: 'preview.png', width: 1280, height: 1632, ids: contactIds,
            bytes: preview.length, sha256: digest(preview),
            layout: 'Two columns, three rows; each frame at 640 by 512 with a 32-pixel caption above it.'}
    };
    await writeFile(join(output, 'screenshots.json'), JSON.stringify(metadata, null, 2) + '\n');
    console.log(`Wrote ${captures.length} screenshots and preview.png`);
} finally {
    for (const cleanup of cleanups) await cleanup();
    await rm(work, {recursive: true, force: true});
}
