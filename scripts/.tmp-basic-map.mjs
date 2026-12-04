import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = '/Users/christianstrobele/code/local/bw-code-ide-debug/';
const {compileSource} = await import(root + 'packages/crisp-basic/src/compiler/index.mjs');
const {compileWithToolchain} = await import(root + 'overlay/scratch-gui/src/lib/sdcc-wasm/compiler.js');
const {withBasicLineMarkers} = await import(root + 'overlay/scratch-gui/src/lib/basic-source-lines.js');
const {sdccSourceDebugInfo, sourceDigest} = await import(root + 'overlay/scratch-gui/src/lib/code-debug-info.js');
const distUrl = new URL('file:///private/tmp/claude-501/s/365263661138/scratchpad/sdcc-large/');
const require = createRequire(import.meta.url);
const factory = async name => { const s = await readFile(new URL(`${name}.js`, distUrl), 'utf8'); const m = {exports: {}};
  const fn = fileURLToPath(new URL(`${name}.js`, distUrl));
  Function('module','exports','require','__filename','__dirname', s.replace(/export default createSDCC;\s*$/, ''))(m, m.exports, require, fn, dirname(fn)); return m.exports; };
const packed = JSON.parse(await readFile(new URL('runtime.json', distUrl), 'utf8'));
const tc = {factories: await Promise.all(['cc1','sdcc','sdas8051','sdld'].map(factory)),
  runtime: new Map(Object.entries(packed.files).map(([n,d]) => [n, Uint8Array.from(Buffer.from(d,'base64'))])),
  resolve: n => pathToFileURL(fileURLToPath(new URL(n, distUrl))).href};
const src = '10 T% = 0\n20 FOR I% = 1 TO 3\n30   T% = T% + I% : PRINT T%\n40 NEXT I%\n50 END\n';
const r = compileSource(src, {filename: 'editor.bas', target: 'stc89c52rc'});
const marked = withBasicLineMarkers(r.c);
const out = await compileWithToolchain(marked, {target: 'stc89c52rc', disassemble: true, model: 'large', xramLoc: 8,
  sources: {'/work/editor.bas': src}}, tc);
console.log('success', out.success, out.error || '');
const info = sdccSourceDebugInfo(out.listing, {source: {id: 'b', digest: sourceDigest(src)}, imageText: out.hex, authoredFile: 'editor.bas'});
console.log('lines', info.lines, 'sites', info.sites.filter(s => s.origin === 'authored').length);
for (const l of [1,2,3,4,5]) console.log(l, info.resolveLine(l).status, info.resolveLine(l).sites.map(s => s.start.toString(16)));
