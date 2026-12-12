#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Make a self-contained CPC trial from a verified open runtime and the
// adapted BASIC editions. The generated HTML stays outside version control.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {starterEditions} from './probe-electron-profiles.mjs';
import {cpcRecords} from './lib/electron-profile-cpc.mjs';
import {cpcListing, cpcBoot} from './lib/electron-cpc.mjs';
import {cpcRuntime} from './lib/electron-cpc-runtime.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const base64 = value => Buffer.from(value).toString('base64');
const read = name => readFile(join(project, name), 'utf8');
const json = async name => JSON.parse(await read(name));
const intro = 'packages/crisp-basic/examples/electron-starter/';

export async function cpcPage (root = process.env.CPC_RUNTIME_ROOT) {
    const {gui, roms} = await cpcRuntime(root);
    const assets = [
        'src/lib/retro-chips.js', 'static/chips/bw-chips.mjs', 'static/chips/bw-chips.wasm',
        'static/chips/LICENSE', 'static/chips/NOTICE', 'static/cpc-open/LICENSE-open-cpc-firmware',
        'static/cpc-open/LICENSE-Spleen', 'static/cpc-open/NOTICE-crispbasic-cpc.md'
    ];
    const [template, editions, com, {programs}, de, license, crispLicense, [retro, glue, wasm, ...notices]] = await Promise.all([
        read('scripts/lib/electron-cpc-page.html'), starterEditions(),
        readFile(join(project, 'overlay/scratch-gui/static/roms/bbcbasic.com')),
        json(intro + 'manifest.json'), json(intro + 'de/activities.json'), read('LICENSE'), read('packages/crisp-basic/LICENSE'),
        Promise.all(assets.map(name => readFile(join(gui, name))))
    ]);
    const files = {};
    const guide = {};
    const tokenise = source => base64(cpcRecords(com, source));
    for (const edition of editions) {
        if (process.env.CPC_VERBOSE) console.log(edition.id, edition.language);
        const {id, language} = edition;
        const key = (language + id).toUpperCase();
        const source = cpcListing(edition);
        const {summary, controls} = language === 'de' ? de[id] : programs.find(program => program.id === id);
        assert.ok(!files[key] && summary && controls, key);
        files[key] = tokenise(source);
        guide[key] = {summary, controls, source};
    }
    assert.equal(Object.keys(files).length, 38);
    const boot = {};
    for (const language of ['en', 'de']) {
        const source = cpcBoot(language + 'intro');
        boot[language] = {source, data: tokenise(source)};
    }
    const payload = {
        retro: base64(retro), glue: base64(glue), wasm: base64(wasm), files, guide, boot,
        roms: {...roms, os: base64(roms.os), basic: base64(roms.basic),
            upper: roms.upper.map(({slot, bytes}) => ({slot, bytes: base64(bytes)}))},
        notices: [
            'Brickwright • https://github.com/CrispStrobe/brickwright\n' + license,
            'CrispBASIC CPC and Electron Starter • https://github.com/CrispStrobe/crispbasic\n' + crispLicense,
            ...notices.map((notice, i) => basename(assets[i + 3]) + '\n' + notice.toString('utf8'))
        ].join('\n\n')
    };
    // BASIC string literals, artwork and attribution must never delimit a script.
    assert.equal(template.split('/*CPC_PAYLOAD*/').length, 2);
    return template.replace('/*CPC_PAYLOAD*/', () => JSON.stringify(payload).replaceAll('<', '\\u003c'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {out: {type: 'string'}}});
    if (!values.out || !/\.html$/i.test(values.out)) throw Error('Pass --out FILE.html');
    const html = await cpcPage();
    await writeFile(values.out, html);
    console.log('CrispBASIC CPC · 38 editions · ' + Buffer.byteLength(html) + ' bytes · ' + values.out);
}
