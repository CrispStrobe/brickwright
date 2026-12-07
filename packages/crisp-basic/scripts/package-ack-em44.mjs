// SPDX-License-Identifier: BSD-3-Clause
import {stageEm44Package, verifyEm44Package} from '../src/ack-em44-package.mjs';

const [source, destination, ...rest] = process.argv.slice(2);
if (!source || !destination || rest.length || (source.startsWith('-') && source !== '--verify')) {
    console.error('Usage: node scripts/package-ack-em44.mjs ACK_INSTALL DESTINATION\n' +
        '       node scripts/package-ack-em44.mjs --verify PACKAGE_ROOT');
    process.exitCode = 2;
} else {
    try {
        const result = source === '--verify' ? await verifyEm44Package(destination) :
            await stageEm44Package(source, destination);
        console.log(JSON.stringify({root: result.root, files: result.manifest.files.length,
            manifestSha256: result.manifestSha256}, null, 2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
