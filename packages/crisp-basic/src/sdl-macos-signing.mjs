// SPDX-License-Identifier: BSD-3-Clause
import {spawnSync} from 'node:child_process';

const keys = new Set(['identity', 'keychain', 'entitlements', 'notarizationProfile', 'notarizationKeychain']);
const value = (input, name) => {
    if (input === undefined || input === '') return undefined;
    if (typeof input !== 'string' || /[\x00-\x1f\x7f]/.test(input) || !input.trim())
        throw new TypeError(`Invalid macOS signing ${name}`);
    return input;
};

/** Credentials stay in the user's keychain; this interface accepts a profile
 * name only. An explicit Developer ID is required before any network request. */
export function macOSSigningConfiguration(options, environment = process.env) {
    options ??= {identity: environment.CRISP_BASIC_MACOS_SIGN_IDENTITY,
        keychain: environment.CRISP_BASIC_MACOS_SIGN_KEYCHAIN,
        entitlements: environment.CRISP_BASIC_MACOS_ENTITLEMENTS,
        notarizationProfile: environment.CRISP_BASIC_MACOS_NOTARIZE_PROFILE,
        notarizationKeychain: environment.CRISP_BASIC_MACOS_NOTARIZE_KEYCHAIN};
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('macOS signing must be an options object');
    for (const key of Object.keys(options)) if (!keys.has(key)) throw new TypeError(`Unknown macOS signing option: ${key}`);
    const config = Object.fromEntries([...keys].map(key => [key, value(options[key], key)]));
    config.identity ??= '-';
    config.mode = config.identity === '-' ? 'ad-hoc' : 'developer-id';
    if (config.mode === 'developer-id' && !/^(?:Developer ID Application: .+|[a-fA-F0-9]{40})$/.test(config.identity))
        throw new Error('macOS distribution signing requires a Developer ID Application identity or its certificate SHA-1');
    if (config.mode === 'ad-hoc' && (config.keychain || config.entitlements || config.notarizationProfile || config.notarizationKeychain))
        throw new Error('macOS keychain, entitlements and notarization require an explicit Developer ID Application identity');
    if (config.notarizationKeychain && !config.notarizationProfile) throw new Error('macOS notarization keychain requires a profile');
    return Object.freeze(config);
}

export function macOSSigningArguments(path, config, {entitlements} = {}) {
    return ['--force', '--sign', config.identity,
        ...(config.mode === 'ad-hoc' ? ['--timestamp=none'] : ['--timestamp', '--options', 'runtime']),
        ...(config.keychain ? ['--keychain', config.keychain] : []),
        ...(config.mode === 'developer-id' && entitlements ? ['--entitlements', entitlements] : []), path];
}

export function macOSNotaryArguments(action, subject, config) {
    if (config.mode !== 'developer-id' || !config.notarizationProfile) throw new Error('Notarization requires Developer ID signing and a keychain profile');
    if (!['submit', 'log'].includes(action)) throw new Error('Unsupported notarization operation');
    return ['notarytool', action, subject, '--keychain-profile', config.notarizationProfile,
        ...(config.notarizationKeychain ? ['--keychain', config.notarizationKeychain] : []),
        ...(action === 'submit' ? ['--wait', '--timeout', '20m', '--output-format', 'json'] : [])];
}

export function runMacOSSigningTool(command, args, {timeout = 120000} = {}) {
    const result = spawnSync(command, args, {stdio: ['ignore', 'pipe', 'pipe'], timeout, maxBuffer: 8 << 20});
    // Do not forward the child-process error object, which retains arguments.
    if (result.error || result.signal || result.status !== 0)
        throw new Error(`macOS distribution command failed: ${command}; ${result.error?.code || result.signal || `exit ${result.status}`}`);
    return result;
}

export function verifyMacOSDeveloperID(path) {
    const result = runMacOSSigningTool('/usr/bin/codesign', ['--display', '--verbose=4', path]);
    const details = result.stderr.toString('utf8');
    if (!/^Authority=Developer ID Application:/m.test(details) || !/^Timestamp=.+/m.test(details) || !/flags=0x[0-9a-f]+\([^\n]*runtime/i.test(details))
        throw new Error('macOS artifact lacks a Developer ID Application signature, secure timestamp or hardened runtime');
}
