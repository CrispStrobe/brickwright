1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL a$
6VDU 23,1,0;0;0;0;
7COLOUR 128
8COLOUR 1
9PROCcu
10PROCby(-1)
11REPEAT
12a$=INKEY$(1)
13PROCcv(a$)
14IF j% PROCcw(TIME)
15PROCcx
16IF k% AND NOT j% PROCby(ab%)
17IF k% AND j% AND NOT at% PRINT TAB(0,30);"Spiele ";au%;"/";c%;"  ";q%;" BPM  Enter stoppt    ";
18UNTIL bz%
19SOUND 17,0,0,1
20VDU 23,1,1;0;0;0;
21ENDPROC
22DEF PROCcx
23IF ac% AND o%<0 SOUND 17,0,0,1
24IF o%>=0 SOUND 17,-12,o%,FNcy
25ENDPROC
26DEF PROCcu
27DIM p%(95),bm%(95),kx%(17),ky%(17)
28fast%=FALSE:ear%=FALSE:layout%=FALSE:oct%=0
29DIM bn%(23),bo%(23),bp%(23)
30u%=FALSE:bc%=FALSE:an%=1:ar%=1
31h%=4:aj%=TRUE:q%=150
32bz%=FALSE:k%=TRUE
33as%=FALSE:at%=FALSE:ca%=FALSE
34PROCcb
35ENDPROC
36DEF PROCcb
37ag%=0:ad%=0:c%=0:d%=0
38l%=-1:ax%=FALSE
39ab%=-1:ak%=h%:ao%=FALSE
40j%=FALSE:au%=0:ap%=-1
41o%=-1:k%=TRUE:ac%=TRUE
42bq%=FALSE
43ENDPROC
44DEF PROCcv(a$)
45LOCAL b%,v%
46fast%=FALSE:k%=FALSE:o%=-1:ac%=FALSE
47IF LEN(a$)<>1 ENDPROC
48a$=FNcc(a$):v%=ASC(a$)
49IF a$="Q" bz%=TRUE:j%=FALSE:ac%=TRUE:ENDPROC
50IF bc% bc%=FALSE:k%=TRUE:ENDPROC
51IF (a$="?")=0 THEN 54
52PROCz:bc%=TRUE
53ENDPROC
54IF (v%=9 OR a$="@")=0 THEN 58
55u%=NOT u%:k%=TRUE
56IF u% AND h%<4 h%=4
57ENDPROC
58IF a$="[" OR v%=138 PROCh(-1)
59IF a$="]" OR v%=139 PROCh(1)
60IF a$="+" OR a$="=" PROCq(10)
61IF a$="-" PROCq(-10)
62IF (a$="3")=0 THEN 67
63PROCz
64at%=NOT at%
65IF at% THEN PROCcd ELSE PROCaq(d%)
66ENDPROC
67IF (at%)=0 THEN 82
68IF a$="9" PROCcd:ENDPROC
69IF v%=8 OR v%=127 PROCcz:ENDPROC
70IF (v%=13)=0 THEN 73
71IF j% THEN PROCz ELSE PROCbd
72ENDPROC
73IF ah%>w% ENDPROC
74IF a$=" " PROCz:PROCce(-1):ENDPROC
75IF (u%)=0 THEN 79
76b%=INSTR("ZSXCFVGBNJMK,L./:",a$)
77IF b%>0 PROCbe(b%-4)
78GOTO 81
79b%=FNcf(a$)
80IF b%>=0 PROCbe(b%)
81ENDPROC
82IF a$="5" PROCda:ENDPROC
83IF a$="6" PROCl:ENDPROC
84IF (a$="7")=0 THEN 90
85IF (j%)=0 THEN 88
86PROCz
87GOTO 89
88PROCbd:ax%=j%
89ENDPROC
90IF a$="1" PROCaq(0):ENDPROC
91IF a$="9" PROCaq(c%):ENDPROC
92IF v%=136 PROCaq(d%-1):ENDPROC
93IF v%=137 PROCaq(d%+1):ENDPROC
94IF a$="R" as%=NOT as%:k%=TRUE:ENDPROC
95IF a$="8" OR a$="4" OR a$="2" PROCan(8 DIV VAL(a$)):ENDPROC
96IF v%=8 OR v%=127 PROCcg:ENDPROC
97IF (a$="0" OR (NOT u% AND a$="C"))=0 THEN 101
98IF c%>0 PROCay
99PROCcb
100ENDPROC
101IF (a$=" ")=0 THEN 107
102j%=FALSE:ap%=-1:ac%=TRUE
103ab%=-1:ao%=TRUE:ar%=an%
104PROCch(-1)
105k%=TRUE
106ENDPROC
107IF (u%)=0 THEN 112
108IF a$="O" OR a$="P" aj%=(a$="P"):k%=TRUE:ENDPROC
109b%=INSTR("ZSXCFVGBNJMK,L./:",a$)
110IF b%>0 PROCbe(b%-4):ENDPROC
111GOTO 116
112IF a$="N" aj%=NOT aj%:k%=TRUE:ENDPROC
113IF a$="Z" PROCcg:ENDPROC
114b%=FNcf(a$)
115IF b%>=0 PROCbe(b%):ENDPROC
116IF (a$="P" OR v%=13)=0 THEN 122
117IF (j%)=0 THEN 120
118PROCz
119GOTO 121
120PROCbd
121k%=TRUE:ac%=TRUE
122ENDPROC
123DEF PROCbe(b%)
124LOCAL g%
125g%=h%
126IF b%<0 b%=b%+12:g%=g%-1
127IF b%>12 b%=b%-12:g%=g%+1
128j%=FALSE:ap%=-1:ac%=TRUE
129ao%=FALSE:ar%=an%
130ab%=b%:ak%=g%
131o%=FNav(b%,g%)
132PROCcx
133IF at% THEN PROCce(o%) ELSE PROCci(b%,g%)
134IF NOT aj% AND NOT at% fast%=TRUE
135ac%=FALSE:o%=-1
136k%=TRUE
137ENDPROC
138DEF PROCcd
139PROCbd
140ah%=m%:cj%=0:ck%=0
141IF j% PROCby(-1)
142al$="Spiele die Melodie nach."
143ENDPROC
144DEF FNcl
145LOCAL am%
146am%=p%(ah%)
147=FNav(am% MOD 16-1,am% DIV 16 MOD 16)
148DEF PROCce(br%)
149LOCAL bf%
150bf%=FNcl
151IF (br%=bf%)=0 THEN 154
152ah%=ah%+1:al$="Richtig! Was kommt jetzt?"
153GOTO 158
154cj%=cj%+1
155IF br%<bf% THEN al$="Versuch es hoeher." ELSE al$="Versuch es tiefer."
156IF br%=-1 al$="Spiele einen Ton."
157IF bf%=-1 al$="Pause. Druecke die Leertaste."
158ENDPROC
159DEF PROCcz
160IF ah%>w% ENDPROC
161PROCz
162PROCaz(ah%)
163o%=FNcl:ck%=ck%+1
164al$="Achte auf "+FNcm(ab%,ak%)
165IF ao% al$="Pause. Druecke die Leertaste."
166ENDPROC
167DEF PROCh(bs%)
168h%=h%+bs%
169IF h%<3 h%=3
170IF u% AND h%<4 h%=4
171IF h%>7 h%=7
172k%=TRUE
173ENDPROC
174DEF PROCq(bs%)
175q%=q%+bs%
176IF q%<40 q%=40
177IF q%>240 q%=240
178k%=TRUE
179ENDPROC
180DEF FNcn
181=3000*ar%/q%
182DEF FNcy
183=-INT(-600*ar%/q%)
184DEF PROCz
185j%=FALSE:ax%=FALSE:ac%=TRUE
186o%=-1:ap%=-1:k%=TRUE
187PROCba(d%)
188ENDPROC
189DEF PROCba(f%)
190LOCAL i%,am%
191IF f%>=c% f%=c%-1
192IF f%<0 f%=0
193IF f%<ad% ad%=f%
194IF f%>=ad%+24 ad%=f%-11
195ag%=c%-ad%
196IF ag%>24 ag%=24
197IF ag%=0 ENDPROC
198FOR i%=0 TO ag%-1
199am%=p%(ad%+i%)
200bn%(i%)=am% MOD 16-1
201bo%(i%)=am% DIV 16 MOD 16
202bp%(i%)=am% DIV 256
203NEXT
204ENDPROC
205DEF PROCaz(f%)
206LOCAL i%
207PROCba(f%)
208ap%=f%:i%=f%-ad%
209ab%=bn%(i%):ak%=bo%(i%)
210ao%=(ab%=-1):ar%=bp%(i%)
211ENDPROC
212DEF PROCaq(f%)
213PROCz
214IF f%<0 f%=0
215IF f%>c% f%=c%
216d%=f%
217IF (f%=c%)=0 THEN 221
218ab%=-1:ao%=FALSE
219PROCba(f%)
220ENDPROC
221PROCaz(f%)
222o%=FNav(ab%,ak%)
223ENDPROC
224DEF PROCl
225PROCz
226IF l%>=0 l%=-1:ENDPROC
227IF c%=0 ENDPROC
228l%=d%
229IF l%=c% l%=l%-1
230ENDPROC
231DEF PROCay
232append%=FALSE:PROCsnap
233ENDPROC
234DEF PROCsnap
235LOCAL i%
236ca%=TRUE:co%=c%
237cp%=d%:cq%=l%
238IF append% OR c%=0 ENDPROC
239FOR i%=0 TO c%-1
240bm%(i%)=p%(i%)
241NEXT
242ENDPROC
243DEF PROCda
244LOCAL i%,aa%
245IF NOT ca% ENDPROC
246IF (NOT append%)=0 THEN 250
247FOR i%=0 TO 95
248aa%=bm%(i%):bm%(i%)=p%(i%):p%(i%)=aa%
249NEXT
250aa%=c%:c%=co%:co%=aa%
251aa%=d%:d%=cp%:cp%=aa%
252aa%=l%:l%=cq%:cq%=aa%
253PROCaq(d%)
254ENDPROC
255DEF PROCan(bt%)
256an%=bt%:k%=TRUE
257IF d%=c% OR NOT aj% ENDPROC
258IF p%(d%) DIV 256=bt% ENDPROC
259PROCay
260p%(d%)=p%(d%) MOD 256+256*bt%
261PROCaq(d%)
262ENDPROC
263DEF PROCcg
264LOCAL i%
265PROCz
266IF c%=0 ENDPROC
267PROCay
268IF d%=c% d%=d%-1
269c%=c%-1:l%=-1
270IF (d%<c%)=0 THEN 274
271FOR i%=d% TO c%-1
272p%(i%)=p%(i%+1)
273NEXT
274ab%=-1:ao%=FALSE
275IF d%<c% PROCaz(d%):ENDPROC
276IF c%>0 THEN PROCaz(c%-1) ELSE PROCba(0)
277ENDPROC
278DEF PROCdo(b%)
279IF b%<0 OR b%>12 ENDPROC
280PROCch(b%)
281ENDPROC
282DEF PROCch(b%)
283PROCci(b%,h%)
284ENDPROC
285DEF PROCci(b%,g%)
286LOCAL i%
287IF NOT aj% OR b%< -1 OR b%>12 ENDPROC
288IF (as% OR d%=c%)=0 THEN 299
289IF c%=96 ENDPROC
290append%=(d%=c%)
291fast%=(append% AND l%<0 AND ag%<24)
292PROCsnap
293IF (d%<c%)=0 THEN 297
294FOR i%=c% TO d%+1 STEP -1
295p%(i%)=p%(i%-1)
296NEXT
297c%=c%+1
298GOTO 300
299PROCay
300p%(d%)=b%+1+16*g%+256*an%
301ap%=d%:d%=d%+1:l%=-1
302IF (fast%)=0 THEN 305
303bn%(ag%)=b%:bo%(ag%)=g%:bp%(ag%)=an%:ag%=ag%+1
304GOTO 306
305PROCba(d%)
306ENDPROC
307DEF PROCbu
308LOCAL aa%
309m%=d%:w%=c%-1
310IF m%=c% m%=0
311IF l%<0 ENDPROC
312m%=l%
313IF d%<c% w%=d%
314IF w%<m% aa%=w%:w%=m%:m%=aa%
315ENDPROC
316DEF PROCbd
317PROCbu
318j%=(c%>0):ax%=FALSE
319au%=m%:ap%=-1:o%=-1
320bq%=FALSE:ac%=TRUE:k%=TRUE
321ENDPROC
322DEF PROCcw(bg%)
323LOCAL ai
324o%=-1:ac%=FALSE
325IF NOT j% ENDPROC
326IF (NOT bq%)=0 THEN 328
327db%=bg%:bh=0:bq%=TRUE
328ai=FNdc(bg%,db%)
329IF (ai>=bh)=0 THEN 333
330IF ai-bh>FNcn bh=ai
331PROCdd
332bh=bh+FNcn
333ENDPROC
334DEF PROCdd
335o%=-1
336IF NOT j% ENDPROC
337IF (au%>w%)=0 THEN 340
338IF NOT ax% PROCz:ENDPROC
339au%=m%
340LOCAL item%
341item%=p%(au%):ap%=au%
342ab%=item% MOD 16-1:ak%=item% DIV 16 MOD 16
343ao%=(ab%=-1):ar%=item% DIV 256
344ac%=TRUE
345o%=FNav(ab%,ak%)
346au%=au%+1:k%=TRUE
347ENDPROC
348DEF FNdc(bg%,de%)
349LOCAL ai
350ai=bg%-de%
351IF ai<0 ai=ai+4294967296
352=ai
353DEF FNcf(a$)
354LOCAL bv%
355IF LEN(a$)<>1 =-1
356a$=FNcc(a$)
357bv%=INSTR("AWSEDFTGYHUJK",a$)
358IF bv%=0 =-1
359=bv%-1
360DEF FNdp(e%)
361=FNav(e%,4)
362DEF FNav(e%,g%)
363IF g%=8 AND e%=1 =249
364IF e%<0 OR e%>12 OR g%<3 OR g%>7 =-1
365=53+(g%-4)*48+4*e%
366DEF FNdf(e%)
367IF e%<0 OR e%>12 =""
368=MID$("C C#D D#E F F#G G#A A#H C ",e%*2+1,2)
369DEF FNcm(e%,g%)
370LOCAL r$
371r$=FNdf(e%)
372IF r$="" =""
373IF RIGHT$(r$,1)=" " r$=LEFT$(r$,1)
374IF e%=12 g%=g%+1
375=r$+STR$(g%)
376DEF FNdg(e%)
377IF e%<0 OR e%>12 =-1
378=VAL(MID$("0011233445567",e%+1,1))
379DEF FNdh(e%)
380IF e%<0 OR e%>12 =FALSE
381=(e%=1 OR e%=3 OR e%=6 OR e%=8 OR e%=10)
382DEF PROCby(b%)
383LOCAL r$,n$
384IF (NOT fast%)=0 THEN 401
385IF ear% AND at% AND NOT bc% AND u%=layout% AND h%=oct% PROCanswer:ENDPROC
386ear%=FALSE
387CLS
388COLOUR 1
389IF bc% PROCdi:ENDPROC
390IF at% PROCdj:ENDPROC
391IF (u%)=0 THEN 396
392PRINT TAB(0,0);"P I A N O     Electron     @/Tab Tausch"
393PRINT TAB(0,2);"Auf/ab Oktave  +/- Tempo  P an O aus"
394PRINT TAB(0,3);"Enter Start/Stopp  Leer Pause  0 neu"
395GOTO 399
396PRINT TAB(0,0);"P I A N O     Studio       @/Tab Tausch"
397PRINT TAB(0,2);"Auf/ab Oktave  +/- Tempo  N Aufnahme"
398PRINT TAB(0,3);"P Start/Stopp Leer Pause Z weg C neu"
399PRINT TAB(0,4);"2/4/8 Dauer  Ruecktaste loescht  ? Hilfe"
400PRINT TAB(0,5);"1 Start 9 Ende  Links/rechts 5 zurueck"
401n$="AUS"
402IF aj% n$="AN"
403PRINT TAB(0,6);SPC(39);TAB(0,7);SPC(39);TAB(0,6);"C";h%;"  ";q%;" BPM  Aufn. ";n$;"  ";c%;"/96  1/";8 DIV an%
404PROCdk
405PROCdl
406COLOUR 1
407IF (u%)=0 THEN 411
408IF NOT fast% PROCbi("ZXCVBNM,./","S FG JKL :",b%)
409r$="C ist der Grundton. Z und X darunter."
410GOTO 413
411IF NOT fast% PROCbi("ASDFGHJK","WE TYU  ",b%)
412r$="A W S E D F T G Y H U J K zum Spielen"
413IF b%>=0 r$="Ton "+FNcm(b%,ak%)+"   Tonhoehe "+STR$(FNav(b%,ak%))
414IF ao% r$="PAUSE   1/"+STR$(8 DIV ar%)
415IF j% r$="Spiele "+STR$(au%)+"/"+STR$(c%)+"  "+STR$(q%)+" BPM  Enter stoppt"
416IF bl%>=0 PROCspot
417bl%=-1
418IF b%>=0 bl%=b%+(ak%-h%)*12+3
419IF bl%>16 OR (NOT u% AND (bl%<3 OR bl%>15)) bl%=-1
420IF bl%>=0 PROCspot
421PRINT TAB(0,30);r$;SPC(39-LEN(r$));
422IF fast% ENDPROC
423PRINT TAB(0,31);"6 Marke  7 Schleife  3 Hoertest  Q Ende";
424ENDPROC
425DEF PROCspot
426GCOL 3,1
427PROCbox(kx%(bl%)-12,ky%(bl%)-12,24,24,1)
428GCOL 0,1
429ENDPROC
430DEF PROCdj
431PRINT TAB(0,0);"NACH GEHOeR    3 Noten    Q Ende"
432COLOUR 1
433IF (u%)=0 THEN 437
434PRINT TAB(0,2);"Electron    @/Tab Tausch    Auf/ab C";h%
435PROCbi("ZXCVBNM,./","S FG JKL :",-1)
436GOTO 439
437PRINT TAB(0,2);"Studio      @/Tab Tausch    Auf/ab C";h%
438PROCbi("ASDFGHJK","WE TYU  ",-1)
439IF (c%=0)=0 THEN 443
440PRINT TAB(2,9);"Mit 3 zurueck zu den Noten."
441PRINT TAB(2,11);"Nimm ein paar Toene auf, dann 3."
442ENDPROC
443ear%=TRUE:layout%=u%:oct%=h%
444PROCanswer
445ENDPROC
446DEF PROCanswer
447PRINT TAB(2,14);SPC(37)
448IF ah%=m% GCOL 0,0:PROCbox(64,696,1152,24,1)
449PRINT TAB(0,4);"Enter Start/Stopp    +/- ";q%;" BPM"
450PRINT TAB(0,5);"Ruecktaste Tipp    9 Neustart"
451PRINT TAB(2,8);"Richtig ";ah%-m%;"/";w%-m%+1
452GCOL 0,1
453PROCbox(64,696,1152,24,0)
454IF ah%>m% PROCbox(64,696,1152*(ah%-m%) DIV (w%-m%+1),24,1)
455COLOUR 1
456PRINT TAB(2,11);"Fehler ";cj%;"    Tipps ";ck%
457IF (j%)=0 THEN 460
458PRINT TAB(2,14);"Hoer zu..."
459GOTO 464
460IF (ah%>w%)=0 THEN 463
461PRINT TAB(2,14);"Geschafft! 9 zum Wiederholen."
462GOTO 464
463PRINT TAB(2,14);al$
464COLOUR 1
465PRINT TAB(2,17);"Toene und Pausen in deinem Tempo."
466PRINT TAB(2,18);"Deine Aufnahme bleibt erhalten."
467PRINT TAB(0,30);"Leer Pause    3 zurueck zu den Noten"
468ENDPROC
469DEF PROCdk
470LOCAL n$
471n$="Neu"
472IF (d%<c%)=0 THEN 476
473n$="Aendern"
474IF as% n$="Einfuegen"
475n$=n$+" "+STR$(d%+1)
476IF NOT aj% n$="Ueben"
477IF aj% AND c%=96 AND (d%=96 OR as%) n$="Voll"
478IF (j%)=0 THEN 481
479n$="Abspiel"
480IF ax% n$="Schleife"
481PRINT TAB(0,7);n$;
482IF ag%>0 PRINT "  ";ad%+1;"-";ad%+ag%;
483IF (l%>=0)=0 THEN 487
484PROCbu
485PRINT "  * ";m%+1;"-";w%+1;"  6 aus"
486GOTO 488
487IF as% THEN PRINT "   R ersetzen" ELSE PRINT "   R einfuegen"
488ENDPROC
489DEF PROCdl
490LOCAL i%,cr%,x%,y%,f%
491IF fast% AND NOT aj% ENDPROC
492IF fast% AND ag%=1 PRINT TAB(2,8);SPC(37);TAB(2,19);SPC(37);
493IF fast% PROCslot(ag%-1):ENDPROC
494FOR cr%=0 TO 1
495FOR i%=0 TO 4
496GCOL 0,1
497y%=680-cr%*200+i%*12
498MOVE 32,y%:DRAW 1248,y%
499NEXT
500NEXT
501IF (ag%=0)=0 THEN 505
502PRINT TAB(3,8);"Leertaste setzt eine Pause."
503PRINT TAB(3,19);"Enter spielt ab. Ruecktaste loescht."
504ENDPROC
505PROCbu
506FOR i%=0 TO ag%-1
507PROCslot(i%)
508NEXT
509ENDPROC
510DEF PROCslot(i%)
511LOCAL f%,x%,y%
512f%=i%+ad%
513x%=80+(i% MOD 12)*96:y%=668-(i% DIV 12)*200
514bj%=bp%(i%)
515IF l%>=0 IF f%>=m% AND f%<=w% GCOL 0,1:PROCbox(x%-46,y%-97,92,4,1)
516IF NOT j% AND f%=d% GCOL 0,1:PROCbox(x%-47,y%-90,94,188,0)
517PROCcs(bn%(i%),bo%(i%),x%,y%,f%=ap%)
518ENDPROC
519DEF PROCbi(bw$,dm$,b%)
520LOCAL i%,x%,ae%,bk%,aw%,bx$
521ae%=128:bk%=128:aw%=0
522IF u% ae%=112:bk%=80:aw%=-3
523FOR i%=1 TO LEN(bw$)
524x%=bk%+(i%-1)*ae%
525GCOL 0,1:PROCbox(x%,100,ae%-4,264,0)
526VDU 5:MOVE x%+ae%/2-16,136
527PRINT MID$(bw$,i%,1);
528VDU 4
529NEXT
530bl%=-1
531FOR i%=1 TO LEN(bw$)
532x%=bk%+(i%-1)*ae%
533kx%(aw%+3)=x%+ae% DIV 2:ky%(aw%+3)=178
534aw%=aw%+1
535bx$=MID$(dm$,i%,1)
536IF (bx$<>" ")=0 THEN 542
537GCOL 0,1:PROCbox(x%+ae%-38,228,72,136,1)
538GCOL 0,0
539VDU 5:MOVE x%+ae%-16,286:PRINT bx$;:VDU 4
540kx%(aw%+3)=x%+ae%-2:ky%(aw%+3)=324
541aw%=aw%+1
542NEXT
543ENDPROC
544DEF PROCdi
545PRINT TAB(1,1);"EINE MELODIE, ZWEI TASTATUREN"
546COLOUR 1
547PRINT TAB(1,4);"@ wechselt. Die Noten bleiben."
548PRINT TAB(1,6);"Studio     A S D F G H J K"
549PRINT TAB(1,7);"Electron   C V B N M , . /"
550PRINT TAB(1,8);"Beide Reihen spielen C-Dur."
551PRINT TAB(1,9);"Dunkle Tasten spielen erhoehte Toene."
552PRINT TAB(1,10);"Auf/ab wechselt die Oktave."
553PRINT TAB(1,11);"O oder N beendet die Aufnahme."
554PRINT TAB(1,12);"P oder N nimmt auf. 3 uebt das Gehoer."
555PRINT TAB(1,14);"BEARBEITEN   96 Plaetze, 24 sichtbar"
556COLOUR 1
557PRINT TAB(1,16);"8 Achtel   4 Viertel   2 Halbe"
558PRINT TAB(1,17);"Leer setzt eine gleich lange Pause."
559PRINT TAB(1,18);"Links/rechts waehlt. 1 Anfang, 9 Ende."
560PRINT TAB(1,19);"Spiele zum Ersetzen. R fuegt ein."
561PRINT TAB(1,20);"2/4/8 aendert die Dauer der Auswahl."
562PRINT TAB(1,21);"Ruecktaste loescht. 5 zurueck/vor."
563PRINT TAB(1,22);"Enter spielt ab hier. 7 wiederholt."
564PRINT TAB(1,23);"6 markiert den Start. Waehle das Ende."
565PRINT TAB(1,24);"Teste 1 6 rechts rechts 7. Enter haelt."
566PRINT TAB(1,25);"6 hebt die Marke auf. 9 haengt an."
567PRINT TAB(1,26);"Ueber H5 gilt die Oktavziffer."
568PRINT TAB(1,28);"Jede Taste zurueck    Q Ende"
569ENDPROC
570DEF FNdn(e%,g%)
571LOCAL af%
572af%=FNdg(e%)
573IF e%=12 g%=g%+1:af%=0
574IF g%>5 g%=5
575=af%+(g%-4)*7
576DEF PROCcs(b%,g%,x%,s%,ct%)
577LOCAL y%,af%,bb%,t%,i%
578IF b%< -1 OR b%>12 ENDPROC
579bb%=1
580GCOL 0,bb%
581IF ct% AND j% PROCbox(x%-47,s%-90,94,188,0)
582IF (b%=-1)=0 THEN 588
583PROCdisc(x%+10,s%+60,8)
584MOVE x%+16,s%+60:DRAW x%-4,s%+12
585MOVE x%-4,s%+12:DRAW x%-12,s%+8
586VDU 5:MOVE x%-24,s%-60:PRINT "-";8 DIV bj%;:VDU 4
587ENDPROC
588af%=FNdn(b%,g%):y%=s%+af%*6
589GCOL 0,1
590IF (af%<=0)=0 THEN 594
591FOR i%=0 TO af% STEP -2
592MOVE x%-20,s%+6*i%:DRAW x%+20,s%+6*i%
593NEXT
594IF af%>=12 MOVE x%-20,s%+72:DRAW x%+20,s%+72
595IF (bj%=4)=0 THEN 599
596GCOL 0,0:PROCbox(x%-8,y%-4,16,12,1)
597GCOL 0,bb%:PROCbox(x%-8,y%-8,16,16,0)
598GOTO 600
599GCOL 0,bb%:PROCbox(x%-8,y%-4,16,12,1)
600t%=1
601IF af%>=6 t%=-1
602MOVE x%+9*t%,y%:DRAW x%+9*t%,y%+38*t%
603IF (bj%=1)=0 THEN 606
604MOVE x%+9*t%,y%+38*t%:DRAW x%+9*t%+14,y%+26*t%
605MOVE x%+9*t%+14,y%+26*t%:DRAW x%+9*t%+10,y%+16*t%
606IF (FNdh(b%))=0 THEN 611
607MOVE x%-26,y%-12:DRAW x%-26,y%+12
608MOVE x%-36,y%-12:DRAW x%-36,y%+12
609MOVE x%-42,y%-4:DRAW x%-20,y%-4
610MOVE x%-42,y%+4:DRAW x%-20,y%+4
611IF b%=12 g%=g%+1
612VDU 5
613MOVE x%-12,s%-60
614PRINT STR$(g%);
615VDU 4
616ENDPROC
617DEF PROCdq(b%)
618bj%=1
619PROCcs(b%,h%,608,668,TRUE)
620ENDPROC
621DEF FNcc(a$)
622IF LEN(a$)<>1 =a$
623IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
624=a$
625DEF PROCbox(x%,y%,w%,h%,fill%)
626MOVE x%,y%
627IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
628DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
629ENDPROC
630DEF PROCdisc(x%,y%,r%)
631LOCAL i%,d%
632FOR i%=-r% TO r% STEP 4
633d%=SQR(r%*r%-i%*i%)
634MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
635NEXT
636ENDPROC
