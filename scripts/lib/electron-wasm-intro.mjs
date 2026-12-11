// SPDX-License-Identifier: BSD-3-Clause
import {slimStarterSource} from '../../packages/crisp-basic/scripts/electron-starter-slim.mjs';
import {menuActivities} from '../../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';
import {lineEditor} from './electron-wasm-source.mjs';

// Editing or importing a listing runs the interpreter without a catalogue
// session. Keep the menu, lessons and clock editor usable in that case.
function preview(language) {
    return `
DEF PROCcontrollerSwitch
LOCAL key$
Z%=0:T%=0
CLS
PRINT "${language === 'de' ? 'Vorschau. Starte INTRO mit Run Wasm,' : 'Menu preview. Use Run Wasm on the'}"
PRINT "${language === 'de' ? 'um Programme und Sprache zu wechseln.' : 'original INTRO to switch activities'}"
PRINT "${language === 'de' ? 'Eine Taste zum Fortfahren.' : 'or language. Press any key to return.'}"
key$=GET$
ENDPROC
`;
}

export function wasmIntroSource({id, language, raw}) {
    if (id !== 'intro') throw new Error('Expected Electron INTRO');
    for (const [index, name] of menuActivities.entries()) {
        if (!raw.includes('menuNames$(' + index + ')="' + name + '"')) throw new Error('Review INTRO selection ' + index);
    }
    // Address the original symbol names before producing the single-language
    // edition. The menu and its cards show the downloadable source filenames.
    function edit(pattern, replacement, count = 1) {
        if (raw.match(pattern)?.length !== count) throw new Error('Review INTRO adaptation for ' + pattern);
        raw = raw.replace(pattern, () => replacement);
    }
    edit(/^.*menuPrefix\$=.*menuOther\$=.*\n/gm, '', 2);
    edit(/menuPrefix\$;menuNames\$\(index%\);"\.bas"/g, 'menuNames$(index%);FNtr$("-en.bas","-de.bas")', 2);
    edit(/^ON ERROR LOCAL Z%=0:.*\n/gm, '', 2);
    edit(/^CHAIN @dir\$\+"menu\/"\+menuPrefix\$\+name\$\+"\.bbc"$/gm, 'END');
    edit(/^CHAIN @dir\$\+menuOther\$$/gm, 'END');
    const slim = slimStarterSource(raw, id, language);
    if (slim.match(/^END$/gm)?.length !== 3 || slim.match(/ON:INPUT LINE [a-z]+\$:OFF/g)?.length !== 2) {
        throw new Error('Review INTRO transfers and time prompts');
    }
    return slim.replace(/^(Z%=&454C53|.*:Z%=&454C54)\nEND$/gm, '$1\nPROCcontrollerSwitch')
        .replace(/ON:INPUT LINE ([a-z]+\$):OFF/g, '$1=FNcontrollerLine$("")') + lineEditor + preview(language);
}

// Only the pinned compiled editions receive these private in-memory files.
// The host returns children automatically. Only CLOCK can change the clock
// and only INTRO can choose a new child or request a language change.
const registers = 'S%,T%,U%,V%,W%,X%,Y%,Z%';
const restore = `menuFile%=OPENIN("menu.in")
IF menuFile% THEN
INPUT#menuFile%,${registers}
CLOSE#menuFile%
ENDIF`;
const save = `menuFile%=OPENOUT("menu.out")
PRINT#menuFile%,${registers},TIME
CLOSE#menuFile%`;

export function wasmHandoffSource({id, language, source}) {
    // Six activities besides CLOCK consume tour, visit or launch registers.
    // Modules that never read any register need no extra ABI.
    if (!/\b[S-Z]%/.test(source)) return source;
    if (source.split('\nPROCmain\nEND\n').length !== 2 || source.includes('menuFile%')) {
        throw new Error('Review Electron entry for ' + id);
    }
    if (id === 'intro') {
        const fallback = preview(language);
        if (!source.endsWith(fallback) || source.match(/^PROCcontrollerSwitch$/gm)?.length !== 2) {
            throw new Error('Review INTRO menu adapter');
        }
        source = source.slice(0, -fallback.length) + '\nDEF PROCcontrollerSwitch\n' + save + '\nEND\nENDPROC\n';
    }
    const finish = id === 'clock' ? 'IF Z%=&454C53 THEN\n' + save + '\nENDIF\n' : '';
    return source.replace('\nPROCmain\nEND\n', '\n' + restore + '\nPROCmain\n' + finish + 'END\n');
}
