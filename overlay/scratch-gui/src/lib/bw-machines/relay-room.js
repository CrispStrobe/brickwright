// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';
import {downloadGuestWebArtifact, guestWebMedia} from './guest-downloads.js';

export const relayRoomRevision = '590a17a09bc9f6878952d1a3f66e1494914858e7';
export const relayRoomProject = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${relayRoomRevision}/projects/punyinform-zmachine`;
export const relayRoomZip = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${relayRoomRevision}/projects/punyinform-zmachine/relay-room.zip`;
export const frotzDosZip = guestWebMedia.frotz255.url;

const frotz = {
    title: 'Frotz 2.55 DOS',
    name: 'Frotz',
    size: guestWebMedia.frotz255.size,
    sha256: guestWebMedia.frotz255.sha256,
    directory: 'frotz255',
    files: ['frotz.exe', 'COPYING.txt']
};

const lesson = {
    title: 'Relay Room',
    name: 'Relay Room',
    url: relayRoomZip,
    size: 41393,
    sha256: '5309d3fc0bb9abaa01ce3a03d0f41125e5d6746f97a46332ec33ee4f9f27e926',
    files: ['RELAY.Z5', 'RELAY.INF', 'LICGAME.TXT', 'LICPUNY.TXT']
};

export function createRelayRoomMachine (floppy, signal, archive, localLesson) {
    return createFreedosGuest(floppy, {
        title: 'Relay Room (DOS)',
        machine: 'i8086',
        readFiles: async () => {
            const interpreter = await readFreedosGuestPackage(archive, frotz, signal);
            signal?.throwIfAborted();
            const story = localLesson ?? await downloadGuestWebArtifact(lesson, signal);
            const files = await readFreedosGuestPackage(story, lesson, signal);
            return [...interpreter, ...files];
        },
        startup: ['FROTZ RELAY.Z5']
    }, signal);
}
