// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

function verifyMenuColours(bitmap, {label, bounds, foreground, background, minimumBackground}) {
    const dataOffset = bitmap.readUInt32LE(10);
    const width = bitmap.readInt32LE(18);
    const height = bitmap.readInt32LE(22);
    const [left, top, right, bottom] = bounds;
    assert.ok(width >= right && height >= bottom && bitmap.readUInt16LE(28) === 24,
        'Expected a 24-bit menu screenshot');
    const stride = (width * 3 + 3) & ~3;
    let foregroundPixels = 0, backgroundPixels = 0;
    for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
            const pixel = dataOffset + (height - 1 - y) * stride + x * 3;
            const colour = bitmap.readUIntLE(pixel, 3);
            if (colour === foreground) foregroundPixels++;
            if (colour === background) backgroundPixels++;
        }
    }
    assert.ok(foregroundPixels >= 8 && backgroundPixels >= minimumBackground,
        `Expected legible ${label} (text pixels: ${foregroundPixels}, background pixels: ${backgroundPixels})`);
}

export function verifyFileMenuColours(bitmap, dark) {
    const theme = dark ? 'dark' : 'light';
    // The pinned font and preview scale place New and disabled Save here.
    for (const [label, top, bottom, foreground] of [
        ['New', 32, 50, dark ? 0xffffff : 0x000000],
        ['Save', 70, 87, dark ? 0xb8b8b8 : 0x686868],
    ]) {
        verifyMenuColours(bitmap, {label: `${theme} File menu ${label}`, bounds: [34, top, 90, bottom],
            foreground, background: dark ? 0x404040 : 0xf0f0f0, minimumBackground: 450});
    }
}

export function verifyRunMenuColours(bitmap, dark) {
    const theme = dark ? 'dark' : 'light';
    const background = dark ? 0x404040 : 0xf0f0f0;
    verifyMenuColours(bitmap, {label: `${theme} Run Program`, bounds: [267, 32, 378, 49],
        foreground: dark ? 0xffffff : 0x000000, background, minimumBackground: 1000});
    verifyMenuColours(bitmap, {label: `${theme} disabled Stop`, bounds: [267, 89, 320, 105],
        foreground: dark ? 0xb8b8b8 : 0x686868, background, minimumBackground: 500});
}

export function verifyFileMenuHoverColours(title, row, dark, {windows = false, linux = false} = {}) {
    const theme = dark ? 'dark' : 'light';
    const foreground = dark ? 0xffffff : 0x001f3f;
    // The pinned SDL software renderer uses a different XOR blend on Windows.
    const background = windows ? (dark ? 0x40bfbf : 0x78f1ff) : (dark ? 0x407f7f : 0x80ffff);
    const toolbarBackground = dark ? 0x404040 : 0xf0f0f0;
    verifyMenuColours(title, {label: `${theme} hovered File title`, bounds: [4, 5, 39, 23],
        foreground: dark ? 0xffffff : 0x000000, background: toolbarBackground, minimumBackground: 300});
    verifyMenuColours(title, {label: `${theme} File focus outline`, bounds: [0, 2, 41, 5],
        foreground: dark ? 0x007fff : 0x0080ff, background: toolbarBackground, minimumBackground: 32});
    if (linux) verifyMenuColours(title, {label: `${theme} disabled toolbar Save`, bounds: [64, 36, 89, 61],
        foreground: dark ? 0x7f7f7f : 0xb0b0b0, background: toolbarBackground, minimumBackground: 200});
    verifyMenuColours(row, {label: `${theme} highlighted New row`, bounds: [34, 32, 90, 50],
        foreground, background, minimumBackground: 450});
}

export const uiInput = `CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN
probeSample%+=1
IF probeSample%=20 THEN
OSCLI "SCREENSAVE light-title-hover.bmp"
PROCprobeEvent(&401,17,9,""):probeStage%=1:probeSample%=0
ENDIF
ENDIF
WHEN 1:
IF a%(0)=4 THEN
probeSample%+=1
IF probeSample%=1 THEN OSCLI "SCREENSAVE light-file-menu.bmp"
IF probeSample%=8 THEN OSCLI "SCREENSAVE light-row-hover.bmp":PROCprobeEvent(&300,27,0,""):probeStage%=2
ENDIF
WHEN 2:
IF a%(0)=0 THEN PROCprobeEvent(&401,251,9,""):probeStage%=3
WHEN 3:
IF a%(0)=4 THEN OSCLI "SCREENSAVE light-run-menu.bmp":PROCprobeEvent(&300,27,0,""):probeStage%=4
WHEN 4:
IF a%(0)=0 THEN PROCprobeEvent(&401,193,9,""):probeStage%=5
WHEN 5:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"d"):probeStage%=6:probeSample%=0
WHEN 6:
IF a%(0)=0 THEN
probeSample%+=1
IF probeSample%=1 THEN OSCLI "SCREENSAVE dark-mode.bmp"
IF probeSample%=20 THEN
OSCLI "SCREENSAVE dark-title-hover.bmp"
PROCprobeEvent(&401,17,9,""):probeStage%=7:probeSample%=0
ENDIF
ENDIF
WHEN 7:
IF a%(0)=4 THEN
probeSample%+=1
IF probeSample%=1 THEN OSCLI "SCREENSAVE dark-file-menu.bmp"
IF probeSample%=8 THEN OSCLI "SCREENSAVE dark-row-hover.bmp":PROCprobeEvent(&300,27,0,""):probeStage%=8
ENDIF
WHEN 8:
IF a%(0)=0 THEN PROCprobeEvent(&401,251,9,""):probeStage%=9
WHEN 9:
IF a%(0)=4 THEN OSCLI "SCREENSAVE dark-run-menu.bmp":PROCprobeEvent(&300,27,0,""):probeStage%=10
WHEN 10:
IF a%(0)=1 THEN
OSCLI "SCREENSAVE keyword-tooltip.bmp"
PROCprobeEvent(&300,&4000004F,0,"")
probeStage%=11
ENDIF
WHEN 11:
IF a%(0)=0 THEN PROCprobeEvent(&100,0,0,""):probeStage%=12
ENDCASE`;

const sdlideMenus = [['File', 17], ['Edit', 62], ['Utilities', 121], ['Options', 193], ['Run', 251], ['Help', 302]];
const menuTrials = 5;

export const menuTimingSetup = `DIM menuX%(${sdlideMenus.length - 1})
menuX%()=${sdlideMenus.map(([, x]) => x).join(',')}
menuTimingFile%=OPENOUT("menu-timing.csv"):CLOSE#menuTimingFile%:probeWarmup%=0`;

export const checkHiddenSDL = driver => `LOCAL probeDriver%%, probeFlags%
SYS "SDL_GetCurrentVideoDriver" TO probeDriver%%
IF probeDriver%%=0 THEN ERROR 254,"Missing SDL video driver"
IF $$probeDriver%%<>"${driver}" THEN ERROR 254,"Unexpected SDL video driver"
SYS "SDL_GetWindowFlags",@hwnd% TO probeFlags%
IF (probeFlags% AND &C)<>&8 THEN ERROR 254,"Expected a hidden SDL window"
`;

export const checkHiddenCocoa = checkHiddenSDL('cocoa');

// Flush the first Linux listing before waiting for the host's readiness
// marker. The renderer's VDU output goes through a buffered pipe.
export const menuTimingInput = (readyFile, hiddenDriver, profile, platform = process.platform) => `CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN
IF probeSample%=0 THEN
${platform === 'win32' ? `probeWarmup%+=1
IF probeWarmup%<20 THEN ENDPROC` : `${platform === 'linux' ? 'SYS "fflush",0\n' : ''}SYS "access","${readyFile}",0 TO probeFile%
IF probeFile% THEN ENDPROC`}
ENDIF
${hiddenDriver ? checkHiddenSDL(hiddenDriver) : ''}PROCprobeEvent(&401,menuX%(probeSample% MOD ${sdlideMenus.length}),9,"")
probeStage%=1
ENDIF
WHEN 1:
IF a%(0)=4 THEN
SYS "SDL_GetPerformanceCounter" TO probeStop%%
SYS "SDL_GetPerformanceFrequency" TO probeFrequency%%
REM Commit each sample before seeking another menu, so timeouts retain evidence.
menuTimingFile%=OPENUP("menu-timing.csv")
PTR#menuTimingFile%=EXT#menuTimingFile%
BPUT#menuTimingFile%,STR$(1000*(probeStop%%-probeStart%%)/probeFrequency%%)+CHR$10;
CLOSE#menuTimingFile%
probeSample%+=1
PROCprobeEvent(&300,27,0,"")
probeStage%=2
ENDIF
WHEN 2:
IF a%(0)=0 THEN
IF probeSample%<${sdlideMenus.length * menuTrials} THEN probeStage%=0:ENDPROC
${profile ? 'PROCprobeReport\n' : ''}PROCprobeEvent(&100,0,0,"")
probeStage%=3
ENDIF
ENDCASE`;

export function summarizeMenuTimes(csv) {
    const samples = csv.trim().split('\n').map(Number);
    assert.equal(samples.length, sdlideMenus.length * menuTrials, 'Expected one timing per menu on each pass');
    assert.ok(samples.every(ms => Number.isFinite(ms) && ms > 0), 'Expected positive menu timings');
    return Object.fromEntries(sdlideMenus.map(([name], index) => {
        const timesMs = samples.filter((_, n) => n % sdlideMenus.length === index);
        const sorted = timesMs.toSorted((a, b) => a - b);
        return [name, {timesMs, medianMs: sorted[Math.floor(sorted.length / 2)], maxMs: sorted.at(-1)}];
    }));
}

// Provide the pointer position for the File and Run menus and the
// PRINT tooltip. The dummy driver has no hardware pointer to query.
export const uiMouse = `WHEN 5:
CASE probeStage% OF
WHEN 0,6: r%(0)=34:r%(1)=2*(@vdu%!212-9):r%(2)=0
WHEN 1,7:
IF probeSample%>1 THEN r%(0)=80:r%(1)=2*(@vdu%!212-39):r%(2)=0 ELSE r%(0)=34:r%(1)=2*(@vdu%!212-9):r%(2)=0
WHEN 2,3,8,9: r%(0)=502:r%(1)=2*(@vdu%!212-9):r%(2)=0
WHEN 10: r%(0)=170:r%(1)=1012:r%(2)=0
OTHERWISE: MOUSE r%(0),r%(1),r%(2)
ENDCASE
rc%=3`;

// The first Run goes through SDLIDE's normal asynchronous child command.
// Linux uses an invalid executable that still passes an access check.
export const recoverySetup = 'probeStage%=50:recoveryDue%=0';
export const recoveryInput = (linux = false) => `CASE probeStage% OF
WHEN 50:
IF a%(0)=0 THEN
${linux ? `SYS "rename", @lib$+"../bbcsdl", @lib$+"../bbcsdl.recovery-original" TO recoveryResult%
IF recoveryResult% THEN ERROR 254,"Cannot move the preview child interpreter"
SYS "rename", @lib$+"../bbcsdl.recovery-invalid", @lib$+"../bbcsdl" TO recoveryResult%` :
        'SYS "chmod", @lib$+"../bbcsdl", &180 TO recoveryResult%'}
IF recoveryResult% THEN ERROR 254,"Cannot prepare a failing preview child interpreter"
PROCprobeEvent(&401,251,9,""):probeStage%=51
ENDIF
ENDPROC
WHEN 51:
IF a%(0)=4 THEN
${linux ? 'PROCprobeRunMenu\n' : ''}PROCprobeEvent(&303,0,0,"r"):probeStage%=52
ENDIF
ENDPROC
WHEN 52:
REM SDLIDE polls its message box with INKEY(5) after drawing the dialog.
IF a%(0)=5 THEN
OSCLI "SCREENSAVE first-run-alert.bmp"
PROCprobeEvent(&300,13,0,""):probeStage%=53:recoveryDue%=TIME+20
ENDIF
ENDPROC
WHEN 53:
IF a%(0)=0 AND TIME>=recoveryDue% THEN probeStage%=0
ENDPROC
ENDCASE`;
export const recoveryRetry = (linux, savedBytes) => `probeFile%=OPENIN("chained.bmp")
IF probeFile% CLOSE#probeFile%:ERROR 254,"First Run unexpectedly reached the child program"
probeFile%=OPENIN("hello.bbc")
IF probeFile%=0 THEN ENDPROC
recoveryBytes%=EXT#probeFile%:CLOSE#probeFile%
IF recoveryBytes%<>${savedBytes} THEN ENDPROC
${linux ? 'SYS "rename", @lib$+"../bbcsdl.recovery-original", @lib$+"../bbcsdl" TO recoveryResult%' :
        'SYS "chmod", @lib$+"../bbcsdl", &1C0 TO recoveryResult%'}
IF recoveryResult% THEN ERROR 254,"Cannot restore the preview child interpreter"
`;

// The standard preview opens a 960×600 display. Click the File name field
// in the centred Load File dialog.
export const chooserFilename = 'chooser file.bbc';
export const chooserRemark = ' loaded from the chooser';
export const chooserSetup = 'probeStage%=60:chooserDue%=0';
export const chooserInput = `IF TIME<chooserDue% THEN IF probeStage%>=60 THEN ENDPROC
CASE probeStage% OF
WHEN 60:
IF a%(0)=0 THEN PROCprobeEvent(&300,108,&C0,""):probeStage%=61:chooserDue%=TIME+25
ENDPROC
WHEN 61:
PROCprobeEvent(&401,407,485,""):probeStage%=62:chooserDue%=TIME+18
ENDPROC
WHEN 62:
PROCprobeEvent(&303,0,0,"${chooserFilename}"):probeStage%=63:chooserDue%=TIME+18
ENDPROC
WHEN 63:
OSCLI "SCREENSAVE load-file.bmp"
PROCprobeEvent(&300,13,0,""):probeStage%=64:chooserDue%=TIME+20
ENDPROC
WHEN 64:
IF a%(0)=0 THEN probeStage%=0
ENDPROC
ENDCASE`;

// Open Utilities and invoke its first add-in by its menu accelerator.
export const addinInput = readyFile => `CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN PROCprobeEvent(&401,121,9,""):probeStage%=1
WHEN 1:
IF a%(0)=4 THEN
OSCLI "SCREENSAVE utilities.bmp"
PROCprobeEvent(&303,0,0,"1"):probeStage%=2
ENDIF
WHEN 2:
IF a%(0)=0 THEN
SYS "access","${readyFile}",0 TO probeFile%
IF probeFile%=0 THEN PROCprobeEvent(&401,17,9,""):probeStage%=3
ENDIF
WHEN 3:
IF a%(0)=4 THEN
OSCLI "SCREENSAVE addin-quit.bmp"
PROCprobeEvent(&303,0,0,"x"):probeStage%=4
ENDIF
ENDCASE`;
