1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 5:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL b$,bk%,bl%,r,bm%
6VDU 23,1,0;0;0;0;
7PROCcx
8bk%=TIME:bm%=TRUE
9REPEAT
10IF bm% PROCcy(ai%)
11b$=FNcg(INKEY$(5))
12bl%=TIME:r=(bl%-bk%) AND &FFFF
13IF r>=32768 THEN r=0 ELSE bk%=bl%
14PROCch(r)
15PROCcz(b$)
16bm%=(b$<>"" OR (NOT aa% AND NOT ae%))
17UNTIL b$="Q"
18VDU 23,1,1;0;0;0;
19ENDPROC
20DEF PROCda
21LOCAL i%
22DIM as% 199,at% 199,cj% 199,af%(3)
23DIM bn%(64),u%(64),au%(64)
24FOR i%=1 TO 3:af%(i%)=0:NEXT
25l%=0:ae%=FALSE
26PROCck
27PROCbo(1)
28av%=FALSE:aw%=FALSE:aa%=FALSE
29ai%=0:ax%=0
30PROCay(0)
31ENDPROC
32DEF PROCay(c%)
33aj%=ax%
34IF aj%=0 aj%=1+(c% DIV 1200) MOD 3
35az%=aw% OR (c% MOD 3600>=2400)
36cl=4*SIN(c%*PI/200)
37IF az% cl=19*SIN(c%*PI/100)
38ENDPROC
39DEF PROCcz(b$)
40IF LEN(b$)<>1 ENDPROC
41b$=FNcg(b$)
42IF ae% ae%=FALSE:ENDPROC
43IF b$="H" ae%=TRUE:ENDPROC
44IF (b$="W" OR b$="S")=0 THEN 50
45IF (b$="W")=0 THEN 48
46IF l%=1 THEN l%=0 ELSE l%=1
47GOTO 49
48IF l%=2 THEN l%=0 ELSE l%=2
49ENDPROC
50IF b$="I" b$=CHR$(139)
51IF b$="K" b$=CHR$(138)
52IF b$="J" b$=CHR$(136)
53IF b$="L" b$=CHR$(137)
54IF l%=1 PROCdb(b$)
55IF l%=2 PROCdc(b$)
56IF b$="P" OR b$=" " aa%=NOT aa%
57IF b$="T" aw%=NOT aw%
58IF b$="B" AND l%=0 av%=NOT av%
59IF INSTR("123",b$)>0 ax%=VAL(b$)
60IF b$="A" ax%=0
61PROCay(ai%)
62ENDPROC
63DEF PROCch(r)
64IF r<=0 OR aa% OR ae% ENDPROC
65ak=ak+r/s%
66ak=ak-INT(ak)
67al=al+r/320
68al=al-INT(al)
69ai%=(ai%+r) MOD 28800
70PROCay(ai%)
71ENDPROC
72DEF PROCde(c%)
73LOCAL bp
74bp=2*PI*(c% MOD 2400)/2400
75d=640+384*SIN(bp)
76e=260+12*SIN(bp*3)
77ENDPROC
78DEF PROCcx
79PROCda
80help%=0:last%=-1:light%=0:CLS
81ENDPROC
82DEF PROCdf
83IF aj%=1 bq$="Tag":VDU 19,0,4,0,0,0,19,1,6,0,0,0,19,2,2,0,0,0
84IF aj%=2 bq$="Abend":VDU 19,0,5,0,0,0,19,1,4,0,0,0,19,2,3,0,0,0
85IF aj%=3 bq$="Nacht":VDU 19,0,0,0,0,0,19,1,4,0,0,0,19,2,6,0,0,0
86VDU 19,3,7,0,0,0
87ENDPROC
88DEF PROCdg(c%)
89LOCAL x%,y%,i%,j%
90GCOL 0,1:PROCbox(0,192,1279,320,1)
91GCOL 0,3
92IF (aj%=3)=0 THEN 94
93FOR i%=1 TO 21:PLOT 69,(557*i%) MOD 1260,532+(277*i%) MOD 222:NEXT
94PROCsun(1072,690+100*(aj%=2),44)
95IF aj%=3 GCOL 0,0:PROCsun(1052,702,40)
96GCOL 0,3
97IF (l%=0)=0 THEN 110
98FOR i%=1 TO 11
99x%=1072+((i%*53+c% DIV 8) MOD 48)-24:y%=510-28*i%
100MOVE x%-i%*4,y%:DRAW x%+i%*4,y%
101NEXT
102FOR i%=1 TO 4
103x%=((c% DIV 3)+i%*59) MOD 320
104IF az% x%=(x%*2) MOD 320
105y%=146+80*i%+16*SIN(i%+c%/80)
106FOR j%=0 TO 3
107MOVE x%,y%:DRAW x%+72,y%+6:x%=x%+320
108NEXT
109NEXT
110GCOL 0,3
111MOVE 284,496:MOVE 656,556:PLOT 85,990,496
112GCOL 0,2
113MOVE 360,512:MOVE 668,560:PLOT 85,926,512
114FOR i%=0 TO 2
115x%=486+i%*152:y%=644+70*(i% MOD 2)
116MOVE x%-8,528:MOVE x%+8,528:PLOT 85,x%+cl,y%
117x%=x%+cl
118FOR j%=-1 TO 1 STEP 2
119MOVE x%,y%:MOVE x%+j%*64,y%+32:PLOT 85,x%+j%*128,y%-20
120MOVE x%,y%:MOVE x%+j%*40,y%:PLOT 85,x%+j%*90,y%-68
121NEXT
122NEXT
123ENDPROC
124DEF PROCsun(x%,y%,radius%)
125LOCAL offset%
126offset%=radius%*41 DIV 100
127MOVE x%-radius%,y%-offset%:MOVE x%-radius%,y%+offset%
128PLOT 85,x%-offset%,y%-radius%:PLOT 85,x%-offset%,y%+radius%
129PLOT 85,x%+offset%,y%-radius%:PLOT 85,x%+offset%,y%+radius%
130PLOT 85,x%+radius%,y%-offset%:PLOT 85,x%+radius%,y%+offset%
131ENDPROC
132DEF PROCdh
133LOCAL bs$,ba$,bt$
134bs$="Wechsel"
135IF ax%<>0 bs$="Fest"
136bt$="Laeuft"
137IF aa% bt$="Pause"
138ba$="Ruhig"
139IF az% ba$="Boeen"
140IF aw% ba$="Wind an"
141COLOUR 3
142PROCa(0,bq$+" "+bs$+" "+bt$)
143PROCa(3,"")
144IF l%=1 PROCdi:ENDPROC
145IF l%=2 PROCdj:ENDPROC
146COLOUR 3
147PROCa(1,"1 Tag   2 Abend     3 Nacht   A Wechsel")
148COLOUR 3
149PROCa(2,"W Wellenlabor       S Segeln   H Hilfe")
150PROCa(28,"")
151PROCa(29,"")
152PRINT TAB(0,26);"Meer: ";ba$;TAB(0,27);"Boot: ";
153IF av% THEN PRINT "an"; ELSE PRINT "aus";
154COLOUR 3
155PROCa(30,"P Pause   T Wind    B Boot   Q Ende")
156ENDPROC
157DEF PROCcy(c%)
158PROCay(c%)
159IF ae% PROCdl:ENDPROC
160IF help% VDU 22,5:VDU 23,1,0;0;0;0;:help%=0:last%=-1
161IF (l%=0 OR l%<>last% OR aj%<>light%)=0 THEN 166
162PROCdf
163CLS
164PROCdg(c%)
165last%=l%:light%=aj%
166IF (l%>0)=0 THEN 174
167VDU 29,0;64;
168IF (l%=1)=0 THEN 171
169PROCdm
170GOTO 172
171GCOL 0,0:PROCbox(0,128,1279,292,1):PROCdn
172VDU 29,0;0;
173GOTO 175
174IF av% PROCdo(c%)
175PROCdh
176ENDPROC
177DEF PROCdo(c%)
178PROCde(c%)
179PROCdp
180ENDPROC
181DEF PROCdp
182GCOL 0,3
183MOVE d-64,e
184DRAW d-40,e-24
185DRAW d+48,e-24
186DRAW d+72,e
187DRAW d-64,e
188MOVE d,e:DRAW d,e+112
189MOVE d-6,e+108
190MOVE d-6,e+20
191PLOT 85,d-64,e+20
192GCOL 0,3
193MOVE d+6,e+82
194MOVE d+6,e+20
195PLOT 85,d+48,e+20
196ENDPROC
197DEF FNcg(b$)
198IF LEN(b$)<>1 =b$
199IF ASC(b$)>=97 AND ASC(b$)<=122 =CHR$(ASC(b$)-32)
200=b$
201DEF PROCa(f%,dq$)
202LOCAL cut%
203IF ae% PRINT TAB(0,f%);LEFT$(dq$,39);:ENDPROC
204IF f%>=28 THEN f%=26+2*(f%-28) ELSE f%=2*f%
205IF (LEN(dq$)>20)=0 THEN 211
206cut%=21
207IF (cut%>LEN(dq$)-19 AND MID$(dq$,cut%,1)<>" ")=0 THEN 210
208cut%=cut%-1
209GOTO 207
210IF MID$(dq$,cut%,1)=" " dq$=LEFT$(dq$,cut%-1)+STRING$(21-cut%," ")+MID$(dq$,cut%+1)
211PRINT TAB(0,f%);LEFT$(dq$+STRING$(39," "),39);
212ENDPROC
213DEF PROCck
214ac%=48:q%=480:s%=320
215ak=0:al=0:ap%=FALSE
216bx%=0:bc%=FALSE
217ENDPROC
218DEF PROCdb(b$)
219IF (b$=CHR$(139))=0 THEN 222
220IF ac%<96 ac%=ac%+12
221GOTO 251
222IF (b$=CHR$(138))=0 THEN 225
223IF ac%>0 ac%=ac%-12
224GOTO 251
225IF (b$=CHR$(136))=0 THEN 228
226IF s%>80 s%=s%-40
227GOTO 251
228IF (b$=CHR$(137))=0 THEN 231
229IF s%<640 s%=s%+40
230GOTO 251
231IF (b$="+" OR b$="=")=0 THEN 234
232IF q%<960 q%=q%+80
233GOTO 251
234IF (b$="-")=0 THEN 237
235IF q%>160 q%=q%-80
236GOTO 251
237IF (b$="C")=0 THEN 241
238ap%=NOT ap%
239IF ap% al=ak
240GOTO 251
241IF (b$=CHR$(13))=0 THEN 244
242PROCdr
243GOTO 251
244IF (b$="R")=0 THEN 247
245PROCck
246GOTO 251
247IF (b$="N")=0 THEN 251
248aa%=FALSE
249PROCch(s% DIV 4)
250aa%=TRUE
251ENDPROC
252DEF PROCwave(amp%,length%,phase,dots%)
253LOCAL inc%,x%,prev,value,hold,step,scale,angle
254inc%=32:IF length%<320 inc%=16
255step=2*PI*inc%/length%:scale=2*COS(step)
256angle=2*PI*(-112/length%-phase)
257prev=amp%*SIN(angle-step):value=amp%*SIN(angle)
258MOVE 48,280+value
259FOR x%=48+inc% TO 1232 STEP inc%
260hold=value:value=scale*value-prev:prev=hold
261IF dots% THEN PLOT 69,x%,280+value ELSE DRAW x%,280+value
262NEXT
263ENDPROC
264DEF FNbz
265=100*q%/s%
266DEF PROCdm
267LOCAL x%,y%,bd%,v%
268GCOL 0,0:PROCbox(32,144,1216,272,1)
269GCOL 0,1
270FOR x%=80 TO 1200 STEP 80
271MOVE x%,164:DRAW x%,396
272NEXT
273MOVE 48,232:DRAW 1232,232:MOVE 48,328:DRAW 1232,328
274GCOL 0,3:MOVE 48,280:DRAW 1232,280
275GCOL 0,2
276PROCwave(ac%,q%,ak,FALSE)
277IF ap% GCOL 0,3:PROCwave(48,480,al,TRUE)
278v%=280-ac%*SIN(2*PI*ak)
279GCOL 0,3
280MOVE 160,280:DRAW 160,v%
281PROCdisc(160,v%,10)
282GCOL 0,3
283MOVE 160,v%+6:DRAW 160,v%+31
284MOVE 160,v%+18:MOVE 160,v%+31:PLOT 85,182,v%+26
285bd%=160+q%
286GCOL 0,2
287MOVE 160,160:DRAW bd%,160
288MOVE 160,154:DRAW 160,166
289MOVE bd%,154:DRAW bd%,166
290ENDPROC
291DEF PROCdi
292LOCAL cs$,ca$,w$
293cs$=STR$(s% DIV 100)+"."+RIGHT$("0"+STR$(s% MOD 100),2)+"s"
294ca$=""
295IF ap% ca$=" + Vgl"
296COLOUR 3
297PROCa(1,"Amplitude "+STR$(ac%)+"   Periode "+cs$+ca$)
298COLOUR 3
299PROCa(2,"Laenge "+STR$(q%)+"          Tempo "+STR$(INT(FNbz+0.5))+"/s")
300COLOUR 3
301IF (bx%=0)=0 THEN 305
302w$="1 Amplitude 24. Enter prueft."
303IF bc% w$="I/K fuer Amplitude. Ziel 24."
304GOTO 314
305IF (bx%=1)=0 THEN 309
306w$="2 Laenge 480 halten, Tempo 75."
307IF bc% w$="Laenge 480 und Periode 6.40s testen."
308GOTO 314
309IF (bx%=2)=0 THEN 313
310w$="3 Laenge >480, Tempo 150. Enter."
311IF bc% w$="Versuche 720 mit 4.80s. Dann Enter."
312GOTO 314
313w$="Alle 3 geloest! R fuer Neustart."
314PROCa(3,w$)
315COLOUR 3
316PROCa(28,"I/K Amplitude       J/L Periode")
317COLOUR 3
318PROCa(29,"+/- Laenge          N Schritt C Vergl.")
319PROCa(30,"W Meer   P Pause    R Neu   H Hilfe")
320ENDPROC
321DEF PROCdr
322LOCAL ok%
323ok%=FALSE
324IF (bx%=0)=0 THEN 327
325ok%=(ac%=24)
326GOTO 332
327IF (bx%=1)=0 THEN 330
328ok%=(q%=480 AND FNbz=75)
329GOTO 332
330IF (bx%=2)=0 THEN 332
331ok%=(q%>480 AND FNbz=150)
332IF ok% bx%=bx%+1
333bc%=NOT ok%
334ENDPROC
335DEF PROCbo(ds%)
336p%=ds%:t%=0:ad%=2:h%=0:g%=0
337m$="Segle zum umrahmten Ziel."
338ENDPROC
339DEF FNcb(dt%)
340IF p%=1 THEN =0
341=VAL(MID$("1210121012101",dt%+1,1))-1
342DEF FNct(aq%,f%)
343IF p%<>3 THEN =FALSE
344IF aq%=2 AND f%=3 THEN =TRUE
345IF aq%=5 AND f%<=1 THEN =TRUE
346IF aq%=6 AND f%=3 THEN =TRUE
347IF aq%=9 AND f%>=3 THEN =TRUE
348IF aq%=10 AND f%=1 THEN =TRUE
349=FALSE
350DEF FNcc(be%)
351IF be%=3 THEN =12
352=3+4*be%
353DEF FNcd(be%)
354=VAL(MID$("4132",be%+1,1))
355DEF FNcu(cv%,dir%)
356LOCAL x%,y%
357x%=cv% MOD 13:y%=cv% DIV 13
358IF (dir%<2)=0 THEN 362
359y%=y%+FNcb(x%)
360x%=x%+2*dir%-1
361GOTO 363
362y%=y%+2*dir%-5
363IF x%<0 OR x%>12 OR y%<0 OR y%>4 THEN =-1
364IF FNct(x%,y%) THEN =-2
365=13*y%+x%
366DEF PROCce
367LOCAL bf%,bg%,z%,bh%,k%,dir%,i%,ar$
368IF h%=4 OR g%=200 ENDPROC
369IF (p%=1)=0 THEN 376
370bf%=FNcc(h%)-t%:bg%=FNcd(h%)-ad%
371cw%=ABS(bf%)+ABS(bg%)
372ce%=2:IF bg%>0 ce%=3
373IF bf%<0 ce%=0
374IF bf%>0 ce%=1
375GOTO 395
376FOR i%=0 TO 64:u%(i%)=-1:NEXT
377z%=13*ad%+t%
378bh%=13*FNcd(h%)+FNcc(h%)
379bn%(0)=z%:u%(z%)=0:bf%=0:bg%=1
380IF (bf%<bg% AND u%(bh%)<0)=0 THEN 392
381z%=bn%(bf%):bf%=bf%+1
382FOR dir%=0 TO 3
383k%=FNcu(z%,dir%)
384IF (k%>=0)=0 THEN 390
385IF (u%(k%)<0)=0 THEN 390
386u%(k%)=1+u%(z%)
387au%(k%)=dir%
388IF u%(z%)>0 au%(k%)=au%(z%)
389bn%(bg%)=k%:bg%=bg%+1
390NEXT
391GOTO 380
392cw%=u%(bh%)
393IF cw%<=0 m$="Kein Weg. U zurueck oder R neu.":ENDPROC
394ce%=au%(bh%)
395IF (ce%=0)=0 THEN 398
396ar$="links"
397GOTO 406
398IF (ce%=1)=0 THEN 401
399ar$="rechts"
400GOTO 406
401IF (ce%=2)=0 THEN 404
402ar$="runter"
403GOTO 406
404IF (ce%=3)=0 THEN 406
405ar$="hoch"
406m$="Versuche "+ar$+". Zuege zum Ziel "+STR$(cw%)
407ENDPROC
408DEF PROCbi(dir%)
409LOCAL x%,y%,k%
410IF h%=4 OR g%=200 ENDPROC
411k%=FNcu(13*ad%+t%,dir%)
412IF k%=-1 m$="Rand! Wechsle zuerst die Reihe.":ENDPROC
413IF k%=-2 m$="Riff! Waehle eine andere Route.":ENDPROC
414x%=k% MOD 13:y%=k% DIV 13
415as%?(g%)=t%:at%?(g%)=ad%
416cj%?(g%)=h%
417g%=g%+1:t%=x%:ad%=y%
418m$="Zum Rahmen segeln."
419IF (x%=FNcc(h%) AND y%=FNcd(h%))=0 THEN 423
420h%=h%+1
421m$="Boje erreicht! Zum naechsten Rahmen."
422IF h%=3 m$="Jetzt noch zum Steg."
423IF g%=200 m$="Log voll. U zurueck oder R Neustart."
424IF (h%=4)=0 THEN 428
425IF af%(p%)=0 OR g%<af%(p%) af%(p%)=g%
426m$="Am Steg! Enter fuer den naechsten Kurs."
427IF p%=3 m$="Drei Kurse geschafft! Enter fuer neu."
428ENDPROC
429DEF PROCdc(b$)
430IF (b$=CHR$(136))=0 THEN 433
431PROCbi(0)
432GOTO 457
433IF (b$=CHR$(137))=0 THEN 436
434PROCbi(1)
435GOTO 457
436IF (b$=CHR$(138))=0 THEN 439
437PROCbi(2)
438GOTO 457
439IF (b$=CHR$(139))=0 THEN 442
440PROCbi(3)
441GOTO 457
442IF (b$="G")=0 THEN 445
443PROCce
444GOTO 457
445IF (b$="R")=0 THEN 448
446PROCbo(p%)
447GOTO 457
448IF (b$=CHR$(13))=0 THEN 451
449IF h%=4 PROCbo(1+p% MOD 3)
450GOTO 457
451IF (b$="U")=0 THEN 457
452IF (g%>0)=0 THEN 457
453g%=g%-1
454t%=as%?(g%):ad%=at%?(g%)
455h%=cj%?(g%)
456m$="Ein Zug zurueck."
457ENDPROC
458DEF PROCdn
459LOCAL i%,j%,x%,y%,ah%
460GCOL 0,3
461IF (p%<3)=0 THEN 466
462FOR x%=100 TO 1180 STEP 90
463PLOT 69,x%,184:PLOT 69,x%,232:PLOT 69,x%,280:PLOT 69,x%,328:PLOT 69,x%,376
464NEXT
465GOTO 478
466FOR i%=0 TO 12
467FOR j%=0 TO 4
468x%=100+90*i%:y%=184+48*j%
469IF (FNct(i%,j%))=0 THEN 475
470GCOL 0,0
471MOVE x%-30,y%-12:MOVE x%+32,y%-12:PLOT 85,x%+6,y%+18
472GCOL 0,3
473MOVE x%-30,y%-12:DRAW x%+6,y%+18:MOVE x%+6,y%+18:DRAW x%+32,y%-12
474GOTO 476
475PLOT 69,x%,y%
476NEXT
477NEXT
478ah%=g%-12
479IF ah%<0 ah%=0
480GCOL 0,2
481IF (g%>0)=0 THEN 487
482MOVE 100+90*as%?(ah%),184+48*at%?(ah%)
483FOR i%=ah% TO g%-1
484DRAW 100+90*as%?(i%),184+48*at%?(i%)
485NEXT
486DRAW 100+90*t%,184+48*ad%
487FOR i%=0 TO 3
488x%=100+90*FNcc(i%):y%=184+48*FNcd(i%)
489GCOL 0,3
490IF i%<h% GCOL 0,2
491IF i%=h% GCOL 0,3
492IF (i%=3)=0 THEN 495
493PROCbox(x%-18,y%-18,36,36,0)
494GOTO 496
495MOVE x%-14,y%:MOVE x%,y%+14:PLOT 85,x%,y%-14:PLOT 85,x%+14,y%
496IF i%=h% PROCbox(x%-24,y%-22,48,44,0)
497NEXT
498d=100+90*t%:e=184+48*ad%
499GCOL 0,3
500MOVE d-36,e:MOVE d+36,e:PLOT 85,d+8,e-16
501MOVE d,e:DRAW d,e+36
502MOVE d-3,e+35:MOVE d-3,e+6:PLOT 85,d-25,e+6
503GCOL 0,3
504MOVE d+4,e+28:MOVE d+4,e+6:PLOT 85,d+24,e+6
505GCOL 0,3:PROCdisc(d,e,7)
506ENDPROC
507DEF PROCdj
508LOCAL bj$,cf$
509bj$="gerade"
510IF FNcb(t%)>0 bj$="1 hoch"
511IF FNcb(t%)<0 bj$="1 runter"
512cf$="--"
513IF af%(p%)>0 cf$=STR$(af%(p%))
514COLOUR 3
515PROCa(1,"Kurs "+STR$(p%)+"/3  Zuege "+STR$(g%)+"  Rekord "+cf$)
516COLOUR 3
517PROCa(2,m$)
518COLOUR 3
519PROCa(28,"J/L Strom "+bj$+"    "+STR$(h%)+"/4")
520COLOUR 3
521PROCa(29,"IJKL segeln G Tipp  U zurueck R neu")
522PROCa(30,"S Meer   P Pause    H Hilfe   Q Ende")
523ENDPROC
524DEF PROCdl
525VDU 22,4:VDU 23,1,0;0;0;0;:help%=-1:CLS
526COLOUR 3
527PROCa(0,"ISLAND")
528PROCa(1,"Experimentiere auf See")
529PROCa(3,"")
530PROCa(2,"")
531COLOUR 3
532PROCa(5,"W   WELLENLABOR")
533COLOUR 3
534PROCa(7,"Die Boje bewegt sich auf und ab.")
535PROCa(8,"Die Welle wandert nach rechts.")
536PROCa(10,"Druecke viermal N. Jeder Schritt")
537PROCa(11,"verschiebt sie um 1/4 Wellenlaenge.")
538PROCa(13,"Tempo = Wellenlaenge / Periode.")
539PROCa(14,"C zeigt eine gepunktete zweite Welle.")
540PROCa(15,"Vergleich: Laenge 480, Periode 3.20s.")
541PROCa(16,"Doppelte Periode. Welche ist flotter?")
542COLOUR 3
543PROCa(18,"S   SEGELSCHULE")
544COLOUR 3
545PROCa(20,"Segle mit IJKL oder den Pfeiltasten")
546PROCa(21,"zu drei Rauten, dann zum Steg.")
547PROCa(23,"Kurs 2 bringt Stroemung bei seitlichen")
548PROCa(24,"Zuegen. Schau auf die Angabe unten.")
549PROCa(25,"Kurs 3 bringt Riffe. Umsegle sie.")
550PROCa(28,"P stoppt den Himmel, du segelst noch.")
551PROCa(29,"")
552COLOUR 3
553PROCa(30,"Taste fuer zurueck. Q beendet.")
554ENDPROC
555DEF PROCbox(x%,y%,w%,h%,fill%)
556MOVE x%,y%
557IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
558DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
559ENDPROC
560DEF PROCdisc(x%,y%,r%)
561LOCAL i%,d%
562FOR i%=-r% TO r% STEP 4
563d%=SQR(r%*r%-i%*i%)
564MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
565NEXT
566ENDPROC
