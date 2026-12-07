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
export const crc8Inputs = Object.freeze({
    "include/crisp/crc8.h": "6fb235c646dd8b4bf1fc63fc09b204667d62bf81f67ca2044788d0e9605d84bc",
    "c/core/crc8.c": "71504e0a77976c5e64bd075998ebb7cc791a4771bf5d98679367da77ccbdb9a1",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const crc8Notices = Object.freeze({'CRISPLIB-LICENSE.txt': 'LICENSE'});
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
export const base64EncodeInputs = Object.freeze({
    "include/crisp/types.h": "63918b3702b0502f695aa34b589bc672fec4f49d86cc4d09120a5a2f1947e214",
    "include/crisp/base64_encode.h": "c7cbde44046354f54acc7713c187a64757b8fdc51799034d2e832206820c5ba5",
    "c/core/base64_encode.c": "c721fe46fd2a38e7dad34710e18750e81fb677ab85a473c25ad5a8caf6c9f8d0",
    "bindings/shared/base64_encode-stage.h": "ee66332d2961cf85d7dea0a2ab4412317e9c8b3327b14b6a4829dfdafdc90b84",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const hexEncodeInputs = Object.freeze({
    "include/crisp/types.h": "63918b3702b0502f695aa34b589bc672fec4f49d86cc4d09120a5a2f1947e214",
    "include/crisp/hex_encode.h": "47ea53bc1fa5db7c99008c770a1b0f45733cb82cc33c04305d5afc1080ea2516",
    "c/core/hex_encode.c": "5f013ee4d84069eb8360bbfc01ee0d98d7f481251cc8cecc23613de60e84db88",
    "bindings/shared/hex_encode-stage.h": "cd81cc398f8b94a33691613d52935c9349c2f47d2cbfcd11ad4bce86df83bcf0",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const calendarInputs = Object.freeze({
    "include/crisp/types.h": "63918b3702b0502f695aa34b589bc672fec4f49d86cc4d09120a5a2f1947e214",
    "include/crisp/calendar.h": "e9fe3ef79137768e58226b66c5aa616c7a649942164ed7b1a2ac65335af0a993",
    "c/core/calendar.c": "9c2698572c84956ee21ddb02773c873ea2f58401bf067850ab8498cfa380b8fb",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
const calendarHeader = 'include/crisp/calendar.h';
const dateValidationInputs = Object.freeze({
    ...calendarInputs,
    [calendarHeader]: '2da82c338470ca4976b30dbdad967ca30f12768597b90e9b179809f55be91b68',
    'c/core/calendar.c': '1188facb3fbc446f1ab4491b18bc2b4f0cde34a18ff93d065be8f80d735cb178'
});
export const hasDateValidation = records =>
    records.some(record => record.path === calendarHeader && record.sha256 === dateValidationInputs[calendarHeader]);
export const calendarNotices = Object.freeze({'CRISPLIB-LICENSE.txt': 'LICENSE'});
export const gcdInputs = Object.freeze({
    "include/crisp/gcd.h": "15565ec08a1d1e39cbf58d2344691fab0a36fc0fff33bacb5bcb33d41f4c71e3",
    "c/core/gcd.c": "7be725089aef4da0037a1cb33a1602703fc4bf2d85fed8b13eb84b6b6af44e11",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const gcdNotices = Object.freeze({'CRISPLIB-LICENSE.txt': 'LICENSE'});
export const ceildivInputs = Object.freeze({
    "include/crisp/ceildiv.h": "e82d13ae1b9e0af3048e261a07c3dcced14649bd7ca461a4983c072dfd854dad",
    "c/core/ceildiv.c": "486808e75225777b2378adb770fe222d10a87322398aff6cb2e81a1a6624165e",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const ceildivNotices = gcdNotices;
export const popcount16Inputs = Object.freeze({
    "include/crisp/popcount16.h": "b6d9c3befef8a183d4f3857a7ef581fd1bafe11402dce2d1ecf32a033251c79b",
    "c/core/popcount16.c": "7e739e62d159052ab522d7b79fb333c13c5f4dcbde4d5de2413eadf7d5a6a763",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const popcount16Notices = gcdNotices;
export const isqrtInputs = Object.freeze({
    "include/crisp/isqrt.h": "205ca1752455cb3deceb7b65c81cb28d6401952230ce96b33f12071a71faae8d",
    "c/core/isqrt.c": "7bfa15d26aefc1262ff44ace27025ab60b36180cea1bf44af1bbdfb68acab6e6",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const isqrtNotices = gcdNotices;
export const bcdDecodeInputs = Object.freeze({
    "include/crisp/bcd_decode.h": "d98ec4cc6e39f69d83c1e3425459943348d1565ffa16ef7adb4db6ad5613c28e",
    "c/core/bcd_decode.c": "e78f1d83d590155b570afe432456caf958d22e47bbf25d0d4b539a61cd25dc72",
    "LICENSE": "bddd7c54c915cd4bf69a13658cc866ae8c913178ce2d807acb53fa1538835e14"
});
export const bcdDecodeNotices = gcdNotices;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function buildInputs(directory, qualified, label) {
    return Object.entries(qualified).map(([path, sha256]) => {
        if (digest(readFileSync(join(directory, path))) !== sha256)
            throw new Error('CrispLib ' + label + ' input differs from the qualified revision: ' + path);
        return {path, sha256};
    });
}

export function calendarBuildInputs(directory) {
    const header = digest(readFileSync(join(directory, calendarHeader)));
    const qualified = header === dateValidationInputs[calendarHeader] ? dateValidationInputs : calendarInputs;
    return buildInputs(directory, qualified, 'calendar');
}
export const ceildivBuildInputs = directory => buildInputs(directory, ceildivInputs, 'ceildiv');
export const gcdBuildInputs = directory => buildInputs(directory, gcdInputs, 'gcd');
export const popcount16BuildInputs = directory => buildInputs(directory, popcount16Inputs, 'popcount16');
export const isqrtBuildInputs = directory => buildInputs(directory, isqrtInputs, 'isqrt');
export const bcdDecodeBuildInputs = directory => buildInputs(directory, bcdDecodeInputs, 'bcd_decode');
export const jsonBuildInputs = directory => buildInputs(directory, jsonInputs, 'JSON');
export const base64EncodeNotices = base64Notices;
export const hexEncodeNotices = base64Notices;
export const base64EncodeBuildInputs = directory => buildInputs(directory, base64EncodeInputs, 'Base64 encoder');
export const hexEncodeBuildInputs = directory => buildInputs(directory, hexEncodeInputs, 'hexadecimal encoder');
export const base64BuildInputs = directory => buildInputs(directory, base64Inputs, 'Base64');
export const crc8BuildInputs = directory => buildInputs(directory, crc8Inputs, 'CRC-8/SMBUS');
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
        ...runtimeNotices(exports, receipt?.crisplibBase64EncodeInputs, directory,
            base64EncodeInputs, base64EncodeNotices, 'crisp_base64_encode_abi', 'Base64 encoder'),
        ...runtimeNotices(exports, receipt?.crisplibHexEncodeInputs, directory,
            hexEncodeInputs, hexEncodeNotices, 'crisp_hex_encode_abi', 'hexadecimal encoder'),
        ...runtimeNotices(exports, receipt?.crisplibCalendarInputs, directory,
            exports.some(entry => entry.kind === 'function' && entry.name === 'crisp_date_valid_abi')
                ? dateValidationInputs : calendarInputs,
            calendarNotices, 'crisp_calendar_abi', 'calendar'),
        ...runtimeNotices(exports, receipt?.crisplibPopcount16Inputs, directory,
            popcount16Inputs, popcount16Notices, 'crisp_popcount16_abi', 'popcount16'),
        ...runtimeNotices(exports, receipt?.crisplibIsqrtInputs, directory,
            isqrtInputs, isqrtNotices, 'crisp_isqrt_abi', 'isqrt'),
        ...runtimeNotices(exports, receipt?.crisplibBcdDecodeInputs, directory,
            bcdDecodeInputs, bcdDecodeNotices, 'crisp_bcd_decode_abi', 'bcd_decode'),
        ...runtimeNotices(exports, receipt?.crisplibCeildivInputs, directory,
            ceildivInputs, ceildivNotices, 'crisp_ceildiv_abi', 'ceildiv'),
        ...runtimeNotices(exports, receipt?.crisplibGcdInputs, directory,
            gcdInputs, gcdNotices, 'crisp_gcd_abi', 'gcd'),
        ...runtimeNotices(exports, receipt?.crisplibBase64Inputs, directory,
            base64Inputs, base64Notices, 'crisp_base64_abi', 'Base64'),
        ...runtimeNotices(exports, receipt?.crisplibCRC8Inputs, directory,
            crc8Inputs, crc8Notices, 'crisp_crc8_abi', 'CRC-8/SMBUS'),
        ...runtimeNotices(exports, receipt?.crisplibQ8Inputs, directory,
            q8Inputs, q8Notices, 'crisp_q8_abi', 'Q8.8'),
        ...runtimeNotices(exports, receipt?.crisplibJsonInputs, directory,
            jsonInputs, jsonNotices, 'crisp_json_abi', 'JSON'),
        ...runtimeNotices(exports, receipt?.crisplibIniInputs, directory,
            iniInputs, iniNotices, 'crisp_ini_abi', 'INI')
    ];
    return [...new Map(notices.map(notice => [notice.name, notice])).values()];
}
