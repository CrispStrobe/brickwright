#!/usr/bin/env node
// Sync the self-hosted micro:bit MicroPython v2 simulator assets.
//
// The simulator (MIT, microbit-foundation/micropython-microbit-v2-simulator) is a
// WASM-compiled MicroPython runtime + board SVG + display/pin/button UI that runs
// entirely client-side. We self-host it so the app works offline and we don't
// hotlink the Foundation's CDN.
//
// The build requires emscripten (emcc) + the MicroPython submodule, so we vendor
// the built artifacts rather than rebuilding in CI. To rebuild:
//
//   cd /tmp/micropython-microbit-v2-simulator
//   source ~/emsdk/emsdk_env.sh
//   git submodule update --init --recursive
//   cd lib/micropython-microbit-v2/lib/micropython/mpy-cross && make CFLAGS_EXTRA="-Wno-error" -j4 && cd -
//   make dist
//
// Then re-run this script with --dir pointing at the repo's build/ output.
//
//   --dir <path>   copy from a local build directory (default: overlay already has them)
//   --check        verify the files exist without modifying (CI)

// WHAT THIS SHIPS, for THIRD-PARTY-NOTICES.md: test/notices-drift.test.mjs reads this
// declaration (strict JSON) from every sync script that places an artifact under static/,
// and fails by name when the notices do not carry the name, licence and holder.
export const NOTICE = {"name":"micropython-microbit-v2-simulator","licence":"MIT","holder":"Micro:bit Educational Foundation"};
import {readFile, writeFile, mkdir, copyFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const dest = path.join(here, '..', 'overlay', 'scratch-gui', 'static', 'microbit-sim');
const check = process.argv.includes('--check');
const dirIdx = process.argv.indexOf('--dir');
const srcDir = dirIdx !== -1 ? process.argv[dirIdx + 1] : null;

// From upstream: only the simulator bundle. NOT the firmware —
// upstream's `make dist` firmware is built with an ancient/mismatched toolchain
// whose wasm OOBs on `for`-over-generator (the exact shape of our task
// scheduler), so NOTHING task-shaped ever ran on it. See OURS below.
const SIMULATOR = 'build/simulator.js';

// Our own firmware + loader, built in the pinned emsdk-3.1.25 container (see
// build-debug/README.md) — NOT synced from upstream:
//   build/firmware.{js,wasm}        the STOCK (OFF) build — plain Run + block
//                                   debug. Replaces upstream's broken wasm.
//   build-debug/firmware.{js,wasm}  the settrace (ON) build — line-level debug.
// The glue (firmware.js) is byte-identical between the two builds (one emsdk),
// but each dir keeps its own so the pair stays self-contained. simulator.html
// fetches build/firmware.wasm; simulator-debug.html fetches build-debug/ via
// BW_WASM_URL. Never overwritten by sync.
const OURS = [
    'build/firmware.js', 'build/firmware.wasm',
    'build-debug/firmware.js', 'build-debug/firmware.wasm',
    'simulator.html', 'simulator-debug.html', 'board-face.js', 'calliope-mini.svg'
];

// Keep Brickwright's firmware and alternate board-face hooks across upstream refreshes.
function patchSimulatorJs(js) {
    const patches = [
        ['await fetch("./build/firmware.wasm")', 'await fetch(self.BW_WASM_URL || "./build/firmware.wasm")'],
        ['insertAdjacentHTML("afterbegin", microbit_drawing_default);',
            'insertAdjacentHTML("afterbegin", window.BW_SIMULATOR_BOARD_FACE || microbit_drawing_default);']
    ];
    for (const [before, after] of patches) {
        if (js.includes(after)) continue;
        if (!js.includes(before)) throw new Error(`simulator.js: upstream changed ${before}`);
        js = js.replace(before, after);
    }
    return js;
}

if (srcDir) {
    const src = path.join(srcDir, SIMULATOR);
    const dst = path.join(dest, SIMULATOR);
    const updated = patchSimulatorJs(await readFile(src, 'utf8'));
    const current = await readFile(dst, 'utf8').catch(() => null);
    if (current === updated) {
        console.log(`  ok    ${SIMULATOR} (firmware and board-face hooks present)`);
    } else if (check) {
        console.error(`  STALE ${SIMULATOR} — run npm run sync:microbitsim -- --dir <build-dir>`);
        process.exit(1);
    } else {
        await mkdir(path.dirname(dst), {recursive: true});
        await writeFile(dst, updated);
        console.log(`  wrote ${SIMULATOR} (with firmware and board-face hooks)`);
    }
} else {
    let missing = 0;
    for (const rel of [SIMULATOR, ...OURS]) {
        const p = path.join(dest, rel);
        if (existsSync(p)) {
            const buf = await readFile(p);
            console.log(`  ok    ${rel} (${buf.length} bytes)`);
        } else {
            missing++;
            console.error(`  MISSING ${rel}`);
        }
    }
    if (missing) {
        console.error(`\n${missing} missing — rebuild and sync with --dir <build-dir>`);
        process.exit(1);
    }
    console.log('\nmicro:bit sim assets present.');
}
