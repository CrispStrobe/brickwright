import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root = path.resolve(process.argv[2]);
const moduleAt = name => import(pathToFileURL(path.join(root, name)).href);
const {ackRouteFor, compileAck} = await moduleAt('overlay/scratch-gui/src/lib/bw-lang/ack.js');
const {createCpmRunner} = await moduleAt('overlay/scratch-gui/static/ack-wasm-cpm/cpm.mjs');
const manifest = JSON.parse(await readFile(path.join(root, 'overlay/scratch-gui/static/ack-wasm-cpm/manifest.json')));
const source = '10 DEF FNA(X)=X+1\n20 PRINT FNA(41)\n30 END\n';
const artifact = await compileAck(source, ackRouteFor('ack-basic', 'z80', 'cpm'), {
    loadCompiler: () => moduleAt('overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs'),
    fetcher: () => { throw new Error('Unexpected hosted request'); }
});
const runner = createCpmRunner();
try {
    const result = await runner.run({artifact});
    const receipt = {source, supplier: manifest.source, artifactBytes: artifact.length,
        artifactSha256: createHash('sha256').update(artifact).digest('hex'),
        exitCode: result.exitCode, stdout: new TextDecoder().decode(result.stdout),
        stderr: new TextDecoder().decode(result.stderr || new Uint8Array())};
    await writeFile(process.argv[3], JSON.stringify(receipt, null, 2) + '\n');
    console.log(JSON.stringify(receipt));
} finally { runner.dispose(); }
