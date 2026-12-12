// SPDX-License-Identifier: BSD-3-Clause
import sources from './electron-cpc-catalog.js';
import {cpcBoot} from './electron-cpc-boot.js';
import {cpcWork} from './electron-cpc-work.js';
import {cpcRecords} from './electron-cpc-records.js';
import {readAsset} from './electron-wasm.js';

const directory = 'static/crispbasic/electron-cpc/';
const key = file => {
    const [id, language] = file.slice(0, -4).split('-');
    return (language + id).toUpperCase();
};

// Only the active listing is editable. Reject direct-mode input before
// handing text to BBCBASIC.COM. CHAIN must get intact, ordered records.
export function editorRecords (com, text, german = false) {
    const source = text.replace(/\r\n?/g, '\n').trimEnd();
    const refuse = line => new Error(german ?
        'CPC-Zeile ' + line + ' prüfen. Aufsteigende Zeilennummern und bis zu 238 ASCII-Zeichen verwenden.' :
        'Check CPC line ' + line + '. Use increasing line numbers and up to 238 ASCII characters.');
    if (source.length > 65535) throw refuse(1);
    let previous = 0;
    for (const [i, line] of source.split('\n').entries()) {
        const n = Number(/^(\d{1,5}) +\S/.exec(line)?.[1]);
        if (!Number.isInteger(n) || n <= previous || n > 65534 || line.length > 238 || /[^ -~]/.test(line)) {
            throw refuse(i + 1);
        }
        previous = n;
    }
    const data = cpcRecords(com, source + '\n');
    if (data.length >= 0xab80 - 0x4300) throw new Error(german ?
        'Das Programm passt nicht in den CPC-Speicher.' : 'The program does not fit in CPC memory.');
    return data;
}

// Read-only session disk. Source text never provides a URL or a host
// filename. Keep the edited INTRO in its slot on every return or language
// change. Tokenise companions at their first CHAIN and reuse the result.
export async function cpcDisk ({id, language}, source, com, {
    base = document.baseURI, fetcher = fetch, signal, german, onLoad = () => {}, learner
} = {}) {
    const filename = id + '-' + language + '.bas';
    if (!Object.hasOwn(sources, filename)) throw new Error('Unknown CPC edition');
    const name = key(filename);
    // Validate the exact bytes independently of the editor selection.
    // Edited programs still run, but cannot request access to the book.
    let work;
    if (learner) {
        const asset = sources[filename];
        await readAsset(new Response(source), asset.bytes, asset.sha256);
        work = cpcWork(id, learner);
    }
    const records = new Map([
        ['BOOT', cpcRecords(com, cpcBoot(name.toLowerCase(), Boolean(work)))],
        [name, editorRecords(com, source, german)]
    ]);
    const texts = new Map();
    if (id === 'intro') {
        const folder = new URL(directory, base);
        await Promise.all(Object.entries(sources).map(async ([file, asset]) => {
            if (file === filename) return;
            const response = await fetcher(new URL(file, folder), {signal, redirect: 'error'});
            const bytes = await readAsset(response, asset.bytes, asset.sha256);
            texts.set(key(file), new TextDecoder('utf-8', {fatal: true}).decode(bytes));
        }));
    }
    let loaded = false;
    return {
        poll: work && ((core, handle) => { if (loaded) work.poll(core, handle); }),
        closeWork: work?.close,
        names: () => [...records.keys(), ...texts.keys()].sort(),
        get (label) {
            if (texts.has(label)) {
                records.set(label, cpcRecords(com, texts.get(label)));
                texts.delete(label);
            }
            if (!records.has(label)) return null;
            loaded = label !== 'BOOT';
            if (loaded) onLoad(label);
            return records.get(label);
        }
    };
}

export async function startCpcEdition ({edition, source, onFrame, onLoad, fast, signal, german, learner, onWorkError}) {
    const base = document.baseURI;
    const root = new URL(directory, base).href;
    const adapter = new URL('src/lib/retro-chips.js', root).href;
    const [{createRetroSession, loadChipsCore, loadOpenCpcRoms}, com] = await Promise.all([
        import(/* webpackIgnore: true */ adapter),
        fetch(new URL('static/roms/bbcbasic.com', base), {signal, redirect: 'error'}).then(async response => {
            if (!response.ok) throw new Error('BBCBASIC.COM');
            return new Uint8Array(await response.arrayBuffer());
        })
    ]);
    signal.throwIfAborted();
    const [files, roms, core] = await Promise.all([
        cpcDisk(edition, source, com, {base, signal, onLoad, german, learner}), loadOpenCpcRoms(root), loadChipsCore(root)
    ]);
    signal.throwIfAborted();
    // Keep keyboard scans and file requests on each PAL frame. Fast mode
    // drops intermediate display copies and mutes accelerated AY samples.
    const machine = Object.create(core);
    let paint = true;
    if (files.poll) {
        machine._bw_exec = (handle, us) => {
            const result = core._bw_exec(handle, us);
            try {
                files.poll(core, handle);
            } catch (error) {
                files.closeWork();
                onWorkError?.(error);
            }
            return result;
        };
    }
    machine._bw_screen_width = h => paint ? core._bw_screen_width(h) : 0;
    machine._bw_rgba = h => paint ? core._bw_rgba(h) : 0;
    machine._bw_audio_count = h => fast() ? 0 : core._bw_audio_count(h);
    const session = await createRetroSession({
        profile: 'crispbasic-cpc', source: '10 CHAIN "BOOT"', roms, files, core: machine,
        onFrame: frame => { if (frame.width) onFrame(frame); },
        schedule: tick => setInterval(() => {
            for (let left = fast() ? 10 : 1; left; left--) {
                paint = left === 1;
                tick();
            }
        }, 20)
    });
    return {...session, closeWork: files.closeWork};
}
