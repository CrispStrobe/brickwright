// SPDX-License-Identifier: BSD-3-Clause
import {runV7Command} from './command.mjs';

self.onmessage = async ({data}) => {
    try {
        const result = await runV7Command(data.disk, data.command);
        self.postMessage({result}, [result.disk.buffer]);
    } catch (error) {
        self.postMessage({error: error.message});
    }
};
