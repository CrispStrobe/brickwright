// SPDX-License-Identifier: BSD-3-Clause
// Keep automated SDL launches off the desktop while honoring explicit driver choices.
if (process.platform === 'darwin') {
    process.env.SDL_VIDEODRIVER ??= 'dummy';
    process.env.SDL_MAC_BACKGROUND_APP ??= '1';
}
