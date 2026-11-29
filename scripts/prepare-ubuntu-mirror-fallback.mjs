import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {officialUbuntuArchive} from './prepare-playwright-apt.mjs';

// The original entry point is sealed by historical x86 bootstrap proofs.
// Ordinary Build jobs use this separate policy; direct sources retain theirs.
export function preferUbuntuArchiveWithFallback(text) {
    const lines = text.split(/(?<=\n)/);
    const entries = lines.flatMap((line, index) => {
        const match = /^([ \t]*)(\S+)([^\r\n]*)(\r?\n)?$/.exec(line);
        if (!match) return [];
        const azure = /^https?:\/\/azure\.archive\.ubuntu\.com\/ubuntu\/?$/.test(match[2]);
        const archive = /^https:\/\/archive\.ubuntu\.com\/ubuntu\/?$/.test(match[2]);
        return azure || archive ? [{index, azure, uri: match[2], prefix: match[1],
            metadata: match[3], suffix: line.slice(match[1].length + match[2].length)}] : [];
    });
    const azure = entries.filter(entry => entry.azure);
    const archive = entries.filter(entry => !entry.azure);
    // Do not invent an endpoint or priority, or guess among duplicate entries.
    if (azure.length !== 1 || archive.length !== 1) return text;
    const metadata = entry => {
        if (!entry.metadata.startsWith('\t')) return null;
        const fields = entry.metadata.trim().split(/[ \t]+/);
        const priorities = fields.filter(field => field.startsWith('priority:'));
        if (priorities.length !== 1 || !/^priority:(0|[1-9][0-9]*)$/.test(priorities[0])) return null;
        const priority = Number(priorities[0].slice('priority:'.length));
        if (!Number.isSafeInteger(priority)) return null;
        return {priority, scope: fields.filter(field => !field.startsWith('priority:')).sort().join('\t')};
    };
    const first = metadata(azure[0]);
    const second = metadata(archive[0]);
    // APT tries lower numeric priorities first; equal or absent priorities do
    // not give a deterministic preference. Do not exchange partial mirrors.
    // https://manpages.debian.org/trixie/apt/apt-transport-mirror.1.en.html
    if (!first || !second || first.scope !== second.scope || first.priority >= second.priority) return text;
    // Swap only URI tokens. Original endpoints, priority values, scope fields,
    // comments, whitespace, line order and line endings all survive.
    lines[azure[0].index] = azure[0].prefix + archive[0].uri + azure[0].suffix;
    lines[archive[0].index] = archive[0].prefix + azure[0].uri + archive[0].suffix;
    return lines.join('');
}

export async function prepareUbuntuMirrorFallback(files) {
    const changed = [];
    for (const file of files) {
        let before;
        try {before = await readFile(file, 'utf8');} catch (error) {
            if (error.code === 'ENOENT') continue;
            throw error;
        }
        const after = path.basename(file) === 'apt-mirrors.txt' ?
            preferUbuntuArchiveWithFallback(before) : officialUbuntuArchive(before);
        if (after !== before) {await writeFile(file, after); changed.push(file);}
    }
    return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    if (process.platform !== 'linux') throw new Error('Ubuntu mirror preparation requires a Linux runner');
    const changed = await prepareUbuntuMirrorFallback([
        '/etc/apt/sources.list', '/etc/apt/sources.list.d/ubuntu.sources', '/etc/apt/apt-mirrors.txt'
    ]);
    console.log(`Prepared Ubuntu mirrors with fallback: ${changed.length} source file(s) changed`);
}
