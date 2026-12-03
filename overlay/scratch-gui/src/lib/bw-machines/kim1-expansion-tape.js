// SPDX-License-Identifier: BSD-3-Clause
export function startKim1ExpansionTape (board, partId, tape) {
    const setups = {
        'ram-check': ['setBackplane', [
            {kind: 'kim-2', address: 0x2000}, {kind: 'kim-3', address: 0x4000},
            {kind: 'kim-3b', address: 0x6000}
        ]],
        video: ['setK1008', 0x2000],
        'memory-map': ['setMemoryCard', tape.image],
        'sd-read': ['mountSD', tape.image],
        'corsham-read': ['mountCorshamDisk', tape.image]
    };
    if (!Object.hasOwn(setups, tape.preset) ||
        !board.setDeviceControl(partId, ...setups[tape.preset]) ||
        !board.setDeviceControl(partId, 'key', 'GO')) {
        throw new Error('The KIM-1 could not start the paper-tape program.');
    }
}
