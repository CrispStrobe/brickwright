// SPDX-License-Identifier: BSD-3-Clause
// Standard-mode, single-controller transfers over solved open-drain pins.
const NACK = -3;
const BUS_HELD = -4;
const STRETCH_TICKS = 200;

export async function transferI2c ({drive, read, tick}, scl, sda, address, output, inputLength) {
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
        await tick();
    };
    const start = async () => {
        await line(sda, true);
        await clockHigh();
        if (!read(sda)) throw BUS_HELD;
        await line(sda, false);
        await line(scl, false);
    };
    const stop = async () => {
        await line(sda, false);
        await clockHigh();
        await line(sda, true);
        if (!read(sda)) throw BUS_HELD;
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
        if (await clockBit(true)) throw NACK;
    };
    const receive = async last => {
        let result = 0;
        for (let index = 0; index < 8; index++) result = result * 2 + Number(await clockBit(true));
        await clockBit(last);
        return result;
    };
    try {
        await start();
        const input = [];
        if (output.length || !inputLength) {
            await send(address * 2);
            for (const byte of output) await send(byte);
        }
        if (inputLength) {
            if (output.length) await start();
            await send(address * 2 + 1);
            for (let i = 0; i < inputLength; i++) input.push(await receive(i === inputLength - 1));
        }
        await stop();
        return input;
    } catch (error) {
        if (error === NACK) {
            try { await stop(); } catch (stopError) {
                if (stopError !== BUS_HELD) throw stopError;
                return BUS_HELD;
            }
        } else if (error !== BUS_HELD) throw error;
        return error;
    }
}
