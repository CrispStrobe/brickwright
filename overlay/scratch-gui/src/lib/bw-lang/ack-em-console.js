// SPDX-License-Identifier: BSD-3-Clause
export function runAckEmWorker (platform, image, {signal, onOutput, timeoutMs = 15000} = {}) {
    signal?.throwIfAborted();
    const name = platform.toUpperCase();
    const target = platform === 'emvm' ? 'ack-emvm' : 'ack-em22';
    const url = new URL(`static/${target}/worker.mjs`, document.baseURI);
    const worker = new Worker(url, {type: 'module'});
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (complete, value) => {
            if (settled) return;
            settled = true;
            worker.terminate();
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            complete(value);
        };
        const fail = reason => finish(reject, reason);
        const timer = setTimeout(() => fail(new Error(`${name} execution timed out.`)), timeoutMs);
        const abort = () => fail(signal.reason);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => fail(new Error(event.message || `${name} worker failed.`));
        worker.onmessageerror = () => fail(new Error(`${name} returned an invalid response.`));
        worker.onmessage = ({data}) => {
            if (settled) return;
            if (data?.type === 'output' && data.bytes instanceof Uint8Array) {
                try { onOutput?.(data.bytes); } catch (error) { fail(error); }
            } else if (data?.type === 'done' && Number.isInteger(data.status) && data.status >= 0 && data.status <= 255) {
                finish(resolve, data.status);
            } else {
                fail(new Error(data?.message || `Unexpected ${name} worker response.`));
            }
        };
        try {
            const copy = new Uint8Array(image);
            worker.postMessage({image: copy, platform}, [copy.buffer]);
        } catch (error) {
            fail(error);
        }
    });
}

const loadFullEmRunner = () => import(/* webpackIgnore: true */ new URL('static/ack-wasm-cpm/em.mjs',
    globalThis.document?.baseURI || globalThis.location?.href).href);

export async function runAckExternalEm (artifact, {signal, loadRunner = loadFullEmRunner} = {}) {
    signal?.throwIfAborted();
    const {createEmRunner} = await loadRunner();
    signal?.throwIfAborted();
    const runner = createEmRunner({timeoutMs: 15000});
    try {
        return await runner.run({artifact}, {signal});
    } finally {
        runner.dispose();
    }
}

/**
 * An EM source debug session on the full EM interpreter. Runs replay the image
 * to each stop (em-source-session.js); release() ends the session and the runner.
 */
export async function createAckEmDebugSession (artifact, {file, source, onChange, isAuthored, pascalDebug,
    loadRunner = loadFullEmRunner} = {}) {
    const [{createEmRunner}, {createEmSourceSession}] = await Promise.all([loadRunner(),
        import('./em-source-session.js')]);
    const runner = createEmRunner({timeoutMs: 15000});
    try {
        let run = request => runner.run(request);
        let values;
        if (pascalDebug) {
            const {makePascalDebugMap, openPascalDebugReplay} = await import(/* webpackIgnore: true */
                new URL('static/ack-wasm-cpm/pascal-debug-map.mjs',
                    globalThis.document?.baseURI || globalThis.location?.href).href);
            const {request, debugSymbols} = pascalDebug;
            // Breakpoints come from the editor, so the map only binds the source and image.
            const map = await makePascalDebugMap(request, artifact, {});
            const replay = await openPascalDebugReplay({runner, request, artifact, map, debugSymbols});
            run = ({lineStop}) => replay.run(lineStop);
            values = {
                readLocal: replay.readLocal,
                readParameter: replay.readParameter,
                scope (stop) {
                    return debugSymbols.procedures.find(({startPC, endPC}) =>
                        startPC <= stop.nextPC && stop.nextPC < endPC);
                }
            };
        }
        const session = createEmSourceSession({run, artifact, file, source, onChange, values,
            ...(isAuthored && {isAuthored})});
        return {session, release () {
            session.dispose();
            runner.dispose();
        }};
    } catch (error) {
        runner.dispose();
        throw error;
    }
}
