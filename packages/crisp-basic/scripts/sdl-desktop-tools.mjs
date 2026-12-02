// SPDX-License-Identifier: BSD-3-Clause
import {posix, win32} from 'node:path';

/** Resolve the compiler's own tool siblings, including LLVM-MinGW on a host
 * where GNU objdump cannot inspect ARM64 PE images. Explicit overrides win. */
export function desktopWindowsTools(cc, environment = process.env) {
    const paths = cc.includes('\\') ? win32 : posix;
    const name = paths.basename(cc), extension = name.endsWith('.exe') ? '.exe' : '';
    const sibling = name => cc.includes('/') || cc.includes('\\') ? paths.join(paths.dirname(cc), name) : name;
    if (/clang(?:-\d+)?(?:\.exe)?$/.test(name)) {
        const triplet = /^(.*-w64-mingw32)-clang/.exec(name)?.[1];
        return {objdump: environment.OBJDUMP || sibling('llvm-objdump' + extension),
            resourceCompiler: environment.WINDRES || (triplet ? sibling(triplet + '-windres' + extension) : undefined),
            ar: environment.AR || sibling('llvm-ar' + extension),
            ranlib: environment.RANLIB || sibling('llvm-ranlib' + extension)};
    }
    const replaced = name.replace(/gcc(?:-[^.]+)?(?:\.exe)?$/, 'objdump' + extension);
    return {objdump: environment.OBJDUMP || (replaced !== name ? sibling(replaced) : 'objdump'),
        resourceCompiler: environment.WINDRES, ar: environment.AR, ranlib: environment.RANLIB};
}

/** The pinned interpreter's Windows SYS argument slots describe x86 Windows.
 * Windows ARM64 has separate integer and floating-point argument registers.
 * This host-only patch leaves x86 Windows and every other pack unchanged. */
export function patchWindowsArm64SDLSource(path, original) {
    let source = original;
    const replace = (before, after, expected = 1) => {
        if (source.split(before).length - 1 !== expected) throw new Error(`${path}: Windows ARM64 SDL patch anchor changed`);
        source = source.split(before).join(after);
    };
    if (path === 'src/bbcsdl.c') replace('#if defined __x86_64__\n#define PLATFORM "Win64"',
        '#if defined __aarch64__\n#define PLATFORM "WinARM64"\n#elif defined __x86_64__\n#define PLATFORM "Win64"');
    if (path === 'src/bbexec.c') replace('#ifdef _WIN32\n', '#if defined(_WIN32) && !defined(__aarch64__)\n', 3);
    // The pinned data file still declares these unused names without defining
    // storage. ELF tolerates the declarations; COFF emits unresolved symbols.
    // Remove only the orphan exports, preserving every data label and byte.
    if (path === 'src/bbdata_arm_64.s') {
        for (const name of ['pfont', 'savesp', 'vduptr']) replace('.global ' + name + '\n', '');
    }
    return source === original ? original :
        '/* Modified by CrispBASIC: Windows ARM64 host ABI; original notice follows. */\n' + source;
}
