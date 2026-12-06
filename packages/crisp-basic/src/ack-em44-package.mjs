// SPDX-License-Identifier: BSD-3-Clause
import {createHash} from 'node:crypto';
import {constants} from 'node:fs';
import {access, chmod, copyFile, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';

// Both models share the host tools and headers, but their descriptors and
// runtime archives are model-specific. Never infer the model from a manifest.
function packageFor(target) {
    const label = target.toUpperCase();
    const identity = {
        schemaVersion: 1, target, host: 'linux-x64', repository: 'CrispStrobe/ack',
        commit: '13eee468bcae3f8374efb3413ed8f4cd4b340a1b'
    };
    const manifestFile = target + '-package.json';
    const byRole = {
        tool: ['bin/ack', 'lib/ack/cpp.ansi', 'lib/ack/em_cemcom.ansi', 'lib/ack/em_opt',
            'lib/ack/em_decode', 'lib/ack/em_encode', 'lib/ack/em_ass', 'lib/ack/em_int'],
        descriptor: ['share/ack/descr/fe', 'share/ack/descr/' + target],
        header: ['share/ack/em/include/ack/plat.h', 'share/ack/include/ansi/ack/config.h',
            'share/ack/include/ansi/limits.h', 'share/ack/include/ansi/stddef.h', 'share/ack/include/ansi/stdint.h'],
        runtime: ['share/ack/' + target + '/c-ansi.m', 'share/ack/' + target + '/libc.a', 'share/ack/' + target + '/libsys.a', 'share/ack/' + target + '/libend.a'],
        license: ['licenses/ACK-Copyright', 'licenses/ACK-runtime-notices.txt']
    };
    const assets = Object.freeze(Object.entries(byRole)
        .flatMap(([role, names]) => names.map(name => Object.freeze({path: name, role}))));
    const names = new Set([manifestFile, ...assets.map(asset => asset.path)]);
    const directories = new Set();
    for (const name of names) {
        for (let dir = path.posix.dirname(name); dir !== '.'; dir = path.posix.dirname(dir)) directories.add(dir);
    }

    function requireLinuxX64() {
        if (process.platform !== 'linux' || process.arch !== 'x64') {
            throw new Error(`The packaged ${label} provider requires a Linux x86-64 host`);
        }
    }
    function sha256(bytes) {
        return createHash('sha256').update(bytes).digest('hex');
    }

    // An extra descriptor or header earlier in ACK's search order can supersede a listed file.
    async function checkContents(root, directory = '') {
        for (const entry of await readdir(path.join(root, directory), {withFileTypes: true})) {
            const name = path.posix.join(directory, entry.name);
            if (entry.isDirectory() && directories.has(name)) {
                await checkContents(root, name);
            } else if (!entry.isFile() || !names.has(name)) {
                throw new Error(`Unexpected file, directory or symbolic link in ${label} package: ` + name);
            }
        }
    }

    async function inspectAsset(root, {path: name, role}) {
        const filename = path.join(root, name);
        const bytes = await readFile(filename);
        if (!bytes.length) throw new Error(`Empty ${label} package asset: ` + name);
        if (role === 'tool') {
            if (bytes.length < 64 || !bytes.subarray(0, 4).equals(Buffer.from([0x7f, 69, 76, 70])) ||
                bytes[4] !== 2 || bytes[5] !== 1 || ![2, 3].includes(bytes.readUInt16LE(16)) ||
                bytes.readUInt16LE(18) !== 62) {
                throw new Error(`Expected an x86-64 ELF executable for ${label} package tool: ` + name);
            }
            await access(filename, constants.X_OK);
        }
        return {path: name, role, bytes: bytes.length, sha256: sha256(bytes)};
    }

    // Stage computes the manifest at package creation. Verify independently checks its identity,
    // its complete inventory, the host executables and the installed bytes before any ACK call.
    async function verify(packageRoot) {
        requireLinuxX64();
        const root = await realpath(packageRoot);
        await checkContents(root);
        const raw = await readFile(path.join(root, manifestFile));
        const manifest = JSON.parse(raw.toString('utf8'));
        for (const [key, expected] of Object.entries(identity)) {
            if (manifest?.[key] !== expected) throw new Error(`Wrong ${label} package ` + key + ': expected ' + expected);
        }
        if (!Array.isArray(manifest.files) || manifest.files.length !== assets.length) {
            throw new Error(`Incomplete ${label} package manifest file inventory`);
        }
        const recorded = new Map(manifest.files.map(file => [file?.path, file]));
        for (const asset of assets) {
            const file = recorded.get(asset.path);
            if (file?.role !== asset.role) throw new Error(`Missing or invalid ${label} manifest entry: ` + asset.path);
            const measured = await inspectAsset(root, asset);
            if (measured.bytes !== file.bytes || measured.sha256 !== file.sha256) {
                throw new Error(`${label} package SHA-256 or byte length mismatch: ` + asset.path);
            }
        }
        return {root, driver: path.join(root, 'bin/ack'), interpreter: path.join(root, 'lib/ack/em_int'),
            manifestSha256: sha256(raw), manifest};
    }

    async function stage(ackRoot, destination) {
        requireLinuxX64();
        const source = await realpath(ackRoot);
        const provenance = JSON.parse(await readFile(path.join(source, 'toolchain-provenance.json'), 'utf8'));
        if (provenance.repository !== identity.repository || provenance.commit !== identity.commit ||
            !Array.isArray(provenance.platforms) || !provenance.platforms.includes(identity.target) ||
            provenance.interpreter !== 'lib/ack/em_int') {
            throw new Error(`Expected the ${label} installation from the pinned ACK revision ` + identity.commit);
        }
        const dest = path.resolve(destination);
        if (await lstat(dest).catch(error => { if (error.code !== 'ENOENT') throw error; })) {
            throw new Error(`${label} package destination already exists: ` + dest);
        }
        const parent = path.dirname(dest);
        await mkdir(parent, {recursive: true});
        const work = await mkdtemp(path.join(parent, '.' + target + '-stage-'));
        try {
            const files = [];
            for (const asset of assets) {
                const target = path.join(work, asset.path);
                const input = asset.role === 'license'
                    ? new URL('../compiler-platforms/retro/' + asset.path, import.meta.url) : path.join(source, asset.path);
                if (asset.role !== 'license' && (await realpath(input)) !== input) {
                    throw new Error('Unexpected symbolic link in ACK installation: ' + asset.path);
                }
                if (!(await lstat(input)).isFile()) throw new Error('Expected a regular ACK file: ' + asset.path);
                if (asset.role === 'tool') await access(input, constants.X_OK);
                await mkdir(path.dirname(target), {recursive: true});
                await copyFile(input, target);
                await chmod(target, asset.role === 'tool' ? 0o755 : 0o644);
                files.push(await inspectAsset(work, asset));
            }
            await writeFile(path.join(work, manifestFile), JSON.stringify({...identity, files}, null, 2) + '\n');
            await verify(work);
            await rename(work, dest);
        } finally {
            await rm(work, {recursive: true, force: true});
        }
        return verify(dest);
    }
    return {assets, verify, stage};
}

const em44 = packageFor('em44');
const em22 = packageFor('em22');
export const {assets: em44PackageAssets, verify: verifyEm44Package, stage: stageEm44Package} = em44;
export const {assets: em22PackageAssets, verify: verifyEm22Package, stage: stageEm22Package} = em22;
