#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {link, readFile, unlink, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {auditLinuxDeployment, LinuxDeploymentError} from './lib/native-app-elf-dependencies.mjs';

const usage = 'Usage: node scripts/native-app-linux-audit.mjs --root PACKAGE --program RELATIVE_ELF --sysroot TARGET_ROOT --policy POLICY.json [--out NEW_REPORT.json]';

export async function linuxDeploymentAuditCli (args) {
    const options = {};
    for (let index = 0; index < args.length; index += 2) {
        const key = args[index];
        if (!['--root', '--program', '--sysroot', '--policy', '--out'].includes(key) ||
            key in options || !args[index + 1] || args[index + 1].startsWith('--')) {
            throw new LinuxDeploymentError('usage', usage);
        }
        options[key] = args[index + 1];
    }
    if (!['--root', '--program', '--sysroot', '--policy'].every(key => key in options)) {
        throw new LinuxDeploymentError('usage', usage);
    }
    let policy;
    try { policy = JSON.parse(await readFile(options['--policy'], 'utf8')); }
    catch { throw new LinuxDeploymentError('invalid-policy', 'Cannot read a JSON deployment policy.'); }
    const report = await auditLinuxDeployment({root: options['--root'], program: options['--program'],
        sysroot: options['--sysroot'], policy});
    const output = JSON.stringify(report, null, 2) + '\n';
    if (options['--out']) {
        const destination = resolve(options['--out']);
        const temporary = join(dirname(destination), `.native-linux-audit-${randomUUID()}.tmp`);
        try {
            await writeFile(temporary, output, {flag: 'wx', mode: 0o600});
            // Same-directory hard-link publication is atomic and never replaces
            // an existing report, even when another publisher wins the race.
            await link(temporary, destination);
        } catch (error) {
            throw new LinuxDeploymentError(error.code === 'EEXIST' ? 'output-exists' : 'output-write',
                error.code === 'EEXIST' ? 'The output report already exists; choose a new path.' : 'Cannot publish the output report.');
        } finally { await unlink(temporary).catch(() => {}); }
    }
    return {report, output, exitCode: report.status === 'passed' ? 0 : 2};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const result = await linuxDeploymentAuditCli(process.argv.slice(2));
        process.stdout.write(result.output);
        process.exitCode = result.exitCode;
    } catch (error) {
        process.stdout.write(JSON.stringify({version: 1, status: 'failed', executed: false,
            diagnostics: [{code: error.code || 'audit-error', message: error.message}]}, null, 2) + '\n');
        process.exitCode = 2;
    }
}
