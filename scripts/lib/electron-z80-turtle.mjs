// SPDX-License-Identifier: BSD-3-Clause
// Specialise the readable TURTLE before language selection and renaming.
// Keep the interpreter in charge of all state, including the second page.
export function prepareTurtle(source) {
    function replace(original, replacement) {
        if (source.split(original).length !== 2) throw new Error('Review TURTLE adaptation for ' + original);
        source = source.replace(original, () => replacement);
    }

    for (const bound of ['turtleLimit%=512:', 'IF turtleHistoryCount%=32 THEN',
        'IF dx>0 THEN limit=(1248-turtleX)/dx', 'IF dy>0 THEN limit=(928-turtleY)/dy',
        'IF opcode%=5 AND (value<1 OR value>3 OR value<>INT(value))']) {
        if (!source.includes(bound)) throw new Error('Review TURTLE bound for ' + bound);
    }
    if (/\b(?:strokeFrom|strokeTo|fromX|fromY|toX|toY|stamp|snapshot|badValue|cellIndex|stride|priorBudget|copyIndex|span)%/.test(source)) {
        throw new Error('TURTLE packing needs unused helper names');
    }
    replace(`  DIM turtleFromX(511),turtleFromY(511),turtleToX(511),turtleToY(511)
  DIM turtleInk%(511),turtleHistory(31,6),turtleOps%(575),turtleArgs(575)`,
        `  DIM turtleFrom%(511),turtleTo%(511),turtleHistory(31,3)
  DIM turtleOps%(575),turtleArgs(575)`);
    replace(`  DIM otherFromX(511),otherFromY(511),otherToX(511),otherToY(511)
  DIM otherInk%(511),otherHistory(31,6)
  DIM turtleMarks%(511),turtleCells%(30,20),turtleCellInk%(30,20)`,
        `  DIM otherFrom%(511),otherTo%(511),otherHistory(31,3)
  DIM turtleCells%(650)`);
    replace(`  SWAP turtleFromX(),otherFromX()
  SWAP turtleFromY(),otherFromY()
  SWAP turtleToX(),otherToX()
  SWAP turtleToY(),otherToY()
  SWAP turtleInk%(),otherInk%()`,
        `  SWAP turtleFrom%(),otherFrom%()
  SWAP turtleTo%(),otherTo%()`);

    // Store only the integer endpoints that VDU 25 actually plots (11 X
    // bits, 10 Y bits). Keep the live pose and undo poses at full precision.
    // The remaining high bits hold ink (1..3) and a stamp byte respectively.
    replace(`  turtleFromX(turtleLines%)=turtleOldX:turtleFromY(turtleLines%)=turtleOldY
  turtleToX(turtleLines%)=turtleX:turtleToY(turtleLines%)=turtleY
  turtleInk%(turtleLines%)=turtleColour%
  IF turtleGrid% turtleMarks%(turtleLines%)=turtleMark%`,
        `  turtleFrom%(turtleLines%)=INT(turtleOldX)+2048*INT(turtleOldY)+2097152*turtleColour%
  turtleTo%(turtleLines%)=INT(turtleX)+2048*INT(turtleY)+2097152*turtleMark%`);
    replace('LOCAL line%,pen$', 'LOCAL line%,pen$,strokeFrom%,strokeTo%,fromX%,fromY%,toX%,toY%,stamp%');
    replace(`  GCOL 0,turtleInk%(line%)
  IF turtleGrid% THEN
    IF turtleMarks%(line%)=0 THEN
      MOVE 144+32*turtleFromX(line%),272+32*turtleFromY(line%)
      DRAW 144+32*turtleToX(line%),272+32*turtleToY(line%)
    ELSE
      PROCturtleStamp(line%)
    ENDIF
  ELSE
    MOVE turtleFromX(line%),turtleFromY(line%)
    DRAW turtleToX(line%),turtleToY(line%)
  ENDIF`,
        `  strokeFrom%=turtleFrom%(line%):strokeTo%=turtleTo%(line%)
  fromX%=strokeFrom% MOD 2048:fromY%=strokeFrom% DIV 2048 MOD 1024
  toX%=strokeTo% MOD 2048:toY%=strokeTo% DIV 2048 MOD 1024
  GCOL 0,strokeFrom% DIV 2097152
  IF turtleGrid% THEN
    stamp%=strokeTo% DIV 2097152
    IF stamp%=0 THEN
      MOVE 144+32*fromX%,272+32*fromY%
      DRAW 144+32*toX%,272+32*toY%
    ELSE
      PROCturtleStamp(fromX%,fromY%,toX%,toY%,stamp%+256*(strokeFrom% DIV 2097152))
    ENDIF
  ELSE
    MOVE fromX%,fromY%
    DRAW toX%,toY%
  ENDIF`);

    // A stamped cell keeps its latest glyph and ink, rebuilt after undo.
    // A 31-cell stride makes each horizontal, vertical or diagonal stroke
    // one counted loop, including the origin and excluding the destination.
    // Only nonempty strokes are recorded, so the step cannot be zero.
    replace(`DEF PROCturtleStamp(line%)
LOCAL x%,y%,dx%,dy%
x%=turtleFromX(line%):y%=turtleFromY(line%)
dx%=SGN(turtleToX(line%)-x%):dy%=SGN(turtleToY(line%)-y%)
WHILE x%<>turtleToX(line%) OR y%<>turtleToY(line%)
  turtleCells%(x%,y%)=turtleMarks%(line%)
  turtleCellInk%(x%,y%)=turtleInk%(line%)
  x%+=dx%:y%+=dy%
ENDWHILE`,
        `DEF PROCturtleStamp(x%,y%,toX%,toY%,stamp%)
LOCAL cellIndex%,stride%
stride%=SGN(toX%-x%)+31*SGN(toY%-y%)
FOR cellIndex%=x%+31*y% TO toX%+31*toY%-stride% STEP stride%
  turtleCells%(cellIndex%)=stamp%
NEXT`);
    replace('cell%=turtleCells%(x%,y%)', 'cell%=turtleCells%(x%+31*y%)');
    replace('IF cell%>32 THEN', 'IF cell% MOD 256>32 THEN');
    replace('GCOL 0,turtleCellInk%(x%,y%)', 'GCOL 0,cell% DIV 256');
    replace('PRINT CHR$(cell%);', 'PRINT CHR$(cell% MOD 256);');

    // Count uses ten bits (including 512), then pen, ink and mark.
    replace('FOR field%=0 TO 6', 'FOR field%=0 TO 3');
    replace(`turtleHistory(turtleHistoryCount%,3)=pen%
turtleHistory(turtleHistoryCount%,4)=ink%
turtleHistory(turtleHistoryCount%,5)=lines%
turtleHistory(turtleHistoryCount%,6)=mark%`,
        'turtleHistory(turtleHistoryCount%,3)=lines%+1024*ABS(pen%)+2048*ink%+8192*mark%');
    replace(`turtlePen%=turtleHistory(turtleHistoryCount%,3)
turtleColour%=turtleHistory(turtleHistoryCount%,4)
turtleLines%=turtleHistory(turtleHistoryCount%,5)
turtleMark%=turtleHistory(turtleHistoryCount%,6)`,
        `LOCAL snapshot%
snapshot%=turtleHistory(turtleHistoryCount%,3)
turtleLines%=snapshot% MOD 1024
turtlePen%=-(snapshot% DIV 1024 MOD 2)
turtleColour%=snapshot% DIV 2048 MOD 4
turtleMark%=snapshot% DIV 8192`);
    if (/\b(?:turtle|other)(?:From[XY]|To[XY]|Ink%|Marks%|CellInk%)\(/.test(source)) {
        throw new Error('Unconverted TURTLE array reference');
    }

    // In a plain REPEAT every iteration compiles to the same operations.
    // Copy the first expansion to avoid re-parsing up to 576 expressions
    // before a full redraw. FOR ... NEXT still evaluates I on each pass.
    // Even false IF guards consume the parser's original operation budget.
    const overflow = source.match(/^IF turtleBudget%<0 turtleValid%=FALSE:turtleNotice\$=FNtr\$\(.*\):ENDPROC$/m);
    if (!overflow) throw new Error('Review TURTLE operation limit');
    replace('LOCAL guard$,then%,before%', 'LOCAL guard$,then%,before%,priorBudget%,copyIndex%,span%');
    replace('body$=text$:index%=0', 'body$=text$:index%=0:priorBudget%=turtleBudget%');
    replace('IF guard$="N" turtleOpCount%=before%',
        `IF guard$="N" turtleOpCount%=before%
  IF turtleValid% AND NOT loop% AND times%>1 THEN
    turtleBudget%-=(priorBudget%-turtleBudget%)*(times%-1)
    ${overflow[0]}
    span%=turtleOpCount%-before%
    IF span%>0 THEN
      FOR copyIndex%=turtleOpCount% TO before%+times%*span%-1
        turtleOps%(copyIndex%)=turtleOps%(copyIndex%-span%)
        turtleArgs(copyIndex%)=turtleArgs(copyIndex%-span%)
      NEXT
      turtleOpCount%=before%+times%*span%
    ENDIF
    index%=times%
  ENDIF`);

    // Unwind loops before string returns on the Z80.
    replace('IF code%=138 THEN =""', 'IF code%=138 THEN text$="":EXIT REPEAT');
    replace('LOCAL item$,op$,c$,pos%,start%,sum,term,value', 'LOCAL item$,op$,c$,pos%,start%,sum,term,value,badValue%');
    for (const condition of ['c$="*"', 'NOT FNisNumber(item$)', 'ABS(value)>10000', 'ABS(term)>10000 OR ABS(sum)>10000']) {
        replace('IF ' + condition + ' THEN =""', 'IF ' + condition + ' THEN badValue%=TRUE:EXIT FOR');
    }
    replace('=STR$(sum+term)', 'IF badValue% THEN =""\n=STR$(sum+term)');
    return source;
}
