// SPDX-License-Identifier: BSD-3-Clause
// The focused browser gate serves the production modules at their real relative
// import URLs. Keep this handler shared with its HTTP regression tests.
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, isAbsolute, relative, resolve, sep} from 'node:path';

const mime = new Map([['.js', 'text/javascript'], ['.mjs', 'text/javascript'],
    ['.wasm', 'application/wasm'], ['.json', 'application/json']]);

export function createCrispBasicBrowserServer({html, dynamic, gui, boardSource, runtimeAssets, compilerAssets, assetDirectories = []}) {
    // ACK's production route registry imports these validators eagerly. At
    // /test-gui/lib/bw-lang/ack.js its ../../../static/ imports resolve here,
    // independently of the prefixed interpreter/compiler asset directories.
    const staticModules = new Map(['ack-em22', 'ack-emvm'].map(target => [
        `/static/${target}/runtime.mjs`, resolve(gui, `../static/${target}/runtime.mjs`)
    ]));
    // The editor imports the compact profile catalog from the compiler package.
    // Serve that exact packaged module at the URL obtained by browser resolution.
    staticModules.set('/packages/crisp-basic/src/compiler/compact-platforms.mjs',
        resolve(compilerAssets, 'src/compiler/compact-platforms.mjs'));
    // The gallery imports the expanded workshops before the editor mounts.
    // Serve only that module graph, using the same URLs as in the editor.
    for (const path of ['scripts/electron-starter-locale.mjs', 'examples/electron-starter/web/tour.mjs',
        'examples/assembler/electron-expanded.mjs', 'examples/assembler/electron-expanded-source.mjs',
        'examples/assembler/electron-driver.mjs', 'examples/assembler/electron-terrain.mjs',
        'examples/assembler/electron-wave.mjs']) {
        staticModules.set('/packages/crisp-basic/' + path, resolve(gui, '../../../packages/crisp-basic', path));
    }
    const directories = new Map([
        ['/test-gui/lib/', resolve(gui, 'lib')],
        ['/packages/crisp-basic/examples/assembler/', resolve(gui, '../../../packages/crisp-basic/examples/assembler')],
        ['/vendor/bw-board/', boardSource],
        ['/workbench/static/crispbasic/', runtimeAssets],
        ['/workbench/static/crispbasic-compiler/', compilerAssets],
        ...assetDirectories
    ]);
    return createServer(async (request, response) => {
        try {
            if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
            const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
            let bytes, type = 'text/javascript';
            if (pathname === '/workbench/') { bytes = html; type = 'text/html'; }
            else if (dynamic.has(pathname)) bytes = dynamic.get(pathname);
            else if (staticModules.has(pathname)) bytes = await readFile(staticModules.get(pathname));
            else {
                const entry = [...directories].find(([prefix]) => pathname.startsWith(prefix));
                if (!entry) { response.writeHead(404).end(); return; }
                const [prefix, directory] = entry;
                const filename = resolve(directory, pathname.slice(prefix.length));
                const rel = relative(directory, filename);
                if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
                    response.writeHead(403).end(); return;
                }
                bytes = await readFile(filename);
                type = mime.get(extname(filename)) || 'application/octet-stream';
            }
            response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'});
            response.end(request.method === 'HEAD' ? undefined : bytes);
        } catch (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 400).end(); }
    });
}
