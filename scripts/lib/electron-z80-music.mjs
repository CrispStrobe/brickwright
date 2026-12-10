// SPDX-License-Identifier: BSD-3-Clause

function edit(source, original, replacement, count = 1) {
    if (source.split(original).length !== count + 1) throw new Error('Review Z80 adaptation for ' + original);
    return source.replaceAll(original, () => replacement);
}

export function prepareMusic(source, id) {
    // The compact listings have short, frequency-derived names. The two
    // initial values are still unique and easy to find in either language.
    if (id === 'bye') {
        source = edit(source, 'In piano.bas, set pianoTempo% to 90.","Setze in de-piano.bas pianoTempo%=90.',
            'PIANO: change =150 to =90.","PIANO: Ändere =150 in =90.');
        source = edit(source, 'In sketch.bas, halve sketchStep%.","Halbiere sketchStep% in de-sketch.bas',
            'SKETCH: change =16 to =8.","SKETCH: Ändere =16 in =8.');
    }
    if (id !== 'gomoku') return source;
    if (!/^size%=19:/m.test(source) ||
        !source.includes('dx%()=1,0,1,1\ndy%()=0,1,1,-1')) {
        throw new Error('Review Z80 GOMOKU board size and line directions');
    }
    // Variable palette indices require VDU 19. Put the two early returns
    // in the numeric form understood by the shared loop unwinder.
    source = edit(source, 'COLOUR pen%,', 'VDU 19,pen%,16,', 7);
    source = edit(source, 'IF n%>=5 THEN =TRUE', 'IF n%>=5 THEN =-1', 2);

    // Keep the CPU's tie break and the first available block in row-major order.
    // EXIT FOR on the COM cannot escape two FORs in a single instruction.
    source = edit(source, 'best%=-1:chosenx%=-1:choseny%=-1\nFOR y%=0 TO size%-1\n  FOR x%=0 TO size%-1',
        `best%=-1:chosenx%=-1:choseny%=-1
LOCAL cell%
PROCsurvey
FOR cell%=0 TO size%*size%-1
  x%=cell% MOD size%:y%=cell% DIV size%`);
    source = edit(source, '  NEXT\nNEXT\nIF blockx%>=0 THEN', 'NEXT\nIF blockx%>=0 THEN');

    // A one-cell border of -1 stops searches at all four edges. Index
    // (x,y) as 22 + x + 21*y. The four steps are (1,0), (0,1), (1,1),
    // (1,-1). As in the source an overline wins and two owners can both
    // win on the same empty cell. Store one bit per owner.
    //
    // Mark a stone's 5x5 neighbourhood in five row masks. The two-bit
    // padding on the left keeps the mask shift non-negative. For each
    // maximal run, mark the open ends of a four, plus any single gap
    // that joins at least four stones. The CPU, hint, inspection and
    // winning-cell display can then read the same result in one lookup.
    source = edit(source, 'DIM results%(3),solved%(6)', `DIM results%(3),solved%(6),near%(22),grid%(440),wins%(440),delta%(3)
delta%()=1,21,22,-20`);
    source = edit(source, 'IF FNnear(x%,y%) THEN', 'IF near%(y%+2) AND (4 << x%) THEN');
    source = edit(source, `DEF FNnear(x%,y%)
LOCAL ox%,oy%,nx%,ny%
FOR oy%=-2 TO 2
  FOR ox%=-2 TO 2
    nx%=x%+ox%:ny%=y%+oy%
    IF FNinside(nx%,ny%) THEN
      IF board%(nx%,ny%)<>0 THEN =TRUE
    ENDIF
  NEXT
NEXT
=FALSE`, `DEF PROCsurvey
LOCAL x%,y%,row%,mask%,slot%,who%,axis%,stride%,gap%,n%,beyond%
near%()=0:grid%()=-1:wins%()=0
FOR y%=0 TO size%-1
  FOR x%=0 TO size%-1
    who%=board%(x%,y%)
    grid%(22+x%+21*y%)=who%
    IF who%<>0 THEN
      mask%=31 << x%
      FOR row%=y% TO y%+4
        near%(row%)=near%(row%) OR mask%
      NEXT
    ENDIF
  NEXT
NEXT
FOR slot%=22 TO 418
  who%=grid%(slot%)
  IF who%>0 THEN
    FOR axis%=0 TO 3
      stride%=delta%(axis%)
      IF grid%(slot%-stride%)<>who% THEN
        n%=1:gap%=slot%+stride%
        WHILE grid%(gap%)=who%
          n%+=1:gap%+=stride%
        ENDWHILE
        IF n%>=4 AND grid%(slot%-stride%)=0 wins%(slot%-stride%)=wins%(slot%-stride%) OR who%
        IF grid%(gap%)=0 THEN
          beyond%=gap%+stride%
          WHILE grid%(beyond%)=who%
            n%+=1:beyond%+=stride%
          ENDWHILE
          IF n%>=4 wins%(gap%)=wins%(gap%) OR who%
        ENDIF
      ENDIF
    NEXT
  ENDIF
NEXT
ENDPROC`);

    source = edit(source, 'board%(cursorx%,cursory%)=1\nFOR y%', 'board%(cursorx%,cursory%)=1\nPROCsurvey\nFOR y%');
    source = edit(source, 'LOCAL x%,y%,gx%,gy%\nREM Distinct', 'LOCAL x%,y%,gx%,gy%\nPROCsurvey\nREM Distinct');
    for (const owner of ['1', '2', 'who%', '3-who%']) {
        source = edit(source, 'FNwouldwin(x%,y%,' + owner + ') THEN', '(wins%(22+x%+21*y%) AND (' + owner + '))<>0 THEN',
            owner.endsWith('%') ? 1 : 2);
    }

    // Cache the padded board for scoring. Run lengths and open ends are
    // still counted for each side of every axis, including across a gap.
    source = edit(source, '  ok%=FNwouldwin(', '  PROCsurvey\n  ok%=FNwouldwin(');
    source = edit(source, `  sx%=dx%(axis%):sy%=dy%(axis%)
  left%=FNcount(x%,y%,-sx%,-sy%,who%)
  right%=FNcount(x%,y%,sx%,sy%,who%)
  length%=1+left%+right%`, `  sx%=delta%(axis%):sy%=22+x%+21*y%
  left%=sy%-sx%:right%=sy%+sx%:length%=1
  WHILE grid%(left%)=who%
    left%-=sx%:length%+=1
  ENDWHILE
  WHILE grid%(right%)=who%
    right%+=sx%:length%+=1
  ENDWHILE`);
    source = edit(source, `    IF side%<0 THEN offset%=-left%-1 ELSE offset%=right%+1
    gx%=x%+offset%*sx%:gy%=y%+offset%*sy%
    IF FNopen(gx%,gy%) THEN
      open%+=1
      IF length%+FNcount(gx%,gy%,side%*sx%,side%*sy%,who%)>=4 threats%+=1
    ENDIF`, `    IF side%<0 THEN gx%=left% ELSE gx%=right%
    IF grid%(gx%)=0 THEN
      open%+=1
      offset%=side%*sx%:gx%+=offset%:gy%=length%
      WHILE grid%(gx%)=who%
        gx%+=offset%:gy%+=1
      ENDWHILE
      IF gy%>=4 threats%+=1
    ENDIF`);
    return source;
}
