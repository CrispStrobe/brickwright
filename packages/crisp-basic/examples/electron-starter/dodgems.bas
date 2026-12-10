REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Circuit Courier, a grid driving game.
PROCmain
END

DEF PROCmain
LOCAL key$,last%,now%
MODE 1
OFF
COLOUR 0,12,16,30
COLOUR 1,70,230,240
COLOUR 2,245,95,160
COLOUR 3,235,240,225
PROCsetup
PROCnew
PROCdraw
last%=TIME
REPEAT
  key$=INKEY$(1)
  IF key$="q" OR key$="Q" quit%=TRUE
  IF key$="r" OR key$="R" THEN
    PROCnew
    PROCdraw
    last%=TIME
  ENDIF
  PROCturn(key$)
  now%=TIME
  IF NOT lost% AND now%-last%>=FNperiod THEN
    PROCstep
    PROCdraw
    IF pickup% SOUND 1,-9,140,1
    IF lost% SOUND 1,-12,32,8
    last%=now%
  ENDIF
UNTIL quit%
COLOUR 3
CLS
PRINT "Courier parked. Thanks for driving."
ENDPROC

DEF PROCsetup
DIM dot%(18,12),dx%(3),dy%(3)
dx%()=1,0,-1,0
dy%()=0,1,0,-1
quit%=FALSE
ENDPROC

DEF PROCnew
score%=0
level%=1
lost%=FALSE
pickup%=FALSE
PROCdistrict
ENDPROC

DEF PROCdistrict
LOCAL x%,y%
remaining%=0
FOR y%=0 TO 12
  FOR x%=0 TO 18
    dot%(x%,y%)=0
    IF FNroad(x%,y%) THEN
      dot%(x%,y%)=1
      remaining%+=1
    ENDIF
  NEXT
NEXT
px%=0:py%=0:pd%=0:want%=0
ex%=18:ey%=12:ed%=2
dot%(0,0)=0
remaining%-=1
tick%=0
ENDPROC

DEF FNroad(x%,y%)
IF x%<0 OR x%>18 OR y%<0 OR y%>12 THEN =FALSE
=(x% MOD 6=0 OR y% MOD 4=0)

DEF FNperiod
LOCAL p%
p%=15-level%
IF p%<7 p%=7
=p%

DEF PROCturn(key$)
LOCAL code%
IF LEN(key$)=0 ENDPROC
code%=ASC(key$)
IF key$="d" OR key$="D" OR code%=137 want%=0
IF key$="w" OR key$="W" OR code%=139 want%=1
IF key$="a" OR key$="A" OR code%=136 want%=2
IF key$="s" OR key$="S" OR code%=138 want%=3
ENDPROC

DEF PROCstep
LOCAL oldpx%,oldpy%,oldex%,oldey%,nx%,ny%,moveenemy%
IF lost% ENDPROC
pickup%=FALSE
oldpx%=px%:oldpy%=py%:oldex%=ex%:oldey%=ey%
IF px%=ex% AND py%=ey% THEN
  lost%=TRUE
  ENDPROC
ENDIF
IF FNroad(px%+dx%(want%),py%+dy%(want%)) pd%=want%
nx%=px%+dx%(pd%):ny%=py%+dy%(pd%)
IF FNroad(nx%,ny%) THEN
  px%=nx%:py%=ny%
ENDIF
tick%+=1
moveenemy%=(tick% MOD 2=0)
IF level%>=4 moveenemy%=(tick% MOD 3<>1)
IF level%>=8 moveenemy%=TRUE
IF moveenemy% PROCrival
IF px%=ex% AND py%=ey% lost%=TRUE
IF px%=oldex% AND py%=oldey% AND ex%=oldpx% AND ey%=oldpy% lost%=TRUE
IF lost% ENDPROC
IF dot%(px%,py%) THEN
  dot%(px%,py%)=0
  remaining%-=1
  score%+=10
  pickup%=TRUE
ENDIF
IF remaining%=0 THEN
  score%+=100
  level%+=1
  PROCdistrict
ENDIF
ENDPROC

DEF PROCrival
LOCAL offset%,d%,nx%,ny%,value%,best%,chosen%
best%=10000:chosen%=-1
FOR offset%=0 TO 3
  d%=(offset%+tick%) MOD 4
  nx%=ex%+dx%(d%):ny%=ey%+dy%(d%)
  IF FNroad(nx%,ny%) AND d%<>(ed%+2) MOD 4 THEN
    value%=ABS(px%-nx%)+ABS(py%-ny%)
    IF value%<best% THEN
      best%=value%:chosen%=d%
    ENDIF
  ENDIF
NEXT
IF chosen%<0 chosen%=(ed%+2) MOD 4
nx%=ex%+dx%(chosen%):ny%=ey%+dy%(chosen%)
IF FNroad(nx%,ny%) THEN
  ex%=nx%:ey%=ny%:ed%=chosen%
ENDIF
ENDPROC

DEF PROCdraw
LOCAL x%,y%,gx%,gy%
CLS
GCOL 0,3
FOR x%=0 TO 18 STEP 6
  gx%=208+x%*48
  RECTANGLE gx%-20,168,40,616
NEXT
FOR y%=0 TO 12 STEP 4
  gy%=188+y%*48
  RECTANGLE 188,gy%-20,904,40
NEXT
FOR y%=0 TO 12
  FOR x%=0 TO 18
    IF dot%(x%,y%) CIRCLE FILL 208+x%*48,188+y%*48,4
  NEXT
NEXT
PROCcar(px%,py%,pd%,1)
PROCcar(ex%,ey%,ed%,2)
COLOUR 1
PRINT TAB(8,1);"C I R C U I T  C O U R I E R"
COLOUR 3
PRINT TAB(2,3);"SCORE ";score%;"   DISTRICT ";level%
PRINT TAB(2,5);"PARCELS LEFT ";remaining%
PRINT TAB(2,27);"WASD / arrows: queue a junction turn"
PRINT TAB(2,28);"Collect white dots. Dodge pink car."
IF lost% THEN
  COLOUR 2
  PRINT TAB(5,30);"BUMP!  R: new game    Q: quit"
ELSE
  PRINT TAB(8,30);"R: restart     Q: quit"
ENDIF
ENDPROC

DEF PROCcar(x%,y%,direction%,ink%)
LOCAL gx%,gy%
gx%=208+x%*48:gy%=188+y%*48
GCOL 0,ink%
IF direction% MOD 2=0 THEN
  RECTANGLE FILL gx%-21,gy%-13,42,26
  GCOL 0,0
  RECTANGLE FILL gx%+dx%(direction%)*8-3,gy%-10,6,20
ELSE
  RECTANGLE FILL gx%-13,gy%-21,26,42
  GCOL 0,0
  RECTANGLE FILL gx%-10,gy%+dy%(direction%)*8-3,20,6
ENDIF
ENDPROC
