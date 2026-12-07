// SPDX-License-Identifier: BSD-3-Clause
import {runLinux68k} from './linux68k.mjs';

self.onmessage = async ({data: {program, cpu}}) => {
    try {
        const result = await runLinux68k(program, {cpu});
        self.postMessage({result});
    } catch (error) {
        self.postMessage({error: error.message});
    }
};
