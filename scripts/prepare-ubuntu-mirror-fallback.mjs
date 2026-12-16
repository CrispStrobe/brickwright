import {readFile, readdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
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

async function rewriteSourceFiles(files, transform) {
    const changed = [];
    for (const file of files) {
        let before;
        try {before = await readFile(file, 'utf8');} catch (error) {
            if (error.code === 'ENOENT') continue;
            throw error;
        }
        const after = transform(before, file);
        if (after !== before) {await writeFile(file, after); changed.push(file);}
    }
    return changed;
}

export function prepareUbuntuMirrorFallback(files) {
    return rewriteSourceFiles(files, (text, file) => path.basename(file) === 'apt-mirrors.txt' ?
        preferUbuntuArchiveWithFallback(text) : officialUbuntuArchive(text));
}

// The preinstalled Ubuntu 26.04 Microsoft feed returned HTTP 403 while the
// official Ubuntu archive worked (Build's robotaddon4 job on 2026-12-16).
// Browser dependencies come from Ubuntu, so disable only this runner feed.
export function disableUnavailableResoluteFeed(files) {
    const feed = /^https:\/\/packages\.microsoft\.com\/ubuntu\/26\.04\/prod\/?$/;
    return rewriteSourceFiles(files, (text, file) => {
        if (!file.endsWith('.sources')) {
            return text.replace(/^[ \t]*deb(?:-src)?[ \t]+(?:\[[^\]\r\n]*\][ \t]+)?https:\/\/packages\.microsoft\.com\/ubuntu\/26\.04\/prod\/?[ \t]+resolute(?=[ \t]|\r?$)[^\r\n]*/gm,
                '# $&');
        }
        return text.split(/(\r?\n[ \t]*\r?\n)/).map((stanza, index) => {
            if (index % 2 !== 0) return stanza;
            const fields = name => [...stanza.matchAll(new RegExp(
                `^${name}:[ \t]*([^\\r\\n]*(?:\\r?\\n[ \\t]+[^\\r\\n]*)*)`, 'gmi'))]
                .map(match => match[1].trim());
            const uris = fields('URIs');
            const suites = fields('Suites');
            if (uris.length !== 1 || !feed.test(uris[0]) || suites.length !== 1 || suites[0] !== 'resolute') return stanza;
            const enabled = fields('Enabled');
            if (enabled.length === 0) return `Enabled: no${stanza.includes('\r\n') ? '\r\n' : '\n'}${stanza}`;
            if (enabled.length === 1 && /^yes$/i.test(enabled[0])) {
                return stanza.replace(/^(Enabled:[ \t]*)yes(?=[ \t]*(?:\r?$))/im, '$1no');
            }
            return stanza;
        }).join('');
    });
}

// Some runner images (Ubuntu 26.04, 2026-12-09/10: unit (6/8) of run 48399075797,
// light3 of run 48460482835) ship with no Ubuntu archive source at all, only
// packages.microsoft.com, so `playwright install-deps` cannot find its fonts and
// the job fails before any test. Reordering mirrors cannot help there: add the
// official archive, and only when no Ubuntu archive host is configured anywhere.
const UBUNTU_ARCHIVE_HOST = /\/\/(?:[a-z0-9-]+\.)*(?:archive|ports|security)\.ubuntu\.com(?:[/\s]|$)/;

// A source counts only if apt reads it: an uncommented line naming an Ubuntu archive host,
// or a mirror+file: URI whose mirror list names one. The mirror list alone is not a
// source (light3 of run 48467875076 had one that no source referenced).
export function ubuntuArchiveSourceIn(sources, mirrorList = '') {
    const live = text => text.split(/\r?\n/).filter(line => line.trim() && !/^\s*#/.test(line));
    const mirrored = live(mirrorList).some(line => UBUNTU_ARCHIVE_HOST.test(line));
    for (const {file, text} of sources) {
        const line = live(text).find(line => UBUNTU_ARCHIVE_HOST.test(line) || (mirrored && /mirror\+file:/.test(line)));
        if (line) return {file, line: line.trim()};
    }
    return null;
}

export function hasUbuntuArchiveSource(texts, mirrorList = '') {
    return Boolean(ubuntuArchiveSourceIn(texts.map((text, index) => ({file: String(index), text})), mirrorList));
}

export function ubuntuArchiveSources({codename, arch}) {
    if (!/^[a-z]+$/.test(codename || '')) throw new Error(`unusable Ubuntu codename: ${codename}`);
    const ports = !/^(?:amd64|i386)$/.test(arch || '');
    const main = ports ? 'https://ports.ubuntu.com/ubuntu-ports/' : 'https://archive.ubuntu.com/ubuntu/';
    const security = ports ? main : 'https://security.ubuntu.com/ubuntu/';
    const stanza = (uri, suites) => `Types: deb\nURIs: ${uri}\nSuites: ${suites}\n` +
        'Components: main restricted universe multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n';
    return stanza(main, `${codename} ${codename}-updates ${codename}-backports`) + '\n' + stanza(security, `${codename}-security`);
}

export async function ensureUbuntuArchiveSource(files, {codename, arch, target, mirrorList = null, aptTargets = null, log = () => {}}) {
    const read = async file => {
        try {return await readFile(file, 'utf8');} catch (error) {
            if (error.code === 'ENOENT') return null;
            throw error;
        }
    };
    const sources = aptTargets === null ? [] : [{file: 'apt-get indextargets', text: aptTargets}];
    for (const file of files) {
        const text = await read(file);
        if (text !== null) sources.push({file, text});
    }
    const found = ubuntuArchiveSourceIn(sources, mirrorList ? (await read(mirrorList)) || '' : '');
    if (found) {
        log(`Ubuntu archive source present: ${found.file}: ${found.line}`);
        return null;
    }
    await writeFile(target, ubuntuArchiveSources({codename, arch}));
    return target;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    if (process.platform !== 'linux') throw new Error('Ubuntu mirror preparation requires a Linux runner');
    const changed = await prepareUbuntuMirrorFallback([
        '/etc/apt/sources.list', '/etc/apt/sources.list.d/ubuntu.sources', '/etc/apt/apt-mirrors.txt'
    ]);
    console.log(`Prepared Ubuntu mirrors with fallback: ${changed.length} source file(s) changed`);
    const listDir = '/etc/apt/sources.list.d';
    const listed = (await readdir(listDir).catch(() => [])).filter(name => /\.(?:list|sources)$/.test(name)).map(name => path.join(listDir, name));
    const osRelease = await readFile('/etc/os-release', 'utf8');
    const codename = (/^(?:UBUNTU_CODENAME|VERSION_CODENAME)="?([a-z]+)"?$/m.exec(osRelease) || [])[1];
    // apt's own list of what it will fetch: disabled stanzas and unreferenced mirror lists drop out.
    let aptTargets = null;
    try {
        aptTargets = execFileSync('apt-get', ['indextargets', '--format', '$(URI)'], {encoding: 'utf8'});
    } catch {
        aptTargets = null;
    }
    const added = await ensureUbuntuArchiveSource(aptTargets === null ? ['/etc/apt/sources.list', ...listed] : [], {
        aptTargets,
        mirrorList: '/etc/apt/apt-mirrors.txt', log: console.log,
        codename, arch: execFileSync('dpkg', ['--print-architecture'], {encoding: 'utf8'}).trim(),
        target: path.join(listDir, 'bw-ubuntu-archive.sources')});
    if (added) console.log(`No Ubuntu archive source was configured; added ${added} for ${codename}`);
    if (codename === 'resolute') {
        const disabled = await disableUnavailableResoluteFeed(['/etc/apt/sources.list', ...listed]);
        if (disabled.length) console.log(`Disabled the unavailable Microsoft feed in: ${disabled.join(', ')}`);
    }
}
