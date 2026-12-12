#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Re-vendor the simulated CPC 6128 / C64 machines from their source repos:
//
//   static/chips/     bw-chips (floooh/chips cores, WebAssembly) from CrispStrobe/chips bw-web,
//                     dist/web as committed there (or rebuilt with --rebuild-chips)
//   static/cpc-open/  Open CPC firmware (CrispStrobe/open-cpc-firmware), CrispBASIC CPC ROMs 0/1
//                     and CrispBASIC Compact CPC ROMs slot0/1/2 (CrispStrobe/crispbasic)
//   static/c64-open/  Pascual's BASIC + KERNAL (CrispStrobe/Pascuals-BASIC, the Brickwright fork),
//                     CrispBASIC Compact C64 (llvm-mos), and Brickwright's own chargen (unchanged)
//
// Everything is built from a clean clone at the given ref; the manifests record the commit, the
// build command, the licence and the sha256 of every shipped file. Both twins (overlay/ and
// packages/scratch-gui/) are written.
//
//   node scripts/vendor-retro-machines.mjs [--src <dir>] [--only chips,cpc,c64] [--rebuild-chips]
//        [--chips-ref bw-web] [--firmware-ref main] [--crispbasic-ref main] [--pascual-ref main]
//        [--dry-run]
//
// Needs git, SDCC (sdasz80/sdldz80/makebin/sdcc), the llvm-mos SDK ($LLVM_MOS or
// ~/.cache/llvm-mos-sdk*), Python and, for --rebuild-chips, emcc. The ROM builds are slow (the
// Compact CPC release build takes minutes); run with nice. After vendoring, update the commits in
// THIRD-PARTY-NOTICES.md and run `node --test test/retro-chips.test.mjs`.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const value = (name, fallback) => {
    const i = argv.indexOf(name);
    return i === -1 ? fallback : argv[i + 1];
};
const only = new Set((value('--only', 'chips,cpc,c64')).split(','));
const dryRun = argv.includes('--dry-run');
const SRC = path.resolve(value('--src', path.join(os.tmpdir(), 'bw-retro-vendor-src')));
const REPOS = {
    chips: {url: 'https://github.com/CrispStrobe/chips', ref: value('--chips-ref', 'bw-web')},
    firmware: {url: 'https://github.com/CrispStrobe/open-cpc-firmware', ref: value('--firmware-ref', 'main')},
    crispbasic: {url: 'https://github.com/CrispStrobe/crispbasic', ref: value('--crispbasic-ref', 'main')},
    pascual: {url: 'https://github.com/CrispStrobe/Pascuals-BASIC', ref: value('--pascual-ref', 'main')}
};
const TWINS = ['overlay/scratch-gui/static', 'packages/scratch-gui/static'].map(p => path.join(ROOT, p));

// The ROM builds call python3. Prefer `python` (miniconda on the maintainer's machine), but the
// upstream build tools use f-string syntax that needs Python 3.12 or newer, so take the first
// interpreter on PATH that is new enough.
const shimDir = mkdtempSync(path.join(os.tmpdir(), 'bw-retro-py-'));
const python = (() => {
    for (const name of ['python', 'python3']) {
        try {
            const exe = execFileSync('sh', ['-c', `command -v ${name}`], {encoding: 'utf8'}).trim();
            const ok = execFileSync(exe, ['-c', 'import sys; print(int(sys.version_info >= (3, 12)))'],
                {encoding: 'utf8'}).trim() === '1';
            if (ok) return exe;
        } catch { /* next */ }
    }
    throw new Error('the ROM builds need Python 3.12 or newer on PATH');
})();
symlinkSync(python, path.join(shimDir, 'python3'));
const env = {...process.env, PATH: `${shimDir}:${process.env.PATH}`, PYTHON: python};

const sh = (cmd, args, cwd) => {
    console.log(`$ (${path.relative(SRC, cwd) || '.'}) ${cmd} ${args.join(' ')}`);
    return execFileSync('nice', ['-n', '19', cmd, ...args], {cwd, env, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8'});
};
const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');

function checkout (name) {
    const {url, ref} = REPOS[name];
    const dir = path.join(SRC, name);
    if (!existsSync(path.join(dir, '.git'))) {
        mkdirSync(SRC, {recursive: true});
        execFileSync('git', ['clone', '-q', url, dir], {stdio: 'inherit'});
    }
    execFileSync('git', ['-C', dir, 'fetch', '-q', 'origin', ref], {stdio: 'inherit'});
    execFileSync('git', ['-C', dir, '-c', 'advice.detachedHead=false', 'checkout', '-q', '--force', 'FETCH_HEAD'],
        {stdio: 'inherit'});
    execFileSync('git', ['-C', dir, 'clean', '-qfdx', '-e', 'rom/cpc/build/BBCZ80'], {stdio: 'inherit'});
    const commit = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
    console.log(`${name}: ${url} ${ref} = ${commit}`);
    return {dir, commit, url, ref};
}

// files: {servedName: absoluteSourcePath}; manifest: object without sha256 (added here)
function ship (folder, files, manifest) {
    const hashes = {};
    for (const [name, from] of Object.entries(files)) hashes[name] = sha256(from);
    const out = {...manifest, sha256: {...(manifest.sha256 || {}), ...hashes}};
    for (const base of TWINS) {
        const dir = path.join(base, folder);
        if (dryRun) { console.log(`would write ${Object.keys(files).join(', ')} to ${dir}`); continue; }
        mkdirSync(dir, {recursive: true});
        for (const [name, from] of Object.entries(files)) {
            if (path.resolve(from) !== path.resolve(path.join(dir, name))) copyFileSync(from, path.join(dir, name));
        }
        writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(out, null, 2)}\n`);
    }
    return out;
}

function vendorChips () {
    const src = checkout('chips');
    if (argv.includes('--rebuild-chips')) sh('bash', ['web/build.sh'], src.dir);
    const dist = path.join(src.dir, 'dist/web');
    const built = JSON.parse(readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
    const files = {};
    for (const [name, {sha256: want}] of Object.entries(built.files)) {
        const file = path.join(dist, name);
        if (sha256(file) !== want) throw new Error(`chips dist/web/${name} does not match its manifest`);
        files[name] = file;
    }
    for (const base of TWINS) {
        if (dryRun) continue;
        mkdirSync(path.join(base, 'chips'), {recursive: true});
        for (const [name, from] of Object.entries(files)) copyFileSync(from, path.join(base, 'chips', name));
        writeFileSync(path.join(base, 'chips/manifest.json'), `${JSON.stringify({...built,
            source: {repo: src.url, branch: src.ref, commit: src.commit, build: 'web/build.sh'}}, null, 2)}\n`);
    }
    return src.commit;
}

function vendorCpc () {
    const fw = checkout('firmware');
    const cb = checkout('crispbasic');
    sh('sh', ['build.sh'], fw.dir);
    sh('sh', ['rom/cpc/build.sh'], cb.dir);
    sh('sh', ['compact/hal/cpc/build.sh', 'cpc-fw'], cb.dir);
    const compact = slot => ({source: cb.url, commit: cb.commit, build: 'sh compact/hal/cpc/build.sh cpc-fw',
        path: `compact/build/cpc-fw/slot${slot}.rom`,
        license: 'BSD-3-Clause (CrispBASIC Compact, clean-room C89 interpreter)', slot});
    const files = {
        'cpc-firmware.rom': path.join(fw.dir, 'build/cpc-firmware.rom'),
        'cpc-ext.rom': path.join(fw.dir, 'build/cpc-ext.rom'),
        'crispbasic-cpc.rom': path.join(cb.dir, 'rom/cpc/build/crispbasic-cpc.rom'),
        'crispbasic-cpc-asm.rom': path.join(cb.dir, 'rom/cpc/build/crispbasic-cpc-asm.rom'),
        'compact-cpc-slot0.rom': path.join(cb.dir, 'compact/build/cpc-fw/slot0.rom'),
        'compact-cpc-slot1.rom': path.join(cb.dir, 'compact/build/cpc-fw/slot1.rom'),
        'compact-cpc-slot2.rom': path.join(cb.dir, 'compact/build/cpc-fw/slot2.rom'),
        'LICENSE-open-cpc-firmware': path.join(fw.dir, 'LICENSE'),
        'LICENSE-Spleen': path.join(fw.dir, 'font/LICENSE-Spleen'),
        'NOTICE-crispbasic-cpc.md': path.join(cb.dir, 'rom/cpc/NOTICE.md')
    };
    for (const [name, file] of Object.entries(files)) {
        if (name.endsWith('.rom') && readFileSync(file).length !== 16384) throw new Error(`${name} is not 16 KiB`);
    }
    // The file doorbell's address moves with CrispBASIC CPC's RAM map; retro-chips.js reads it here.
    const layout = readFileSync(path.join(cb.dir, 'rom/cpc/src/layout.inc'), 'utf8');
    const hostBlock = /^host_blk\s*=\s*0x([0-9A-Fa-f]{4})/m.exec(layout)?.[1];
    if (!hostBlock) throw new Error('host_blk not found in rom/cpc/src/layout.inc');
    // The firmware's own file doorbell (cassette/AMSDOS entries), served the same way.
    const cassette = readFileSync(path.join(fw.dir, 'src/cassette.s'), 'utf8');
    const fileBlock = /^FH_BLK\s*=\s*0x([0-9A-Fa-f]{4})/m.exec(cassette)?.[1];
    if (!fileBlock) throw new Error('FH_BLK not found in src/cassette.s');
    ship('cpc-open', files, {
        name: 'cpc-open',
        description: 'An Amstrad CPC 6128 ROM set with no Amstrad or Locomotive code: Open CPC firmware (lower ' +
            'ROM) with its extension ROM (upper slot 7), CrispBASIC CPC (upper ROM slot 0, interpreter; slot 1, BBC MOS layer and inline assembler, ' +
            'both required) and CrispBASIC Compact CPC (upper ROM slots 0, 1 and 2, all required).',
        vendored_by: 'scripts/vendor-retro-machines.mjs',
        'cpc-firmware.rom': {source: fw.url, commit: fw.commit, build: './build.sh', path: 'build/cpc-firmware.rom',
            license: 'BSD-3-Clause (font: Spleen 5x8, BSD-2-Clause)', file_block: `0x${fileBlock.toUpperCase()}`},
        'cpc-ext.rom': {source: fw.url, commit: fw.commit, build: './build.sh', path: 'build/cpc-ext.rom',
            license: 'BSD-3-Clause', slot: 7,
            note: 'extension ROM (maths pack, screen pack, key expansions), started by KL ROM WALK'},
        'crispbasic-cpc.rom': {source: cb.url, commit: cb.commit, build: 'rom/cpc/build.sh',
            license: 'BBCZ80 interpreter zlib (R.T. Russell), CPC layer BSD-3-Clause', slot: 0,
            host_block: `0x${hostBlock.toUpperCase()}`},
        'crispbasic-cpc-asm.rom': {source: cb.url, commit: cb.commit, build: 'rom/cpc/build.sh',
            license: 'BBCZ80 assembler zlib (R.T. Russell), BBC MOS layer and link glue BSD-3-Clause', slot: 1},
        'compact-cpc-slot0.rom': compact(0),
        'compact-cpc-slot1.rom': compact(1),
        'compact-cpc-slot2.rom': compact(2)
    });
    return {firmware: fw.commit, crispbasic: cb.commit};
}

function vendorC64 () {
    const pa = checkout('pascual');
    const cb = existsSync(path.join(SRC, 'crispbasic/.git')) && only.has('cpc') ?
        {dir: path.join(SRC, 'crispbasic'), url: REPOS.crispbasic.url,
            commit: execFileSync('git', ['-C', path.join(SRC, 'crispbasic'), 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim()} :
        checkout('crispbasic');
    sh('sh', ['compact/hal/c64/build.sh'], cb.dir);
    const here = path.join(TWINS[0], 'c64-open');
    const files = {
        'kernal.bin': path.join(pa.dir, 'bin/kernal_c64.bin'),
        'basic.bin': path.join(pa.dir, 'bin/basic_c64.bin'),
        'chargen.bin': path.join(here, 'chargen.bin'),     // Brickwright's own (scripts/c64-chargen.py)
        'compact-c64.prg': path.join(cb.dir, 'compact/build/c64/cbasic.prg'),
        'LICENSE-Pascuals-BASIC': path.join(pa.dir, 'LICENSE'),
        'NOTICE-Pascuals-BASIC': path.join(pa.dir, 'NOTICE'),
        'LICENSE-Microsoft-BASIC': path.join(here, 'LICENSE-Microsoft-BASIC'),
        'LICENSE-Spleen': path.join(here, 'LICENSE-Spleen')
    };
    const ms = path.join(pa.dir, 'upstream/LICENSE-microsoft');
    if (existsSync(ms)) files['LICENSE-Microsoft-BASIC'] = ms;
    ship('c64-open', files, {
        name: 'c64-open',
        description: "Commodore 64 system ROMs with no Commodore code: Pascual's BASIC (Microsoft 6502 BASIC, MIT) " +
            'and its independently written KERNAL (MIT) from the Brickwright fork, plus a Brickwright character ROM.',
        vendored_by: 'scripts/vendor-retro-machines.mjs',
        'kernal.bin': {source: pa.url, commit: pa.commit, path: 'bin/kernal_c64.bin', license: 'MIT',
            upstream: 'https://github.com/Pascual-Candel-Palazon/Pascuals-BASIC (changes listed in NOTICE-Pascuals-BASIC)'},
        'basic.bin': {source: pa.url, commit: pa.commit, path: 'bin/basic_c64.bin', license: 'MIT (Microsoft BASIC-M6502)',
            upstream: 'https://github.com/Pascual-Candel-Palazon/Pascuals-BASIC (changes listed in NOTICE-Pascuals-BASIC)'},
        'chargen.bin': {generator: 'scripts/c64-chargen.py',
            letters: 'Spleen 5x8, fcambus/spleen 64aa9c9e106206d4b37d132d1dc6ee4336bf917e (BSD-2-Clause)',
            graphics: 'drawn by the generator', note: "replaces Pascual's LGPL chargen (MEGA65 PXL font)"},
        'compact-c64.prg': {source: cb.url, commit: cb.commit, build: 'sh compact/hal/c64/build.sh (llvm-mos SDK)',
            path: 'compact/build/c64/cbasic.prg',
            license: 'BSD-3-Clause (CrispBASIC Compact, clean-room C89 interpreter); llvm-mos runtime: ' +
                'Apache-2.0 WITH LLVM-exception'}
    });
    return {pascual: pa.commit, crispbasic: cb.commit};
}

const result = {};
if (only.has('chips')) result.chips = vendorChips();
if (only.has('cpc')) Object.assign(result, vendorCpc());
if (only.has('c64')) Object.assign(result, vendorC64());
console.log(JSON.stringify(result, null, 2));
console.log('Now update the commits in THIRD-PARTY-NOTICES.md and run node --test test/retro-chips.test.mjs.');
