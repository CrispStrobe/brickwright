import {open} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {bundleVDU, MAX_VDU_REPLAY_BYTES} from './vdu-replay.mjs';

export const VDU_REPLAY_HELP = `Usage: crispbasic render capture.vdu [options]

Package a finite raw VDU capture with the existing full SDL renderer.

  --target NAME       linux-x64, linux-arm64, linux-armv7, or web (default: host)
  --output PATH, -o   Output executable or HTML page (default: capture.viewer / capture.html)
  --runtime-pack DIR  Select a verified full SDL runtime pack
  --title TEXT        Web page / bundle metadata title (default: input filename)
  --no-hold           Exit native replay at EOF; default waits for a key
  --force             Replace an existing output, never the input capture
  --json              Print the artifact receipt as JSON
  --help              Show this help

Input is binary, at most 16 MiB; no UTF-8 decoding or newline conversion occurs.
The command creates a viewer; it does not start it. Web replay completes at EOF.
Use crispbasic serve for SDL web pages. This replays output only: original timing,
live input, synchronous graphics queries and sound commands are not reconstructed.
Unfinished VDU commands are passed to the pinned SDL decoder unchanged.
`;

/** Read a bounded ordinary file without allocating for a concurrently growing file. */
async function readCapture(filename) {
    const file = await open(filename, 'r');
    try {
        const info = await file.stat();
        if (!info.isFile()) throw new Error('VDU replay input must be an ordinary file');
        if (info.size > MAX_VDU_REPLAY_BYTES) throw new RangeError('VDU replay input exceeds 16 MiB');
        const bytes = Buffer.alloc(info.size);
        let offset = 0;
        while (offset < bytes.length) {
            const {bytesRead} = await file.read(bytes, offset, bytes.length - offset, offset);
            if (!bytesRead) throw new Error('VDU capture changed size while it was being read');
            offset += bytesRead;
        }
        const extra = Buffer.alloc(1);
        if ((await file.read(extra, 0, 1, offset)).bytesRead) throw new Error('VDU capture changed size while it was being read');
        return bytes;
    } finally { await file.close(); }
}

export async function runVDUReplayCli(args, {writeOut = value => process.stdout.write(value)} = {}) {
    const {values, positionals, tokens} = parseArgs({args, strict: true, allowPositionals: true, tokens: true,
        options: {target: {type: 'string'}, output: {type: 'string', short: 'o'},
            'runtime-pack': {type: 'string'}, title: {type: 'string'}, 'no-hold': {type: 'boolean'},
            force: {type: 'boolean'}, json: {type: 'boolean'}, help: {type: 'boolean'}}});
    if (values.help) { writeOut(VDU_REPLAY_HELP); return; }
    const seen = new Set();
    for (const token of tokens) {
        if (token.kind !== 'option') continue;
        if (seen.has(token.name)) throw new Error(`--${token.name} may be specified only once`);
        seen.add(token.name);
    }
    if (positionals.length !== 1) throw new Error('render expects one raw VDU capture file; use render --help');
    const filename = positionals[0], bytes = await readCapture(filename);
    const result = await bundleVDU(bytes, {
        filename, output: values.output, target: values.target, runtimePack: values['runtime-pack'],
        title: values.title, overwrite: values.force ?? false,
        ...(values['no-hold'] ? {hold: false} : {})
    });
    writeOut(values.json ? `${JSON.stringify(result)}\n` :
        `Bundled VDU replay ${result.path} (${result.target}, ${result.replay.input.bytes} input bytes)\n`);
    return result;
}
