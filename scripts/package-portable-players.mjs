#!/usr/bin/env node
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {packagePortableCpu} from './package-portable-cpu.mjs';
import {stagePinnedBrowserAssets} from './lib/stage-pinned-browser-assets.mjs';
import pc from './portable-pc-player-pin.json' with {type: 'json'};

export function packagePortablePc(target, fetchAsset) {
    if (!/^[0-9a-f]{40}$/.test(pc.commit)) throw new Error('386 PC player requires a full bw-board revision');
    return stagePinnedBrowserAssets(target, {
        label: '386 PC player',
        files: pc.files,
        sourceUrl(name) {
            const metadata = name.startsWith('player/') || name === 'NOTICE.md';
            const path = metadata ? `packages/pc-emulator/${name}` : name;
            return `https://raw.githubusercontent.com/CrispStrobe/cw-board/${pc.commit}/${path}`;
        }
    }, fetchAsset);
}

export async function packagePortablePlayers(staticDir) {
    await packagePortableCpu(join(staticDir, 'portable-cpu'));
    await packagePortablePc(join(staticDir, 'portable-pc'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const staticDir = fileURLToPath(new URL('../packages/scratch-gui/static/', import.meta.url));
    await packagePortablePlayers(staticDir);
}
