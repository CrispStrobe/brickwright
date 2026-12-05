// SPDX-License-Identifier: BSD-3-Clause
export const uiInput = `CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN PROCprobeEvent(&401,193,9,""):probeStage%=1
WHEN 1:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"d"):probeStage%=2
WHEN 2:
IF a%(0)=0 THEN OSCLI "SCREENSAVE dark-mode.bmp":probeStage%=3
WHEN 3:
IF a%(0)=1 THEN
OSCLI "SCREENSAVE keyword-tooltip.bmp"
PROCprobeEvent(&300,&4000004F,0,"")
probeStage%=4
ENDIF
WHEN 4:
IF a%(0)=0 THEN PROCprobeEvent(&100,0,0,""):probeStage%=5
ENDCASE`;

// SDL's dummy driver has no hardware pointer. Keep it over PRINT on the
// second line of the standard fixture using SDLIDE's graphics coordinates.
export const tooltipMouse = `WHEN 5:
IF probeStage%=3 THEN
r%(0)=170:r%(1)=1012:r%(2)=0
ELSE
MOUSE r%(0),r%(1),r%(2)
ENDIF
rc%=3`;
