// SPDX-License-Identifier: BSD-3-Clause
// Standard-mode, single-controller byte transfers. Releasing either line
// leaves its pull-up and any other devices in control of the solved level.
const NACK = -3;
const BUS_HELD = -4;
const STRETCH_TICKS = 200;

export async function transferI2cByte ({drive, read, tick}, scl, sda, address, octet) {
    const line = async (pin, high) => {
        drive(pin, high);
        await tick();
    };
    const clockHigh = async () => {
        await line(scl, true);
        for (let elapsed = 0; !read(scl); elapsed++) {
            if (elapsed === STRETCH_TICKS) throw BUS_HELD;
            await tick();
        }
        // Keep the high interval even if the target released SCL late.
        await tick();
    };
    const clockBit = async high => {
        await line(sda, high);
        await clockHigh();
        const value = read(sda);
        await line(scl, false);
        return value;
    };
    const send = async byte => {
        for (let mask = 128; mask !== 0; mask >>= 1) await clockBit(Boolean(byte & mask));
        return !(await clockBit(true));
    };
    const receive = async () => {
        let result = 0;
        for (let index = 0; index < 8; index++) result = result * 2 + Number(await clockBit(true));
        await clockBit(true); // A single-byte read ends with a controller NACK.
        return result;
    };
    let started = false;
    try {
        await line(sda, true);
        await clockHigh();
        if (!read(sda)) return BUS_HELD;
        await line(sda, false);
        started = true;
        await line(scl, false);
        let result = NACK;
        const reading = octet === undefined;
        if (await send(address * 2 + Number(reading))) {
            if (reading) result = await receive();
            else if (await send(octet)) result = 0;
        }
        await line(sda, false);
        await clockHigh();
        await line(sda, true);
        return read(sda) ? result : BUS_HELD;
    } catch (error) {
        if (error !== BUS_HELD) throw error;
        if (started) await line(sda, true);
        return BUS_HELD;
    }
}
