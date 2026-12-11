1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 6:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALa$,a,b,c,d,e,g,h,i,j:VDU 23,1,0;0;0;0;:PROCcc:a=1:b=0:c=FALSE:h=TRUE:i=FALSE:REPEAT:IF(h)=0 THEN 19
6PROCcd:REPEAT:a$=GET$:IFa$="q"ORa$="Q" c=TRUE
7IF(a$="l"ORa$="L")=0 THEN 9
8b%(7)=(b%(7)+1)MOD3:PROCcd
9IFa$="d"ORa$="D" o=o+1:PROCcd
10IF(a$="9")=0 THEN 13
11PROCen:a$=bh$:IFa$="" PROCcd
12IFa$="Q" c=TRUE
13IF(a$="0")=0 THEN 15
14PROCaa:IFaa$="" a$="":PROCcd
15UNTIL c OR a$=" "ORINSTR("123456780",a$)>0ANDLEN(a$)=1:IFa$<>" "ANDNOT c a=VAL(a$)
16IFa$=" " a=1
17IFa$="0" a=10
18b=0:h=FALSE
19IF(NOT c)=0 THEN 45
20IF(i)=0 THEN 22
21PROCdu(aj$):GOTO 23
22PROCeo(a,b)
23i=FALSE:PROCbp(0,FALSE):j=0:d=TIME:g=TIME:REPEAT:a$=INKEY$(1):e=j+FNdv(TIME,d):IFa$=CHR$(9) h=TRUE
24IF(a$<>""ANDNOT h)=0 THEN 34
25IF(a=5)=0 THEN 32
26PROCep(a$,e):IF(as)=0 THEN 31
27PROCbp(e,FALSE):REPEAT:a$=GET$:UNTIL a$=" "ORa$=CHR$(9)ORa$="q"ORa$="Q":IFa$=CHR$(9) h=TRUE
28IFa$="q"ORa$="Q" ap=TRUE
29PROCeq:IF NOT h AND NOT ap PROCbp(e,FALSE)
30j=e:d=TIME
31GOTO 33
32PROCdw(a$,e):IF NOT ap AND NOT aq PROCbp(e,FALSE)
33j=e:d=TIME:g=d:GOTO 35
34IF FNdv(TIME,g)>=100 THEN PROCdx(e):g=TIME
35UNTIL aq OR ap OR h:IFap c=TRUE
36IF(aq AND NOT c)=0 THEN 45
37PROCbp(e,TRUE):REPEAT:a$=GET$:UNTIL a$=" "ORa$="r"ORa$="R"ORa$="q"ORa$="Q"ORa$=CHR$(9):IFa$="q"ORa$="Q" c=TRUE
38IFa$=CHR$(9) h=TRUE
39IFa$="r"ORa$="R" i=TRUE
40IF(a$=" ")=0 THEN 45
41IFa=10 h=TRUE
42IFa=3ORa=5ORa=7ORa=8 b=b+1
43IFa=1ORa=2ORa=4 a=a+1
44IFa=6 a=4
45UNTIL c:VDU 23,1,1;0;0;0;:ENDPROC
46DEF PROCeo(a,b)
47LOCALa$,b$,c,d:f=a:IFa=1 a$="asdfjkl;1234567890"
48IFa=2 a$="aA sS dD fF zZ"
49IF(a=3)=0 THEN 54
50IFb MOD 4=0 a$="Heute gehe ich ein wenig weiter."
51IFb MOD 4=1 a$="Sterne spiegeln sich im stillen See."
52IFb MOD 4=2 a$="Meine Finger tippen im Takt."
53IFb MOD 4=3 a$="Schreib eine Zeile und starte sie."
54IF(a=4)=0 THEN 56
55a$="1! 4$ 5% 7& 9( 0)":IFb%(7)=2 a$="1! 4$ 5% 6& 8( 9)"
56IF(a=5)=0 THEN 59
57b$="ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789":a$="":FOR c=1 TO 12:d=RND(LEN(b$)):a$=a$+MID$(b$,d,1)
58b$=LEFT$(b$,d-1)+MID$(b$,d+1):NEXT
59IFa=6 a$="aAAAa"
60IFa=7 a$=FNer
61IF(a=8)=0 THEN 63
62ba=b%(6):bq=FALSE:a$=FNes(ba)
63IFa=10 a$=aa$
64PROCdu(a$):ENDPROC
65DEF PROCdu(a$)
66aj$=a$:cv=FALSE:br=0:cw=0:l=0:au=0:aq=(LEN(a$)=0):ap=FALSE:bs=0:bt=0:w$="":ak=FALSE:as=FALSE:ENDPROC
67DEF PROCep(a$,a)
68IF ASC(a$)<32ORASC(a$)>126 ENDPROC
69IF ASC(a$)>=97ANDASC(a$)<=122 a$=FNal(a$)
70PROCdw(a$,a):as=(NOT aq AND NOT ap):ENDPROC
71DEF PROCeq
72as=FALSE:ak=FALSE:w$="":ENDPROC
73DEF PROCdw(a$,a)
74LOCALb,c,b$:b=l:c=au:b$=MID$(aj$,b+1,1):PROCet(a$):IF(l>b)=0 THEN 76
75bt=a-bs:bs=a
76IFl<>b OR au<>c PROCeu(b$,au<>c)
77ENDPROC
78DEF PROCet(a$)
79IFf<7AND(a$="q"ORa$="Q") ap=TRUE:ENDPROC
80IF ASC(a$)<32ORASC(a$)>126 ENDPROC
81w$=a$:ak=(a$<>MID$(aj$,l+1,1)):IFak au=au+1 ELSE l=l+1
82aq=(l=LEN(aj$)):ENDPROC
83DEF FNdy
84IFl+au=0 THEN =1
85=l/(l+au)
86DEF FNdz(a)
87IFa<1 a=1
88=l*6000/a
89DEF FNdv(a,b)
90LOCALc:c=a-b:IFc<0 c=0
91=c
92DEF FNcg(a)
93=STR$(a DIV 100)+"."+RIGHT$("0"+STR$(a MOD 100),2)+"s"
94DEF FNex
95IFl=0 THEN =0
96=INT(bs/l+0.5)
97DEF FNcz
98IFb%(7)=1 THEN ="US QWERTY"
99IFb%(7)=2 THEN ="DE QWERTZ"
100="UK QWERTY"
101DEF FNal(a$)
102LOCALa,b$:IF LEN(a$)<>1 THEN =""
103IF ASC(a$)>=97ANDASC(a$)<=122 THEN =CHR$(ASC(a$)-32)
104b$="!"+CHR$(34)+" $%^&*()":IFb%(7)=1 b$="!@#$%^&*()"
105IF(b%(7)=2)=0 THEN 107
106b$="!"+CHR$(34)+" $%&/()=":IFa$=";" THEN =","
107IFa$=" " THEN =" "
108a=INSTR(b$,a$):IFa>0 THEN =MID$("1234567890",a,1)
109=a$
110DEF FNdb(a$)
111IF LEN(a$)<>1 THEN =FALSE
112IF ASC(a$)>=65ANDASC(a$)<=90 THEN =TRUE
113IF ASC(a$)>=97ANDASC(a$)<=122 THEN =FALSE
114=(FNal(a$)<>a$)
115DEF FNez(a$)
116IF(f=6)=0 THEN 121
117IFl=0 THEN ="Caps Lock aus. Tippe ein kleines a."
118IFl=1 THEN ="Caps Lock an. Tippe dreimal A."
119IFl=4 THEN ="Caps Lock aus. Tippe ein kleines a."
120="Tippe weiter A, ohne Shift zu halten."
121IFa$=" " THEN ="Zwischen den Gruppen Leertaste tippen."
122IF(f=5)=0 THEN 125
123IFas THEN ="Lies das Ergebnis. Dann Leertaste."
124="Finde die Taste. Gross oder klein."
125IF FNdb(a$) THEN ="Halte Shift und druecke "+FNal(a$)+" dazu."
126IFf>=7 THEN =FNae(a$)
127IFf=2 THEN ="Fuer Kleinbuchstaben Shift loslassen."
128IFf=4 THEN ="Tippe die Ziffer ohne Shift."
129IFf=3 THEN ="Tippe den Satz mit Leerzeichen."
130="Caps Lock aus. Taste in [ ] tippen."
131DEF FNfa(a$)
132IFf=5ANDNOT as THEN ="Erst tippen, dann nachsehen."
133IFw$="" THEN ="[ ] Ziel, ( ) falsche Taste."
134IF(ak)=0 THEN 137
135IF ASC(a$)>=97ANDFNal(a$)=w$ THEN ="Klein tippen. Caps Lock aus?"
136=FNbk(w$)+" getippt. Versuche "+FNbk(a$)
137IFf=5 THEN =w$+" in "+FNcg(bt)
138=FNbk(w$)+" richtig. Weiter mit "+FNbk(a$)
139DEF PROCcd
140LOCALa,b:CLS:PRINTTAB(1,0);"KEYBOARD        L Belegung  ";FNcz:PRINTTAB(1,2);"1  Tasten finden    4  Sonderzeichen"
141PRINTTAB(1,4);"2  Shift halten     5  Auf Zeit":PRINTTAB(1,6);"3  Satz tippen      6  Feststelltaste"
142PRINTTAB(1,8);"7  Mein Training     8  Fingerkurs":PRINTTAB(1,10);"9  Fortschritt       0  Eigener Text"
143PRINTTAB(1,11);"Leer 1   D naechster Tag   Q Ende":w$="":ak=FALSE:f=0:l=0:PROCea("a"):a=FNfb
144PRINTTAB(1,20);"9 dann H Verlauf, F Finger, S Plan":IF(a>0)=0 THEN 146
145PRINTTAB(1,21);"Faellig ";STR$(a);"    7 zum Wiederholen":GOTO 149
146IF(b%(0)=0)=0 THEN 148
147PRINTTAB(1,21);"Shift Lock aus. [ ] Ziel, ( ) Fehler.":GOTO 149
148PRINTTAB(1,21);"Uebungen ";STR$(b%(0));"   Perfekt ";STR$(b%(5))
149b=0:IFb%(435)=o b=b%(439)
150PRINTTAB(1,23);"Ziel ";FNaf(b);"/";STR$(b%(581));TAB(19,23);"Ctrl-I zum Menue":ENDPROC
151DEF PROCbp(a,b)
152LOCALa$,b$,c$,d$:CLS:PRINTTAB(1,0);"KEYBOARD                    ";FNcz:IFf=1 a$="1 / FINDEN"
153IFf=2 a$="2 / SHIFT"
154IFf=3 a$="3 / TIPPEN"
155IFf=4 a$="4 / ZEICHEN"
156IFf=5 a$="5 / TEMPO"
157IFf=6 a$="6 / CAPS"
158IFf=7 a$="7 / TRAINING "+bb$
159IFf=8 a$="8 / FINGER   "+STR$(ba+1)+"/10  "+FNfc(ba)
160IFf=10 a$="0 / ABSCHRIFT   Dein eigener Text"
161PRINTTAB(1,2);a$:b$=MID$(aj$,l+1,1):IFas AND NOT ak b$=w$
162IF NOT b PRINTTAB(1,4);FNez(b$)
163IFb AND f<>8 PRINTTAB(1,4);"Geschafft!"
164IF(b AND f=8)=0 THEN 168
165IF NOT bq PRINTTAB(1,4);"Ziel 95%. Noch einmal!"
166IFbq AND ba=9 PRINTTAB(1,4);"Kurs geschafft!"
167IFbq AND ba<9 PRINTTAB(1,4);"Naechste Uebung frei."
168IF(f=5ANDNOT b)=0 THEN 170
169PRINTTAB(1,6);"Suche   ";b$:PRINTTAB(1,7);"Bisher  ";LEFT$(aj$,l):GOTO 171
170PRINTTAB(1,6);aj$:IF NOT b PRINTTAB(1+l,7);"^"
171PROCdx(a):IFf=5ANDNOT as b$=""
172IFf>=7 THEN PRINTTAB(1,11);"In Folge ";STR$(br);"   Rekord ";STR$(cw)
173PROCea(b$):IF(b)=0 THEN 175
174PRINTTAB(1,21);"Leer weiter   R wiederholen":PRINTTAB(1,23);"Ctrl-I Lektionen    Q Ende":GOTO 178
175c$=FNfa(b$):PRINTTAB(1,21);LEFT$(c$,38):IF(f>=7)=0 THEN 177
176PRINTTAB(1,23);"Ctrl-I Lektionen    Q kannst du tippen":GOTO 178
177PRINTTAB(1,23);"Ctrl-I Lektionen    Q Ende"
178ENDPROC
179DEF PROCdx(a)
180LOCALa$,b$,c$:c$="Richtig "+STR$(l)+"/"+STR$(LEN(aj$))+"   Fehler "+STR$(au)+"   "+STR$(a DIV 100)+"s"
181PRINTTAB(1,9);LEFT$(c$+STRING$(38," "),38):IF(f=5)=0 THEN 184
182a$="--":b$="--":IFl>0 a$=FNcg(bt):b$=FNcg(FNex)
183c$="Zuletzt "+a$+"   Mittel "+b$:GOTO 185
184c$="Treffer "+STR$(INT(FNdy*100+0.5))+"%     "+STR$(INT(FNdz(a)))+" Zeichen/min"
185PRINTTAB(1,10);LEFT$(c$+STRING$(38," "),38):ENDPROC
186DEF PROCea(a$)
187LOCALb$,a,b,c,c$,d$:c$=FNal(a$):d$=FNal(w$):FOR a=0 TO 3:b=2:IFa=0 b$="1234567890-="
188IFa=1 b$="QWERTYUIOP[]"
189IFa=2 b$="ASDFGHJKL;'":b=3
190IFa=3 b$="ZXCVBNM,./":b=6
191IF(b%(7)=2)=0 THEN 196
192IFa=0 b$="1234567890"
193IFa=1 b$="QWERTZUIOP"
194IFa=2 b$="ASDFGHJKL"
195IFa=3 b$="YXCVBNM,.-"
196PRINTTAB(b+1,13+a);:FOR c=1 TO LEN(b$):PRINT MID$(b$,c,1);"  ";:NEXT:IFak PROCmark(b$,d$,b,13+a,"()")
197PROCmark(b$,c$,b,13+a,"[]"):NEXT:PRINTTAB(3,18);"SHIFT    CAPS    LEER     CTRL-I"
198IF FNdb(a$)ANDf<>6ANDf<>5 PRINTTAB(2,18);"[SHIFT]"
199IFf=6AND(l=1ORl=4) PRINTTAB(11,18);"[CAPS]"
200IFak AND d$=" " PRINTTAB(20,18);"(LEER )"
201IFc$=" " PRINTTAB(20,18);"[LEER ]"
202ENDPROC
203DEF PROCmark(a$,b$,a,b,c$)
204LOCALc:c=INSTR(a$,b$):IFb$=""ORc=0 ENDPROC
205a=a+3*(c-1):PRINTTAB(a,b);LEFT$(c$,1);TAB(a+2,b);RIGHT$(c$,1):ENDPROC
206DEF PROCcc
207LOCALa,b:DIMb%(581),bd% 80,q%(6):PROCfd:FOR a=1 TO 8:VDU 23,224+a:FOR b=1 TO 8:VDU 126AND(b+a>8):NEXT:NEXT:o=2
208aw$="fjdk slaghwertyuiopzxcvbnmq1234567890;,.!$%&()-ABCDEFGHIJKLMNOPQRSTUVWXYZ":f=0:ba=0:bq=FALSE:aa$="":cl$="":bj=-1
209ENDPROC
210DEF PROCab(a,b)
211IFb>0ANDb<=99999999-b%(a) b%(a)=b%(a)+b
212ENDPROC
213DEF PROCeu(a$,a)
214LOCALb,c,d:IFf=5ANDASC(a$)>=65ANDASC(a$)<=90 a$=CHR$(ASC(a$)+32)
215b=FNfe(a$):IF(b>0)=0 THEN 217
216PROCff(b,a):PROCfg(FNdi(a$),a,bt)
217IF(a)=0 THEN 221
218PROCab(2,1):IF(b>0)=0 THEN 220
219PROCab(b+1,1):b%(b+3)=b%(b+3)+3:IFb%(b+3)>12 b%(b+3)=12
220cv=TRUE:br=0:ENDPROC
221br=br+1:IFbr>cw cw=br
222PROCab(1,1):c=bt:IFc<0 c=0
223IFc>6000 c=6000
224PROCab(3,c):IF(b>0)=0 THEN 229
225PROCab(b,1):IF(b%(b)=1)=0 THEN 227
226b%(b+2)=c:GOTO 228
227b%(b+2)=(3*b%(b+2)+c+2)DIV4
228IF NOT cv AND b%(b+3)>0 b%(b+3)=b%(b+3)-1
229cv=FALSE:IF NOT aq ENDPROC
230PROCab(0,1):IF(au=0)=0 THEN 233
231PROCab(5,1):IF(bs>0ANDLEN(aj$)>=10)=0 THEN 233
232d=INT(FNdz(bs)):IFd>b%(4) b%(4)=d
233IF(f=8ANDFNdy>=0.95)=0 THEN 235
234b%(6)=(ba+1)MOD10:bq=TRUE
235ENDPROC
236DEF FNfe(a$)
237IF LEN(a$)<>1ORINSTR(aw$,a$)=0 THEN =0
238=8+4*(INSTR(aw$,a$)-1)
239DEF FNbk(a$)
240IFa$=" " THEN ="LEER"
241=a$
242DEF FNcm(a)
243LOCALb,c,d,e:e=FNcn(a):IFe>0ANDe<=o THEN =1200000-e
244b=b%(a):c=b%(a+2):d=b%(a+3):IFd>0 THEN =10000+d*10000+c
245IFb=0 THEN =1500
246IFc>=175 THEN =2000+c
247IFb<3 THEN =500+c
248=c
249DEF PROCef
250LOCALa,b,c,d,e:ag=0:FOR a=1 TO LEN(aw$):b=8+(a-1)*4:IF(b%(b)+b%(b+1)>0)=0 THEN 255
251c=FNcm(b):d=ag:REPEAT:e=FALSE:IF(d>0)=0 THEN 254
252IF(c>FNcm((bd%?(d-1)*4)))=0 THEN 254
253bd%?(d)=bd%?(d-1):d=d-1:e=TRUE
254UNTIL NOT e:bd%?(d)=b DIV 4:ag=ag+1
255NEXT:ENDPROC
256DEF FNeg(a)
257=MID$(aw$,1+(a-8)DIV4,1)
258DEF FNer
259LOCALa,b,c,d,e,a$,b$,c$,d$:b$="    ":FOR b=1 TO 4:q%(b)=-1:NEXT:FOR a=1 TO LEN(aw$):c$=MID$(aw$,a,1):c=8+(a-1)*4:e=FNcm(c)
260IFbj>=0 THEN IF FNdi(c$)=bj e=e+1500000
261IFc$=cl$ e=3000000
262IF(e>q%(4))=0 THEN 267
263b=4
264IF(b>1ANDe>q%(b-1))=0 THEN 266
265q%(b)=q%(b-1):b=b-1:GOTO 264
266q%(b)=e:b$=LEFT$(b$,b-1)+c$+MID$(b$,b,4-b)
267NEXT:d=q%(1):a$=LEFT$(b$,1):bb$="Neue Tasten":IFd>10000 bb$="Uebe "+FNbk(a$)
268IFd>200000 bb$="Wiederhole "+FNbk(a$)
269IFd>=2000ANDd<10000 bb$="Fluessiger mit "+FNbk(a$)
270IFd<1500 bb$="Festige "+FNbk(a$)
271IFbj>=0 bb$=FNeh(bj)
272IFcl$<>"" bb$="Schwerpunkt "+FNbk(a$):cl$=""
273bj=-1:d$="":FOR a=1 TO 16:d$=d$+MID$(b$,VAL(MID$("1213141231423412",a,1)),1):NEXT:=d$
274DEF FNfc(a)
275IFa=0 THEN ="Zeigefinger"
276IFa=1 THEN ="Grundreihe"
277IFa=2 THEN ="Mitte"
278IFa=3 THEN ="Obere Reihe"
279IFa=4 THEN ="Untere Reihe"
280IFa=5 THEN ="Haende wechseln"
281IFa=6 THEN ="Ziffern"
282IFa=7 THEN ="Shift"
283IFa=8 THEN ="Satzzeichen"
284="Abschluss"
285DEF FNes(a)
286IFa=0 THEN ="fj jf ff jj fjfj jfjf"
287IFa=1 THEN ="asdf jkl fdsa lkj fall glas"
288IF(a=2)=0 THEN 292
289IFb%(7)=2 THEN ="fg jh rt zu vb nm gut bunt"
290="fg jh rt yu vb nm gut bunt"
291GOTO 305
292IF(a=3)=0 THEN 296
293IFb%(7)=2 THEN ="qwer tzui op quer wort"
294="qwer tyui op quer wort"
295GOTO 305
296IF(a=4)=0 THEN 300
297IFb%(7)=2 THEN ="yxcv bnm yoga nix box"
298="zxcv bnm yoga nix box"
299GOTO 305
300IFa=5 THEN ="der ball rollt durch das tor"
301IFa=6 THEN ="f4 j7 15 60 28 39 0123456789"
302IFa=7 THEN ="aA fF kK zZ Quiz Jazz Wald"
303IFa=8 THEN ="Halt, stopp. Los! 50% (1-2)"
304="Quiz, 7 mal 6 ergibt 42!"
305DEF FNdi(a$)
306LOCALb$:b$=FNal(a$):IFb$=" " THEN =8
307IF(b%(7)=2)=0 THEN 310
308IFb$="Y" THEN =0
309IFb$="Z" THEN =4
310IF INSTR("1QAZ",b$)>0 THEN =0
311IF INSTR("2WSX",b$)>0 THEN =1
312IF INSTR("3EDC",b$)>0 THEN =2
313IF INSTR("45RTFGVB",b$)>0 THEN =3
314IF INSTR("67YUHJNM",b$)>0 THEN =4
315IF INSTR("8IK,",b$)>0 THEN =5
316IF INSTR("9OL.",b$)>0 THEN =6
317=7
318DEF FNae(a$)
319LOCALa:a=FNdi(a$):IFa=7 THEN ="Rechts klein. Neben L."
320=FNeh(a)+". Zurueck zu "+MID$("ASDFJKL",a+1,1)+"."
321DEF FNeh(a)
322IFa=0 THEN ="Links klein"
323IFa=1 THEN ="Links Ring"
324IFa=2 THEN ="Links Mittel"
325IFa=3 THEN ="Links Zeige"
326IFa=4 THEN ="Rechts Zeige"
327IFa=5 THEN ="Rechts Mittel"
328IFa=6 THEN ="Rechts Ring"
329IFa=7 THEN ="Rechts klein"
330="Daumen"
331DEF FNcn(a)
332=b%(328+(a-8)DIV4)DIV10
333DEF FNfb
334LOCALa,b,c:a=0:FOR b=8 TO 4*LEN(aw$)+4 STEP 4:c=FNcn(b):IFc>0ANDc<=o a=a+1
335NEXT:=a
336DEF PROCff(a,b)
337LOCALc,d,e:c=328+(a-8)DIV4:IF NOT b AND FNcn(a)>o ENDPROC
338d=b%(c)MOD10+1:IFb d=1
339IFd>6 d=6
340e=b%(574+d):b%(c)=(o+e)*10+d:ENDPROC
341DEF PROCfd
342b%(575)=1:b%(576)=3:b%(577)=7:b%(578)=14:b%(579)=30:b%(580)=60:b%(581)=2:ENDPROC
343DEF PROCej(a,b)
344LOCALc,d,e:c=1:d=60:IFa>0ANDa<6 c=q%(a-1)
345IFa<5 d=q%(a+1)
346IFa=6 d=20
347e=q%(a)+b:IFe>=c AND e<=d q%(a)=e
348ENDPROC
349DEF PROCfi
350LOCALa,a$,b,b$:FOR b=0 TO 6:q%(b)=b%(575+b):NEXT:a=0:a$=""
351IF(a$<>CHR$(9))=0 THEN 369
352CLS:PRINTTAB(1,0);"MEIN UeBUNGSPLAN":PRINTTAB(1,2);"Jeder Erfolg fuehrt eine Zeile tiefer."
353PRINTTAB(1,3);"Ein Fehler bringt dich an den Anfang.":FOR b=0 TO 6:IFb=a PRINTTAB(1,5+b);">"
354IF(b<6)=0 THEN 357
355b$=" Tage":IFq%(b)=1 b$=" Tag"
356PRINTTAB(3,5+b);"Stufe ";STR$(b+1);TAB(17,5+b);STR$(q%(b));b$:GOTO 359
357b$=" Uebungen":IFq%(6)=1 b$=" Uebung"
358PRINTTAB(3,11);"Tagesziel";TAB(17,11);STR$(q%(6));b$
359NEXT:PRINTTAB(1,14);"1 bis 60 Tage, aufsteigend sortiert.":PRINTTAB(1,15);"Alte Termine bleiben erhalten."
360PRINTTAB(1,19);"Auf/Ab waehlen. Links/Rechts aendern.":PRINTTAB(1,20);"R Reset  Ctrl-I Abbruch  Enter Sichern"
361a$=FNal(GET$):IFa$=CHR$(138) a=(a+1)MOD7
362IFa$=CHR$(139) a=(a+6)MOD7
363IFa$=CHR$(136) PROCej(a,-1)
364IFa$=CHR$(137) PROCej(a,1)
365IFa$="R" q%(0)=1:q%(1)=3:q%(2)=7:q%(3)=14:q%(4)=30:q%(5)=60:q%(6)=2
366IFa$=CHR$(13) FOR b=0 TO 6:b%(575+b)=q%(b):NEXT:ENDPROC
367IFa$="Q" bh$="Q":ENDPROC
368GOTO 351
369ENDPROC
370DEF PROCfg(a,b,c)
371LOCALd,e:IF(b%(435)<>o)=0 THEN 373
372FOR d=574 TO 440 STEP -1:b%(d)=b%(d-5):NEXT:b%(435)=o:FOR d=436 TO 439:b%(d)=0:NEXT
373e=408+3*a:IF(b)=0 THEN 375
374PROCab(e+1,1):PROCab(437,1):GOTO 378
375IFc<0 c=0
376IFc>6000 c=6000
377PROCab(e,1):PROCab(e+2,c):PROCab(436,1):PROCab(438,c):IFaq PROCab(439,1)
378ENDPROC
379DEF FNco(a)
380LOCALb:b=b%(a)+b%(a+1):IFb=0 THEN =-1
381=INT(100*(b%(a)/b)+0.5)
382DEF FNcp(a)
383LOCALb:IFb%(a+2)=0 THEN =-1
384b=6000*(b%(a)/b%(a+2)):IFb>99999 THEN =99999
385=INT(b)
386DEF FNfj
387LOCALa,b,c,d,e,g,h:d=101:e=100000:h=0:FOR a=0 TO 8:b=408+a*3:c=FNco(b):g=FNcp(b):IFg<0 g=100000
388IFc>=0AND(c<d OR (c=d AND g<e)) THEN h=a:d=c:e=g
389NEXT:=h
390DEF PROCaa
391LOCALa$,a:aa$="":a=FALSE:CLS:PRINTTAB(1,1);"EIGENER TEXT      Bis zu 36 Zeichen"
392PRINTTAB(1,6);"Buchstaben A-Z, Ziffern, Leerzeichen":PRINTTAB(1,7);"Zeichen        ;,.!$%&()-"
393PRINTTAB(1,17);"Ruecktaste loescht ein Zeichen.":PRINTTAB(1,19);"Enter startet. Ctrl-I bricht ab."
394IF(TRUE)=0 THEN 406
395PRINTTAB(1,11);LEFT$(aa$+"_"+STRING$(36," "),37):PRINTTAB(1,14);STRING$(37," ")
396IFa PRINTTAB(1,14);"Nur diese Zeichen. Maximal 36."
397a$=GET$:a=FALSE:IFa$=CHR$(9) aa$="":ENDPROC
398IFa$=CHR$(13)ANDaa$<>"" ENDPROC
399IF(a$=CHR$(8)ORa$=CHR$(127))=0 THEN 402
400IFaa$<>"" aa$=LEFT$(aa$,LEN(aa$)-1)
401GOTO 405
402IF(LEN(aa$)<36ANDINSTR(aw$,a$)>0)=0 THEN 404
403aa$=aa$+a$:GOTO 405
404a=TRUE
405GOTO 394
406ENDPROC
407DEF PROCen
408LOCALa$,a,b,c,d,e,g,h:bh$="":a=0:c=0:PROCef:REPEAT:IFc=0 PROCfk(a)
409IFc=1 PROCfl(e,g)
410IFc=2 PROCfm(d)
411a$=FNal(GET$):h=(a$=CHR$(9)):IF(c>0AND(h OR a$="9"))=0 THEN 413
412c=0:h=FALSE:GOTO 441
413IF(a$="Q" OR a$="7")=0 THEN 415
414bh$=a$:GOTO 441
415IF(a$="S")=0 THEN 417
416PROCfi:GOTO 441
417IF(a$="H")=0 THEN 419
418c=1:g=FNfn:e=0:GOTO 441
419IF(a$="F")=0 THEN 421
420c=2:d=FNfj:GOTO 441
421IF(c=0)=0 THEN 433
422IF(a$="X")=0 THEN 424
423PROCfo:PROCef:a=0
424IF(ag>0)=0 THEN 432
425IFa$="P"ORa$=" " a=9*(a DIV 9+1)
426IFa$=CHR$(138) a=a+1
427IFa$=CHR$(139) a=a-1
428IFa>=ag a=0
429IFa<0 a=ag-1
430IF(a$=CHR$(13))=0 THEN 432
431cl$=FNeg((bd%?(a)*4)):bh$="7"
432GOTO 441
433IF(c=1)=0 THEN 437
434IFa$=CHR$(136)ANDe+1<g e=e+1
435IFa$=CHR$(137)ANDe>0 e=e-1
436GOTO 441
437IF(c=2)=0 THEN 441
438IFa$=CHR$(138) d=(d+1)MOD9
439IFa$=CHR$(139) d=(d+8)MOD9
440IFa$=CHR$(13) bj=d:bh$="7"
441UNTIL h OR bh$<>"":ENDPROC
442DEF PROCfo
443LOCALa$,a:PRINTTAB(1,23);"Alle Daten loeschen? Y ja / N nein":REPEAT:a$=FNal(GET$):UNTIL a$="Y"ORa$="N"ORa$=CHR$(9)
444IFa$<>"Y" ENDPROC
445FOR a=0 TO 574:IFa<>7 b%(a)=0
446NEXT:ENDPROC
447DEF FNfn
448LOCALa:a=0
449IF(a<28)=0 THEN 452
450IFb%(435+5*a)=0 THEN =a
451a=a+1:GOTO 449
452=a
453DEF FNfp(a)
454IFo=a THEN ="Heute"
455IFo=a+1 THEN ="Gestern"
456=STR$(o-a)+" Tage her"
457DEF FNek(a)
458LOCALb:b=FNcp(a):IFb<0 THEN ="--"
459=STR$(b)
460DEF PROCfl(a,b)
461LOCALc,d,e,g,h,i,j,a$:CLS:PRINTTAB(1,0);"VERLAUF    Uebungstage ";STR$(b);"/28":IF(b=0)=0 THEN 463
462PRINTTAB(1,9);"Eine Uebung startet dein Diagramm.":GOTO 471
463j=435+5*a:a$=FNfp(b%(j)):PRINTTAB(1,2);a$;TAB(19,2);"Uebungen ";FNaf(b%(j+4))
464PRINTTAB(1,3);"Treffer ";FNaf(b%(j+1));"   Fehler ";FNaf(b%(j+2)):e=0:FOR c=0 TO b-1:i=FNcp(436+c*5):IFi>e e=i
465NEXT:PRINTTAB(1,5);"Treffer ";STR$(FNco(j+1));"%";TAB(24,5);"Max 100%"
466PRINTTAB(1,10);FNek(j+1);" Zeichen/min";TAB(24,10);"Max ";STR$(e):FOR c=0 TO b-1:d=436+c*5:g=34-c:h=FNco(d):i=FNcp(d)
467PRINTTAB(g,7);:IFh>0 VDU 225+INT((h-1)*8/100)
468PRINTTAB(g,12);:IFi>0 VDU 225+INT((i-1)*8/e)
469NEXT:PRINTTAB(34-a,8);"^";TAB(34-a,13);"^":PRINTTAB(1,15);"Aelter";TAB(31,15);"Neu"
470IFb>1 PRINTTAB(1,17);"Links / Rechts    Tag ansehen"
471PRINTTAB(1,21);"F Finger    7 Ueben    Ctrl-I Zurueck":ENDPROC
472DEF PROCfm(a)
473LOCALb,c,d,e,g:CLS:PRINTTAB(1,0);"FINGER         ";FNcz:PRINTTAB(1,2);"Finger        Treffer      Zeichen/min":FOR b=0 TO 8
474e=4+b:c=408+b*3:d=FNco(c):IFa=b PRINTTAB(0,e);">"
475PRINTTAB(1,e);FNeh(b):IF(d<0)=0 THEN 477
476PRINTTAB(23,e);"--":GOTO 479
477PRINTTAB(15,e);STRING$(d DIV 15,"=");:IFd<95 PRINTTAB(22,e);"!"
478PRINTTAB(23,e);STR$(d);"%"
479PRINTTAB(32,e);FNek(c):NEXT:c=408+3*a:PRINTTAB(1,15);"Treffer ";FNaf(b%(c));"   Fehler ";FNaf(b%(c+1))
480PRINTTAB(1,17);"Auf/Ab waehlen. Enter uebt den Finger.":PRINTTAB(1,19);"! bei weniger als 95% Treffern."
481PRINTTAB(1,21);"H Verlauf   7 Ueben    Ctrl-I Zurueck":ENDPROC
482DEF FNfq(a)
483LOCALb:b=FNcn(a):IFb=0 THEN =""
484IFb<=o THEN ="Jetzt faellig"
485IFb=o+1 THEN ="Morgen faellig"
486="In "+STR$(b-o)+" Tagen"
487DEF PROCfk(a)
488LOCALb,c,d,e,g,a$,b$,h,i:i=a DIV 9:b=b%(1)+b%(2):c=0:IFb>0 c=INT(100*(b%(1)/b)+0.5)
489h=1:IFag>0 h=(ag+8)DIV9
490CLS:PRINTTAB(1,0);"FORTSCHRITT   ";STR$(i+1);"/";STR$(h):IFag>0 PRINTTAB(22,0);FNfq((bd%?(a)*4))
491PRINTTAB(1,2);"Uebungen ";STR$(b%(0));"   Perfekt ";STR$(b%(5))
492PRINTTAB(1,3);"Treffer ";FNaf(b%(1));"   Fehler ";FNaf(b%(2)):PRINTTAB(1,4);"Treffer ";STR$(c);"%   ";STR$(b%(3)DIV100);"s"
493PRINTTAB(1,5);"Fehlerfrei ";FNaf(b%(4));" Zeichen/min":PRINTTAB(1,7);"Taste  Treffer Fehler  Zeit    Uebrig"
494IFag=0 PRINTTAB(1,11);"Starte mit 1 oder dem Training."
495FOR d=0 TO 8:IF(i*9+d<ag)=0 THEN 499
496e=9+d:g=(bd%?(i*9+d)*4):a$=FNbk(FNeg(g)):b$="--":IFb%(g)>0 b$=FNcg(b%(g+2))
497IFi*9+d=a PRINTTAB(0,e);">"
498PRINTTAB(1,e);a$;TAB(8,e);FNaf(b%(g));TAB(16,e);FNaf(b%(g+1)):PRINTTAB(24,e);b$;TAB(34,e);STR$(b%(g+3))
499NEXT:PRINTTAB(1,20);"Uebrig sinkt bei jedem Soforttreffer.":PRINTTAB(1,19);"H Verlauf    F Finger    S Zeitplan"
500IFag>0 PRINTTAB(1,21);"Auf/Ab waehlen. Enter uebt die Taste."
501PRINTTAB(1,22);"7 Ueben P Seite X Loeschen Ctrl-I Menu":ENDPROC
502DEF FNaf(a)
503IFa>999999 THEN =STR$(a DIV 1000)+"k"
504=STR$(a)
