1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 5:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALg$:DIMa%(511),ab(31,3),bb$(7),ao$(7),ce%(7),op% 15,arg(15):ex=1:ey=1:ez=90:fa%=TRUE:fb%=2
6cc%=FALSE:q%=FALSE:fc%=0:fd%=0:fe%=0:ff$="":ct$="":PROCbk(0):PROCdr:REPEAT:PROCen:g$=FNg:PROCeo(g$):UNTIL cc%
7VDU 23,1,1;0;0;0;:ENDPROC
8DEF PROCdr
9PROCds:ag%=0:w%=0:as%=0:ap%=TRUE:bc%=2:e$="GRID testen. H Hilfe":bl$="":ENDPROC
10DEF PROCcp(dt%)
11IF(q%<>dt%)=0 THEN 16
12swaptmp%=ag%:ag%=fd%:fd%=swaptmp%:swaptmp%=w%:w%=fe%:fe%=swaptmp%
13swaptmp=n:n=ex:ex=swaptmp:swaptmp=o:o=ey:ey=swaptmp:swaptmp=s:s=ez:ez=swaptmp
14swaptmp%=ap%:ap%=fa%:fa%=swaptmp%:swaptmp%=bc%:bc%=fb%:fb%=swaptmp%
15swaptmp$=bl$:bl$=ff$:ff$=swaptmp$:swaptmp%=as%:as%=fc%:fc%=swaptmp%:q%=dt%
16IFq% THEN e$="F 3;R 90;F 5" ELSE e$="FREE"
17ENDPROC
18DEF PROCbk(bm%)
19bk%=bm% MOD 5:av%=VAL(MID$("0621300115",1+bk%*2,2)):aw%=VAL(MID$("0415012010",1+bk%*2,2)):ENDPROC
20DEF FNdu
21=(n=av% AND o=aw%)
22DEF PROCds
23IF(q%)=0 THEN 25
24n=1:o=1:s=90:GOTO 26
25n=640:o=576:s=0
26ENDPROC
27DEF FNdv(bn%,aq%,dw%)
28LOCALbo%,cf$:IFdw%=0 THEN =""
29bo%=(aq%-bn%+360) MOD 360:cf$="":IFbo%>0 AND bo%<180 cf$="L "+STR$(bo%)+"; "
30IFbo%>=180 cf$="R "+STR$(360-bo%)+"; "
31=cf$+"F "+STR$(ABS(dw%))
32DEF FNfh
33LOCALt%,r%,bn%,aq%,cu$:IF FNdu THEN ="Im Ziel! NEXT setzt ein neues Ziel."
34bn%=s:t%=av%-n:r%=aw%-o:aq%=90:IFr%<0 aq%=270
35cu$=FNdv(bn%,aq%,r%):IFr%<>0 bn%=aq%
36IFt%<>0 AND r%<>0 cu$=cu$+"; "
37aq%=0:IFt%<0 aq%=180
38=cu$+FNdv(bn%,aq%,t%)
39DEF PROCeo(g$)
40LOCALcw,cx,cy,cz%,da%,db%,dc%:at%=FALSE:au%=FALSE:IF LEN(g$)>120 e$="Max. 120 Zeichen.":ENDPROC
41g$=FNaf(g$):IFg$="" ENDPROC
42IFg$="GRID" PROCcp(TRUE):ENDPROC
43IFg$="FREE" PROCcp(FALSE):ENDPROC
44IFq% AND g$="NEXT" PROCbk(bk%+1):e$="?":ENDPROC
45IFq% AND g$="?" e$=FNfh:ENDPROC
46bl$=g$:IFg$="Q" OR g$="QUIT" cc%=TRUE:ENDPROC
47IFg$="H" OR g$="HELP" OR g$="LIST" PROChelp:ENDPROC
48IF LEFT$(g$,3)="TO " OR LEFT$(g$,5)="EDIT " OR LEFT$(g$,5)="DROP " PROCfj(g$):ENDPROC
49IFg$="Z" OR g$="UNDO" PROCfk:ENDPROC
50IFg$="C" OR g$="CLEAR" PROCdr:ENDPROC
51IFg$="SQUARE" AND q% g$="REPEAT 4 [F 5;R 90]"
52IFg$="SQUARE" g$="REPEAT 4 [F 140;L 90]"
53IFg$="STAR" g$="REPEAT 5 [F 220;R 144]"
54cw=n:cx=o:cy=s:dc%=as%:cz%=ap%:da%=bc%:db%=ag%:go%=TRUE:f%=TRUE:ee%=576:PROCef(g$,"")
55IF NOT f% n=cw:o=cx:s=cy:as%=dc%:ap%=cz%:bc%=da%:ag%=db%:ENDPROC
56IF(n<>cw OR o<>cx OR s<>cy OR ap%<>cz% OR bc%<>da% OR ag%<>db% OR as%<>dc%)=0 THEN 60
57IF(w%=16)=0 THEN 59
58FOR i%=0 TO 14:FOR j%=0 TO 3:ab(i%-16*q%,j%)=ab(i%-16*q%+1,j%):NEXT:NEXT:w%=15
59i%=w%-16*q%:ab(i%,0)=cw:ab(i%,1)=cx:ab(i%,2)=cy:ab(i%,3)=db%+1024*ABS(cz%)+2048*da%+8192*dc%:w%=w%+1
60e$="Fertig. Z zurueck":IFq% AND FNdu e$="Im Ziel! NEXT"
61IFat% e$="Am Rand gestoppt"
62IFau% e$="512 Striche voll"
63ENDPROC
64DEF PROCfk
65IFw%=0 e$="Nichts zurueck":ENDPROC
66w%=w%-1:i%=w%-16*q%:n=ab(i%,0):o=ab(i%,1):s=ab(i%,2):j%=ab(i%,3)
67ag%=j% MOD 1024:ap%=-(j% DIV 1024 MOD 2):bc%=j% DIV 2048 MOD 4:as%=j% DIV 8192:e$="Zurueck":ENDPROC
68DEF FNdd(ad$)
69LOCALh%:h%=0
70IF(h%<8)=0 THEN 73
71IFbb$(h%)=ad$ THEN =h%
72h%=h%+1:GOTO 70
73=-1
74DEF PROCfj(d$)
75LOCALad$,j$,u%,h%,i%,ec$,ed$:u%=INSTR(d$," "):j$=LEFT$(d$,u%-1):d$=FNaf(MID$(d$,u%+1)):u%=INSTR(d$+" "," ")
76ad$=LEFT$(d$,u%-1):d$=FNaf(MID$(d$,u%+1)):f%=FALSE:e$="Namen mit 1 bis 10 Buchstaben nehmen."
77IF LEN(ad$)=0 OR LEN(ad$)>10 ENDPROC
78i%=1
79IF(i%<=LEN(ad$))=0 THEN 82
80IF INSTR("ABCDEFGHIJKLMNOPQRSTUVWXYZ",MID$(ad$,i%,1))=0 ENDPROC
81i%=i%+1:GOTO 79
82h%=FNdd(ad$):IF(j$<>"TO")=0 THEN 88
83IFh%<0 OR d$<>"" e$="LIST zeigt alle Namen.":ENDPROC
84f%=TRUE:IF(j$="EDIT")=0 THEN 86
85ct$="TO "+ad$+" "+ao$(h%):e$="Pfeile. Enter speichert. Ab verwirft.":GOTO 87
86bb$(h%)="":ao$(h%)="":e$="Entfernt "+ad$
87ENDPROC
88IFd$="" e$="Teste TO BOX REPEAT 4 [F N; R 90]":ENDPROC
89IFh%<0 h%=FNdd("")
90IFh%<0 e$="8 belegt. DROP schafft Platz.":ENDPROC
91ec$=bb$(h%):ed$=ao$(h%):bb$(h%)=ad$:ao$(h%)=d$:PROCdz("DO "+ad$+" 1"):IF(NOT f%)=0 THEN 93
92bb$(h%)=ec$:ao$(h%)=ed$:ENDPROC
93e$="Gespeichert. Teste DO "+ad$+" 3":ENDPROC
94DEF PROCdz(d$)
95f%=TRUE:go%=FALSE:ee%=576:PROCef(d$,""):ENDPROC
96DEF PROCef(d$,ai$)
97LOCALak%,by$,k,de%,bm%,aj$,eg$,df%,m$,ay%,cg%,dg%:LOCALch$,ci%,eh%:de%=1:dg%=FALSE
98IF(q% AND LEFT$(d$,11)="FOR I=1 TO " AND RIGHT$(d$,5)=":NEXT")=0 THEN 101
99ak%=INSTR(d$,":"):IFak%<13 OR ak%>=LEN(d$)-5 f%=FALSE:e$="Teste FOR I=1 TO 3:F I:NEXT":ENDPROC
100d$="REPEAT "+MID$(d$,12,ak%-12)+" ["+MID$(d$,ak%+1,LEN(d$)-ak%-5)+"]":dg%=TRUE
101IF LEN(d$)>120 THEN f%=FALSE:e$="Befehl zu lang (max. 120 Zeichen).":ENDPROC
102IF(LEFT$(d$,7)="REPEAT ")=0 THEN 109
103d$=FNaf(MID$(d$,8)):ak%=INSTR(d$,"[")
104IFak%<2 OR RIGHT$(d$,1)<>"]" THEN f%=FALSE:e$="Probiere REPEAT 4 [F 140; L 90]":ENDPROC
105by$=FNaf(LEFT$(d$,ak%-1)):IFby$="N" by$=ai$
106k=0:IF FNaz(by$) k=VAL(by$)
107IFk<1 OR k>36 OR k<>INT(k) THEN f%=FALSE:e$="Wiederhole 1- bis 36-mal.":ENDPROC
108de%=k:d$=FNaf(MID$(d$,ak%+1,LEN(d$)-ak%-1))
109IF INSTR(d$,"[") OR INSTR(d$,"]") THEN f%=FALSE:e$="Nur ein REPEAT, nicht verschachteln.":ENDPROC
110IF LEN(d$)=0 THEN f%=FALSE:e$="Schreibe einen Befehl in die Klammer.":ENDPROC
111eg$=d$:bm%=0
112IF(bm%<de% AND f%)=0 THEN 135
113bm%=bm%+1:df%=0:d$=eg$:IFdg% aj$=STR$(bm%)
114ch$="Y":eh%=go%:IF(LEFT$(d$,3)="IF ")=0 THEN 118
115ci%=INSTR(d$," THEN "):ch$="":IFci%>=7 ch$=FNfm(MID$(d$,4,ci%-4),ai$,aj$)
116IFch$="" f%=FALSE:e$="Teste IF 2+2=4 THEN F 3":ENDPROC
117d$=MID$(d$,ci%+6):IFch$="N" go%=FALSE
118ay%=1
119IF(ay%<>0 AND f%)=0 THEN 129
120ay%=INSTR(d$,";"):IF(q%)=0 THEN 122
121cg%=INSTR(d$,":"):IFcg%>0 AND (ay%=0 OR cg%<ay%) ay%=cg%
122m$=d$:IF(ay%>0)=0 THEN 124
123m$=LEFT$(d$,ay%-1):d$=MID$(d$,ay%+1):IF FNaf(d$)="" f%=FALSE:e$="Nach dem Trennzeichen fehlt ein Befehl.":ENDPROC
124df%=df%+1:IFdf%>16 f%=FALSE:e$="Maximal 16 Befehle pro Zeile.":ENDPROC
125m$=FNaf(m$):IF(LEFT$(m$,3)="DO ")=0 THEN 127
126PROCfn(FNaf(MID$(m$,4)),ai$,aj$):GOTO 128
127PROCfo(m$,ai$,aj$)
128GOTO 119
129IF(f% AND de%>1 AND NOT dg% AND INSTR(eg$,"DO ")=0)=0 THEN 134
130ee%=ee%-(de%-1)*df%:IFee%<0 f%=FALSE:e$="Max. 576 Befehle"
131IF(go% AND f%)=0 THEN 133
132FOR rep%=2 TO de%:FOR step%=0 TO df%-1:PROCdo(op%?step%,arg(step%)):NEXT:NEXT
133bm%=de%
134go%=eh%:GOTO 112
135ENDPROC
136DEF PROCfn(d$,ai$,aj$)
137LOCALu%,ad$,h%,ae$:u%=INSTR(d$+" "," "):ad$=LEFT$(d$,u%-1):h%=FNdd(ad$)
138IFh%<0 f%=FALSE:e$="Unbekannte Figur. LIST zeigt alle.":ENDPROC
139IFce%(h%) f%=FALSE:e$="Kein Aufruf der eigenen Figur.":ENDPROC
140ae$=FNaf(MID$(d$,u%+1)):IFae$="" ae$="1"
141ae$=FNcj(ae$,ai$,aj$):IF NOT FNaz(ae$) f%=FALSE:e$="Teste DO BOX 3.":ENDPROC
142IF(!4 AND &FFFF)-(!2 AND &FFFF)<1100 f%=FALSE:e$="Zu tief verschachtelt":ENDPROC
143ce%(h%)=TRUE:PROCef(ao$(h%),ae$):ce%(h%)=FALSE:ENDPROC
144DEF FNcj(d$,ai$,aj$)
145LOCALbd$,op$,c$,u%,am%,ck,ba,k:IF FNaz(d$) THEN =d$
146IFd$="" THEN =""
147ck=0:ba=0:am%=1:op$="+":u%=1
148IF(u%<=LEN(d$)+1)=0 THEN 163
149c$=MID$(d$+"+",u%,1):IF(INSTR("+-*",c$)>0)=0 THEN 162
150IF(u%=1)=0 THEN 153
151IFc$="*" THEN =""
152GOTO 161
153bd$=FNaf(MID$(d$,am%,u%-am%)):IFbd$="N" bd$=ai$
154IFbd$="I" bd$=aj$
155IF NOT FNaz(bd$) THEN =""
156k=VAL(bd$):IF ABS(k)>10000 THEN =""
157IF(op$="*")=0 THEN 159
158ba=ba*k:GOTO 160
159ck=ck+ba:ba=k:IFop$="-" ba=-ba
160IF ABS(ba)>10000 OR ABS(ck)>10000 THEN =""
161op$=c$:am%=u%+1
162u%=u%+1:GOTO 148
163=STR$(ck+ba)
164DEF FNfm(dh$,ai$,aj$)
165LOCALu%,a$,b$:u%=INSTR(dh$,"="):IFu%<2 THEN =""
166a$=FNcj(FNaf(LEFT$(dh$,u%-1)),ai$,aj$):b$=FNcj(FNaf(MID$(dh$,u%+1)),ai$,aj$):IF NOT FNaz(a$) OR NOT FNaz(b$) THEN =""
167IF VAL(a$)=VAL(b$) THEN ="Y"
168="N"
169DEF PROCfo(m$,ai$,aj$)
170LOCALcl%,j$,ac$,v%,k,di%:di%=(q% AND LEFT$(m$,4)="PROC"):IFdi% m$=FNfp(m$)
171cl%=INSTR(m$," "):j$=m$:ac$="":IFcl%>0 j$=LEFT$(m$,cl%-1):ac$=FNaf(MID$(m$,cl%+1))
172v%=0:k=0:IF(INSTR(j$,"|")=0)=0 THEN 177
173IF INSTR("|F|FD|FORWARD|B|BK|BACK|","|"+j$+"|") v%=1
174IF INSTR("|L|LT|LEFT|R|RT|RIGHT|","|"+j$+"|") v%=2
175IF INSTR("|U|PU|PENUP|","|"+j$+"|") v%=3
176IF INSTR("|D|PD|PENDOWN|","|"+j$+"|") v%=4
177IFj$="I" OR j$="INK" v%=5
178IFj$="HOME" v%=6
179IFj$="SPIRAL" v%=7
180IFq% AND j$="LINE" AND ac$="" v%=8
181IF(q% AND j$="PAINT")=0 THEN 187
182v%=8:IF LEN(ac$)=3 AND LEFT$(ac$,1)=CHR$(34) AND RIGHT$(ac$,1)=CHR$(34) ac$=MID$(ac$,2,1)
183IF(LEN(ac$)<>1 OR ac$=CHR$(34))=0 THEN 185
184f%=FALSE:e$="PAINT braucht ein Zeichen. Etwa PAINT X":GOTO 186
185k=ASC(ac$)
186ac$=""
187IF(v%=0)=0 THEN 189
188f%=FALSE:e$="Unbekannter Befehl. H zeigt die Liste.":GOTO 199
189IF(v%=1 OR v%=2 OR v%=5)=0 THEN 198
190ac$=FNcj(ac$,ai$,aj$):IF(NOT FNaz(ac$))=0 THEN 192
191f%=FALSE:e$="Schritte, Winkel und Farbe als Zahl.":GOTO 197
192k=VAL(ac$):IF(di%)=0 THEN 194
193k=INT(k):IFk<1 f%=FALSE:e$="Nimm eine positive Zahl ab 1."
194IF ABS(k)>10000 f%=FALSE:e$="Zahlen von -10000 bis 10000 erlaubt."
195IFv%=5 AND (k<1 OR k>3 OR k<>INT(k)) THEN f%=FALSE:e$="INK 1 weiss, 2 tuerkis, 3 goldgelb."
196IFj$="B" OR j$="BK" OR j$="BACK" OR j$="R" OR j$="RT" OR j$="RIGHT" k=-k
197GOTO 199
198IFac$<>"" f%=FALSE:e$="Dieser Befehl braucht keine Zahl."
199IF(q% AND f%)=0 THEN 203
200IFv%=1 AND k<>INT(k) THEN f%=FALSE:e$="In GRID nur ganze Schritte, etwa F 3."
201IFv%=2 AND k/45<>INT(k/45) THEN f%=FALSE:e$="In GRID um 45, 90, 135 ... Grad drehen."
202IFv%=7 THEN f%=FALSE:e$="Wechsle fuer SPIRAL und STAR zu FREE."
203IF NOT f% ENDPROC
204ee%=ee%-1:IFee%<0 f%=FALSE:e$="Zu viele Befehle. Maximal 576.":ENDPROC
205op%?(df%-1)=v%:arg(df%-1)=k:IFgo% PROCdo(v%,k)
206ENDPROC
207DEF PROCdo(v%,k)
208IFat% OR au% ENDPROC
209IFv%=1 PROCea(k)
210IFv%=2 PROCeb(k)
211IFv%=3 ap%=FALSE
212IFv%=4 ap%=TRUE
213IFv%=5 bc%=k
214IFv%=6 PROCds
215IFv%=8 as%=k
216IF(v%=7)=0 THEN 221
217i%=0
218IF(i%<32 AND NOT au% AND NOT at%)=0 THEN 221
219PROCea(8+i%*5):IF NOT au% AND NOT at% PROCeb(89)
220i%=i%+1:GOTO 218
221ENDPROC
222DEF FNpt(x,y)
223=x DIV 8+160*(y DIV 4-56)
224DEF PROCea(an)
225LOCALa%:IFap% AND ag%+fd%>=512 au%=TRUE:ENDPROC
226PROCft(an):IF NOT ap% OR (n=bw AND o=bx) ENDPROC
227IF(q%)=0 THEN 229
228a%(511-ag%)=bw+32*bx+1024*as%+131072*(n+32*o+1024*bc%):GOTO 232
229a%=FNpt(bw,bx)+32768*FNpt(n,o):IFbc%=2 a%=a%+&40000000
230IFbc%=3 a%=NOT a%
231a%(ag%)=a%
232ag%=ag%+1:ENDPROC
233DEF PROCft(an)
234LOCALt,r,ah,p:bw=n:bx=o:IF(q%)=0 THEN 244
235t=0:r=0:IFs<90 OR s>270 t=SGN(an)
236IFs>90 AND s<270 t=-SGN(an)
237IFs>0 AND s<180 r=SGN(an)
238IFs>180 r=-SGN(an)
239p=ABS(an):IFt>0 p=FNbe(p,0,30-n)
240IFt<0 p=FNbe(p,0,n-1)
241IFr>0 p=FNbe(p,0,20-o)
242IFr<0 p=FNbe(p,0,o-1)
243n=n+t*p:o=o+r*p:at%=(p<ABS(an)):ENDPROC
244t=an*COS(s*PI/180):r=an*SIN(s*PI/180):IF ABS(t)<0.000000001 THEN t=0
245IF ABS(r)<0.000000001 THEN r=0
246ah=1:IFt>0 THEN p=(1248-n)/t:IFp<ah THEN ah=p
247IFt<0 THEN p=(32-n)/t:IFp<ah THEN ah=p
248IFr>0 THEN p=(928-o)/r:IFp<ah THEN ah=p
249IFr<0 THEN p=(224-o)/r:IFp<ah THEN ah=p
250IFah<0 THEN ah=0
251n=n+t*ah:o=o+r*ah:at%=(ah<1):ENDPROC
252DEF PROCeb(fu)
253s=s+fu:s=s-360*INT(s/360):ENDPROC
254DEF FNaz(d$)
255LOCALi%,dk%,dl%,cm%,ca%:IF LEN(d$)=0 OR LEN(d$)>12 THEN =FALSE
256i%=1:dk%=0:dl%=0:ca%=TRUE:IF LEFT$(d$,1)="-" OR LEFT$(d$,1)="+" THEN i%=2
257IF(i%<=LEN(d$) AND ca%)=0 THEN 264
258cm%=ASC(MID$(d$,i%,1)):IF(cm%=46)=0 THEN 261
259dl%=dl%+1:IFdl%>1 ca%=FALSE
260GOTO 263
261IFcm%<48 OR cm%>57 ca%=FALSE
262dk%=dk%+1
263i%=i%+1:GOTO 257
264=(dk%>0 AND ca%)
265DEF FNaf(d$)
266IF(LEN(d$)>0 AND LEFT$(d$,1)=" ")=0 THEN 268
267d$=MID$(d$,2):GOTO 266
268IF(LEN(d$)>0 AND RIGHT$(d$,1)=" ")=0 THEN 270
269d$=LEFT$(d$,LEN(d$)-1):GOTO 268
270=d$
271DEF FNg
272LOCALd$,z%,k%,a%:d$=ct$:ct$="":z%=LEN(d$):k%=0
273IF(k%<>13)=0 THEN 283
274a%=FNbe(z%-17,0,120):PRINTTAB(0,30);">";LEFT$(MID$(d$,a%+1)+STRING$(19," "),19);
275PRINTTAB(1+z%-a%,30);:VDU 23,1,1;0;0;0;:k%=GET:VDU 23,1,0;0;0;0;:IFk%=139 AND LEN(d$)=0 d$=bl$:z%=LEN(d$)
276IFk%=138 THEN =""
277IFk%=136 AND z%>0 z%=z%-1
278IFk%=137 AND z%<LEN(d$) z%=z%+1
279IF(k%=8 OR k%=127) AND z%>0 d$=LEFT$(d$,z%-1)+MID$(d$,z%+1):z%=z%-1
280IFk%>=97 AND k%<=122 k%=k%-32
281IFk%>=32 AND k%<=126 AND LEN(d$)<121 d$=LEFT$(d$,z%)+CHR$(k%)+MID$(d$,z%+1):z%=z%+1
282GOTO 273
283=d$
284DEF PROCen
285LOCALi%,a%,b%,c%,x%,y%,m%,d%,j%:IF(q%)=0 THEN 289
286VDU 22,4:VDU 23,1,0;0;0;0;:PRINT "GRID  ? Weg   NEXT    FREE":PRINT "F 3;R 90;F 5   PAINT X    LINE":FOR i%=1 TO 20
287PRINTTAB(1,23-i%);i%;TAB(5,23-i%);STRING$(30,".");:NEXT:PRINTTAB(5,23);"1   5   10   15   20   25   30"
288PRINTTAB(22,25);"Ziel ";av%;",";aw%:PRINTTAB(4+av%,23-aw%);"*":GOTO 291
289VDU 22,5,19,1,7,0,0,0,19,2,6,0,0,0,19,3,3,0,0,0:VDU 23,1,0;0;0;0;:PRINT "TURTLE H LIST GRID":PRINT "SQUARE STAR SPIRAL"
290GCOL 0,1:MOVE32,224:DRAW1248,224:DRAW1248,928:DRAW32,928:DRAW32,224
291i%=0
292IF(i%<ag%)=0 THEN 303
293IF(q%)=0 THEN 299
294a%=a%(511-i%):b%=a% DIV 131072 MOD 1024:m%=a% DIV 1024 MOD 128:a%=a% MOD 1024:IF(m%)=0 THEN 297
295d%=SGN(b% MOD 32-a% MOD 32)+32*SGN(b% DIV 32-a% DIV 32):FOR j%=a% TO b%-d% STEP d%
296PRINTTAB(4+j% MOD 32,23-j% DIV 32);CHR$(m%);:NEXT:GOTO 298
297MOVE144+32*(a% MOD 32),272+32*(a% DIV 32):DRAW144+32*(b% MOD 32),272+32*(b% DIV 32)
298GOTO 302
299a%=a%(i%):c%=1:IFa%<0 a%=NOT a%:c%=3
300IFa%>=&40000000 c%=2:a%=a%-&40000000
301b%=a% DIV 32768:a%=a% MOD 32768:GCOL 0,c%:MOVE8*(a% MOD 160),224+4*(a% DIV 160):DRAW8*(b% MOD 160),224+4*(b% DIV 160)
302i%=i%+1:GOTO 292
303x%=n:y%=o:IFq% x%=144+32*n:y%=272+32*o
304GCOL 3,3:FOR i%=-140 TO 140 STEP 140:MOVEx%,y%:DRAWx%+18*COS(RAD(s+i%)),FNbe(y%+18*SIN(RAD(s+i%)),224,944):NEXT
305PRINTTAB(0,25);INT(n);",";INT(o);" @";INT(s);" ";bc%;MID$("^-",1-ap%,1);:IFas% PRINT CHR$(as%);
306PRINTTAB(0,26);ag%;"/";512-fd%;" Z C H LIST Q";:PRINTTAB(0,27);LEFT$(e$,40);:PRINTTAB(0,29);LEFT$(bl$,19);:ENDPROC
307DEF FNbe(k,ek,el)
308IFk<ek THEN =ek
309IFk>el THEN =el
310=k
311DEF FNfp(m$)
312LOCALcb%,bs$,ae$:IFm$="PROCPENUP" THEN ="PENUP"
313IFm$="PROCPENDOWN" THEN ="PENDOWN"
314cb%=INSTR(m$,"("):IFcb%<6 OR RIGHT$(m$,1)<>")" THEN =m$
315bs$=MID$(m$,5,cb%-5):ae$=FNaf(MID$(m$,cb%+1,LEN(m$)-cb%-1))
316IFbs$="CHANGEPAINT" AND LEN(ae$)=3 AND LEFT$(ae$,1)=CHR$(34) AND RIGHT$(ae$,1)=CHR$(34) ="PAINT "+ae$
317IFbs$<>"FORWARD" AND bs$<>"LEFT" AND bs$<>"RIGHT" THEN =m$
318=bs$+" "+ae$
319DEF PROChelp
320VDU 22,4:VDU 23,1,0;0;0;0;:PRINT "F 100;L 90;B 20;R 30    U/D    INK 1-3":PRINT "GRID  ?  NEXT  PAINT X  LINE     FREE"
321PRINT "HOME  STAR  SPIRAL  SQUARE   Z   CLEAR":PRINT "TO BOX REPEAT 4 [F N;R 90]":PRINT "DO BOX 3    EDIT BOX   DROP BOX"
322PRINT "IF 2+2=4 THEN F 2*3":PRINT "GRID: FOR I=1 TO 4:PROCFORWARD(I):NEXT":PRINT "Hoch letzter, Ab Abbruch. Q Ende."
323PRINT "Z zurueck   16 Befehle je Seite":PRINT "512 Linien. C leert eine Seite.":FOR i%=0 TO 7
324PRINTTAB(0,10+i%*2);i%+1;" ";bb$(i%):PRINT LEFT$(ao$(i%),38):NEXT:i%=GET:cc%=(i%=81 OR i%=113):ENDPROC
