// A new worker and Emscripten filesystem are created for each translation.
self.onmessage = async ({data}) => {
    const diagnostics = [];
    let includeError;
    const encoder = new TextEncoder();
    try {
        for (const [index, line] of data.source.split('\n').entries()) {
            if (encoder.encode(line).length > 255) {
                throw Error('main.pas:' + (index + 1) + ': Pascual reads at most 255 bytes per source line');
            }
        }
        const app = await createTranslator({wasmBinary: data.wasm, stdin: () => null,
            print: line => diagnostics.push(line),
            printErr: line => {
                if (!line.startsWith('BW-PASCUAL-INPUT:')) diagnostics.push(line);
                else if (line !== 'BW-PASCUAL-INPUT:./main.pas') {
                    // C stdio may convert the thrown exception to a generic Wasm abort.
                    includeError = 'This editor accepts a single main.pas. Use the CLI exporter for include files.';
                    throw Error(includeError);
                }
            }});
        app.FS.chdir('/tmp');
        app.FS.writeFile('main.pas', encoder.encode(data.source));
        const code = app.callMain(['./main.pas', '-o', 'program.c']);
        if (code) throw Error('Pascual exited ' + code);
        const zip = new JSZip();
        const files = {};
        const options = {createFolders: false, date: new Date('1980-01-01T00:00:00Z')};
        const add = async (name, bytes) => {
            zip.file(name, bytes, options);
            const digest = await crypto.subtle.digest('SHA-256', bytes);
            files[name] = {bytes: bytes.length, sha256: Array.from(new Uint8Array(digest),
                byte => byte.toString(16).padStart(2, '0')).join('')};
        };
        for (const [name, value] of Object.entries(data.runtime)) {
            await add(name, Uint8Array.from(atob(value), c => c.charCodeAt(0)));
        }
        await add('source/main.pas', encoder.encode(data.source));
        await add('program.c', app.FS.readFile('program.c'));
        const manifest = {...data.identity, format: 'brickwright-pascual-browser-to-desktop-c-v1',
            compilerHost: 'wasm32-emscripten', entry: 'source/main.pas', generated: 'program.c',
            target: 'desktop-c', build: 'make CC=clang', run: './app', files};
        zip.file('manifest.json', JSON.stringify(manifest, null, 2) + '\n', options);
        const bytes = await zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});
        postMessage({bytes}, [bytes.buffer]);
    } catch (error) {
        diagnostics.push(String(error));
        postMessage({error: includeError || diagnostics.join('\n')});
    }
};
