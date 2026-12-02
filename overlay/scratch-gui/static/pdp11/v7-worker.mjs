import {runV7} from './v7.mjs';

self.onmessage = async ({data}) => {
    try {
        self.postMessage({result: await runV7(data.disk, data.program)});
    } catch (error) {
        self.postMessage({error: error.message});
    }
};
