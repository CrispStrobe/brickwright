#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import {lstat, mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {safeCurriculumPath, serializeAcademyPack, validateAndBuildAcademyPack} from './lib/academy-pack.mjs';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PACK_OUTPUTS = ['overlay/scratch-gui/src/lib/academy/pack.json', 'packages/scratch-gui/src/lib/academy/pack.json'];

export const loadAcademyInputs = async (rootDir = defaultRoot) => {
    const curriculumRoot = path.join(rootDir, 'curriculum');
    const realRoot = await realpath(curriculumRoot);
    const read = async relative => {
        safeCurriculumPath(relative);
        let current = curriculumRoot;
        for (const part of relative.split('/')) {
            current = path.join(current, part);
            if ((await lstat(current)).isSymbolicLink()) throw new Error(`Academy pack: symlink refused: ${relative}`);
        }
        const resolved = await realpath(current);
        if (!resolved.startsWith(`${realRoot}${path.sep}`) || !(await lstat(current)).isFile()) {
            throw new Error(`Academy pack: file outside content root: ${relative}`);
        }
        if ((await lstat(current)).size > 262144) throw new Error(`Academy pack: file too large: ${relative}`);
        const bytes = await readFile(current);
        return new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes);
    };
    const trial = JSON.parse(await read('python-intro/trial.json'));
    const registry = JSON.parse(await read('source-registry.json'));
    const paths = [...new Set([
        registry.originalPolicy?.declaration,
        ...(registry.licenses || []).map(record => record.path),
        ...(registry.sources || []).flatMap(source => (source.evidence || []).map(record => record.path)),
        ...(trial.codeAssets || []).map(asset => asset.path),
        ...(trial.historyPacks || []).map(record => record.path),
        ...(registry.references || []).map(reference => reference.codeAsset?.path)
    ])];
    const files = Object.fromEntries(await Promise.all(paths.map(async relative => [relative, await read(relative)])));
    return {trial, registry, files};
};

export const generateAcademyPack = async ({rootDir = defaultRoot, check = false} = {}) => {
    const pack = validateAndBuildAcademyPack(await loadAcademyInputs(rootDir));
    const expected = serializeAcademyPack(pack);
    for (const relative of PACK_OUTPUTS) {
        const destination = path.join(rootDir, relative);
        if (check) {
            const existing = await readFile(destination, 'utf8').catch(error => {
                if (error.code === 'ENOENT') return null;
                throw error;
            });
            if (existing !== expected) throw new Error(`Academy pack is stale: ${relative}; run node scripts/gen-academy-pack.mjs`);
        } else {
            await mkdir(path.dirname(destination), {recursive: true});
            await writeFile(destination, expected, 'utf8');
        }
    }
    return pack;
};

export const main = async (argv = process.argv.slice(2)) => {
    if (argv.length > 1 || argv.some(argument => argument !== '--check')) {
        console.error('usage: node scripts/gen-academy-pack.mjs [--check]');
        return 2;
    }
    try {
        const pack = await generateAcademyPack({check: argv.includes('--check')});
        console.log(`Academy pack ${argv.includes('--check') ? 'verified' : 'generated'}: ${pack.lessons.length} lessons, ` +
            `${pack.codeAssets.length} code assets, ${pack.references.length} optional reference; ${pack.packDigest}`);
        return 0;
    } catch (error) {
        console.error(error.message);
        return 1;
    }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
