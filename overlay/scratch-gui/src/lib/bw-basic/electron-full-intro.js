// SPDX-License-Identifier: BSD-3-Clause
import {starterMenuSource, starterSource} from
    '../../../../../packages/crisp-basic/scripts/electron-starter-locale.mjs';
import {nextStop, openTour, prepareTour, tourSource} from
    '../../../../../packages/crisp-basic/examples/electron-starter/web/tour.mjs';
import activities from './electron-gallery.js';
import {readAsset} from './electron-wasm.js';

// Both language variants retain the editor changes, including after returning
// from a child. Keep the launcher's unnumbered language/entry lines and the
// two disk transfers intact. Only the initial language setting differs.
const launcher = source => {
    const text = source.replace(/\r\n?/g, '\n');
    const language = /^lang%=1$/m.test(text) ? 'de' : 'en';
    const slots = prepareTour(text, activities);
    starterSource(text, 'intro', language); // Validate the entry before running any code.
    return {text, slots, language};
};

// The restricted interpreter has no files. Use CrispBASIC's own web tour
// adapter and its validated VDU 1 trailer to carry selection, clock, visits
// and return screen between workers. Never open a learner book for a chain.
const runCollection = async (source, files, {execute, current, timeoutMs, maxOutputBytes = 1024 * 1024}) => {
    const menu = launcher(source);
    let language = menu.language;
    let state = openTour('intro', new Set(), menu.slots);
    const deadline = performance.now() + timeoutMs;
    while (state && current()) {
        const {id} = state;
        const filename = `${id}-${language}.bas`;
        const listing = starterSource(id === 'intro' ? menu.text : files.get(id), id, language);
        const remaining = Math.floor(deadline - performance.now());
        if (remaining <= 0) return {status: 'timeout'};
        if (maxOutputBytes <= 0) return {status: 'output-limit'};
        const result = await execute(tourSource(listing, state), {filename, timeoutMs: remaining, maxOutputBytes});
        if (!current()) break;
        if (result.status !== 'completed' || result.exitCode !== 0) return result;
        maxOutputBytes -= result.output.length;
        state = nextStop(state, menu.slots, result.output);
        if (!state) return result;
        if (state.resume) language = language === 'de' ? 'en' : 'de';
    }
    return {status: 'cancelled'};
};

// SDL has a fresh MEMFS. Let the pinned interpreter itself tokenize every
// listing at startup. Split its PAGE records back into individual .bbc files
// with local line numbers and the standard 00 FF FF trailer. This also works
// in the offline HTML export, without a second tokenizer or an external disk.
const sdlCollection = (source, files) => {
    const menu = launcher(source);
    const records = [];
    const index = [];
    for (const language of ['en', 'de']) {
        const prefix = language === 'de' ? 'de-' : '';
        for (const {id} of activities) {
            const intro = id === 'intro';
            const path = `${(intro ? '' : 'menu/') + prefix + id}.bbc`;
            const text = starterSource(intro ? menu.text : files.get(id), id, language);
            const lines = (intro ? text : starterMenuSource(text, language)).trimEnd().split(/\r?\n/);
            index.push(`DATA "${path}",${lines.length}`);
            records.push(...lines);
        }
    }
    const loader = [
        '*mkdir menu',
        'start%=PAGE',
        'FOR i%=1 TO SKIP:start%+=?start%:NEXT',
        'REPEAT',
        'READ file$,lines%',
        'IF lines%>0 THEN',
        'file%=OPENOUT(file$)',
        'FOR i%=1 TO lines%',
        'len%=?start%',
        'BPUT#file%,len%:BPUT#file%,i% AND 255:BPUT#file%,i% DIV 256',
        'FOR j%=3 TO len%-1:BPUT#file%,start%?j%:NEXT',
        'start%+=len%',
        'NEXT',
        'BPUT#file%,0:BPUT#file%,255:BPUT#file%,255:CLOSE#file%',
        'ENDIF',
        'UNTIL lines%=0',
        `CHAIN @dir$+"${menu.language === 'de' ? 'de-' : ''}intro.bbc"`,
        ...index,
        'DATA "",0'
    ];
    return `${loader.join('\n').replace('SKIP', String(loader.length))}\n${records.join('\n')}\n`;
};

// One bilingual file per companion. Only the catalogue determines URLs,
// file names and digests. Prepare the whole set before replacing the editor
// document, so a failed download cannot leave a half-working launcher.
export const loadFullIntro = async (language, {base = document.baseURI, fetcher = fetch, signal} = {}) => {
    const timeout = AbortSignal.timeout(20000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const files = new Map(await Promise.all(activities.filter(({id}) => id !== 'intro').map(async ({id, languages}) => {
        const {bytes, sha256} = languages[language].full;
        const url = new URL(`static/crispbasic/electron/${id}-${language}.bas`, base);
        const response = await fetcher(url, {signal: requestSignal, redirect: 'error'});
        const listing = await readAsset(response, bytes, sha256);
        return [id, new TextDecoder('utf-8', {fatal: true}).decode(listing)];
    })));
    requestSignal.throwIfAborted();
    return {
        sdl: source => sdlCollection(source, files),
        run: (source, options) => runCollection(source, files, options)
    };
};
