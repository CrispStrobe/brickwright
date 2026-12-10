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
