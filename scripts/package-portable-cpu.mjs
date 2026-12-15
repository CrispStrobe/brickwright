#!/usr/bin/env node
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// @crispstrobe/cpu-cores 0.4.0, independent of the app's bw-board engine pin.
const source = 'https://raw.githubusercontent.com/CrispStrobe/bw-board/f19506a8648d6d8dbeed190ebde606b2a18267cc/';
const assets = {
    'LICENSE': 'e53c4e17a0971ca6cac5010a19876b77a896e3ce172b1f61d934dfd14c595d6d',
    'demo/app.js': '5f89833cf79521f7b82fd73ee2a22d98fb362ae9965e8964a1290816807a9d87',
    'demo/index.html': 'f2d269785b25acdbb7d4d0a1eea46b7b714eac68113ff7a9f734661648b44b50',
    'demo/style.css': '971c14a1b9e3738afce5251640badc9f6262242f9a4c08eaa4c31976fa4f7c70',
    'index.js': 'c8791804f3b0169eda24fdc5268ce61ea5e3c9dccff3d05e99c21983b3837b28',
    'raw-session.js': 'd1c4a277c9443f36a5df2088f2d3ab34bce6a3e8ea2a6c369be05e162faf3a9f',
    'worker.js': '27452d63352e7fe647e48ae0c62e3ee6f559040d810f5ab843a44b7699cffb31',
    'src/w65c02.js': '6a4582af2bcc7feb7a3807a1061d387d2216f113b726c5020788232a076b5340',
    'src/nmos6502.js': '8fe97022e6289f2468714c564abccfacdf563a3a062cda7d838512e6a947acb7',
    'src/z80.js': '2a83493f98a5c227680bef50dbf38f388e0be4f560a2a015b03aa875458f9b01'
};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function packagePortableCpu(target, fetchAsset = fetch) {
    const updates = await Promise.all(Object.entries(assets).map(async ([name, expected]) => {
        const existing = await readFile(join(target, name)).catch(error => {
            if (error.code === 'ENOENT') return null;
            throw error;
        });
        if (existing && digest(existing) === expected) return null;
        const upstreamPath = name === 'LICENSE' || name.startsWith('src/') ? name : `packages/cpu-cores/${name}`;
        const response = await fetchAsset(source + upstreamPath, {signal: AbortSignal.timeout(20000)});
        if (!response.ok) throw new Error(`CPU ROM runner asset ${name}: HTTP ${response.status}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (digest(bytes) !== expected) throw new Error(`CPU ROM runner asset ${name}: SHA-256 mismatch`);
        return {name, bytes};
    }));
    if (updates.every(update => update === null)) return;

    await mkdir(dirname(target), {recursive: true});
    const temporary = await mkdtemp(`${target}-`);
    try {
        for (const {name, bytes} of updates.filter(Boolean)) {
            const staged = join(temporary, name);
            const destination = join(target, name);
            await mkdir(dirname(staged), {recursive: true});
            await writeFile(staged, bytes);
            await mkdir(dirname(destination), {recursive: true});
            await rename(staged, destination);
        }
    } finally {
        await rm(temporary, {recursive: true, force: true});
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    await packagePortableCpu(fileURLToPath(new URL('../packages/scratch-gui/static/portable-cpu', import.meta.url)));
}
