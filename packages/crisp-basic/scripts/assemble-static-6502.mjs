// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {assembleStatic6502, buildEater6502Rom, linkStatic6502} from '../src/assembler/static-6502.mjs';

const usage = `node scripts/assemble-static-6502.mjs object nmos6502|w65c02 source output.o [import...]
node scripts/assemble-static-6502.mjs link origin output.bin input.o [...]
node scripts/assemble-static-6502.mjs rom entry output.rom input.o [...]`;

async function main([action, option, ...files]) {
    if (files.length < 2) throw new Error(usage);
    if (action === 'object') {
        const [filename, output, ...imports] = files;
        const source = await readFile(filename, 'utf8');
        const object = assembleStatic6502(source, {assembler: option, filename, imports});
        await writeFile(output, object, {flag: 'wx'});
        return {output, objectBytes: object.length};
    }
    if (action !== 'rom' && action !== 'link') throw new Error(usage);
    const [output, ...inputs] = files;
    const objects = await Promise.all(inputs.map(file => readFile(file)));
    const {bytes, rom, assembler, symbols, resources} = action === 'rom'
        ? buildEater6502Rom(objects, {entry: option})
        : linkStatic6502(objects, {origin: Number(option)});
    await writeFile(output, rom ?? bytes, {flag: 'wx'});
    return {output, assembler, symbols: Object.fromEntries(symbols), resources: resources ?? {textBytes: bytes.length}};
}

try {
    console.log(JSON.stringify(await main(process.argv.slice(2))));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
