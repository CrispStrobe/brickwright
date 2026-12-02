// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {verifyAckPackage} from '../../scripts/package-ack-wasm.mjs';

const candidate = process.env.BW_ACK_WASM_PACKAGE;
const candidateRevision = process.env.BW_ACK_WASM_REVISION;
assert.equal(Boolean(candidate), Boolean(candidateRevision),
    'Set BW_ACK_WASM_PACKAGE and BW_ACK_WASM_REVISION together');
const revision = candidateRevision || '4c9ee7a2d19df66f12568a034bdc3f3c14e91806';
assert.match(revision, /^[a-f0-9]{40}$/);

export const ackWasmBundle = candidate ? pathToFileURL(resolve(candidate) + sep) :
    new URL('../../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);

const manifest = await verifyAckPackage(fileURLToPath(ackWasmBundle));
assert.equal(manifest.source.revision, revision, 'ACK package source revision');
export const loadAckCompiler = () => import(new URL('ack.mjs', ackWasmBundle).href);
