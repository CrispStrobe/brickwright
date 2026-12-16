import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const batchSize = 8;

export async function stagePinnedBrowserAssets(target, {label, files, sourceUrl}, fetchAsset = fetch) {
    const entries = Object.entries(files);
    const updates = [];
    // Bound a clean build's request concurrency. Check every response before
    // publishing any update so an unavailable asset leaves the old files intact.
    for (let offset = 0; offset < entries.length; offset += batchSize) {
        const batch = await Promise.allSettled(entries.slice(offset, offset + batchSize).map(async ([name, expected]) => {
            const existing = await readFile(join(target, name)).catch(error => {
                if (error.code === 'ENOENT') return null;
                throw error;
            });
            if (existing && digest(existing) === expected) return null;
            const response = await fetchAsset(sourceUrl(name), {signal: AbortSignal.timeout(20000)});
            if (!response.ok) throw new Error(`${label} asset ${name}: HTTP ${response.status}`);
            const bytes = Buffer.from(await response.arrayBuffer());
            if (digest(bytes) !== expected) throw new Error(`${label} asset ${name}: SHA-256 mismatch`);
            return {name, bytes};
        }));
        for (const result of batch) {
            if (result.status === 'rejected') throw result.reason;
            if (result.value) updates.push(result.value);
        }
    }
    if (!updates.length) return;

    await mkdir(dirname(target), {recursive: true});
    const temporary = await mkdtemp(`${target}-`);
    try {
        for (const {name, bytes} of updates) {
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
