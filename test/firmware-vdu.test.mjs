// SPDX-License-Identifier: BSD-3-Clause
import assert from "node:assert/strict";
import test from "node:test";
import {createFirmwareVdu, FIRMWARE_VDU_CHUNK} from "../overlay/scratch-gui/src/lib/bw-debug/firmware-vdu.js";

test("the firmware display replays fragmented VDU with unchanged control and high bytes", () => {
    const stream = createFirmwareVdu();
    const prefix = [22, 1, 25, 4, 0];
    const suffix = [255, 0, 27, 10, 13];
    prefix.forEach(byte => stream.append(byte));
    const first = stream.read(0).bytes;
    suffix.forEach(byte => stream.append(byte));
    const second = stream.read(first.length).bytes;
    assert.deepEqual([...first, ...second], [...prefix, ...suffix]);
    first[0] = 0;
    assert.deepEqual([...stream.read(0).bytes], [...prefix, ...suffix]);
});

test("capture reports overflow without dropping a prefix or carrying bytes into another run", () => {
    const stream = createFirmwareVdu(FIRMWARE_VDU_CHUNK + 1);
    for (let i = 0; i < FIRMWARE_VDU_CHUNK; i++) stream.append(25);
    stream.append(8);
    assert.equal(stream.read(FIRMWARE_VDU_CHUNK).overflow, false);
    stream.append(137);
    const first = stream.read(0);
    assert.equal(first.bytes.length, FIRMWARE_VDU_CHUNK);
    assert.equal(first.overflow, false);
    assert.deepEqual(stream.read(first.bytes.length), {bytes: Uint8Array.of(8), overflow: true});
    assert.equal(stream.read(-1), null);
    assert.equal(stream.read(first.bytes.length + 2), null);
    stream.reset();
    assert.equal(stream.epoch, 1);
    assert.deepEqual(stream.read(0), {bytes: new Uint8Array(), overflow: false});
    stream.append(0);
    assert.deepEqual(stream.read(0).bytes, Uint8Array.of(0));
});
