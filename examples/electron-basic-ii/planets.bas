1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL g$,bh%,bi%,ad,bj%
6PROCengine
7@%=&500:COLOUR 1
8VDU 23,1,0;0;0;0;
9PROCcn
10PROCbw
11g$="":bh%=TIME:bj%=TRUE
12REPEAT
13IF (bj% AND NOT aj%)=0 THEN 17
14IF (h%<>paint% OR INSTR("P +-=",g$)=0 OR g$="")=0 THEN 16
15PROCco(h%):PROCcp:paint%=h%
16PROCstrip
17g$=FNbx(INKEY$(5))
18bi%=TIME
19ad=(bi%-bh%) AND &FFFF
20IF ad>=32768 THEN ad=0 ELSE bh%=bi%
21IF g$="" PROCcq(ad)
22PROCcr(g$)
23IF (g$="V" OR g$="H")=0 THEN 25
24IF aj% THEN PROCcs ELSE PROCbw
25bj%=(g$<>"" OR NOT m%)
26UNTIL g$="Q"
27VDU 23,1,1;0;0;0;
28ENDPROC
29DEF PROCcn
30LOCAL i%
31DIM tx%(5,4),ty%(5,4),sn%(20)
32FOR i%=0 TO 20:READ sn%(i%):NEXT
33DATA 0,383,707,924,1000,924,707,383,0,-383,-707,-924,-1000,-924,-707,-383,0,383,707,924,1000
34DIM ao(4),by(4),av(4),ae(4),o(4),aw(4),ax%(4),p%(4)
35DIM v%(4),bk%(4),af%(4),ap(4),bl(4)
36aj%=FALSE:n%=1:ag%=3
37ak%=1:h%=0:m%=FALSE:w%=1
38aa%=15:al%=TRUE
39FOR i%=0 TO 5:FOR j%=0 TO 4:READ tx%(i%,j%),ty%(i%,j%):NEXT:NEXT
40DATA 0,1000,707,707,1000,0,707,-707,0,-1000
41DATA 0,900,755,551,990,-199,656,-852,0,-1100
42DATA 0,800,796,383,961,-395,603,-989,0,-1200
43DATA 0,700,825,202,915,-584,549,-1118,0,-1300
44DATA 0,600,837,8,854,-764,494,-1242,0,-1400
45DATA 0,500,825,-196,780,-935,439,-1362,0,-1500
46ao(0)=0
47ax%(0)=44
48ae(0)=640
49o(0)=492
50aw(0)=0
51FOR i%=1 TO 4
52v%(i%)=4800 DIV (5-i%)
53ao(i%)=440*(v%(i%)/4800)^(2/3)
54bk%(i%)=i%*v%(i%) DIV 4
55av(i%)=2*PI/v%(i%)
56by(i%)=bk%(i%)*av(i%)
57af%(i%)=0:ax%(i%)=12+i%*5
58NEXT
59ENDPROC
60DEF PROCcr(g$)
61LOCAL q%
62IF LEN(g$)<>1 ENDPROC
63g$=FNbx(g$):q%=ASC(g$)
64IF g$="H" aj%=NOT aj%:ENDPROC
65IF g$="V" ak%=1-ak%:ENDPROC
66IF aj% ENDPROC
67IF q%=136 h%=(h%+4750) MOD 4800:m%=TRUE
68IF q%=137 h%=(h%+50) MOD 4800:m%=TRUE
69IF (ak%=1)=0 THEN 76
70IF q%=138 AND aa%>0 aa%=aa%-5
71IF q%=139 AND aa%<40 aa%=aa%+5
72IF g$="1" h%=0:m%=TRUE
73IF g$="2" h%=600:m%=TRUE
74IF g$="J" PROCay
75GOTO 82
76IF q%>=49 AND q%<=52 n%=q%-48
77IF q%=138 AND ag%>0 ag%=ag%-1
78IF q%=139 AND ag%<4 ag%=ag%+1
79IF g$="E" af%(n%)=(af%(n%)+1) MOD 6
80IF g$="A" PROCbz(0)
81IF g$="F" PROCbz(1)
82IF g$="G" al%=NOT al%
83IF g$="P" OR g$=" " m%=NOT m%
84IF g$="R" h%=0
85IF g$="+" OR g$="=" w%=w%+1
86IF g$="-" w%=w%-1
87IF w%<1 w%=1
88IF w%>4 w%=4
89ENDPROC
90DEF PROCcq(ad)
91IF ad<=0 OR m% OR aj% ENDPROC
92h%=(h%+ad*w%) MOD 4800
93ENDPROC
94DEF PROCcu(k,bm)
95am=640+k*COS(bm)
96aq=492+0.30*k*SIN(bm)
97az=-k*SIN(bm)
98ENDPROC
99DEF PROCbz(cv%)
100LOCAL ar%,ca%
101ar%=v%(n%)
102ca%=(ar%+cv%*ar% DIV 2-bk%(n%)) MOD ar%
103h%=h%-h% MOD ar%+ca%
104m%=TRUE
105ENDPROC
106DEF PROCcb(f%,u)
107LOCAL e,a,z
108e=af%(f%)/10:a=ao(f%)
109PROCcu(a,u-PI/2)
110am=640+(am-640)*SQR(1-e*e)
111z=az-a*e
112aq=492-z*ag%/10
113az=z
114ENDPROC
115DEF PROCcc(f%,ab%)
116LOCAL e,u,bn,j%,ba
117e=af%(f%)/10
118bn=by(f%)+(ab% MOD v%(f%))*av(f%)
119u=bn
120IF (e>0)=0 THEN 124
121FOR j%=1 TO 5
122u=u-(u-e*SIN(u)-bn)/(1-e*COS(u))
123NEXT
124ba=1-e*COS(u)
125cw=ao(f%)*ba
126cz=100*ao(f%)*av(f%)*SQR((2-ba)/ba)
127PROCcb(f%,u)
128ENDPROC
129DEF PROCco(ab%)
130LOCAL i%
131IF ak%=1 PROCda(ab%):ENDPROC
132FOR i%=1 TO 4
133PROCcc(i%,ab%)
134ae(i%)=am:o(i%)=aq:aw(i%)=az
135ap(i%)=cw:bl(i%)=cz
136NEXT
137PROCp
138ENDPROC
139DEF PROCay
140LOCAL cd%
141cd%=h% MOD 600:m%=TRUE
142IF aa%=0 AND cd%<85 h%=(h%-cd%+85) MOD 4800:ENDPROC
143IF aa%=0 AND cd%<194 h%=(h%-cd%+194) MOD 4800:ENDPROC
144IF aa%=0 AND cd%<407 h%=(h%-cd%+407) MOD 4800:ENDPROC
145IF aa%=0 AND cd%<516 h%=(h%-cd%+516) MOD 4800:ENDPROC
146IF aa%=0 AND cd%<685 h%=(h%-cd%+685) MOD 4800:ENDPROC
147IF aa%=5 AND cd%<84 h%=(h%-cd%+84) MOD 4800:ENDPROC
148IF aa%=5 AND cd%<194 h%=(h%-cd%+194) MOD 4800:ENDPROC
149IF aa%=5 AND cd%<407 h%=(h%-cd%+407) MOD 4800:ENDPROC
150IF aa%=5 AND cd%<517 h%=(h%-cd%+517) MOD 4800:ENDPROC
151IF aa%=5 AND cd%<684 h%=(h%-cd%+684) MOD 4800:ENDPROC
152IF aa%=10 AND cd%<79 h%=(h%-cd%+79) MOD 4800:ENDPROC
153IF aa%=10 AND cd%<192 h%=(h%-cd%+192) MOD 4800:ENDPROC
154IF aa%=10 AND cd%<409 h%=(h%-cd%+409) MOD 4800:ENDPROC
155IF aa%=10 AND cd%<522 h%=(h%-cd%+522) MOD 4800:ENDPROC
156IF aa%=10 AND cd%<679 h%=(h%-cd%+679) MOD 4800:ENDPROC
157IF aa%=15 AND cd%<70 h%=(h%-cd%+70) MOD 4800:ENDPROC
158IF aa%=15 AND cd%<190 h%=(h%-cd%+190) MOD 4800:ENDPROC
159IF aa%=15 AND cd%<411 h%=(h%-cd%+411) MOD 4800:ENDPROC
160IF aa%=15 AND cd%<531 h%=(h%-cd%+531) MOD 4800:ENDPROC
161IF aa%=15 AND cd%<670 h%=(h%-cd%+670) MOD 4800:ENDPROC
162IF aa%=20 AND cd%<54 h%=(h%-cd%+54) MOD 4800:ENDPROC
163IF aa%=20 AND cd%<186 h%=(h%-cd%+186) MOD 4800:ENDPROC
164IF aa%=20 AND cd%<415 h%=(h%-cd%+415) MOD 4800:ENDPROC
165IF aa%=20 AND cd%<547 h%=(h%-cd%+547) MOD 4800:ENDPROC
166IF aa%=20 AND cd%<654 h%=(h%-cd%+654) MOD 4800:ENDPROC
167IF aa%=25 AND cd%<18 h%=(h%-cd%+18) MOD 4800:ENDPROC
168IF aa%=25 AND cd%<182 h%=(h%-cd%+182) MOD 4800:ENDPROC
169IF aa%=25 AND cd%<419 h%=(h%-cd%+419) MOD 4800:ENDPROC
170IF aa%=25 AND cd%<583 h%=(h%-cd%+583) MOD 4800:ENDPROC
171IF aa%=25 AND cd%<618 h%=(h%-cd%+618) MOD 4800:ENDPROC
172IF aa%=30 AND cd%<175 h%=(h%-cd%+175) MOD 4800:ENDPROC
173IF aa%=30 AND cd%<426 h%=(h%-cd%+426) MOD 4800:ENDPROC
174IF aa%=30 AND cd%<775 h%=(h%-cd%+775) MOD 4800:ENDPROC
175IF aa%=35 AND cd%<167 h%=(h%-cd%+167) MOD 4800:ENDPROC
176IF aa%=35 AND cd%<434 h%=(h%-cd%+434) MOD 4800:ENDPROC
177IF aa%=35 AND cd%<767 h%=(h%-cd%+767) MOD 4800:ENDPROC
178IF aa%=40 AND cd%<155 h%=(h%-cd%+155) MOD 4800:ENDPROC
179IF aa%=40 AND cd%<446 h%=(h%-cd%+446) MOD 4800:ENDPROC
180IF aa%=40 AND cd%<755 h%=(h%-cd%+755) MOD 4800:ENDPROC
181ENDPROC
182DEF FNah(d)
183LOCAL a,b,ce
184IF d<=148 =1
185IF d>=292 =0
186a=(d*d+72*72-220*220)/(2*d*72)
187b=(d*d+220*220-72*72)/(2*d*220)
188ce=72*72*ACS(a)+220*220*ACS(b)-d*72*SQR(1-a*a)
189=ce/(PI*72*72)
190DEF PROCda(ab%)
191LOCAL l,ai
192l=(ab% MOD 1200)*PI/600
193bb=SIN(aa%*PI/180):bo=COS(aa%*PI/180)
194bp=640+344*SIN(l)
195bq=492-344*bb*COS(l)
196as=344*bo*COS(l)
197ai=SQR((bp-640)^2+(bq-492)^2)
198db=INT(ai*10+0.5)/10
199ah%=INT(100*FNah(ai)+0.5)
200br$=STR$(ah%)
201IF ah%=100 AND ai>148 br$=">99"
202IF ah%=0 AND ai<292 br$="<1"
203cf%=(as<0 AND ai+72<=220)
204at$="Far side"
205IF as>=0 at$="Near side"
206IF (ai<292)=0 THEN 208
207IF as>=0 THEN at$="In front" ELSE at$="Partly hidden"
208IF cf% at$="Hidden behind"
209ENDPROC
210DEF PROCp
211LOCAL i%,j%,cg%
212FOR i%=0 TO 4
213p%(i%)=i%
214NEXT
215FOR i%=1 TO 4
216FOR j%=0 TO 4-i%
217IF aw(p%(j%))>aw(p%(j%+1)) cg%=p%(j%):p%(j%)=p%(j%+1):p%(j%+1)=cg%
218NEXT
219NEXT
220ENDPROC
221DEF PROCbw
222paint%=-1:CLS
223COLOUR 1
224PRINT TAB(0,0);"PLANETS"
225COLOUR 1
226IF (ak%=0)=0 THEN 231
227PRINT TAB(10,0);"ORBIT VIEW"
228PRINT TAB(0,2);"1-4 select   E stretch    Up/down tilt"
229PRINT TAB(0,3);"A closest    F farthest   G time dots"
230GOTO 234
231PRINT TAB(10,0);"MOON"
232PRINT TAB(0,2);"1 near pass    2 far pass    G path"
233PRINT TAB(0,3);"Up/down tilt    J next contact"
234PRINT TAB(0,29);"Left/right step  P pause/run  +/- speed"
235PRINT TAB(0,30);"V view   R zero time   H help   Q quit"
236ENDPROC
237DEF PROCcs
238CLS
239COLOUR 1
240IF (ak%=0)=0 THEN 258
241PRINT TAB(0,0);"PLANETS / ORBIT LAB"
242COLOUR 1
243PRINT TAB(0,3);"Each dot marks an eighth of a lap."
244PRINT TAB(0,5);"Tilt can make equal gaps look uneven."
245PRINT TAB(0,7);"1-4 picks a planet. E stretches its"
246PRINT TAB(0,8);"orbit from a circle to an ellipse."
247PRINT TAB(0,10);"The star stays at one focus."
248COLOUR 1
249PRINT TAB(0,13);"Try planet 4. Set e to 0.5."
250PRINT TAB(0,15);"A jumps to its closest approach."
251PRINT TAB(0,17);"F jumps to its most distant point."
252PRINT TAB(0,19);"Can you find a threefold change?"
253COLOUR 1
254PRINT TAB(0,22);"Tilt changes the view, not the orbit."
255PRINT TAB(0,24);"Distances use model units. Only the"
256PRINT TAB(0,25);"star attracts the planets in this lab."
257GOTO 275
258PRINT TAB(0,0);"PLANETS / HIDE THE MOON"
259COLOUR 1
260PRINT TAB(0,3);"The planet has radius 220. The moon"
261PRINT TAB(0,4);"has radius 72. Gap measures how far"
262PRINT TAB(0,5);"apart their centres look on screen."
263PRINT TAB(0,8);"Below 292 the two discs overlap."
264PRINT TAB(0,10);"At 148 or less one fits in the other."
265PRINT TAB(0,12);"Only the rear moon can disappear."
266COLOUR 1
267PRINT TAB(0,15);"Try 2. Tilt up until a sliver shows."
268PRINT TAB(0,17);"What is the smallest tilt that works?"
269PRINT TAB(0,19);"Now try 1 at the same tilt."
270COLOUR 1
271PRINT TAB(0,22);"J stops at the next change in overlap."
272PRINT TAB(0,24);"Use left or right for half a second."
273PRINT TAB(0,25);"Overlap is the share of the moon's"
274PRINT TAB(0,26);"disc inside the larger disc, rounded."
275COLOUR 1
276PRINT TAB(0,29);"H resume    V other lesson    Q quit"
277ENDPROC
278DEF PROCdc
279PLOT 69,24,196
280PLOT 69,581,473
281PLOT 69,1138,750
282PLOT 69,463,403
283PLOT 69,1020,680
284PLOT 69,345,333
285PLOT 69,902,610
286PLOT 69,227,263
287PLOT 69,784,540
288PLOT 69,109,817
289PLOT 69,666,470
290PLOT 69,1223,747
291PLOT 69,548,400
292PLOT 69,1105,677
293PLOT 69,430,330
294PLOT 69,987,607
295PLOT 69,312,260
296PLOT 69,869,537
297PLOT 69,194,814
298PLOT 69,751,467
299PLOT 69,76,744
300PLOT 69,633,397
301PLOT 69,1190,674
302PLOT 69,515,327
303PLOT 69,1072,604
304PLOT 69,397,257
305PLOT 69,954,534
306PLOT 69,279,811
307PLOT 69,836,464
308PLOT 69,161,741
309PLOT 69,718,394
310PLOT 69,43,671
311PLOT 69,600,324
312PLOT 69,1157,601
313ENDPROC
314DEF PROCch(dd%)
315LOCAL i%,x%,y%
316FOR i%=-4 TO 4
317x%=sn%(i%+16)*344 DIV 1000:y%=sn%(i%+4)*stilt% DIV 1000
318IF dd% y%=-y%
319PLOT 69,640+x%,492+y%
320NEXT
321ENDPROC
322DEF PROCde
323LOCAL bs$
324bs$="off"
325IF al% bs$="on"
326COLOUR 1
327PRINT TAB(0,27);SPC(39)
328PRINT TAB(0,27);"Tilt ";aa%;" deg";TAB(15,27);"Path ";bs$;TAB(26,27);"Gap ";db
329PRINT TAB(0,28);"Overlap ";br$;"%  "
330GCOL 0,0
331PROCbox(512,108,704,10,1)
332GCOL 0,1
333IF ah%>0 PROCbox(512,108,INT(7.04*ah%),10,1)
334COLOUR 1
335PRINT TAB(25,0);SPC(14)
336PRINT TAB(25,0);at$
337stilt%=344*bb
338PROCbc(898,594,148,-h%*PI/800,5)
339IF al% PROCch(FALSE)
340IF as<0 AND NOT cf% PROCbc(bp,bq,72,h%*PI/300,2)
341PROCbc(640,492,220,h%*PI/1200,1)
342IF al% PROCch(TRUE)
343IF as>=0 PROCbc(bp,bq,72,h%*PI/300,2)
344ENDPROC
345DEF PROCcp
346LOCAL i%,j%,f%
347GCOL 0,1
348VDU 24,0;172;1279;831;
349CLG
350VDU 26
351PROCdc
352IF ak%=1 PROCde:ENDPROC
353PROCbody
354ENDPROC
355DEF PROCstrip
356COLOUR 1
357PRINT TAB(0,5);"Speed ";w%;"x   ";
358IF m% THEN PRINT "PAUSED   "; ELSE PRINT "RUNNING  ";
359PRINT TAB(22,5);"Time ";h%/100;" s    "
360ENDPROC
361DEF PROCbody
362LOCAL i%,j%,f%
363PROCdf
364PROCci
365FOR i%=0 TO 4
366f%=p%(i%)
367PROCdg(f%)
368NEXT
369f%=n%
370GCOL 0,1
371FOR i%=-1 TO 1 STEP 2
372j%=ae(f%)+i%*(ax%(f%)+12)
373MOVE j%,o(f%)-10:DRAW j%,o(f%)+10
374MOVE j%,o(f%):DRAW j%+i%*10,o(f%)
375NEXT
376ENDPROC
377DEF PROCdf
378LOCAL f%
379f%=n%
380COLOUR 1
381PRINT TAB(25,0);"Planet ";f%
382PRINT TAB(0,6);SPC(39)
383PRINT TAB(0,6);"e = ";af%(f%)/10;TAB(11,6);"Lap ";v%(f%)/100;" s";TAB(23,6);"Tilt ";ag%*10;"%"
384COLOUR 1
385PRINT TAB(0,25);SPC(39)
386PRINT TAB(0,25);"Distance ";INT(ap(f%)+0.5);TAB(18,25);"Speed ";INT(bl(f%)+0.5);" /s"
387GCOL 0,0
388PROCbox(0,244,512,8,1)
389PROCbox(576,244,512,8,1)
390GCOL 0,1
391PROCbox(0,244,INT(ap(f%)*512/660),8,1)
392PROCbox(576,244,INT(bl(f%)*512/160),8,1)
393PRINT TAB(0,27);"Model units. Sizes vary freely."
394ENDPROC
395DEF PROCbc(cx,cy,k,l,t%)
396LOCAL rr%,ct%,st%,dx%,dy%,ex%,ey%,i%,su,co,temp
397!&7A=cx DIV 4:Y%=255-cy DIV 4:X%=k DIV 4:A%=0
398IF k=148 A%=56
399IF k=72 A%=94
400CALL ball%:GCOL 0,1:VDU 29,cx;cy;
401rr%=k*0.866:ct%=k*bo:st%=k*bb
402MOVE -k,0:DRAW -rr%,-st% DIV 2:DRAW 0,-st%:DRAW rr%,-st% DIV 2:DRAW k,0
403MOVE -rr%,ct% DIV 2:DRAW 0,ct% DIV 2-st%*7 DIV 8:DRAW rr%,ct% DIV 2
404MOVE -rr%,-ct% DIV 2:DRAW 0,-ct% DIV 2-st%*7 DIV 8:DRAW rr%,-ct% DIV 2
405su=SIN(l):co=COS(l)
406FOR i%=0 TO 2
407dx%=k*su:dy%=-st%*co
408IF co<0 dx%=-dx%:dy%=-dy%
409ex%=dx%*7 DIV 10:ey%=dy%*7 DIV 10
410MOVE 0,ct%:DRAW ex%,ey%+ct%*7 DIV 10:DRAW dx%,dy%:DRAW ex%,ey%-ct%*7 DIV 10:DRAW 0,-ct%
411temp=su:su=su*0.5+co*0.866025404:co=co*0.5-temp*0.866025404
412NEXT
413VDU 29,0;0;
414ENDPROC
415DEF PROCengine
416LOCAL pass%
417DIM code% 279,span% 113,bit% 7,mask% 7
418$span%="________^^^^^]]]]\\\[[ZZYYXXWWVUUTSRRQPONMLJIHFECA?=:72("
419$(span%+56)="MMMMMMMLLLLKKKJJIIHHGFFEDCBA@?><;9741("
420$(span%+94)=":::::999887654320.("
421!bit%=&10204080:bit%!4=&01020408
422!mask%=&E0C08000:mask%!4=&FEFCF8F0
423FOR pass%=0 TO 2 STEP 2
424P%=code%
425[OPT pass%
426.ball% STY &74:STX &75:STA &76:LDA #0:STA &78
427.row% CLC:LDA &76:ADC &75:TAX:LDA span%,X:SEC:SBC #40:STA &77
428SEC:SBC &78:BNE thick%:LDA #1
429.thick% STA &79:LDA &77:STA &78
430SEC:LDA &74:SBC &75:JSR strip%
431LDA &75:BEQ finish%:CLC:ADC &74:JSR strip%:DEC &75:JMP row%
432.finish% RTS
433.strip% TAX:LSR A:LSR A:LSR A:CLC:ADC #&58:STA &71
434TXA:LSR A:LSR A:LSR A:LSR A:LSR A:CLC:ADC &71:STA &71
435TXA:ASL A:ASL A:ASL A:AND #&C0:STA &70:TXA:AND #7:ORA &70:STA &70
436SEC:LDA &7A:SBC &77:TAX:LDA &7B:SBC #0:CLC:ADC &71:STA &71
437TXA:AND #&F8:CLC:ADC &70:STA &70:BCC begin%:INC &71
438.begin% TXA:AND #7:STA &72:TAX:LDA &77:ASL A:CLC:ADC &72:STA &73
439LDA &77:BEQ edge%
440LDA mask%,X:LDY #0:AND (&70),Y:STA (&70),Y
441LDA &73:AND #7:EOR #7:TAX:LDA mask%,X:STA &7C
442LDA &73:AND #&F8:TAY:LDA &7C
443JSR reverse%:AND (&70),Y:STA (&70),Y
444.black% TYA:SEC:SBC #8:BEQ edge%:TAY:LDA #0:STA (&70),Y:JMP black%
445.edge% LDA &79:STA &7D
446.white% LDA &72:JSR set%:LDA &73:JSR set%:INC &72:DEC &73:DEC &7D:BNE white%
447RTS
448.set% PHA:AND #7:TAX:PLA:AND #&F8:TAY:LDA bit%,X:ORA (&70),Y:STA (&70),Y:RTS
449.reverse% LDX #8
450.inverse% LSR A:ROL &7C:DEX:BNE inverse%:LDA &7C:RTS
451]
452NEXT
453IF P%>code%+280 STOP
454ENDPROC
455DEF PROCci
456LOCAL i%,j%,a,b,e,x%,y%,xa%,xb%,xc%,ya%,yb%,yc%,pen%
457FOR i%=1 TO 4
458a=ao(i%):e=af%(i%)/10:x%=a*SQR(1-e*e):y%=a*ag%/10
459pen%=21:IF i%=n% pen%=5
460VDU 29,640;492+y%*e;
461xa%=x%*383 DIV 1000:xb%=x%*707 DIV 1000:xc%=x%*924 DIV 1000
462ya%=y%*383 DIV 1000:yb%=y%*707 DIV 1000:yc%=y%*924 DIV 1000
463MOVE 0,-y%:PLOT pen%,xa%,-yc%:PLOT pen%,xb%,-yb%:PLOT pen%,xc%,-ya%:PLOT pen%,x%,0
464PLOT pen%,xc%,ya%:PLOT pen%,xb%,yb%:PLOT pen%,xa%,yc%:PLOT pen%,0,y%
465PLOT pen%,-xa%,yc%:PLOT pen%,-xb%,yb%:PLOT pen%,-xc%,ya%:PLOT pen%,-x%,0
466PLOT pen%,-xc%,-ya%:PLOT pen%,-xb%,-yb%:PLOT pen%,-xa%,-yc%:PLOT pen%,0,-y%
467NEXT
468VDU 29,0;0;
469IF NOT al% ENDPROC
470i%=af%(n%):a=ao(n%)/1000:b=a*ag%/10
471FOR j%=0 TO 4
472x%=a*tx%(i%,j%):y%=492-b*ty%(i%,j%)
473MOVE 634+x%,y%:DRAW 646+x%,y%:MOVE 640+x%,y%-6:DRAW 640+x%,y%+6
474IF x%>0 MOVE 634-x%,y%:DRAW 646-x%,y%:MOVE 640-x%,y%-6:DRAW 640-x%,y%+6
475NEXT
476ENDPROC
477DEF PROCdg(f%)
478LOCAL r%,x%,y%
479r%=ax%(f%):x%=ae(f%):y%=o(f%)
480MOVE x%-r%,y%:MOVE x%,y%+r%:PLOT 85,x%,y%-r%:PLOT 85,x%+r%,y%
481IF f%=0 GCOL 0,0:MOVE 620,492:DRAW 660,492:MOVE 640,472:DRAW 640,512:GCOL 0,1
482ENDPROC
483DEF FNbx(g$)
484IF LEN(g$)<>1 =g$
485IF ASC(g$)>=97 AND ASC(g$)<=122 =CHR$(ASC(g$)-32)
486=g$
487DEF PROCbox(x%,y%,w%,h%,fill%)
488MOVE x%,y%
489IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
490DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
491ENDPROC
