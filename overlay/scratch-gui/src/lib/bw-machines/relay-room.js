// SPDX-License-Identifier: BSD-3-Clause
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';
import {downloadGuestWebArtifact} from './guest-downloads.js';

export const relayRoomRevision = '6ac428ac24f2f80bed5dc605ce0828ca711a3080';
export const relayRoomProject = `https://github.com/CrispStrobe/brickwright-media-lab/tree/${relayRoomRevision}/projects/punyinform-zmachine`;
export const relayRoomZip = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${relayRoomRevision}/projects/punyinform-zmachine/relay-room.zip`;
export const frotzDosZip = 'https://www.ifarchive.org/if-archive/infocom/interpreters/frotz/frotz255.zip';

const frotz = {
    title: 'Frotz 2.55 DOS',
    name: 'Frotz',
    size: 75550,
    sha256: '08f4102752f3e0db26d0b61fc8ff62e18a00f6d37eba46f5bd02bf676165f153',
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
            const interpreter = await readFreedosGuestPackage(archive, frotz);
            signal?.throwIfAborted();
            const story = localLesson ?? await downloadGuestWebArtifact(lesson, signal);
            const files = await readFreedosGuestPackage(story, lesson);
            return [...interpreter, ...files];
        },
        startup: ['FROTZ RELAY.Z5']
    }, signal);
}
