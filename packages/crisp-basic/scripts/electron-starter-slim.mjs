// SPDX-License-Identifier: BSD-3-Clause
// A packager for the unnumbered, uppercase-keyword Electron Starter listings.
// These transformations deliberately reject line references and dynamic names.
import {starterSource, starterMenuSource} from './electron-starter-locale.mjs';
import {packSolver} from './electron-starter-solver.mjs';

// Quoted BASIC text can contain escaped double quotes. Match whole strings
// even outside FNtr$ to avoid interpreting text the learner should see.
const translations = /FNtr\$\(("(?:[^"\n]|"")*"),("(?:[^"\n]|"")*")\)|"(?:[^"\n]|"")*"/g;

function selectLanguage(source, language) {
    return source.replace(/^DEF FNtr\$\(en\$,de\$\)\nIF lang%=1 THEN =de\$\n=en\$\n/m, '')
        .replace(/^lang%=[01]\n/m, '')
        .replace(translations, (match, en, de) => en === undefined ? match : (language === 'de' ? de : en));
}

// Reserve *all* original names. Allocate unused one- and then two-letter
// names, in frequency order with first appearance as the tie breaker.
// A variable, array and procedure sharing a stem also share its alias.
function aliases(frequencies) {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    function* candidates() {
        for (const prefix of ['', ...alphabet]) {
            for (const letter of alphabet) {
                if (!frequencies.has(prefix + letter)) yield prefix + letter;
            }
        }
    }
    const available = candidates();
    const aliases = new Map();
    let name = available.next().value;
    for (const [word] of [...frequencies].sort((a, b) => b[1] - a[1])) {
        if (!name) break;
        if (word.length <= name.length || ['lang', 'tr', 'main', 'dir'].includes(word)) continue;
        aliases.set(word, name);
        name = available.next().value;
    }
    return aliases;
}

export function slimStarterSource(source, id, language, {edition = 'single', menu = false} = {}) {
    if (!['single', 'dual'].includes(edition)) throw new Error('Expected single or dual edition');
    if (menu && id === 'intro') throw new Error('INTRO has no menu companion');
    if (id === 'solver') source = packSolver(source);
    source = starterSource(source, id, language);
    if (menu) source = starterMenuSource(source, language);
    source = source.split(/\r?\n/).map(line => line.trim())
        .filter(line => line && (!/^REM\b/.test(line) || line.startsWith('REM SPDX-'))).join('\n') + '\n';
    if (edition === 'single') source = selectLanguage(source, language);

    const chunks = source.split(/("(?:[^"\n]|"")*"|^REM .*?$|@dir\$)/gm);
    const frequencies = new Map();
    const identifier = /[a-z][a-zA-Z0-9]*/g;
    for (let i = 0; i < chunks.length; i += 2) {
        const code = chunks[i];
        if (/\b(?:GOTO|GOSUB|DATA|EVAL|SYS|REM)\b|\b(?:THEN|ELSE) +\d|\bRESTORE\b(?! +ERROR\b)|["@_]|^\d/m.test(code)) {
            throw new Error(id + ': unsupported construct in slim source');
        }
        if (edition === 'single' && /FNtr\$|\blang%/.test(code)) {
            throw new Error(id + ': single edition needs literal FNtr$ pairs and a fixed language');
        }
        for (const word of code.match(identifier) || []) {
            frequencies.set(word, 1 + (frequencies.get(word) || 0));
        }
    }
    const map = aliases(frequencies);
    return chunks.map((text, i) => i % 2 ? text : text.replace(identifier, word => map.get(word) ?? word)).join('');
}
