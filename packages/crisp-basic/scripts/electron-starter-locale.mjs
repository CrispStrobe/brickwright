// SPDX-License-Identifier: BSD-3-Clause
// Each .bas is a complete, runnable bilingual listing. Only choose the
// initial language. BASIC handles every translation, including repeated text.
export function starterSource(source, id, language) {
    if (language !== 'en' && language !== 'de') throw new Error('Expected en or de');
    const setting = /^lang%=[01]$/gm;
    if (source.match(setting)?.length !== 1 || !/^lang%=[01]\r?\nPROCmain\r?\nEND$/m.test(source)) {
        throw new Error(id + ': expected one language setting before PROCmain');
    }
    return source.replace(setting, language === 'de' ? 'lang%=1' : 'lang%=0');
}

/** A separately shipped menu companion; standalone sources stay unchanged. */
export function starterMenuSource(source, language = 'en') {
    const german = language === 'de';
    const entry = /^PROCmain\r?\nEND$/m;
    if (!entry.test(source) || source.includes('PROCstarterMenuReturn')) {
        throw new Error('Menu companions require one PROCmain / END entry and an unused return procedure name');
    }
    return source.replace(entry, 'PROCmain\nPROCstarterMenuReturn\nEND').trimEnd() + `

REM Generated menu adapter. @dir$ remains the initial INTRO directory.
DEF PROCstarterMenuReturn
IF Z%<>&454C53 ENDPROC
ON ERROR LOCAL Z%=0:PRINT "${german ? 'Menü fehlt. INTRO neu starten.' : 'Menu unavailable. Run INTRO again.'}":ENDPROC
SOUND OFF
CHAIN @dir$+"${german ? 'de-' : ''}intro.bbc"
ENDPROC
`;
}
