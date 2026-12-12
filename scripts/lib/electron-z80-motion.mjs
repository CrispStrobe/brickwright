// SPDX-License-Identifier: BSD-3-Clause
// Keep the simulation and scoring in the original BASIC. Adapt only the
// reviewed source patterns, before identifiers are shortened.
export function prepareMotion(source, id) {
    function edit(before, after) {
        if (source.split(before).length !== 2) throw new Error('Review Z80 ' + id + ' adaptation for ' + before);
        source = source.replace(before, () => after);
    }

    if (id === 'dodgems') {
        // In the traffic lab the board and both cars stay put. Comparing
        // the three rivals can cost tens of millions of Z80 instructions.
        // Reuse the 16-step trace for frame navigation and rehearsal.
        edit('compare%=TRUE:paused%=TRUE', 'trialReady%=FALSE:compare%=TRUE:paused%=TRUE');
        edit('rx%=ex%:ry%=ey%:rd%=ed%:wasLost%=lost%', `IF trialReady% THEN
  IF trialSpeed%=speed% AND trialRival%=shown% AND trialTurn%=want% AND trialLane%=shift% ENDPROC
ENDIF
trialReady%=TRUE:trialSpeed%=speed%:trialRival%=shown%:trialTurn%=want%:trialLane%=shift%
rx%=ex%:ry%=ey%:rd%=ed%:wasLost%=lost%`);
    }

    // A frozen scene does not need another full VDU frame every 50 ms.
    // Keep the transition frame even if the paint deadline is still ahead.
    // Pause, help and menu actions have their own explicit redraws.
    if (id === 'marslander') {
        // The feet are sqrt(10² + 16²) < 19 units from the hull centre.
        // A straight segment with both centres inside this clear rectangle
        // cannot touch terrain or a boundary. Run the original full sweep
        // for every other step, including takeoff, contact and the ceiling.
        edit('PROCdescent\nENDPROC', 'PROCdescent\nPROCsky\nENDPROC');
        edit('mindistance=0\nENDPROC', `mindistance=0
PROCsky
ENDPROC
DEF PROCsky
LOCAL i%
clearance=0
FOR i%=0 TO waypoints%
  IF ty(i%)>clearance clearance=ty(i%)
NEXT
clearance+=20
ENDPROC`);
        const feet = `fx1=-10*COS(theta)-16*SIN(theta)
fy1=10*SIN(theta)-16*COS(theta)
fx2=10*COS(theta)-16*SIN(theta)
fy2=-10*SIN(theta)-16*COS(theta)`;
        if (!source.includes('IF (localMap% AND (cx+fx1<0 OR cx+fx2>1280)) OR cy>940 THEN')) {
            throw new Error('Review Z80 marslander flight boundaries');
        }
        edit(feet, 'IF oldy<=clearance OR y<=clearance OR oldy>=939 OR y>=939 OR ' +
            '(localMap% AND (oldx<=20 OR x<=20 OR oldx>=1260 OR x>=1260)) THEN\n' + feet);
        edit('NEXT\nIF NOT localMap% x=FNwrap(x)', 'NEXT\nENDIF\nIF NOT localMap% x=FNwrap(x)');
        edit('IF now%-paint%>=5 THEN',
            'IF status%<>before% OR key$="n" OR key$="N" OR (NOT paused% AND (status%=0 OR tutor%) AND now%-paint%>=5) THEN');
    }
    if (id === 'bugzap') {
        // The Z80 loop unwinder needs numeric returns inside FNbeamHit.
        edit('IF position<low OR position>high THEN =FALSE', 'IF position<low OR position>high THEN =0');
        edit('IF t0>t1 THEN =FALSE', 'IF t0>t1 THEN =0');
        edit('steps%=0:oldscore%=score%:before%=lost%', 'steps%=0:oldscore%=score%:before%=(lost% OR finished%)');
        edit('IF now%-paint%>=5 THEN',
            'IF ((lost% OR finished%) AND NOT before%) OR (NOT paused% AND NOT lost% AND NOT finished% AND now%-paint%>=5) THEN');
    }
    return source;
}
