// SPDX-License-Identifier: BSD-3-Clause
import {tokenizeOpenSeSource} from './opense-tokenizer.js';

self.onmessage = async ({data}) => {
    try {
        const tape = await tokenizeOpenSeSource(data.source);
        self.postMessage({tape}, [tape.buffer]);
    } catch (error) {
        self.postMessage({message: error.message, line: error.line});
    }
};
