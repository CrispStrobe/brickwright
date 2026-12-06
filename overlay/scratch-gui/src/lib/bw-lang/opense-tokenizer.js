// SPDX-License-Identifier: BSD-3-Clause
const assetBase = 'https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/47a3c1b39dc62170c144922eebc092089930fdf4/zmakebas-1.8.6/';
const assets = [
    ['zmakebas.mjs', 57791, '64eea2090015f0ab05171ef4b0cd58ab5ffb587d84908454c9e8d4466216062f'],
    ['zmakebas.wasm', 47725, '0a99bd03ddfb54a1e1817b8411bc547ff6c432ab00229c28355fff6c926c1880']
];

async function loadAsset ([name, size, hash], fetchAsset) {
    const response = await fetchAsset(new URL(name, assetBase), {redirect: 'error'});
    if (!response.ok) throw new Error(`OpenSE BASIC tokenizer download failed (HTTP ${response.status}).`);
    const bytes = await response.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const actual = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
    if (bytes.byteLength !== size || actual !== hash) {
        throw new Error(`OpenSE BASIC tokenizer verification failed for ${name}.`);
    }
    return bytes;
}

async function importGlue (bytes) {
    const url = URL.createObjectURL(new Blob([bytes], {type: 'text/javascript'}));
    try {
        return await import(/* webpackIgnore: true */ url);
    } finally {
        URL.revokeObjectURL(url);
    }
}

export async function tokenizeOpenSeSource (source, {fetchAsset = globalThis.fetch, loadGlue = importGlue} = {}) {
    const [glue, wasmBinary] = await Promise.all(assets.map(asset => loadAsset(asset, fetchAsset)));
    const binary = await WebAssembly.compile(wasmBinary);
    const {default: createModule} = await loadGlue(glue);
    const diagnostics = [];
    const module = await createModule({
        printErr: line => diagnostics.push(line),
        instantiateWasm(imports, receive) {
            receive(new WebAssembly.Instance(binary, imports));
        }
    });
    module.FS.writeFile('editor.bas', source.replace(/\r\n?/g, '\n'));
    const exitCode = module.callMain(['-a', '0', '-n', 'OPEN SE', '-o', 'editor.tap', 'editor.bas']);
    if (exitCode !== 0) {
        const description = diagnostics.join('\n') || 'OpenSE BASIC could not tokenize the listing.';
        const error = new Error(description);
        const line = /^line (\d+):/im.exec(description);
        if (line) error.line = Number(line[1]);
        throw error;
    }
    return module.FS.readFile('editor.tap');
}
