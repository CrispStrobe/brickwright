// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.
import createLogoc from './logoc.mjs';

async function compile({source, profile, filename}) {
    let diagnostic = '';
    const compiler = await createLogoc({noInitialRun: true, printErr: line => {
        diagnostic = `${diagnostic}${line}\n`.slice(0, 16384);
    }});
    const fs = compiler.FS;
    fs.mkdir('/job');
    fs.chdir('/job');
    fs.writeFile(filename, source);
    const output = profile === 'js' ? 'program.mjs' : 'program.c';
    const status = compiler.callMain(['--target', profile, filename, '-o', output]);
    if (status !== 0) throw new Error(diagnostic.trim() || `Logo compilation failed with status ${status}`);
    return fs.readFile(output, {encoding: 'utf8'});
}

async function run(request, reply) {
    try {
        reply({source: await compile(request)});
    } catch (error) {
        reply({error: error.message});
    }
}

if (typeof globalThis.postMessage === 'function') {
    globalThis.addEventListener('message', event => run(event.data, value => globalThis.postMessage(value)), {once: true});
} else {
    const {parentPort} = await import('node:worker_threads');
    parentPort.once('message', request => run(request, value => parentPort.postMessage(value)));
}
