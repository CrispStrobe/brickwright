/**
 * The vendored Scratch Link Swift stays byte-identical to upstream.
 *
 * Its whole value is being the REFERENCE implementation: where our Rust server
 * and this disagree, this one is right by definition. A local "small fix" here
 * would quietly turn that into an opinion, and the next person to audit our
 * server against it would be auditing against us.
 *
 * If upstream must change, change the pin in the README and these hashes in the
 * same commit, with the licence of the new snapshot re-checked — Scratch
 * relicensed from BSD-3 to AGPL-3.0 on 2024-11-25, and this snapshot
 * (2022-02-18) predates that deliberately.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';

const DIR = path.resolve(import.meta.dirname, '../apps/tauri/src-tauri/vendor/scratch-link-swift');
const PLUGIN = path.resolve(import.meta.dirname,
    '../apps/tauri/src-tauri/plugins/scratchlink-original/ios/Sources/ScratchLinkOriginal');
// Select the system Swift shim, which uses the active Xcode toolchain.
const swiftCompiler = '/usr/bin/swiftc';
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');

/** sha256 of every vendored file, as fetched from bricklife/scratch-link
 *  @ f78273b9003bc0272dbcfb8a39a5a1358de89007. */
const EXPECTED = {
    'BLESession.swift':
        '9f8662298645b3b9507b83be094ff893d5226d4c67bbd2baa6b079d3f31827f1',
    'BTSession.swift':
        '1deb0c9b770141380b65dd12bffbb74fdd09ffde8f10ca377c68ffae27da9d5a',
    'CBCentralManagerDelegateHelper.swift':
        '6771274864af0e3b0dc4bbd53782e7e66a09cd9f0c40064b6cc50ebaf097abca',
    'CBPeripheralDelegateHelper.swift':
        '9b0bbda96369ce8686af7757e97df1502d650769dad48394bacc1e263ad70eaf',
    'DispatchSemaphore.swift':
        '577667ef6198152e65ebdb44f4e887b3bbc022f35da4e8e7339c2bfd9325e15a',
    'EncodingHelpers.swift':
        '459474d4e43df88935675dd11f206bd02122aefc74de609f3586f9233c784838',
    'GATTHelpers.swift':
        'ca0eb09693477cb7cff56909e991fb44eb604e1aa86ae6c4bfcfa223efff6f82',
    'JSONRPCError.swift':
        'ef76bfc3008dad26db275b7d88f7600a42677e0863fa2c7095d034ce9a4a03ef',
    'RSSI.swift':
        '7f23cdeaa919a977d8f4a9d9cf1050d48f938e6a1026d26ba74dc739bf4233fe',
    'Session.swift':
        '43d7ecb800f18a02f125f06e8839bf76f5944704bc51ce741f4b21516c795c3c',
    'LICENSE':
        '8d7c41e0bba6db4070714002851a5d16edc08f3918ed8badb510b4ce9246da8f',
};

test('every vendored Swift source is unmodified', () => {
    for (const [name, want] of Object.entries(EXPECTED)) {
        const file = name === 'LICENSE' ? path.join(DIR, name) : path.join(DIR, 'Sources', name);
        assert.equal(sha(file), want,
            `${name} differs from upstream — the point of vendoring it is that it does not`);
    }
});

test('nothing extra has been added to Sources', () => {
    // A new file here would compile into the "reference" implementation while
    // being ours, which is the same problem as editing one.
    const actual = readdirSync(path.join(DIR, 'Sources')).filter(f => f.endsWith('.swift')).sort();
    const expected = Object.keys(EXPECTED).filter(k => k !== 'LICENSE').sort();
    assert.deepEqual(actual, expected);
});

test('the licence and its obligations are shipped with the code', () => {
    const licence = readFileSync(path.join(DIR, 'LICENSE'), 'utf8');
    assert.match(licence, /BSD|Redistribution/i);
    assert.match(licence, /Scratch Foundation/);
    assert.match(licence, /Neither the name/, 'the third clause is an obligation, not decoration');
    // Clause 3 and the trademark file are why we ship code and no branding.
    readFileSync(path.join(DIR, 'TRADEMARK'), 'utf8');
    const readme = readFileSync(path.join(DIR, 'README.md'), 'utf8');
    assert.match(readme, /f78273b9003bc0272dbcfb8a39a5a1358de89007/, 'the pin must be recorded');
    assert.match(readme, /2024-11-25|AGPL/, 'the relicence date is why this snapshot is pinned');
});

test('the patch that makes it compile is recorded, not silently applied', () => {
    // Sources/ stays byte-identical so it can be audited against. But the
    // snapshot is from 2022 and does NOT build against a modern SDK: Apple made
    // CBCharacteristic.service and CBService.peripheral weak optionals in
    // iOS 15 / macOS 12, and BLESession.swift:431 dereferences both. Compiled
    // under Swift 6.2 it is the ONE line that fails.
    //
    // So the fix lives in patches/ and is applied to a build copy. If someone
    // later "fixes" Sources/ directly, the integrity test above catches it; if
    // someone drops the patch, this one does.
    const patch = readFileSync(path.join(DIR, 'patches/0001-modern-corebluetooth-optionals.patch'), 'utf8');
    assert.match(patch, /BLESession\.swift/);
    assert.match(patch, /service\?\.peripheral\?/, 'the fix is optional-chaining');
    assert.match(patch, /iOS 15|macOS 12/, 'and must say WHY, or it reads as a style change');

    const readme = readFileSync(path.join(DIR, 'README.md'), 'utf8');
    assert.match(readme, /SerializationError/,
        'the two stub modules are load-bearing — without them the imports do not resolve');
    assert.match(readme, /IOBluetooth/,
        'BTSession is macOS-only and cannot ship on iOS; that must not be rediscovered');
});

test('the build recipe records what was verified, not what was assumed', () => {
    // Each of these cost a real experiment. Losing them means the next attempt
    // re-derives them through 20-minute CI iOS jobs, which is what this whole
    // exercise was trying to avoid.
    const readme = readFileSync(path.join(DIR, 'README.md'), 'utf8');
    assert.match(readme, /symlink/i, 'SwiftPM following a symlink is why no copy of the tree is needed');
    assert.match(readme, /BTSession\.swift/, 'excluding the macOS-only session is required');
    assert.match(readme, /tauri-plugin-share/, 'the working plugin template is in this repo');
    assert.match(readme, /didReceiveText/, 'the inbound seam must be named, or it gets reimplemented');
});

test('regenerating current Swift output leaves source files intact', () => {
    const generator = path.resolve(import.meta.dirname, '../scripts/gen-scratchlink-swift.mjs');
    execFileSync(process.execPath, [generator, '--check']);
    const dir = path.join(PLUGIN, 'vendored');
    const files = readdirSync(dir).filter(name => name.endsWith('.swift'));
    const snapshot = () => files.map(name => {
        const {ino, mtimeMs} = statSync(path.join(dir, name));
        return [ino, mtimeMs];
    });
    const before = snapshot();
    execFileSync(process.execPath, [generator]);
    assert.deepEqual(snapshot(), before);
});

test('the generated Swift scanner uses the guarded manufacturer matcher', () => {
    execFileSync(process.execPath, [
        path.resolve(import.meta.dirname, '../scripts/gen-scratchlink-swift.mjs'),
        '--check'
    ]);
    const scanner = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(scanner, /matchesManufacturerAdvertisement\(deviceData, companyIdentifier: id,/);
});

test('the Swift matcher checks identifiers, payload lengths, and masks', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-matcher-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const main = path.join(dir, 'main.swift');
    const runner = path.join(dir, 'matcher-test');
    writeFileSync(main, `
import Foundation

let company: UInt16 = 0x1234
let advertisement = Data([0x34, 0x12, 0x4f, 0x02])
let slice = Data([0xff]) + advertisement

precondition(matchesManufacturerAdvertisement(advertisement, companyIdentifier: company,
    prefix: [], mask: []), "company-only matches a complete identifier")
precondition(matchesManufacturerAdvertisement(slice.dropFirst(), companyIdentifier: company,
    prefix: [0x40], mask: [0xf0]), "masked prefix matches even with a nonzero starting index")
precondition(!matchesManufacturerAdvertisement(advertisement, companyIdentifier: 0x3412,
    prefix: [], mask: []), "company identifier is little-endian")
precondition(!matchesManufacturerAdvertisement(advertisement.prefix(1), companyIdentifier: company,
    prefix: [], mask: []), "incomplete identifier does not match")
precondition(!matchesManufacturerAdvertisement(advertisement, companyIdentifier: company,
    prefix: [0x4f, 0x02, 0x03], mask: [0xff, 0xff, 0xff]), "short payload does not match")
precondition(!matchesManufacturerAdvertisement(advertisement, companyIdentifier: company,
    prefix: [0x4f], mask: []), "mask length must match prefix length")
`);
    execFileSync(swiftCompiler, [path.join(PLUGIN, 'ManufacturerAdvertisement.swift'), main, '-o', runner]);
    execFileSync(runner);
});

test('the generated Swift session can abandon unfinished BLE work', () => {
    const session = readFileSync(path.join(PLUGIN, 'vendored/Session.swift'), 'utf8');
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(session, /requests\.close\(\)/);
    assert.doesNotMatch(session, /sessionSemaphore/);
    assert.match(ble, /if central\.state == \.poweredOn, central\.isScanning \{ central\.stopScan\(\) \}/);
    assert.match(ble, /connectedPeripheral \?\? connectingPeripheral/);
    assert.match(ble, /notificationChanges\.removeAll\(\)/);
});

test('the generated Swift session releases GATT requests when its peripheral drops', () => {
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(ble, /didDisconnectPeripheral[^\n]*\n[^\n]*peripheral == connectedPeripheral \|\| peripheral == connectingPeripheral/);
    const loss = ble.match(/private func connectionWasLost[\s\S]*?^    }/m)?.[0];
    assert.ok(loss);
    assert.match(loss, /connectionCompletion = nil[\s\S]*connection\?\(nil, error\)/);
    assert.match(loss, /characteristicDiscoveryCompletion\.removeAll\(\)[\s\S]*discoveries\.values[\s\S]*callback\(nativeError\)/);
    assert.match(loss, /valueUpdateHandlers\.removeAll\(\)[\s\S]*reads\.values[\s\S]*callback\(nativeError\)/);
    assert.match(loss, /if established \|\| scanning \{\n\s+do \{\n\s+try sendErrorNotification\(error\)/);
});

test('the generated Swift session guards against stale discovery and connection callbacks', () => {
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(ble, /if central\.state == \.resetting \{\n\s+connectionWasLost\("Bluetooth is resetting"\)/);
    assert.match(ble, /if btState == \.unavailable \{\n\s+connectionWasLost/);
    assert.match(ble, /guard discovery\.isScanning, central\.isScanning else \{ return \}/);
    assert.match(ble, /didConnect peripheral: CBPeripheral\) \{\n\s+guard peripheral == connectingPeripheral/);
    assert.match(ble, /didDiscoverCharacteristicsFor[^\n]*\n\s+guard peripheral == connectedPeripheral/);
});

test('the Swift request queue preserves order and closes without waiting for a reply', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-queue-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const main = path.join(dir, 'main.swift');
    const runner = path.join(dir, 'queue-test');
    writeFileSync(main, `
import Foundation

func drainUntil(_ condition: () -> Bool) {
    let deadline = Date().addingTimeInterval(1)
    while !condition() && Date() < deadline {
        RunLoop.main.run(until: Date().addingTimeInterval(0.01))
    }
    precondition(condition(), "queue did not advance")
}

let queue = ScratchLinkRequestQueue()
var order: [Int] = []
var finishFirst: (() -> Void)?
var finishSecond: (() -> Void)?
queue.enqueue { finish in order.append(1); finishFirst = finish }
queue.enqueue { finish in order.append(2); finishSecond = finish }
queue.enqueue { finish in order.append(3); finish() }
precondition(order == [1], "the second request waits for the first reply")
finishFirst?()
queue.enqueue { finish in order.append(4); finish() }
precondition(order == [1], "new work must also wait for the callback to unwind")
drainUntil { order == [1, 2] }
finishFirst?()
precondition(order == [1, 2], "a duplicate completion does not advance the queue")
finishSecond?()
drainUntil { order == [1, 2, 3, 4] }

var finishPending: (() -> Void)?
queue.enqueue { finish in finishPending = finish }
queue.enqueue { _ in preconditionFailure("queued work ran after close") }
queue.close()
queue.close()
finishPending?()
queue.enqueue { _ in preconditionFailure("closed queue accepted new work") }
RunLoop.main.run(until: Date().addingTimeInterval(0.02))
precondition(queue.closed, "closing does not wait for the pending reply")
`);
    execFileSync(swiftCompiler, [path.join(PLUGIN, 'ScratchLinkRequestQueue.swift'), main, '-o', runner]);
    execFileSync(runner);
});

test('the generated Swift session confirms subscriptions through the peripheral delegate', () => {
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(ble, /didUpdateNotificationStateFor[^\n]*\n[^\n]*peripheral == connectedPeripheral[^\n]*\n\s+notificationChanges\.resolve/);
    assert.match(ble, /changeNotifications\(true, withParams: params, completion: completion\)/);
    assert.match(ble, /changeNotifications\(false, withParams: params, completion: completion\)/);
    assert.match(ble, /if startNotifications \{\n\s+self.setNotifications\(true,[^\n]*\n\s+completion\(error == nil \? json : nil, error\)/);
    assert.match(ble, /if error == nil && wasNotifying \{/);
    assert.ok(ble.includes('json["serviceId"] = characteristic.service?.uuid.uuidString'));
    assert.ok(ble.includes('json["characteristicId"] = characteristic.uuid.uuidString'));
    assert.match(ble, /notificationChanges\.removeAll\(failingWith: error\)/);
});

test('Swift notification changes wait for confirmation and handle errors and disconnects', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-notifications-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const runner = path.join(dir, 'notification-test');
    execFileSync(swiftCompiler, [
        path.join(PLUGIN, 'ScratchLinkNotificationChanges.swift'),
        path.join(PLUGIN, 'vendored/JSONRPCError.swift'),
        path.join(import.meta.dirname, 'fixtures/scratchlink-notifications/main.swift'),
        '-o', runner
    ], {timeout: 30000});
    execFileSync(runner, {timeout: 5000});
});

test('Swift GATT writes validate mode and size and route acknowledgement and capacity callbacks', () => {
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(ble, /withResponse \?\? !endpoint\.properties\.contains\(\.writeWithoutResponse\)/);
    assert.match(ble, /guard endpoint\.properties\.contains\(requiredProperty\)/);
    assert.match(ble, /maximumWriteValueLength\(for: writeType\)\n\s+guard buffer\.count <= maximum/);
    assert.match(ble, /didWriteValueFor[^\n]*\n[^\n]*peripheral == connectedPeripheral[^\n]*\n\s+writes\.acknowledge/);
    assert.match(ble, /peripheralIsReady\(toSendWriteWithoutResponse[^\n]*\n[^\n]*peripheral == connectedPeripheral[^\n]*\n[^\n]*peripheral\.canSendWriteWithoutResponse[^\n]*\n\s+writes\.transmitCapacityAvailable/);
    assert.match(ble, /writes\.removePending\(\)/);
    assert.match(ble, /writes\.removePending\(failingWith: error\)/);
});

test('Swift GATT writes wait for acknowledgement or transmit capacity and release pending work', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-writes-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const runner = path.join(dir, 'write-test');
    execFileSync(swiftCompiler, [
        path.join(PLUGIN, 'ScratchLinkWrites.swift'),
        path.join(PLUGIN, 'vendored/JSONRPCError.swift'),
        path.join(import.meta.dirname, 'fixtures/scratchlink-writes/main.swift'),
        '-o', runner
    ], {timeout: 30000});
    execFileSync(runner, {timeout: 5000});
});

test('Swift service changes retire the connection and stale service instances cannot consume callbacks', () => {
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(ble, /didModifyServices[^\n]*\n[^\n]*peripheral == connectedPeripheral[\s\S]*?connectionWasLost\("Bluetooth services changed[^\n]*\n\s+central\.cancelPeripheralConnection\(peripheral\)/);
    assert.match(ble, /forKey: ObjectIdentifier\(service\),\n\s+callback: onCharacteristicsDiscovered/);
    assert.match(ble, /characteristicDiscoveryCompletion\.removeValue\(forKey: ObjectIdentifier\(service\)\)/);
    assert.match(ble, /let peripheralId = UUID\(uuidString: peripheralIdString\)/);
    const services = ble.match(/case "getServices":[\s\S]*?^        default:/m)?.[0];
    assert.ok(services);
    assert.match(services, /peripheral\.state == \.connected/);
    assert.match(services, /UUID\(uuidString: text\) == peripheral\.identifier/);
    assert.match(services, /allowedServices\?\.contains\(uuid\) == true && GATTHelpers\.getBlockListStatus\(ofUUID: uuid\) != \.Exclude/);
    assert.match(services, /completion\(visible\.map \{ GATTHelpers\.canonicalUUIDString\(\$0\.uuid\) \}, nil\)/);
});

test('Swift GATT aliases normalize CoreBluetooth UUID widths and preserve the blocklist', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-gatt-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const runner = path.join(dir, 'gatt-test');
    execFileSync(swiftCompiler, [
        path.join(PLUGIN, 'vendored/GATTHelpers.swift'),
        path.join(import.meta.dirname, 'fixtures/scratchlink-gatt/main.swift'),
        '-o', runner
    ], {timeout: 30000});
    execFileSync(runner, {timeout: 5000});
});

test('a Swift transport termination emits a close scoped to the current session', () => {
    const plugin = readFileSync(path.join(PLUGIN, 'ScratchLinkOriginalPlugin.swift'), 'utf8');
    assert.match(plugin, /session\.onTransportClosed = \{ \[weak self\] reason in\n\s+guard let self, self\.sessionId == args\.sessionId/);
    assert.match(plugin, /args\.channel\.send\(\["sessionId": args\.sessionId, "code": 1011, "reason": reason\]/);
});

test('Swift discovery tags results, stops the native scan and keeps a completed scan selectable', () => {
    const ble = readFileSync(path.join(PLUGIN, 'vendored/BLESession.swift'), 'utf8');
    assert.match(ble, /discovery\.start\(scanId: scanId\)[\s\S]*?self\.stopNativeScan\(\)[\s\S]*?params\["scanId"\] = scanId[\s\S]*?sendRemoteRequest\("discoverDidFinish"/);
    assert.match(ble, /guard discovery\.record\(peripheral, id: uuid\)[^\n]*\n[^\n]*peripheralData\["scanId"\] = discovery\.scanId/);
    assert.match(ble, /guard let peripheral = discovery\.candidate\(peripheralId\)/);
    assert.match(ble, /stopDiscovery\(keepingCandidates: true\)[^\n]*\n\s+central\.connect\(peripheral\)/);
    assert.match(ble, /let scanning = discovery\.isScanning\n\s+stopDiscovery\(keepingCandidates: false\)/);
    assert.match(ble, /override func sessionWasClosed\(\)[\s\S]*?stopDiscovery\(keepingCandidates: false\)/);
});

test('Swift discovery expires once and distinguishes retained selections from cancelled scans', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-discovery-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const runner = path.join(dir, 'discovery-test');
    execFileSync(swiftCompiler, [
        path.join(PLUGIN, 'ScratchLinkDiscovery.swift'),
        path.join(import.meta.dirname, 'fixtures/scratchlink-discovery/main.swift'),
        '-o', runner
    ], {timeout: 30000});
    execFileSync(runner, {timeout: 5000});
});

test('the generated Swift session exchanges JSON-RPC frames over the production socket shim', {
    skip: process.platform !== 'darwin' && 'needs swiftc (macOS)'
}, t => {
    const dir = mkdtempSync(path.join(tmpdir(), 'brickwright-scratchlink-rpc-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const object = path.join(dir, 'PerfectWebSockets.o');
    const runner = path.join(dir, 'rpc-test');
    execFileSync(swiftCompiler, [
        '-parse-as-library', '-emit-module', '-emit-object', '-module-name', 'PerfectWebSockets',
        '-emit-module-path', path.join(dir, 'PerfectWebSockets.swiftmodule'),
        path.join(PLUGIN, '../PerfectWebSockets/Shim.swift'), '-o', object
    ], {timeout: 30000});
    execFileSync(swiftCompiler, [
        '-I', dir, object,
        path.join(PLUGIN, 'vendored/Session.swift'),
        path.join(PLUGIN, 'vendored/JSONRPCError.swift'),
        path.join(PLUGIN, 'ScratchLinkRequestQueue.swift'),
        path.join(import.meta.dirname, 'fixtures/scratchlink-session/main.swift'),
        '-o', runner
    ], {timeout: 30000});
    execFileSync(runner, {timeout: 5000});
});
