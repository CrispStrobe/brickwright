import {isBbc6502Context} from './code-language-service.js';
import {cowgol as cowgolLang} from './cm-lang-cowgol.js';
import {pseudocode as pseudocodeLang} from './cm-lang-pseudocode.js';
import {basic as basicLang} from './cm-lang-basic.js';
import {asm as asmLang} from './cm-lang-asm.js';
import {cardiac as cardiacLang} from './cm-lang-cardiac.js';
import {pascal as pascalLang} from './cm-lang-pascal.js';

// A stable, empty extension leaves CodeMirror usable as plain text while an
// optional grammar is in flight or unavailable.
export const plainTextLanguage = [];

// A basic → basic profile switch keeps the editor language and buffer identity
// independent of the grammar. Only inline CPU routes need the mixed lexer.
export const codeMirrorMode = ({lang, languageServiceContext}) =>
    lang === 'basic' && isBbc6502Context(languageServiceContext) ? languageServiceContext.profile : lang;

export const immediateCodeMirrorLanguage = language => {
    switch (language) {
    case 'c':
    // NQC is a C dialect — `task`/`sub` and an API, not a different grammar —
    // so it gets C's highlighting rather than a mode of its own. The cost of
    // being wrong here is a keyword shown in the wrong colour.
    case 'nqc':
    case 'python':
    case 'micropython':
    case 'javascript':
    case 'bbc6502':
    case 'electron6502':
    case 'bbcw65c02':
    case 'bbcz80asm':
        return undefined;
    case 'cowgol': return cowgolLang();
    // Both receive BASIC token colouring, not a dialect validator.
    case 'basic':
    case 'ack-basic': return basicLang();
    case 'asm': return asmLang();
    case 'cardiac': return cardiacLang();
    case 'pascal': return pascalLang();
    case 'pseudocode': return pseudocodeLang();
    // These editors remain usable until their own language modes are added.
    // A runtime/compiler route does not make pseudocode a suitable grammar.
    case 'modula2':
    case 'fortran':
    case 'occam':
    case 'algol68':
    case 'fe':
    case 'forth':
    case 'tcl':
    case 'sql':
    case 'logo':
    case 'ack-em22':
    case 'ack-em44':
    case 'cp1':
    case 'kim1':
    case 'microtronic':
    default: return plainTextLanguage;
    }
};

export const loadDeferredCodeMirrorLanguage = language => {
    switch (language) {
    case 'c':
    case 'nqc':
        return import(/* webpackChunkName: "bw-codemirror-lang-cpp" */ '@codemirror/lang-cpp')
            .then(module => module.cpp());
    case 'python':
    case 'micropython':
        return import(/* webpackChunkName: "bw-codemirror-lang-python" */ '@codemirror/lang-python')
            .then(module => module.python());
    case 'bbc6502':
    case 'electron6502':
    case 'bbcw65c02':
    case 'bbcz80asm':
        return import(/* webpackChunkName: "bw-code-language-bbc6502" */ './cm-lang-bbc6502.js')
            .then(module => module.bbc6502(language));
    case 'javascript':
        return import(/* webpackChunkName: "bw-codemirror-lang-javascript" */ '@codemirror/lang-javascript')
            .then(module => module.javascript());
    default:
        return Promise.resolve(immediateCodeMirrorLanguage(language));
    }
};
