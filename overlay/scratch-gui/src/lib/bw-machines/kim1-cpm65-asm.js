// SPDX-License-Identifier: BSD-3-Clause
import {createKim1CpmTerminal} from './kim1-cpm65.js';
import {kim1T} from './kim1-l10n.js';
import {stageSourceDisk} from './cpm65-media/stage-source.mjs';

const diskKind = {sdcard: 'spi', sdshield: 'corsham', k1013: 'k1013'};

export function createKim1CpmAsmTerminal (media, source, locale) {
    const kind = diskKind[media.profile.id];
    const failUnless = (pattern, message) => output => pattern.test(output) ? null : kim1T(locale, message);
    return createKim1CpmTerminal(media, locale, {
        prepareDisk: disk => stageSourceDisk(disk, kind, source),
        startup: [
            {line: 'ASM BWDEMO.ASM BWDEMO.COM', check: failUnless(/Writing binary\.\.\.[\s\S]*Done\./, 'cpmAssemblyFailed')},
            {line: 'DIR BWDEMO.COM', check: failUnless(/BWDEMO\s+COM/, 'cpmAssemblyFailed')},
            {line: 'BWDEMO', check: output => /BWDEMO\?/.test(output) ? kim1T(locale, 'cpmRunFailed') : null}
        ]
    });
}
