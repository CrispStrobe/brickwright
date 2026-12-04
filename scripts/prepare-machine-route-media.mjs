// SPDX-License-Identifier: BSD-3-Clause
// Qualification inputs only. These archives never enter the app or its build.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'acorn';

const root = fileURLToPath(new URL('..', import.meta.url));
const machineSources = 'overlay/scratch-gui/src/lib/bw-machines';
export const MACHINE_ROUTES = Object.freeze({
    'alice-pascal-machine': ['--download'],
    'amb-reader': ['freedos14', 'amb', 'revised-amb'],
    'berkeley-logo-machine': ['--download'],
    'chip8-pulse-panel-browser': [],
    'dojs-machine': ['--download'],
    'elks-basic': [],
    'floppybird-machine': [],
    'gifsicle-machine': ['--download'],
    'grafx2-machine': ['--download'],
    'gwbasic-machine': [],
    'i80386-data-disk': ['freedos14'],
    'imgedit-machine': ['--hosted'],
    'ldebug-machine': ['--download'],
    'machine-guest-downloads': ['--web'],
    'microweb-machine': ['freedos14', 'microweb'],
    'mikeos-basic': ['--hosted'],
    'mikeos-machine': ['--hosted'],
    'minix-native-cc-browser': ['minix-native-cc'],
    'msbasic-machine-paths': [],
    'opengem-machine': ['--download'],
    'pdos86-machine': ['--download'],
    'small-c-machine': [],
    'sopwith-machine': [],
    'sqlite-machine': ['--download'],
    'sudoku86-machine': ['freedos14', 'sudoku86'],
    'tinyasm-machine': ['freedos14', 'tinyasm'],
    'tpasm-machine': ['--download'],
    'uhex-machine': ['freedos14', 'uhex'],
    'wde-machine': ['--download'],
    'z80-acia-paths': [],
    'zmiy-machine': ['freedos14', 'zmiy']
});

export function routeInputs (route) {
    assert.ok(Object.hasOwn(MACHINE_ROUTES, route), `Unknown qualification route: ${route}`);
    return [...MACHINE_ROUTES[route]];
}
const mediaFilenames = new Map([
    ['revised-amb', 'revised.amb'],
    ['minix-native-cc', 'hd-64MB.img.gz']
]);
export const mediaFilename = name => mediaFilenames.get(name) || `${name}.zip`;

// Read only literal data from the actual app's const declarations. No source is
// evaluated, no private app function is executed, and no URL/hash is duplicated.
export function constantReader (source) {
    const ast = parse(source, {ecmaVersion: 'latest', sourceType: 'module'});
    const bindings = new Map();
    for (const entry of ast.body) {
        const declaration = entry.type === 'ExportNamedDeclaration' ? entry.declaration : entry;
        if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const') continue;
        for (const item of declaration.declarations) if (item.id.type === 'Identifier') {
            assert.ok(!bindings.has(item.id.name), 'Unique constant binding');
            bindings.set(item.id.name, item.init);
        }
    }
    const evaluate = (node, pending = new Set()) => {
        assert.ok(node, 'Declared constant expression required');
        if (node.type === 'Literal' && ['string', 'number', 'boolean'].includes(typeof node.value)) return node.value;
        if (node.type === 'Identifier') {
            assert.ok(!pending.has(node.name), 'Cyclic constant expression');
            return evaluate(bindings.get(node.name), new Set([...pending, node.name]));
        }
        if (node.type === 'BinaryExpression' && node.operator === '+') {
            const left = evaluate(node.left, pending), right = evaluate(node.right, pending);
            assert.equal(typeof left, 'string', 'Only string URL concatenation is admitted');
            assert.equal(typeof right, 'string', 'Only string URL concatenation is admitted');
            return left + right;
        }
        if (node.type === 'TemplateLiteral') return node.quasis.reduce((out, part, index) => {
            if (index === node.expressions.length) return out + part.value.cooked;
            const value = evaluate(node.expressions[index], pending);
            assert.equal(typeof value, 'string', 'Only constant string URL interpolation is admitted');
            return out + part.value.cooked + value;
        }, '');
        throw new Error(`Nonliteral qualification input: ${node.type}`);
    };
    return (name, ...members) => {
        let node = bindings.get(name);
        for (const member of members) {
            assert.equal(node?.type, 'ObjectExpression', `Literal object for ${name}.${member}`);
            assert.ok(node.properties.every(item => item.type === 'Property' && !item.computed &&
                item.kind === 'init' && !item.method), 'Closed literal data object required');
            const found = node.properties.filter(item => item.type === 'Property' && !item.computed &&
                item.kind === 'init' && !item.method && (item.key.name ?? item.key.value) === member);
            assert.equal(found.length, 1, `One data property ${name}.${member}`);
            node = found[0].value;
        }
        return evaluate(node);
    };
}

const appArchives = {
    amb: ['amb-dos.js', 'reader', 'ambReaderUrl'],
    gifsicle: ['gifsicle-dos.js', 'gifsicle', 'gifsicleDownload'],
    imgedit: ['imgedit-dos.js', 'imgEdit', 'imgEditDownload'],
    ldebug: ['ldebug-dos.js', 'release', 'ldebugDownload'],
    microweb: ['microweb-dos.js', 'release', 'microWebDownload'],
    'minix-native-cc': ['minix-native-cc.js', 'minixCompilerArchive'],
    sudoku86: ['sudoku86.js', 'release', 'sudoku86DownloadUrl'],
    tinyasm: ['tinyasm-dos.js', 'release', 'tinyasmDownloadUrl'],
    uhex: ['uhex-dos.js', 'release', 'uhexDownloadUrl'],
    wde: ['wde-dos.js', 'release', 'wdeDownload'],
    zmiy: ['zmiy.js', 'release', 'zmiyDownloadUrl']
};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const validPin = pin => {
    assert.equal(new URL(pin.url).protocol, 'https:', 'HTTPS media source required');
    assert.ok(Number.isSafeInteger(pin.size) && pin.size > 0 && pin.size <= 64 * 1024 * 1024,
        'Bounded original archive size required');
    assert.match(pin.sha256, /^[0-9a-f]{64}$/, 'Complete media SHA256 required');
    return pin;
};

export async function mediaPin (name, sourceRoot = root) {
    const sourceFile = appArchives[name] ? `${machineSources}/${appArchives[name][0]}` :
        name === 'mikeos' ? `${machineSources}/library-media.js` : `${machineSources}/guest-downloads.json`;
    const source = await readFile(path.join(sourceRoot, sourceFile));
    let pin;
    if (sourceFile.endsWith('.json')) {
        const declared = JSON.parse(source);
        assert.ok(Object.hasOwn(declared, name), `Unknown original media input: ${name}`);
        pin = declared[name];
    } else {
        const get = constantReader(source.toString('utf8'));
        if (name === 'mikeos') pin = {
            url: get('mikeos', 'localFloppy', 'url'),
            size: get('mikeos', 'localFloppy', 'archive', 'size'),
            sha256: get('mikeos', 'localFloppy', 'archive', 'sha256')
        };
        else {
            const [, record, url] = appArchives[name];
            pin = {url: url ? get(url) : get(record, 'url'), size: get(record, 'size'), sha256: get(record, 'sha256')};
        }
    }
    return {...validPin(pin), sourceFile, sourceSha256: digest(source)};
}

export async function acquireMedia (pin, destination, {fetchImpl = fetch} = {}) {
    validPin(pin);
    const response = await fetchImpl(pin.url, {signal: AbortSignal.timeout(120000)});
    assert.ok(response.ok && response.body, 'Original media download failed');
    const chunks = [];
    let received = 0;
    for await (const chunk of response.body) {
        received += chunk.length;
        assert.ok(received <= pin.size, 'Original media exceeds the declared size');
        chunks.push(Buffer.from(chunk));
    }
    assert.equal(received, pin.size, 'Original media length differs');
    const bytes = Buffer.concat(chunks);
    assert.equal(digest(bytes), pin.sha256, 'Original media SHA256 differs');
    await writeFile(destination, bytes, {flag: 'wx'});
    return {bytes: received, sha256: digest(bytes)};
}

// AMB1 uses a 20-byte directory entry and a 16-bit BSD checksum per member:
// https://mateusz.fr/amb/archiwum/format-20250826.txt
export const bsdSum = bytes => bytes.reduce((sum, byte) => (((sum >>> 1) | ((sum & 1) << 15)) + byte) & 65535, 0);
export function reviseAmbBook (original) {
    assert.equal(original.subarray(0, 4).toString(), 'AMB1');
    const count = original.readUInt16LE(4), headerSize = 6 + count * 20;
    assert.ok(count > 0 && headerSize <= original.length, 'Bounded AMB directory');
    const header = Buffer.from(original.subarray(0, headerSize)), payload = [];
    let offset = headerSize, changed = 0, previousEnd = headerSize;
    for (let index = 0; index < count; index++) {
        const at = 6 + index * 20;
        const name = original.subarray(at, at + 12).toString().replace(/\0.*$/, '');
        const start = original.readUInt32LE(at + 12), length = original.readUInt16LE(at + 16);
        assert.equal(start, previousEnd, 'Contiguous original AMB members');
        assert.ok(start + length <= original.length, 'Bounded original AMB member');
        let bytes = original.subarray(start, start + length);
        assert.equal(bsdSum(bytes), original.readUInt16LE(at + 18), 'Original AMB member checksum');
        previousEnd = start + length;
        if (name === 'disks.ama') {
            const text = bytes.toString('ascii'), heading = '%hFloppy Workshop\n';
            assert.equal(text.split(heading).length, 2, 'One original workshop heading');
            bytes = Buffer.from(text.replace(heading, '%hFloppy Workshop Revised\n'), 'ascii');
            changed++;
        }
        header.writeUInt32LE(offset, at + 12);
        header.writeUInt16LE(bytes.length, at + 16);
        header.writeUInt16LE(bsdSum(bytes), at + 18);
        payload.push(bytes); offset += bytes.length;
    }
    assert.equal(previousEnd, original.length, 'No unaccounted AMB bytes');
    assert.equal(changed, 1, 'One revised workshop article');
    return Buffer.concat([header, ...payload]);
}

export async function prepareMachineRouteMedia (route, directory, {sourceRoot = root, fetchImpl = fetch} = {}) {
    const inputs = routeInputs(route);
    await mkdir(directory);
    const receipt = {schema: 'brickwright.machine-route-inputs.v1', route, inputs: []};
    for (const name of inputs) {
        if (name.startsWith('--')) continue; // the unchanged gate exercises the app's pinned web downloader
        const destination = path.join(directory, mediaFilename(name));
        if (name === 'revised-amb') {
            const file = 'overlay/scratch-gui/static/roms/brickwright-manual.amb';
            const original = await readFile(path.join(sourceRoot, file));
            const source = await readFile(path.join(sourceRoot, machineSources, 'amb-dos.js'), 'utf8');
            assert.equal(digest(original), constantReader(source)('starterBook', 'sha256'), 'Original app book pin');
            const changed = reviseAmbBook(original);
            await writeFile(destination, changed, {flag: 'wx'});
            receipt.inputs.push({name, sourceFile: file, sourceSha256: digest(original), bytes: changed.length,
                sha256: digest(changed), change: 'Only the disks.ama heading, length and BSD checksum are rebuilt'});
        } else {
            const pin = await mediaPin(name, sourceRoot);
            receipt.inputs.push({name, ...pin, ...await acquireMedia(pin, destination, {fetchImpl})});
        }
    }
    return receipt;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    assert.equal(process.argv.length, 4, 'Pass one exact route and a fresh output directory');
    console.log(JSON.stringify(await prepareMachineRouteMedia(process.argv[2], path.resolve(process.argv[3])), null, 2));
}
