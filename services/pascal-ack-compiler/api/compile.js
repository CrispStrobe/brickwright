// Function-host adapter over exactly the same request contract as server.js.
import {corsHeaders, handleRequest} from '../lib/http.js';

export function createHandler (opts = {}) {
    return async function handler (req, res) {
        for (const [key, value] of Object.entries(corsHeaders(opts.env))) res.setHeader(key, value);
        const {status, body} = await handleRequest(req, opts);
        if (body === null) res.status(status).end();
        else res.status(status).json(body);
    };
}

export default createHandler();
