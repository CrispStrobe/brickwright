// Dependency-free HTTP transport. Importing it does not start a listener.
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ackEnv} from './lib/compile-ack.js';
import {corsHeaders, handleRequest} from './lib/http.js';

export function createCompileServer (opts = {}) {
    return createServer(async (req, res) => {
        const path = (req.url || '/').split('?')[0];
        const known = req.method === 'OPTIONS' ||
            (req.method === 'GET' && path === '/health') || path === '/compile' || path === '/';
        const {status, body} = known ? await handleRequest(req, opts) :
            {status: 404, body: {success: false, error: 'POST source to /compile'}};
        res.writeHead(status, {'content-type': 'application/json; charset=utf-8', ...corsHeaders(opts.env)});
        res.end(body === null ? undefined : JSON.stringify(body));
    });
}

const server = createCompileServer();
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const port = Number(process.env.PORT || 8080);
    server.listen(port, () => {
        // eslint-disable-next-line no-console
        console.log(`pascal-ack-compiler on :${port} (ack=${ackEnv().ackBin})`);
    });
}
export default server;
