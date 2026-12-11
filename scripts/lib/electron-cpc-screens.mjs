// SPDX-License-Identifier: BSD-3-Clause
// Keep the capture independent of Chromium's font, scaling and GPU.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {crc32, deflateSync} from 'node:zlib';

function word (value) {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return bytes;
}

function chunk (name, bytes) {
    const payload = Buffer.concat([Buffer.from(name), bytes]);
    return Buffer.concat([word(bytes.length), payload, word(crc32(payload))]);
}

// 8-bit RGBA, filter zero. Double scanlines to match the CPC display
// aspect used in retro-chips. Do not stretch the image horizontally.
export function screenPng ({width, height, pixels}) {
    const stride = width * 4;
    assert.equal(pixels.length, stride * height);
    const header = Buffer.concat([word(width), word(height * 2), Buffer.from([8, 6, 0, 0, 0])]);
    const scanlines = Buffer.alloc((stride + 1) * height * 2);
    for (let y = 0; y < height * 2; y++) {
        const start = (y >> 1) * stride;
        scanlines.set(pixels.subarray(start, start + stride), y * (stride + 1) + 1);
    }
    return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
        chunk('IDAT', deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))]);
}

export async function saveScreens (directory, captures) {
    await mkdir(directory, {recursive: true});
    const rows = [];
    for (const {id, language, frame} of captures) {
        assert.match(id, /^[a-z]+$/);
        assert.match(language, /^(en|de)$/);
        const label = id.toUpperCase() + ' · ' + language.toUpperCase();
        const file = id + '-' + language + '.png';
        await writeFile(join(directory, file), screenPng(frame));
        rows.push('<figure><figcaption>' + label + '</figcaption><a href="' + file +
            '"><img alt="' + label + '" src="' + file + '"></a></figure>');
    }
    await writeFile(join(directory, 'index.html'), [
        '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
        '<title>Electron Starter · CPC 6128</title><style>',
        'body{color:#172938;background:#f2f5f7;margin:2vw;font:1rem system-ui}main{display:grid;gap:2vw;grid-template-columns:1fr 1fr}',
        'figure{margin:0}figcaption{margin:0 0 .4rem;font-weight:bold}img{width:100%;image-rendering:pixelated}',
        '@media(max-width:800px){main{grid-template-columns:1fr}}</style>',
        '<h1>Electron Starter · CPC 6128</h1><p>Each frame follows a localized action. Open an image for the full display.</p>',
        '<main>', ...rows, '</main></html>\n'
    ].join('\n'));
}
