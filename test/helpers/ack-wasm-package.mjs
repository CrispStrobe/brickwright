// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {ackWasmRevision} from '../../overlay/scratch-gui/src/lib/bw-lang/ack-packaged-profiles.js';
import {verifyAckPackage} from '../../scripts/package-ack-wasm.mjs';

const candidate = process.env.BW_ACK_WASM_PACKAGE;
const candidateRevision = process.env.BW_ACK_WASM_REVISION;
assert.equal(Boolean(candidate), Boolean(candidateRevision),
    'Set BW_ACK_WASM_PACKAGE and BW_ACK_WASM_REVISION together');
const revision = candidateRevision || ackWasmRevision;
assert.match(revision, /^[a-f0-9]{40}$/);

export const ackWasmBundle = candidate ? pathToFileURL(resolve(candidate) + sep) :
    new URL('../../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);

export const ackWasmManifest = await verifyAckPackage(fileURLToPath(ackWasmBundle));
assert.equal(ackWasmManifest.source.revision, revision, 'ACK package source revision');
export const loadAckCompiler = () => import(new URL('ack.mjs', ackWasmBundle).href);
