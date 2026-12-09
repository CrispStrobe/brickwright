// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ACK_SOURCE_LANGUAGES, ACK_PASCAL_C89_PROVIDER} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ACK_SOURCE_LANGUAGE_IDS, ACK_PASCAL_C89_PROVIDER as LIGHT_PROVIDER} from '../overlay/scratch-gui/src/lib/bw-lang/ack-ids.js';
import * as record from '../overlay/scratch-gui/src/lib/code-source-document-record.js';
import * as document from '../overlay/scratch-gui/src/lib/code-source-document.js';

const gui = new URL('../overlay/scratch-gui/src/lib/', import.meta.url);

test('the light ACK identities match the ACK route table', () => {
    assert.deepEqual([...ACK_SOURCE_LANGUAGE_IDS], Object.keys(ACK_SOURCE_LANGUAGES));
    assert.equal(LIGHT_PROVIDER, ACK_PASCAL_C89_PROVIDER);
});

test('code-source-document re-exports the record API unchanged', () => {
    for (const name of ['CODE_DOCUMENT_VERSION', 'CODE_DOCUMENT_MAX_BYTES', 'OWNED_CONSOLE_EXECUTION',
        'DOS_SOURCE_LANGUAGES', 'isDosSourceLanguage', 'CODE_DOCUMENT_LANGUAGES', 'validateCodeDocumentRecord']) {
        assert.equal(document[name], record[name], name);
    }
    const saved = document.serializeCodeDocument(document.createCodeDocument({lang: 'pascal', code: 'begin end.'}));
    assert.ok(record.validateCodeDocumentRecord(JSON.parse(saved)));
});

test('reading a project does not import the ACK routes (first-load weight)', async () => {
    const light = [['code-source-document-record.js', /from '\.\/bw-lang\/ack-ids\.js'/],
        ['bw-lang/ack-ids.js', null], ['bw-project-bundle.js', /from '\.\/code-source-document-record\.js'/]];
    for (const [file, wanted] of light) {
        const source = await readFile(new URL(file, gui), 'utf8');
        const imports = [...source.matchAll(/^import[^;]*?from '([^']+)'/gms)].map(m => m[1]);
        assert.ok(!imports.some(path => /bw-lang\/ack\.js$|\/code-source-document\.js$/.test(path)), `${file}: ${imports}`);
        if (wanted) assert.match(source, wanted);
    }
});
