// SPDX-License-Identifier: BSD-3-Clause
// The MOS entry points, line buffers and keyboard protocol have only been
// qualified with this pair. The filenames and the order of selection do not matter.
const supported = {
    'b63f851d79498f598999d923b7c9f62e2525c34f0b9cd2d4b328b89d622dcda4': 'os',
    '45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079': 'basic'
};

export const electronRoms = async files => {
    if (files.length !== 2 || files.some(file => file.size !== 16384)) {
        throw Error('Select both 16 KiB ROMs together.');
    }
    const pair = {};
    await Promise.all(files.map(async file => {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const kind = supported[Array.from(hash, b => b.toString(16).padStart(2, '0')).join('')];
        if (!kind || pair[kind]) throw Error('Expected Electron OS and BASIC II ROMs.');
        pair[kind] = bytes;
    }));
    return pair;
};
