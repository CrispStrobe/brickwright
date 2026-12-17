// SPDX-License-Identifier: BSD-3-Clause
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {buildArcadeProbe, compileArcadeProbeHost} from './build.mjs';
import {lowerArcadeProbe} from './lower.mjs';
import {readArcadeProbeInput, verifyArcadeProbeCompanions} from './project.mjs';

const [manifestPath, outputPath, ...flags] = process.argv.slice(2);
const screen = flags.includes('--screen');
const pxt = flags.includes('--pxt');
const pxtPassing = flags.includes('--pxt-passing');
if (!manifestPath || !outputPath || flags.length !== Number(screen) + Number(pxt) + Number(pxtPassing) ||
    flags.length > 1) {
    console.error('Usage: node audit-corpus.mjs <manifest.json> <report.json> [--screen|--pxt|--pxt-passing]');
    process.exit(2);
}
const {compile} = (pxt || pxtPassing) ? await import('../../lib/pxt-node.mjs') : {};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestBytes = await readFile(manifestPath);
const projectRecords = manifestPath.endsWith('.jsonl');
const manifest = projectRecords ?
    manifestBytes.toString('utf8').trim().split('\n').map(line => JSON.parse(line)) :
    JSON.parse(manifestBytes).entries;
const root = await realpath(dirname(resolve(manifestPath)));
const entries = manifest.filter(entry => entry.target === 'arcade' || entry.targetId === 'arcade' ||
    /^makecode\/arcade\/.+\.ts$/.test(entry.file));
const records = [];
const commands = ['right', 'a', 'left', 'b', 'wait=200'];
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};

async function readEntry (name) {
    const path = await realpath(resolve(root, name));
    const localPath = relative(root, path);
    if (localPath === '..' || localPath.startsWith('..' + sep)) {
        throw new Error('Corpus path must stay under its manifest directory.');
    }
    return readFile(path);
}

// Score IDs identify persisted records. They do not make a program executable.
const programBody = c => c.replace(/^const char arcade_score_id\[65\] = "[a-f0-9]{64}";\n\n/m, '');
const emptyProgram = programBody(lowerArcadeProbe(''));
async function nativeRun (source, row, archiveFiles, preparedHost) {
    let files;
    const manifestName = row.file + '/pxt.json';
    const name = archiveFiles ? row.file + '/main.ts' : row.file;
    if (archiveFiles) {
        const projectRoot = dirname(manifestName);
        const readSource = path => {
            const key = relative(projectRoot, path).split(sep).join('/');
            if (!Object.hasOwn(archiveFiles, key) || typeof archiveFiles[key] !== 'string') {
                throw new Error(`${path}: Missing declared source in the corpus project.`);
            }
            return archiveFiles[key];
        };
        try {
            files = await readArcadeProbeInput(manifestName, readSource);
            source = files['main.ts'];
        } catch (error) {
            if (error.prerequisite === 'CLI_INTEGRATED_GUI_REQUIRED' || error.code === 'NO_RUNTIME') throw error;
            const {unsupportedDependencies} = error;
            return {stage: 'project', diagnostic: error.message, ...(unsupportedDependencies && {unsupportedDependencies})};
        }
    }
    try {
        if (programBody(lowerArcadeProbe(source, name, files)) === emptyProgram) return {stage: 'empty-program'};
    } catch (error) {
        return {stage: 'lowering', diagnostic: error.message};
    }
    if (screen) return {stage: 'lowered'};
    if (archiveFiles) {
        try {
            await verifyArcadeProbeCompanions(manifestName, files);
        } catch (error) {
            // A stale local integration invalidates the run, including earlier results.
            if (error.prerequisite === 'CLI_INTEGRATED_GUI_REQUIRED' || error.code === 'NO_RUNTIME') throw error;
            return {stage: 'project', diagnostic: error.message};
        }
    }
    const temporary = await mkdtemp(join(tmpdir(), 'bw-arcade-corpus-'));
    try {
        let build;
        try {
            build = await buildArcadeProbe(source, join(temporary, 'build'), name, files, preparedHost);
        } catch (error) {
            return {stage: 'compile', diagnostic: error.message};
        }
        const result = spawnSync(build.elfPath, ['--probe', build.work, ...commands],
            {env, timeout: 5000, encoding: 'utf8'});
        if (result.status !== 0) {
            return {stage: 'runtime', diagnostic: result.error?.message || result.stderr.trim() ||
                `Process exited with signal ${result.signal}`};
        }
        const frames = result.stdout.trim().split('\n').map(line => JSON.parse(line));
        const hashes = await Promise.all(frames.map(async ({frame}) =>
            sha256(await readFile(join(build.work, `frame-${frame}.rgb`)))));
        if (frames.length !== commands.length + 1) {
            return {stage: 'runtime', diagnostic: `Expected ${commands.length + 1} frames, got ${frames.length}.`};
        }
        return {stage: 'smoke-passed', frames: hashes};
    } finally {
        await rm(temporary, {recursive: true, force: true});
    }
}

async function pxtBuild (source, archiveFiles) {
    try {
        const result = await compile('arcade', archiveFiles || {
            'main.ts': source,
            'pxt.json': JSON.stringify({name: 'corpus-probe', dependencies: {device: '*'}, files: ['main.ts']})
        });
        return {stage: result.success ? 'compile-passed' : 'compile',
            diagnostics: (result.diagnostics || []).map(({code, fileName, line, column, messageText}) =>
                ({code, fileName, line, column, messageText}))};
    } catch (error) {
        if (error.prerequisite === 'CLI_INTEGRATED_GUI_REQUIRED') throw error;
        return {stage: 'compiler-error', diagnostic: error.message};
    }
}

async function audit (preparedHost) {
    for (const [index, item] of entries.entries()) {
        if (index && index % 20 === 0) console.error('Audited ' + index + ' of ' + entries.length + ' Arcade sources');
        const row = {file: item.file || item.filesPath, source: item.source || item.repo, license: item.license};
        row.expectedSha256 = item.sourceSha256 || item.sha256 || item.filesSha256;
        let bytes;
        try {
            bytes = await readEntry(row.file);
        } catch (error) {
            records.push({...row, native: {stage: 'input', diagnostic: error.message}});
            continue;
        }
        row.sha256 = sha256(bytes);
        const raw = bytes.toString('utf8');
        let archiveFiles = null;
        if (projectRecords) {
            try {
                archiveFiles = JSON.parse(raw);
                if (!archiveFiles || typeof archiveFiles !== 'object' || Array.isArray(archiveFiles) ||
                    Object.values(archiveFiles).some(text => typeof text !== 'string')) {
                    throw new Error('Expected a MakeCode project file map.');
                }
                const sorted = Object.fromEntries(Object.keys(archiveFiles).sort().map(key => [key, archiveFiles[key]]));
                row.sha256 = sha256(JSON.stringify(sorted));
            } catch (error) {
                records.push({...row, native: {stage: 'input', diagnostic: error.message}});
                continue;
            }
        }
        const source = archiveFiles ? archiveFiles['main.ts'] : raw;
        row.native = await nativeRun(source, row, archiveFiles, preparedHost);
        if (compile && (pxt || row.native.stage === 'smoke-passed')) {
            row.pxt = await pxtBuild(source, archiveFiles);
        }
        records.push(row);
    }
}

const scratch = screen ? null : await mkdtemp(join(tmpdir(), 'bw-arcade-corpus-host-'));
try {
    await audit(scratch ? compileArcadeProbeHost(join(scratch, 'host.o')) : null);
} finally {
    if (scratch) await rm(scratch, {recursive: true, force: true});
}

const counts = key => Object.fromEntries([...new Set(records.map(row => row[key]?.stage).filter(Boolean))]
    .map(stage => [stage, records.filter(row => row[key]?.stage === stage).length]));
const dependencyCounts = new Map();
for (const {native} of records) {
    for (const [name, version] of native.unsupportedDependencies ?? []) {
        const key = JSON.stringify([name, version]);
        const group = dependencyCounts.get(key) ?? {name, version, projectCount: 0};
        group.projectCount++;
        dependencyCounts.set(key, group);
    }
}
const unsupportedDependencyCounts = [...dependencyCounts.values()]
    .sort((a, b) => b.projectCount - a.projectCount || a.name.localeCompare(b.name) ||
        JSON.stringify(a.version).localeCompare(JSON.stringify(b.version)));
const report = {
    manifest: resolve(manifestPath),
    manifestSha256: sha256(manifestBytes),
    ...(screen ? {screen} : {commands}),
    count: records.length,
    hashMismatches: records.filter(row => row.sha256 && row.sha256 !== row.expectedSha256).length,
    native: counts('native'),
    unsupportedDependencyCounts,
    ...(compile && {pxt: counts('pxt')}),
    records
};
await writeFile(outputPath, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({count: report.count, hashMismatches: report.hashMismatches, native: report.native, pxt: report.pxt}));
