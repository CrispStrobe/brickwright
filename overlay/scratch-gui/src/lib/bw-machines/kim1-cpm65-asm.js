// SPDX-License-Identifier: BSD-3-Clause
import {createKim1CpmTerminal} from './kim1-cpm65.js';
import {kim1T} from './kim1-l10n.js';
import {drives} from './cpm65-media/profiles.mjs';
import {stageSourceDisk} from './cpm65-media/stage-source.mjs';

function availableProgramName (disk, kind) {
    const drive = drives.find(profile => profile.kind === kind);
    if (!drive) throw new Error('Unknown CP/M-65 drive');
    const entrySize = 32;
    const directoryEnd = drive.bootBytes + drive.directoryEntries * entrySize;
    const occupied = new Set();
    for (let offset = drive.bootBytes; offset < directoryEnd; offset += entrySize) {
        if (disk[offset] !== 0) continue;
        const filename = String.fromCharCode(...disk.subarray(offset + 1, offset + 12).map(byte => byte & 0x7f));
        const extension = filename.slice(8);
        if (extension === 'ASM' || extension === 'COM') occupied.add(filename.slice(0, 8).trimEnd());
    }
    let name = 'BWDEMO';
    for (let suffix = 1; occupied.has(name); suffix++) name = `BWDEMO${suffix.toString(36).toUpperCase()}`;
    return name;
}

export function createKim1CpmAsmTerminal (media, source, locale) {
    const startup = [];
    return createKim1CpmTerminal(media, locale, {
        prepareDisk: disk => {
            const kind = media.profile.diskKind;
            const name = availableProgramName(disk, kind);
            const asm = `${name}.ASM`;
            const com = `${name}.COM`;
            const prepared = stageSourceDisk(disk, kind, source, asm);
            const assemblyFailed = kim1T(locale, 'cpmAssemblyFailed', {filename: asm});
            const directoryEntry = new RegExp(`\\b${name}\\s+COM\\b`);
            const checkAssembly = pattern => output => pattern.test(output) ? null : assemblyFailed;
            // The terminal sets up the mounted disk before it sends its startup commands.
            startup.push(
                {line: `ASM ${asm} ${com}`, check: checkAssembly(/Writing binary\.\.\.[\s\S]*Done\./)},
                {line: `DIR ${com}`, check: checkAssembly(directoryEntry)},
                {line: name, check: output => output.includes(`${name}?`) ?
                    kim1T(locale, 'cpmRunFailed', {filename: com}) : null}
            );
            return prepared;
        },
        startup
    });
}
