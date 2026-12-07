// SPDX-License-Identifier: BSD-3-Clause
// Mode 0, MSB first. Change output while the clock is low and sample high.
export async function transferSpi ({drive, read, tick}, clk, mosi, miso, cs, output) {
    drive(cs, true);
    drive(clk, false);
    drive(mosi, false);
    await tick();
    drive(cs, false);
    await tick();
    const input = [];
    for (const byte of output) {
        let octet = 0;
        for (let mask = 128; mask; mask >>= 1) {
            drive(mosi, Boolean(byte & mask));
            await tick();
            drive(clk, true);
            await tick();
            octet = octet * 2 + Number(miso !== null && read(miso));
            drive(clk, false);
            await tick();
        }
        input.push(octet);
    }
    drive(cs, true);
    await tick();
    return input;
}
