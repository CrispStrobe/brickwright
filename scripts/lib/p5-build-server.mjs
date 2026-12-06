// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';

const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml'};

// A no-store origin leaves asset caching to the deployed service worker.
export function p5BuildServer (getBuild) {
    return createServer(async (req, res) => {
        try {
            const site = getBuild();
            const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
            const file = path.resolve(site, '.' + (pathname === '/' ? '/index.html' : pathname));
            if (!file.startsWith(site + path.sep)) return res.writeHead(404).end();
            const bytes = await readFile(file);
            res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream',
                'Cache-Control': 'no-store'}).end(bytes);
        } catch (error) {
            res.writeHead(error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 400).end();
        }
    });
}
