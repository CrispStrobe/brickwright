1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL a$,z%,s%,bu%
6VDU 23,1,0;0;0;0;
7PROCcn
8PROCcb
9IF al% THEN VDU 23,1,1;0;0;0;:ENDPROC
10PROCaw
11PROCbv
12bu%=TIME
13REPEAT
14a$=INKEY$(1)
15s%=FALSE
16IF (LEN(a$)>0)=0 THEN 54
17z%=ASC(a$)
18IF (f%=0 AND r%=1 AND NOT am% AND m$="" AND (INSTR("aAdDwWsSzZxX:/",a$)<>0 OR (z%>=136 AND z%<=139)))=0 THEN 22
19PROCcursor:PROCco(a$):PROCcursor
20PRINT TAB(7,3);CHR$(65+h%);j%+1;" ";
21GOTO 54
22am%=FALSE
23IF a$="q" OR a$="Q" al%=TRUE
24IF (a$="r" OR a$="R")=0 THEN 27
25PROCaw
26s%=TRUE
27IF (a$="f" OR a$="F")=0 THEN 31
28PROCcb
29IF NOT al% PROCaw
30s%=TRUE
31IF (d%>0 AND (a$="t" OR a$="T"))=0 THEN 33
32d%=d% MOD 6+1:PROCaw:s%=TRUE
33IF (a$="v" OR a$="V")=0 THEN 35
34ax%=NOT ax%:s%=TRUE
35IF (f%<>0 AND a$=" ")=0 THEN 37
36PROCaw:s%=TRUE:a$="":z%=0
37IF (f%=0 AND r%=1)=0 THEN 50
38PROCco(a$)
39m$=""
40IF a$="E" OR a$="e" PROCam
41IF a$="h" OR a$="H" PROCcp
42IF (a$=" " OR z%=13)=0 THEN 49
43PROCcq
44IF (ay%)=0 THEN 47
45SOUND 1,-9,140,2
46GOTO 49
47IF m$="" m$="That cell is occupied. Choose another."
48SOUND 1,-7,44,2
49s%=TRUE
50IF (a$="u" OR a$="U")=0 THEN 52
51PROCcr:s%=TRUE
52IF (a$="c" OR a$="C")=0 THEN 54
53an%=(an%+1) MOD 3:s%=TRUE
54IF (f%>0 AND f%<3 AND TIME-bu%>=25)=0 THEN 56
55bk%=1-bk%:bu%=TIME:s%=TRUE
56IF (s% AND NOT al%)=0 THEN 62
57IF (r%=2 AND f%=0 AND ay%)=0 THEN 61
58PRINT TAB(10+aq%,6+be%);CHR$(225+bm%);
59PRINT TAB(1,27);"Computer is thinking ...";SPC(12);
60GOTO 62
61PROCbv
62IF (f%=0 AND r%=2 AND NOT al%)=0 THEN 66
63PROCcs
64SOUND 1,-9,116,2
65PROCbv
66UNTIL al%
67VDU 23,1,1;0;0;0;
68CLS
69PRINT "Fivefold board closed."
70ENDPROC
71DEF PROCcursor
72GCOL 3,1
73MOVE 324+32*h%,800-32*j%
74PLOT 9,24,0:PLOT 9,0,24:PLOT 9,-24,0:PLOT 9,0,-24
75GCOL 0,1
76ENDPROC
77DEF PROCco(a$)
78LOCAL z%
79IF LEN(a$)<>1 OR f%<>0 OR r%<>1 ENDPROC
80z%=ASC(a$)
81IF a$="a" OR a$="A" OR a$="z" OR a$="Z" OR z%=136 h%=h%-1
82IF a$="d" OR a$="D" OR a$="x" OR a$="X" OR z%=137 h%=h%+1
83IF a$="w" OR a$="W" OR a$=":" OR z%=139 j%=j%-1
84IF a$="s" OR a$="S" OR a$="/" OR z%=138 j%=j%+1
85IF h%<0 h%=0
86IF h%>=e% h%=e%-1
87IF j%<0 j%=0
88IF j%>=e% j%=e%-1
89ENDPROC
90DEF PROCcc
91IF an%=0 VDU 19,0,4,0,0,0,19,1,7,0,0,0:bl$="Classic"
92IF an%=1 VDU 19,0,0,0,0,0,19,1,6,0,0,0:bl$="Night"
93IF an%=2 VDU 19,0,7,0,0,0,19,1,0,0,0,0:bl$="Paper"
94cu$=FNshape(bm%):cv$=FNshape(bn%)
95COLOUR 128:COLOUR 1
96ENDPROC
97DEF FNshape(sh%)
98IF sh%=0 THEN ="circle"
99IF sh%=1 THEN ="square"
100="diamond"
101DEF FNce(ao%,o%)
102ao%=(ao%+1) MOD 3
103IF ao%=o% ao%=(ao%+1) MOD 3
104=ao%
105DEF PROCbw(x%,y%,b%)
106LOCAL sh%
107sh%=bm%:IF b%=2 sh%=bn%
108GCOL 0,1
109IF sh%=0 PROCbox(x%-12,y%-8,24,16,1):PROCbox(x%-8,y%-12,16,24,1)
110IF sh%=1 PROCbox(x%-12,y%-12,24,24,1)
111IF sh%=2 MOVE x%,y%-12:MOVE x%-12,y%:PLOT 85,x%+12,y%:PLOT 85,x%,y%+12
112IF b%=2 GCOL 0,0:PROCbox(x%-4,y%-4,8,8,1)
113ENDPROC
114DEF PROCcf(bo%)
115PRINT TAB(3,bo%);"You ";cu$
116PRINT TAB(21,bo%);"CPU ";cv$
117PROCbw(56,1008-bo%*32,1)
118PROCbw(632,1008-bo%*32,2)
119ENDPROC
120DEF PROCaz
121PROCcc
122CLS
123COLOUR 1
124PRINT TAB(12,2);"F I V E F O L D"
125COLOUR 1
126PRINT TAB(2,5);"Make five in a row on a 19 x 19 grid."
127PRINT TAB(2,6);"Horizontal, vertical or diagonal."
128PRINT TAB(2,7);"Longer lines count too."
129PROCcf(10)
130PRINT TAB(2,12);"C colours   ";bl$;"   (press to cycle)"
131COLOUR 1
132PRINT TAB(2,13);"D your shape   O CPU shape"
133PRINT TAB(2,14);"L opponent   ";FNcw
134PRINT TAB(2,15);"WHO GOES FIRST?"
135COLOUR 1
136PRINT TAB(2,17);"Y / 1 / Space   You"
137PRINT TAB(2,18);"N / 2           Computer"
138PRINT TAB(2,19);"T tactics   6 guided positions"
139PRINT TAB(2,21);"Move with arrows or WASD."
140PRINT TAB(2,22);"Z left   X right   : up   / down"
141PRINT TAB(2,24);"Space or Return places a counter."
142PRINT TAB(2,25);"U takes back your move and the reply."
143PRINT TAB(2,26);"H suggests a move and explains it."
144PRINT TAB(2,27);"V marks winning cells for each side."
145PRINT TAB(2,29);"E tests a move without playing it."
146PRINT TAB(2,28);"R rematch   F choose first   Q quit"
147ENDPROC
148DEF PROCcb
149LOCAL a$
150d%=0
151PROCaz
152a$=""
153IF (NOT (a$="1" OR a$="2" OR a$="y" OR a$="Y" OR a$="n" OR a$="N" OR a$=" " OR a$=CHR$(13)))=0 THEN 166
154a$=INKEY$(5)
155IF (a$="L" OR a$="l")=0 THEN 158
156ap%=ap% MOD 3+1
157PROCaz
158IF a$="q" OR a$="Q" THEN al%=TRUE:ENDPROC
159IF a$="T" OR a$="t" THEN d%=1:ENDPROC
160IF a$="D" OR a$="d" THEN bm%=FNce(bm%,bn%):PROCaz
161IF a$="O" OR a$="o" THEN bn%=FNce(bn%,bm%):PROCaz
162IF (a$="C" OR a$="c")=0 THEN 165
163an%=(an%+1) MOD 3
164PROCaz
165GOTO 153
166bp%=1
167IF a$="2" OR a$="n" OR a$="N" bp%=2
168ENDPROC
169DEF FNcw
170IF ap%=1 THEN ="1 Builder"
171IF ap%=2 THEN ="2 Guard"
172="3 Tactician"
173DEF PROCcn
174ap%=3
175e%=19:an%=0:bm%=0:bn%=1
176DIM grid% 528,v%(3),w%(3),ba% 360,bb% 360
177c%=grid%+48:PROCengine
178VDU 23,224,255,128,128,128,128,128,128,128
179VDU 23,225,255,128,156,190,190,190,156,128
180VDU 23,226,255,128,190,190,190,190,190,128
181VDU 23,227,255,128,136,156,190,156,136,128
182VDU 23,228,255,128,156,162,162,162,156,128
183VDU 23,229,255,128,190,162,162,162,190,128
184VDU 23,230,255,128,136,148,162,148,136,128
185VDU 23,231,128,128,128,128,128,128,128,128
186VDU 23,232,255,0,0,0,0,0,0,0
187VDU 23,233,128,0,0,0,0,0,0,0
188DIM tiles% 23,row% 20
189row%?19=231:row%?20=13
190P%=tiles%
191[OPT 2
192LDY #18
193.tile% LDA (&70),Y:TAX:LDA &72,X:STA row%,Y:DEY:BPL tile%
194RTS
195]
196DIM bc%(3),cg%(6)
197d%=0:ch%=0
198v%(0)=1:v%(1)=0:v%(2)=1:v%(3)=1
199w%(0)=0:w%(1)=1:w%(2)=1:w%(3)=-1
200al%=FALSE:bp%=1
201ENDPROC
202DEF PROCci
203LOCAL i%
204FOR i%=0 TO 524 STEP 4:grid%!i%=&03030303:NEXT:grid%?528=3
205FOR i%=c% TO c%+414 STEP 23
206!i%=0:i%!4=0:i%!8=0:i%!12=0:i%!15=0
207NEXT
208c%?433=4
209h%=e% DIV 2:j%=e% DIV 2
210ag%=0:p%=0:r%=bp%:f%=0:ay%=FALSE
211bd%=0:bk%=1:m$=""
212aq%=-1:be%=-1:ax%=FALSE:am%=FALSE
213ENDPROC
214DEF PROCaw
215LOCAL i%,o%,q%
216PROCci
217IF d%=0 ENDPROC
218r%=1
219IF (d%=3 OR d%=4)=0 THEN 234
220q%=1:IF d%=4 q%=2
221o%=3-q%
222FOR i%=1 TO 4
223IF (i%<>2)=0 THEN 225
224c%?(9+i%+23*(9))=q%:c%?(9+23*(9+i%))=q%
225NEXT
226c%?(14+23*(9))=o%:c%?(9+23*(14))=o%
227c%?(5+23*(8))=o%:c%?(7+23*(5))=o%
228c%?(6+23*(13))=o%:c%?(13+23*(6))=o%
229ag%=12
230ar$="Create two winning replies."
231IF d%=4 ar$="Prevent a fork at the crossing."
232h%=11:j%=11
233ENDPROC
234IF (d%=6)=0 THEN 242
235FOR i%=0 TO 4
236IF i%<>3 c%?(i%+23*(4-i%))=2
237IF i%<>2 c%?(12+i%+23*(16))=1
238NEXT
239ag%=8:ar$="Which gap wins the race?"
240h%=3:j%=1
241ENDPROC
242q%=1:IF d%=2 q%=2
243o%=3-q%
244FOR i%=0 TO 4
245IF i%<>2 c%?(8+i%+23*(9))=q%
246NEXT
247c%?(10+23*(6))=o%:c%?(10+23*(7))=o%:c%?(10+23*(8))=o%
248c%?(13+23*(5))=o%
249ar$="Complete the broken four."
250IF d%=2 ar$="Block the broken four."
251IF (d%=5)=0 THEN 254
252c%?(13+23*(5))=0:c%?(10+23*(5))=2
253ar$="They have two wins. Beat them."
254ag%=8:h%=9:j%=10
255ENDPROC
256DEF PROCcq
257LOCAL ok%
258ay%=FALSE
259IF c%?(h%+23*(j%))<>0 ENDPROC
260IF (d%>0 AND p%=0)=0 THEN 277
261ok%=FNab(h%,j%,1)
262IF (d%=2)=0 THEN 265
263ok%=FNab(h%,j%,2)
264GOTO 270
265IF (d%=3)=0 THEN 268
266ok%=FNah(h%,j%,1)>=1000000
267GOTO 270
268IF (d%=4)=0 THEN 270
269ok%=FNah(h%,j%,2)>=1000000
270IF (NOT ok%)=0 THEN 275
271m$="Try again. Look for a gap."
272IF d%=3 OR d%=4 m$="Try a cell shared by two lines."
273IF d%>=5 m$="Win now instead of defending."
274ENDPROC
275IF NOT cg%(d%) ch%=ch%+1
276cg%(d%)=TRUE:ax%=TRUE
277PROCcj(h%,j%,1)
278ENDPROC
279DEF FNbf(x%,y%)
280=(x%>=0 AND x%<e% AND y%>=0 AND y%<e%)
281DEF PROCcj(x%,y%,b%)
282ay%=FALSE
283IF f%<>0 OR b%<>r% ENDPROC
284IF NOT FNbf(x%,y%) ENDPROC
285IF c%?(x%+23*(y%))<>0 ENDPROC
286c%?(x%+23*(y%))=b%
287ba%?(p%)=x%:bb%?(p%)=y%:p%=p%+1
288ag%=ag%+1:ay%=TRUE
289aq%=x%:be%=y%
290IF (FNab(x%,y%,b%))=0 THEN 293
291f%=b%
292PROCcy(x%,y%,b%)
293IF f%=0 AND ag%=e%*e% f%=3
294IF f%=0 r%=3-b%
295IF f%<>0 AND d%=0 bc%(f%)=bc%(f%)+1
296ENDPROC
297DEF PROCcr
298LOCAL ac%
299ay%=FALSE
300ac%=p%-1
301IF (ac%>=0)=0 THEN 303
302IF c%?(ba%?ac%+23*bb%?ac%)=2 ac%=ac%-1
303IF (ac%<0)=0 THEN 306
304m$="No move of yours to take back."
305ENDPROC
306h%=ba%?(ac%):j%=bb%?(ac%)
307IF f%<>0 AND d%=0 bc%(f%)=bc%(f%)-1
308IF (p%>ac%)=0 THEN 312
309p%=p%-1:ag%=ag%-1
310c%?(ba%?p%+23*bb%?p%)=0
311GOTO 308
312aq%=-1:be%=-1
313IF (p%>0)=0 THEN 315
314aq%=ba%?(p%-1):be%=bb%?(p%-1)
315f%=0:bd%=0:bk%=1:r%=1
316m$="Move taken back. Try another cell."
317ENDPROC
318DEF PROCdf(b%)
319IF b%<1 OR b%>2 ENDPROC
320bp%=b%
321PROCci
322ENDPROC
323DEF PROCcy(x%,y%,b%)
324LOCAL g%,ad%,aj%
325bd%=0
326FOR g%=0 TO 3
327ad%=FNae(x%,y%,-v%(g%),-w%(g%),b%)
328aj%=FNae(x%,y%,v%(g%),w%(g%),b%)
329IF (ad%+aj%+1>=5)=0 THEN 334
330cz%=x%-ad%*v%(g%):da%=y%-ad%*w%(g%)
331db%=v%(g%):dc%=w%(g%)
332bd%=ad%+aj%+1
333g%=3
334NEXT
335ENDPROC
336DEF FNae(x%,y%,sx%,sy%,b%)
337LOCAL a1%,inc%,n%
338inc%=sx%+23*sy%:a1%=c%+x%+23*y%:n%=-1
339REPEAT:a1%=a1%+inc%:n%=n%+1:UNTIL ?a1%<>b%
340=n%
341DEF FNab(x%,y%,b%)
342=FNah(x%,y%,b%)=2000000
343DEF PROCcs
344IF f%<>0 OR r%<>2 ENDPROC
345PROCck(2)
346IF t%<0 THEN f%=3:ENDPROC
347PROCcj(t%,ak%,2)
348m$="CPU: "+u$
349ENDPROC
350DEF PROCcp
351IF f%<>0 OR r%<>1 ENDPROC
352PROCck(1)
353IF t%<0 ENDPROC
354h%=t%:j%=ak%
355m$="Hint: "+u$
356ENDPROC
357DEF PROCam
358LOCAL x%,y%
359am%=FALSE
360IF f%<>0 OR r%<>1 ENDPROC
361IF c%?(h%+23*(j%))<>0 THEN m$="That cell is occupied. Choose another.":ENDPROC
362am%=TRUE:bg%=0:bq%=0:cl$="":cm$=""
363IF FNab(h%,j%,1) THEN m$="That move wins now.":ENDPROC
364c%?(h%+23*(j%))=1
365!&70=c%-97:PROCnext(1)
366IF (x%>=0)=0 THEN 375
367IF (FNab(x%,y%,1))=0 THEN 370
368bg%=bg%+1
369IF bg%<=3 cl$=cl$+CHR$(65+x%)+STR$(y%+1)+" "
370IF (FNab(x%,y%,2))=0 THEN 373
371bq%=bq%+1
372IF bq%<=3 cm$=cm$+CHR$(65+x%)+STR$(y%+1)+" "
373PROCnext(1)
374GOTO 366
375c%?(h%+23*(j%))=0
376m$="Neither side can finish in one."
377IF bg%=1 m$="One threat. Expect a block."
378IF bg%>=2 m$="Two wins or more. One block fails."
379IF bq%>0 m$="Careful! The CPU can win first."
380ENDPROC
381DEF PROCck(b%)
382LOCAL x%,y%,bx%,ah%,bh%,as%,bi%,by%,br%
383br%=3
384IF b%=2 AND d%=0 br%=ap%
385IF (ag%=0)=0 THEN 389
386t%=e% DIV 2:ak%=e% DIV 2
387u$="Control the centre."
388ENDPROC
389bi%=-1:by%=-1
390bx%=-1:t%=-1:ak%=-1
391!&70=c%-97:PROCnext(0)
392IF (x%>=0)=0 THEN 414
393bh%=FNah(x%,y%,b%)
394IF (bh%=2000000)=0 THEN 397
395t%=x%:ak%=y%:u$="Complete five."
396ENDPROC
397IF (bi%<0)=0 THEN 412
398as%=0:IF br%>=2 as%=FNah(x%,y%,3-b%)
399IF (as%=2000000)=0 THEN 402
400bi%=x%:by%=y%
401GOTO 412
402IF br%<>3 as%=0
403ah%=bh%*6+as%*5+50-ABS(e% DIV 2-x%)-ABS(e% DIV 2-y%)
404IF (ah%>bx%)=0 THEN 412
405bx%=ah%:t%=x%:ak%=y%
406u$="Build an open line."
407IF as%>bh% u$="Break up a line."
408IF as%>=100000 u$="Prevent a threat."
409IF bh%>=100000 u$="Threaten five next turn."
410IF as%>=1000000 u$="Stop a double threat."
411IF bh%>=1000000 u$="Make two winning threats."
412PROCnext(0)
413GOTO 392
414IF (bi%>=0)=0 THEN 416
415t%=bi%:ak%=by%:u$="Block an immediate win."
416IF (t%<0)=0 THEN 423
417FOR y%=0 TO e%-1
418FOR x%=0 TO e%-1
419IF (c%?(x%+23*(y%))=0 AND t%<0)=0 THEN 421
420t%=x%:ak%=y%:u$="Start a new line."
421NEXT
422NEXT
423ENDPROC
424DEF PROCnext(win%)
425LOCAL pos%
426IF win% THEN CALL wins% ELSE CALL seek%
427pos%=(!&70 AND &FFFF)+96-c%
428x%=pos% MOD 23:y%=pos% DIV 23
429IF pos%>432 x%=-1
430ENDPROC
431DEF FNah(x%,y%,b%)
432LOCAL score%
433!&70=c%+x%+23*y%-96:A%=b%:CALL rank%
434IF ?&77 THEN =2000000
435score%=!&74 AND &FFFF
436IF ?&76>=2 THEN =score%+1000000
437=score%+100000*?&76
438DEF FNau(x%)
439=336+x%*32
440DEF FNav(y%)
441=812-y%*32
442DEF PROCde
443LOCAL x%,y%,k%,l%
444!&70=c%-97:PROCnext(1)
445IF (x%>=0)=0 THEN 457
446k%=FNau(x%):l%=FNav(y%)
447IF (FNab(x%,y%,1))=0 THEN 451
448GCOL 0,1
449MOVE k%-10,l%:DRAW k%+10,l%
450MOVE k%,l%-10:DRAW k%,l%+10
451IF (FNab(x%,y%,2))=0 THEN 455
452GCOL 0,1
453MOVE k%-10,l%-10:DRAW k%+10,l%+10
454MOVE k%-10,l%+10:DRAW k%+10,l%-10
455PROCnext(1)
456GOTO 445
457ENDPROC
458DEF PROCbv
459LOCAL x%,y%,k%,l%,i%,ca$
460PROCcc
461CLS
462GCOL 0,1
463PRINT TAB(10,5);"ABCDEFGHIJKLMNOPQRS"
464FOR y%=0 TO 18
465!&70=c%+23*y%:?&72=224:?&73=225+bm%:?&74=228+bn%
466CALL tiles%
467PRINT TAB(7,6+y%);RIGHT$(" "+STR$(y%+1),2);" ";$row%;
468NEXT
469PRINT TAB(10,25);STRING$(19,CHR$(232));CHR$(233);
470IF ax% AND f%=0 PROCde
471ca$="--"
472IF (aq%>=0)=0 THEN 478
473ca$=CHR$(65+aq%)+STR$(be%+1)
474k%=FNau(aq%):l%=FNav(be%)
475GCOL 0,1
476MOVE k%-12,l%-12:DRAW k%+12,l%-12
477MOVE k%-12,l%+12:DRAW k%+12,l%+12
478IF (bd%>0 AND bk%)=0 THEN 483
479GCOL 0,1
480FOR i%=0 TO bd%-1
481PROCbox(FNau(cz%+i%*db%)-12,FNav(da%+i%*dc%)-12,24,24,0)
482NEXT
483IF (f%=0 AND r%=1)=0 THEN 485
484PROCcursor
485COLOUR 1
486PRINT TAB(12,0);"F I V E F O L D"
487IF d%=0 PRINT TAB(1,0);"CPU ";ap%
488COLOUR 1
489IF (d%=0)=0 THEN 492
490PRINT TAB(4,1);"Wins: you ";bc%(1);"  CPU ";bc%(2);"  Draws ";bc%(3)
491GOTO 494
492PRINT TAB(1,1);"Tactics ";d%;"/6   Solved ";ch%;"/6"
493IF p%>0 PRINT TAB(28,1);"Correct!"
494PROCcf(2)
495PRINT TAB(2,3);"Cell ";CHR$(65+h%);j%+1;TAB(15,3);"Moves ";ag%;TAB(28,3);"Last ";ca$
496IF (am%)=0 THEN 503
497COLOUR 1:PRINT TAB(1,27);m$
498COLOUR 1
499PRINT TAB(1,28);"Your wins ";bg%;TAB(20,28);cl$
500PRINT TAB(1,29);"CPU wins ";bq%;TAB(20,29);cm$
501PRINT TAB(1,30);"Move, then E again. Space places."
502ENDPROC
503IF (f%>0)=0 THEN 506
504PRINT TAB(1,28);"U takes back the last exchange."
505GOTO 510
506IF (ax%)=0 THEN 509
507PRINT TAB(1,28);"Winning cells: + you   X CPU   V hide"
508GOTO 510
509PRINT TAB(1,28);"Arrows move   Space places   V wins"
510PRINT TAB(1,29);"E test  H hint  U undo  C ";bl$
511IF (d%=0)=0 THEN 514
512PRINT TAB(1,30);"R rematch   F setup/tactics   Q quit"
513GOTO 515
514PRINT TAB(1,30);"T next   R retry   F setup   Q quit"
515IF (d%>0 AND f%>0)=0 THEN 520
516IF f%=1 PRINT TAB(1,27);"You win! Space repeats the puzzle."
517IF f%=2 PRINT TAB(1,27);"CPU wins. Space repeats the puzzle."
518IF f%=3 PRINT TAB(1,27);"Draw. Space repeats the puzzle."
519ENDPROC
520IF (f%=0)=0 THEN 526
521IF (r%=1 AND m$="")=0 THEN 523
522IF d%>0 AND p%=0 THEN PRINT TAB(2,27);ar$ ELSE PRINT TAB(3,27);"Your move. Find a line of five."
523IF r%=2 PRINT TAB(5,27);"Computer is considering a move..."
524IF m$<>"" PRINT TAB(1,27);m$
525GOTO 534
526IF (f%=1)=0 THEN 529
527COLOUR 1:PRINT TAB(5,27);"YOU WIN! SPACE: play again"
528GOTO 534
529IF (f%=2)=0 THEN 532
530PRINT TAB(5,27);"Computer wins. SPACE: rematch"
531GOTO 534
532IF (f%=3)=0 THEN 534
533PRINT TAB(5,27);"Full board. SPACE: rematch"
534ENDPROC
535DEF PROCengine
536LOCAL pass%
537DIM code% 287,steps% 7,near% 24
538!steps%=&E917FF01:steps%!4=&EA16E818
539FOR pass%=0 TO 24:READ near%?pass%:NEXT
540DATA 48,49,50,51,52,71,72,73,74,75,94,95,96,97,98,117,118,119,120,121,140,141,142,143,144
541FOR pass%=0 TO 2 STEP 2
542P%=code%
543[OPT pass%
544.seek% INC &70:BNE same%:INC &71
545.same% LDY #96:LDA (&70),Y:CMP #4:BEQ done%
546CMP #0:BNE seek%:LDX #24
547.nearby% LDY near%,X:LDA (&70),Y:BEQ more%:CMP #3:BCC done%
548.more% DEX:BPL nearby%:BMI seek%
549.done% RTS
550.wins% JSR seek%:CMP #4:BEQ done%
551LDA #1:JSR rank%:LDA &77:STA &7D
552LDA #2:JSR rank%:LDA &77:ORA &7D:BEQ wins%:RTS
553.rank% STA &7C:LDA #0:STA &74:STA &75:STA &76:STA &77:LDX #7
554.axis% LDA #0:STA &78:STA &79:STA &7A:STA &7B
555.side% LDY #96
556.run% JSR step%:CMP &7C:BNE edge%
557INC &78:LDA &78:CMP #4:BCC run%:INC &77:RTS
558.edge% CMP #0:BNE closed%:INC &79
559LDA #1:STA &7B
560.gap% CLC:LDA &7B:ADC &78:CMP #4:BCS closed%
561JSR step%:CMP &7C:BNE closed%:INC &7B:BNE gap%
562.closed% TXA:AND #1:BEQ pair%
563LDA &7B:STA &7A:LDA #0:STA &7B:DEX:JMP side%
564.pair% LDY &79:BEQ skip%
565LDA &7A:JSR threat%:LDA &7B:JSR threat%
566CPY #2:BNE once%:INY
567.once% TXA:PHA:LDX &78
568.add% CLC:LDA &74:ADC lo%,X:STA &74:LDA &75:ADC hi%,X:STA &75:DEY:BNE add%
569PLA:TAX
570.skip% DEX:BMI done2%:JMP axis%
571.done2% RTS
572.step% TYA:CLC:ADC steps%,X:TAY:LDA (&70),Y:RTS
573.threat% CLC:ADC &78:CMP #4:BCC back%:INC &76
574.back% RTS
575.lo%
576]
577!P%=&845F0C01:P%=P%+4
578[OPT pass%
579.hi%
580]
581!P%=&03000000:P%=P%+4
582NEXT
583IF P%>code%+288 STOP
584ENDPROC
585DEF PROCbox(x%,y%,w%,h%,fill%)
586MOVE x%,y%
587IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
588DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
589ENDPROC
