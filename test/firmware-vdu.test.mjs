// SPDX-License-Identifier: BSD-3-Clause
import assert from "node:assert/strict";
import test from "node:test";
import {connectFirmwareVdu, createFirmwareVdu, FIRMWARE_VDU_CHUNK} from "../overlay/scratch-gui/src/lib/bw-debug/firmware-vdu.js";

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

test("display subscribers wake for bytes, the first overflow and reset, then detach", () => {
    const stream = createFirmwareVdu(2);
    const updates = [];
    const unsubscribe = stream.subscribe(() => updates.push([stream.epoch, stream.read(0)]));
    assert.deepEqual(updates, []);
    stream.append(0);
    stream.append(255);
    stream.append(33);
    stream.append(44);
    stream.reset();
    unsubscribe();
    stream.append(55);
    assert.deepEqual(updates, [
        [0, {bytes: Uint8Array.of(0), overflow: false}],
        [0, {bytes: Uint8Array.of(0, 255), overflow: false}],
        [0, {bytes: Uint8Array.of(0, 255), overflow: true}],
        [1, {bytes: new Uint8Array(), overflow: false}]
    ]);
});

test("an idle display bridge waits for bytes, batches writes and discards a pending read on close", () => {
    const source = createFirmwareVdu();
    const messages = [];
    let closed = false;
    const port = {postMessage: message => messages.push(message), close: () => { closed = true; }};
    const pending = new Map();
    let next = 0;
    const bridge = connectFirmwareVdu(source, port, {
        schedule: callback => { pending.set(++next, callback); return next; },
        cancel: id => pending.delete(id)
    });
    const read = offset => port.onmessage({data: {type: "read", offset}});
    read(0);
    assert.deepEqual(messages, []);
    assert.equal(pending.size, 0);
    source.append(0);
    source.append(255);
    assert.equal(pending.size, 1);
    const [[id, send]] = pending;
    pending.delete(id);
    send();
    assert.deepEqual(messages, [{bytes: Uint8Array.of(0, 255), overflow: false}]);
    read(2);
    assert.equal(pending.size, 0);
    source.append(27);
    assert.equal(pending.size, 1);
    source.reset();
    bridge.close();
    source.append(1);
    assert.equal(pending.size, 0);
    assert.equal(messages.length, 1);
    assert.equal(port.onmessage, null);
    assert.equal(closed, true);
});

test("SDL status is scoped to the current firmware screen epoch", () => {
    const source = createFirmwareVdu();
    const statuses = [];
    const port = {close() {}, postMessage() {}};
    const bridge = connectFirmwareVdu(source, port, {
        schedule: () => assert.fail("status messages do not schedule graphics delivery"),
        cancel: () => {},
        onStatus: status => statuses.push(status)
    });
    const report = value => port.onmessage({data: {type: "status", value}});
    report("ready");
    report("unknown");
    source.reset();
    report("failed");
    bridge.close();
    assert.deepEqual(statuses, ["ready"]);
    assert.equal(port.onmessage, null);
});

function bridgeFixture (postMessage = () => {}) {
    const source = createFirmwareVdu();
    const status = [];
    let closed = 0;
    const port = {postMessage, close () { closed++; }};
    const bridge = connectFirmwareVdu(source, port, {schedule: () => 1, cancel () {},
        onStatus: value => status.push(value)});
    return {source, port, bridge, status, closed: () => closed,
        read: offset => port.onmessage({data: {type: "read", offset}})};
}

test("a closed bridge cannot report delayed SDL status and closes its port only once", () => {
    const {bridge, port, status, closed} = bridgeFixture();
    const queued = port.onmessage;
    bridge.close();
    bridge.close();
    queued({data: {type: "status", value: "failed"}});
    assert.deepEqual(status, []);
    assert.equal(closed(), 1);
});

test("wrong offsets stop the bridge and ask the Controller to fall back", () => {
    for (const offset of [-1, 0.5, "0", Number.NaN, Number.MAX_SAFE_INTEGER]) {
        const {read, status, closed} = bridgeFixture();
        read(offset);
        assert.deepEqual(status, ["failed"]);
        assert.equal(closed(), 1);
    }
});

test("a broken graphics transfer reports failure without throwing into the app", () => {
    const {source, read, status, closed} = bridgeFixture(() => { throw new Error("could not transfer bytes"); });
    source.append(22);
    read(0);
    assert.deepEqual(status, ["failed"]);
    assert.equal(closed(), 1);
});

test("an unreadable message closes the port and selects the preview once", () => {
    const {port, status, closed} = bridgeFixture();
    const queuedMessageError = port.onmessageerror;
    assert.equal(typeof queuedMessageError, "function");
    queuedMessageError();
    queuedMessageError();
    assert.deepEqual(status, ["failed"]);
    assert.equal(closed(), 1);
    assert.equal(port.onmessageerror, null);
});
