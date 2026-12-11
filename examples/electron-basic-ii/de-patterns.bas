1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 5:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL a$,bc%
6VDU 23,1,0;0;0;0;
7COLOUR 128:COLOUR 3:wide%=FALSE
8bc%=RND(-1-ABS(TIME MOD 1000000))
9PROCca
10REPEAT
11a$=FNbd(INKEY$(3))
12IF a$<>"" AND a$<>"Q" PROCcb(a$)
13IF (a$<>"Q" AND NOT ah%)=0 THEN 22
14IF NOT p% AND c%<160 AND drawn%=c% c%=c%+1
15IF (drawn%<c%)=0 THEN 22
16PROCbv(drawn%):drawn%=drawn%+1
17IF drawn%=c% AND q% PROCcq(c%-1)
18IF (drawn%=c% AND (p% OR c%=160 OR replay%))=0 THEN 21
19PROCbi:replay%=FALSE
20GOTO 22
21IF NOT ab% PRINT TAB(9,4);drawn%;"/160  ";
22UNTIL a$="Q"
23VDU 23,1,1;0;0;0;
24ENDPROC
25DEF PROCcc
26bp%=FALSE:ah%=FALSE:ai$=""
27PROCbf
28ENDPROC
29DEF PROCbf
30q%=FALSE
31r%=RND(4)
32b%=RND(3)
33k=280+RND(56)
34f%=2+RND(11)
35z=RND(1)*2*PI
36h%=3+RND(9)
37m%=TRUE:p%=FALSE:ab%=FALSE
38s$="":v$=""
39c%=0:ac%=0
40ENDPROC
41DEF PROCca
42PROCcc
43PROCbq
44ENDPROC
45DEF PROCv(bg$)
46LOCAL bh%,br%
47bh%=r%:br%=ab%
48PROCbf
49v$=bg$:b%=4:ab%=br%
50f%=f%+VAL(LEFT$(bg$,1))
51h%=h%+VAL(RIGHT$(bg$,1))
52IF r%=bh% r%=1+bh% MOD 4
53ENDPROC
54DEF PROCcd
55ce%=b%:cf%=f%:cg%=h%
56ch%=r%:ci%=m%
57cj$=v$:ck%=c%
58cl=z:cm=k
59bp%=TRUE:p%=TRUE:ai$="Gespeichert. B = alt"
60ENDPROC
61DEF PROCcn
62IF NOT bp% ai$="Erst S zum Speichern":ENDPROC
63swaptmp%=ce%:ce%=b%:b%=swaptmp%:swaptmp%=cf%:cf%=f%:f%=swaptmp%
64swaptmp%=cg%:cg%=h%:h%=swaptmp%:swaptmp%=ch%:ch%=r%:r%=swaptmp%
65swaptmp%=ci%:ci%=m%:m%=swaptmp%:swaptmp$=cj$:cj$=v$:v$=swaptmp$
66swaptmp%=ck%:ck%=c%:c%=swaptmp%:swaptmp=cl:cl=z:z=swaptmp:swaptmp=cm:cm=k:k=swaptmp
67ac%=(c%+15) DIV 16
68p%=TRUE:j%=TRUE
69ENDPROC
70DEF PROCco
71LOCAL bs%,bt%
72q%=FALSE
73IF v$<>"" PROCv(v$):ENDPROC
74bs%=f%:bt%=h%
75REPEAT
76f%=RND(11):h%=RND(13)
77UNTIL (f%<>bs% OR h%<>bt%) AND f%<>h%
78z=RND(1)*2*PI:r%=1+(r%+RND(3)-1) MOD 4
79s$="":c%=0:ac%=0:p%=FALSE
80ENDPROC
81DEF PROCbu
82z=PI/6:k=318:r%=1
83m%=b%<5
84f%=7:h%=9
85IF b%=5 f%=3:h%=2
86IF b%=6 f%=1:h%=5
87IF b%=7 f%=2:h%=7
88IF b%=8 f%=2:h%=1
89v$="":j%=TRUE
90ENDPROC
91DEF PROCcp(a$)
92LOCAL n%,bc%
93j%=FALSE:au%=FALSE
94IF LEN(a$)<>1 ENDPROC
95a$=FNbd(a$):n%=ASC(a$)
96IF drawn%<c% AND INSTR("PSUG ",a$) c%=drawn%
97IF a$="H" ah%=NOT ah%:j%=TRUE:ENDPROC
98IF (ah%)=0 THEN 105
99IF (a$="F")=0 THEN 103
100b%=1+b% MOD 8
101s$="":ai$="":PROCbu
102GOTO 104
103ah%=FALSE:j%=TRUE
104ENDPROC
105ai$=""
106IF (a$="G")=0 THEN 110
107q%=NOT q%:j%=TRUE:p%=TRUE
108IF q% AND c%=0 c%=1:ac%=1
109ENDPROC
110IF a$="J" PROCco:j%=TRUE:ENDPROC
111IF a$="S" s$="":PROCcd:ENDPROC
112IF a$="B" s$="":PROCcn:ENDPROC
113IF (a$="F" OR a$="D")=0 THEN 118
114IF a$="F" b%=1+b% MOD 8
115s$="":PROCbu
116IF c%=0 OR a$="D" c%=160:ac%=10
117ENDPROC
118IF (a$="U")=0 THEN 122
119IF c%>0 c%=c%-1
120ac%=(c%+15) DIV 16
121j%=TRUE:p%=TRUE:ENDPROC
122IF (n%>=48 AND n%<=57)=0 THEN 129
123IF (s$="")=0 THEN 126
124s$=a$
125GOTO 128
126PROCv(s$+a$)
127j%=TRUE
128ENDPROC
129IF n%=8 OR n%=127 OR a$="X" s$="":ENDPROC
130IF (a$="N" OR a$="R")=0 THEN 135
131IF a$="R" bc%=RND(-1-ABS(TIME MOD 1000000))
132PROCbf
133j%=TRUE
134ENDPROC
135IF (a$="P" OR n%=13) AND q% q%=FALSE:j%=TRUE
136IF a$="P" AND c%<160 p%=NOT p%
137IF (n%=13 OR (a$=" " AND c%=160) OR (a$="P" AND c%=160))=0 THEN 139
138c%=0:ac%=0:p%=FALSE:j%=TRUE
139IF a$=" " p%=TRUE:au%=TRUE
140IF a$="V" ab%=NOT ab%:j%=TRUE
141IF a$="M" m%=NOT m%:j%=TRUE
142IF a$="C" r%=1+r% MOD 4:j%=TRUE
143IF a$="," n%=136
144IF a$="." n%=137
145IF a$="-" n%=138
146IF a$="+" n%=139
147IF (n%>=136 AND n%<=139)=0 THEN 153
148IF n%=136 AND f%>1 f%=f%-1
149IF n%=137 AND f%<30 f%=f%+1
150IF n%=138 AND h%>1 h%=h%-1
151IF n%=139 AND h%<30 h%=h%+1
152j%=TRUE
153ENDPROC
154DEF PROCcb(a$)
155PROCcp(a$)
156IF ah% PROCq:ENDPROC
157IF (q% AND au%)=0 THEN 160
158IF c%<160 c%=c%+1:ac%=(c%+15) DIV 16
159j%=TRUE:au%=FALSE
160IF (j%)=0 THEN 163
161PROCbq
162GOTO 164
163PROCbi
164IF au% AND c%<160 c%=c%+1
165ENDPROC
166DEF PROCaj
167IF (r%=1)=0 THEN 171
168aj$="Riff"
169VDU 19,1,6,0,0,0:VDU 19,2,2,0,0,0:VDU 19,3,3,0,0,0
170GOTO 182
171IF (r%=2)=0 THEN 175
172aj$="Frost"
173VDU 19,1,4,0,0,0:VDU 19,2,6,0,0,0:VDU 19,3,7,0,0,0
174GOTO 182
175IF (r%=3)=0 THEN 179
176aj$="Bluete"
177VDU 19,1,5,0,0,0:VDU 19,2,2,0,0,0:VDU 19,3,7,0,0,0
178GOTO 182
179IF (r%=4)=0 THEN 182
180aj$="Glut"
181VDU 19,1,1,0,0,0:VDU 19,2,3,0,0,0:VDU 19,3,7,0,0,0
182ENDPROC
183DEF FNb
184IF (b%=1)=0 THEN 187
185="Windrad"
186GOTO 204
187IF (b%=2)=0 THEN 190
188="Zoepfe"
189GOTO 204
190IF (b%=3)=0 THEN 193
191="Blaetter"
192GOTO 204
193IF (b%=4)=0 THEN 196
194="Faecher"
195GOTO 204
196IF (b%=5)=0 THEN 199
197="Lissajous"
198GOTO 204
199IF (b%=6)=0 THEN 202
200="Rose"
201GOTO 204
202IF (b%=7)=0 THEN 204
203="Doppelrad"
204="Sehnenrad"
205DEF PROCq
206VDU 22,4:VDU 23,1,0;0;0;0;:wide%=TRUE
207COLOUR 1
208PRINT TAB(0,0);"MUSTER / LABOR"
209PRINT TAB(0,2);b%;"/8 ";FNb
210PRINT TAB(0,13);"Links/rechts , . Winkel. -/+ Welle."
211PRINT TAB(0,15);"C Farben  M Spiegel  V Vollbild"
212PRINT TAB(0,17);"P Start/Pause  Leer naechste Gruppe"
213PRINT TAB(0,26);"00-99 Faecher   X Ziffer loeschen"
214COLOUR 1
215IF (b%=1 OR b%=2 OR b%=3)=0 THEN 221
216PRINT TAB(0,5);"Eine Linie dreht sich in vier Ecken."
217PRINT TAB(0,7);"M spiegelt jede dieser Linien."
218PRINT TAB(0,9);"Versuche erst 10, dann 9 Grad."
219PRINT TAB(0,11);"Wie oft kommt jeder Winkel vor?"
220GOTO 250
221IF (b%=4)=0 THEN 227
222PRINT TAB(0,5);"Vier Faecher fuellen das Blatt."
223PRINT TAB(0,7);"Weite verschiebt zwei Startpunkte."
224PRINT TAB(0,9);"Wo siehst du Wellen an den Enden?"
225PRINT TAB(0,11);"Zwei Ziffern fuer einen neuen Entwurf."
226GOTO 250
227IF (b%=5)=0 THEN 233
228PRINT TAB(0,5);"Ein Punkt schwingt quer und aufwaerts."
229PRINT TAB(0,7);"Winkel zaehlt waagrechte Schwingungen."
230PRINT TAB(0,9);"Welle zaehlt senkrechte Schwingungen."
231PRINT TAB(0,11);"Vergleiche 3 und 2 mit 6 und 4."
232GOTO 250
233IF (b%=6)=0 THEN 239
234PRINT TAB(0,5);"Winkel zaehlt Runden um die Mitte."
235PRINT TAB(0,7);"Welle zaehlt den Wechsel des Radius."
236PRINT TAB(0,9);"Winkel auf 1. Welle auf 5, dann 6."
237PRINT TAB(0,11);"Wie viele Blaetter zaehlst du?"
238GOTO 250
239IF (b%=7)=0 THEN 245
240PRINT TAB(0,5);"Zwei Arme drehen sich gegenlaeufig."
241PRINT TAB(0,7);"Winkel bewegt den laengeren Arm."
242PRINT TAB(0,9);"Welle bewegt den kuerzeren Arm."
243PRINT TAB(0,11);"Versuche 2 und 7. Dann 3 und 6."
244GOTO 250
245IF (b%=8)=0 THEN 250
246PRINT TAB(0,5);"Nummeriere 160 Punkte am Kreis."
247PRINT TAB(0,7);"Verbinde jeden mit Nummer mal Winkel"
248PRINT TAB(0,9);"plus Welle. Ab 160 von vorn."
249PRINT TAB(0,11);"Vergleiche Winkel 2, 3 und 4."
250COLOUR 1
251PRINT TAB(0,14);"D Vorlage   F naechste Form"
252PRINT TAB(0,16);"Enter neu zeichnen    U zurueck"
253COLOUR 1
254PRINT TAB(0,18);"J wuerfelt eine neue Variante aus."
255PRINT TAB(0,20);"S merkt sich den aktuellen Stand."
256PRINT TAB(0,21);"Aendere ihn. B tauscht beide Bilder."
257PRINT TAB(0,23);"S ersetzt das gemerkte Bild."
258PRINT TAB(0,25);"N Zufallsbild   R neuer Zufallsstart"
259PRINT TAB(0,27);"G zeigt, wie jeder Schritt entsteht."
260COLOUR 1
261PRINT TAB(0,29);"H zurueck   F naechste Form   Q Ende"
262ENDPROC
263DEF PROCbq
264LOCAL i%,aq$
265IF wide% THEN VDU 22,5:VDU 23,1,0;0;0;0;:wide%=FALSE
266PROCaj
267CLS
268bj%=24:bk%=176:bl%=1230:bm%=662
269IF (ab%)=0 THEN 272
270bj%=0:bk%=0:bl%=1278:bm%=1022
271GOTO 291
272COLOUR 3
273PRINT TAB(0,0);"PATTERNS ";b%;"/8  Q Ende";
274aq$="Winkel"
275IF b%=4 aq$="Weite"
276PRINT TAB(0,2);aq$;" ";f%;"  Welle ";h%;
277COLOUR 2:PRINT TAB(0,3);aj$
278FOR i%=1 TO 3
279GCOL 0,i%:PROCbox(496+(i%-1)*128,906,96,18,1)
280NEXT
281COLOUR 3:PRINT TAB(15,3);"x";(1-3*(b%<5))*(1-m%)
282PRINT TAB(0,27);"F Form D Demo H Info";
283PRINT TAB(0,28);"Pfeile M Spiegeln";
284PRINT TAB(0,29);"S/B Tausch C Farbe";
285PRINT TAB(0,30);"P Pause Leer + U -";
286COLOUR 2
287IF (q%)=0 THEN 290
288PRINT TAB(0,31);"G aus V Vollbild";
289GOTO 291
290PRINT TAB(0,31);"00-99 Faecher G Bau";
291drawn%=0:replay%=(c%>0)
292PROCbi
293ENDPROC
294DEF PROCbi
295LOCAL ak$,av$
296IF ab% ENDPROC
297ak$=FNb+"  00-99"
298IF v$<>"" ak$="Faecher "+v$+"   Neu: __"
299IF ai$<>"" ak$=ai$
300IF s$<>"" ak$="Zweite Ziffer: "+s$+"_"
301COLOUR 3:PRINT TAB(0,1);LEFT$(ak$+STRING$(20," "),20);
302av$="Zeichne"
303IF p% av$="Pause"
304IF c%=160 av$="Fertig"
305COLOUR 1
306IF drawn%<c% av$="Aufbau"
307COLOUR 3:PRINT TAB(0,4);LEFT$(av$+"        ",9);drawn%;"/160  ";
308ENDPROC
309DEF PROCaw(aa,w)
310al=aa*COS(w)
311am=aa*SIN(w)
312ENDPROC
313DEF PROCbw(g%)
314LOCAL w,ae,aa,ax,ay
315w=z+g%*f%*PI/180
316ae=g%*h%*PI/180
317aa=72+(k-72)*(1+SIN(ae))/2
318ax=k:ay=f%*PI/60
319IF (b%=2)=0 THEN 322
320ax=k*(0.8+0.2*COS(ae))
321ay=PI/3+SIN(ae)/2
322IF (b%=3)=0 THEN 326
323aa=k*(0.65+0.32*COS(ae))
324ax=k*(0.65-0.32*COS(ae))
325ay=0.7*SIN(ae)
326PROCaw(aa,w)
327af=al:ag=am
328PROCaw(ax,w+ay)
329an=al:ao=am
330ENDPROC
331DEF PROCad(x1,y1,x2,y2,o%)
332IF o% x1=1-x1:x2=1-x2
333MOVE bj%+bl%*x1,bk%+bm%*y1
334DRAW bj%+bl%*x2,bk%+bm%*y2
335ENDPROC
336DEF PROCcr(g%)
337LOCAL t,u,ax%,ay%,bx%,by%,cx%,cy%,edge%,roof%,sum%
338t=g%/159:u=t+0.3*t*(1-t)*SIN(z+t*PI*h%/2)
339edge%=bj%+bl%:roof%=bk%+bm%:sum%=edge%+bj%
340ax%=bj%+bl%*(0.15+0.85*t):ay%=bk%+bm%*(0.18+0.82*t)
341bx%=bj%+bl%*(0.25+0.75*u):by%=bk%+bm%*(0.25+0.75*u)
342cx%=bj%+bl%*f%/130:cy%=bk%+bm%*f%/130
343GCOL 0,1+(g% DIV 12) MOD 3
344MOVE bj%,bk%:DRAW ax%,roof%:MOVE bj%,bk%:DRAW edge%,ay%
345IF m% MOVE edge%,bk%:DRAW sum%-ax%,roof%:MOVE edge%,bk%:DRAW bj%,ay%
346GCOL 0,1+(2+g% DIV 4) MOD 3
347MOVE cx%,bk%:DRAW bx%,roof%:MOVE bj%,cy%:DRAW edge%,by%
348IF m% MOVE sum%-cx%,bk%:DRAW sum%-bx%,roof%:MOVE edge%,cy%:DRAW bj%,by%
349ENDPROC
350DEF PROCbo(cs%)
351LOCAL w,l,at,aa
352w=2*PI*cs%/160
353l=f%*w:at=h%*w
354IF (b%=5)=0 THEN 358
355al=k*SIN(l+z)
356am=k*SIN(at)
357GOTO 368
358IF (b%=6)=0 THEN 362
359aa=k*COS(at)
360PROCaw(aa,l)
361GOTO 368
362IF (b%=7)=0 THEN 366
363al=k*(0.65*COS(l)+0.35*COS(at+z))
364am=k*(0.65*SIN(l)-0.35*SIN(at+z))
365GOTO 368
366IF (b%=8)=0 THEN 368
367PROCaw(k,w)
368ENDPROC
369DEF PROCbx(g%,e)
370LOCAL az,x,y
371az=e
372IF b%=5 az=e*1.25
373PROCbo(g%)
374x=az*al:y=e*am
375IF (b%=8)=0 THEN 378
376PROCbo((g%*f%+h%) MOD 160)
377GOTO 379
378PROCbo(g%+1)
379af=x:ag=y
380an=az*al:ao=e*am
381ENDPROC
382DEF PROCct(g%,e,d)
383PROCbx(g%,e)
384GCOL 0,1+(g% DIV 8) MOD 3
385MOVE 640+af,d+ag:DRAW 640+an,d+ao
386IF m% MOVE 640-af,d+ag:DRAW 640-an,d+ao
387ENDPROC
388DEF PROCcq(g%)
389LOCAL e,d,x,y,t,ba,bb
390e=1:d=496
391IF ab% e=1.5:d=512
392GCOL 0,2
393IF (b%=4)=0 THEN 401
394t=g%/159
395PROCad(0,0,0.15+0.85*t,1,FALSE)
396PROCad(0,0,1,0.18+0.82*t,FALSE)
397GCOL 0,3
398IF m% PROCad(0,0,0.15+0.85*t,1,TRUE)
399IF m% PROCad(0,0,1,0.18+0.82*t,TRUE)
400ENDPROC
401IF (b%<4)=0 THEN 406
402PROCbw(g%)
403af=af*e:ag=ag*e
404an=an*e:ao=ao*e
405GOTO 407
406PROCbx(g%,e)
407x=640+an:y=d+ao
408IF (b%=5)=0 THEN 412
409MOVE 640,d:DRAW x,d:MOVE x,d:DRAW x,y
410MOVE 640,d:DRAW 640,y:MOVE 640,y:DRAW x,y
411GOTO 425
412IF (b%=6)=0 THEN 415
413MOVE 640,d:DRAW x,y
414GOTO 425
415IF (b%=7)=0 THEN 423
416t=2*PI*f%*(g%+1)/160
417ba=640+0.65*k*e*COS(t)
418bb=d+0.65*k*e*SIN(t)
419MOVE 640,d:DRAW ba,bb
420PROCdisc(ba,bb,8)
421MOVE ba,bb:DRAW x,y
422GOTO 425
423MOVE 640,d:DRAW 640+af,d+ag
424MOVE 640,d:DRAW x,y
425GCOL 0,3
426MOVE 640+af,d+ag:DRAW x,y
427PROCdisc(x,y,7)
428ENDPROC
429DEF PROCbv(g%)
430LOCAL o%,ax%,ay%,bx%,by%,e,d
431IF b%=4 PROCcr(g%):ENDPROC
432e=1:d=496
433IF ab% e=1.5:d=512
434IF b%>=5 PROCct(g%,e,d):ENDPROC
435PROCbw(g%)
436GCOL 0,1+(g% DIV 8) MOD 3
437ax%=af*e:ay%=ag*e:bx%=an*e:by%=ao*e
438FOR o%=0 TO -m%
439MOVE 640+ax%,d+ay%:DRAW 640+bx%,d+by%
440MOVE 640-ay%,d+ax%:DRAW 640-by%,d+bx%
441MOVE 640-ax%,d-ay%:DRAW 640-bx%,d-by%
442MOVE 640+ay%,d-ax%:DRAW 640+by%,d-bx%
443ax%=-ax%:bx%=-bx%
444NEXT
445ENDPROC
446DEF FNbd(a$)
447IF LEN(a$)<>1 =a$
448IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
449=a$
450DEF PROCbox(x%,y%,w%,h%,fill%)
451MOVE x%,y%
452IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
453DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
454ENDPROC
455DEF PROCdisc(x%,y%,r%)
456LOCAL i%,d%
457FOR i%=-r% TO r% STEP 4
458d%=SQR(r%*r%-i%*i%)
459MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
460NEXT
461ENDPROC
