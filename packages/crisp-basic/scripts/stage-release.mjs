#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Stage the restricted WASM runtime and optional qualified Linux SDKs with SHA256SUMS.
//
//   node scripts/stage-release.mjs --from <built wasm dir> --out <dir> [--tag vX.Y.Z]
//
// <built wasm dir> is .build/wasm, or the CI artifact restored from it. Before
// anything is written, every payload and notice is checked against the records
// this repository already keeps: build.json's module/WASM digests and upstream
// commit, upstream.lock.json's licence digest and wasm/toolchain.lock.json's
// notice digests. --tag also requires the tag to equal "v" + package.json's
// version, so a release cannot be named for a different version than it ships.
// The output layout is fixed and asserted (releaseFiles below); a consumer
// pins each file by its SHA256SUMS line.
import {crisplibRuntimeNotices} from '../src/crisplib-json-package.mjs';
import {createHash} from 'node:crypto';
import {mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const linuxTargets = ['linux-x64', 'linux-arm64'];
const linuxSdkFiles = linuxTargets.flatMap(target =>
    [`crispbasic-${target}.tar.gz`, `crispbasic-${target}-install.json`]).concat('verify-linux-sdk.mjs');
const usage = 'usage: node scripts/stage-release.mjs --from <built wasm dir> --out <dir> [--tag vX.Y.Z]' +
    ' [--linux-sdk DIR --source-commit SHA]';

/** The exact release layout, derived from the locks rather than listed twice. */
export function releaseFiles(repo = root, providerNotices = [], linuxSdk = false) {
    const toolchain = json(join(repo, 'wasm/toolchain.lock.json')).emscripten;
    return ['crispbasic.mjs', 'crispbasic.wasm', 'build.json', 'BBCSDL-LICENSE.txt',
        ...toolchain.notices.map(n => basename(n.path)), ...providerNotices,
        ...(linuxSdk ? linuxSdkFiles : []), 'SHA256SUMS'];
}

export function stageRelease({from, out, tag, linuxSdk, sourceCommit, repo = root}) {
    const pkg = json(join(repo, 'package.json'));
    if (tag !== undefined && tag !== 'v' + pkg.version) {
        throw new Error(`tag ${tag} does not match package.json version ${pkg.version} (expected v${pkg.version})`);
    }
    if ((linuxSdk !== undefined || sourceCommit !== undefined) &&
        (linuxSdk === undefined || !/^[0-9a-f]{40}$/.test(sourceCommit ?? ''))) {
        throw new Error('Linux SDK staging requires both --linux-sdk and the exact --source-commit SHA');
    }
    const lock = json(join(repo, 'upstream.lock.json')).bbcSDL;
    const toolchain = json(join(repo, 'wasm/toolchain.lock.json')).emscripten;
    const read = rel => {
        const path = join(from, rel);
        if (!existsSync(path)) throw new Error(`missing built input: ${rel}`);
        return readFileSync(path);
    };
    const buildBytes = read('build.json');
    const build = JSON.parse(buildBytes.toString('utf8'));
    if (build.upstreamCommit !== lock.commit) throw new Error(`build.json upstream ${build.upstreamCommit} is not the locked ${lock.commit}`);
    const assets = new Map();
    const take = (name, bytes, expected, label) => {
        if (typeof expected !== 'string' || !/^[0-9a-f]{64}$/.test(expected)) {
            throw new Error(`${label} requires a recorded 64-character lowercase SHA-256`);
        }
        if (sha256(bytes) !== expected) throw new Error(`${label} SHA-256 does not match its record`);
        assets.set(name, bytes);
    };
    take('crispbasic.mjs', read('crispbasic.mjs'), build.moduleSha256, 'crispbasic.mjs');
    take('crispbasic.wasm', read('crispbasic.wasm'), build.wasmSha256, 'crispbasic.wasm');
    // Metadata has no self-digest. Preserve the exact bytes used above; the
    // published SHA256SUMS includes them along with every checked asset.
    assets.set('build.json', buildBytes);
    take('BBCSDL-LICENSE.txt', read('BBCSDL-LICENSE.txt'),
        lock.files.find(f => f.path === 'licence.txt')?.sha256, 'BBCSDL licence');
    for (const notice of toolchain.notices) {
        const name = basename(notice.path);
        take(name, read(join('licenses', name)), notice.sha256, notice.path);
    }
    const providerNotices = crisplibRuntimeNotices(assets.get('crispbasic.wasm'), build, from);
    for (const {name, bytes} of providerNotices) assets.set(name, bytes);
    if (linuxSdk !== undefined) {
        const verifier = readFileSync(join(repo, 'scripts/verify-linux-x64-install.mjs'));
        for (const target of linuxTargets) {
            const dir = join(linuxSdk, `crispbasic-${target}-desktop-sdk-${sourceCommit}`);
            const name = `crispbasic-${target}.tar.gz`;
            const archive = readFileSync(join(dir, name));
            const record = readFileSync(join(dir, 'install-receipt.json'));
            const receipt = JSON.parse(record);
            if (receipt.schemaVersion !== 1 || receipt.status !== 'passed' || receipt.target !== target ||
                receipt.host?.architecture !== target.slice('linux-'.length) ||
                receipt.sdk?.sourceCommit !== sourceCommit || receipt.sdk?.version !== pkg.version ||
                (receipt.ci?.GITHUB_SHA !== undefined && receipt.ci.GITHUB_SHA !== sourceCommit) ||
                receipt.archive?.name !== name || receipt.archive.bytes !== archive.length) {
                throw new Error(`${target} SDK receipt does not match the release target, source, version and archive`);
            }
            take(name, archive, receipt.archive.sha256, name);
            take('verify-linux-sdk.mjs', verifier, receipt.verifierSha256, `${target} SDK verifier`);
            assets.set(`crispbasic-${target}-install.json`, record);
        }
    }
    const sums = [...assets].map(([name, bytes]) => `${sha256(bytes)}  ${name}\n`).join('');
    assets.set('SHA256SUMS', Buffer.from(sums));
    const layout = [...assets.keys()];
    const want = releaseFiles(repo, providerNotices.map(notice => notice.name), linuxSdk !== undefined);
    if (JSON.stringify([...layout].sort()) !== JSON.stringify([...want].sort())) {
        throw new Error(`release layout ${layout.join(', ')} is not ${want.join(', ')}`);
    }
    mkdirSync(out, {recursive: true});
    const stale = readdirSync(out).filter(name => !assets.has(name));
    if (stale.length) throw new Error(`output directory holds unrelated files: ${stale.join(', ')}`);
    for (const [name, bytes] of assets) writeFileSync(join(out, name), bytes);
    return {files: layout, sums};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const {values} = parseArgs({options: {from: {type: 'string'}, out: {type: 'string'}, tag: {type: 'string'},
            'linux-sdk': {type: 'string'}, 'source-commit': {type: 'string'}}, strict: true});
        if (!values.from || !values.out) throw new Error(usage);
        const {sums} = stageRelease({from: resolve(values.from), out: resolve(values.out), tag: values.tag,
            linuxSdk: values['linux-sdk'], sourceCommit: values['source-commit']});
        process.stdout.write(sums);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
