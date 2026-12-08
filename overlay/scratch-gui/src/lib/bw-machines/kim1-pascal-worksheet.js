// SPDX-License-Identifier: BSD-3-Clause
import {kim1T} from './kim1-l10n.js';

export const KIM1_PASCAL_TARGET = 'kim1-cpm65-pascal-m';

const starter = 'program Demo;\nbegin\n  writeln(6*7)\nend.\n';

export function createKim1PascalWorksheet (loadMedia, locale, attachTerminal, source = starter) {
    return {
        language: 'pascal-m',
        machine: 'kim1',
        compilerTarget: KIM1_PASCAL_TARGET,
        text: source,
        title: kim1T(locale, 'cpmPascalWorksheet'),
        run: async (source, {signal, isCurrent, publishTerminal}) => {
            const {createKim1PascalSourceTerminal} = await import('./kim1-cpm65.js');
            if (!isCurrent()) return;
            const media = await loadMedia(signal);
            if (!isCurrent()) return;
            const session = await createKim1PascalSourceTerminal(media, source, locale);
            await prepareKim1WorksheetTerminal(session, attachTerminal, {signal, isCurrent, publishTerminal});
        }
    };
}

export async function prepareKim1WorksheetTerminal (session, attachTerminal,
    {signal, isCurrent, publishTerminal = attach => attach()}) {
    if (signal?.aborted || !isCurrent()) {
        session.dispose();
        return;
    }
    let release;
    const stop = () => release?.();
    signal?.addEventListener('abort', stop, {once: true});
    try {
        publishTerminal(() => { release = attachTerminal(session); });
        if (isCurrent()) await session.prepare(signal);
    } finally {
        signal?.removeEventListener('abort', stop);
        if (!isCurrent()) stop();
        if (!release) session.dispose();
    }
}
