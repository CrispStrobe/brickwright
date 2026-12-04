// SPDX-License-Identifier: BSD-3-Clause
import {saveDiskImage} from './disk-image-download.js';

export function saveXkimDiskImage (filename, bytes, isOpen) {
    return saveDiskImage(filename, bytes, isOpen, {allowBrowserShare: true});
}
