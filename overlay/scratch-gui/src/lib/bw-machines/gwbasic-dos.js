// SPDX-License-Identifier: BSD-3-Clause
import {gwBasicProfile} from '../bw-matrix/code-languages.js';
import {dosText} from './freedos-guest.js';
import {readDosFloppyFiles, writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {localFloppyMedia} from './local-floppy.js';

const programName = 'PROG.BAS';

export function gwBasicCode ({config, fetcher}) {
    const {bytes: floppy} = fetcher(config.slots.floppy);
    const program = readDosFloppyFiles(floppy).find(file => file.name === programName);
    if (!program) throw new Error('The GW-BASIC floppy is missing PROG.BAS.');
    return {
        language: 'basic', machine: gwBasicProfile.device, title: config.title,
        basicProfile: gwBasicProfile, text: new TextDecoder().decode(program.bytes).replace(/\r\n?/g, '\n'),
        rebuild: (text, signal) => {
            signal?.throwIfAborted();
            if (!text.trim() || text.length > 16384) throw new Error('Choose nonempty GW-BASIC source up to 16 KiB.');
            if (/[^\x09\x0a\x0d\x20-\x7e]/.test(text)) throw new Error('GW-BASIC source must be plain ASCII.');
            const bytes = dosText(text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n'));
            return localFloppyMedia(config, writeDosFloppyFiles(floppy, [{name: programName, bytes}]));
        }
    };
}
