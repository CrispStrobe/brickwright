// SPDX-License-Identifier: MIT

export const drives = [
    {kind: 'spi', bootBytes: 8192, blockSize: 4096, directoryEntries: 1024, allocationBytes: 2, rawBytes: 33554432, file: 'spi.raw', tape: 'bootsd.pap', disk: 'diskimage.raw', mount: 'mountSD',
        original: {bytes: 33556529, sha256: '156090198dfda6b4edd82320c80fa05a543f057f0f267c451e85bbcf041fad7d'}},
    {kind: 'corsham', bootBytes: 6656, blockSize: 2048, directoryEntries: 128, allocationBytes: 1, rawBytes: 512512, file: 'corsham.dsk', tape: 'bootsdshield.pap', disk: 'CPM-BOOT.DSK', mount: 'mountCorshamDisk',
        original: {bytes: 514318, sha256: 'cbdba313cc503995d80009b194253cce589cfeed76cc9668a1de2b83a926f0e0'}},
    {kind: 'k1013', bootBytes: 6656, blockSize: 2048, directoryEntries: 128, allocationBytes: 1, rawBytes: 512512, file: 'k1013.imd', tape: 'boot.pap', disk: 'diskimage.imd', mount: 'mountK1013',
        original: {bytes: 426488, sha256: '9b3fe45a55136d993f8ec8e8b2e7e235df4b864a27dd549b7702eb6e71083534'}}
];

export function rawDisk(machine, kind) {
    switch (kind) {
        case 'spi': return machine.sdCard.image;
        case 'corsham': return machine.corshamDisk.image;
        case 'k1013': return machine.k1013.chip.drives[0].image;
    }
}
