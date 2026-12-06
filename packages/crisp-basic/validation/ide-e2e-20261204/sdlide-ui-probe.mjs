// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

export function verifyFileMenuColours(bitmap, dark) {
    const dataOffset = bitmap.readUInt32LE(10);
    const width = bitmap.readInt32LE(18);
    const height = bitmap.readInt32LE(22);
    assert.ok(width >= 90 && height >= 87 && bitmap.readUInt16LE(28) === 24,
        'Expected a 24-bit File menu screenshot');
    const stride = (width * 3 + 3) & ~3;
    const background = dark ? 64 : 240;
    // The pinned font and preview scale place New and disabled Save here.
    for (const [label, top, bottom, foreground] of [
        ['New', 32, 50, dark ? 255 : 0],
        ['Save', 70, 87, dark ? 184 : 104],
    ]) {
        let foregroundPixels = 0, backgroundPixels = 0;
        for (let y = top; y < bottom; y++) {
            for (let x = 34; x < 90; x++) {
                const pixel = dataOffset + (height - 1 - y) * stride + x * 3;
                const value = bitmap[pixel];
                if (value !== bitmap[pixel + 1] || value !== bitmap[pixel + 2]) continue;
                if (value === foreground) foregroundPixels++;
                if (value === background) backgroundPixels++;
            }
        }
        assert.ok(foregroundPixels >= 8 && backgroundPixels >= 450,
            `Expected legible ${label} text in the ${dark ? 'dark' : 'light'} File menu (text pixels: ${foregroundPixels}, background pixels: ${backgroundPixels})`);
    }
}

export const uiInput = `CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN PROCprobeEvent(&401,17,9,""):probeStage%=1
WHEN 1:
IF a%(0)=4 THEN OSCLI "SCREENSAVE light-file-menu.bmp":PROCprobeEvent(&300,27,0,""):probeStage%=2
WHEN 2:
IF a%(0)=0 THEN PROCprobeEvent(&401,193,9,""):probeStage%=3
WHEN 3:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"d"):probeStage%=4
WHEN 4:
IF a%(0)=0 THEN
OSCLI "SCREENSAVE dark-mode.bmp"
PROCprobeEvent(&401,17,9,""):probeStage%=5
ENDIF
WHEN 5:
IF a%(0)=4 THEN OSCLI "SCREENSAVE dark-file-menu.bmp":PROCprobeEvent(&300,27,0,""):probeStage%=6
WHEN 6:
IF a%(0)=1 THEN
OSCLI "SCREENSAVE keyword-tooltip.bmp"
PROCprobeEvent(&300,&4000004F,0,"")
probeStage%=7
ENDIF
WHEN 7:
IF a%(0)=0 THEN PROCprobeEvent(&100,0,0,""):probeStage%=8
ENDCASE`;

const sdlideMenus = [['File', 17], ['Edit', 62], ['Utilities', 121], ['Options', 193], ['Run', 251], ['Help', 302]];
const menuTrials = 5;

export const menuTimingSetup = `DIM menuX%(${sdlideMenus.length - 1})
menuX%()=${sdlideMenus.map(([, x]) => x).join(',')}
menuTimingFile%=OPENOUT("menu-timing.csv")`;

export const menuTimingInput = (readyFile, hiddenCocoa, profile) => `CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN
${hiddenCocoa ? 'LOCAL probeDriver%%, probeFlags%\n' : ''}IF probeSample%=0 THEN
SYS "access","${readyFile}",0 TO probeFile%
IF probeFile% THEN ENDPROC
${hiddenCocoa ? `SYS "SDL_GetCurrentVideoDriver" TO probeDriver%%
IF probeDriver%%=0 THEN ERROR 254,"Missing SDL video driver"
IF $$probeDriver%%<>"cocoa" THEN ERROR 254,"Expected the Cocoa SDL video driver"
` : ''}ENDIF
${hiddenCocoa ? `SYS "SDL_GetWindowFlags",@hwnd% TO probeFlags%
IF (probeFlags% AND &C)<>&8 THEN ERROR 254,"Expected a hidden SDL window"
` : ''}
PROCprobeEvent(&401,menuX%(probeSample% MOD ${sdlideMenus.length}),9,"")
probeStage%=1
ENDIF
WHEN 1:
IF a%(0)=4 THEN
SYS "SDL_GetPerformanceCounter" TO probeStop%%
SYS "SDL_GetPerformanceFrequency" TO probeFrequency%%
BPUT#menuTimingFile%,STR$(1000*(probeStop%%-probeStart%%)/probeFrequency%%)+CHR$10;
probeSample%+=1
PROCprobeEvent(&300,27,0,"")
probeStage%=2
ENDIF
WHEN 2:
IF a%(0)=0 THEN
IF probeSample%<${sdlideMenus.length * menuTrials} THEN probeStage%=0:ENDPROC
CLOSE#menuTimingFile%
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

// SDL's dummy driver has no hardware pointer. Keep it over PRINT on the
// second line of the standard fixture using SDLIDE's graphics coordinates.
export const tooltipMouse = `WHEN 5:
IF probeStage%=6 THEN
r%(0)=170:r%(1)=1012:r%(2)=0
ELSE
MOUSE r%(0),r%(1),r%(2)
ENDIF
rc%=3`;

// The first Run goes through SDLIDE's usual asynchronous child command.
// Keep its private interpreter non-executable until just before the retry.
export const recoverySetup = 'probeStage%=50:recoveryDue%=0';
export const recoveryInput = `CASE probeStage% OF
WHEN 50:
IF a%(0)=0 THEN
SYS "chmod", @lib$+"../bbcsdl", &180 TO recoveryResult%
IF recoveryResult% THEN ERROR 254,"Cannot disable the preview child interpreter"
PROCprobeEvent(&401,251,9,""):probeStage%=51
ENDIF
ENDPROC
WHEN 51:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"r"):probeStage%=52:recoveryDue%=TIME+25
ENDPROC
WHEN 52:
IF TIME>=recoveryDue% THEN
OSCLI "SCREENSAVE first-run-alert.bmp"
PROCprobeEvent(&300,13,0,""):probeStage%=53:recoveryDue%=TIME+20
ENDIF
ENDPROC
WHEN 53:
IF a%(0)=0 AND TIME>=recoveryDue% THEN probeStage%=0
ENDPROC
ENDCASE`;
export const recoveryRetry = `probeFile%=OPENIN("chained.bmp")
IF probeFile% CLOSE#probeFile%:ERROR 254,"First Run unexpectedly reached the child program"
SYS "chmod", @lib$+"../bbcsdl", &1C0 TO recoveryResult%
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
