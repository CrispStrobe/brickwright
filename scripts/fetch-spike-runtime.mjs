#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Download the pre-built SPIKE runtime release for this checkout's content key
// (spike-runtime-<key>, published by .github/workflows/spike-runtime-release.yml),
// verify it against its SHA256SUMS and manifest, and lay it out the way the app
// bundle steps expect:
//   OUT/renode/          Renode runtime for the platform (macOS: multi-file layout)
//   OUT/provenance.json  its source commits; OUT/inventory.tsv, OUT/licenses.txt
//   OUT/nuttx/           own NuttX package (input of stage-spike-macos-resources.mjs)
//   OUT/download/        the verified release assets as published
// Then, on macOS: node scripts/stage-spike-macos-resources.mjs OUT/renode OUT/nuttx STAGE
// (or pass --stage STAGE to run it here).
//
// Usage: fetch-spike-runtime.mjs [--platform macos-arm64|linux-x64] --out NEW_DIR
//          [--tag TAG] [--repo OWNER/NAME] [--stage DIR]
//          [--allow-missing --github-output FILE]
// --allow-missing: a missing release is not an error; prints hit=false (CI fallback).
// Downloads with `gh release download` when gh is available, else with curl.
import {execFileSync, spawnSync} from 'node:child_process';
import {appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {computeKey, checkManifest, verifySums, MANIFEST_ASSET, NUTTX_ASSET, PLATFORMS, SUMS_ASSET} from './lib/spike-runtime-key.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function parseArgs (argv) {
    const opts = {platform: process.platform === 'linux' ? 'linux-x64' : 'macos-arm64', repo: 'CrispStrobe/crispwright',
        allowMissing: false};
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const value = () => {
            if (i + 1 >= argv.length) throw new Error(`${arg} needs a value`);
            return argv[++i];
        };
        if (arg === '--platform') opts.platform = value();
        else if (arg === '--out') opts.out = resolve(value());
        else if (arg === '--tag') opts.tag = value();
        else if (arg === '--repo') opts.repo = value();
        else if (arg === '--stage') opts.stage = resolve(value());
        else if (arg === '--github-output') opts.githubOutput = value();
        else if (arg === '--allow-missing') opts.allowMissing = true;
        else throw new Error(`Unknown argument ${arg}`);
    }
    if (!opts.out) throw new Error('Usage: fetch-spike-runtime.mjs [--platform macos-arm64|linux-x64] --out NEW_DIR [--tag TAG] [--repo OWNER/NAME] [--stage DIR] [--allow-missing --github-output FILE]');
    if (!PLATFORMS[opts.platform]) throw new Error(`Unknown platform ${opts.platform} (expected ${Object.keys(PLATFORMS).join(' or ')})`);
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(opts.repo)) throw new Error(`Invalid repository ${opts.repo}`);
    if (opts.tag && !/^[A-Za-z0-9_.-]+$/.test(opts.tag)) throw new Error(`Invalid tag ${opts.tag}`);
    return opts;
}

const hasGh = () => spawnSync('gh', ['--version'], {stdio: 'ignore'}).status === 0;

/** Download `names` of release `tag` into `dir`. Returns false when the release or an asset is missing. */
function download (repo, tag, names, dir) {
    if (hasGh()) {
        const args = ['release', 'download', tag, '-R', repo, '-D', dir, '--clobber'];
        for (const name of names) args.push('-p', name);
        const r = spawnSync('gh', args, {stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8'});
        if (r.status === 0) return names.every(name => existsSync(join(dir, name)));
        if (/release not found|no assets match/i.test(r.stderr)) return false;
        // Not logged in, or another gh problem: the assets are public, try curl.
        console.warn(`gh release download failed (${r.stderr.trim()}); falling back to curl`);
    }
    for (const name of names) {
        const url = `https://github.com/${repo}/releases/download/${tag}/${name}`;
        const r = spawnSync('curl', ['-fsSL', '--retry', '3', '-o', join(dir, name), url], {stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8'});
        if (r.status !== 0) {
            if (/\b404\b/.test(r.stderr)) return false;
            throw new Error(`curl ${url} failed: ${r.stderr.trim()}`);
        }
    }
    return names.every(name => existsSync(join(dir, name)));
}

/** Verify the downloaded assets in `dir` for `platform` against SHA256SUMS and the manifest. */
export function verifyDownload (dir, platform, expected) {
    const names = [MANIFEST_ASSET, NUTTX_ASSET, PLATFORMS[platform]];
    const digests = verifySums(dir, names);
    const manifest = checkManifest(JSON.parse(readFileSync(join(dir, MANIFEST_ASSET), 'utf8')), expected);
    for (const name of [NUTTX_ASSET, PLATFORMS[platform]]) {
        if (manifest.assets?.[name] !== digests[name]) throw new Error(`manifest digest for ${name} differs from SHA256SUMS`);
    }
    return {manifest, digests};
}

export function main (argv) {
    const opts = parseArgs(argv);
    const expected = computeKey(repoRoot);
    const tag = opts.tag || expected.tag;
    const output = lines => opts.githubOutput && appendFileSync(opts.githubOutput, lines.map(l => l + '\n').join(''));
    if (existsSync(opts.out) && readdirSync(opts.out).length) throw new Error(`${opts.out} exists and is not empty`);
    const dl = join(opts.out, 'download');
    mkdirSync(dl, {recursive: true});
    const names = [SUMS_ASSET, MANIFEST_ASSET, NUTTX_ASSET, PLATFORMS[opts.platform]];
    if (!download(opts.repo, tag, names, dl)) {
        output([`hit=false`, `key=${expected.key}`, `tag=${tag}`]);
        const message = `No complete release ${tag} in ${opts.repo}; build it with spike-runtime-release.yml`;
        if (opts.allowMissing) { console.log(message); return {hit: false, tag}; }
        throw new Error(message);
    }
    // An explicit --tag may name an older key: then only its own manifest has to agree with it.
    const {manifest} = verifyDownload(dl, opts.platform, opts.tag ? {key: tag.replace(/^spike-runtime-/, ''), pins: null} : expected);
    mkdirSync(join(opts.out, 'nuttx'));
    execFileSync('tar', ['-xzf', join(dl, NUTTX_ASSET), '-C', join(opts.out, 'nuttx')], {stdio: 'inherit'});
    execFileSync('tar', ['-xzf', join(dl, PLATFORMS[opts.platform]), '-C', opts.out], {stdio: 'inherit'});
    if (!existsSync(join(opts.out, 'renode', 'renode'))) throw new Error('Runtime archive lacks renode/renode');
    if (opts.stage) {
        execFileSync(process.execPath, [join(repoRoot, 'scripts/stage-spike-macos-resources.mjs'),
            join(opts.out, 'renode'), join(opts.out, 'nuttx'), opts.stage], {stdio: 'inherit'});
    }
    output([`hit=true`, `key=${manifest.key}`, `tag=${tag}`]);
    console.log(`Verified ${tag} (${opts.platform}) from ${manifest.runUrl || opts.repo} into ${opts.out}`);
    return {hit: true, tag, manifest};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
