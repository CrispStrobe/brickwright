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
33IF(w%-ag%>=5)=0 THEN 35
34PROCt:ag%=w%
35UNTIL aw%:SOUND17,0,0,1:VDU 23,1,1;0;0;0;:CLS:PRINT "Bugzap signed off.":ENDPROC
36DEF PROCew
37al%=0:dm%=0:aw%=FALSE:cp%=0:ca%=FALSE:dn=220:ah%=FALSE:ax%=0:ad%=0:DIMbl%(6),ay%(6),cq%(6),cr%(6):f%=2:r%=FALSE:l%=FALSE
38e%=FALSE:DIMdo%(23),cb% 23,dp% 23,dq%(23),bm%(23):DIMcc% 23,cs% 23,ct% 23,cu% 23,cv%(23):DIMcd%(3),dr%(3),cw%(3):ENDPROC
39DEF PROCav
40IF(e%)=0 THEN 42
41IF NOT m% PROCbn(2)
42dm%=dm%+1:cx%=0:fc%=f%:IFr% cx%=1
43IFl% cx%=2
44u%=0:p%=1:bo%=0:bp%=0:s%=0:ai=0:ce%=0:ak%=FALSE:ds%=FALSE:du%=0:dv%=0:z%=FALSE:bq$="":cy%=0:d=640:ar=0:cz%=0
45m%=FALSE:aa%=FALSE:PROCp:ENDPROC
46DEF PROCp
47b=180:c=810:aj%=1:q%=0:IFp% MOD 2=0 THEN b=1100:aj%=-1
48az=90+p%*15:IFaz>255 az=255
49IFf%=1 az=az*0.65
50IFf%=3 az=az*1.25
51e%=FALSE:ba%=0:PROCdw:ENDPROC
52DEF PROCdw
53as%=0:bb=4.6-0.65*f%-0.07*p%:IFbb<1.3 bb=1.3
54ENDPROC
55DEF PROCl(v)
56IF(as%=2)=0 THEN 63
57cf=cf+v/fd:IF(cf>=1)=0 THEN 62
58IF(ABS(d-am)<=32)=0 THEN 60
59ds%=TRUE:m%=TRUE:GOTO 62
60du%=du%+1:IFba%<30 ba%=ba%+10
61PROCdw
62ENDPROC
63bb=bb-v:IFbb>0 ENDPROC
64IF(as%=0)=0 THEN 66
65am=d:as%=1:bb=1.25-0.2*f%:GOTO 67
66as%=2:dx=b:da=c:cf=0:fd=0.35+(da-148)/840
67ENDPROC
68DEF PROCfe
69LOCALx,y:IFas%=0 OR m% ENDPROC
70MOVEam-32,118:DRAWam-32,161:MOVEam+32,118:DRAWam+32,161:IF(as%=1)=0 THEN 72
71PROCbox(b-32,c-32,64,64,0):MOVEb,c:DRAWam,148:ENDPROC
72x=dx+cf*(am-dx):y=da+cf*(148-da):PROCbox(x-8,y-8,16,16,1):MOVEx-18,y:DRAWx+18,y:MOVEx,y-18:DRAWx,y+18:ENDPROC
73DEF PROCf(ab%)
74IFab%<1 OR ab%>3 ENDPROC
75f%=ab%:PROCav:ENDPROC
76DEF PROCez
77IF(ak%)=0 THEN 79
78ak%=FALSE:aa%=ff%:GOTO 80
79ff%=aa%:ak%=TRUE:aa%=TRUE
80ENDPROC
81DEF FNdy
82=FNbc(s%-1)
83DEF FNbc(an%)
84IFan%<0 an%=0
85IFan%>4 an%=4
86=an%*5
87DEF PROCfa(a$)
88LOCALbd%:IF LEN(a$)=0 OR m% OR z% OR aa% ENDPROC
89bd%=ASC(a$):IFa$="A" OR a$="Z" OR bd%=136 THEN cz%=-1:ar=0.18
90IFa$="D" OR a$="X" OR bd%=137 THEN cz%=1:ar=0.18
91IFa$=" " OR a$="W" OR bd%=139 PROCfg
92ENDPROC
93DEF PROCfg
94IFm% OR z% OR e% OR aa% ENDPROC
95e%=TRUE:bo%=bo%+1:ao=d:ac=156:ENDPROC
96DEF FNfh
97IFbo%=0 THEN =100
98=INT(bp%*100/bo%)
99DEF FNfi
100LOCALtx,ty,db,dir%:tx=b:ty=c:db=156:dir%=aj%
101IF(db<ty)=0 THEN 106
102tx=tx+dir%*az*0.02:IFtx>1140 tx=1140:dir%=-1:ty=ty-68
103IFtx<140 tx=140:dir%=1:ty=ty-68
104IFty<=190 THEN =0
105db=db+620*0.02:GOTO 101
106=tx
107DEF FNfj(dz,ea,eb)
108LOCALec%,be,br,cg,ch,t0,t1,bf,bg,ed:t0=0:t1=1:ec%=0
109IF(ec%<=1)=0 THEN 121
110IF(ec%=0)=0 THEN 112
111be=ao-dz:br=dz-b:cg=-22:ch=22:GOTO 113
112be=eb-ea:br=(ac-eb)-(c-ea):cg=-18:ch=dn+18
113IF(br=0)=0 THEN 116
114IFbe<cg OR be>ch THEN =FALSE
115GOTO 120
116bf=(cg-be)/br:bg=(ch-be)/br:IFbf>bg THEN ed=bf:bf=bg:bg=ed
117IFbf>t0 t0=bf
118IFbg<t1 t1=bg
119IFt0>t1 THEN =FALSE
120ec%=ec%+1:GOTO 109
121=(t0<=1 AND t1>=0)
122DEF FNap
123=25*p%+q%+FNbc(s%)+ba%
124DEF FNbh(v)
125LOCALee,ef,eg:ef=b:eg=c:b=b+aj%*az*v:IFb>1140 THEN b=1140:aj%=-1:c=c-68:q%=q%+5
126IFb<140 THEN b=140:aj%=1:c=c-68:q%=q%+5
127IF(e%)=0 THEN 130
128ee=ac:ac=ac+620*v:IFac>=c-18 AND ee<=eg+dn+18 AND ABS(ao-ef)<=29 IF FNfj(ef,eg,ee) THEN =1
129IFac>935 THEN =2
130=0
131DEF PROCfb(v)
132LOCALbi,bh%:IFm% OR z% OR v<=0 OR aa% ENDPROC
133ai=ai-v:IFai<0 ai=0
134bi=v:IFbi>ar bi=ar
135IFbi<0 bi=0
136d=d+cz%*365*bi:IFd<90 d=90
137IFd>1190 d=1190
138ar=ar-v:IFar<0 ar=0
139bh%=FNbh(v):IF(bh%=1)=0 THEN 147
140eh%=q%:dv%=ba%:PROCbn(1):ce%=FNap:s%=s%+1:u%=u%+ce%:bp%=bp%+1:dc=b:dd=c:ai=0.45:IFs%>cy% cy%=s%
141IF(l%)=0 THEN 144
142IFu%>cw%(f%) cw%(f%)=u%
143GOTO 145
144IFu%>cp% AND NOT r% cp%=u%
145IFr% bq$=bq$+"+"
146p%=p%+1:PROCp
147IF(bh%=2)=0 THEN 150
148PROCbn(0):e%=FALSE:s%=0:IFr% bq$=bq$+"-"
149IFl% THEN c=c-68:q%=q%+5
150IF(r% AND LEN(bq$)=10)=0 THEN 153
151z%=TRUE:ai=0:IFu%>cd%(f%) THEN cd%(f%)=u%:dr%(f%)=bp%
152GOTO 156
153IFc<=190 m%=TRUE
154IFl% AND NOT m% PROCl(v)
155IFm% AND e% PROCbn(2)
156ENDPROC
157DEF PROCt
158LOCALci,bs%,i%,ei%,ej%,bj,o$,cj$,aq:CLS:GCOL 0,1:FOR i%=80 TO 1200 STEP 64:MOVEi%,190:DRAWi%+24,190:NEXT
159MOVE80,112:DRAW1200,112:FOR i%=80 TO 1200 STEP 80:MOVEi%,104:DRAWi%,112:NEXT:MOVEd-20,122:DRAWd,148:MOVEd,148:DRAWd+20,122
160MOVEd-20,122:DRAWd+20,122:PROCbox(d-3,146,6,14,1):IF(NOT e% AND NOT m% AND NOT z%)=0 THEN 164
161MOVEd-6,165:DRAWd+6,165:IF(f%=1 OR ca%)=0 THEN 164
162aq=FNfi:IF(aq>0)=0 THEN 164
163MOVEaq-15,210:DRAWaq,195:MOVEaq+15,210:DRAWaq,195:IF ABS(d-aq)<=22 PROCbox(aq-18,184,36,36,0)
164IF(e%)=0 THEN 167
165ci=ac-dn:IFci<156 ci=156
166MOVEao,ci:DRAWao,ac
167MOVEb-18,c:DRAWb-9,c+12:DRAWb+9,c+12:DRAWb+18,c:DRAWb+9,c-12:DRAWb-9,c-12:DRAWb-18,c:FOR bs%=-1 TO 1 STEP 2
168MOVEb+bs%*10,c+10:DRAWb+bs%*23,c+23:MOVEb+bs%*15,c-5:DRAWb+bs%*28,c-16:NEXT:PLOT69,b-6,c+3:PLOT69,b+6,c+3:IFl% PROCfe
169IF(ai>0)=0 THEN 171
170bj=18+(0.45-ai)*70:PROCbox(dc-bj,dd-bj,2*bj,2*bj,0)
171IFca% THEN PROCfk:ENDPROC
172PRINTTAB(0,0);"BUGZAP  SCORE ";u%;"  ROUND ";p%;TAB(33,0);"L Log":IF(r%)=0 THEN 174
173PRINTTAB(0,1);"TEN TRIES  ";bq$;STRING$(10-LEN(bq$),".");"  BEST ";cd%(f%):GOTO 177
174IF(l%)=0 THEN 176
175PRINTTAB(0,1);"STORM Best ";cw%(f%);"   Dodges ";du%:GOTO 177
176PRINTTAB(0,1);"BEST ";cp%;"  HIT RATE ";FNfh;"%"
177IFf%=1 THEN o$="TRAINER"
178IFf%=2 THEN o$="NORMAL"
179IFf%=3 THEN o$="QUICK"
180IF(NOT z% AND NOT m%)=0 THEN 184
181IF(l%)=0 THEN 183
182PRINTTAB(0,2);"Value ";FNap;"  D+";q%;" R+";FNbc(s%);" E+";ba%:GOTO 184
183PRINTTAB(0,2);"Value ";FNap;"   Drop +";q%;"  Run +";FNbc(s%)
184IFe% THEN cj$="BEAM IN FLIGHT" ELSE cj$="READY TO FIRE"
185IFz% cj$="COMPLETE"
186PRINTTAB(0,3);o$;"  STREAK ";s%;"  ";cj$:IF NOT ak% PROCfl
187IF(l%)=0 THEN 189
188PRINTTAB(0,29);"Z/X SPACE fire P pause H help B normal":GOTO 190
189PRINTTAB(0,29);"Z/X SPACE fire P pause H help B storm"
190PRINTTAB(0,30);"123 speed R new T lab Q end ";:IFr% THEN PRINT "C endless" ELSE PRINT "C ten tries"
191IF(z%)=0 THEN 196
192GCOL 0,0:PROCbox(64,320,1152,416,1):GCOL 0,1:PROCbox(64,320,1152,416,0):PRINTTAB(4,11);"TEN TRIES   ";o$
193PRINTTAB(4,13);"Hits ";bp%;"/10   Longest streak ";cy%:PRINTTAB(4,15);"Score ";u%;"    Best ";cd%(f%)
194PRINTTAB(4,17);"Best run had ";dr%(f%);" hits.":PRINTTAB(4,19);"R try again    C endless"
195PRINTTAB(4,20);"1/2/3 new speed    Q finish"
196IF(m%)=0 THEN 201
197GCOL 0,0:PROCbox(96,256,1088,160,1):IF(ds%)=0 THEN 199
198PRINTTAB(5,20);"CAUGHT BY A SPARK - R TO RETRY":GOTO 200
199PRINTTAB(5,20);"FIELD BREACHED - R TO RESTART"
200PRINTTAB(5,22);bp%;" hits from ";bo%;" shots."
201IF(aa% AND NOT ak%)=0 THEN 203
202GCOL 0,0:PROCbox(256,520,768,96,1):PRINTTAB(9,13);"PAUSED - P resumes"
203IFak% PROCfm
204ENDPROC
205DEF PROCfl
206IFz% THEN PRINTTAB(0,4);"+ hit   - miss":ENDPROC
207IF(ai>0)=0 THEN 212
208IF(l%)=0 THEN 210
209PRINTTAB(0,4);"HIT +";ce%;"  D+";eh%;" R+";FNdy;" E+";dv%:GOTO 211
210PRINTTAB(0,4);"HIT +";ce%;"  Drop +";eh%;"  Run +";FNdy
211ENDPROC
212IFm% ENDPROC
213IF(l%)=0 THEN 220
214IF(as%>0)=0 THEN 219
215IF(ABS(d-am)<=32)=0 THEN 217
216PRINTTAB(0,4);"DODGE NOW! Move outside the marks.":GOTO 218
217PRINTTAB(0,4);"Stay clear until the spark lands."
218ENDPROC
219PRINTTAB(0,4);"Lock in ";INT(bb*10+0.99)/10;" s   Miss = drop   H help":ENDPROC
220IFc<330 THEN PRINTTAB(0,4);"DANGER: stop the bug above the rail.":ENDPROC
221IFf%=1 THEN PRINTTAB(0,4);"Line up with V. Fire at the box." ELSE PRINTTAB(0,4);"Each drop adds 5. How long to wait?"
222ENDPROC
223DEF PROCfm
224GCOL 0,0:PROCbox(64,264,1152,616,1):GCOL 0,1:PROCbox(64,264,1152,616,0):PRINTTAB(4,5);"BUGZAP / RANGE GUIDE"
225PRINTTAB(4,7);"Z/X or arrows move the launcher.":PRINTTAB(4,8);"SPACE fires one long beam."
226PRINTTAB(4,9);"On 1, aim for V on the rail.":PRINTTAB(4,11);"Hit = 25 x round + bonuses"
227PRINTTAB(4,12);"D drop +5   R run +5 up to +20":PRINTTAB(4,13);"A miss ends your run."
228PRINTTAB(4,14);"T timing lab. Resets this run.":PRINTTAB(4,15);"B storm / standard"
229PRINTTAB(4,16);"Storm: dodge the spark. A miss":PRINTTAB(4,17);"drops the bug. E dodge +10 to +30"
230PRINTTAB(4,18);"on your next hit. It stops sparks.":PRINTTAB(4,20);"C starts ten tries or endless."
231PRINTTAB(4,21);"1 trainer / 2 normal / 3 quick":PRINTTAB(4,22);"H returns. P pauses. Q quits.":ENDPROC
232DEF PROCey
233LOCALa$,at%,ck%:at%=al%:ck%=al%-24+1:IFck%<1 ck%=1
234REPEAT:PROCfn(at%):a$=GET$:IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
235IFa$=CHR$(136) AND at%>ck% at%=at%-1
236IFa$=CHR$(137) AND at%<al% at%=at%+1
237IFa$="Q" aw%=TRUE
238UNTIL a$="L" OR a$=" " OR aw%:ENDPROC
239DEF PROCbn(ek%)
240LOCALk%:k%=al% MOD 24:al%=al%+1:do%(k%)=dm%:cb%?(k%)=cx%:dp%?(k%)=fc%:dq%(k%)=bo%:bm%(k%)=p%:cc%?(k%)=ek%
241cs%?(k%)=q%:ct%?(k%)=FNbc(s%):cu%?(k%)=ba%:cv%(k%)=u%:IFek%=1 cv%(k%)=cv%(k%)+FNap
242ENDPROC
243DEF PROCfn(at%)
244LOCALk%,ab%,de%,i%,bk%,o$:CLS:PRINTTAB(1,1);"BUGZAP / REVIEW";TAB(24,1);at%;"/";al%
245IFe% AND NOT m% PRINTTAB(1,3);"Current attempt still in flight."
246IF(at%=0)=0 THEN 249
247PRINTTAB(1,9);"No attempts to review yet.":PRINTTAB(1,12);"Try C for ten attempts."
248PRINTTAB(1,14);"Use L after the last one.":GOTO 265
249k%=(at%-1) MOD 24:o$="Endless":IFcb%?(k%)=1 o$="Ten tries"
250IFcb%?(k%)=2 o$="Storm"
251PRINTTAB(1,5);"Game ";do%(k%);TAB(14,5);o$;TAB(28,5);"Speed ";dp%?(k%)
252PRINTTAB(1,7);"Try ";dq%(k%);TAB(14,7);"Round ";bm%(k%):ab%=25*bm%(k%)+cs%?(k%)+ct%?(k%)+cu%?(k%):de%=0
253IF(cc%?(k%)=1)=0 THEN 255
254PRINTTAB(1,9);"Hit":de%=ab%:GOTO 258
255IF(cc%?(k%)=0)=0 THEN 257
256PRINTTAB(1,9);"Miss. Streak reset.":GOTO 258
257IFcc%?(k%)=2 THEN PRINTTAB(1,9);"Interrupted before the result."
258PRINTTAB(1,12);"Base 25 x ";bm%(k%);TAB(25,12);25*bm%(k%):PRINTTAB(1,13);"Drops";TAB(24,13);"+";cs%?(k%)
259PRINTTAB(1,14);"Streak";TAB(24,14);"+";ct%?(k%):PRINTTAB(1,15);"Dodges";TAB(24,15);"+";cu%?(k%)
260PRINTTAB(1,17);"Value ";ab%;TAB(21,17);"Earned ";de%:PRINTTAB(1,19);"Score after try ";cv%(k%)
261IFcc%?(k%)=0 AND cb%?(k%)=2 PRINTTAB(1,21);"Storm miss adds one more drop."
262bk%=al%-23:IFbk%<1 bk%=1
263FOR i%=bk% TO al%:IFi%=at% THEN PRINTTAB(2+i%-bk%,23);"v"
264PRINTTAB(2+i%-bk%,24);MID$("-+.",cc%?((i%-1) MOD 24)+1,1);:NEXT:PRINTTAB(1,25);"+ hit    - miss    . interrupted"
265PRINTTAB(1,27);"Left older   Right newer   Last 24":PRINTTAB(1,29);"L or Space back             Q quit":ENDPROC
266DEF PROCex
267LOCALa$,el%,em%,en%,j%,w%,g%,ag%:el%=f%:em%=l%:en%=r%:IFe% AND NOT m% PROCbn(2)
268PROCbt(1):PROCt:j%=TIME:ag%=j%:g%=0:REPEAT:a$=INKEY$(1):IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
269w%=TIME:IFae% g%=g%+w%-j%
270j%=w%:IFg%>20 OR g%<0 g%=20
271IFg%>=2 PROCdf(g% DIV 2):g%=g% MOD 2
272IFa$="Q" aw%=TRUE
273IFa$=" " AND NOT e% AND h%=0 SOUND1,-9,176,2
274IFa$<>"" PROCfo(a$)
275IF NOT ae% g%=0
276IF(a$<>"" OR (ae% AND w%-ag%>=5) OR dg%)=0 THEN 278
277PROCt:ag%=w%:dg%=FALSE
278UNTIL aw% OR a$="T":ca%=FALSE:ah%=FALSE:l%=em%:r%=en%:e%=FALSE:f%=el%:PROCav:ENDPROC
279DEF PROCbt(dh%)
280ca%=TRUE:ah%=FALSE:ae%=FALSE:dg%=FALSE:di%=dh%:af%=0:h%=0:l%=FALSE:r%=FALSE:ak%=FALSE:ai=0:z%=FALSE:m%=FALSE:aa%=FALSE
281s%=0:f%=2:p%=dh%*2-1:PROCp:ao=0:ac=0:IF(dh%=1)=0 THEN 283
282b=375:d=640:GOTO 286
283IF(dh%=2)=0 THEN 285
284b=1100:c=674:q%=10:d=1120:GOTO 286
285IFdh%=3 THEN b=1060:c=198:q%=45:d=1140
286ENDPROC
287DEF PROCeo
288n%=1:bu%=0:bv%=0:dj%=0:ep%=FALSE:PROCeq:ENDPROC
289DEF PROCeq
290PROCbt(1+((n%-1) MOD 3)):ah%=TRUE:s%=bv%:IF(di%=1)=0 THEN 292
291ad%=90:GOTO 295
292IF(di%=2)=0 THEN 294
293ad%=45:GOTO 295
294IFdi%=3 THEN ad%=22
295IF(n%>3)=0 THEN 297
296b=1280-b:d=1280-d:aj%=-aj%:ad%=ad%*4 DIV 5
297ay%(n%)=-1:ENDPROC
298DEF PROCfp
299LOCALi%:cq%(n%)=h%:bl%(n%)=0:IF(h%=1)=0 THEN 301
300bl%(n%)=FNap:bu%=bu%+bl%(n%):bv%=bv%+1:dj%=dj%+1:GOTO 302
301bv%=0
302IF(n%=6 AND bu%>ax%)=0 THEN 305
303ax%=bu%:ep%=TRUE:FOR i%=1 TO 6:cr%(i%)=-1:IFcq%(i%)=1 cr%(i%)=ay%(i%)
304NEXT
305ENDPROC
306DEF PROCfo(a$)
307IF(a$="M")=0 THEN 310
308IFah% THEN PROCbt(1) ELSE PROCeo
309ENDPROC
310IF(ah%)=0 THEN 315
311IFa$="R" THEN PROCeo:ENDPROC
312IFa$="1" OR a$="2" OR a$="3" ENDPROC
313IF(a$=CHR$(13) AND h%<>0 AND n%<6)=0 THEN 315
314n%=n%+1:PROCeq:ENDPROC
315IFa$="R" THEN PROCbt(di%):ENDPROC
316IFa$="1" OR a$="2" OR a$="3" THEN PROCbt(VAL(a$)):ENDPROC
317IFh%<>0 ENDPROC
318IFa$="P" ae%=NOT ae%
319IFa$="N" ae%=FALSE:PROCdf(1)
320IFa$="J" ae%=FALSE:PROCdf(10)
321IFe% OR h%<>0 ENDPROC
322IFa$="Z" OR a$=CHR$(136) d=d-20
323IFa$="X" OR a$=CHR$(137) d=d+20
324IFd<90 d=90
325IFd>1190 d=1190
326IF(a$=" ")=0 THEN 328
327e%=TRUE:ao=d:ac=156:IFah% ay%(n%)=af%
328ENDPROC
329DEF FNaf
330LOCALau%:au%=FNbh(0.02):IFau%<>1 AND c<=190 THEN =3
331=au%
332DEF PROCdf(an%)
333IF(an%>0 AND h%=0)=0 THEN 338
334af%=af%+1:an%=an%-1:h%=FNaf:IFah% AND NOT e% AND af%>=ad% h%=4
335IF(h%<>0)=0 THEN 337
336ae%=FALSE:dg%=TRUE:IFah% PROCfp
337GOTO 333
338ENDPROC
339DEF PROCfq
340LOCALx,y,dir%,er%,es%,bx,by:x=b:y=c:dir%=aj%:er%=q%:es%=e%:bx=ao:by=ac:IF NOT e% e%=TRUE:ao=d:ac=156
341et%=0:REPEAT:et%=et%+1:eu%=FNaf:UNTIL eu%<>0:fr=b:fs=c:ft%=FNap:b=x:c=y:aj%=dir%:q%=er%:e%=es%:ao=bx:ac=by:ENDPROC
342DEF PROCfk
343LOCALcl$,au%,ab%,cm$,bw$:IFah% THEN PROCfu:ENDPROC
344cm$="FROZEN":IFae% cm$="LIVE"
345IFh%<>0 cm$="RESULT"
346PRINTTAB(0,0);"TIMING LAB ";di%;"  ";cm$;TAB(25,0);"Frame ";af%:PRINTTAB(0,1);"1 Timing  2 Bounce  3 Drop  M Relay"
347IF(h%=0)=0 THEN 350
348PROCfq:au%=eu%:ab%=ft%:cl$="Fire now":IFe% cl$="In flight"
349PROCbox(fr-25,fs-25,50,50,0):PRINTTAB(0,2);"Box marks bug at beam end or breach.":GOTO 351
350au%=h%:ab%=FNap:cl$="Result":PRINTTAB(0,2);"Practice only. Records unchanged."
351IF(au%=1)=0 THEN 353
352bw$="Hit +"+STR$(ab%):GOTO 356
353IF(au%=2)=0 THEN 355
354bw$="Miss":GOTO 356
355IFau%=3 THEN bw$="Breach"
356IFh%=0 bw$=bw$+" in "+STR$(et%*20)+" ms"
357PRINTTAB(0,3);cl$;"   ";bw$:IF(h%<>0)=0 THEN 364
358IF(h%=1)=0 THEN 360
359PRINTTAB(0,4);"Base ";p%*25;"   Drop +";q%;"   R retry":GOTO 363
360IF(h%=2)=0 THEN 362
361PRINTTAB(0,4);"Retry. Line up with V or wait.":GOTO 363
362IFh%=3 THEN PRINTTAB(0,4);"Too late. Try an earlier frame."
363GOTO 369
364IF(e%)=0 THEN 366
365PRINTTAB(0,4);"N single step or P to watch it fly.":GOTO 369
366IF(c<330)=0 THEN 368
367PRINTTAB(0,4);"Last pass! Hit before the next drop.":GOTO 369
368PRINTTAB(0,4);"Z/X aim for V. Space starts the beam."
369PRINTTAB(0,29);"N step  J +10  P run/pause  R retry":PRINTTAB(0,30);"Z/X aim   Space fire   T new game   Q":ENDPROC
370DEF FNev(bd%)
371IFbd%=1 THEN ="Hit"
372IFbd%=2 THEN ="Miss"
373IFbd%=3 THEN ="Breach"
374IFbd%=4 THEN ="Time up"
375=""
376DEF PROCfv
377LOCALx%,cn%:GCOL 0,1:PROCbox(48,842,1184,13,0):x%=1180*(ad%-af%) DIV ad%:GCOL 0,1:PROCbox(50,844,x%,9,1):cn%=cr%(n%)
378IF(ax%>0 AND cn%>=0)=0 THEN 380
379x%=1230-1180*cn% DIV ad%:GCOL 0,1:PROCbox(x%-2,837,4,23,1):PRINTTAB(27,2);"Best at ";cn%
380ENDPROC
381DEF PROCfu
382LOCALo$,i%,dk$:IF(h%<>0 AND n%=6)=0 THEN 391
383CLS:PRINTTAB(1,1);"RELAY RESULTS";TAB(24,1);"Hits ";dj%;"/6":PRINTTAB(1,4);"Leg    Fired at    Result     Points"
384FOR i%=1 TO 6:dk$="-":IFay%(i%)>=0 dk$=STR$(ay%(i%))
385PRINTTAB(2,4+i%*2);i%;TAB(10,4+i%*2);dk$;TAB(20,4+i%*2);FNev(cq%(i%));TAB(32,4+i%*2);bl%(i%):NEXT
386PRINTTAB(1,19);"Total ";bu%;TAB(20,19);"Best ";ax%:IFep% PRINTTAB(1,21);"New personal best this session!"
387IF(ax%>0)=0 THEN 389
388PRINTTAB(1,24);"Ticks show hits from your best run.":GOTO 390
389PRINTTAB(1,24);"Try a different launch frame."
390PRINTTAB(1,26);"R retry all six   M solo practice":PRINTTAB(1,28);"T new game   Q quit":ENDPROC
391o$="PAUSED":IFae% o$="LIVE"
392IFh%<>0 o$="RESULT"
393PRINTTAB(0,0);"RELAY ";n%;"/6  ";o$;TAB(24,0);"Frame ";af%
394PRINTTAB(0,1);"Total ";bu%;TAB(14,1);"Best ";ax%;TAB(28,1);"Hits ";dj%:IF(h%<>0)=0 THEN 399
395PRINTTAB(0,2);FNev(h%);" +";bl%(n%);"  Streak ";bv%:IF(h%=1)=0 THEN 397
396PRINTTAB(0,3);"Base ";p%*25;" Drop +";q%;" Run +";FNbc(s%):GOTO 398
397PRINTTAB(0,3);"Fire before zero. Aim for the V."
398PRINTTAB(0,4);"Return for the next leg":GOTO 405
399IF(e%)=0 THEN 401
400PRINTTAB(0,2);"Fired at frame ";ay%(n%):PRINTTAB(0,3);"P watch or J skip ten frames":GOTO 404
401PRINTTAB(0,2);"Frames left to fire ";ad%-af%:PROCfv:IF(n%>3)=0 THEN 403
402PRINTTAB(0,3);"Mirrored! Z/X aim for V. Space fires.":GOTO 404
403PRINTTAB(0,3);"Z/X aim for V. Fire before zero."
404PRINTTAB(0,4);"Hit value ";FNap;"  Streak ";bv%
405PRINTTAB(0,29);"P run/pause  N step  J +10  Space fire":PRINTTAB(0,30);"R restart   M solo   T new game   Q":ENDPROC
406DEF PROCbox(x%,y%,w%,h%,fill%)
407MOVEx%,y%:IFfill% MOVEx%+w%,y%:PLOT85,x%,y%+h%:PLOT85,x%+w%,y%+h%:ENDPROC
408DRAWx%+w%,y%:DRAWx%+w%,y%+h%:DRAWx%,y%+h%:DRAWx%,y%:ENDPROC
