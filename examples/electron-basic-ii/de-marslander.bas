1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALb$,br%,u%,ac%,cv%,bs%,dv%,dw%:VDU 23,1,0;0;0;0;:PROCfb:PROCbt:PROCai:u%=TIME:ac%=0:bs%=TIME:REPEAT
6b$=INKEY$(1):IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
7IF(b$="M")=0 THEN 9
8PROCfc:PROCai:u%=TIME:bs%=u%
9IF(b$="L")=0 THEN 11
10PROCfd:PROCai:u%=TIME:bs%=u%
11IFb$="Q" bh%=TRUE
12IF(b$="R")=0 THEN 14
13PROCbt:ac%=0:u%=TIME:PROCai
14IF(b$="E")=0 THEN 16
15PROCbt:ba%=TRUE:af%=1:PROCcw:ac%=0:u%=TIME:PROCai
16IF(b$="S")=0 THEN 18
17PROCfe:ac%=0:u%=TIME:PROCai
18IF(b$="T")=0 THEN 23
19IF(an%)=0 THEN 21
20an%=FALSE:GOTO 22
21PROCbt:an%=TRUE:cc%=TRUE
22ac%=0:u%=TIME:PROCai
23IF(b$="P")=0 THEN 26
24IF NOT bb% ad%=NOT ad%
25ac%=0:u%=TIME:PROCai
26IF(b$="H")=0 THEN 28
27PROCff:ac%=0:u%=TIME:PROCai
28IF(NOT ad% AND NOT an%)=0 THEN 32
29IF(b$="N")=0 THEN 31
30PROCdz:ac%=0:u%=TIME
31PROCbc(b$)
32br%=TIME:IF NOT ad% ac%=ac%+br%-u%
33u%=br%:IFac%>20 OR ac%<0 ac%=20
34cv%=0:dv%=e%:dw%=(j<20)
35IF(ac%>=2 AND cv%<10)=0 THEN 37
36PROCfg:ac%=ac%-2:cv%=cv%+1:GOTO 35
37IF NOT dw% AND j<20 AND e%=0 SOUND17,-8,45,4
38IF(e%<>dv% AND e%<>0)=0 THEN 42
39IF(e%=1 OR e%=3)=0 THEN 41
40SOUND17,-10,101,4:GOTO 42
41SOUND17,-10,28,6
42IF(br%-bs%>=5)=0 THEN 44
43PROCai:bs%=br%
44UNTIL bh%:SOUND17,0,0,1:VDU 23,1,1;0;0;0;:CLS:PRINT "Marskurier beendet.":ENDPROC
45DEF PROCmap(id%)
46LOCALi%,d%,ix%:RESTORE:FOR ix%=1 TO id%:d%=12:IFix%=1 d%=10
47FOR i%=0 TO d%:READq(i%),ty(i%):NEXT:NEXT:ENDPROC
48DEF PROCfb
49bi%=0:ea%=0:DIMeb%(11),cz% 11,cd% 11,ce% 11:DIMec(11),ed(11),ee(11),ef(11),da(11):DIMdb% 11,dc(11),eg(11)
50DIMdd%(11),eh%(11),ei% 11,ej% 11:DIMq(12),ty(12),bj%(4):bh%=FALSE:de%=0:bb%=FALSE:af%=0:ENDPROC
51DEF PROCbt
52ea%=ea%+1:ba%=FALSE:r%=TRUE:an%=FALSE:cc%=FALSE:au%=0:df%=0:dg%=10:bd%=2:ao%=0:af%=0:FOR ix%=0 TO 4:bj%(ix%)=0:NEXT
53PROCmap(1):av=300:bu%=0:ek%=1:aj%=0:bk=-10000:cf%=1:el%=0:ad%=FALSE:ak%=0:bb%=FALSE:PROCfh:ENDPROC
54DEF PROCfe
55LOCALem%:em%=af% MOD 3+1:PROCbt:af%=em%:PROCcw:ENDPROC
56DEF PROCcw
57ao%=0:FOR ix%=0 TO 4:bj%(ix%)=0:NEXT:h=0:ag=0:ap%=FALSE:v%=FALSE:bl%=FALSE:e%=0:el%=0:ak%=0:bk=-10000:r%=FALSE:dg%=12:bd%=4
58PROCmap(2):x=170:y=815:m=150:t=8:IF(af%=2)=0 THEN 60
59PROCmap(3):x=1110:m=-150
60IF(af%=3)=0 THEN 62
61PROCmap(4):x=388:m=170
62av=0:ENDPROC
63DEF PROCfg
64IFad% ENDPROC
65IFan% PROCfi
66PROCfj(0.02):ENDPROC
67DEF PROCfi
68LOCALcg%,aw%,dh%,i%,ch$,di$:IF(e%<>0)=0 THEN 72
69IFe%<>1 OR aj%>=3 THEN an%=FALSE:ENDPROC
70df%=df%+1:IFdf%<120 ENDPROC
71PROCdz:df%=0:au%=0
72au%=au%+1:IF(aj%=0)=0 THEN 76
73IFau%=280 PROCbc("B")
74IFv% AND t>= -5 PROCbc("B")
75ENDPROC
76IF(aj%=1)=0 THEN 78
77dh%=6:cg%=82:aw%=376:ch$="X":di$="Z":GOTO 79
78dh%=5:cg%=80:aw%=451:ch$="Z":di$="X"
79IF(au%=1 OR au%=aw%+1)=0 THEN 82
80IFau%>1 ch$=di$
81FOR i%=1 TO dh%:PROCbc(ch$):NEXT:PROCbc("B")
82IFau%=cg%+1 OR au%=aw%+cg%+1 THEN PROCbc("B"):PROCbc("0")
83ENDPROC
84DEF PROCfh
85x=315:y=820:m=0:t=-8:IFek% MOD 2=0 x=912
86h=0:j=100:ag=0:e%=0:bl%=FALSE:al%=0:v%=FALSE:ap%=FALSE:ENDPROC
87DEF PROCdz
88IFad% OR (e%<>1 AND e%<>3) ENDPROC
89IFj<=0 THEN al%=1:e%=2:ENDPROC
90IF(ba% AND ao%=4)=0 THEN 93
91IFaf%=3 ENDPROC
92af%=af%+1:PROCcw:ENDPROC
93IFe%=1 ek%=ek%+1
94e%=0:h=0:m=0:t=28:ak%=0:ag=0.55:bl%=FALSE:v%=FALSE:y=FNbm(x)+22:ENDPROC
95DEF PROCbc(b$)
96LOCALbe%:IF LEN(b$)=0 OR e%<>0 OR ad% ENDPROC
97be%=ASC(b$):IF(b$="V")=0 THEN 103
98IFr% ENDPROC
99IFap% THEN PROCdj:ENDPROC
100IF(j>0 AND ABS(m)>1.3)=0 THEN 102
101ap%=TRUE:v%=TRUE:ag=0:IFm>0 THEN h=-63 ELSE h=63
102ENDPROC
103IF(ap%)=0 THEN 106
104IF(INSTR("aAyYzZdDxXbBwW 0",b$) OR be%=136 OR be%=137 OR be%=139)=0 THEN 106
105PROCdj:IFb$="B" ENDPROC
106IFb$="A" OR b$="Y" OR b$="Z" OR be%=136 h=h-7
107IFb$="D" OR b$="X" OR be%=137 h=h+7
108IFh< -65 h=-65
109IFh>65 h=65
110IF(b$="B")=0 THEN 113
111IFj>0 v%=NOT v%
112ag=0
113IFb$="W" OR b$=" " OR be%=139 THEN v%=FALSE:ag=0.20
114IFb$="0" h=0
115ENDPROC
116DEF PROCdj
117ap%=FALSE:v%=FALSE:h=0:ENDPROC
118DEF FNfk
119=FNbv(x+m*ABS(m)/(144*SIN(63*PI/180)))
120DEF PROCff
121IF(bb%)=0 THEN 123
122bb%=FALSE:ad%=fl%:GOTO 124
123fl%=ad%:bb%=TRUE:ad%=TRUE
124ENDPROC
125DEF FNen
126LOCALae:ae=y-16-FNbm(x):IFae<0 ae=0
127=INT(ae)
128DEF FNbn(p%)
129IFr% THEN =4*p%-2
130=3*p%-2
131DEF FNbf(p%)
132=(q(FNbn(p%))+q(FNbn(p%)+1))/2
133DEF FNbv(w)
134=w-1280*INT(w/1280)
135DEF FNbg(eo)
136IFr% THEN =eo
137=FNbv(eo+640)-640
138DEF FNbo(p%)
139IFr% THEN =(p%=cf%)
140IFao%=0 AND ba% THEN =TRUE
141IFaj%=0 THEN =TRUE
142=ABS(FNbg(FNbf(p%)-bk))>=av
143DEF FNah
144LOCALi%,dk,ah%,dl:IFr% THEN =cf%
145dl=1281:FOR i%=1 TO bd%:dk=ABS(FNbg(FNbf(i%)-x)):IF FNbo(i%) AND dk<dl THEN ah%=i%:dl=dk
146NEXT:=ah%
147DEF FNfm
148IF NOT r% THEN =FNbf(FNah)
149IFcf%=1 THEN =315
150=912
151DEF FNfn(g%)
152LOCALc,dm,dn:c=h*PI/180:sn=SIN(c):cs=COS(c):dm=x-16*sn:dn=10*cs:=(FNg(dm-dn)=g% AND FNg(dm+dn)=g%)
153DEF FNep
154=FNeq(-t,m,h)
155DEF FNeq(l,s,o)
156=(ABS(o)<=10 AND ABS(s)<=22 AND l<50 AND l>=0)
157DEF FNfo
158LOCALer:IFt>= -40 THEN =0
159er=72*COS(h*PI/180)-24:=-INT(-(t*t-1600)/(2*er))
160DEF FNbm(w)
161LOCALi%,f:IF NOT r% w=FNbv(w)
162IFw<=0 THEN =ty(0)
163IFw>=1280 THEN =ty(dg%)
164i%=ix%:IFi%>=dg% OR w<q(i%) i%=0
165IF(w>q(i%+1))=0 THEN 167
166i%=i%+1:GOTO 165
167ix%=i%:f=(w-q(i%))/(q(i%+1)-q(i%)):=ty(i%)+(ty(i%+1)-ty(i%))*f
168DEF FNg(w)
169LOCALp%,a%:IF NOT r% w=FNbv(w)
170p%=1
171IF(p%<=bd%)=0 THEN 174
172a%=FNbn(p%):IFw>=q(a%) AND w<=q(a%+1) THEN =p%
173p%=p%+1:GOTO 171
174=0
175DEF FNdo(l,s,o)
176LOCALaz%:az%=INT(5000-100*SQR(l*l+s*s)+0.5):IFaz%<0 az%=0
177=az%
178DEF FNdp(g%)
179IFr% THEN =FALSE
180=(ao%=4 OR NOT bj%(g%))
181DEF FNes(aq%,l,s,o)
182LOCALci%:ci%=30:IF NOT r% AND l<=20 AND ABS(s)<=10 AND ABS(o)<=5 ci%=ci%+10
183IFaq% AND ba% ci%=ci%+20
184=ci%
185DEF FNbw(g%)
186IFbk=-10000 OR g%=0 THEN =-1
187=ABS(FNbg(FNbf(g%)-bk))
188DEF PROCfp(g%)
189LOCALbz,aq%:bz=j:cj%=0:bw=FNbw(g%):et=av:el%=g%:ak%=0:al%=0:e%=3:IF(FNbo(g%))=0 THEN 198
190e%=1:aj%=aj%+1:ak%=FNdo(t,m,h):aq%=FNdp(g%):cj%=FNes(aq%,-t,m,h):j=j+cj%:IF(r%)=0 THEN 192
191bk=x:cf%=3-g%:GOTO 196
192IFao%=4 THEN ao%=0:FOR ix%=0 TO 4:bj%(ix%)=0:NEXT
193IFaq% THEN bj%(g%)=TRUE:ao%=ao%+1:ak%=ak%+500
194bk=FNbf(g%):av=230:IFaj% MOD 3=2 av=350
195IFaj% MOD 3=0 av=500
196IFj>100 j=100
197bu%=bu%+ak%:IF NOT cc% AND bu%>de% de%=bu%
198PROCeu(g%,bz):h=0:m=0:t=0:ag=0:bl%=FALSE:y=FNbm(x)+16:ENDPROC
199DEF FNnear(px,py)
200LOCALlimit:IFy>940 OR x<20 OR px<20 OR x>1260 OR px>1260 THEN =TRUE
201IFy>460 AND py>460 THEN =FALSE
202limit=FNbm(x)+45+2.1*ABS(x-px):=y<=limit OR py<=limit
203DEF PROCfj(dt)
204LOCALck,cl,am,c,cm,ev,cn,ew,ex,n%,i%,f,z,cy,ar%,co%,cp%:IFe%<>0 OR dt<=0 OR ad% ENDPROC
205ck=x:cl=y:am=0:IF((v% OR ag>0) AND j>0)=0 THEN 208
206am=dt:IF NOT v% AND am>ag am=ag
207IFam>j/10 am=j/10
208ag=ag-dt:IFag<0 ag=0
209j=j-am*10:IFj<0.000001 j=0:v%=FALSE:ap%=FALSE
210bl%=(am>0):c=h*PI/180:sn=SIN(c):cs=COS(c):m=m+72*sn*am:t=t+72*cs*am-24*dt:x=x+m*dt:y=y+t*dt:IF(FNnear(ck,cl))=0 THEN 224
211cm=-10*cs-16*sn:ev=10*sn-16*cs:cn=10*cs-16*sn:ew=-10*sn-16*cs:ex=ABS(x-ck)+ABS(y-cl):n%=INT(ex)+1:cp%=FALSE:FOR i%=0 TO n%
212IF(NOT cp%)=0 THEN 223
213f=i%/n%:z=ck+(x-ck)*f:cy=cl+(y-cl)*f:IF((r% AND (z+cm<0 OR z+cn>1280)) OR cy>940)=0 THEN 215
214e%=2:cp%=TRUE:al%=2:x=z:y=cy:GOTO 223
215IF(cy+ev<=FNbm(z+cm) OR cy+ew<=FNbm(z+cn))=0 THEN 223
216x=z:y=cy:ar%=FNg(z+cm):co%=FNg(z+cn):e%=2:al%=3:IF(ar%<>0 AND ar%=co%)=0 THEN 220
217al%=4:IFt>0 al%=5
218IF ABS(m)>22 al%=6
219IF ABS(h)>10 al%=7
220IF(ar%<>0 AND ar%=co% AND FNep)=0 THEN 222
221ca=m:cb=t:dq=h:PROCfp(ar%)
222cp%=TRUE
223NEXT
224IF NOT r% x=FNbv(x)
225IF(e%=2)=0 THEN 228
226ca=m:cb=t:dq=h:IFar%<>co% ar%=0
227PROCeu(ar%,j):bl%=FALSE
228IFap% AND ABS(m)<=1.3 AND e%=0 PROCdj
229IF(e%<>0)=0 THEN 231
230v%=FALSE:ap%=FALSE:ey=SQR(ca*ca+cb*cb)
231ENDPROC
232DEF PROCfq
233LOCALdr$,cq$,aw%,ah%,bg:IF(e%<>0)=0 THEN 240
234PRINTTAB(0,27);"TEMPO ";INT(ey*10+0.5)/10;"  DRIFT ";INT(ca);"  AB ";INT(-cb)
235PRINTTAB(0,28);"WINKEL ";INT(dq);"  PUNKTE +";ak%;:IF(e%<>2)=0 THEN 239
236IF(ABS(cb)<=20 AND ABS(ca)<=10 AND ABS(dq)<=5)=0 THEN 238
237PRINT "  SANFT":GOTO 239
238IFey<=35 THEN PRINT "  RUHIG" ELSE PRINT "  HART"
239ENDPROC
240PRINTTAB(0,27);"HOeHE ";FNen;"  DRIFT ";INT(m);"  AB ";INT(-t):IF FNep THEN dr$="BEREIT" ELSE dr$="REGELN"
241PRINTTAB(0,28);"WINKEL ";INT(h);"  LANDUNG ";dr$;:ah%=FNah:bg=FNbg(FNfm-x):IFbg<0 THEN cq$=" < ZIEL " ELSE cq$=" > ZIEL "
242IF FNfn(ah%) cq$=" AM ZIEL "
243PRINTcq$;ah%:IFj=0 THEN PRINTTAB(0,29);"TANK LEER - zum Ziel gleiten.":ENDPROC
244aw%=FNfo:IFap% THEN PRINTTAB(0,29);"Drift bremsen. V bricht ab.":ENDPROC
245IF(v%)=0 THEN 247
246PRINTTAB(0,29);"VOLLSCHUB! B zum Abschalten.":GOTO 254
247IF(aw%>0 AND FNen<=aw%-0.6*t)=0 THEN 249
248PRINTTAB(0,29);"JETZT BREMSEN! B fuer Vollschub.":GOTO 254
249IF(j<20)=0 THEN 251
250PRINTTAB(0,29);"TANK FAST LEER - zum Tanken landen.":GOTO 254
251IF(NOT r% AND ABS(m)>22)=0 THEN 253
252PRINTTAB(0,29);"V bremst Drift bis zum weissen Pfeil":GOTO 254
253PRINTTAB(0,29);"Drift <=22  Ab <50  Winkel <=10"
254ENDPROC
255DEF PROCai
256LOCALi%,c,ax,ay,bx,by,z,cy,dx,dy,as%,bp%,ae%:CLS:GCOL 0,1:MOVE0,ty(0):FOR i%=1 TO dg%:DRAWq(i%),ty(i%):NEXT:FOR i%=1 TO bd%
257as%=q(FNbn(i%)):ae%=ty(FNbn(i%)):bp%=q(FNbn(i%)+1)-as%:IF FNbo(i%) PROCbox(as%,ae%-8,bp%,8,1)
258MOVEas%,ae%:DRAWas%,ae%+30:MOVEas%+bp%,ae%:DRAWas%+bp%,ae%+30:IF(ABS(x-as%-bp%/2)>70 OR y>ae%+125)=0 THEN 260
259PRINTTAB((as%+bp%/2) DIV 32-1,(1024-ae%) DIV 32-2);"0";i%;:IFbj%(i%) PRINT "*"
260NEXT:IF(NOT r% AND ABS(m)>22 AND e%=0 AND j>0)=0 THEN 262
261ax=FNfk:ay=FNbm(ax)+74:MOVEax-16,ay+18:DRAWax,ay:DRAWax+16,ay+18:MOVEax,ay:DRAWax,ay+46
262c=h*PI/180:sn=SIN(c):cs=COS(c):ax=x+18*sn:ay=y+18*cs:bx=x-12*cs-8*sn:by=y+12*sn-8*cs:z=x+12*cs-8*sn:cy=y-12*sn-8*cs
263MOVEax,ay:MOVEbx,by:PLOT85,z,cy:dx=x-10*cs-16*sn:dy=y+10*sn-16*cs:MOVEbx,by:DRAWdx,dy:MOVEdx-5,dy:DRAWdx+5,dy
264dx=x+10*cs-16*sn:dy=y-10*sn-16*cs:MOVEz,cy:DRAWdx,dy:MOVEdx-5,dy:DRAWdx+5,dy
265IFbl% AND e%=0 AND NOT ad% THEN MOVEbx,by:DRAWx-33*sn,y-33*cs:DRAWz,cy
266IF(e%=2)=0 THEN 268
267MOVEx-38,y-24:DRAWx+38,y+24:MOVEx-38,y+24:DRAWx+38,y-24
268PRINTTAB(0,0);"MARSLANDER  PUNKTE ";bu%;"  REKORD ";de%
269PRINTTAB(0,1);"AUFTRAG ";aj%+1;"   TANK ";INT(j);"%";TAB(24,1);"L Log":PROCbox(928,966,320,18,0)
270IFj>0 PROCbox(932,970,3.12*j,10,1)
271IF(NOT r%)=0 THEN 274
272IFba% THEN PRINTTAB(0,2);"TOUR "; ELSE PRINTTAB(0,2);"KARTE ";
273PRINT STR$(af%);"  ";ao%;"/4  MIN ";av;"  * ERFASST":GOTO 289
274IF(cc%)=0 THEN 288
275IF(an% AND e%=0)=0 THEN 284
276IF(NOT v%)=0 THEN 278
277PRINTTAB(0,2);"Gleitflug. T: selbst fliegen":GOTO 283
278IF(h=0)=0 THEN 280
279PRINTTAB(0,2);"B: bremsen. T: selbst fliegen":GOTO 283
280IF(h*m>0)=0 THEN 282
281PRINTTAB(0,2);"Neigung + B: Tempo. T: selbst fliegen":GOTO 283
282PRINTTAB(0,2);"Gegenlenken + B. T: selbst fliegen"
283GOTO 287
284IF(an% AND aj%<3)=0 THEN 286
285PRINTTAB(0,2);"N: Start. T: selbst fliegen":GOTO 287
286PRINTTAB(0,2);"Training. R: mit Wertung"
287GOTO 289
288PRINTTAB(0,2);"T: Flug ansehen  S: Karte  E: Tour"
289PROCfq:IF(e%=1)=0 THEN 298
290IF(ba% AND ao%=4)=0 THEN 295
291IF(af%=3)=0 THEN 293
292PRINTTAB(0,29);"Alle 12 erfasst! L Log  E neue Tour":GOTO 294
293PRINTTAB(0,29);"N zur Karte ";af%+1;". Tank und Punkte bleiben!"
294GOTO 298
295IF(an% AND aj%<3)=0 THEN 297
296PRINTTAB(0,29);"Lieferung +";ak%;". Gleich geht es weiter":GOTO 298
297PRINTTAB(0,29);"Lieferung +";ak%;". N zum Abheben"
298IFe%=2 PRINTTAB(0,29);FNwhy(al%)
299IFe%=3 PRINTTAB(0,29);"Zu nah. Keine Punkte. N zum Abheben"
300PRINTTAB(0,30);"Z/Y links X rechts Leer Schub 0 gerade":PRINTTAB(0,31);"B Vollschub P Pause H Hilfe R neu Q aus";
301IF(ad% AND NOT bb%)=0 THEN 303
302GCOL 0,0:PROCbox(256,520,768,96,1):PRINTTAB(9,13);"PAUSE - P weiter"
303IFbb% PROCfr
304ENDPROC
305DEF PROCfr
306GCOL 0,0:PROCbox(64,220,1152,660,1):GCOL 0,1:PROCbox(64,220,1152,660,0):PRINTTAB(4,5);"MARSKURIER / FLUGHILFE"
307PRINTTAB(4,7);"T zeigt 3 Fluege. T: selber fliegen":PRINTTAB(4,8);"Z/Y links. X rechts. 0 aufrecht."
308PRINTTAB(4,9);"Leer oder W fuer kurzen Schub.":PRINTTAB(4,10);"B Vollschub an und aus."
309PRINTTAB(4,11);"V bremst Drift im Kartenmodus.":PRINTTAB(4,12);"Bremswarnung fuer ebenen Boden."
310PRINTTAB(4,13);"Bei AB nahe 0 Schub beenden.":PRINTTAB(4,14);"Beide Fuesse aufs dicke Ziel."
311PRINTTAB(4,16);"Drift <=22, ab <50, Winkel <=10.":PRINTTAB(4,17);"N startet. Je Ziel 30 Treibstoff."
312PRINTTAB(4,18);"S Karten. E Tour. Rand umlaufend.":PRINTTAB(4,19);"Dick: Abstand reicht aus (MIN)."
313PRINTTAB(4,20);"Neu +500. Sanft +10 Treibstoff":PRINTTAB(4,21);"bis 20 ab, 10 Drift, 5 Neigung."
314PRINTTAB(4,22);"E: 12 Ziele. Je neuem Ziel +20.":PRINTTAB(4,23);"M Landelabor. L Flugbuch."
315PRINTTAB(4,24);"H zurueck. P Pause. Q Ende.":ENDPROC
316DEF PROCfc
317LOCALb$,g%,l%,s%,o%,aa%:g%=FNah:l%=20:s%=0:o%=0:aa%=INT(j):REPEAT:PROCfs(g%,l%,s%,o%,aa%)
318b$=GET$:IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
319IF INSTR("1234",b$)>0 AND VAL(b$)<=bd% g%=VAL(b$)
320IF(b$=CHR$(138))=0 THEN 323
321IFl%<60 l%=l%+5
322GOTO 347
323IF(b$=CHR$(139))=0 THEN 326
324IFl%>0 l%=l%-5
325GOTO 347
326IF(b$=CHR$(136))=0 THEN 329
327IFs%> -24 s%=s%-2
328GOTO 347
329IF(b$=CHR$(137))=0 THEN 332
330IFs%<24 s%=s%+2
331GOTO 347
332IF(b$="Z")=0 THEN 335
333IFo%> -15 o%=o%-5
334GOTO 347
335IF(b$="X")=0 THEN 338
336IFo%<15 o%=o%+5
337GOTO 347
338IF(b$="F")=0 THEN 341
339aa%=aa%-10:IFaa%<0 aa%=100
340GOTO 347
341IF(b$="G")=0 THEN 344
342aa%=aa%+10:IFaa%>100 aa%=0
343GOTO 347
344IF(b$="R")=0 THEN 346
345g%=FNah:l%=20:s%=0:o%=0:aa%=INT(j):GOTO 347
346IFb$="Q" THEN bh%=TRUE
347UNTIL b$="M" OR b$=" " OR bh%:ENDPROC
348DEF PROCfs(g%,l%,s%,o%,aa%)
349LOCALp%,d,aq%,cr%,bq%,az%,cs%,ab%:CLS:PRINTTAB(1,0);"LANDELABOR     Flug angehalten"
350PRINTTAB(1,2);"Beide Fuesse auf dem gewaehlten Ziel.":IF(r%)=0 THEN 352
351PRINTTAB(1,4);"Liefere am markierten Ziel.":GOTO 353
352PRINTTAB(1,4);"Mindestabstand ";STR$(av)
353PRINTTAB(1,5);"Ziel Abstand  Punkte    Kartenbonus":FOR p%=1 TO bd%:ab%=5+p%:IFp%=g% THEN PRINTTAB(0,ab%);">"
354PRINTTAB(2,ab%);STR$(p%):d=FNbw(p%):IFd>=0 AND NOT r% THEN PRINTTAB(6,ab%);STR$(d) ELSE PRINTTAB(6,ab%);"-"
355IF(FNbo(p%))=0 THEN 358
356PRINTTAB(15,ab%);"Ja":IF FNdp(p%) PRINTTAB(25,ab%);"+500"
357GOTO 359
358PRINTTAB(15,ab%);"Nein"
359NEXT:PRINTTAB(1,11);"Ab ";STR$(l%);"  Drift ";STR$(s%);"  Neigung ";STR$(o%):PRINTTAB(1,13);"Tank bei Kontakt ";STR$(aa%)
360IF(NOT FNeq(l%,s%,o%))=0 THEN 362
361PRINTTAB(1,15);"Absturz! Pruefe alle drei Grenzen.":PRINTTAB(1,17);"Ab <50  Drift +/-22  Neigung +/-10":GOTO 371
362IF(NOT FNbo(g%))=0 THEN 364
363PRINTTAB(1,15);"Sicher. Kein Auftrag, kein Tanken.":GOTO 371
364aq%=FNdp(g%):cr%=FNes(aq%,l%,s%,o%):bq%=cr%:IFaa%+bq%>100 bq%=100-aa%
365az%=FNdo(l%,s%,o%):cs%=0:IFaq% cs%=500
366PRINTTAB(1,15);"Punkte ";STR$(az%);" + ";STR$(cs%);" = ";STR$(az%+cs%)
367PRINTTAB(1,17);"Angebot ";STR$(cr%);"   Getankt ";STR$(bq%)
368PRINTTAB(1,18);"Verfallen ";STR$(cr%-bq%);"   Tank ";STR$(aa%+bq%);"/100"
369IF NOT r% PRINTTAB(1,20);"Sanft +10 bis 20 / 10 / 5."
370IFba% PRINTTAB(1,21);"Neue Ziele bringen 20 extra."
371PRINTTAB(1,23);"1-";STR$(bd%);" Ziel    Auf/Ab fuer Sinktempo":PRINTTAB(1,24);"Links/Rechts Drift    Z/X Neigung"
372PRINTTAB(1,25);"F/G Tank   R neu   Punkte unveraendert":PRINTTAB(1,28);"M oder Leer zurueck           Q Ende":ENDPROC
373DEF PROCfd
374LOCALb$,at%,ct%:at%=bi%:ct%=bi%-12+1:IFct%<1 ct%=1
375REPEAT:PROCft(at%):b$=GET$:IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
376IFb$=CHR$(136) AND at%>ct% at%=at%-1
377IFb$=CHR$(137) AND at%<bi% at%=at%+1
378IFb$="Q" bh%=TRUE
379UNTIL b$="L" OR b$=" " OR bh%:ENDPROC
380DEF PROCeu(bf%,bz)
381LOCALk%:k%=bi% MOD 12:bi%=bi%+1:eb%(k%)=ea%:cz%?k%=bf%:cd%?k%=af%:ce%?k%=e%:ej%?k%=cc%:ec(k%)=-t:ed(k%)=m:ee(k%)=h
382ef(k%)=bz:da(k%)=j-bz:IFe%=2 THEN cj%=0:bw=-1:et=0
383db%?k%=cj%:dc(k%)=bw:eg(k%)=et:dd%(k%)=ak%:eh%(k%)=bu%:ei%?k%=al%:ENDPROC
384DEF PROCds(ab%,fu$,fv,fw$,fx%)
385PRINTTAB(1,ab%);fu$;TAB(10,ab%);INT(fv*100+0.5)/100;TAB(21,ab%);fw$
386IFfx% THEN PRINTTAB(34,ab%);"OK" ELSE PRINTTAB(34,ab%);"!"
387ENDPROC
388DEF PROCft(at%)
389LOCALk%,du%,l,cu,o:CLS:PRINTTAB(1,1);"MARS / FLUGBUCH";TAB(24,1);at%;"/";bi%:IF(at%=0)=0 THEN 392
390PRINTTAB(1,7);"Noch keine Eintraege.":PRINTTAB(1,10);"T zeigt dir drei Landungen."
391PRINTTAB(1,12);"Vergleiche dann Tempo und Punkte.":GOTO 412
392k%=(at%-1) MOD 12:l=ec(k%):cu=ed(k%):o=ee(k%):PRINTTAB(1,3);"Flug ";eb%(k%);TAB(13,3);:IF(ej%?k%)=0 THEN 394
393PRINT "Uebung":GOTO 395
394IFcd%?k%=0 THEN PRINT "Kurier" ELSE PRINT "Karte ";cd%?k%
395IFcz%?k%>0 PRINTTAB(28,3);"Platz ";cz%?k%
396IF(ce%?k%=1)=0 THEN 398
397PRINTTAB(1,5);"Geliefert":GOTO 401
398IF(ce%?k%=2)=0 THEN 400
399PRINTTAB(1,5);FNwhy(ei%?k%):GOTO 401
400IFce%?k%=3 THEN PRINTTAB(1,5);"Sicher, aber nicht am Lieferziel."
401PRINTTAB(1,8);"Kontakt";TAB(10,8);"Messwert";TAB(21,8);"Grenzen":@%=&500:PROCds(10,"Sinken",l,"0 bis <50",l>=0 AND l<50)
402PROCds(12,"Drift",cu,"-22 .. 22",ABS(cu)<=22):PROCds(14,"Neigung",o,"-10 .. 10",ABS(o)<=10)
403PRINTTAB(1,17);"Tank ";INT(ef(k%)*10+0.5)/10;" + ";INT(da(k%)*10+0.5)/10:@%=0
404PRINTTAB(1,18);"Angebot ";STR$(db%?k%);"   Verfallen ";STR$(INT((db%?k%-da(k%))*10+0.5)/10)
405IFcd%?k%>0 AND dc(k%)>=0 PRINTTAB(1,23);"Abstand ";STR$(dc(k%));"   Min ";STR$(eg(k%))
406PRINTTAB(1,19);"Punkte +";dd%(k%);TAB(21,19);"Gesamt ";eh%(k%):IF(ce%?k%=1)=0 THEN 409
407du%=FNdo(l,cu,o):PRINTTAB(1,21);"Tempowert ";du%;"   Karte +";dd%(k%)-du%
408PRINTTAB(1,24);"Weniger Tempo bringt mehr Punkte.":GOTO 412
409IF(ce%?k%=3)=0 THEN 411
410PRINTTAB(1,24);"Versuche es mit einem dicken Ziel.":GOTO 412
411PRINTTAB(1,24);"Pruefe jedes ! und beide Fuesse."
412PRINTTAB(1,27);"Links aelter  Rechts neuer   Letzte 12":PRINTTAB(1,29);"L oder Leer zurueck          Q Ende":ENDPROC
413DEF FNwhy(id%)
414IFid%=1 ="Tank leer. R oder S startet neu."
415IFid%=2 ="Fluggebiet verlassen."
416IFid%=3 ="Beide Fuesse auf einem Platz landen."
417IFid%=4 ="Sinktempo unter 50 bringen."
418IFid%=5 ="Im Sinkflug aufsetzen."
419IFid%=6 ="Seitliches Tempo auf 22 begrenzen."
420IFid%=7 ="Neigung auf hoechstens 10 Grad senken."
421=""
422DATA 0,255,120,305,220,170,410,170,535,340,670,285,805,225,1020,225,1120,335,1200,290,1280,365
423DATA 0,310,80,195,225,195,310,348,390,230,515,230,610,305,740,185,860,185,945,360,1045,255,1195,255,1280,310
424DATA 0,280,100,285,220,285,330,370,425,185,535,185,640,365,760,225,870,225,970,410,1080,210,1180,210,1280,280
425DATA 0,360,124,230,196,230,320,440,446,190,514,190,605,350,764,270,836,270,966,380,1088,250,1152,250,1280,360
426DEF PROCbox(x%,y%,w%,h%,fill%)
427MOVEx%,y%:IFfill% MOVEx%+w%,y%:PLOT85,x%,y%+h%:PLOT85,x%+w%,y%+h%:ENDPROC
428DRAWx%+w%,y%:DRAWx%+w%,y%+h%:DRAWx%,y%+h%:DRAWx%,y%:ENDPROC
