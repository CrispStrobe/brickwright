1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALa$,w%,j%,g%,co%,ag%,bz%,dl%:VDU 23,1,0;0;0;0;:PROCew:PROCav:PROCt:j%=TIME:g%=0:ag%=TIME:REPEAT
6a$=INKEY$(1):IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
7IF(a$="T")=0 THEN 9
8PROCex:PROCt:g%=0:j%=TIME:ag%=j%
9IF(a$="L")=0 THEN 11
10PROCey:PROCt:j%=TIME:ag%=j%
11IFa$="Q" aw%=TRUE
12IF(a$="C")=0 THEN 14
13l%=FALSE:r%=NOT r%:PROCav:g%=0:j%=TIME:PROCt
14IF(a$="B")=0 THEN 16
15r%=FALSE:l%=NOT l%:PROCav:g%=0:j%=TIME:PROCt
16IF(a$="R")=0 THEN 18
17PROCav:g%=0:j%=TIME:PROCt
18IF(a$="P")=0 THEN 21
19IF NOT ak% AND NOT z% aa%=NOT aa%
20g%=0:j%=TIME:PROCt
21IF(a$="H")=0 THEN 23
22PROCez:g%=0:j%=TIME:PROCt
23IF(a$="1" OR a$="2" OR a$="3")=0 THEN 25
24PROCf(VAL(a$)):g%=0:j%=TIME:PROCt
25bz%=e%:PROCfa(a$):IFe% AND NOT bz% SOUND1,-9,176,2
26w%=TIME:IF NOT aa% g%=g%+w%-j%
27j%=w%:IFg%>20 OR g%<0 g%=20
28co%=0:dl%=u%:bz%=m%
29IF(g%>=2 AND co%<10)=0 THEN 31
30PROCfb(0.02):g%=g%-2:co%=co%+1:GOTO 29
31IFu%<>dl% SOUND17,-10,112,3
32IFm% AND NOT bz% SOUND17,-10,30,6
33IF(NOT aa% AND w%-ag%>=5)=0 THEN 35
34PROCt:ag%=w%
35UNTIL aw%:SOUND17,0,0,1:VDU 23,1,1;0;0;0;:CLS:PRINT "Bugzap beendet.":ENDPROC
36DEF PROCew
37al%=0:dm%=0:aw%=FALSE:cp%=0:ca%=FALSE:dn=220:VDU 23,224,254,0,0,0,0,0,0,0:VDU 23,225,128,128,128,0,0,0,0,0
38VDU 23,226,8,8,8,0,0,0,0,0:rail$=STRING$(18,CHR$(224)+" "):ticks$=STRING$(7,CHR$(225)+" "+CHR$(226)+"  ")+CHR$(225)
39ah%=FALSE:ax%=0:ad%=0:DIMbl%(6),ay%(6),cq%(6),cr%(6):f%=2:r%=FALSE:l%=FALSE:e%=FALSE
40DIMdo%(23),cb% 23,dp% 23,dq%(23),bm%(23):DIMcc% 23,cs% 23,ct% 23,cu% 23,cv%(23):DIMcd%(3),dr%(3),cw%(3):ENDPROC
41DEF PROCav
42IF(e%)=0 THEN 44
43IF NOT m% PROCbn(2)
44dm%=dm%+1:cx%=0:fc%=f%:IFr% cx%=1
45IFl% cx%=2
46u%=0:p%=1:bo%=0:bp%=0:s%=0:ai=0:ce%=0:ak%=FALSE:ds%=FALSE:du%=0:dv%=0:z%=FALSE:bq$="":cy%=0:d=640:ar=0:cz%=0
47m%=FALSE:aa%=FALSE:PROCp:ENDPROC
48DEF PROCp
49b=180:c=810:aj%=1:q%=0:IFp% MOD 2=0 THEN b=1100:aj%=-1
50az=90+p%*15:IFaz>255 az=255
51IFf%=1 az=az*0.65
52IFf%=3 az=az*1.25
53e%=FALSE:ba%=0:PROCdw:ENDPROC
54DEF PROCdw
55as%=0:bb=4.6-0.65*f%-0.07*p%:IFbb<1.3 bb=1.3
56ENDPROC
57DEF PROCl(v)
58IF(as%=2)=0 THEN 65
59cf=cf+v/fd:IF(cf>=1)=0 THEN 64
60IF(ABS(d-am)<=32)=0 THEN 62
61ds%=TRUE:m%=TRUE:GOTO 64
62du%=du%+1:IFba%<30 ba%=ba%+10
63PROCdw
64ENDPROC
65bb=bb-v:IFbb>0 ENDPROC
66IF(as%=0)=0 THEN 68
67am=d:as%=1:bb=1.25-0.2*f%:GOTO 69
68as%=2:dx=b:da=c:cf=0:fd=0.35+(da-148)/840
69ENDPROC
70DEF PROCfe
71LOCALx,y:IFas%=0 OR m% ENDPROC
72MOVEam-32,118:DRAWam-32,161:MOVEam+32,118:DRAWam+32,161:IF(as%=1)=0 THEN 74
73PROCbox(b-32,c-32,64,64,0):MOVEb,c:DRAWam,148:ENDPROC
74x=dx+cf*(am-dx):y=da+cf*(148-da):PROCbox(x-8,y-8,16,16,1):MOVEx-18,y:DRAWx+18,y:MOVEx,y-18:DRAWx,y+18:ENDPROC
75DEF PROCf(ab%)
76IFab%<1 OR ab%>3 ENDPROC
77f%=ab%:PROCav:ENDPROC
78DEF PROCez
79IF(ak%)=0 THEN 81
80ak%=FALSE:aa%=ff%:GOTO 82
81ff%=aa%:ak%=TRUE:aa%=TRUE
82ENDPROC
83DEF FNdy
84=FNbc(s%-1)
85DEF FNbc(an%)
86IFan%<0 an%=0
87IFan%>4 an%=4
88=an%*5
89DEF PROCfa(a$)
90LOCALbd%:IF LEN(a$)=0 OR m% OR z% OR aa% ENDPROC
91bd%=ASC(a$):IFa$="A" OR a$="Z" OR bd%=136 THEN cz%=-1:ar=0.18
92IFa$="D" OR a$="X" OR bd%=137 THEN cz%=1:ar=0.18
93IFa$=" " OR a$="W" OR bd%=139 PROCfg
94ENDPROC
95DEF PROCfg
96IFm% OR z% OR e% OR aa% ENDPROC
97e%=TRUE:bo%=bo%+1:ao=d:ac=156:ENDPROC
98DEF FNfh
99IFbo%=0 THEN =100
100=INT(bp%*100/bo%)
101DEF FNfi
102LOCALtx,ty,db,dir%,lim,stepx,edge:tx=b:ty=c:db=156:dir%=aj%:lim=(ty-db)/(620*0.02):stepx=dir%*az*0.02:edge=tx+(lim+1)*stepx
103IF(edge>141 AND edge<1139)=0 THEN 107
104IF(db<ty)=0 THEN 106
105tx=tx+stepx:db=db+620*0.02:GOTO 104
106=tx
107IF(db<ty)=0 THEN 112
108tx=tx+dir%*az*0.02:IFtx>1140 tx=1140:dir%=-1:ty=ty-68
109IFtx<140 tx=140:dir%=1:ty=ty-68
110IFty<=190 THEN =0
111db=db+620*0.02:GOTO 107
112=tx
113DEF FNfj(dz,ea,eb)
114LOCALec%,be,br,cg,ch,t0,t1,bf,bg,ed:t0=0:t1=1:ec%=0
115IF(ec%<=1)=0 THEN 127
116IF(ec%=0)=0 THEN 118
117be=ao-dz:br=dz-b:cg=-22:ch=22:GOTO 119
118be=eb-ea:br=(ac-eb)-(c-ea):cg=-18:ch=dn+18
119IF(br=0)=0 THEN 122
120IFbe<cg OR be>ch THEN =FALSE
121GOTO 126
122bf=(cg-be)/br:bg=(ch-be)/br:IFbf>bg THEN ed=bf:bf=bg:bg=ed
123IFbf>t0 t0=bf
124IFbg<t1 t1=bg
125IFt0>t1 THEN =FALSE
126ec%=ec%+1:GOTO 115
127=(t0<=1 AND t1>=0)
128DEF FNap
129=25*p%+q%+FNbc(s%)+ba%
130DEF FNbh(v)
131LOCALee,ef,eg:ef=b:eg=c:b=b+aj%*az*v:IFb>1140 THEN b=1140:aj%=-1:c=c-68:q%=q%+5
132IFb<140 THEN b=140:aj%=1:c=c-68:q%=q%+5
133IF(e%)=0 THEN 136
134ee=ac:ac=ac+620*v:IFac>=c-18 AND ee<=eg+dn+18 AND ABS(ao-ef)<=29 IF FNfj(ef,eg,ee) THEN =1
135IFac>935 THEN =2
136=0
137DEF PROCfb(v)
138LOCALbi,bh%:IFm% OR z% OR v<=0 OR aa% ENDPROC
139ai=ai-v:IFai<0 ai=0
140bi=v:IFbi>ar bi=ar
141IFbi<0 bi=0
142d=d+cz%*365*bi:IFd<90 d=90
143IFd>1190 d=1190
144ar=ar-v:IFar<0 ar=0
145bh%=FNbh(v):IF(bh%=1)=0 THEN 153
146eh%=q%:dv%=ba%:PROCbn(1):ce%=FNap:s%=s%+1:u%=u%+ce%:bp%=bp%+1:dc=b:dd=c:ai=0.45:IFs%>cy% cy%=s%
147IF(l%)=0 THEN 150
148IFu%>cw%(f%) cw%(f%)=u%
149GOTO 151
150IFu%>cp% AND NOT r% cp%=u%
151IFr% bq$=bq$+"+"
152p%=p%+1:PROCp
153IF(bh%=2)=0 THEN 156
154PROCbn(0):e%=FALSE:s%=0:IFr% bq$=bq$+"-"
155IFl% THEN c=c-68:q%=q%+5
156IF(r% AND LEN(bq$)=10)=0 THEN 159
157z%=TRUE:ai=0:IFu%>cd%(f%) THEN cd%(f%)=u%:dr%(f%)=bp%
158GOTO 162
159IFc<=190 m%=TRUE
160IFl% AND NOT m% PROCl(v)
161IFm% AND e% PROCbn(2)
162ENDPROC
163DEF PROCt
164LOCALci,bs%,i%,ei%,ej%,bj,o$,cj$,aq:CLS:GCOL 0,1:VDU 5:MOVE80,190:PRINTrail$;:MOVE80,112:PRINTticks$;:VDU 4
165MOVE80,112:DRAW1200,112:MOVEd-20,122:DRAWd,148:MOVEd,148:DRAWd+20,122:MOVEd-20,122:DRAWd+20,122:PROCbox(d-3,146,6,14,1)
166IF(NOT e% AND NOT m% AND NOT z%)=0 THEN 170
167MOVEd-6,165:DRAWd+6,165:IF(f%=1 OR ca%)=0 THEN 170
168aq=FNfi:IF(aq>0)=0 THEN 170
169MOVEaq-15,210:DRAWaq,195:MOVEaq+15,210:DRAWaq,195:IF ABS(d-aq)<=22 PROCbox(aq-18,184,36,36,0)
170IF(e%)=0 THEN 173
171ci=ac-dn:IFci<156 ci=156
172MOVEao,ci:DRAWao,ac
173MOVEb-18,c:DRAWb-9,c+12:DRAWb+9,c+12:DRAWb+18,c:DRAWb+9,c-12:DRAWb-9,c-12:DRAWb-18,c:FOR bs%=-1 TO 1 STEP 2
174MOVEb+bs%*10,c+10:DRAWb+bs%*23,c+23:MOVEb+bs%*15,c-5:DRAWb+bs%*28,c-16:NEXT:PLOT69,b-6,c+3:PLOT69,b+6,c+3:IFl% PROCfe
175IF(ai>0)=0 THEN 177
176bj=18+(0.45-ai)*70:PROCbox(dc-bj,dd-bj,2*bj,2*bj,0)
177IFca% THEN PROCfk:ENDPROC
178PRINTTAB(0,0);"BUGZAP  PUNKTE ";u%;"  RUNDE ";p%;TAB(33,0);"L Log":IF(r%)=0 THEN 180
179PRINTTAB(0,1);"10 MAL     ";bq$;STRING$(10-LEN(bq$),".");"  REKORD ";cd%(f%):GOTO 183
180IF(l%)=0 THEN 182
181PRINTTAB(0,1);"STURM Rekord ";cw%(f%);"   Entkommen ";du%:GOTO 183
182PRINTTAB(0,1);"REKORD ";cp%;"  TREFFER ";FNfh;"%"
183IFf%=1 THEN o$="UeBUNG"
184IFf%=2 THEN o$="NORMAL"
185IFf%=3 THEN o$="SCHNELL"
186IF(NOT z% AND NOT m%)=0 THEN 190
187IF(l%)=0 THEN 189
188PRINTTAB(0,2);"Wert ";FNap;"  D+";q%;" R+";FNbc(s%);" E+";ba%:GOTO 190
189PRINTTAB(0,2);"Wert ";FNap;"   Fall +";q%;"  Serie +";FNbc(s%)
190IFe% THEN cj$="STRAHL AKTIV" ELSE cj$="BEREIT"
191IFz% cj$="FERTIG"
192PRINTTAB(0,3);o$;"  SERIE ";s%;"  ";cj$:IF NOT ak% PROCfl
193IF(l%)=0 THEN 195
194PRINTTAB(0,29);"Z/X Leer feuern P Pause H Hilfe B aus":GOTO 196
195PRINTTAB(0,29);"Z/X Leer feuern P Pause H Hilfe B Sturm"
196PRINTTAB(0,30);"123 Tempo R neu T Labor Q Ende ";:IFr% THEN PRINT "C endlos" ELSE PRINT "C 10 Mal"
197IF(z%)=0 THEN 202
198GCOL 0,0:PROCbox(64,320,1152,416,1):GCOL 0,1:PROCbox(64,320,1152,416,0):PRINTTAB(4,11);"10 VERSUCHE   ";o$
199PRINTTAB(4,13);"Treffer ";bp%;"/10   Beste Serie ";cy%:PRINTTAB(4,15);"Punkte ";u%;"    Rekord ";cd%(f%)
200PRINTTAB(4,17);"Im besten Spiel ";dr%(f%);" Treffer.":PRINTTAB(4,19);"R noch mal    C endlos"
201PRINTTAB(4,20);"1/2/3 neues Tempo   Q Ende"
202IF(m%)=0 THEN 207
203GCOL 0,0:PROCbox(96,256,1088,160,1):IF(ds%)=0 THEN 205
204PRINTTAB(5,20);"FUNKE TRIFFT DICH - R NEU":GOTO 206
205PRINTTAB(5,20);"LINIE ERREICHT - R NEUSTART"
206PRINTTAB(5,22);bp%;" Treffer bei ";bo%;" Versuchen."
207IF(aa% AND NOT ak%)=0 THEN 209
208GCOL 0,0:PROCbox(256,520,768,96,1):PRINTTAB(9,13);"PAUSE - P weiter"
209IFak% PROCfm
210ENDPROC
211DEF PROCfl
212IFz% THEN PRINTTAB(0,4);"+ Treffer   - vorbei":ENDPROC
213IF(ai>0)=0 THEN 218
214IF(l%)=0 THEN 216
215PRINTTAB(0,4);"TREFFER +";ce%;"  D+";eh%;" R+";FNdy;" E+";dv%:GOTO 217
216PRINTTAB(0,4);"TREFFER +";ce%;"  Fall +";eh%;"  Serie +";FNdy
217ENDPROC
218IFm% ENDPROC
219IF(l%)=0 THEN 226
220IF(as%>0)=0 THEN 225
221IF(ABS(d-am)<=32)=0 THEN 223
222PRINTTAB(0,4);"AUSWEICHEN! Raus aus der Markierung.":GOTO 224
223PRINTTAB(0,4);"Warte, bis der Funke landet."
224ENDPROC
225PRINTTAB(0,4);"Ziel in ";INT(bb*10+0.99)/10;" s  Daneben = Fall  H Hilfe":ENDPROC
226IFc<330 THEN PRINTTAB(0,4);"ACHTUNG! Vor der Linie treffen!":ENDPROC
227IFf%=1 THEN PRINTTAB(0,4);"Auf V zielen. Beim Quadrat feuern." ELSE PRINTTAB(0,4);"Je Fall +5. Wie lange wartest du?"
228ENDPROC
229DEF PROCfm
230GCOL 0,0:PROCbox(64,264,1152,616,1):GCOL 0,1:PROCbox(64,264,1152,616,0):PRINTTAB(4,5);"BUGZAP / ANLEITUNG"
231PRINTTAB(4,7);"Mit Z/X oder Pfeilen bewegen.":PRINTTAB(4,8);"Leer sendet einen Lichtstrahl."
232PRINTTAB(4,9);"Bei 1 auf V an der Linie zielen.":PRINTTAB(4,11);"Wert = 25 x Runde plus Boni"
233PRINTTAB(4,12);"D Fall +5   R Serie +5 bis +20":PRINTTAB(4,13);"Daneben? Die Serie endet."
234PRINTTAB(4,14);"T Zeitlabor. Startet neu.":PRINTTAB(4,15);"B Sturm / normal":PRINTTAB(4,16);"Sturm: Weiche dem Funken aus."
235PRINTTAB(4,17);"Daneben? Bug sinkt! E Ausweichen":PRINTTAB(4,18);"+10 bis +30 beim naechsten Treffer."
236PRINTTAB(4,20);"C startet 10 Mal oder endlos.":PRINTTAB(4,21);"1 Uebung / 2 normal / 3 schnell"
237PRINTTAB(4,22);"H zurueck. P Pause. Q Ende.":ENDPROC
238DEF PROCey
239LOCALa$,at%,ck%:at%=al%:ck%=al%-24+1:IFck%<1 ck%=1
240REPEAT:PROCfn(at%):a$=GET$:IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
241IFa$=CHR$(136) AND at%>ck% at%=at%-1
242IFa$=CHR$(137) AND at%<al% at%=at%+1
243IFa$="Q" aw%=TRUE
244UNTIL a$="L" OR a$=" " OR aw%:ENDPROC
245DEF PROCbn(ek%)
246LOCALk%:k%=al% MOD 24:al%=al%+1:do%(k%)=dm%:cb%?(k%)=cx%:dp%?(k%)=fc%:dq%(k%)=bo%:bm%(k%)=p%:cc%?(k%)=ek%
247cs%?(k%)=q%:ct%?(k%)=FNbc(s%):cu%?(k%)=ba%:cv%(k%)=u%:IFek%=1 cv%(k%)=cv%(k%)+FNap
248ENDPROC
249DEF PROCfn(at%)
250LOCALk%,ab%,de%,i%,bk%,o$:CLS:PRINTTAB(1,1);"BUGZAP / RUeCKBLICK";TAB(24,1);at%;"/";al%
251IFe% AND NOT m% PRINTTAB(1,3);"Aktueller Versuch laeuft noch."
252IF(at%=0)=0 THEN 255
253PRINTTAB(1,9);"Noch keine Versuche.":PRINTTAB(1,12);"C startet zehn Versuche."
254PRINTTAB(1,14);"Druecke nach dem letzten Versuch L.":GOTO 271
255k%=(at%-1) MOD 24:o$="Endlos":IFcb%?(k%)=1 o$="Zehn Mal"
256IFcb%?(k%)=2 o$="Sturm"
257PRINTTAB(1,5);"Spiel ";do%(k%);TAB(14,5);o$;TAB(28,5);"Tempo ";dp%?(k%)
258PRINTTAB(1,7);"Versuch ";dq%(k%);TAB(14,7);"Runde ";bm%(k%):ab%=25*bm%(k%)+cs%?(k%)+ct%?(k%)+cu%?(k%):de%=0
259IF(cc%?(k%)=1)=0 THEN 261
260PRINTTAB(1,9);"Treffer":de%=ab%:GOTO 264
261IF(cc%?(k%)=0)=0 THEN 263
262PRINTTAB(1,9);"Daneben. Die Serie endet.":GOTO 264
263IFcc%?(k%)=2 THEN PRINTTAB(1,9);"Vor dem Ergebnis abgebrochen."
264PRINTTAB(1,12);"Basis 25 x ";bm%(k%);TAB(25,12);25*bm%(k%):PRINTTAB(1,13);"Sinken";TAB(24,13);"+";cs%?(k%)
265PRINTTAB(1,14);"Serie";TAB(24,14);"+";ct%?(k%):PRINTTAB(1,15);"Ausweichen";TAB(24,15);"+";cu%?(k%)
266PRINTTAB(1,17);"Wert ";ab%;TAB(21,17);"Erzielt ";de%:PRINTTAB(1,19);"Punkte danach ";cv%(k%)
267IFcc%?(k%)=0 AND cb%?(k%)=2 PRINTTAB(1,21);"Im Sturm sinkt er bei Fehlschuss."
268bk%=al%-23:IFbk%<1 bk%=1
269FOR i%=bk% TO al%:IFi%=at% THEN PRINTTAB(2+i%-bk%,23);"v"
270PRINTTAB(2+i%-bk%,24);MID$("-+.",cc%?((i%-1) MOD 24)+1,1);:NEXT:PRINTTAB(1,25);"+ Treffer   - daneben   . Abbruch"
271PRINTTAB(1,27);"Links aelter  Rechts neuer   Letzte 24":PRINTTAB(1,29);"L oder Leer zurueck          Q Ende":ENDPROC
272DEF PROCex
273LOCALa$,el%,em%,en%,j%,w%,g%,ag%:el%=f%:em%=l%:en%=r%:IFe% AND NOT m% PROCbn(2)
274PROCbt(1):PROCt:j%=TIME:ag%=j%:g%=0:REPEAT:a$=INKEY$(1):IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
275w%=TIME:IFae% g%=g%+w%-j%
276j%=w%:IFg%>20 OR g%<0 g%=20
277IFg%>=2 PROCdf(g% DIV 2):g%=g% MOD 2
278IFa$="Q" aw%=TRUE
279IFa$=" " AND NOT e% AND h%=0 SOUND1,-9,176,2
280IFa$<>"" PROCfo(a$)
281IF NOT ae% g%=0
282IF(a$<>"" OR (ae% AND w%-ag%>=5) OR dg%)=0 THEN 284
283PROCt:ag%=w%:dg%=FALSE
284UNTIL aw% OR a$="T":ca%=FALSE:ah%=FALSE:l%=em%:r%=en%:e%=FALSE:f%=el%:PROCav:ENDPROC
285DEF PROCbt(dh%)
286ca%=TRUE:ah%=FALSE:ae%=FALSE:dg%=FALSE:di%=dh%:af%=0:h%=0:pred%=-1:px=0:fired%=0:l%=FALSE:r%=FALSE:ak%=FALSE:ai=0
287z%=FALSE:m%=FALSE:aa%=FALSE:s%=0:f%=2:p%=dh%*2-1:PROCp:ao=0:ac=0:IF(dh%=1)=0 THEN 289
288b=375:d=640:GOTO 292
289IF(dh%=2)=0 THEN 291
290b=1100:c=674:q%=10:d=1120:GOTO 292
291IFdh%=3 THEN b=1060:c=198:q%=45:d=1140
292ENDPROC
293DEF PROCeo
294n%=1:bu%=0:bv%=0:dj%=0:ep%=FALSE:PROCeq:ENDPROC
295DEF PROCeq
296PROCbt(1+((n%-1) MOD 3)):ah%=TRUE:s%=bv%:IF(di%=1)=0 THEN 298
297ad%=90:GOTO 301
298IF(di%=2)=0 THEN 300
299ad%=45:GOTO 301
300IFdi%=3 THEN ad%=22
301IF(n%>3)=0 THEN 303
302b=1280-b:d=1280-d:aj%=-aj%:ad%=ad%*4 DIV 5
303ay%(n%)=-1:ENDPROC
304DEF PROCfp
305LOCALi%:cq%(n%)=h%:bl%(n%)=0:IF(h%=1)=0 THEN 307
306bl%(n%)=FNap:bu%=bu%+bl%(n%):bv%=bv%+1:dj%=dj%+1:GOTO 308
307bv%=0
308IF(n%=6 AND bu%>ax%)=0 THEN 311
309ax%=bu%:ep%=TRUE:FOR i%=1 TO 6:cr%(i%)=-1:IFcq%(i%)=1 cr%(i%)=ay%(i%)
310NEXT
311ENDPROC
312DEF PROCfo(a$)
313IF(a$="M")=0 THEN 316
314IFah% THEN PROCbt(1) ELSE PROCeo
315ENDPROC
316IF(ah%)=0 THEN 321
317IFa$="R" THEN PROCeo:ENDPROC
318IFa$="1" OR a$="2" OR a$="3" ENDPROC
319IF(a$=CHR$(13) AND h%<>0 AND n%<6)=0 THEN 321
320n%=n%+1:PROCeq:ENDPROC
321IFa$="R" THEN PROCbt(di%):ENDPROC
322IFa$="1" OR a$="2" OR a$="3" THEN PROCbt(VAL(a$)):ENDPROC
323IFh%<>0 ENDPROC
324IFa$="P" ae%=NOT ae%
325IFa$="N" ae%=FALSE:PROCdf(1)
326IFa$="J" ae%=FALSE:PROCdf(10)
327IFe% OR h%<>0 ENDPROC
328IFa$="Z" OR a$=CHR$(136) d=d-20
329IFa$="X" OR a$=CHR$(137) d=d+20
330IFd<90 d=90
331IFd>1190 d=1190
332IF(a$=" ")=0 THEN 334
333fired%=af%:e%=TRUE:ao=d:ac=156:IFah% ay%(n%)=af%
334ENDPROC
335DEF FNaf
336LOCALau%:au%=FNbh(0.02):IFau%<>1 AND c<=190 THEN =3
337=au%
338DEF PROCdf(an%)
339IF(an%>0 AND h%=0)=0 THEN 344
340af%=af%+1:an%=an%-1:h%=FNaf:IFah% AND NOT e% AND af%>=ad% h%=4
341IF(h%<>0)=0 THEN 343
342ae%=FALSE:dg%=TRUE:IFah% PROCfp
343GOTO 339
344ENDPROC
345DEF PROCfq
346IFe% AND pred%=fired% AND px=ao et%=endtick%-af%:ENDPROC
347LOCALx,y,dir%,er%,es%,bx,by,prev%,stepx,stepy,span,edge,lim,i%:pred%=af%:px=d:x=b:y=c:dir%=aj%:er%=q%:es%=e%:bx=ao:by=ac
348IF NOT e% e%=TRUE:ao=d:ac=156
349et%=0:prev%=0:REPEAT:IF(et%=0 OR aj%<>prev%)=0 THEN 356
350prev%=aj%:stepx=aj%*az*0.02:stepy=620*0.02:span=(c-18-ac)/stepy:lim=(ABS(ao-b)-22)/ABS(stepx):IFlim>span span=lim
351edge=1140:IFaj%<0 edge=140
352lim=(edge-b)/stepx:IFspan>lim span=lim
353lim=(935-ac)/stepy:IFspan>lim span=lim
354IF(span>1.01)=0 THEN 356
355lim=INT(span-0.01):et%=et%+lim:FOR i%=1 TO lim:b=b+stepx:ac=ac+stepy:NEXT
356et%=et%+1:eu%=FNaf:UNTIL eu%<>0:fr=b:fs=c:ft%=FNap:endtick%=af%+et%:b=x:c=y:aj%=dir%:q%=er%:e%=es%:ao=bx:ac=by:ENDPROC
357DEF PROCfk
358LOCALcl$,au%,ab%,cm$,bw$:IFah% THEN PROCfu:ENDPROC
359cm$="PAUSE":IFae% cm$="LAeUFT"
360IFh%<>0 cm$="ZIEL"
361PRINTTAB(0,0);"ZEITLABOR ";di%;"  ";cm$;TAB(25,0);"Bild ";af%:PRINTTAB(0,1);"1 Warten  2 Wende  3 Fall  M Staffel"
362IF(h%=0)=0 THEN 365
363PROCfq:au%=eu%:ab%=ft%:cl$="Jetzt":IFe% cl$="Im Flug"
364PROCbox(fr-25,fs-25,50,50,0):PRINTTAB(0,2);"Box zeigt Ziel am Ende der Aktion.":GOTO 366
365au%=h%:ab%=FNap:cl$="Ergebnis":PRINTTAB(0,2);"Uebung ohne Eintrag in die Rekorde."
366IF(au%=1)=0 THEN 368
367bw$="Treffer +"+STR$(ab%):GOTO 371
368IF(au%=2)=0 THEN 370
369bw$="Daneben":GOTO 371
370IFau%=3 THEN bw$="Zu tief"
371IFh%=0 bw$=bw$+" in "+STR$(et%*20)+" ms"
372PRINTTAB(0,3);cl$;"   ";bw$:IF(h%<>0)=0 THEN 379
373IF(h%=1)=0 THEN 375
374PRINTTAB(0,4);"Basis ";p%*25;"   Fall +";q%;"   R neu":GOTO 378
375IF(h%=2)=0 THEN 377
376PRINTTAB(0,4);"Nochmal. Auf V zielen oder warten.":GOTO 378
377IFh%=3 THEN PRINTTAB(0,4);"Zu spaet. Versuche es frueher."
378GOTO 384
379IF(e%)=0 THEN 381
380PRINTTAB(0,4);"N Einzelbild oder P fuer den Flug.":GOTO 384
381IF(c<330)=0 THEN 383
382PRINTTAB(0,4);"Letzte Chance vor dem naechsten Fall!":GOTO 384
383PRINTTAB(0,4);"Z/X zum V. Leer startet den Strahl."
384PRINTTAB(0,29);"N Schritt J +10 P Start/Pause R neu":PRINTTAB(0,30);"Z/X zielen  Leer feuern  T neu  Q Ende":ENDPROC
385DEF FNev(bd%)
386IFbd%=1 THEN ="Treffer"
387IFbd%=2 THEN ="Daneben"
388IFbd%=3 THEN ="Zu tief"
389IFbd%=4 THEN ="Zeit um"
390=""
391DEF PROCfv
392LOCALx%,cn%:GCOL 0,1:PROCbox(48,842,1184,13,0):x%=1180*(ad%-af%) DIV ad%:GCOL 0,1:PROCbox(50,844,x%,9,1):cn%=cr%(n%)
393IF(ax%>0 AND cn%>=0)=0 THEN 395
394x%=1230-1180*cn% DIV ad%:GCOL 0,1:PROCbox(x%-2,837,4,23,1):PRINTTAB(27,2);"Bestbild ";cn%
395ENDPROC
396DEF PROCfu
397LOCALo$,i%,dk$:IF(h%<>0 AND n%=6)=0 THEN 406
398CLS:PRINTTAB(1,1);"STAFFELERGEBNIS";TAB(24,1);"Treffer ";dj%;"/6":PRINTTAB(1,4);"Lauf   Startbild   Ergebnis   Punkte"
399FOR i%=1 TO 6:dk$="-":IFay%(i%)>=0 dk$=STR$(ay%(i%))
400PRINTTAB(2,4+i%*2);i%;TAB(10,4+i%*2);dk$;TAB(20,4+i%*2);FNev(cq%(i%));TAB(32,4+i%*2);bl%(i%):NEXT
401PRINTTAB(1,19);"Gesamt ";bu%;TAB(20,19);"Rekord ";ax%:IFep% PRINTTAB(1,21);"Neuer Rekord in dieser Sitzung!"
402IF(ax%>0)=0 THEN 404
403PRINTTAB(1,24);"Striche zeigen deine Rekordtreffer.":GOTO 405
404PRINTTAB(1,24);"Versuche ein anderes Startbild."
405PRINTTAB(1,26);"R alle sechs neu  M einzeln ueben":PRINTTAB(1,28);"T neues Spiel   Q Ende":ENDPROC
406o$="PAUSE":IFae% o$="LAeUFT"
407IFh%<>0 o$="ZIEL"
408PRINTTAB(0,0);"STAFFEL ";n%;"/6  ";o$;TAB(24,0);"Bild ";af%
409PRINTTAB(0,1);"Gesamt ";bu%;TAB(14,1);"Rekord ";ax%;TAB(28,1);"Treffer ";dj%:IF(h%<>0)=0 THEN 414
410PRINTTAB(0,2);FNev(h%);" +";bl%(n%);"  Serie ";bv%:IF(h%=1)=0 THEN 412
411PRINTTAB(0,3);"Basis ";p%*25;" Fall +";q%;" Serie +";FNbc(s%):GOTO 413
412PRINTTAB(0,3);"Vor Null feuern. Ziele auf das V."
413PRINTTAB(0,4);"Enter fuer den naechsten Lauf":GOTO 420
414IF(e%)=0 THEN 416
415PRINTTAB(0,2);"Start in Bild ";ay%(n%):PRINTTAB(0,3);"P zuschauen oder J zehn Bilder vor":GOTO 419
416PRINTTAB(0,2);"Zeitfenster in Bildern ";ad%-af%:PROCfv:IF(n%>3)=0 THEN 418
417PRINTTAB(0,3);"Gespiegelt! Z/X zum V. Leer feuert.":GOTO 419
418PRINTTAB(0,3);"Z/X zum V. Vor Null feuern."
419PRINTTAB(0,4);"Trefferwert ";FNap;"  Serie ";bv%
420PRINTTAB(0,29);"P Start/Pause N +1 J +10 Leer feuern":PRINTTAB(0,30);"R neu   M einzeln   T Spiel   Q Ende":ENDPROC
421DEF PROCbox(x%,y%,w%,h%,fill%)
422MOVEx%,y%:IFfill% MOVEx%+w%,y%:PLOT85,x%,y%+h%:PLOT85,x%+w%,y%+h%:ENDPROC
423DRAWx%+w%,y%:DRAWx%+w%,y%+h%:DRAWx%,y%+h%:DRAWx%,y%:ENDPROC
