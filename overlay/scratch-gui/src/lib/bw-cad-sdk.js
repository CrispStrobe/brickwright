// SPDX-License-Identifier: BSD-3-Clause
let sdk;
// The SDK's entry and its kernel keep their names when the SDK is updated, and the service worker answers such names
// from its cache first. The commit in the address makes every SDK a new address, so a page never starts an SDK whose
// other files are gone from the server. Set by PinnedCadSdkPlugin in webpack.config.js; empty without the CAD editor.
const commit = process.env.BW_CAD_SDK_COMMIT;
export const cadAssetURL = path => new URL(`static/cad-sdk/${path}${commit ? `?v=${commit}` : ''}`, document.baseURI).href;
export const loadCadSDK = () => {
    if (!sdk) sdk = import(/* webpackIgnore: true */ cadAssetURL('sdk.js')).catch(error => {
        sdk = null;
        throw error;
    });
    return sdk;
};
