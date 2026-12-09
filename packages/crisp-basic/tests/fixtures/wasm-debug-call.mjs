// SPDX-License-Identifier: BSD-3-Clause
import {createCompiledWasmSession} from '../../src/compiled-wasm-session.mjs';

export const source = [
    '10 n%%=9007199254740993',
    '15 arg%%=17',
    '20 PROCadd(n%%)',
    '30 PRINT ;n%%-9007199254740993',
    '40 END',
    '50 DEF PROCadd(arg%%)',
    '60 LOCAL n%%',
    '70 n%%=arg%%+2',
    '80 PRINT ;n%%-9007199254740993',
    '90 ENDPROC'
].join('\n') + '\n';

// Run the same public API in Node and in a browser. Inspect the local at
// line 80, step out, then inspect the restored caller binding at line 30.
export async function exerciseDebugger(wasm) {
    const session = createCompiledWasmSession({timeoutMs: 10000});
    const stops = [], snapshots = [];
    let lastLine;
    try {
        const result = await session.run(wasm, {async onDebug(event) {
            if (event.event === 'variables') {
                snapshots.push(event.variables);
                return lastLine === 80 ? 'stepOut' : 'continue';
            }
            stops.push([event.reason, event.line, event.basicLine, event.depth]);
            lastLine = event.basicLine;
            if (lastLine === 80 || lastLine === 30) return 'inspect';
            return lastLine === 60 ? 'next' : 'step';
        }});

        const breakpoints = [];
        const breakpointRun = await session.run(wasm, {async onDebug(event) {
            breakpoints.push([event.reason, event.line, event.basicLine, event.depth]);
            if (event.reason === 'entry')
                return {command: 'continue', lineKind: 'basic', breakpoints: [70]};
            if (event.basicLine === 70)
                return {command: 'stepOut', breakpoints: [9, 5]};
            return {command: 'continue', breakpoints: []};
        }});

        let callbackAborted = false;
        const cancelStops = [];
        const cancelled = await session.run(wasm, {onDebug(event, {signal}) {
            cancelStops.push(event.reason);
            if (event.reason === 'entry') return {command: 'continue', breakpoints: [7]};
            signal.addEventListener('abort', () => { callbackAborted = true; }, {once: true});
            session.cancel();
            return new Promise(() => {});
        }}).then(() => null, error => error.code);

        const restart = [];
        const fresh = await session.run(wasm, {onDebug(event) {
            if (event.event === 'variables') {
                restart.push(event.variables);
                return 'step';
            }
            restart.push([event.reason, event.basicLine, event.depth]);
            if (event.basicLine === 10) return 'inspect';
            if (event.basicLine === 15) return 'step';
            if (event.basicLine === 20) return 'next';
            return 'continue';
        }});
        return {stops, snapshots, stdout: Array.from(result.stdout), stderr: Array.from(result.stderr),
            exitCode: result.exitCode, breakpoints, breakpointText: breakpointRun.text, cancelStops,
            cancelled, callbackAborted, restart, freshText: fresh.text, state: session.state};
    } finally {
        await session.dispose();
    }
}
