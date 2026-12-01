// SPDX-License-Identifier: BSD-3-Clause
import {prepareSource} from './source.mjs';
import {renderSDLWebPage} from './bundle-sdl-web-page.mjs';

const packDigest = 'b3ecbbb069a7b6347e6c8deca85a62a8bd6fc543beb9e63229fe12bbbb3aab1c';
const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    value => value.toString(16).padStart(2, '0')).join('');

const base64 = bytes => {
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 16384) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
    }
    return btoa(binary);
};

async function readAsset (path, expected) {
    const response = await fetch(new URL(path, import.meta.url));
    if (!response.ok) throw new Error(`Could not load SDL asset ${path}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if ((expected.bytes !== undefined && expected.bytes !== bytes.length) || await hash(bytes) !== expected.sha256) {
        throw new Error(`SDL asset failed verification: ${path}.`);
    }
    return bytes;
}

let loading;
export function loadSdlPack () {
    if (!loading) loading = (async () => {
        const receipt = JSON.parse(new TextDecoder().decode(await readAsset('build.json', {sha256: packDigest})));
        const files = new Map(await Promise.all(receipt.files.map(async entry => [entry.path, await readAsset(entry.path, entry)])));
        const notices = receipt.notices.map(({name, path}) => {
            const bytes = files.get(path);
            let text;
            try { text = new TextDecoder('utf-8', {fatal: true}).decode(bytes); }
            catch { text = Array.from(bytes, value => String.fromCharCode(value)).join(''); }
            return {name, text};
        });
        return {module: base64(files.get(receipt.module)), wasm: base64(files.get(receipt.wasm)), notices, receipt};
    })().catch(error => {
        loading = null;
        throw error;
    });
    return loading;
}

export async function makeStandaloneSdl (source, title) {
    const prepared = prepareSource(source, {filename: 'program.bas'});
    const bytes = Uint8Array.from(prepared.numberedSource, value => value.charCodeAt(0));
    if (bytes.length > 4 * 1024 * 1024) throw new Error('The prepared BASIC listing exceeds 4 MiB.');
    const {module, wasm, notices, receipt} = await loadSdlPack();
    return renderSDLWebPage({
        module, wasm, program: base64(bytes), resources: [],
        metadata: {
            schemaVersion: 1, format: 'crispbasic-bundle', profile: 'sdl', target: 'web', backend: receipt.backend,
            filename: 'program.bas', sourceMap: prepared.sourceMap, upstreamCommit: receipt.upstreamCommit,
            capabilities: receipt.capabilities, limitations: receipt.limitations, notices, assets: []
        }
    }, title);
}
