// SPDX-License-Identifier: BSD-3-Clause
import {constants} from 'node:fs';
import {access, stat} from 'node:fs/promises';
import {resolve} from 'node:path';

export async function resolveSDLIDEDocument(name, args) {
    if (!args.length) return undefined;
    if (name !== 'SDLIDE' || args.length !== 1 || !args[0])
        throw new Error('Only CrispBASIC SDLIDE accepts a single document path');

    const document = resolve(args[0]);
    try {
        if (!(await stat(document)).isFile()) throw new Error('Expected a regular file');
        await access(document, constants.R_OK);
    } catch (cause) {
        throw new Error('Cannot open SDLIDE document ' + document, {cause});
    }
    return document;
}
