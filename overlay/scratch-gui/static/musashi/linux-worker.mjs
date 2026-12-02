// SPDX-License-Identifier: BSD-3-Clause
import {runLinux68k} from './linux68k.mjs';

self.onmessage = async ({data}) => {
    try {
        const result = await runLinux68k(data);
        self.postMessage({result});
    } catch (error) {
        self.postMessage({error: error.message});
    }
};
