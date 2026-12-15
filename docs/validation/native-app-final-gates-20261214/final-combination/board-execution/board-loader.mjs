import {createRequire} from 'node:module';
import {resolve as resolvePath} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';

if (!process.env.BW_BOARD_SOURCE) throw new Error('BW_BOARD_SOURCE is required');
const board = createRequire(pathToFileURL(resolvePath(process.env.BW_BOARD_SOURCE, 'package.json')));

export function resolve(specifier, context, nextResolve) {
    if (specifier === 'bw-board' || specifier.startsWith('bw-board/')) {
        return {url: pathToFileURL(board.resolve(specifier)).href, shortCircuit: true};
    }
    return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
    const factory = pathToFileURL(resolvePath(process.env.BW_BOARD_SOURCE, 'src/debug-target-factory.js')).href;
    if (process.env.BW_FACTORY_CONTROL && url === factory) {
        return {format: 'module', source: await readFile(process.env.BW_FACTORY_CONTROL, 'utf8'), shortCircuit: true};
    }
    const adapter = pathToFileURL(resolvePath(process.env.BW_BOARD_SOURCE, 'src/labwired-adapter.js')).href;
    if (process.env.BW_ADAPTER_CONTROL && url === adapter) {
        return {format: 'module', source: await readFile(process.env.BW_ADAPTER_CONTROL, 'utf8'), shortCircuit: true};
    }
    return nextLoad(url, context);
}
