// SPDX-License-Identifier: BSD-3-Clause
import {createAck8052Bench} from './bench.mjs';

addEventListener('message', async ({data}) => {
    try {
        const bench = await createAck8052Bench(data);
        let total = 0;
        for (;;) {
            const {bytes, status} = bench.runSlice();
            total += bytes.length;
            if (total > 256 * 1024) throw new Error('8052 serial output limit reached.');
            if (bytes.length) postMessage({type: 'uart', bytes}, [bytes.buffer]);
            if (status !== null) {
                postMessage({type: 'done', status});
                break;
            }
        }
    } catch (error) {
        postMessage({type: 'error', message: error.message});
    } finally { close(); }
}, {once: true});
