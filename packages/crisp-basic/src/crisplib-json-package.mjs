// SPDX-License-Identifier: BSD-3-Clause
// The optional browser parser and its license files are qualified as one set.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const jsonInputs = Object.freeze({
    "include/crisp/types.h": "63918b3702b0502f695aa34b589bc672fec4f49d86cc4d09120a5a2f1947e214",
    "include/crisp/json.h": "1c457bf3d5699c7755836d84c9933e40f4dd0e893cfb32339ecd7e2e68dd7c1e",
    "c/core/json.c": "1eef3c95f739ca41dc86266a8222560808e37e85c718383411bbb49ebedebfea",
    "bindings/shared/json-stage.h": "016e60e95e51b40a2e9c3cb8a91b90e0cc92fc098de17d4a2bc6e725c9fd1179",
    "vendor/jsmn/jsmn.h": "fb9aa7b57e88c736d0d4faca70c181823f289183331c772672fb733a85e4f38f",
    "vendor/jsmn/LICENSE": "4675b94a50d2afe811c52785463c854f1156056632cce17cc7133939eac8ed55",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const jsonNotices = Object.freeze({
    'JSMN-LICENSE.txt': 'vendor/jsmn/LICENSE',
    'CRISPLIB-LICENSE.txt': 'LICENSE'
});
export const iniInputs = Object.freeze({
    "include/crisp/ini.h": "f2eb22c261cc2683dfd115cb1a19fe4a348f05edd33452af7f3ce6095502c3f6",
    "c/core/ini.c": "acd063fa455a39875add76b8dac2398257675c249f1f601e027106ecd043d3dd",
    "bindings/shared/ini-stage.h": "15e21106bcd33f789869ad011540a325966b5698b1627c2c3efc5279cac80b51",
    "vendor/inih/ini.c": "3fa26458b711645cbae2e1097699164785e6e297c7096b585cca2f52f22795ee",
    "vendor/inih/ini.h": "45a1e07d4f30dd8cb9729c7d2e1da5a47291e52a00fedeb8c4cebd94f457175e",
    "vendor/inih/LICENSE.txt": "9ae3b39e83e9158e44b67733baa3bb2d84e80efdcfb14a5820210a42c7abdf7f",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const iniNotices = Object.freeze({
    'INIH-LICENSE.txt': 'vendor/inih/LICENSE.txt',
    'CRISPLIB-LICENSE.txt': 'LICENSE'
});
export const q8Inputs = Object.freeze({
    "include/crisp/types.h": "63918b3702b0502f695aa34b589bc672fec4f49d86cc4d09120a5a2f1947e214",
    "include/crisp/search.h": "634046ab0b2fc7865e645d76d0c6d8139b24f3164fcb62e56d177ccce6f1da06",
    "include/crisp/q8.h": "dc9502acc684408afb74d38a08ae199c5534f767de8429b78a7a24e10f79e8fb",
    "c/core/q8.c": "a4110e59e66c667d8c79716dcd78590a4d24e2e7ad06d26f71c7db06e7693439",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const q8Notices = Object.freeze({'CRISPLIB-LICENSE.txt': 'LICENSE'});
export const base64Inputs = Object.freeze({
    "include/crisp/types.h": "63918b3702b0502f695aa34b589bc672fec4f49d86cc4d09120a5a2f1947e214",
    "include/crisp/base64.h": "4092ef825bceb764e0c00f4dc8adf7be8074f907aae8967178132a177eecaa7c",
    "c/core/base64.c": "a018a6586085c633f800e0b373f6247af21805b390a1c304edd79743fbd43dcc",
    "bindings/shared/base64-stage.h": "42253bfabae00c022446aca6b23db57ce539a95c73be7039ba43cf053b6cbf34",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const base64Notices = Object.freeze({'CRISPLIB-LICENSE.txt': 'LICENSE'});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function buildInputs(directory, qualified, label) {
    return Object.entries(qualified).map(([path, sha256]) => {
        if (digest(readFileSync(join(directory, path))) !== sha256)
            throw new Error('CrispLib ' + label + ' input differs from the qualified revision: ' + path);
        return {path, sha256};
    });
}

export const jsonBuildInputs = directory => buildInputs(directory, jsonInputs, 'JSON');
export const base64BuildInputs = directory => buildInputs(directory, base64Inputs, 'Base64');
export const q8BuildInputs = directory => buildInputs(directory, q8Inputs, 'Q8.8');
export const iniBuildInputs = directory => buildInputs(directory, iniInputs, 'INI');

function runtimeNotices(exports, inputs, directory, qualified, notices, symbol, label) {
    const optedIn = exports
        .some(entry => entry.kind === 'function' && entry.name === symbol);
    if (!optedIn && inputs === undefined) return [];
    if (!optedIn || !Array.isArray(inputs) || inputs.length !== Object.keys(qualified).length ||
        !Object.entries(qualified).every(([path, hash]) =>
            inputs.some(record => record?.path === path && record.sha256 === hash)))
        throw new Error(label + ' runtime and qualified CrispLib input receipt must match');
    return Object.entries(notices).map(([name, source]) => {
        let bytes;
        try { bytes = readFileSync(join(directory, 'licenses', name)); }
        catch (error) {
            if (error.code !== 'ENOENT') throw error;
            // Flat release assets keep licenses beside the runtime.
            bytes = readFileSync(join(directory, name));
        }
        if (digest(bytes) !== qualified[source]) throw new Error('Incorrect CrispLib notice: ' + name);
        return {name, bytes};
    });
}

export function crisplibRuntimeNotices(wasm, receipt, directory) {
    const exports = WebAssembly.Module.exports(new WebAssembly.Module(wasm));
    const notices = [
        ...runtimeNotices(exports, receipt?.crisplibBase64Inputs, directory,
            base64Inputs, base64Notices, 'crisp_base64_abi', 'Base64'),
        ...runtimeNotices(exports, receipt?.crisplibQ8Inputs, directory,
            q8Inputs, q8Notices, 'crisp_q8_abi', 'Q8.8'),
        ...runtimeNotices(exports, receipt?.crisplibJsonInputs, directory,
            jsonInputs, jsonNotices, 'crisp_json_abi', 'JSON'),
        ...runtimeNotices(exports, receipt?.crisplibIniInputs, directory,
            iniInputs, iniNotices, 'crisp_ini_abi', 'INI')
    ];
    return [...new Map(notices.map(notice => [notice.name, notice])).values()];
}
