// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';

const [beforePath, afterPath, outputPath] = process.argv.slice(2);
if (!beforePath || !afterPath || !outputPath || process.argv.length !== 5) {
    throw new Error('Usage: node compare-corpus.mjs <before.json> <after.json> <delta.json>');
}

const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha256 = /^[a-f0-9]{64}$/;
const increment = (map, key) => map.set(key, (map.get(key) || 0) + 1);
const blockerMessage = diagnostic => diagnostic?.split('\n')[0]
    .replace(/^.*?:\d+:\d+\s+/, '').replace(/^.*?\.json:\s+/, '');
async function readReport (path) {
    const report = JSON.parse(await readFile(path, 'utf8'));
    if (report.screen || !Array.isArray(report.commands) || !report.commands.length ||
        !Array.isArray(report.records) || report.count !== report.records.length ||
        !sha256.test(report.manifestSha256) || report.hashMismatches !== 0) {
        throw new Error(`${path}: Expected a full native audit with verified inputs.`);
    }
    const records = new Map(), stages = new Map();
    for (const row of report.records) {
        const native = row.native;
        if (typeof row.file !== 'string' || records.has(row.file) || row.sha256 !== row.expectedSha256 ||
            !sha256.test(row.sha256) || typeof native?.stage !== 'string' || native.stage === 'input') {
            throw new Error(`${path}: Invalid or duplicate project record ${row.file}.`);
        }
        if (native.stage === 'smoke-passed' && (!Array.isArray(native.frames) ||
            native.frames.length !== report.commands.length + 1 || !native.frames.every(hash => sha256.test(hash)))) {
            throw new Error(`${path}: Invalid frame receipt for ${row.file}.`);
        }
        records.set(row.file, row);
        increment(stages, native.stage);
    }
    return {report, records, stages: Object.fromEntries([...stages].sort())};
}

const [before, after] = await Promise.all([readReport(beforePath), readReport(afterPath)]);
if (before.report.manifestSha256 !== after.report.manifestSha256 ||
    !equal(before.report.commands, after.report.commands) || before.records.size !== after.records.size) {
    throw new Error('Corpus comparison requires the same manifest and input schedule.');
}

const transitions = new Map(), blockers = new Map();
const newPasses = [], lostPasses = [], changedFrames = [], changedBlockers = [];
let unchangedPasses = 0, staticPasses = 0, changingPasses = 0;
const sameSort = (a, b) => b.count - a.count || a.stage.localeCompare(b.stage) || a.message.localeCompare(b.message);
for (const [file, current] of after.records) {
    const previous = before.records.get(file);
    if (!previous || previous.sha256 !== current.sha256) throw new Error(`Corpus input differs for ${file}.`);
    const old = previous.native, next = current.native;
    const project = {file, ...(current.source && {source: current.source})};
    const passed = next.stage === 'smoke-passed', usedToPass = old.stage === 'smoke-passed';
    increment(transitions, `${old.stage} -> ${next.stage}`);
    if (passed) {
        if (new Set(next.frames).size > 1) changingPasses++;
        else staticPasses++;
        if (!usedToPass) newPasses.push({...project, previousStage: old.stage, previousDiagnostic: old.diagnostic});
        else if (!equal(old.frames, next.frames)) changedFrames.push({...project, frameIndices:
            next.frames.flatMap((hash, index) => hash === old.frames[index] ? [] : [index])});
        else unchangedPasses++;
    } else {
        if (usedToPass) lostPasses.push({...project, stage: next.stage, diagnostic: next.diagnostic});
        else if (old.stage !== next.stage || blockerMessage(old.diagnostic) !== blockerMessage(next.diagnostic)) {
            changedBlockers.push({...project, before: old, after: next});
        }
        if (next.diagnostic) increment(blockers, JSON.stringify([next.stage, blockerMessage(next.diagnostic)]));
    }
}

const firstBlockers = [...blockers].map(([key, count]) => {
    const [stage, message] = JSON.parse(key);
    return {stage, message, count};
}).sort(sameSort);

const delta = {
    manifestSha256: after.report.manifestSha256,
    commands: after.report.commands,
    count: after.records.size,
    before: before.stages,
    after: after.stages,
    outcomes: {
        staticPasses, changingPasses, unchangedPasses,
        newPasses: newPasses.length, lostPasses: lostPasses.length,
        changedFrames: changedFrames.length, changedBlockers: changedBlockers.length
    },
    transitions: Object.fromEntries([...transitions].sort()),
    firstBlockers, newPasses, lostPasses, changedFrames, changedBlockers
};
await writeFile(outputPath, JSON.stringify(delta, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({count: delta.count, before: delta.before, after: delta.after, outcomes: delta.outcomes}, null, 2));
