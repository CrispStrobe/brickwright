// SPDX-License-Identifier: BSD-3-Clause
import {stageEm22Package, verifyEm22Package} from '../src/ack-em44-package.mjs';

const [source, destination, ...rest] = process.argv.slice(2);
if (!source || !destination || rest.length || (source.startsWith('-') && source !== '--verify')) {
    console.error('Usage: node scripts/package-ack-em22.mjs ACK_INSTALL DESTINATION\n' +
        '       node scripts/package-ack-em22.mjs --verify PACKAGE_ROOT');
    process.exitCode = 2;
} else {
    try {
        const result = source === '--verify' ? await verifyEm22Package(destination) :
            await stageEm22Package(source, destination);
        console.log(JSON.stringify({root: result.root, files: result.manifest.files.length,
            manifestSha256: result.manifestSha256}, null, 2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
