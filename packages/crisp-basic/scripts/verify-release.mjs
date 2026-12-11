#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Source-package inventory gate for CrispBASIC package cuts (Priority 11).
// This does not qualify hosted execution, built release assets or signatures.
import {execFileSync} from 'node:child_process';
import {access, mkdtemp, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const DEFAULT_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const REQUIRED_DOCS = ['LICENSE', 'THIRD-PARTY-NOTICES.md', 'README.md', 'COMPILER.md', 'PLATFORM-SUPPORT.md'];
const REQUIRED_TARBALL_ENTRIES = [
    'package.json',
    'LICENSE',
    'THIRD-PARTY-NOTICES.md',
    'README.md',
    'index.mjs',
    'browser.mjs',
    'bin/crispbasic.mjs',
    'src/capabilities.mjs',
    'src/compiler/index.mjs'
];
const FORBIDDEN_PATH_PARTS = new Set(['.build', '.git', 'node_modules']);

async function fileExists(p) {
    try {
        const info = await stat(p);
        return info.isFile() && info.size > 0;
    } catch {
        return false;
    }
}

function validVersion(value) {
    if (typeof value !== 'string') return false;
    const match = SEMVER_RE.exec(value);
    return !!match && (!match[4] || match[4].split('.').every(part => !/^\d+$/.test(part) || !/^0\d/.test(part)));
}

// npm's Windows entrypoint is a .cmd wrapper, which execFile cannot execute
// directly. Invoke its JavaScript CLI with Node instead of introducing a shell.
export async function resolveNpmCommand(args, {
    platform = process.platform,
    execPath = process.execPath,
    env = process.env,
    isFile = fileExists
} = {}) {
    if (platform !== 'win32') return {executable: 'npm', args};
    const environment = name => env[Object.keys(env).find(key => key.toLowerCase() === name.toLowerCase())];
    const directories = [path.win32.dirname(execPath), ...(environment('PATH') || '').split(';')]
        .filter(Boolean).map(dir => dir.replace(/^"(.*)"$/, '$1'));
    const candidates = [environment('npm_execpath'),
        ...directories.map(dir => path.win32.join(dir, 'node_modules', 'npm', 'bin', 'npm-cli.js'))];
    for (const candidate of candidates) {
        if (typeof candidate === 'string' && path.win32.isAbsolute(candidate) &&
            path.win32.basename(candidate).toLowerCase() === 'npm-cli.js' && await isFile(candidate))
            return {executable: execPath, args: [candidate, ...args]};
    }
    throw new Error('npm-cli.js is unavailable; install npm beside Node or set npm_execpath to its JavaScript CLI');
}

function collectExportTargets(value, errors, out = [], root = true) {
    if (typeof value === 'string') {
        out.push(value);
    } else if (Array.isArray(value)) {
        for (const target of value) collectExportTargets(target, errors, out, false);
    } else if (value && typeof value === 'object') {
        const keys = Object.keys(value);
        const subpaths = keys.filter(key => key.startsWith('.'));
        if (root && subpaths.length && subpaths.length !== keys.length)
            errors.push('package.json exports cannot mix subpath and condition keys');
        if (!root && subpaths.length)
            errors.push('package.json exports cannot contain nested subpath maps');
        const subpathMap = root && subpaths.length === keys.length && keys.length > 0;
        for (const key of keys) {
            if (subpathMap) {
                if (key !== '.' && !key.startsWith('./'))
                    errors.push(`package.json export subpath must be . or start with ./ : ${key}`);
            } else {
                // Canonical numeric property names reorder condition objects;
                // Node rejects them rather than applying insertion precedence.
                const numeric = Number(key);
                if (String(numeric) === key && numeric >= 0 && numeric < 0xffffffff)
                    errors.push(`package.json exports cannot use numeric condition keys: ${key}`);
            }
            collectExportTargets(value[key], errors, out, false);
        }
    } else if (value !== null && value !== undefined) {
        out.push(value); // Report invalid targets instead of silently ignoring them.
    }
    return out;
}

function packagePath(value) {
    if (typeof value !== 'string' || !value || value.includes('\0') || /[\\:*?]/.test(value)) return null;
    const clean = value.replace(/^\.\//, '');
    if (clean.split('/').some(part => !part || part === '.' || part === '..')) return null;
    return clean;
}

function forbiddenPackagePath(value) {
    return value.split('/').some(part => FORBIDDEN_PATH_PARTS.has(part) || part === '.env' || part.startsWith('.env.'));
}

function gitStatus(root) {
    return execFileSync('git', ['-C', root, 'status', '--porcelain=v1', '--untracked-files=all'],
        {encoding: 'utf8', timeout: 10000, stdio: ['ignore', 'pipe', 'pipe']}).trim();
}

export async function verifyRelease({
    root = DEFAULT_ROOT,
    expectedVersion = null,
    requireCleanGit = false,
    requireChangelog = false
} = {}) {
    const errors = [];
    const pkgPath = path.join(root, 'package.json');
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));

    if (!pkg.name || typeof pkg.name !== 'string') errors.push('package.json missing valid name');
    if (!validVersion(pkg.version)) errors.push(`package.json invalid semver version: ${pkg.version}`);
    if (expectedVersion !== null && !validVersion(expectedVersion))
        errors.push(`invalid expected semver version: ${expectedVersion}`);
    if (expectedVersion !== null && pkg.version !== expectedVersion)
        errors.push(`package.json version ${pkg.version} does not match expected ${expectedVersion}`);
    if (pkg.license !== 'BSD-3-Clause') errors.push(`expected license BSD-3-Clause, got ${pkg.license}`);

    const referencedPaths = new Set();
    if (pkg.main !== undefined) referencedPaths.add(pkg.main);
    if (typeof pkg.bin === 'string') referencedPaths.add(pkg.bin);
    else if (pkg.bin && typeof pkg.bin === 'object') {
        for (const v of Object.values(pkg.bin)) referencedPaths.add(v);
    } else if (pkg.bin !== undefined) referencedPaths.add(pkg.bin);
    for (const target of collectExportTargets(pkg.exports, errors)) {
        if (typeof target === 'string' && !target.startsWith('./'))
            errors.push(`package.json export target must start with ./ : ${target}`);
        if (typeof target === 'string' && /[%#]/.test(target))
            errors.push(`package.json export target must be a literal filename without percent or hash characters: ${target}`);
        referencedPaths.add(target);
    }

    const requiredEntries = new Set([...REQUIRED_TARBALL_ENTRIES, ...REQUIRED_DOCS]);
    for (const rel of referencedPaths) {
        const clean = packagePath(rel);
        if (!clean) {
            errors.push(`package.json referenced path must be a literal package-relative file: ${JSON.stringify(rel)}`);
            continue;
        }
        requiredEntries.add(clean);
        if (!(await fileExists(path.join(root, clean))))
            errors.push(`package.json referenced file missing or empty: ${rel}`);
    }

    for (const doc of REQUIRED_DOCS) {
        if (!(await fileExists(path.join(root, doc))))
            errors.push(`required release document missing or empty: ${doc}`);
    }

    let changelogPresent = false;
    const changelogPath = path.join(root, 'CHANGELOG.md');
    try {
        await access(changelogPath);
        changelogPresent = true;
        requiredEntries.add('CHANGELOG.md');
        const changelog = await readFile(changelogPath, 'utf8');
        if (!changelog.trim()) errors.push('CHANGELOG.md is empty');
        const releaseVersion = expectedVersion ?? (requireChangelog ? pkg.version : null);
        if (releaseVersion !== null && !changelog.split(/\r?\n/).some(line =>
            /^##[ \t]+\[([^\]]+)\](?:[ \t]+.*)?$/.exec(line)?.[1] === releaseVersion))
            errors.push(`CHANGELOG.md missing release section for [${releaseVersion}]`);
    } catch {
        if (requireChangelog) errors.push('CHANGELOG.md is required for release cuts');
    }

    let gitClean = null;
    if (requireCleanGit) {
        try {
            const status = gitStatus(root);
            gitClean = status.length === 0;
            if (!gitClean) errors.push(`git working tree is dirty:\n${status}`);
        } catch (error) {
            gitClean = false;
            errors.push(`cannot verify clean git working tree: ${error.message}`);
        }
    }

    const cacheDir = await mkdtemp(path.join(tmpdir(), 'crispbasic-npm-cache-'));
    let packInfo = null;
    try {
        // npm 10's pacote directory packer runs prepare despite ignore-scripts.
        // Keep the actual package inventory, but make any attempted lifecycle
        // shell an inert Node process. npm applies node-options to children
        // after its own startup; the CommonJS preload exits before Node can
        // interpret the hook supplied as the shell's -c argument. No package
        // metadata or source files need to be rewritten for this guard.
        const lifecycleGuard = path.join(cacheDir, 'disable-lifecycle.cjs');
        await writeFile(lifecycleGuard, 'process.exit(0);\n');
        const command = await resolveNpmCommand(['pack', '--dry-run', '--json', '--ignore-scripts',
            '--foreground-scripts=false', '--script-shell', process.execPath,
            '--node-options', `--require=${JSON.stringify(lifecycleGuard)}`, '--cache', cacheDir]);
        const raw = execFileSync(command.executable, command.args, {
            cwd: root,
            encoding: 'utf8',
            timeout: 60000,
            maxBuffer: 8 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'pipe']
        });
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length !== 1 || !Array.isArray(parsed[0]?.files))
            throw new Error('npm returned an invalid package inventory');
        const entry = parsed[0];
        if (entry.name !== pkg.name || entry.version !== pkg.version)
            errors.push('npm package inventory metadata differs from package.json');
        if (entry.files.some(file => !packagePath(file.path) || !Number.isSafeInteger(file.size) || file.size < 0))
            throw new Error('npm returned an invalid file entry');
        const files = entry.files.map(f => f.path);
        const fileSet = new Set(files);
        if (fileSet.size !== files.length) errors.push('npm package inventory contains duplicate paths');
        for (const req of requiredEntries) {
            if (!fileSet.has(req)) errors.push(`npm pack tarball missing required entry: ${req}`);
            else if (!entry.files.find(file => file.path === req).size)
                errors.push(`npm pack tarball required entry is empty: ${req}`);
        }
        for (const f of files) {
            if (forbiddenPackagePath(f)) errors.push(`npm pack tarball includes forbidden path: ${f}`);
        }
        packInfo = {
            filename: entry?.filename ?? null,
            entryCount: files.length,
            size: entry?.size ?? null,
            unpackedSize: entry?.unpackedSize ?? null
        };
    } catch (err) {
        errors.push(`npm pack --dry-run failed: ${err.message}`);
    } finally {
        await rm(cacheDir, {recursive: true, force: true});
    }
    if (requireCleanGit && gitClean) {
        try {
            const status = gitStatus(root);
            gitClean = status.length === 0;
            if (!gitClean) errors.push(`git working tree became dirty during verification:\n${status}`);
        } catch (error) {
            gitClean = false;
            errors.push(`cannot recheck clean git working tree: ${error.message}`);
        }
    }

    return {
        schemaVersion: 1,
        scope: 'source-package-inventory',
        lifecycleScripts: 'disabled',
        status: errors.length === 0 ? 'passed' : 'failed',
        name: pkg.name,
        version: pkg.version,
        license: pkg.license,
        changelogPresent,
        gitClean,
        pack: packInfo,
        errors
    };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    let report;
    try {
        const {values} = parseArgs({options: {json: {type: 'boolean'}, version: {type: 'string'},
            'require-clean-git': {type: 'boolean'}, 'require-changelog': {type: 'boolean'}},
        strict: true, allowPositionals: false});
        if (values.version !== undefined && !validVersion(values.version))
            throw new Error(`invalid expected semver version: ${values.version}`);
        report = await verifyRelease({expectedVersion: values.version ?? null,
            requireCleanGit: values['require-clean-git'] ?? false,
            requireChangelog: values['require-changelog'] ?? false});
    } catch (error) {
        report = {schemaVersion: 1, scope: 'source-package-inventory', status: 'failed', errors: [error.message]};
    }
    if (process.argv.slice(2).includes('--json')) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    else if (report.status === 'passed')
        process.stdout.write(`Source-package inventory PASSED: ${report.name}@${report.version} (${report.pack?.entryCount ?? 0} files)\n`);
    else process.stderr.write(`Source-package inventory FAILED:\n- ${report.errors.join('\n- ')}\n`);
    if (report.status !== 'passed') process.exitCode = 1;
}
