import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
    classicBluetoothAllowed,
    distributionChannel,
    isAppleAppStoreBuild,
    isDirectDistributionBuild,
    remoteCodePolicy,
    remoteExtensionsAllowed,
    remoteMachineImagesAllowed,
    remoteToolchainsAllowed
} from '../overlay/scratch-gui/src/lib/distribution-policy.js';

function withEnv(overrides, fn) {
    const keys = [
        'BW_DISTRIBUTION_CHANNEL',
        'BW_REMOTE_CODE_POLICY',
        'BW_REMOTE_EXTENSIONS_POLICY',
        'BW_REMOTE_TOOLCHAINS_POLICY',
        'BW_REMOTE_MACHINE_IMAGES_POLICY'
    ];
    const saved = Object.fromEntries(keys.map(k => [k, process.env[k]]));
    for (const k of keys) {
        if (overrides[k] === undefined) delete process.env[k];
        else process.env[k] = overrides[k];
    }
    try {
        return fn();
    } finally {
        for (const k of keys) {
            if (saved[k] === undefined) delete process.env[k];
            else process.env[k] = saved[k];
        }
    }
}

test('direct channel enables all features by default', () => {
    withEnv({}, () => {
        assert.equal(distributionChannel(), 'direct');
        assert.equal(isDirectDistributionBuild(), true);
        assert.equal(isAppleAppStoreBuild(), false);
        assert.equal(remoteCodePolicy(), 'allow');
        assert.equal(remoteExtensionsAllowed(), true);
        assert.equal(remoteToolchainsAllowed(), true);
        assert.equal(remoteMachineImagesAllowed(), true);
        assert.equal(classicBluetoothAllowed(), true);
    });
});

test('apple-app-store channel denies all remote code and Classic BT by default', () => {
    withEnv({ BW_DISTRIBUTION_CHANNEL: 'apple-app-store' }, () => {
        assert.equal(distributionChannel(), 'apple-app-store');
        assert.equal(isAppleAppStoreBuild(), true);
        assert.equal(isDirectDistributionBuild(), false);
        assert.equal(remoteCodePolicy(), 'deny');
        assert.equal(remoteExtensionsAllowed(), false);
        assert.equal(remoteToolchainsAllowed(), false);
        assert.equal(remoteMachineImagesAllowed(), false);
        assert.equal(classicBluetoothAllowed(), false);
    });
});

test('microsoft-store defaults to allow and google-play defaults to deny', () => {
    withEnv({ BW_DISTRIBUTION_CHANNEL: 'microsoft-store' }, () => {
        assert.equal(distributionChannel(), 'microsoft-store');
        assert.equal(remoteCodePolicy(), 'allow');
        assert.equal(classicBluetoothAllowed(), true);
    });
    withEnv({ BW_DISTRIBUTION_CHANNEL: 'google-play' }, () => {
        assert.equal(distributionChannel(), 'google-play');
        assert.equal(remoteCodePolicy(), 'deny');
        assert.equal(classicBluetoothAllowed(), true);
    });
});

test('iOS App Store config omits MFi ExternalAccessory protocols and framework', () => {
    const plist = readFileSync(new URL('../apps/tauri/src-tauri/Info.ios.plist', import.meta.url), 'utf8');
    const conf = JSON.parse(readFileSync(new URL('../apps/tauri/src-tauri/tauri.conf.json', import.meta.url), 'utf8'));
    assert.doesNotMatch(plist, /<key>UISupportedExternalAccessoryProtocols<\/key>/);
    assert.ok(conf.bundle.iOS.frameworks.includes('CoreBluetooth'));
    assert.ok(!conf.bundle.iOS.frameworks.includes('ExternalAccessory'));
});

test('release.yml and mobile.yml enforce apple-app-store deny on Apple store jobs and direct allow on direct jobs', () => {
    const releaseYml = readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8');
    const mobileYml = readFileSync(new URL('../.github/workflows/mobile.yml', import.meta.url), 'utf8');
    assert.match(releaseYml, /channel:\s*\[direct,\s*apple-app-store\]/);
    assert.match(releaseYml, /macos-direct:/);
    assert.match(releaseYml, /entitlements-direct\.plist/);
    assert.match(mobileYml, /channel:\s*\[direct,\s*apple-app-store\]/);
    assert.match(mobileYml, /web-build-apple-app-store/);
    assert.match(mobileYml, /web-build-direct/);
});
