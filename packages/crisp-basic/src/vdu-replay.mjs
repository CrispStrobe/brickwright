// Original code, BSD-3-Clause. Replay uses the existing pinned SDL VDU decoder.
import {createHash} from 'node:crypto';
import {mkdtemp, realpath, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {bundle, BUNDLE_TARGETS} from './bundle.mjs';
import {hostNativeTarget} from '../scripts/native-targets.mjs';

export const MAX_VDU_REPLAY_BYTES = 16 * 1024 * 1024;
export const VDU_REPLAY_ASSET_PATH = 'crispbasic/vdu-replay.bin';
export const VDU_REPLAY_RECEIPT_PATH = 'crispbasic/vdu-replay.json';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const optionNames = new Set(['filename', 'output', 'target', 'runtimePack', 'title', 'overwrite', 'hold']);

/** A fixed binary reader, with no display reset, printed prompt or text codec.
 * An unfinished VDU command at EOF is left to the pinned renderer unchanged.
 * The optional GET keeps native windows open without echoing a byte.
 */
export function createVDUReplaySource({hold = false} = {}) {
    if (typeof hold !== 'boolean') throw new TypeError('hold must be a boolean');
    return [
        'ON ERROR QUIT ERR',
        `f%=OPENIN(@dir$+"${VDU_REPLAY_ASSET_PATH}")`,
        'IF f%=0 THEN ERROR 214,"Cannot open VDU replay asset"',
        'WHILE NOT EOF#f%',
        'VDU BGET#f%',
        'ENDWHILE',
        'CLOSE#f%',
        ...(hold ? ['key%=GET'] : []),
        'END',
        ''
    ].join('\n');
}

async function fileIdentity(path) {
    try {
        const [canonical, info] = await Promise.all([realpath(path), stat(path, {bigint: true})]);
        return {canonical, device: info.dev, inode: info.ino};
    } catch (error) {
        if (error.code === 'ENOENT') return {canonical: resolve(path)};
        throw error;
    }
}

/** Protect the original capture, including an existing symlink or hard link. */
export async function assertVDUOutputDistinct(filename, destination) {
    if (resolve(filename) === resolve(destination)) throw new Error('VDU replay output must differ from its input file');
    const [input, output] = await Promise.all([fileIdentity(filename), fileIdentity(destination)]);
    if (input.canonical === output.canonical ||
        (input.inode !== undefined && input.device === output.device && input.inode === output.inode)) {
        throw new Error('VDU replay output must differ from its input file, including symlink and hard-link aliases');
    }
}

/** Package a finite raw VDU byte capture with the full SDL renderer.
 * This is output replay, not a live compiler graphics/query or input backend.
 * The caller's Uint8Array is copied before the first asynchronous operation.
 */
export async function bundleVDU(input, options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
    for (const name of Object.keys(options)) if (!optionNames.has(name)) throw new Error(`Unsupported VDU replay option: ${name}`);
    const {
        filename = 'output.vdu', output, target = hostNativeTarget(), runtimePack,
        title = basename(filename), overwrite = false, hold = target !== 'web'
    } = options;
    if (!(input instanceof Uint8Array)) throw new TypeError('VDU replay input must be a Uint8Array or Buffer of raw bytes');
    if (typeof SharedArrayBuffer !== 'undefined' && input.buffer instanceof SharedArrayBuffer) {
        throw new TypeError('VDU replay input must not use a SharedArrayBuffer');
    }
    if (input.byteLength > MAX_VDU_REPLAY_BYTES) throw new RangeError('VDU replay input exceeds 16 MiB');
    if (typeof filename !== 'string' || !filename || filename.includes('\0')) throw new TypeError('filename must be a nonempty string without NUL');
    if (output !== undefined && (typeof output !== 'string' || !output || output.includes('\0'))) throw new TypeError('output must be a nonempty path without NUL');
    if (!BUNDLE_TARGETS.includes(target)) throw new Error(`Unsupported VDU replay target ${target}; choose ${BUNDLE_TARGETS.join(', ')}`);
    if (typeof overwrite !== 'boolean') throw new TypeError('overwrite must be a boolean');
    if (typeof hold !== 'boolean') throw new TypeError('hold must be a boolean');
    if (typeof title !== 'string' || !title || title.includes('\0')) throw new TypeError('title must be a nonempty string without NUL');
    const bytes = Buffer.from(input);
    const stem = basename(filename, extname(filename));
    const destination = resolve(output ?? join(dirname(filename), target === 'web' ? `${stem}.html` : `${stem}.viewer`));
    await assertVDUOutputDistinct(filename, destination);
    const source = createVDUReplaySource({hold});
    const replay = {
        schemaVersion: 1, kind: 'vdu-replay',
        renderer: 'Pinned full BBCSDL SDL host',
        input: {filename: basename(filename), bytes: bytes.length, sha256: digest(bytes)},
        asset: VDU_REPLAY_ASSET_PATH,
        readerSourceSha256: digest(Buffer.from(source, 'ascii')),
        hold: hold ? 'key' : 'none',
        semantics: {
            bytePreserving: true, textDecoding: false, displayResetAdded: false,
            liveStreaming: false, synchronousGraphicsQueries: false,
            programInput: false, originalTiming: false,
            incompleteCommand: 'Passed unchanged to the pinned SDL decoder; no validation or completion is added'
        }
    };
    const temporary = await mkdtemp(join(tmpdir(), 'crispbasic-vdu-replay-'));
    try {
        const asset = join(temporary, 'capture.bin'), receipt = join(temporary, 'replay.json');
        await writeFile(asset, bytes, {flag: 'wx', mode: 0o600});
        await writeFile(receipt, JSON.stringify(replay) + '\n', {flag: 'wx', mode: 0o600});
        const result = await bundle(source, {
            filename, output: destination, target, profile: 'sdl', runtimePack, title, overwrite,
            assets: [{source: asset, path: VDU_REPLAY_ASSET_PATH}, {source: receipt, path: VDU_REPLAY_RECEIPT_PATH}]
        });
        return {...result, kind: 'vdu-replay', replay};
    } finally {
        await rm(temporary, {recursive: true, force: true});
    }
}
