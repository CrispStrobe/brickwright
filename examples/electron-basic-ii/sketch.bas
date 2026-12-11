1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 5:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALa$:COLOUR 128:COLOUR 3:VDU 23,1,0;0;0;0;:PROCbu:PROCbi:PROCbj:REPEAT:a$=FNbk(INKEY$(5))
6IFa$<>"" AND a$<>"Q" PROCbv(a$)
7UNTIL a$="Q":IF NOT aa% PROCbj
8IF NOT aa% AND e%>0 PROCbl:PROCat:PROCaz
9VDU 23,1,1;0;0;0;:ENDPROC
10DEF PROCbu
11ba%=512:DIMh% 3071:PROCwriter:pal%=0:b%=640:c%=480:q%=b%:r%=c%:ak%=b%:al%=c%:ab%=TRUE:l%=1:j%=16
12s%=FALSE:ai%=FALSE:f%=0:au%=0:e%=0:am%=FALSE:aa%=FALSE:ac%=0:ad%=FALSE:ae%=FALSE:af%=FALSE:o%=0:aj%=0:bn%=FALSE
13d$="Enter makes a dot. H shows a lesson.":ENDPROC
14DEF FNav(bb%,bo%,bp%)
15IFbb%<bo% =bo%
16IFbb%>bp% =bp%
17=bb%
18DEF PROCz(dx%,dy%)
19LOCALbc%,bd%:ak%=b%:al%=c%:bc%=FNav(b%+dx%+4*SGN(dx%)*(j% DIV 4 MOD 2),64,1216):bd%=FNav(c%+dy%,160,800)
20s%=ab% AND e%=0 AND (bc%<>b% OR bd%<>c%):IF(s% AND f%>=ba%)=0 THEN 22
21s%=FALSE:d$="Picture full: U undo, C clear, P lift.":ENDPROC
22b%=bc%:c%=bd%:IF(s%)=0 THEN 26
23IF(ae% AND l%>0)=0 THEN 25
24PROCaw(ak%,al%,6):GOTO 26
25PROCaw(ak%,al%,0)
26ENDPROC
27DEF PROCaw(x%,y%,g%)
28LOCALp%:p%=h%+6*f%:?p%=x% DIV 8:p%?1=y% DIV 4:p%?2=b% DIV 8:p%?3=c% DIV 4:p%?4=l%+4*g%:p%?5=o%+4*aj%:f%=f%+1:au%=f%:ac%=0
29s%=TRUE:ENDPROC
30DEF FNbq
31IFe%=5 =7
32IFe%=4 =8+ABS(am%)
33IFam% AND e%>1 =e%+2
34=e%
35DEF FNbe
36IFe%=5 =l%>0
37IFe%=1 =b%<>q% OR c%<>r%
38=b%<>q% AND c%<>r%
39DEF PROCbw(g%)
40IF(f%>=ba%)=0 THEN 42
41d$="Picture full: U undo, C clear, P lift.":ENDPROC
42IFe%=0 q%=b%:r%=c%
43e%=g%:d$="Move to size. Enter draws. X cancels.":ENDPROC
44DEF PROCbx
45IFe%=5 AND l%=0 d$="Choose an ink from 1 to 3 first.":ENDPROC
46IF(NOT FNbe)=0 THEN 49
47d$="Move across AND down or up for area.":IFe%=1 d$="Move away from the start of the line."
48ENDPROC
49PROCaw(q%,r%,FNbq):e%=0:d$="Shape drawn. U removes the whole shape.":ENDPROC
50DEF PROCbl
51b%=q%:c%=r%:e%=0:d$="Cancelled. Back at the starting point.":ENDPROC
52DEF PROCby(a$)
53LOCALt%,g%:a$=FNbk(a$):s%=FALSE:ai%=(e%<>0):IF LEN(a$)<>1 ENDPROC
54IF(aa%)=0 THEN 56
55aa%=FALSE:ai%=TRUE:ENDPROC
56IFa$="H" OR a$="?" aa%=TRUE:ENDPROC
57t%=ASC(a$):IFa$="W" OR t%=139 PROCz(0,j%)
58IFa$="A" OR t%=136 PROCz(-j%,0)
59IFa$="S" OR t%=138 PROCz(0,-j%)
60IF(a$="D" AND NOT ad%) OR t%=137 PROCz(j%,0)
61IFa$="J" PROCz(-j%,j%)
62IFa$="K" PROCz(j%,j%)
63IFa$="N" PROCz(-j%,-j%)
64IFa$="M" PROCz(j%,-j%)
65IF(a$=" " AND e%=0)=0 THEN 67
66ad%=NOT ad%:d$="WASD or arrows. F toggles line / fill.":IFad% d$="Arrows move. D draws. F fills a row."
67IFa$="D" AND ad% ae%=FALSE:d$="Draw lines. F selects row fill."
68IF(a$="F")=0 THEN 71
69ae%=NOT ae%:IFad% ae%=TRUE
70d$="Line mode. F switches to row fill.":IFae% d$="Move to fill a row. Ink stops at ink."
71IF(a$="8")=0 THEN 73
72ab%=FALSE:af%=TRUE:d$="Move only. Pick ink 0-3 to draw again."
73IF(a$="P")=0 THEN 75
74ab%=NOT ab%:af%=FALSE:d$="Pen lifted. You can still add shapes.":IFab% d$="Pen down. Move to draw freehand."
75IF(INSTR("0123",a$)>0)=0 THEN 78
76IFaf% ab%=TRUE:af%=FALSE
77l%=VAL(a$):d$="Ink "+STR$(l%):IFl%=0 d$="Eraser: draw over ink. U restores it."
78IFa$="+" OR a$="=" OR a$="]" j%=FNav(j%*2,4,64)
79IFa$="-" OR a$="[" j%=FNav(j% DIV 2,4,64)
80IFa$="R" o%=(o%+1) MOD 4:d$="R cycles symmetry. U undoes one mark."
81IFa$="E" aj%=(aj%+1) MOD 3:d$="E sets the width of lines and dots."
82g%=INSTR("LBOTG",a$):IFg%>0 PROCbw(g%)
83IF(e%<>0)=0 THEN 89
84IFa$=" " AND e%>1 AND e%<5 am%=NOT am%
85IFt%=13 PROCbx
86IFa$="X" OR t%=8 OR t%=127 PROCbl
87IFa$="U" OR a$="Y" OR a$="C" d$="Enter to finish first, or X to cancel."
88ENDPROC
89IF(t%=13)=0 THEN 92
90IFf%>=ba% d$="Picture full: U undo, C clear, P lift.":ENDPROC
91PROCaw(b%,c%,0):d$="Dot placed. E changes its size."
92IFa$="V" pal%=(pal%+1) MOD 4:PROCpal
93IFa$="U" PROCca
94IFa$="Y" PROCcb
95IFa$="C" PROCbr
96ENDPROC
97DEF PROCca
98s%=FALSE:IF(ac%>0)=0 THEN 100
99au%=ac%:f%=ac%:ac%=0:ai%=TRUE:d$="Picture restored. C clears it again.":ENDPROC
100IF(f%=0)=0 THEN 102
101d$="Nothing to undo. Draw a line first.":ENDPROC
102f%=f%-1:b%=8*h%?(6*f%):c%=4*h%?(6*f%+1):ak%=b%:al%=c%:ai%=TRUE:d$="Last mark removed. Y restores it.":ENDPROC
103DEF PROCcb
104s%=FALSE:IF(f%>=au%)=0 THEN 106
105d$="Nothing to redo. U undoes a mark.":ENDPROC
106b%=8*h%?(6*f%+2):c%=4*h%?(6*f%+3):ak%=b%:al%=c%:f%=f%+1:ai%=TRUE:d$="Mark restored with its original ink.":ENDPROC
107DEF PROCbr
108IFf%>0 ac%=f%
109f%=0:au%=0:s%=FALSE:ai%=TRUE:d$="Canvas cleared. Pen settings kept.":IFac%>0 d$="U restores the picture until you draw."
110ENDPROC
111DEF PROCbv(a$)
112LOCALbs%:bs%=aa%:IF NOT bs% PROCbj
113PROCby(a$):IFaa% PROCcc:ENDPROC
114IF(bs%)=0 THEN 116
115PROCbi:GOTO 118
116IFai% OR e%>0 THEN PROCat ELSE IFs% PROCcd(f%-1)
117PROCaz
118PROCbj:ENDPROC
119DEF PROCbi
120VDU 22,5:VDU 23,1,0;0;0;0;:PROCpal:COLOUR 3:PRINTTAB(0,0);"SKETCH  H help Q quit";:GCOL 0,3:PROCbox(48,144,1184,672,0)
121PRINTTAB(0,27);"0 rub ";:COLOUR 1:PRINT "1 ";:COLOUR 2:PRINT "2 ";:COLOUR 3:PRINT "3  8 move";
122PRINTTAB(0,28);"E width R mirror V";:PRINTTAB(0,29);"P pen +/- step F row";:PRINTTAB(0,30);"L B O T G U/Y C new";
123PROCat:PROCaz:ENDPROC
124DEF PROCpal
125LOCALi%:FOR i%=1 TO 3:VDU 19,i%,VAL(MID$("127637457167",pal%*3+i%,1)),0,0,0:NEXT:ENDPROC
126DEF PROCat
127LOCALi%:GCOL 0,0:PROCbox(56,148,1168,664,1):IFf% THEN FOR i%=0 TO f%-1:PROCcd(i%):NEXT
128IF(e%>0 AND FNbe)=0 THEN 130
129ink%=l%:GCOL 0,l%:PROCbt(q%,r%,b%,c%,FNbq,o%,aj%)
130ENDPROC
131DEF PROCcd(p%)
132LOCALt%,u%:p%=h%+6*p%:t%=p%?4:u%=p%?5:ink%=t% MOD 4:GCOL 0,ink%
133PROCbt(8*?p%,4*p%?1,8*p%?2,4*p%?3,t% DIV 4,u% MOD 4,u% DIV 4):ENDPROC
134DEF PROCbt(x%,y%,m%,n%,g%,u%,k%)
135PROCax(x%,y%,m%,n%,g%,k%):IF(u% AND 1)<>0 PROCax(1280-x%,y%,1280-m%,n%,g%,k%)
136IF(u% AND 2)<>0 PROCax(x%,960-y%,m%,960-n%,g%,k%)
137IFu%=3 PROCax(1280-x%,960-y%,1280-m%,960-n%,g%,k%)
138ENDPROC
139DEF PROCax(x%,y%,v%,w%,g%,k%)
140LOCALag%,ah%:IF(g%=6 OR g%=7)=0 THEN 143
141A%=ink%:X%=v% DIV 8:Y%=w% DIV 4:?&7F=g%-6:CALL fill%:IF ?&7E d$="Fill limit. U to undo."
142ENDPROC
143IF(g%>=8)=0 THEN 148
144MOVEx%,y%:IF(g%=9)=0 THEN 146
145MOVEv%,y%:PLOT85,x%,w%:GOTO 147
146DRAWv%,y%:DRAWx%,w%:DRAWx%,y%
147ENDPROC
148IF(g%<2)=0 THEN 150
149PROCcf(x%,y%,v%,w%,k%):ENDPROC
150ag%=ABS(v%-x%):ah%=ABS(w%-y%):IFv%<x% x%=v%
151IFw%<y% y%=w%
152IFg%=2 PROCbox(x%,y%,ag%,ah%,0)
153IFg%=4 PROCbox(x%,y%,ag%,ah%,1)
154IFg%=3 OR g%=5 PROCoval(x%,y%,ag%,ah%,g%)
155ENDPROC
156DEF PROCoval(x%,y%,w%,h%,g%)
157LOCALi%,a%,b%,t%,p%,z%,r%:r%=h% DIV 2:p%=x%+w% DIV 2:z%=y%:FOR i%=0 TO h% STEP 4:t%=w%*SQR(1-((i%-r%)/r%)^2)/2
158a%=x%+w% DIV 2-t%:b%=a%+2*t%
159IFg%=5 THEN MOVEa%,y%+i%:DRAWb%,y%+i% ELSE MOVEp%,z%:DRAWa%,y%+i%:MOVE2*x%+w%-p%,z%:DRAW2*x%+w%-a%,y%+i%
160p%=a%:z%=y%+i%:NEXT:ENDPROC
161DEF PROCcf(x%,y%,m%,n%,k%)
162LOCALan%,bf,ao%,ap%:IF(k%=0)=0 THEN 165
163IFx%=m% AND y%=n% PLOT69,x%,y%:ENDPROC
164MOVEx%,y%:DRAWm%,n%:ENDPROC
165an%=k%*6:PROCdisc(x%,y%,an%):IFx%=m% AND y%=n% ENDPROC
166bf=SQR((m%-x%)^2+(n%-y%)^2):ao%=INT((n%-y%)*an%/bf+0.5):ap%=INT((x%-m%)*an%/bf+0.5):MOVEx%+ao%,y%+ap%:MOVEx%-ao%,y%-ap%
167PLOT85,m%+ao%,n%+ap%:PLOT85,m%-ao%,n%-ap%:PROCdisc(m%,n%,an%):ENDPROC
168DEF PROCaz
169LOCALm$:m$="Draw":IFae% m$="Row"
170IF NOT ab% m$="Move"
171IFad% m$=">"+m$
172IFe%>0 m$=MID$("LBOTG",e%,1)+" "+STR$(ABS(b%-q%))+"x"+STR$(ABS(c%-r%))
173PRINTTAB(0,1);LEFT$(m$+"         ",10);" ";l%;" ";f%;"/512";
174PRINTTAB(0,2);LEFT$("X"+STR$(b%)+" Y"+STR$(c%)+" +/-"+STR$(j%)+"     ",20);
175PRINTTAB(0,3);"E";aj%+1;" R";MID$("-XY+",o%+1,1);" V";pal%+1;" Enter dot  ";:PRINTTAB(0,4);LEFT$(d$+STRING$(40," "),40);
176ENDPROC
177DEF PROCbj
178GCOL 3,3:PROCbh(b%,c%):IF(o% AND 1)<>0 AND b%<>640 PROCbh(1280-b%,c%)
179IF(o% AND 2)<>0 AND c%<>480 PROCbh(b%,960-c%)
180IFo%=3 AND b%<>640 AND c%<>480 PROCbh(1280-b%,960-c%)
181IFe%>0 MOVEq%-8,r%-8:PLOT9,16,0:PLOT9,0,16:PLOT9,-16,0:PLOT9,0,-16
182ENDPROC
183DEF PROCbh(x%,y%)
184MOVEx%-16,y%:DRAWx%-8,y%:MOVEx%+8,y%:DRAWx%+16,y%:MOVEx%,y%-12:DRAWx%,y%-4:MOVEx%,y%+4:DRAWx%,y%+12:ENDPROC
185DEF PROCcc
186VDU 22,4:VDU 23,1,0;0;0;0;:COLOUR 1:PRINTTAB(1,1);"SKETCH    /    Drawing with the keys":COLOUR 1
187PRINTTAB(1,3);"Arrows move. +/- changes step size.":PRINTTAB(1,4);"J K up-left/right, N M down-left/right"
188PRINTTAB(1,5);"0 erases. 1-3 draw in colour.":PRINTTAB(1,6);"8 moves until you choose an ink."
189PRINTTAB(1,7);"P lifts or lowers the pen manually.":PRINTTAB(1,8);"E changes width. Enter adds a dot."
190PRINTTAB(1,9);"R mirrors. V rotates the palette.":PRINTTAB(1,10);"F fills a row. F again draws lines."
191PRINTTAB(1,11);"Space switches to cassette controls.":PRINTTAB(1,12);"There D draws lines. F fills rows.":COLOUR 1
192PRINTTAB(1,14);"Make a stained glass window":COLOUR 1:PRINTTAB(1,15);"1. Start at centre. Press R 3 times."
193PRINTTAB(1,16);"2. Try + + 1 T K K K and Enter.":PRINTTAB(1,17);"3. Press 8 N N to move inside."
194PRINTTAB(1,18);"4. Try 2 G to preview a bucket fill.":PRINTTAB(1,19);"5. Enter paints all four panes."
195PRINTTAB(1,21);"G only spreads through black.":PRINTTAB(1,22);"X cancels and goes back to the start."
196PRINTTAB(1,23);"B box, O oval, T triangle or L line.":PRINTTAB(1,24);"Space fills shapes or outlines them."
197PRINTTAB(1,26);"U undoes a mark. Y redoes it.":PRINTTAB(1,27);"C clears. U restores before you draw.":COLOUR 1
198PRINTTAB(1,29);"Q quit    Any other key to return":ENDPROC
199DEF FNbk(a$)
200IF LEN(a$)<>1 =a$
201IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
202=a$
203DEF PROCwriter
204LOCALi%,p%:DIMcode% 299,work% 2302,lo% 204,hi% 204,flag% 3,pen% 3:work%=(work%+255) AND &FF00:!flag%=&11224488
205FOR i%=37 TO 203:p%=&5800+320*((255-i%) DIV 8)+(255-i%) MOD 8:lo%?i%=p%:hi%?i%=p% DIV 256:NEXT:FOR i%=0 TO 2 STEP 2
206P%=code%:[OPT i%:.fill% STY &74:STA &75:LDA #0:STA &70:STA &7E:LDA #(work% DIV 256):STA &71
207LDA &75:AND #2:ASL A:ASL A:ASL A:STA pen%+3:LDA &75:AND #1:ORA pen%+3:STA pen%+3
208ASL A:STA pen%+2:ASL A:STA pen%+1:ASL A:STA pen%:JSR push%
209.pop% LDA &70:BNE get%:LDA &71:CMP #(work% DIV 256):BEQ done%:DEC &71
210.get% DEC &70:DEC &70:LDY #1:LDA (&70),Y:STA &74:DEY:LDA (&70),Y:TAX:JSR pixel%:BNE pop%
211.left% DEX:CPX #7:BCC start%:JSR pixel%:BEQ left%:.start% INX:STX &76:.paint% JSR pixel%:BNE end%
212TXA:AND #3:TAY:LDA pen%,Y:LDY #0:ORA (&72),Y:STA (&72),Y:INX:CPX #154:BCC paint%:.end% STX &77:LDA &7F:BEQ done%
213DEC &74:LDA &74:CMP #37:BCC below%:JSR scan%:.below% INC &74:INC &74:LDA &74:CMP #204:BCS pop%:JSR scan%:JMP pop%
214.done% RTS:.scan% LDA #1:STA &78:LDX &76:.look% JSR pixel%:BNE used%:LDA &78:BEQ nextp%:JSR push%:LDA #0:.used% STA &78
215.nextp% INX:CPX &77:BCC look%:RTS:.push% LDA &71:CMP #(work% DIV 256+8):BCC room%:STA &7E:RTS
216.room% LDY #0:TXA:STA (&70),Y:INY:LDA &74:STA (&70),Y:INC &70:INC &70:BNE done%:INC &71:RTS
217.pixel% LDY &74:TXA:AND #&FC:ASL A:STA &72:LDA hi%,Y:ADC #0:STA &73:CLC:LDA lo%,Y:ADC &72:STA &72:BCC test%:INC &73
218.test% TXA:AND #3:TAY:LDA flag%,Y:LDY #0:AND (&72),Y:RTS:]:NEXT:IF P%>code%+300 STOP
219ENDPROC
220DEF PROCbox(x%,y%,w%,h%,fill%)
221MOVEx%,y%:IFfill% MOVEx%+w%,y%:PLOT85,x%,y%+h%:PLOT85,x%+w%,y%+h%:ENDPROC
222DRAWx%+w%,y%:DRAWx%+w%,y%+h%:DRAWx%,y%+h%:DRAWx%,y%:ENDPROC
223DEF PROCdisc(x%,y%,r%)
224LOCALi%,d%:FOR i%=-r% TO r% STEP 4:d%=SQR(r%*r%-i%*i%):MOVEx%-d%,y%+i%:DRAWx%+d%,y%+i%:NEXT:ENDPROC
