/**
 * Capabilities selected when webpack builds a distribution.
 *
 * `BW_DISTRIBUTION_CHANNEL` selects the target distribution channel:
 *   - `direct` (default): GitHub Releases / Pages / manual downloads (all features).
 *   - `apple-app-store`: iOS and Mac App Store (remote code denied, sandboxed).
 *   - `microsoft-store`: Microsoft Store (defaults to `allow`, overridable per policy).
 *   - `google-play`: Google Play Store (defaults to `deny`, overridable per policy).
 *
 * `BW_REMOTE_CODE_POLICY` remains the convenient umbrella. The three narrower
 * build variables may override it independently, so a store artifact can refuse
 * URL extensions without also hiding pinned machine lessons or the separately
 * disclosed optional compiler download. Webpack replaces every expression with
 * a string literal: none of these policies can be changed at runtime.
 */
const VALID_CHANNELS = ['direct', 'apple-app-store', 'microsoft-store', 'google-play'];
const STORE_DENY_CHANNELS = ['apple-app-store', 'google-play'];

export const distributionChannel = () => {
    const ch = process.env.BW_DISTRIBUTION_CHANNEL || 'direct';
    return VALID_CHANNELS.includes(ch) ? ch : 'direct';
};

export const isAppleAppStoreBuild = () => distributionChannel() === 'apple-app-store';
export const isDirectDistributionBuild = () => distributionChannel() === 'direct';

const defaultPolicyForChannel = () =>
    (STORE_DENY_CHANNELS.includes(distributionChannel()) ? 'deny' : 'allow');

const policy = value => {
    if (value === 'deny') return 'deny';
    if (value === 'allow') return 'allow';
    return defaultPolicyForChannel();
};

export const remoteExtensionsPolicy = () =>
    policy(process.env.BW_REMOTE_EXTENSIONS_POLICY || process.env.BW_REMOTE_CODE_POLICY);
export const remoteToolchainsPolicy = () =>
    policy(process.env.BW_REMOTE_TOOLCHAINS_POLICY || process.env.BW_REMOTE_CODE_POLICY);
export const remoteMachineImagesPolicy = () =>
    policy(process.env.BW_REMOTE_MACHINE_IMAGES_POLICY || process.env.BW_REMOTE_CODE_POLICY);

export const remoteExtensionsAllowed = () => remoteExtensionsPolicy() === 'allow';
export const remoteToolchainsAllowed = () => remoteToolchainsPolicy() === 'allow';
export const remoteMachineImagesAllowed = () => remoteMachineImagesPolicy() === 'allow';

// Classic Bluetooth (RFCOMM / EV3 / NXT) is unavailable under Mac App Store
// App Sandbox and iOS (without MFi). Hide it in Apple App Store builds so
// users and reviewers never hit a dead connection path.
export const classicBluetoothAllowed = () => !isAppleAppStoreBuild();

// Compatibility helpers describe the aggregate profile. New call sites should
// ask for the particular capability they use.
export const remoteCodeAllowed = () => remoteExtensionsAllowed() &&
    remoteToolchainsAllowed() && remoteMachineImagesAllowed();
export const remoteCodeRestricted = () => !remoteCodeAllowed();
export const remoteCodePolicy = () => remoteCodeAllowed() ? 'allow' : 'deny';
