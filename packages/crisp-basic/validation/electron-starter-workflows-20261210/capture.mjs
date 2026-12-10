#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Run from any directory after building the full native SDL runtime:
//   node validation/electron-starter-workflows-20261210/capture.mjs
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
import {germanStarterSource} from '../../scripts/electron-starter-locale.mjs';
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
        "program": "intro",
        "id": "de-menu",
        "caption": "Deutsch  /  L switches back to English",
        "body": "PROCmenuInit:PROCmenuPalette:S%=18:menuSelection%=5:PROCmenuDraw",
        "keys": ""
    },
    {
        "program": "dodgems",
        "id": "rings",
        "caption": "Circuit Courier  /  two lanes at the next bridge",
        "body": "PROCsetup:PROCnew:paused%=TRUE:PROCcontrol(\"T\"):PROCcontrol(\"4\"):PROCcontrol(\"I\"):PROCcontrol(\"P\")\nFOR i%=1 TO 6:PROCstep:NEXT\nPROCdraw",
        "keys": ""
    },
    {
        "program": "gomoku",
        "id": "de-hint",
        "caption": "Fivefold  /  the reason behind a move",
        "body": "PROCsetup:PROCnew:palette%=1\nPROCplace(7,7,1):PROCplace(8,8,2):PROCplace(8,7,1):PROCplace(9,8,2):PROCplace(9,7,1):PROCplace(10,7,2):PROChint:PROCdraw",
        "keys": ""
    },
    {
        "program": "marslander",
        "id": "touchdown",
        "caption": "Mars Courier  /  the first successful delivery",
        "body": "PROCsetup:PROCnew\nFOR frame%=1 TO 500\n  IF frame%=280 PROCcontrol(\"B\")\n  IF continuous% AND vy>= -5 PROCcontrol(\"B\")\n  PROCphysics(0.02)\nNEXT\nPROCdraw",
        "keys": ""
    },
    {
        "program": "bugzap",
        "id": "de-aim",
        "caption": "Bugzap  /  follow the mark at training speed",
        "body": "PROCsetup:PROCdifficulty(1)\nFOR i%=1 TO 170:PROCphysics(0.02):NEXT\nPROCdraw",
        "keys": ""
    },
    {
        "program": "turtle",
        "id": "stamps",
        "caption": "Turtle  /  stamps and diagonal turns",
        "body": "PROCturtleReset:PROCturtlePage(TRUE)\nPROCturtleCommand(\"PAINT O:R 45:F 10\"):PROCturtleCommand(\"PAINT X:R 90:F 8\")\nPROCturtleCommand(\"R 90:F 2:R 45:F 16\"):PROCturtleCanvas",
        "keys": ""
    },
    {
        "program": "solver",
        "id": "de-free",
        "caption": "Solver  /  a free walk across the wall",
        "body": "PROCmazePalette:PROCmazeInit:PROCmazeKey(CHR$(13))\nPROCwalkCommand(\"MAZE 4\"):PROCwalkCommand(\"FREE\"):PROCwalkCommand(\"PAINT X:R 45:F 3\")\nPROCmazeDraw(mazeCursorX%,mazeCursorY%)",
        "keys": ""
    },
    {
        "program": "solver",
        "id": "walk",
        "caption": "Solver  /  walk first, then compare the shortest route",
        "body": "PROCmazePalette:PROCmazeInit\nkeys$=\"3TWDWWWWWWAWWH\"\nFOR i%=1 TO LEN(keys$):PROCmazeKey(MID$(keys$,i%,1)):NEXT\nPROCmazeDraw(mazeCursorX%,mazeCursorY%)",
        "keys": ""
    },
    {
        "program": "planets",
        "id": "near",
        "caption": "Planets  /  watch the moon cross in front",
        "body": "PROCplanetsInit\nPROCplanetsControl(\"1\")\nPROCplanetsHeading:PROCplanetsUpdate(planetTick%):PROCplanetsDraw",
        "keys": ""
    },
    {
        "program": "island",
        "id": "night",
        "caption": "Island  /  sail at night",
        "body": "PROCislandScene\nPROCislandControl(\"3\"):PROCislandControl(\"B\")\nPROCislandAdvance(270):PROCislandSea(islandTick%)",
        "keys": ""
    },
    {
        "program": "island",
        "id": "dusk",
        "caption": "Island  /  palms at dusk",
        "body": "PROCislandScene\nPROCislandControl(\"2\"):PROCislandControl(\"B\")\nPROCislandAdvance(270):PROCislandSea(islandTick%)",
        "keys": ""
    },
    {
        "program": "bugzap",
        "id": "ten",
        "caption": "Bugzap  /  ten tries at trainer speed",
        "body": "PROCsetup:challenge%=TRUE:PROCdifficulty(1)\nFOR i%=1 TO 10\n  bugx=640:bugy=500:bugspeed=0:PROCfire\n  IF i%=3 OR i%=5 OR i%=10 THEN boltx=90:bolty=930 ELSE boltx=640:bolty=490\n  PROCphysics(0.02)\nNEXT\nPROCdraw",
        "keys": ""
    },
    {
        "program": "turtle",
        "id": "grid",
        "caption": "Turtle  /  a second page for grid challenges",
        "body": "PROCmain",
        "keys": "GRID\rF 3; R 90; F 5\rNEXT\r?\rQ\r"
    },
    {
        "program": "intro",
        "id": "tour",
        "caption": "Guided tour  /  next stop, challenge and replay",
        "body": "PROCmenuInit:PROCmenuPalette:S%=18:T%=2:PROCtourCard(3,1,14,2)",
        "keys": ""
    },
    {
        "program": "intro",
        "id": "index",
        "caption": "Side A and B  /  choose where to begin",
        "body": "PROCmenuInit:PROCmenuPalette:S%=18:PROCtourIndex(1)",
        "keys": "q"
    },
    {
        "program": "intro",
        "id": "menu",
        "caption": "Collection  /  visited programs and BYE",
        "body": "PROCmenuInit:PROCmenuPalette:S%=32768:menuSelection%=18:menuPage%=1:PROCmenuDraw",
        "keys": ""
    },
    {
        "program": "message",
        "id": "flip",
        "caption": "Message  /  a side change without rewinding",
        "body": "PROCside(TRUE)",
        "keys": ""
    },
    {
        "program": "bye",
        "id": "recap",
        "caption": "BYE  /  a recap with an edit to try",
        "body": "PROCrecap(12,0)",
        "keys": ""
    },
    {
        "program": "keyboard",
        "id": "hunt",
        "caption": "Keyboard  /  try the timed hunt",
        "body": "PROCkeyboardLesson(5,0):PROCtypeReset(\"ER12K6AWV39F\"):PROChuntKey(\" \",234):PROCkeyboardDraw(234,FALSE)",
        "keys": ""
    },
    {
        "program": "biorhythms",
        "id": "curves",
        "caption": "Date lab  /  inspect the reference day",
        "body": "PROCdateInit(FNdayNumber(1,2,1980),FNdayNumber(2,3,1988)):PROCdateDraw",
        "keys": ""
    },
    {
        "program": "sketch",
        "id": "sketch",
        "caption": "Sketch  /  preview the new oval before drawing",
        "body": "PROCsketchInit\nFOR i%=1 TO 33\n  READ ink%,kind$,x%,y%,endX%,endY%\n  PROCsketchKey(\"8\"):PROCsketchMove(640+32*x%-sketchX%,480+32*y%-sketchY%)\n  PROCsketchKey(STR$(ink%)):PROCsketchKey(kind$)\n  IF i%=1 PROCsketchKey(\" \")\n  PROCsketchMove(32*(endX%-x%),32*(endY%-y%)):PROCsketchKey(CHR$(13))\nNEXT\nPROCsketchKey(\"8\"):PROCsketchMove(1024-sketchX%,288-sketchY%)\nPROCsketchKey(\"6\"):PROCsketchKey(\"O\"):PROCsketchMove(128,32)\nPROCsketchScreen:PROCsketchCursor\nDATA 2,b,-17,-9,17,-7,4,b,-10,-7,2,2,1,b,-9,2,-8,7,1,b,-11,2,3,3\nDATA 1,b,-10,3,2,4,1,b,-9,4,1,5,1,b,-8,5,0,6,1,b,-7,6,-1,7\nDATA 1,b,-6,7,-2,8,1,b,-5,8,-3,9,7,l,-11,2,-4,9,7,l,-4,9,3,2\nDATA 3,b,-5,-7,-3,-3,6,b,-9,-3,-6,0,7,l,-9,-2,-6,-2,7,l,-8,-3,-8,0\nDATA 6,b,-2,-3,1,0,7,l,-2,-2,1,-2,7,l,-1,-3,-1,0,3,b,8,-7,9,-3\nDATA 2,o,5,-4,12,2,2,o,6,-1,11,4,2,o,7,1,10,5,3,o,11,4,15,8\nDATA 0,o,10,5,13,9,7,l,-14,5,-14,7,7,l,-15,6,-13,6,7,l,-16,-1,-16,1\nDATA 7,l,-17,0,-15,0,7,l,3,6,3,8,7,l,2,7,4,7,7,l,15,-1,15,1\nDATA 7,l,14,0,16,0\n",
        "keys": ""
    },
    {
        "program": "patterns",
        "id": "patterns",
        "caption": "Patterns  /  two digits and a new family of designs",
        "body": "seed%=RND(-127)\nPROCpatternNew\nPROCpatternKey(\"3\"):PROCpatternKey(\"4\")\nFOR i%=1 TO 10:PROCpatternBatch:NEXT",
        "keys": ""
    },
    {
        "program": "clock",
        "id": "hands",
        "caption": "Clock  /  hands and digits",
        "body": "PROCclockSet(10,8,38,0):PROCclockDraw",
        "keys": ""
    },
    {
        "program": "clock",
        "id": "digits",
        "caption": "Clock  /  seven-segment digital display",
        "body": "PROCclockSet(23,59,58,0):clockView%=2:PROCclockDraw",
        "keys": ""
    },
    {
        "program": "piano",
        "id": "piano",
        "caption": "Piano  /  cassette keys, rests and rhythm",
        "body": "PROCpianoInit:PROCpianoAction(CHR$(9))\nkeys$=\"CV4B 8FGB2N4M8,.4/\":FOR i%=1 TO LEN(keys$):PROCpianoAction(MID$(keys$,i%,1)):NEXT\nPROCpianoDraw(pianoLast%)",
        "keys": ""
    },
    {
        "program": "piano",
        "id": "studio",
        "caption": "Piano  /  keep the tune while switching layouts",
        "body": "PROCpianoInit:PROCpianoAction(\"A\"):PROCpianoAction(\"W\"):PROCpianoAction(\" \"):PROCpianoAction(\"4\"):PROCpianoAction(\"G\"):PROCpianoDraw(7)",
        "keys": ""
    },
    {
        "program": "greeter",
        "id": "visitor",
        "caption": "Greeter  /  welcome a returning visitor",
        "body": "PROCmain",
        "keys": "\r2Chris\rLearn something today!\rS3N1Alex\rHi there\rN3CHRIS\rQ"
    },
    {
        "program": "rivergame",
        "id": "boat",
        "caption": "River crossing  /  check a move before you sail",
        "body": "PROCriverPalette:PROCriverReset:PROCriverKey(\"B\"):PROCriverKey(\"T\"):PROCriverKey(\"C\"):PROCriverKey(\"2\"):PROCriverKey(\"H\"):PROCriverDraw",
        "keys": ""
    },
    {
        "program": "gomoku",
        "id": "five",
        "caption": "Fivefold  /  solid and hollow counters",
        "body": "PROCsetup:PROCnew:palette%=1\nPROCplace(7,7,1):PROCplace(8,8,2):PROCplace(8,7,1):PROCplace(9,8,2):PROCplace(9,7,1):PROCplace(10,7,2):PROCdraw",
        "keys": ""
    },
    {
        "program": "dodgems",
        "id": "roads",
        "caption": "Circuit Courier  /  brake or turn at high speed",
        "body": "PROCsetup:PROCnew:level%=2:PROCdistrict:PROCcontrol(\"7\"):PROCdraw",
        "keys": ""
    },
    {
        "program": "marslander",
        "id": "flight",
        "caption": "Mars Courier  /  both left-turn controls",
        "body": "PROCsetup:PROCnew:PROCcontrol(\"Z\"):PROCdraw",
        "keys": ""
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
    const catalogs = new Map();
    async function catalog(path) {
        const file = join(sourceRoot, path);
        if (!catalogs.has(file)) catalogs.set(file, await readFile(file));
        return JSON.parse(catalogs.get(file));
    }
    for (const scene of scenes) {
        const program = scene.program || scene.id;
        const sourceFile = join(sourceRoot, program + '.bas');
        const sourceBytes = await readFile(sourceFile);
        const setup = mainGraphicsSetup(sourceBytes.toString('utf8'));
        const body = (scene.body === 'PROCmain' ? '' : setup) + '\n' + scene.body.trim() + '\n';
        const options = {capture: true, keys: scene.keys || ''};
        if (scene.id.startsWith('de-')) {
            const dictionary = await catalog('de/' + program + '.json');
            const {programs} = await catalog('manifest.json');
            const cards = await catalog('de/activities.json');
            options.transformDefinitions = source => germanStarterSource(source, program, dictionary, programs, cards);
        }
        const {frame} = await runSDL(harness, program, body, options);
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
    const contactIds = ['de-menu', 'rings', 'de-hint', 'touchdown', 'stamps', 'de-free', 'de-aim', 'near'];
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
    for (const [file, bytes] of catalogs) assert.deepEqual(await readFile(file), bytes, 'Locale changed during capture');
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
        command: 'node validation/electron-starter-workflows-20261210/capture.mjs',
        runtime: {profile: 'bbcsdl-full-native', target: target.name,
            binary: relative(root, runtime).replaceAll('\\', '/'), sha256: runtimeSha256,
            receiptSha256: digest(receiptBytes), upstreamCommit: receipt.upstreamCommit,
            videoDriver: process.env.SDL_VIDEODRIVER || (target.platform === 'linux' ? 'offscreen' : 'platform default'),
            renderer: process.env.SDL_RENDER_DRIVER || 'software', audioDriver: process.env.SDL_AUDIODRIVER || 'dummy'},
        tools: {node: process.version, ...conversion,
            captureScriptSha256: digest(await readFile(fileURLToPath(import.meta.url))),
            sdlHelperSha256: digest(await readFile(join(root, 'tests/helpers/electron-starter-sdl.mjs'))),
            sourcePreparationSha256: digest(await readFile(join(root, 'src/source.mjs')))},
        germanInputs: Object.fromEntries([...catalogs].map(([file, bytes]) =>
            [relative(root, file).replaceAll('\\', '/'), digest(bytes)])),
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
