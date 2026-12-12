1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALa$,a,d,e,f:VDU 23,1,0;0;0;0;:PROCej:PROCbp:n=TRUE:PROCco:a=TIME:REPEAT:a$=INKEY$(1)
6IFa$>="a"ANDa$<="z" a$=CHR$(ASC(a$)-32)
7IF(a$<>"")=0 THEN 10
8e=n:f=l:PROCek(a$):IFe<>n OR f<>l OR a$="R" a=TIME
9IF NOT dl PROCco
10d=TIME:IF(NOT dl AND NOT g AND NOT n AND d-a>=FNel)=0 THEN 14
11PROCcp:PROCco:IFcb SOUND1,-9,140,1
12IFg SOUND1,-12,32,8
13a=d
14UNTIL dl:VDU 23,1,1;0;0;0;:CLS:PRINT "Kurier geparkt. Danke fuer die Fahrt!":ENDPROC
15DEF PROCej
16DIMpaths% 203,an%(3),cc%(3),dm%(3):DIMbb% 67,cd% 50,bc% 246,e%(3),f%(3):DIMm%(9,10),au%(7,3),dn% 139
17DIMav% 247,bh% 255,cq% 139:DIMbit%(3),dir%(8):bit%(0)=1:bit%(1)=2:bit%(2)=4:bit%(3)=8:dir%(2)=1:dir%(4)=2:dir%(8)=3
18e%(0)=1:e%(2)=-1:f%(1)=1:f%(3)=-1:PROCengine:dl=FALSE:l=5:bq=0:z=FALSE:dp=0:aa=0:br=FALSE:ENDPROC
19DEF PROCbp
20ar=FALSE:bi=0:bs=0:bj=0:bt=(aa<>0):af=1:g=FALSE:cb=FALSE:n=FALSE:PROCcs:ENDPROC
21DEF PROCcs
22LOCALa:bk=0:ab=0:aw=0:a=(af-1)MOD3:IFz a=3
23IF(a=0)=0 THEN 27
24bd=112:$(av%+0)="3555557555557555556:00000:00000:00000::00000:00000:00000::00000:00000:00000:;55555?55555?55555>"
25$(av%+95)=":00000:00000:00000::00000:00000:00000::00000:00000:00000:;55555?55555?55555>:00000:00000:00000:"
26$(av%+190)=":00000:00000:00000::00000:00000:00000:955555=55555=55555<"
27IF(a=1)=0 THEN 31
28bd=112:$(av%+0)="3555755555555575556:000:000000000:000::000:000000000:000::000:000000000:000::000:000000000:000:"
29$(av%+95)=";555?555555555?555>:000:000000000:000::000:000000000:000:;555?555555555?555>:000:000000000:000:"
30$(av%+190)=":000:000000000:000::000:000000000:000:9555=555555555=555<"
31IF(a=2)=0 THEN 35
32bd=112:$(av%+0)="3555555755575555556:000000:000:000000::000000:000:000000:;555555?555?555555>:000000:000:000000:"
33$(av%+95)=":000000:000:000000::000000:000:000000::000000:000:000000::000000:000:000000:;555555?555?555555>"
34$(av%+190)=":000000:000:000000::000000:000:000000:9555555=555=555555<"
35IF(a=3)=0 THEN 39
36bd=140:$(av%+0)="3555555557555555556:00000000:00000000::03555555?55555560::0:000000:000000:0::0:035555=555560:0:"
37$(av%+95)=":0:0:000000000:0:0:;5?5>000000000;5?5>:0:0:000000000:0:0::0:09555575555<0:0::0:000000:000000:0:"
38$(av%+190)=":09555555?555555<0::00000000:00000000:955555555=55555555<"
39CALL start%:b=0:c=0:s=0:ag=0:j=18:k=12:ed=2:IFz j=17
40ak=0:al=0:ah=0:bl=0:be=FALSE:?bc%=av%?0:bd=bd-1:ao=0:ENDPROC
41DEF FNax(a,d)
42IFa<0ORa>18ORd<0ORd>12 THEN =FALSE
43=av%?(a+19*d)<>0
44DEF FNad
45LOCALa:a=av%?(b+19*c):=a<>5ANDa<>10
46DEF FNel
47LOCALa:a=30-l*2-af:IFa<7 a=7
48=a
49DEF PROCbm(a)
50l=a:IFl<1 l=1
51IFl>9 l=9
52ENDPROC
53DEF PROCek(a$)
54LOCALa:IF LEN(a$)=0 ENDPROC
55IFa$="Q" THEN dl=TRUE:ENDPROC
56IFar THEN PROCem(a$):ENDPROC
57IF(NOT br AND NOT g AND (a$="L"))=0 THEN 60
58ready=FALSE:ar=TRUE:n=TRUE:bu=0:ac=FNap:t=16:IFac=0 ac=1
59ENDPROC
60IF(a$="H"ORa$="?")=0 THEN 62
61br=NOT br:n=TRUE:ENDPROC
62IFbr ENDPROC
63IFa$="U" THEN PROCen:ENDPROC
64IFa$="N" THEN PROCdr(FALSE):ENDPROC
65IFa$="J" THEN PROCdr(TRUE):ENDPROC
66IF((n OR g)AND(a$="V"))=0 THEN 68
67aa=(aa+1)MOD4:PROCbp:n=TRUE:ENDPROC
68IF((n OR g)AND(a$="T"))=0 THEN 70
69z=NOT z:a=bq:bq=dp:dp=a:PROCbp:n=TRUE
70IFa$="R" PROCbp
71IFa$="P"ORa$=" " n=NOT n
72IFa$>="1"ANDa$<="9" PROCbm(VAL(a$))
73IFa$="+"ORa$="=" PROCbm(l+1)
74IFa$="-" PROCbm(l-1)
75IFa$="B" PROCbm(5)
76PROCds(a$):ENDPROC
77DEF PROCds(a$)
78LOCALa:IF LEN(a$)=0 ENDPROC
79a=ASC(a$):IF(z)=0 THEN 84
80IFa$="I"ORa$="X"ORa=137 al=1
81IFa$="O"ORa$="Z"ORa=136 al=-1
82IFa$="K"ORa=138 al=0
83ENDPROC
84IFa$="K" ag=s
85IFa$="D"ORa$="X"ORa=137 ag=0
86IFa$="W"ORa$=":"ORa=139 ag=1
87IFa$="A"ORa$="Z"ORa=136 ag=2
88IFa$="S"ORa$="/"ORa=138 ag=3
89ENDPROC
90DEF FNdt
91LOCALa,d,e:e=av%?(b+19*c):IF(l>=7ANDao>0ANDFNad)=0 THEN 95
92a=(s+1)MOD4:d=(s+3)MOD4:IFag=d AND (e AND bit%(d)) THEN =d
93IF(e AND bit%(a)) THEN =a
94=d
95IF(e AND bit%(ag)) THEN =ag
96=s
97DEF FNcu(a,d,ak)
98LOCALe:e=ak*2:IFd=e AND a<18-e THEN =0
99IFa=18-e AND d<12-e THEN =1
100IFd=12-e AND a>e THEN =2
101=3
102DEF FNcf
103LOCALa:IFah>0 THEN =bl
104a=ak+al:IFl<=4 a=a+al
105IFa<0 a=0
106IFa>2 a=2
107=a
108DEF PROCeo
109IF(ah=0)=0 THEN 113
110s=FNcu(b,c,ak):IF(NOT be AND (b=9ORc=6))=0 THEN 113
111bl=FNcf:ah=2*ABS(bl-ak):IFah>0 s=(s+4+al)MOD4
112al=0
113be=FALSE:b=b+e%(s):c=c+f%(s):IF(ah>0)=0 THEN 115
114ah=ah-1:IFah=0 ak=bl:be=TRUE
115IFah=0 s=FNcu(b,c,ak)
116ENDPROC
117DEF PROCbv(a)
118m%(a,0)=b:m%(a,1)=c:m%(a,2)=s:m%(a,3)=ag:m%(a,4)=ak:m%(a,5)=al:m%(a,6)=ah:m%(a,7)=bl:m%(a,8)=be:m%(a,9)=ao:m%(a,10)=l
119ENDPROC
120DEF PROCbw(a)
121b=m%(a,0):c=m%(a,1):s=m%(a,2):ag=m%(a,3):ak=m%(a,4):al=m%(a,5):ah=m%(a,6):bl=m%(a,7):be=m%(a,8):ao=m%(a,9):l=m%(a,10)
122ENDPROC
123DEF FNcg
124IFz THEN =(ah=0ANDNOT be AND (b=9ORc=6))
125=FNad
126DEF PROCep
127LOCALa:a=(ab+7)MOD8:IFbk>0ANDm%(a,0)=b AND m%(a,1)=c ENDPROC
128PROCbv(ab):au%(ab,0)=j:au%(ab,1)=k:au%(ab,2)=ed:au%(ab,3)=aw:ab=(ab+1)MOD8:IFbk<8 bk=bk+1
129ENDPROC
130DEF PROCen
131IFbk=0 ENDPROC
132bk=bk-1:ab=(ab+7)MOD8:PROCbw(ab):j=au%(ab,0):k=au%(ab,1):ed=au%(ab,2)
133IF(aw>au%(ab,3))=0 THEN 135
134aw=aw-1:bc%?(dn%?aw)=av%?(dn%?aw)+16:bj=bj-1:bd=bd+1:GOTO 133
135g=FALSE:n=TRUE:cb=FALSE:bt=TRUE:ENDPROC
136DEF PROCdr(a)
137LOCALd,e,f,h:IFg ENDPROC
138f=af:h=0:n=FALSE:REPEAT:d=b:e=c:PROCcp:h=h+1:UNTIL NOT a OR g OR af<>f OR FNcg OR (b=d AND c=e)ORh>=19:n=TRUE:ENDPROC
139DEF PROCcw
140LOCALa,d:IF(z)=0 THEN 142
141PROCeo:GOTO 144
142s=FNdt:IFl>=7ANDao>0 THEN IF FNad ag=s
143a=b+e%(s):d=c+f%(s):IF FNax(a,d) THEN b=a:c=d
144ao=ao+1:ENDPROC
145DEF PROCcx
146LOCALa,d,e,f,h:a=b:d=c:e=j:f=k:IF((aa<>1ORbi)ANDb=j AND c=k)=0 THEN 148
147g=TRUE:ENDPROC
148PROCcw:h=(ao MOD 2=0):IFaf>=4 h=(ao MOD 3<>1)
149IFaf>=8 h=TRUE
150IF(aa<>1ORbi)=0 THEN 154
151IFh PROCbg
152IFb=j AND c=k g=TRUE
153IFb=e AND c=f AND j=a AND k=d g=TRUE
154ENDPROC
155DEF PROCer
156LOCALa,d,e:PROCbv(9):a=j:d=k:e=ed:PROCcx:es=g:g=FALSE:cy=j:cz=k:j=a:k=d:ed=e:PROCbw(9):ENDPROC
157DEF PROCcp
158IFg OR n ENDPROC
159cb=FALSE:IFao=0ORFNcg PROCep
160PROCcx:IFg ENDPROC
161IF(bc%?(b+19*c)>15)=0 THEN 163
162dn%?aw=b+19*c:aw=aw+1:bc%?(b+19*c)=av%?(b+19*c):bd=bd-1:bj=bj+1:cb=TRUE
163IF(bd=0)=0 THEN 165
164bj=bj+1:af=af+1:PROCcs
165IF NOT bt AND bj>bq bq=bj
166ENDPROC
167DEF FNap
168IFbi>0 THEN =bi
169IFbs>0 THEN =bs
170IFaa=1 THEN =0
171IFaa>1 THEN =aa
172IFaf>=4 THEN =3
173IFaf>=2 THEN =2
174=1
175DEF PROCas(a)
176LOCALd:ea=b:eb=c:IF(a=3ANDABS(j-b)+ABS(k-c)>2)=0 THEN 179
177PROCbv(8):FOR d=1 TO 6:PROCcw:NEXT:IFb<>j OR c<>k ea=b:eb=c
178PROCbw(8)
179A%=ea+19*eb:X%=j+19*k:CALL bfs%:ENDPROC
180DEF PROCbg
181LOCALa,d,e,f,h,i,m,o,p:p=FNap:IFp=0 ENDPROC
182o=av%?(j+19*k)ANDNOT bit%((ed+2)MOD4):IF((o AND (o-1))=0)=0 THEN 184
183m=dir%(o):GOTO 189
184m=-1:IFp>=2 PROCas(p)
185i=10000:FOR a=0 TO 3:d=(a+ao)MOD4:e=j+e%(d):f=k+f%(d):IF(o AND bit%(d))=0 THEN 188
186h=ABS(b-e)+ABS(c-f):IFp>=2 h=bh%?(e+19*f)
187IFh<i THEN i=h:m=d
188NEXT
189IFm<0 m=(ed+2)MOD4
190e=j+e%(m):f=k+f%(m):IF FNax(e,f) THEN j=e:k=f:ed=m
191ENDPROC
192DEF PROCroad
193LOCALa:FOR a=0 TO 12:X%=19*a:CALL paint%:PRINTTAB(1,16-a);$row%;:NEXT:ENDPROC
194DEF PROCput(a,d,e)
195PRINTTAB(1+2*a,16-d);CHR$(e);:ENDPROC
196DEF PROCev
197LOCALa:PROCbv(8)
198IF(NOT FNcg)=0 THEN 200
199PROCcw:GOTO 198
200a=FNdt:dc=NOT FNax(b+e%(a),c+f%(a)):IFdc THEN PROCput(b,c,33) ELSE PROCput(b+e%(a),c+f%(a),ASC(MID$(">^<v",a+1,1)))
201PROCbw(8):ENDPROC
202DEF PROCar
203LOCALa,d,e,f,h,i,m,o,p,q:aj%=paths%+68*(ac-1):IF(ready)=0 THEN 205
204IFls=l AND lg=ag AND ll=al ENDPROC
205ready=TRUE:ls=l:lg=ag:ll=al:PRINTTAB(1,18);"Vergleiche drei Gegner...":e=j:f=k:h=ed:i=g:PROCbv(9):ca=0:FOR a=1 TO 3
206bi=a:cc%(a)=99:o=0:an%(a)=0:FOR d=0 TO 16:p=j:q=k:IFd<>0ANDNOT g PROCcx
207IFp<>j OR q<>k o=o+1
208IFg AND an%(a)=0 an%(a)=d
209m=ABS(b-j)+ABS(c-k):IFg m=0
210IFm<cc%(a) cc%(a)=m
211bb%?(4*(d)+a)=j+19*k:aj%=paths%+68*(a-1):cd%?(17*(a-1)+d)=(NOT g AND FNcg):IF(d>0)=0 THEN 213
212IFb=aj%?(4*(d-1)+0)ANDc=aj%?(4*(d-1)+1) cd%?(17*(a-1)+d)=FALSE
213aj%?(4*(d)+0)=b:aj%?(4*(d)+1)=c:aj%?(4*(d)+2)=j:aj%?(4*(d)+3)=k:NEXT:dm%(a)=o:j=e:k=f:ed=h:g=i:PROCbw(9):NEXT
214bi=0:aj%=paths%+68*(ac-1):d=1
215IF(d<=16)=0 THEN 219
216IF(bb%?(4*(d)+1)<>bb%?(4*(d)+2)ORbb%?(4*(d)+1)<>bb%?(4*(d)+3))=0 THEN 218
217ca=d:ENDPROC
218d=d+1:GOTO 215
219ENDPROC
220DEF PROCew
221LOCALa,d:a=1
222IF(a<=17)=0 THEN 226
223d=(t+a)MOD17:IF(cd%?(17*(ac-1)+d))=0 THEN 225
224t=d:ENDPROC
225a=a+1:GOTO 222
226ENDPROC
227DEF PROCbs
228LOCALa,d,e:PROCar:e=t:IFan%(ac)>0ANDe>=an%(ac) e=an%(ac)-1
229ar=FALSE:bt=TRUE:bs=ac:aa=ac:IFaa=1 aa=0
230d=af:a=0:n=FALSE
231IF(a<e AND af=d AND NOT g)=0 THEN 233
232PROCcp:a=a+1:GOTO 231
233n=TRUE:ENDPROC
234DEF PROCem(a$)
235IF(a$="L"ORa$=" "ORa$=CHR$(9))=0 THEN 237
236ar=FALSE:ENDPROC
237IFa$="E" THEN PROCbs:ENDPROC
238IFa$="V" ac=ac MOD 3+1
239IFa$="0" t=0
240IFa$="R" t=16
241IFt>0AND(a$="B") t=t-1
242IFt<16AND(a$="N") t=t+1
243IFa$="J" THEN PROCar:PROCew:ENDPROC
244IF(a$="F")=0 THEN 247
245PROCar:IFca>0 t=ca
246ENDPROC
247IFa$>="1"ANDa$<="9" bu=VAL(a$)
248IF(a$=CHR$(13)ANDbu>0)=0 THEN 250
249aa=0:PROCbp:af=bu:PROCcs:bt=TRUE:n=TRUE:ENDPROC
250IFa$="+"ORa$="=" PROCbm(l+1)
251IFa$="-" PROCbm(l-1)
252PROCds(a$):ENDPROC
253DEF PROCez
254LOCALa,d,e,f,a$,b$,h,i,m:PROCar:CLS:PRINTTAB(1,0);"VERKEHRSLABOR  16 Schritte  V Wechsel":IF(z)=0 THEN 256
255b$="I / O / K":PRINTTAB(1,1);b$;"    ";ak+1;" -> ";FNcf+1;:GOTO 257
256b$=MID$("RECHTSOBEN  LINKS UNTEN ",ag*6+1,6):PRINTTAB(1,1);"WASD / K    ";b$;
257PRINTTAB(23,1);"+/- Tempo ";l:h=ABS(aj%?(4*(t)+0)-aj%?(4*(t)+2))+ABS(aj%?(4*(t)+1)-aj%?(4*(t)+3))
258i=(an%(ac)>0ANDt>=an%(ac)):IFi h=0
259PRINTTAB(1,2);"Zug ";STR$(t);"/16";TAB(13,2);"Abst. ";STR$(h);:IF(i)=0 THEN 261
260PRINTTAB(23,2);"Unfall bei ";STR$(an%(ac)):GOTO 262
261IFcd%?(17*(ac-1)+t) THEN PRINTTAB(23,2);"Wahlpunkt"
262PROCroad:FOR a=1 TO 3:m=bb%?(4*(t)+a):IFm<>bb%?(4*(t)+ac) PROCput(m MOD 19,m DIV 19,79)
263NEXT:FOR a=0 TO t:PROCput(aj%?(4*(a)+0),aj%?(4*(a)+1),43):PROCput(aj%?(4*(a)+2),aj%?(4*(a)+3),120):NEXT
264PROCput(aj%?(4*(t)+0),aj%?(4*(t)+1),64):PROCput(aj%?(4*(t)+2),aj%?(4*(t)+3),88)
265PRINTTAB(1,20);"GEGNER      ZUeGE     ABST.  UNFALL":FOR a=1 TO 3:IFa=ac THEN PRINTTAB(0,20+a);">";
266IF(a=1)=0 THEN 268
267a$="FOLGEN":GOTO 271
268IF(a=2)=0 THEN 270
269a$="JAGD":GOTO 271
270IFa=3 THEN a$="ABFANGEN"
271PRINTTAB(1,20+a);a$;TAB(13,20+a);dm%(a);TAB(22,20+a);cc%(a);TAB(29,20+a);:IFan%(a) THEN PRINT STR$(an%(a)) ELSE PRINT "-"
272NEXT:PRINTTAB(1,24);"16 Zuege mit kleinstem Abstand":PRINTTAB(1,25);"B/N zurueck/vor    0 Start    R Ende"
273PRINTTAB(1,26);"J naechste Wahl";:IF(ca>0)=0 THEN 275
274PRINTTAB(17,26);"F Trennung bei ";STR$(ca):GOTO 276
275PRINTTAB(17,26);"Keine Trennung"
276PRINTTAB(1,27);"O andere. @ dein Auto. X Gegner.":IF(bu=0)=0 THEN 278
277PRINTTAB(1,28);"1-9 neue Trainingsrunde waehlen":GOTO 279
278PRINTTAB(1,28);"Enter startet Training in Runde ";bu
279PRINTTAB(1,29);"E ueben bis hier, vor Unfall stoppen":PRINTTAB(1,30);"L zurueck zur Pause          Q Ende":ENDPROC
280DEF PROCfa
281CLS:PRINTTAB(2,1);"KURIER AUF TOUR    /    FAHRSCHULE":PRINTTAB(2,3);"@ ist dein Auto. Meide X."
282PRINTTAB(2,4);"Sammle alle Punkte, dann gibt es":PRINTTAB(2,5);"+1 und die naechste, schnellere Runde."
283PRINTTAB(2,7);"TEST    N Schritt   J bis zur Wahl":IF(z)=0 THEN 287
284PRINTTAB(2,9);"An der Bruecke geht es mit I rein":PRINTTAB(2,10);"und mit O raus. K hebt den Plan auf."
285PRINTTAB(2,11);"Erste Bruecke: Druecke I, dann 4.":PRINTTAB(2,12);"Wo ist die Ringnummer? Und bei 5?"
286PRINTTAB(2,13);"N legt die Spur fest. Plane auf":PRINTTAB(2,14);"der Bruecke den naechsten Wechsel.":GOTO 290
287PRINTTAB(2,9);"WASD oder Pfeile zum Lenken.":PRINTTAB(2,10);"K geradeaus. Achte auf den Pfeil."
288PRINTTAB(2,11);"Ein !? Waehle eine Richtung.":PRINTTAB(2,12);"Druecke J und dann 7 am ersten Halt."
289PRINTTAB(2,13);"Wohin geht es? Bremse mit B und":PRINTTAB(2,14);"achte auf den anderen Weg."
290PRINTTAB(2,16);"TURNIER   Achte auf X":PRINTTAB(2,18);"1 folgt dir. 2 sucht kurze Wege."
291PRINTTAB(2,19);"4 denkt 6 Zuege voraus. Taeusche an!":PRINTTAB(2,20);"8 zieht bei jedem Schritt mit."
292PRINTTAB(2,22);"TRAINING   Keine neuen Rekorde":PRINTTAB(2,24);"U bis zu acht Kreuzungen zurueck,"
293PRINTTAB(2,25);"auch nach dem Unfall. V wechselt:":PRINTTAB(2,26);"Solo, Jagd, Abfangen, Turnier."
294PRINTTAB(2,27);"T Strecke. L Gegner vergleichen.":PRINTTAB(2,29);"H zurueck zur Pause     Q Ende":ENDPROC
295DEF PROCco
296LOCALa,d,e,a$,b$:IFar THEN PROCez:ENDPROC
297IFbr THEN PROCfa:ENDPROC
298CLS:PROCroad:IF NOT z AND NOT g PROCev
299IF(n AND NOT g AND aa<>1)=0 THEN 301
300PROCer:IFj<>cy OR k<>cz PROCput(cy,cz,79)
301PROCput(b,c,64):IFaa<>1 PROCput(j,k,88)
302PRINTTAB(1,0);"KURIER AUF TOUR  L Labor H Hilfe Q aus":PRINTTAB(1,1);"PUNKTE ";bj;"  REKORD ";bq;"  RUNDE ";af
303IF(FNap=0)=0 THEN 305
304b$="SOLO":GOTO 310
305IF(FNap=1)=0 THEN 307
306b$="FOLGEN":GOTO 310
307IF(FNap=2)=0 THEN 309
308b$="JAGD":GOTO 310
309IF FNap=3 THEN b$="ABFANGEN"
310IFbt THEN PRINTTAB(1,2);"Training " ELSE PRINTTAB(1,2);"Turnier  "
311PRINTTAB(10,2);b$;:PRINTTAB(21,2);"Schritte ";ao:IF(z)=0 THEN 319
312PRINTTAB(2,19);"REST ";bd;"  TEMPO ";l;"  RING ";ak+1;" -> ";FNcf+1:IF(ah>0)=0 THEN 317
313PRINTTAB(2,20);"Fest ";ah;"  Dann ";:IFal=0 PRINT "BLEIBEN"
314IFal=1 PRINT "REIN"
315IFal=-1 PRINT "RAUS"
316GOTO 318
317IFl<=4 THEN PRINTTAB(2,20);"Bis zu 2 Spuren. Mit 5 nur eine." ELSE PRINTTAB(2,20);"Lenkt selbst. Tempo 1-4 bis 2 Spuren."
318GOTO 325
319a$=MID$("RECHTSOBEN  LINKS UNTEN ",ag*6+1,6):PRINTTAB(2,19);"REST ";bd;"  TEMPO ";l;"/9  ZIEL ";a$
320IF(dc AND NOT g)=0 THEN 322
321PRINTTAB(2,20);"Stopp! Waehle einen weissen Pfeil.":GOTO 325
322IF(l>=7)=0 THEN 324
323PRINTTAB(2,20);"ACHTUNG! Abbiegen! B bremst auf 5.":GOTO 325
324PRINTTAB(2,20);"Bei 7-9 immer abbiegen. B bremst."
325IF(z)=0 THEN 327
326PRINTTAB(1,27);"Bruecke: I rein  O raus  K bleiben":GOTO 328
327PRINTTAB(1,27);"WASD/Pfeile oder ZX:/ zum Abbiegen"
328PRINTTAB(1,23);"@ Du     X Gegner     O Naechster Zug":PRINTTAB(1,28);"1-9 / +/- Tempo  N Schritt  J weiter"
329IF(n OR g)=0 THEN 332
330IFz THEN PRINTTAB(1,29);"T neu auf der Strasse" ELSE PRINTTAB(1,29);"T neu auf drei Ringen"
331PRINTTAB(30,29);"V Gegner":GOTO 333
332IFz THEN PRINTTAB(1,29);"Die Ringnummer zeigt dein Ziel." ELSE PRINTTAB(1,29);"Pfeil = Ziel  K geradeaus"
333PRINTTAB(1,30);"U zurueck (";bk;")  R neu  H Hilfe":IF(n AND NOT g AND aa<>1)=0 THEN 337
334IF(es)=0 THEN 336
335PRINTTAB(1,18);"Gleich kracht es! Lenke oder U.":GOTO 337
336IFj=cy AND k=cz THEN PRINTTAB(1,18);"Naechster Zug: X wartet" ELSE PRINTTAB(1,18);"Naechster Zug: X zum O"
337IF(g)=0 THEN 339
338PRINTTAB(1,21);"KRACH! U zurueck zur Wahl oder R neu":GOTO 342
339IF(n)=0 THEN 341
340PRINTTAB(1,21);"PAUSE    P oder Leer zum Fahren":GOTO 342
341PRINTTAB(1,21);"P/Leer Pause   1 je Punkt + 1/Runde"
342ENDPROC
343DEF PROCengine
344LOCALi%,j%,u%,v%,w%:DIMcode% 180,row% 38:FOR i%=0 TO 2 STEP 2:P%=code%:[OPT i%:.start% LDX #246
345.fill% LDA av%,X:AND #15:STA av%,X:BEQ blank%:ORA #16:.blank% STA bc%,X:DEX:CPX #255:BNE fill%:RTS
346.bfs% STA cq%:STX &74:TAY:LDX #0:LDA #255:.clr% STA bh%,X:INX:BNE clr%:STX &70:STX &71:INC &71:TXA:STA bh%,Y
347.pop% LDY &70:LDX cq%,Y:INC &70:LDA bh%,X:CLC:ADC #1:STA &72:LDA av%,X:STA &73:LDY #0:.loop% LSR &73:BCC skip%
348TXA:CLC:ADC ofs%,Y:CMP &74:BEQ skip%:STY &75:TAY:LDA bh%,Y:CMP #255:BNE seen%
349LDA &72:STA bh%,Y:TYA:LDY &71:STA cq%,Y:INC &71:.seen% LDY &75:.skip% INY:CPY #4:BNE loop%:LDA &70:CMP &71:BNE pop%:RTS
350.paint% LDY #0:.put% LDA bc%,X:ORA #224:STA row%,Y:INY:AND #1:BEQ space%:LDA #45:BNE copy%:.space% LDA #32
351.copy% STA row%,Y:INY:INX:CPY #38:BNE put%:RTS:.ofs%:]:!P%=&EDFF1301:P%=P%+4:NEXT:IF P%>code%+181 STOP
352row%?38=13:FOR i%=0 TO 31:u%=24 AND ((i% AND 2)>0):v%=24 AND ((i% AND 8)>0):w%=15*(i% AND 1)+60*(i% AND 4)
353j%=60 AND ((i% AND 16)>0):VDU 23,224+i%,u%,u%,u% OR j%,w% OR j%,j%,v% OR j%,v%,v%:NEXT:ENDPROC
