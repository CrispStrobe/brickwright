// SPDX-License-Identifier: BSD-3-Clause
// Full SDL packaging has a separate platform catalog from the headless host.
import {nativeTarget, verifyNativeBinary} from './native-targets.mjs';
import {verifyMachONativeExecutable, verifyPeNativeExecutable} from '../src/compiler-native-artifacts.mjs';

// Inputs to the native Linux builder, shared with desktop SDK staging.
export const linuxSDLBuildInputs = [
    'scripts/build-sdl-native.mjs', 'scripts/native-targets.mjs', 'scripts/sdl-native-targets.mjs',
    'sdl/upstream.lock.json', 'sdl/patch-upstream.mjs', 'sdl/source-loader.h', 'sdl/launcher.c', 'sdl/launch-entry.h'
];

export const linuxSDLDependencies = [
    {library: 'libSDL2-2.0.so.0', package: 'libsdl2-dev'},
    {library: 'libSDL2_ttf-2.0.so.0', package: 'libsdl2-ttf-dev'},
    {library: 'libSDL2_net-2.0.so.0', package: 'libsdl2-net-dev'}
];

export const linuxSDLSourceNotices = [
    'include/SDL2_gfxPrimitives_font.h', 'include/stb_image.h', 'include/dr_mp3.h',
    'include/SDL_stbimage.h', 'src/SDL2_gfxPrimitives.c', 'src/SDL2_rotozoom.c', 'src/flood.c'
];

export const SDL_NATIVE_TARGETS = Object.freeze([
    'linux-x64', 'linux-arm64', 'linux-armv7', 'macos-x64', 'macos-arm64', 'windows-x64', 'windows-arm64'
]);
export function hostSDLTarget(platform = process.platform, architecture = process.arch) {
    return `${platform === 'darwin' ? 'macos' : platform === 'win32' ? 'windows' : platform}-${architecture === 'arm' ? 'armv7' : architecture}`;
}
export function sdlNativeTarget(name = hostSDLTarget()) {
    if (!SDL_NATIVE_TARGETS.includes(name)) throw new Error(`Unsupported native SDL target ${name}; choose ${SDL_NATIVE_TARGETS.join(', ')}`);
    if (name.startsWith('linux-')) return {...nativeTarget(name), platform: 'linux', runtime: 'bbcsdl', launcher: 'launcher', extension: '', packageFormat: 'self-extracting'};
    const architecture = name.endsWith('-arm64') ? 'arm64' : 'x64';
    const windows = name.startsWith('windows-');
    return {name, architecture, platform: windows ? 'win32' : 'darwin', flags: [],
        assemblerSource: architecture === 'arm64' ? 'bbasmb_arm_64' : 'bbasmb_x86_64',
        dataSource: architecture === 'arm64' ? 'bbdata_arm_64.s' : 'bbdata_x86_64.nas',
        nasm: architecture === 'x64', runtime: windows ? 'bbcsdl.exe' : 'bbcsdl',
        launcher: windows ? 'launcher.exe' : 'launcher', extension: windows ? '.exe' : '.app.zip',
        packageFormat: windows ? 'self-extracting' : 'macos-app-zip'};
}
export function verifySDLNativeBinary(bytes, target) {
    if (target.platform === 'darwin') return verifyMachONativeExecutable(bytes, target.architecture);
    if (target.platform === 'win32') return verifyPeNativeExecutable(bytes, target.architecture);
    return verifyNativeBinary(bytes, target);
}
