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
23DIM bn% 64,u% 64,au% 64
24FOR i%=1 TO 3:af%(i%)=0:NEXT
25l%=0:ae%=FALSE
26PROCck
27PROCbo(1)
28av%=FALSE:aw%=FALSE:aa%=FALSE
29ai%=0:ax%=0
30ENDPROC
31DEF PROCay(c%)
32aj%=ax%
33IF aj%=0 aj%=1+(c% DIV 1200) MOD 3
34az%=aw% OR (c% MOD 3600>=2400)
35ENDPROC
36DEF PROCcz(b$)
37IF LEN(b$)<>1 ENDPROC
38b$=FNcg(b$)
39IF ae% ae%=FALSE:ENDPROC
40IF b$="H" ae%=TRUE:ENDPROC
41IF (b$="W" OR b$="S")=0 THEN 47
42IF (b$="W")=0 THEN 45
43IF l%=1 THEN l%=0 ELSE l%=1
44GOTO 46
45IF l%=2 THEN l%=0 ELSE l%=2
46ENDPROC
47IF b$="I" b$=CHR$(139)
48IF b$="K" b$=CHR$(138)
49IF b$="J" b$=CHR$(136)
50IF b$="L" b$=CHR$(137)
51IF l%=1 PROCdb(b$)
52IF l%=2 PROCdc(b$)
53IF b$="P" OR b$=" " aa%=NOT aa%
54IF b$="T" aw%=NOT aw%
55IF b$="B" AND l%=0 av%=NOT av%
56IF INSTR("123",b$)>0 ax%=VAL(b$)
57IF b$="A" ax%=0
58ENDPROC
59DEF PROCch(r)
60IF r<=0 OR aa% OR ae% ENDPROC
61ak=ak+r/s%
62ak=ak-INT(ak)
63al=al+r/320
64al=al-INT(al)
65ai%=(ai%+r) MOD 28800
66ENDPROC
67DEF PROCde(c%)
68LOCAL bp
69bp=2*PI*(c% MOD 2400)/2400
70d=640+384*SIN(bp)
71e=260+12*SIN(bp*3)
72ENDPROC
73DEF PROCcx
74PROCda
75help%=0:last%=-1:light%=0
76DIM shown$(6):moves%=-1:route%=0:PROCwater
77ENDPROC
78DEF PROCdf
79IF aj%=1 bq$="Tag":VDU 19,0,4,0,0,0,19,1,6,0,0,0,19,2,2,0,0,0
80IF aj%=2 bq$="Abend":VDU 19,0,5,0,0,0,19,1,4,0,0,0,19,2,3,0,0,0
81IF aj%=3 bq$="Nacht":VDU 19,0,0,0,0,0,19,1,4,0,0,0,19,2,6,0,0,0
82VDU 19,3,7,0,0,0
83ENDPROC
84DEF PROCdg(c%)
85LOCAL x%,y%,i%,j%
86cl=0:IF c%<>0 THEN cl=4*SIN(c%*PI/200):IF az% cl=19*SIN(c%*PI/100)
87GCOL 0,1:PROCbox(0,192,1279,320,1)
88GCOL 0,3
89IF (aj%=3)=0 THEN 91
90FOR i%=1 TO 21:PLOT 69,(557*i%) MOD 1260,532+(277*i%) MOD 222:NEXT
91PROCsun(1072,690+100*(aj%=2),44)
92IF aj%=3 GCOL 0,0:PROCsun(1052,702,40)
93GCOL 0,3
94IF (l%=0)=0 THEN 107
95FOR i%=1 TO 11
96x%=1072+((i%*53+c% DIV 8) MOD 48)-24:y%=510-28*i%
97MOVE x%-i%*4,y%:DRAW x%+i%*4,y%
98NEXT
99FOR i%=1 TO 4
100x%=((c% DIV 3)+i%*59) MOD 320
101IF az% x%=(x%*2) MOD 320
102y%=146+80*i%+16*SIN(i%+c%/80)
103FOR j%=0 TO 3
104MOVE x%,y%:DRAW x%+72,y%+6:x%=x%+320
105NEXT
106NEXT
107GCOL 0,3
108MOVE 284,496:MOVE 656,556:PLOT 85,990,496
109GCOL 0,2
110MOVE 360,512:MOVE 668,560:PLOT 85,926,512
111FOR i%=0 TO 2
112x%=486+i%*152:y%=644+70*(i% MOD 2)
113MOVE x%-8,528:MOVE x%+8,528:PLOT 85,x%+cl,y%
114x%=x%+cl
115MOVE x%,y%:MOVE x%-64,y%+32:PLOT 85,x%-128,y%-20
116MOVE x%,y%:MOVE x%-40,y%:PLOT 85,x%-90,y%-68
117MOVE x%,y%:MOVE x%+64,y%+32:PLOT 85,x%+128,y%-20
118MOVE x%,y%:MOVE x%+40,y%:PLOT 85,x%+90,y%-68
119NEXT
120ENDPROC
121DEF PROCsun(x%,y%,radius%)
122LOCAL offset%
123offset%=radius%*41 DIV 100
124MOVE x%-radius%,y%-offset%:MOVE x%-radius%,y%+offset%
125PLOT 85,x%-offset%,y%-radius%:PLOT 85,x%-offset%,y%+radius%
126PLOT 85,x%+offset%,y%-radius%:PLOT 85,x%+offset%,y%+radius%
127PLOT 85,x%+radius%,y%-offset%:PLOT 85,x%+radius%,y%+offset%
128ENDPROC
129DEF PROCdh
130LOCAL bs$,ba$,bt$
131bs$="Wechsel"
132IF ax%<>0 bs$="Fest"
133bt$="Laeuft"
134IF aa% bt$="Pause"
135ba$="Ruhig"
136IF az% ba$="Boeen"
137IF aw% ba$="Wind an"
138COLOUR 3
139PROCa(0,bq$+" "+bs$+" "+bt$)
140IF l%<>1 PROCa(3,"")
141IF l%=1 PROCdi:ENDPROC
142IF l%=2 PROCdj:ENDPROC
143COLOUR 3
144PROCa(1,"1 Tag   2 Abend     3 Nacht   A Wechsel")
145COLOUR 3
146PROCa(2,"W Wellenlabor       S Segeln   H Hilfe")
147PROCa(28,"")
148PROCa(29,"")
149PRINT TAB(0,26);"Meer: ";ba$;TAB(0,27);"Boot: ";
150IF av% THEN PRINT "an"; ELSE PRINT "aus";
151COLOUR 3
152PROCa(30,"P Pause   T Wind    B Boot   Q Ende")
153ENDPROC
154DEF PROCcy(c%)
155LOCAL fresh%,i%
156PROCay(c%)
157IF ae% PROCdl:ENDPROC
158IF help% VDU 22,5:VDU 23,1,0;0;0;0;:help%=0:last%=-1
159fresh%=(l%=0 OR l%<>last% OR aj%<>light%)
160IF (fresh%)=0 THEN 166
161PROCdf
162CLS
163FOR i%=0 TO 6:shown$(i%)=CHR$(1):NEXT
164PROCdg(c%)
165last%=l%:light%=aj%
166IF (l%>0)=0 THEN 176
167VDU 29,0;64;
168IF (l%=1)=0 THEN 171
169PROCdm
170GOTO 174
171IF (fresh% OR moves%<>g% OR route%<>p%)=0 THEN 174
172VDU 24,0;128;1279;420;:CLG:VDU 26,29,0;64;
173PROCdn:moves%=g%:route%=p%
174VDU 29,0;0;
175GOTO 177
176IF av% PROCdo(c%)
177PROCdh
178ENDPROC
179DEF PROCdo(c%)
180PROCde(c%)
181PROCdp
182ENDPROC
183DEF PROCdp
184GCOL 0,3
185MOVE d-64,e
186DRAW d-40,e-24
187DRAW d+48,e-24
188DRAW d+72,e
189DRAW d-64,e
190MOVE d,e:DRAW d,e+112
191MOVE d-6,e+108
192MOVE d-6,e+20
193PLOT 85,d-64,e+20
194GCOL 0,3
195MOVE d+6,e+82
196MOVE d+6,e+20
197PLOT 85,d+48,e+20
198ENDPROC
199DEF FNcg(b$)
200IF LEN(b$)<>1 =b$
201IF ASC(b$)>=97 AND ASC(b$)<=122 =CHR$(ASC(b$)-32)
202=b$
203DEF PROCa(f%,dq$)
204LOCAL cut%
205IF ae% PRINT TAB(0,f%);LEFT$(dq$,39);:ENDPROC
206cut%=f%:IF f%>=28 cut%=f%-24
207IF shown$(cut%)=dq$ ENDPROC
208shown$(cut%)=dq$
209IF f%>=28 THEN f%=26+2*(f%-28) ELSE f%=2*f%
210IF (LEN(dq$)>20)=0 THEN 216
211cut%=21
212IF (cut%>LEN(dq$)-19 AND MID$(dq$,cut%,1)<>" ")=0 THEN 215
213cut%=cut%-1
214GOTO 212
215IF MID$(dq$,cut%,1)=" " dq$=LEFT$(dq$,cut%-1)+STRING$(21-cut%," ")+MID$(dq$,cut%+1)
216PRINT TAB(0,f%);LEFT$(dq$+STRING$(39," "),39);
217ENDPROC
218DEF PROCck
219ac%=48:q%=480:s%=320
220ak=0:al=0:ap%=FALSE
221bx%=0:bc%=FALSE
222ENDPROC
223DEF PROCdb(b$)
224IF (b$=CHR$(139))=0 THEN 227
225IF ac%<96 ac%=ac%+12
226GOTO 256
227IF (b$=CHR$(138))=0 THEN 230
228IF ac%>0 ac%=ac%-12
229GOTO 256
230IF (b$=CHR$(136))=0 THEN 233
231IF s%>80 s%=s%-40
232GOTO 256
233IF (b$=CHR$(137))=0 THEN 236
234IF s%<640 s%=s%+40
235GOTO 256
236IF (b$="+" OR b$="=")=0 THEN 239
237IF q%<960 q%=q%+80
238GOTO 256
239IF (b$="-")=0 THEN 242
240IF q%>160 q%=q%-80
241GOTO 256
242IF (b$="C")=0 THEN 246
243ap%=NOT ap%
244IF ap% al=ak
245GOTO 256
246IF (b$=CHR$(13))=0 THEN 249
247PROCdr
248GOTO 256
249IF (b$="R")=0 THEN 252
250PROCck
251GOTO 256
252IF (b$="N")=0 THEN 256
253aa%=FALSE
254PROCch(s% DIV 4)
255aa%=TRUE
256ENDPROC
257DEF PROCwater
258LOCAL pass%
259DIM wave% 585,code% 191
260$(wave%+0)="((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((("
261$(wave%+65)="((((((()))))))))))))))*******************++++++++++++++++++++++++"
262$(wave%+130)="(((()))))))*******++++++++,,,,,,,,,-------------................."
263$(wave%+195)="((())))*****+++++,,,,,-----......////////000000000011111111111111"
264$(wave%+260)="(())))***++++,,,----....////0000011111222222333333333444444444444"
265$(wave%+325)="(()))**+++,,,---...///0001112222333344444555556666666677777777777"
266$(wave%+390)="(())**++,,,--...//0001122233344455566667777888889999999::::::::::"
267$(wave%+455)="())**++,,--..//00111223344555666778889999:::;;;;;<<<<<<<========="
268$(wave%+520)="())**+,,--../001122334455667788999::;;;<<<====>>>>??????@@@@@@@@@"
269FOR pass%=0 TO 2 STEP 2
270P%=code%
271[OPT pass%
272.curve% STA &7A:STX &7B:STY &7C
273LDA #48:STA &76:LDA #0:STA &77:LDA #4:STA &78
274.sample% LDA &71:AND #63:TAY:LDA &71:AND #64:BEQ height%
275TYA:EOR #255:SEC:ADC #64:TAY
276.height% LDA (&74),Y:SEC:SBC #40:ASL A:ASL A:STA &79
277LDA &71:BPL positive%:LDA #0:SEC:SBC &79:STA &79
278.positive% LDA #25:JSR &FFEE:LDA &78:JSR &FFEE
279LDA &76:JSR &FFEE:LDA &77:JSR &FFEE
280CLC:LDA &79:ADC #24:PHA:LDA #1:BIT &79:BPL high%:LDA #0
281.high% ADC #0:STA &79:PLA:JSR &FFEE:LDA &79:JSR &FFEE
282LDA &7A:STA &78:CLC:LDA &70:ADC &72:STA &70:LDA &71:ADC &73:STA &71
283CLC:LDA &76:ADC &7B:STA &76:BCC low%:INC &77
284.low% DEC &7C:BNE sample%:RTS
285]
286NEXT
287IF P%>code%+192 STOP
288ENDPROC
289DEF PROCwave(amp%,length%,phase,dots%)
290LOCAL inc%
291inc%=32:IF length%<320 inc%=16
292!&70=INT((-112/length%-phase)*65536+128)
293!&72=INT(65536*inc%/length%+0.5)
294!&74=wave%+65*(amp% DIV 12)
295A%=5:IF dots% A%=69
296X%=inc%:Y%=1+1184 DIV inc%:CALL curve%
297ENDPROC
298DEF FNbz
299=100*q%/s%
300DEF PROCdm
301LOCAL x%,y%,bd%,v%
302GCOL 0,0:PROCbox(32,144,1216,272,1)
303GCOL 0,1
304FOR x%=80 TO 1200 STEP 80
305MOVE x%,164:DRAW x%,396
306NEXT
307MOVE 48,232:DRAW 1232,232:MOVE 48,328:DRAW 1232,328
308GCOL 0,3:MOVE 48,280:DRAW 1232,280
309GCOL 0,2
310PROCwave(ac%,q%,ak,FALSE)
311IF ap% GCOL 0,3:PROCwave(48,480,al,TRUE)
312v%=280-ac%*SIN(2*PI*ak)
313GCOL 0,3
314MOVE 160,280:DRAW 160,v%
315PROCdisc(160,v%,10)
316GCOL 0,3
317MOVE 160,v%+6:DRAW 160,v%+31
318MOVE 160,v%+18:MOVE 160,v%+31:PLOT 85,182,v%+26
319bd%=160+q%
320GCOL 0,2
321MOVE 160,160:DRAW bd%,160
322MOVE 160,154:DRAW 160,166
323MOVE bd%,154:DRAW bd%,166
324ENDPROC
325DEF PROCdi
326LOCAL cs$,ca$,w$
327cs$=STR$(s% DIV 100)+"."+RIGHT$("0"+STR$(s% MOD 100),2)+"s"
328ca$=""
329IF ap% ca$=" + Vgl"
330COLOUR 3
331PROCa(1,"Amplitude "+STR$(ac%)+"   Periode "+cs$+ca$)
332COLOUR 3
333PROCa(2,"Laenge "+STR$(q%)+"          Tempo "+STR$(INT(FNbz+0.5))+"/s")
334COLOUR 3
335IF (bx%=0)=0 THEN 339
336w$="1 Amplitude 24. Enter prueft."
337IF bc% w$="I/K fuer Amplitude. Ziel 24."
338GOTO 348
339IF (bx%=1)=0 THEN 343
340w$="2 Laenge 480 halten, Tempo 75."
341IF bc% w$="Laenge 480 und Periode 6.40s testen."
342GOTO 348
343IF (bx%=2)=0 THEN 347
344w$="3 Laenge >480, Tempo 150. Enter."
345IF bc% w$="Versuche 720 mit 4.80s. Dann Enter."
346GOTO 348
347w$="Alle 3 geloest! R fuer Neustart."
348PROCa(3,w$)
349COLOUR 3
350PROCa(28,"I/K Amplitude       J/L Periode")
351COLOUR 3
352PROCa(29,"+/- Laenge          N Schritt C Vergl.")
353PROCa(30,"W Meer   P Pause    R Neu   H Hilfe")
354ENDPROC
355DEF PROCdr
356LOCAL ok%
357ok%=FALSE
358IF (bx%=0)=0 THEN 361
359ok%=(ac%=24)
360GOTO 366
361IF (bx%=1)=0 THEN 364
362ok%=(q%=480 AND FNbz=75)
363GOTO 366
364IF (bx%=2)=0 THEN 366
365ok%=(q%>480 AND FNbz=150)
366IF ok% bx%=bx%+1
367bc%=NOT ok%
368ENDPROC
369DEF PROCbo(ds%)
370p%=ds%:t%=0:ad%=2:h%=0:g%=0
371m$="Segle zum umrahmten Ziel."
372ENDPROC
373DEF FNcb(dt%)
374IF p%=1 THEN =0
375=VAL(MID$("1210121012101",dt%+1,1))-1
376DEF FNct(aq%,f%)
377IF p%<>3 THEN =FALSE
378IF aq%=2 AND f%=3 THEN =TRUE
379IF aq%=5 AND f%<=1 THEN =TRUE
380IF aq%=6 AND f%=3 THEN =TRUE
381IF aq%=9 AND f%>=3 THEN =TRUE
382IF aq%=10 AND f%=1 THEN =TRUE
383=FALSE
384DEF FNcc(be%)
385IF be%=3 THEN =12
386=3+4*be%
387DEF FNcd(be%)
388=VAL(MID$("4132",be%+1,1))
389DEF FNcu(cv%,dir%)
390LOCAL x%,y%
391x%=cv% MOD 13:y%=cv% DIV 13
392IF (dir%<2)=0 THEN 396
393y%=y%+FNcb(x%)
394x%=x%+2*dir%-1
395GOTO 397
396y%=y%+2*dir%-5
397IF x%<0 OR x%>12 OR y%<0 OR y%>4 THEN =-1
398IF FNct(x%,y%) THEN =-2
399=13*y%+x%
400DEF PROCce
401LOCAL bf%,bg%,z%,bh%,k%,dir%,i%,ar$
402IF h%=4 OR g%=200 ENDPROC
403IF (p%=1)=0 THEN 410
404bf%=FNcc(h%)-t%:bg%=FNcd(h%)-ad%
405cw%=ABS(bf%)+ABS(bg%)
406ce%=2:IF bg%>0 ce%=3
407IF bf%<0 ce%=0
408IF bf%>0 ce%=1
409GOTO 429
410FOR i%=0 TO 64:u%?(i%)=-1:NEXT
411z%=13*ad%+t%
412bh%=13*FNcd(h%)+FNcc(h%)
413bn%?(0)=z%:u%?(z%)=0:bf%=0:bg%=1
414IF (bf%<bg% AND u%?bh%=255)=0 THEN 426
415z%=bn%?(bf%):bf%=bf%+1
416FOR dir%=0 TO 3
417k%=FNcu(z%,dir%)
418IF (k%>=0)=0 THEN 424
419IF (u%?k%=255)=0 THEN 424
420u%?(k%)=1+u%?(z%)
421au%?(k%)=dir%
422IF u%?(z%)>0 au%?(k%)=au%?(z%)
423bn%?(bg%)=k%:bg%=bg%+1
424NEXT
425GOTO 414
426cw%=u%?(bh%)
427IF cw%<=0 OR cw%=255 m$="Kein Weg. U zurueck oder R neu.":ENDPROC
428ce%=au%?(bh%)
429IF (ce%=0)=0 THEN 432
430ar$="links"
431GOTO 440
432IF (ce%=1)=0 THEN 435
433ar$="rechts"
434GOTO 440
435IF (ce%=2)=0 THEN 438
436ar$="runter"
437GOTO 440
438IF (ce%=3)=0 THEN 440
439ar$="hoch"
440m$="Versuche "+ar$+". Zuege zum Ziel "+STR$(cw%)
441ENDPROC
442DEF PROCbi(dir%)
443LOCAL x%,y%,k%
444IF h%=4 OR g%=200 ENDPROC
445k%=FNcu(13*ad%+t%,dir%)
446IF k%=-1 m$="Rand! Wechsle zuerst die Reihe.":ENDPROC
447IF k%=-2 m$="Riff! Waehle eine andere Route.":ENDPROC
448x%=k% MOD 13:y%=k% DIV 13
449as%?(g%)=t%:at%?(g%)=ad%
450cj%?(g%)=h%
451g%=g%+1:t%=x%:ad%=y%
452m$="Zum Rahmen segeln."
453IF (x%=FNcc(h%) AND y%=FNcd(h%))=0 THEN 457
454h%=h%+1
455m$="Boje erreicht! Zum naechsten Rahmen."
456IF h%=3 m$="Jetzt noch zum Steg."
457IF g%=200 m$="Log voll. U zurueck oder R Neustart."
458IF (h%=4)=0 THEN 462
459IF af%(p%)=0 OR g%<af%(p%) af%(p%)=g%
460m$="Am Steg! Enter fuer den naechsten Kurs."
461IF p%=3 m$="Drei Kurse geschafft! Enter fuer neu."
462ENDPROC
463DEF PROCdc(b$)
464IF (b$=CHR$(136))=0 THEN 467
465PROCbi(0)
466GOTO 491
467IF (b$=CHR$(137))=0 THEN 470
468PROCbi(1)
469GOTO 491
470IF (b$=CHR$(138))=0 THEN 473
471PROCbi(2)
472GOTO 491
473IF (b$=CHR$(139))=0 THEN 476
474PROCbi(3)
475GOTO 491
476IF (b$="G")=0 THEN 479
477PROCce
478GOTO 491
479IF (b$="R")=0 THEN 482
480PROCbo(p%)
481GOTO 491
482IF (b$=CHR$(13))=0 THEN 485
483IF h%=4 PROCbo(1+p% MOD 3)
484GOTO 491
485IF (b$="U")=0 THEN 491
486IF (g%>0)=0 THEN 491
487g%=g%-1
488t%=as%?(g%):ad%=at%?(g%)
489h%=cj%?(g%)
490m$="Ein Zug zurueck."
491ENDPROC
492DEF PROCdn
493LOCAL i%,j%,x%,y%,ah%
494GCOL 0,3
495IF (p%<3)=0 THEN 500
496FOR x%=100 TO 1180 STEP 90
497PLOT 69,x%,184:PLOT 69,x%,232:PLOT 69,x%,280:PLOT 69,x%,328:PLOT 69,x%,376
498NEXT
499GOTO 512
500FOR i%=0 TO 12
501FOR j%=0 TO 4
502x%=100+90*i%:y%=184+48*j%
503IF (FNct(i%,j%))=0 THEN 509
504GCOL 0,0
505MOVE x%-30,y%-12:MOVE x%+32,y%-12:PLOT 85,x%+6,y%+18
506GCOL 0,3
507MOVE x%-30,y%-12:DRAW x%+6,y%+18:MOVE x%+6,y%+18:DRAW x%+32,y%-12
508GOTO 510
509PLOT 69,x%,y%
510NEXT
511NEXT
512ah%=g%-12
513IF ah%<0 ah%=0
514GCOL 0,2
515IF (g%>0)=0 THEN 521
516MOVE 100+90*as%?(ah%),184+48*at%?(ah%)
517FOR i%=ah% TO g%-1
518DRAW 100+90*as%?(i%),184+48*at%?(i%)
519NEXT
520DRAW 100+90*t%,184+48*ad%
521FOR i%=0 TO 3
522x%=100+90*FNcc(i%):y%=184+48*FNcd(i%)
523GCOL 0,3
524IF i%<h% GCOL 0,2
525IF i%=h% GCOL 0,3
526IF (i%=3)=0 THEN 529
527PROCbox(x%-18,y%-18,36,36,0)
528GOTO 530
529MOVE x%-14,y%:MOVE x%,y%+14:PLOT 85,x%,y%-14:PLOT 85,x%+14,y%
530IF i%=h% PROCbox(x%-24,y%-22,48,44,0)
531NEXT
532d=100+90*t%:e=184+48*ad%
533GCOL 0,3
534MOVE d-36,e:MOVE d+36,e:PLOT 85,d+8,e-16
535MOVE d,e:DRAW d,e+36
536MOVE d-3,e+35:MOVE d-3,e+6:PLOT 85,d-25,e+6
537GCOL 0,3
538MOVE d+4,e+28:MOVE d+4,e+6:PLOT 85,d+24,e+6
539GCOL 0,3:PROCdisc(d,e,7)
540ENDPROC
541DEF PROCdj
542LOCAL bj$,cf$
543bj$="gerade"
544IF FNcb(t%)>0 bj$="1 hoch"
545IF FNcb(t%)<0 bj$="1 runter"
546cf$="--"
547IF af%(p%)>0 cf$=STR$(af%(p%))
548COLOUR 3
549PROCa(1,"Kurs "+STR$(p%)+"/3  Zuege "+STR$(g%)+"  Rekord "+cf$)
550COLOUR 3
551PROCa(2,m$)
552COLOUR 3
553PROCa(28,"J/L Strom "+bj$+"    "+STR$(h%)+"/4")
554COLOUR 3
555PROCa(29,"IJKL segeln G Tipp  U zurueck R neu")
556PROCa(30,"S Meer   P Pause    H Hilfe   Q Ende")
557ENDPROC
558DEF PROCdl
559VDU 22,4:VDU 23,1,0;0;0;0;:help%=-1:CLS
560COLOUR 3
561PROCa(0,"ISLAND")
562PROCa(1,"Experimentiere auf See")
563PROCa(3,"")
564PROCa(2,"")
565COLOUR 3
566PROCa(5,"W   WELLENLABOR")
567COLOUR 3
568PROCa(7,"Die Boje bewegt sich auf und ab.")
569PROCa(8,"Die Welle wandert nach rechts.")
570PROCa(10,"Druecke viermal N. Jeder Schritt")
571PROCa(11,"verschiebt sie um 1/4 Wellenlaenge.")
572PROCa(13,"Tempo = Wellenlaenge / Periode.")
573PROCa(14,"C zeigt eine gepunktete zweite Welle.")
574PROCa(15,"Vergleich: Laenge 480, Periode 3.20s.")
575PROCa(16,"Doppelte Periode. Welche ist flotter?")
576COLOUR 3
577PROCa(18,"S   SEGELSCHULE")
578COLOUR 3
579PROCa(20,"Segle mit IJKL oder den Pfeiltasten")
580PROCa(21,"zu drei Rauten, dann zum Steg.")
581PROCa(23,"Kurs 2 bringt Stroemung bei seitlichen")
582PROCa(24,"Zuegen. Schau auf die Angabe unten.")
583PROCa(25,"Kurs 3 bringt Riffe. Umsegle sie.")
584PROCa(28,"P stoppt den Himmel, du segelst noch.")
585PROCa(29,"")
586COLOUR 3
587PROCa(30,"Taste fuer zurueck. Q beendet.")
588ENDPROC
589DEF PROCbox(x%,y%,w%,h%,fill%)
590MOVE x%,y%
591IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
592DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
593ENDPROC
594DEF PROCdisc(x%,y%,r%)
595LOCAL i%,d%
596FOR i%=-r% TO r% STEP 4
597d%=SQR(r%*r%-i%*i%)
598MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
599NEXT
600ENDPROC
