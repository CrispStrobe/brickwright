1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 5:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALg$:DIMa%(511),ab(31,3),bb$(7),ao$(7),ce%(7),op% 15,arg(15):ex=1:ey=1:ez=90:fa%=TRUE:fb%=2
6cc%=FALSE:q%=FALSE:fc%=0:fd%=0:fe%=0:ff$="":ct$="":PROCbk(0):PROCdr:REPEAT:PROCen:g$=FNg:PROCeo(g$):UNTIL cc%
7VDU 23,1,1;0;0;0;:ENDPROC
8DEF PROCdr
9PROCds:ag%=0:w%=0:as%=0:ap%=TRUE:bc%=2:e$="Try GRID. H help":bl$="":ENDPROC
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
33LOCALt%,r%,bn%,aq%,cu$:IF FNdu THEN ="On target! NEXT changes the goal."
34bn%=s:t%=av%-n:r%=aw%-o:aq%=90:IFr%<0 aq%=270
35cu$=FNdv(bn%,aq%,r%):IFr%<>0 bn%=aq%
36IFt%<>0 AND r%<>0 cu$=cu$+"; "
37aq%=0:IFt%<0 aq%=180
38=cu$+FNdv(bn%,aq%,t%)
39DEF PROCeo(g$)
40LOCALcw,cx,cy,cz%,da%,db%,dc%:at%=FALSE:au%=FALSE:IF LEN(g$)>120 e$="120 characters max.":ENDPROC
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
60e$="Done. Z undo":IFq% AND FNdu e$="On target! NEXT"
61IFat% e$="Stopped at edge"
62IFau% e$="512 lines full"
63ENDPROC
64DEF PROCfk
65IFw%=0 e$="Nothing to undo":ENDPROC
66w%=w%-1:i%=w%-16*q%:n=ab(i%,0):o=ab(i%,1):s=ab(i%,2):j%=ab(i%,3)
67ag%=j% MOD 1024:ap%=-(j% DIV 1024 MOD 2):bc%=j% DIV 2048 MOD 4:as%=j% DIV 8192:e$="Undone":ENDPROC
68DEF FNdd(ad$)
69LOCALh%:h%=0
70IF(h%<8)=0 THEN 73
71IFbb$(h%)=ad$ THEN =h%
72h%=h%+1:GOTO 70
73=-1
74DEF PROCfj(d$)
75LOCALad$,j$,u%,h%,i%,ec$,ed$:u%=INSTR(d$," "):j$=LEFT$(d$,u%-1):d$=FNaf(MID$(d$,u%+1)):u%=INSTR(d$+" "," ")
76ad$=LEFT$(d$,u%-1):d$=FNaf(MID$(d$,u%+1)):f%=FALSE:e$="Use a name with 1 to 10 letters."
77IF LEN(ad$)=0 OR LEN(ad$)>10 ENDPROC
78i%=1
79IF(i%<=LEN(ad$))=0 THEN 82
80IF INSTR("ABCDEFGHIJKLMNOPQRSTUVWXYZ",MID$(ad$,i%,1))=0 ENDPROC
81i%=i%+1:GOTO 79
82h%=FNdd(ad$):IF(j$<>"TO")=0 THEN 88
83IFh%<0 OR d$<>"" e$="Use LIST to find a name.":ENDPROC
84f%=TRUE:IF(j$="EDIT")=0 THEN 86
85ct$="TO "+ad$+" "+ao$(h%):e$="Edit with arrows. Enter OK. Down cancel":GOTO 87
86bb$(h%)="":ao$(h%)="":e$="Removed "+ad$
87ENDPROC
88IFd$="" e$="Try TO BOX REPEAT 4 [F N; R 90]":ENDPROC
89IFh%<0 h%=FNdd("")
90IFh%<0 e$="8 saved. Use DROP to free a slot.":ENDPROC
91ec$=bb$(h%):ed$=ao$(h%):bb$(h%)=ad$:ao$(h%)=d$:PROCdz("DO "+ad$+" 1"):IF(NOT f%)=0 THEN 93
92bb$(h%)=ec$:ao$(h%)=ed$:ENDPROC
93e$="Saved. Try DO "+ad$+" 3":ENDPROC
94DEF PROCdz(d$)
95f%=TRUE:go%=FALSE:ee%=576:PROCef(d$,""):ENDPROC
96DEF PROCef(d$,ai$)
97LOCALak%,by$,k,de%,bm%,aj$,eg$,df%,m$,ay%,cg%,dg%:LOCALch$,ci%,eh%:de%=1:dg%=FALSE
98IF(q% AND LEFT$(d$,11)="FOR I=1 TO " AND RIGHT$(d$,5)=":NEXT")=0 THEN 101
99ak%=INSTR(d$,":"):IFak%<13 OR ak%>=LEN(d$)-5 f%=FALSE:e$="Try FOR I=1 TO 3:F I:NEXT":ENDPROC
100d$="REPEAT "+MID$(d$,12,ak%-12)+" ["+MID$(d$,ak%+1,LEN(d$)-ak%-5)+"]":dg%=TRUE
101IF LEN(d$)>120 THEN f%=FALSE:e$="Command too long (120 characters).":ENDPROC
102IF(LEFT$(d$,7)="REPEAT ")=0 THEN 108
103d$=FNaf(MID$(d$,8)):ak%=INSTR(d$,"["):IFak%<2 OR RIGHT$(d$,1)<>"]" THEN f%=FALSE:e$="Use REPEAT 4 [F 140; L 90]":ENDPROC
104by$=FNaf(LEFT$(d$,ak%-1)):IFby$="N" by$=ai$
105k=0:IF FNaz(by$) k=VAL(by$)
106IFk<1 OR k>36 OR k<>INT(k) THEN f%=FALSE:e$="Repeat count must be 1 to 36.":ENDPROC
107de%=k:d$=FNaf(MID$(d$,ak%+1,LEN(d$)-ak%-1))
108IF INSTR(d$,"[") OR INSTR(d$,"]") THEN f%=FALSE:e$="Use one repeat block, without nesting.":ENDPROC
109IF LEN(d$)=0 THEN f%=FALSE:e$="Put a drawing command in the brackets.":ENDPROC
110eg$=d$:bm%=0
111IF(bm%<de% AND f%)=0 THEN 134
112bm%=bm%+1:df%=0:d$=eg$:IFdg% aj$=STR$(bm%)
113ch$="Y":eh%=go%:IF(LEFT$(d$,3)="IF ")=0 THEN 117
114ci%=INSTR(d$," THEN "):ch$="":IFci%>=7 ch$=FNfm(MID$(d$,4,ci%-4),ai$,aj$)
115IFch$="" f%=FALSE:e$="Try IF 2+2=4 THEN F 3":ENDPROC
116d$=MID$(d$,ci%+6):IFch$="N" go%=FALSE
117ay%=1
118IF(ay%<>0 AND f%)=0 THEN 128
119ay%=INSTR(d$,";"):IF(q%)=0 THEN 121
120cg%=INSTR(d$,":"):IFcg%>0 AND (ay%=0 OR cg%<ay%) ay%=cg%
121m$=d$:IF(ay%>0)=0 THEN 123
122m$=LEFT$(d$,ay%-1):d$=MID$(d$,ay%+1):IF FNaf(d$)="" f%=FALSE:e$="Add a command after the separator.":ENDPROC
123df%=df%+1:IFdf%>16 f%=FALSE:e$="Use at most 16 commands in a line.":ENDPROC
124m$=FNaf(m$):IF(LEFT$(m$,3)="DO ")=0 THEN 126
125PROCfn(FNaf(MID$(m$,4)),ai$,aj$):GOTO 127
126PROCfo(m$,ai$,aj$)
127GOTO 118
128IF(f% AND de%>1 AND NOT dg% AND INSTR(eg$,"DO ")=0)=0 THEN 133
129ee%=ee%-(de%-1)*df%:IFee%<0 f%=FALSE:e$="576 moves max."
130IF(go% AND f%)=0 THEN 132
131FOR rep%=2 TO de%:FOR step%=0 TO df%-1:PROCdo(op%?step%,arg(step%)):NEXT:NEXT
132bm%=de%
133go%=eh%:GOTO 111
134ENDPROC
135DEF PROCfn(d$,ai$,aj$)
136LOCALu%,ad$,h%,ae$:u%=INSTR(d$+" "," "):ad$=LEFT$(d$,u%-1):h%=FNdd(ad$)
137IFh%<0 f%=FALSE:e$="Unknown recipe. Try LIST.":ENDPROC
138IFce%(h%) f%=FALSE:e$="A recipe cannot call itself.":ENDPROC
139ae$=FNaf(MID$(d$,u%+1)):IFae$="" ae$="1"
140ae$=FNcj(ae$,ai$,aj$):IF NOT FNaz(ae$) f%=FALSE:e$="Try DO BOX 3.":ENDPROC
141IF(!4 AND &FFFF)-(!2 AND &FFFF)<1100 f%=FALSE:e$="Recipe too deep":ENDPROC
142ce%(h%)=TRUE:PROCef(ao$(h%),ae$):ce%(h%)=FALSE:ENDPROC
143DEF FNcj(d$,ai$,aj$)
144LOCALbd$,op$,c$,u%,am%,ck,ba,k:IF FNaz(d$) THEN =d$
145IFd$="" THEN =""
146ck=0:ba=0:am%=1:op$="+":u%=1
147IF(u%<=LEN(d$)+1)=0 THEN 162
148c$=MID$(d$+"+",u%,1):IF(INSTR("+-*",c$)>0)=0 THEN 161
149IF(u%=1)=0 THEN 152
150IFc$="*" THEN =""
151GOTO 160
152bd$=FNaf(MID$(d$,am%,u%-am%)):IFbd$="N" bd$=ai$
153IFbd$="I" bd$=aj$
154IF NOT FNaz(bd$) THEN =""
155k=VAL(bd$):IF ABS(k)>10000 THEN =""
156IF(op$="*")=0 THEN 158
157ba=ba*k:GOTO 159
158ck=ck+ba:ba=k:IFop$="-" ba=-ba
159IF ABS(ba)>10000 OR ABS(ck)>10000 THEN =""
160op$=c$:am%=u%+1
161u%=u%+1:GOTO 147
162=STR$(ck+ba)
163DEF FNfm(dh$,ai$,aj$)
164LOCALu%,a$,b$:u%=INSTR(dh$,"="):IFu%<2 THEN =""
165a$=FNcj(FNaf(LEFT$(dh$,u%-1)),ai$,aj$):b$=FNcj(FNaf(MID$(dh$,u%+1)),ai$,aj$):IF NOT FNaz(a$) OR NOT FNaz(b$) THEN =""
166IF VAL(a$)=VAL(b$) THEN ="Y"
167="N"
168DEF PROCfo(m$,ai$,aj$)
169LOCALcl%,j$,ac$,v%,k,di%:di%=(q% AND LEFT$(m$,4)="PROC"):IFdi% m$=FNfp(m$)
170cl%=INSTR(m$," "):j$=m$:ac$="":IFcl%>0 j$=LEFT$(m$,cl%-1):ac$=FNaf(MID$(m$,cl%+1))
171v%=0:k=0:IF(INSTR(j$,"|")=0)=0 THEN 176
172IF INSTR("|F|FD|FORWARD|B|BK|BACK|","|"+j$+"|") v%=1
173IF INSTR("|L|LT|LEFT|R|RT|RIGHT|","|"+j$+"|") v%=2
174IF INSTR("|U|PU|PENUP|","|"+j$+"|") v%=3
175IF INSTR("|D|PD|PENDOWN|","|"+j$+"|") v%=4
176IFj$="I" OR j$="INK" v%=5
177IFj$="HOME" v%=6
178IFj$="SPIRAL" v%=7
179IFq% AND j$="LINE" AND ac$="" v%=8
180IF(q% AND j$="PAINT")=0 THEN 186
181v%=8:IF LEN(ac$)=3 AND LEFT$(ac$,1)=CHR$(34) AND RIGHT$(ac$,1)=CHR$(34) ac$=MID$(ac$,2,1)
182IF(LEN(ac$)<>1 OR ac$=CHR$(34))=0 THEN 184
183f%=FALSE:e$="PAINT needs one symbol. Try PAINT X.":GOTO 185
184k=ASC(ac$)
185ac$=""
186IF(v%=0)=0 THEN 188
187f%=FALSE:e$="Unknown command. H lists the words.":GOTO 198
188IF(v%=1 OR v%=2 OR v%=5)=0 THEN 197
189ac$=FNcj(ac$,ai$,aj$):IF(NOT FNaz(ac$))=0 THEN 191
190f%=FALSE:e$="A movement or ink needs a number.":GOTO 196
191k=VAL(ac$):IF(di%)=0 THEN 193
192k=INT(k):IFk<1 f%=FALSE:e$="Use a positive distance or angle."
193IF ABS(k)>10000 f%=FALSE:e$="Use a number from -10000 to 10000."
194IFv%=5 AND (k<1 OR k>3 OR k<>INT(k)) THEN f%=FALSE:e$="INK 1 white, INK 2 teal, INK 3 amber."
195IFj$="B" OR j$="BK" OR j$="BACK" OR j$="R" OR j$="RT" OR j$="RIGHT" k=-k
196GOTO 198
197IFac$<>"" f%=FALSE:e$="That command takes no number."
198IF(q% AND f%)=0 THEN 202
199IFv%=1 AND k<>INT(k) THEN f%=FALSE:e$="GRID uses whole steps. Try F 3."
200IFv%=2 AND k/45<>INT(k/45) THEN f%=FALSE:e$="GRID turns in multiples of 45 degrees."
201IFv%=7 THEN f%=FALSE:e$="Use FREE for SPIRAL and STAR."
202IF NOT f% ENDPROC
203ee%=ee%-1:IFee%<0 f%=FALSE:e$="Too many moves. Limit 576.":ENDPROC
204op%?(df%-1)=v%:arg(df%-1)=k:IFgo% PROCdo(v%,k)
205ENDPROC
206DEF PROCdo(v%,k)
207IFat% OR au% ENDPROC
208IFv%=1 PROCea(k)
209IFv%=2 PROCeb(k)
210IFv%=3 ap%=FALSE
211IFv%=4 ap%=TRUE
212IFv%=5 bc%=k
213IFv%=6 PROCds
214IFv%=8 as%=k
215IF(v%=7)=0 THEN 220
216i%=0
217IF(i%<32 AND NOT au% AND NOT at%)=0 THEN 220
218PROCea(8+i%*5):IF NOT au% AND NOT at% PROCeb(89)
219i%=i%+1:GOTO 217
220ENDPROC
221DEF FNpt(x,y)
222=x DIV 8+160*(y DIV 4-56)
223DEF PROCea(an)
224LOCALa%:IFap% AND ag%+fd%>=512 au%=TRUE:ENDPROC
225PROCft(an):IF NOT ap% OR (n=bw AND o=bx) ENDPROC
226IF(q%)=0 THEN 228
227a%(511-ag%)=bw+32*bx+1024*as%+131072*(n+32*o+1024*bc%):GOTO 231
228a%=FNpt(bw,bx)+32768*FNpt(n,o):IFbc%=2 a%=a%+&40000000
229IFbc%=3 a%=NOT a%
230a%(ag%)=a%
231ag%=ag%+1:ENDPROC
232DEF PROCft(an)
233LOCALt,r,ah,p:bw=n:bx=o:IF(q%)=0 THEN 243
234t=0:r=0:IFs<90 OR s>270 t=SGN(an)
235IFs>90 AND s<270 t=-SGN(an)
236IFs>0 AND s<180 r=SGN(an)
237IFs>180 r=-SGN(an)
238p=ABS(an):IFt>0 p=FNbe(p,0,30-n)
239IFt<0 p=FNbe(p,0,n-1)
240IFr>0 p=FNbe(p,0,20-o)
241IFr<0 p=FNbe(p,0,o-1)
242n=n+t*p:o=o+r*p:at%=(p<ABS(an)):ENDPROC
243t=an*COS(s*PI/180):r=an*SIN(s*PI/180):IF ABS(t)<0.000000001 THEN t=0
244IF ABS(r)<0.000000001 THEN r=0
245ah=1:IFt>0 THEN p=(1248-n)/t:IFp<ah THEN ah=p
246IFt<0 THEN p=(32-n)/t:IFp<ah THEN ah=p
247IFr>0 THEN p=(928-o)/r:IFp<ah THEN ah=p
248IFr<0 THEN p=(224-o)/r:IFp<ah THEN ah=p
249IFah<0 THEN ah=0
250n=n+t*ah:o=o+r*ah:at%=(ah<1):ENDPROC
251DEF PROCeb(fu)
252s=s+fu:s=s-360*INT(s/360):ENDPROC
253DEF FNaz(d$)
254LOCALi%,dk%,dl%,cm%,ca%:IF LEN(d$)=0 OR LEN(d$)>12 THEN =FALSE
255i%=1:dk%=0:dl%=0:ca%=TRUE:IF LEFT$(d$,1)="-" OR LEFT$(d$,1)="+" THEN i%=2
256IF(i%<=LEN(d$) AND ca%)=0 THEN 263
257cm%=ASC(MID$(d$,i%,1)):IF(cm%=46)=0 THEN 260
258dl%=dl%+1:IFdl%>1 ca%=FALSE
259GOTO 262
260IFcm%<48 OR cm%>57 ca%=FALSE
261dk%=dk%+1
262i%=i%+1:GOTO 256
263=(dk%>0 AND ca%)
264DEF FNaf(d$)
265IF(LEN(d$)>0 AND LEFT$(d$,1)=" ")=0 THEN 267
266d$=MID$(d$,2):GOTO 265
267IF(LEN(d$)>0 AND RIGHT$(d$,1)=" ")=0 THEN 269
268d$=LEFT$(d$,LEN(d$)-1):GOTO 267
269=d$
270DEF FNg
271LOCALd$,z%,k%,a%:d$=ct$:ct$="":z%=LEN(d$):k%=0
272IF(k%<>13)=0 THEN 282
273a%=FNbe(z%-17,0,120):PRINTTAB(0,30);">";LEFT$(MID$(d$,a%+1)+STRING$(19," "),19);
274PRINTTAB(1+z%-a%,30);:VDU 23,1,1;0;0;0;:k%=GET:VDU 23,1,0;0;0;0;:IFk%=139 AND LEN(d$)=0 d$=bl$:z%=LEN(d$)
275IFk%=138 THEN =""
276IFk%=136 AND z%>0 z%=z%-1
277IFk%=137 AND z%<LEN(d$) z%=z%+1
278IF(k%=8 OR k%=127) AND z%>0 d$=LEFT$(d$,z%-1)+MID$(d$,z%+1):z%=z%-1
279IFk%>=97 AND k%<=122 k%=k%-32
280IFk%>=32 AND k%<=126 AND LEN(d$)<121 d$=LEFT$(d$,z%)+CHR$(k%)+MID$(d$,z%+1):z%=z%+1
281GOTO 272
282=d$
283DEF PROCen
284LOCALi%,a%,b%,c%,x%,y%,m%,d%,j%:IF(q%)=0 THEN 288
285VDU 22,4:VDU 23,1,0;0;0;0;:PRINT "GRID  ? route   NEXT    FREE":PRINT "F 3;R 90;F 5   PAINT X    LINE":FOR i%=1 TO 20
286PRINTTAB(1,23-i%);i%;TAB(5,23-i%);STRING$(30,".");:NEXT:PRINTTAB(5,23);"1   5   10   15   20   25   30"
287PRINTTAB(22,25);"Goal ";av%;",";aw%:PRINTTAB(4+av%,23-aw%);"*":GOTO 290
288VDU 22,5,19,1,7,0,0,0,19,2,6,0,0,0,19,3,3,0,0,0:VDU 23,1,0;0;0;0;:PRINT "TURTLE H LIST GRID":PRINT "SQUARE STAR SPIRAL"
289GCOL 0,1:MOVE32,224:DRAW1248,224:DRAW1248,928:DRAW32,928:DRAW32,224
290i%=0
291IF(i%<ag%)=0 THEN 302
292IF(q%)=0 THEN 298
293a%=a%(511-i%):b%=a% DIV 131072 MOD 1024:m%=a% DIV 1024 MOD 128:a%=a% MOD 1024:IF(m%)=0 THEN 296
294d%=SGN(b% MOD 32-a% MOD 32)+32*SGN(b% DIV 32-a% DIV 32):FOR j%=a% TO b%-d% STEP d%
295PRINTTAB(4+j% MOD 32,23-j% DIV 32);CHR$(m%);:NEXT:GOTO 297
296MOVE144+32*(a% MOD 32),272+32*(a% DIV 32):DRAW144+32*(b% MOD 32),272+32*(b% DIV 32)
297GOTO 301
298a%=a%(i%):c%=1:IFa%<0 a%=NOT a%:c%=3
299IFa%>=&40000000 c%=2:a%=a%-&40000000
300b%=a% DIV 32768:a%=a% MOD 32768:GCOL 0,c%:MOVE8*(a% MOD 160),224+4*(a% DIV 160):DRAW8*(b% MOD 160),224+4*(b% DIV 160)
301i%=i%+1:GOTO 291
302x%=n:y%=o:IFq% x%=144+32*n:y%=272+32*o
303GCOL 3,3:FOR i%=-140 TO 140 STEP 140:MOVEx%,y%:DRAWx%+18*COS(RAD(s+i%)),FNbe(y%+18*SIN(RAD(s+i%)),224,944):NEXT
304PRINTTAB(0,25);INT(n);",";INT(o);" @";INT(s);" ";bc%;MID$("^-",1-ap%,1);:IFas% PRINT CHR$(as%);
305PRINTTAB(0,26);ag%;"/";512-fd%;" Z C H LIST Q";:PRINTTAB(0,27);LEFT$(e$,40);:PRINTTAB(0,29);LEFT$(bl$,19);:ENDPROC
306DEF FNbe(k,ek,el)
307IFk<ek THEN =ek
308IFk>el THEN =el
309=k
310DEF FNfp(m$)
311LOCALcb%,bs$,ae$:IFm$="PROCPENUP" THEN ="PENUP"
312IFm$="PROCPENDOWN" THEN ="PENDOWN"
313cb%=INSTR(m$,"("):IFcb%<6 OR RIGHT$(m$,1)<>")" THEN =m$
314bs$=MID$(m$,5,cb%-5):ae$=FNaf(MID$(m$,cb%+1,LEN(m$)-cb%-1))
315IFbs$="CHANGEPAINT" AND LEN(ae$)=3 AND LEFT$(ae$,1)=CHR$(34) AND RIGHT$(ae$,1)=CHR$(34) ="PAINT "+ae$
316IFbs$<>"FORWARD" AND bs$<>"LEFT" AND bs$<>"RIGHT" THEN =m$
317=bs$+" "+ae$
318DEF PROChelp
319VDU 22,4:VDU 23,1,0;0;0;0;:PRINT "F 100;L 90;B 20;R 30    U/D    INK 1-3":PRINT "GRID  ?  NEXT  PAINT X  LINE     FREE"
320PRINT "HOME  STAR  SPIRAL  SQUARE   Z   CLEAR":PRINT "TO BOX REPEAT 4 [F N;R 90]":PRINT "DO BOX 3    EDIT BOX   DROP BOX"
321PRINT "IF 2+2=4 THEN F 2*3":PRINT "GRID: FOR I=1 TO 4:PROCFORWARD(I):NEXT":PRINT "Up recall, Down cancel. Q quit."
322PRINT "Z undo   16 commands on each page":PRINT "512 lines shared. C clears one page.":FOR i%=0 TO 7
323PRINTTAB(0,10+i%*2);i%+1;" ";bb$(i%):PRINT LEFT$(ao$(i%),38):NEXT:i%=GET:cc%=(i%=81 OR i%=113):ENDPROC
