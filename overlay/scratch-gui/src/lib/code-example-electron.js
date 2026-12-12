// SPDX-License-Identifier: BSD-3-Clause
// The pinned, browser-only builder ships the large listings just once per
// activity. Both language choices remain complete, independent BASIC files.
import {expandedWorkshops, previousExpandedSource} from '../../../../packages/crisp-basic/examples/assembler/electron-expanded.mjs';
import teaching from './code-example-electron.generated.js';

const expanded = expandedWorkshops.map(({id, lang, input, source}) => {
    const previous = previousExpandedSource(id, lang);
    const name = 'Starter · ' + id.toUpperCase() + ' · ' + lang.toUpperCase();
    const hint = locale => expandedWorkshops.find(row => row.id === id && row.lang === locale).hint;
    return {
        id: 'starter-' + id + '-' + lang + '-expanded',
        title: {en: name + ' · Expanded', de: name + ' · Erweitert'},
        description: {en: 'Play live. ' + hint('en'), de: 'Live spielen. ' + hint('de')},
        assemblyInput: input, source: source.trimEnd(),
        ...(previous && {previousSource: previous.trimEnd() + '\n'})
    };
});
export default [...teaching, ...expanded];
