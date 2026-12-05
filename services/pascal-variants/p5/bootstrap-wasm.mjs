// SPDX-License-Identifier: BSD-3-Clause
// Build-time only. The native reference invokes ACK with its default optimization.
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [host, source, output] = process.argv.slice(2);
const base = pathToFileURL(path.resolve(host) + path.sep);
const runtime = await readFile(new URL('runtime.mjs', base), 'utf8');
// The published browser compiler always adds -O0 or -O1. For this bootstrap,
// omit that explicit switch, as in build.py's native invocation. The private
// copy lives in the verified archive's temporary directory, outside the app.
const explicitOptimization = "'-m' + target, '-O' + request.optimize,";
if (runtime.split(explicitOptimization).length !== 2) throw new Error('Unexpected pinned ACK driver arguments');
const moduleURL = new URL('bootstrap-runtime.mjs', base);
await writeFile(moduleURL, runtime.replace(explicitOptimization, "'-m' + target,"));
const {runCompilation} = await import(moduleURL.href);
const result = await runCompilation(base, {
    target: 'em44', language: 'pascal', optimize: 0, files: {[source]: await readFile(source)},
    entrypoints: [source], output: 'bootstrap.out'
});
await writeFile(output, result.artifact);
