#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Run from any directory after building the full native SDL runtime:
//   node validation/electron-starter-polish-20261210/capture.mjs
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
    {
        "id": "intro-menu",
        "program": "intro",
        "caption": "INTRO - browse by keyboard and open activity cards",
        "body": "PROCmenuInit\nPROCmenuPalette\nmenuSelection%=15:menuPage%=1\nPROCmenuDraw"
    },
    {
        "id": "intro-card",
        "program": "intro",
        "caption": "INTRO - controls, a challenge and the source file",
        "keys": "x",
        "body": "PROCmenuInit\nPROCmenuPalette\ncaptureKey$=FNmenuInfo$(15)"
    },
    {
        "id": "turtle",
        "caption": "TURTLE - commands, repeat blocks, colour and undo",
        "body": "PROCturtleReset\nPROCturtleCommand(\"U; B 320; D; INK 2\")\nPROCturtleCommand(\"REPEAT 4 [F 180; L 90]\")\nPROCturtleCommand(\"U; F 320; D; INK 3\")\nPROCturtleCommand(\"STAR\")\nPROCturtleCommand(\"U; F 180; D; INK 1\")\nPROCturtleCommand(\"SPIRAL\")\nPROCturtleCanvas"
    },
    {
        "id": "sketch",
        "caption": "SKETCH - retained coloured strokes with undo and redo",
        "body": "PROCsketchInit\nsketchPen%=FALSE:PROCsketchMove(-320,-192):sketchPen%=TRUE\nPROCsketchMove(0,320):PROCsketchMove(240,192):PROCsketchMove(240,-192)\nPROCsketchMove(0,-320):PROCsketchMove(-480,0)\nsketchPen%=FALSE:PROCsketchMove(80,176):sketchPen%=TRUE\nPROCsketchKey(\"2\")\nPROCsketchMove(112,0):PROCsketchMove(0,96):PROCsketchMove(-112,0):PROCsketchMove(0,-96)\nsketchPen%=FALSE:PROCsketchMove(240,0):sketchPen%=TRUE\nPROCsketchMove(112,0):PROCsketchMove(0,96):PROCsketchMove(-112,0):PROCsketchMove(0,-96)\nsketchPen%=FALSE:PROCsketchMove(-120,-176):sketchPen%=TRUE\nPROCsketchKey(\"3\")\nPROCsketchMove(0,128):PROCsketchMove(96,0):PROCsketchMove(0,-128)\nPROCsketchKey(\"U\"):PROCsketchKey(\"Y\")\nPROCsketchScreen:PROCsketchCursor"
    },
    {
        "id": "piano",
        "caption": "PIANO - notes, rests, tempo and active playback",
        "body": "PROCpianoInit\nPROCpianoTempo(-30)\ncaptureKeys$=\"ASDF HJK JHG FDSA WSE FTG \"\nFOR captureStep%=1 TO LEN(captureKeys$)\n  IF captureStep%=13 PROCpianoAction(\"]\")\n  PROCpianoAction(MID$(captureKeys$,captureStep%,1))\nNEXT\nPROCpianoPlayStart\nFOR captureStep%=1 TO 5:PROCpianoPlayStep:NEXT\nPROCpianoDraw(pianoLast%)"
    },
    {
        "id": "marslander",
        "caption": "MARSLANDER - fuel, drift, altitude and pad guidance",
        "body": "PROCsetup:PROCnew\nx=500:y=600:angle=14:vx=12:vy=-32:fuel=37\nPROCdraw"
    },
    {
        "id": "marslander-help",
        "program": "marslander",
        "caption": "MARSLANDER - flight help preserves pause state",
        "body": "PROCsetup:PROCnew\nPROChelpToggle\nPROCdraw"
    },
    {
        "id": "bugzap",
        "caption": "BUGZAP - hit streaks, shot readiness and effects",
        "body": "PROCsetup:PROCnew\nFOR captureStep%=1 TO 3\n  bugx=640:bugy=500:bugspeed=0:launcher=640\n  PROCfire:bolty=400:PROCphysics(0.3)\nNEXT\nPROCfire\nPROCdraw"
    },
    {
        "id": "bugzap-help",
        "program": "bugzap",
        "caption": "BUGZAP - controls and the range guide",
        "body": "PROCsetup:PROCnew\nPROChelpToggle\nPROCdraw"
    },
    {
        "id": "rivergame",
        "caption": "RIVERGAME - original characters, undo and a hint",
        "body": "PROCriverPalette:PROCriverReset\nPROCriverMove(2):PROCriverMove(0):PROCriverHint\nPROCriverDraw"
    },
    {
        "id": "solver",
        "caption": "SOLVER - inspect the frontier one cell at a time",
        "body": "PROCmazePalette:PROCmazeGates:PROCmazeSearchStart\nFOR captureStep%=1 TO 22:PROCmazeSearchStep:NEXT\nmazePaused%=TRUE\nPROCmazeDraw(mazeCursorX%,mazeCursorY%)"
    },
    {
        "id": "solver-path",
        "program": "solver",
        "caption": "SOLVER - reconstructed shortest route through gates",
        "body": "PROCmazePalette:PROCmazeGates:PROCmazeSearchStart\nFOR captureStep%=1 TO 187:PROCmazeSearchStep:NEXT\nPROCmazeDraw(mazeCursorX%,mazeCursorY%)"
    }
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
        const program = scene.program || scene.id;
        const sourceFile = join(sourceRoot, program + '.bas');
        const sourceBytes = await readFile(sourceFile);
        const setup = mainGraphicsSetup(sourceBytes.toString('utf8'));
        const body = setup + '\n' + scene.body.trim() + '\n';
        const {frame} = await runSDL(harness, program, body, {capture: true, keys: scene.keys || ''});
        assert.equal(frame.toString('ascii', 0, 2), 'BM');
        assert.equal(frame.readUInt16LE(28), 24);
        assert.deepEqual(await readFile(sourceFile), sourceBytes,
            `${scene.id}: source changed while rendering; rerun the capture`);
        await writeFile(join(work, scene.id + '.bmp'), frame);
        captures.push({id: scene.id, program, caption: scene.caption, keys: scene.keys || '',
            source: relative(root, sourceFile).replaceAll('\\', '/'), sourceSha256: digest(sourceBytes),
            file: `screenshots/${scene.id}.png`, width: frame.readInt32LE(18),
            height: Math.abs(frame.readInt32LE(22)), body, bodySha256: digest(body)});
        console.log(`Captured ${scene.id}`);
    }
    const contactIds = ['intro-menu', 'turtle', 'piano', 'sketch', 'rivergame', 'solver', 'marslander', 'bugzap'];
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
sheet = Image.new("RGB", (1280, 2176), (20, 25, 34))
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
        command: 'node validation/electron-starter-polish-20261210/capture.mjs',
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
        preview: {file: 'preview.png', width: 1280, height: 2176, ids: contactIds,
            bytes: preview.length, sha256: digest(preview),
            layout: 'Two columns, four rows; each frame at 640 by 512 with a 32-pixel caption above it.'}
    };
    await writeFile(join(output, 'screenshots.json'), JSON.stringify(metadata, null, 2) + '\n');
    console.log(`Wrote ${captures.length} screenshots and preview.png`);
} finally {
    for (const cleanup of cleanups) await cleanup();
    await rm(work, {recursive: true, force: true});
}
