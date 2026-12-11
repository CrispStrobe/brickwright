// SPDX-License-Identifier: BSD-3-Clause
// A gallery selection may come from a restored project. Only the compiled
// catalogue can provide filenames, tape labels, order and SHA-256 pins.
import catalogue from './electron-basic-ii-catalog.js';
import {readAsset} from './electron-wasm.js';

export const basicIIEditions = Object.freeze(catalogue.flatMap(
    ([id, language, kind, mode, filename, tapeName, sourceBytes, sourceSha256]) => {
        const entry = Object.freeze({id, language, kind, mode, filename, tapeName, sourceBytes, sourceSha256});
        return id === 'intro' ? [entry, Object.freeze({...entry, kind: 'tour'}),
            Object.freeze({...entry, kind: 'tour6502'})] : [entry];
    }
));

// Preserve the edition ID in saved projects. Normalize only when deciding
// how to operate the drive. Both UEF and CHAIN use the same 18 positions,
// including the other language for L in INTRO.
export const basicIIKind = kind => kind?.replace(/6502$/, '');
const visits = Object.freeze(basicIIEditions.filter(e => e.kind === 'visit'));
const replacements = basicIIEditions.filter(e => e.kind === 'visit6502');
const accelerated = Object.freeze(visits.map(visit =>
    replacements.find(e => e.tapeName === visit.tapeName) || visit
));
export const basicIIVisits = entry => (entry?.kind.endsWith('6502') ? accelerated : visits);

function resolveEdition ({id, language, kind}) {
    const entry = basicIIEditions.find(e => e.id === id && e.language === language && e.kind === kind);
    if (!entry) throw Error('Unknown Electron BASIC II edition');
    return entry;
}

// The visit tape is part of a running INTRO session. Booting it directly
// would skip the return trip. Keep these hints out of the gallery rows.
export function basicIIHelp (selection, locale = 'en') {
    const entry = resolveEdition(selection);
    const {id} = entry;
    const kind = basicIIKind(entry.kind);
    const de = locale.startsWith('de');
    if (kind === 'visit') {
        const name = id.toUpperCase();
        return de ? `In der App führt Q zu INTRO. Extern zuerst INTRO starten. Bei der Karte für ${name} diese UEF einlegen und Enter drücken.` :
            `In the app, Q returns to INTRO. For external use start INTRO in your Electron emulator. At the ${name} card, mount this UEF and press Return.`;
    }
    const boot = de ? 'Mit eigenen ROMs starten und Bildschirm anklicken. Extern UEF einlegen, MODE 6, LOAD"", RUN.' :
        'Load both ROMs, run and click the screen. For external use mount the UEF, MODE 6, LOAD"", RUN.';
    if (kind === 'tour') return boot + (de ? ' G startet den Rundgang. Kassette eingelegt lassen.' :
        ' Press G for the tour. Keep the tape mounted.');
    if (kind === 'project') {
        const command = id === 'turtle' ? (de ? '! + Enter' : '! + Return') : '!';
        return boot + (de ? ` ${command} für Datenkassette, dann L zum Laden oder S auf leerem Band.` :
            ` Use ${command} for a data tape, then L to load or S to save on a blank tape.`);
    }
    return boot;
}

export async function loadBasicII (selection, {base = document.baseURI, fetcher = fetch, signal} = {}) {
    const {filename, sourceBytes, sourceSha256} = resolveEdition(selection);
    const timeout = AbortSignal.timeout(20000);
    const url = new URL('static/crispbasic/electron-basic-ii/' + filename, base);
    const response = await fetcher(url, {redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout});
    const bytes = await readAsset(response, sourceBytes, sourceSha256);
    return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
}

// Export the actual editor text. A visit appends the matching INTRO.
// An edited tour menu replaces every copy of INTRO, including the last.
export async function exportBasicII (selection, source, options = {}) {
    const entry = resolveEdition(selection);
    const {language} = entry;
    const kind = basicIIKind(entry.kind);
    const [{tokenizeBasicII}, {collectionTape}] = await Promise.all([
        import('./electron-basic-ii-tokenize.js'), import('./uef.js')
    ]);
    const program = (item, text) => ({id: item.tapeName, program: tokenizeBasicII(text, item.mode)});
    const companion = async item => program(item, await loadBasicII(item, options));
    const main = program(entry, source);
    const files = [main];
    let filename = entry.filename.replace(/\.bas$/, '.uef');
    if (kind === 'visit') {
        files.push(await companion(resolveEdition({id: 'intro', language, kind: 'standalone'})));
    } else if (kind === 'tour') {
        const companions = basicIIVisits(entry).filter(item => item.language === language);
        for (const visit of await Promise.all(companions.map(companion))) files.push(visit, main);
        filename = (language === 'de' ? 'de-' : '') + entry.kind + '.uef';
    }
    options.signal?.throwIfAborted();
    return {filename, bytes: collectionTape(files)};
}
