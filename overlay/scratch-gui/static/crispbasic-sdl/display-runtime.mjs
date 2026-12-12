// SPDX-License-Identifier: BSD-3-Clause
import {loadSdlPack} from './program.mjs';

export async function loadDisplayRuntime () {
    const {wasm, receipt} = await loadSdlPack();
    const scriptURL = new URL(receipt.module, import.meta.url).href;
    const {sha256} = receipt.files.find(file => file.path === receipt.module);
    const script = document.createElement('script');
    script.src = scriptURL;
    script.integrity = 'sha256-' + btoa(String.fromCharCode(...sha256.match(/../g).map(byte => parseInt(byte, 16))));
    await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => reject(new Error('Could not load the verified SDL runtime.'));
        document.head.append(script);
    });
    return {
        createModule: globalThis.createCrispBasicSDL,
        mainScriptUrlOrBlob: scriptURL,
        wasmBinary: Uint8Array.from(atob(wasm), char => char.charCodeAt(0))
    };
}
