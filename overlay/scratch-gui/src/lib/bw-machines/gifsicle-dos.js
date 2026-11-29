// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';

export const gifsicleDownload = 'https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/util/gifsicle.zip';
export const gifsicleLicenseUrl = 'https://github.com/kohler/gifsicle/blob/v1.92/README.md';
export const cwsdpmiDownload = 'https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/tools/cwsdpmi.zip';

const gifsicle = {
    title: 'FreeDOS gifsicle 1.92a', name: 'gifsicle', size: 901649,
    sha256: 'c4e3b58aa8cfce6c71784a46ce121a1de0e22420efff769b5c01a3dc1a4f6485',
    files: ['UTIL/GIFSICLE/gifsicle.exe', 'UTIL/GIFSICLE/COPYING']
};
const cwsdpmi = {
    title: 'FreeDOS CWSDPMI 7a', name: 'CWSDPMI', size: 163241,
    sha256: '6ae65336f780e54dee889b5ac865992cf72738717aff5565ef84ccba3459e141',
    files: ['BIN/CWSDPR0.EXE', 'DOC/CWSDPMI/COPYING.CWS']
};
// Two original 24x16 GIF frames. The amber block moves 12 pixels to the right.
const frames = [
    'R0lGODdhGAAQAIEAABQeK/+qMAAAAAAAACwAAAAAGAAQAEAIMgABCBxIsKDBggESKkx4sKHDhxAjSpxIcOFCigAsKsTIsaPHjhoZUgwZACPJjyhTqgwIADs=',
    'R0lGODdhGAAQAIEAABQeK/+qMAAAAAAAACwAAAAAGAAQAEAIMgABCBxIsKDBgwgFBljIcGHChxAjSpxIkWDDhhUvMqzIsaPHjhodUgwZIGPIjyhTQgwIADs='
];
export const gifsicleCommand = 'GIFSICLE --delay=8 ONE.GIF --delay=24 TWO.GIF --optimize=2 --loopcount=0 --output=DEMO.GIF';

export function createGifsicleMachine (floppy, signal, archive, extender) {
    return createFreedosGuest(floppy, {
        title: 'gifsicle 1.92a (DOS)',
        async readFiles () {
            const [program, [binary, notice]] = await Promise.all([
                readFreedosGuestPackage(archive, gifsicle),
                readFreedosGuestPackage(extender, cwsdpmi)
            ]);
            return [...program, {...binary, name: 'CWSDPMI.EXE'}, notice, ...frames.map((frame, index) => ({
                name: index ? 'TWO.GIF' : 'ONE.GIF',
                bytes: Uint8Array.from(atob(frame), byte => byte.charCodeAt(0))
            }))];
        },
        startup: ['CWSDPMI -p -s-', 'ECHO Building DEMO.GIF...', gifsicleCommand,
            'IF EXIST DEMO.GIF ECHO DEMO.GIF ready']
    }, signal);
}
