// SPDX-License-Identifier: BSD-3-Clause
// Keep the CLI / ElkJS Buffer contract while sharing the gallery writer.
import {Buffer} from 'node:buffer';
import * as uef from '../../overlay/scratch-gui/src/lib/bw-basic/uef.js';

export const basicTape = (...args) => Buffer.from(uef.basicTape(...args));
export const dataTape = (...args) => Buffer.from(uef.dataTape(...args));
export const collectionTape = (...args) => Buffer.from(uef.collectionTape(...args));
