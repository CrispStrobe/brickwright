// SPDX-License-Identifier: BSD-3-Clause
import path from 'node:path';

/** Compare already-canonical filesystem paths using their host path rules.
 * Runtime/archive resource names remain POSIX strings; filesystem realpaths
 * use platform separators, drive letters and UNC roots. Resolve symlinks
 * before this check. The directory itself is not an ordinary child file.
 */
export function isFileWithinDirectory(directory, filename, paths = path) {
    if (!paths.isAbsolute(directory) || !paths.isAbsolute(filename)) return false;
    const relative = paths.relative(directory, filename);
    return relative !== '' && relative !== '..' &&
        !relative.startsWith('..' + paths.sep) && !paths.isAbsolute(relative);
}
