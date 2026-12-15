import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import downloadBlob from '../overlay/scratch-gui/src/lib/download-blob.js';

const root = path.resolve(import.meta.dirname, '..');
const native = path.join(root, 'apps/tauri/src-tauri');
const read = relative => readFileSync(path.join(native, relative), 'utf8');

test('LAN sharing is token-scoped, selected-file-only, expiring, and GET-only', () => {
    const source = read('src/share_server.rs');
    assert.match(source, /Uuid::new_v4\(\)/);
    assert.match(source, /first != format!\("GET \{expected_path\} HTTP\/1\.1"\)/);
    assert.match(source, /minutes\.clamp\(1, 30\)/);
    assert.match(source, /"Cache-Control", "no-store"/);
    assert.match(source, /"Content-Disposition"/);
    assert.doesNotMatch(source, /read_dir|serve_dir|"POST |"PUT /);
});

test('macOS native sharing uses the system picker, which exposes AirDrop and installed share targets', () => {
    const source = read('src/macos_share.m');
    assert.match(source, /NSSharingServicePicker/);
    assert.match(source, /fileURLWithPath/);
    assert.match(source, /showRelativeToRect/);
});

test('Apple depth capture is honest, synchronized, calibrated, and tightly packed', () => {
    const source = read('plugins/depth-capture/ios/Sources/DepthCapture/DepthCapturePlugin.swift');
    assert.match(source, /supportsFrameSemantics\(\.sceneDepth\)/);
    assert.match(source, /frame\.capturedImage/);
    assert.match(source, /scene\.depthMap/);
    assert.match(source, /packedRowBytes = CVPixelBufferGetWidth\(buffer\) \* bytesPerPixel/);
    for (const field of ['depthFormat', 'confidenceFormat', 'intrinsics', 'pose', 'timestamp']) {
        assert.match(source, new RegExp(`"${field}"`));
    }
    assert.match(source, /"RGB only"/);
});

test('camera and LAN permission declarations are purpose-limited and do not request Photos access', () => {
    for (const plist of ['Info.plist', 'Info.ios.plist']) {
        const source = read(plist);
        assert.match(source, /NSCameraUsageDescription/);
        assert.match(source, /NSLocalNetworkUsageDescription/);
        assert.doesNotMatch(source, /NSPhotoLibrary(?:Add)?UsageDescription/);
    }
});

test('browser sharing downloads after an ordinary failure, but preserves cancellation and session ownership', async context => {
    const blob = new Blob(['camera capture'], {type: 'image/png'});
    const filename = 'capture.png';
    for (const [label, error, retire, expectedDownloads] of [
        ['current share failure', new Error('share unavailable'), false, 1],
        ['cancelled share', new DOMException('User cancelled', 'AbortError'), false, 0],
        ['retired export', new Error('share unavailable'), true, 0]
    ]) {
        await context.test(label, async t => {
            let current = true;
            let shared;
            const downloads = [];
            for (const [key, value] of Object.entries({
                window: {},
                navigator: {
                    async share (data) {
                        shared = data;
                        if (retire) current = false;
                        throw error;
                    },
                    msSaveOrOpenBlob: (...args) => downloads.push(args)
                }
            })) {
                const previous = Object.getOwnPropertyDescriptor(globalThis, key);
                Object.defineProperty(globalThis, key, {value, configurable: true});
                t.after(() => {
                    if (previous) Object.defineProperty(globalThis, key, previous);
                    else delete globalThis[key];
                });
            }
            await downloadBlob(filename, blob, {isCurrent: () => current});
            assert.equal(shared.title, filename);
            assert.equal(shared.files.length, 1);
            assert.equal(shared.files[0].name, filename);
            assert.equal(await shared.files[0].text(), 'camera capture');
            assert.deepEqual(downloads, expectedDownloads ? [[blob, filename]] : []);
        });
    }
});

test('camera costumes become real stored assets', () => {
    const bridge = readFileSync(path.join(root, 'overlay/scratch-gui/src/lib/tauri-bridge.js'), 'utf8');
    assert.match(bridge, /storage\.createAsset\(/);
    assert.match(bridge, /storage\.AssetType\.ImageBitmap/);
    assert.match(bridge, /vm\.addCostume\(md5/);
});
