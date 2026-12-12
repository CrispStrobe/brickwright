1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALc$:PROCcr:PROCcs:REPEAT:PROCct:REPEAT:c$=INKEY$(10):UNTIL c$<>"":PROCcu(c$):UNTIL bp%:VDU 23,1,1;0;0;0;:ENDPROC
6DEF PROCcu(c$)
7LOCALa%:IF LEN(c$)<>1 ENDPROC
8IF ASC(c$)>=97 AND ASC(c$)<=122 c$=CHR$(ASC(c$)-32)
9IFe%>0 THEN PROCcv(c$):ENDPROC
10IF(c$="L")=0 THEN 12
11e%=1:GOTO 43
12IF(c$="D")=0 THEN 14
13PROCbq:GOTO 43
14IF(c$="Q")=0 THEN 16
15bp%=TRUE:GOTO 43
16IF(c$="H")=0 THEN 18
17PROCaj:GOTO 43
18IF(c$="T")=0 THEN 20
19ay%=NOT ay%:GOTO 43
20IF(c$="B")=0 THEN 22
21PROCag:ai%=NOT ai%:GOTO 43
22IF(c$="X")=0 THEN 24
23PROCag:GOTO 43
24IF(c$="U")=0 THEN 27
25IFk%>0 THEN PROCag ELSE PROCcw
26GOTO 43
27IF(c$="R")=0 THEN 29
28PROCg(g%):GOTO 43
29IF(c$=" " OR c$=CHR$(13))=0 THEN 37
30IF(k%=1)=0 THEN 32
31PROCbr(1-h%(0)):GOTO 36
32IF(k%=2)=0 THEN 34
33k%=3:GOTO 36
34IF(k%=3)=0 THEN 36
35a%=ak%:PROCag:PROCbs(a%)
36GOTO 43
37IF(c$="1" OR c$=CHR$(136))=0 THEN 39
38PROCbr(0):GOTO 43
39IF(c$="2" OR c$=CHR$(137))=0 THEN 41
40PROCbr(1):GOTO 43
41a%=INSTR("0FCG",c$)-1:IF(a%>=0 AND l%<2)=0 THEN 43
42IFai% THEN PROCce(a%) ELSE PROCbs(a%)
43ENDPROC
44DEF PROCag
45k%=0:ak%=-1:bt%=-1:aj$="":bu%=0:bv%=-1:al$="":ENDPROC
46DEF PROCce(a%)
47IFa%<0 OR a%>3 OR l%>=2 OR k%=3 ENDPROC
48PROCag:IF(h%(a%)<>h%(0))=0 THEN 50
49al$="Diese Fracht liegt am anderen Ufer.":ENDPROC
50ak%=a%:k%=1:l%=1:bt%=FNau(FNs,a%):ENDPROC
51DEF PROCbr(p%)
52IFk%<>1 ENDPROC
53IFp%<0 OR p%>1 ENDPROC
54IF(p%=h%(0))=0 THEN 56
55al$="Schon hier. Waehle das andere Ufer.":GOTO 57
56al$="":k%=2
57ENDPROC
58DEF PROCcr
59VDU 23,1,0;0;0;0;:VDU 23,224,0,0,0,0,0,128,192,224:VDU 23,225,0,0,2,3,3,3,3,3:VDU 23,226,0,0,4,12,156,252,252,236
60VDU 23,227,112,120,127,63,31,15,7,3:VDU 23,228,3,63,255,255,255,255,255,255:VDU 23,229,254,255,254,248,240,240,240,224
61VDU 23,230,1,1,1,1,1,0,0,0:VDU 23,231,240,176,152,128,192,0,0,0:VDU 23,232,224,96,96,96,112,0,0,0
62VDU 23,233,0,0,0,0,0,128,192,96:VDU 23,234,0,0,0,1,1,1,1,1:VDU 23,235,0,168,248,248,216,254,255,240
63VDU 23,236,176,95,63,62,31,15,15,7:VDU 23,237,3,255,207,55,1,195,255,255:VDU 23,238,240,240,240,224,224,224,192,128
64VDU 23,239,1,0,0,0,0,0,0,0:VDU 23,240,254,144,144,144,216,0,0,0:VDU 23,241,0,0,0,0,0,0,0,0
65VDU 23,242,0,128,64,112,57,9,38,119:VDU 23,243,16,56,56,145,105,154,185,90:VDU 23,244,0,1,3,14,60,48,100,238
66VDU 23,245,59,11,25,13,7,3,1,0:VDU 23,246,185,90,187,90,153,90,153,219:VDU 23,247,220,208,152,176,224,192,128,0
67VDU 23,248,0,3,0,0,1,3,0,0:VDU 23,249,126,255,126,219,153,0,0,0:VDU 23,250,0,192,0,0,128,192,0,0
68VDU 23,251,60,126,255,255,255,255,126,60:ENDPROC
69DEF PROCcs
70DIMh%(3),am% 127,az% 127:DIMbw%(15),ba%(15),av%(15),ae%(15):DIMbb%(15):DIMu%(7):ay%=FALSE:ai%=FALSE:bp%=FALSE:g%=0:PROCg(1)
71ENDPROC
72DEF PROCg(aa%)
73IFaa%<1 OR aa%>6 ENDPROC
74IFaa%=6 AND g%<>6 ENDPROC
75g%=aa%:e%=0:bc%=0:IF(aa%<>6)=0 THEN 80
76bd%=0:q%=15:v%=3:ab%=7:IFaa%=2 THEN v%=1:ab%=5
77IFaa%=3 THEN v%=2:ab%=5
78IFaa%=4 THEN q%=10:ab%=6
79IFaa%=5 THEN q%=0:bd%=15
80PROCs(bd%):l%=1:an%=0:j%=0:cg%=FALSE:PROCag:ENDPROC
81DEF FNcx
82=FNcy(FNs)
83DEF FNch
84=(FNs=q%)
85DEF FNs
86=h%(0)+2*h%(1)+4*h%(2)+8*h%(3)
87DEF PROCs(d%)
88LOCALb%:FOR b%=0 TO 3:h%(b%)=d% MOD 2:d%=d% DIV 2:NEXT:ENDPROC
89DEF FNcy(d%)
90=(FNbe(d%)=0)
91DEF FNbe(d%)
92=FNbk(d%,v%)
93DEF FNbk(d%,ao%)
94LOCALf%:IFd% MOD 2=1 d%=15 EOR d%
95f%=0:IF(d% AND 6)=6 f%=f%+1
96IF(d% AND 12)=12 f%=f%+2
97IF(d% AND 10)=10 f%=f%+4
98=f% AND ao%
99DEF FNau(d%,a%)
100LOCALac%:IFd%<0 OR d%>15 OR a%<0 OR a%>3 THEN =-1
101ac%=0:IFa%=1 ac%=2
102IFa%=2 ac%=4
103IFa%=3 ac%=8
104IF(ac%>0)=0 THEN 106
105IF(d% DIV ac%) MOD 2<>d% MOD 2 THEN =-1
106=d% EOR 1 EOR ac%
107DEF FNdl(d%,a%)
108=FNci(d%,a%,v%)
109DEF FNci(d%,a%,ao%)
110LOCALn%:n%=FNau(d%,a%):IFn%<0 =-1
111IF FNbk(n%,ao%)<>0 THEN =-1
112=n%
113DEF PROCbs(a%)
114LOCALb%:IFl%=2 OR l%=3 THEN ENDPROC
115PROCag:l%=0:IFa%<0 OR a%>3 THEN ENDPROC
116IF(a%>0)=0 THEN 118
117IFh%(a%)<>h%(0) THEN ENDPROC
118IF(j%=128)=0 THEN 120
119FOR b%=1 TO 127:am%?(b%-1)=am%?(b%):az%?(b%-1)=az%?(b%):NEXT:j%=127
120am%?(j%)=FNs:az%?(j%)=a%:j%=j%+1:h%(0)=1-h%(0):IFa%>0 THEN h%(a%)=h%(0)
121an%=an%+1:l%=1:IF NOT FNcx THEN l%=2
122PROCap(2):IFl%=2 PROCap(3)
123IF(FNch)=0 THEN 127
124l%=3:IF(NOT cg%)=0 THEN 127
125cg%=TRUE:PROCap(0):IFan%=ab% PROCap(1)
126IFg%<=5 u%(7)=u%(7) OR (2^(g%-1))
127ENDPROC
128DEF PROCcw
129PROCag:IFj%=0 THEN al$="Du bist noch nicht gefahren.":ENDPROC
130j%=j%-1:PROCs(am%?(j%)):an%=an%-1:l%=1:al$="Zurueck am Ufer. Waehle neue Fracht.":ENDPROC
131DEF PROCaj
132PROCap(6):bv%=-1:bu%=0:al$="":IFl%=2 THEN aj$="U nimmt die letzte Fahrt zurueck.":ENDPROC
133IF(FNch)=0 THEN 136
134IFab%=7 THEN aj$="Mit sieben Fahrten geht es am besten." ELSE aj$="Kuerzeste Loesung: "+STR$(ab%)
135ENDPROC
136PROCbl(FNs):bv%=av%(q%):bu%=ae%(q%):aj$="Tipp: "+FNaq(bv%)+", noch "+STR$(bu%)+" bis zum Ziel.":ENDPROC
137DEF PROCbl(d%)
138PROCcj(d%,v%):ENDPROC
139DEF PROCcj(d%,ao%)
140LOCALbm%,bf%,ar%,a%,n%,b%:FOR b%=0 TO 15:ba%(b%)=0:av%(b%)=-1:ae%(b%)=0:bb%(b%)=0:NEXT
141bw%(0)=d%:ba%(d%)=1:bb%(d%)=1:bm%=0:bf%=1
142IF(bm%<bf%)=0 THEN 148
143ar%=bw%(bm%):bm%=bm%+1:FOR a%=0 TO 3:n%=FNci(ar%,a%,ao%):IF(n%>=0)=0 THEN 147
144IF(ba%(n%)=0 AND bf%<16)=0 THEN 146
145ba%(n%)=1:bw%(bf%)=n%:bf%=bf%+1:ae%(n%)=ae%(ar%)+1:av%(n%)=av%(ar%):IFar%=d% av%(n%)=a%
146IFae%(n%)=ae%(ar%)+1 bb%(n%)=bb%(n%)+bb%(ar%)
147NEXT:GOTO 142
148ENDPROC
149DEF FNaq(a%)
150IFa%=0 THEN ="0 allein"
151IFa%=1 THEN ="F Fuchs"
152IFa%=2 THEN ="C Huhn"
153IFa%=3 THEN ="G Korn"
154="kein sicherer Zug"
155DEF FNcz
156LOCALb%,bn%,w$:w$="Zuletzt: ":bn%=j%-7:IFbn%<0 bn%=0
157IFj%=0 THEN =w$+"Hier siehst du deine Fahrten"
158FOR b%=bn% TO j%-1:w$=w$+MID$("0FCG",az%?(b%)+1,1):IFam%?(b%) MOD 2=0 THEN w$=w$+"> " ELSE w$=w$+"< "
159NEXT:=w$
160DEF FNda
161LOCALas%:IFal$<>"" THEN =al$
162IFk%=1 THEN ="1 links / 2 rechts / Leer gegenueber"
163IF(k%=2)=0 THEN 168
164as%=FNbe(bt%):IFas%=0 THEN ="Sicher. Leer losfahren, X Abbruch."
165IFg%=6 THEN ="Gefahr   "+FNaw(as%)+" LEER / X"
166IFas% AND 1 THEN ="Fuchs frisst das Huhn! LEER / X"
167="Huhn frisst das Korn! LEER / X"
168IFk%=3 THEN ="Am Ufer. Leer aussteigen, X Abbruch."
169IFl%=0 THEN ="Waehle Fracht am Ufer des Bauern."
170IF(l%=2)=0 THEN 174
171as%=FNbe(FNs):IFg%=6 THEN ="Unbewacht   "+FNaw(as%)+" U zurueck."
172IFas% AND 1 THEN ="Fuchs und Huhn allein! U zurueck."
173="Huhn und Korn allein! U zurueck."
174IF(l%=3)=0 THEN 178
175IFan%=ab% THEN ="GESCHAFFT! Das war der kuerzeste Weg."
176IFab%<>7 THEN ="GESCHAFFT! Versuche "+STR$(ab%)+" Fahrten."
177="GESCHAFFT! Geht es in sieben Fahrten?"
178IFai% THEN ="Lade die Fracht ein oder waehle 0."
179="Waehle Fracht oder fahre allein."
180DEF FNo(d%,p%)
181LOCALb%,w$:w$="":FOR b%=0 TO 3:IFd% MOD 2=p% w$=w$+MID$("MFCG",b%+1,1)
182d%=d% DIV 2:NEXT:IFw$="" w$="-"
183=w$
184DEF PROCay
185LOCALm%,t%,by$:m%=FNs:t%=m%:by$="Jetzt":IF(k%>0)=0 THEN 187
186t%=bt%:by$="Plan":GOTO 188
187IFj%>0 m%=am%?(j%-1)
188PRINTTAB(0,2);"Vorher   ";FNo(m%,0);TAB(18,2);"M=Bauer";TAB(29,2);FNo(m%,1)
189PRINTTAB(0,3);by$;TAB(9,3);FNo(t%,0);TAB(29,3);FNo(t%,1):ENDPROC
190DEF PROCct
191LOCALb%,x%,y%,ck%,p%:CLS:IFe%>0 THEN PROCdb:ENDPROC
192PRINTTAB(0,0);"RIVERGAME":IF(ai%)=0 THEN 194
193PRINTTAB(11,0);"B Schnellspiel":GOTO 195
194PRINTTAB(11,0);"B Schrittweise"
195PRINTTAB(30,0);"T Verlauf":PRINTTAB(0,1);"L Labor";TAB(8,1);FNbz(g%):PRINTTAB(32,1);"D Bauen":IF(ay%)=0 THEN 197
196PROCay:GOTO 200
197IF(g%=1)=0 THEN 199
198PRINTTAB(0,2);"Fuchs + Huhn und Huhn + Korn brauchen":PRINTTAB(0,3);"den Bauern. Nur eine Fracht pro Fahrt.":GOTO 200
199PRINTTAB(0,2);FNcl:PRINTTAB(0,3);"Ziel   ";FNo(q%,0);TAB(17,3);"M=Bauer";TAB(29,3);FNo(q%,1)
200PRINTTAB(3,5);"UFER 1":PRINTTAB(28,5);"UFER 2":GCOL 0,1:PROCbox(48,256,416,560,0):PROCbox(816,256,416,560,0):GCOL 0,1
201FOR ck%=0 TO 3:PRINTTAB(16,9+ck%*3);"~";TAB(21,10+ck%*3);"~";:NEXT:FOR b%=1 TO 3:IF(b%<>ak%)=0 THEN 205
202x%=256+h%(b%)*768:y%=732-(b%-1)*168:PROCcm(b%,x%,y%):IFb%=1 THEN PRINTTAB(x% DIV 32-2,(1024-y%+64) DIV 32);"F FUCHS"
203IFb%=2 THEN PRINTTAB(x% DIV 32-4,(1024-y%+64) DIV 32);"C HUHN"
204IFb%=3 THEN PRINTTAB(x% DIV 32-3,(1024-y%+64) DIV 32);"G KORN"
205NEXT:p%=h%(0):IFk%=3 p%=1-p%
206x%=548+p%*184:GCOL 0,1:IF(k%>0)=0 THEN 210
207x%=544+p%*192:MOVEx%-144,328:MOVEx%-118,284:PLOT85,x%+118,284:MOVEx%-144,328:MOVEx%+118,284:PLOT85,x%+144,328
208IFak%>0 PROCcm(ak%,x%+54,382)
209x%=x%-88:GOTO 211
210MOVEx%-72,328:MOVEx%-44,288:PLOT85,x%+44,288:MOVEx%-72,328:MOVEx%+44,288:PLOT85,x%+72,328
211GCOL 0,1:VDU 5:MOVEx%-16,424:VDU 251,4:PROCbox(x%-8,344,16,48,1):MOVEx%-40,368:DRAWx%+40,368
212MOVEx%,344:DRAWx%-24,324:MOVEx%,344:DRAWx%+24,324:GCOL 0,1:IF(h%(0)=0)=0 THEN 214
213MOVE568,796:DRAW712,796:DRAW688,820:MOVE712,796:DRAW688,772:GOTO 215
214MOVE712,796:DRAW568,796:DRAW592,820:MOVE568,796:DRAW592,772
215IF(k%=1)=0 THEN 217
216PRINTTAB(0,25);"1 LADEN   ";FNaq(ak%);"   X Abbruch":GOTO 222
217IF(k%=2)=0 THEN 219
218PRINTTAB(0,25);"2 PRUeFEN    ";FNaq(ak%);"   Leer losfahren":GOTO 222
219IF(k%=3)=0 THEN 221
220PRINTTAB(0,25);"3 ANKUNFT   ";FNaq(ak%);"   X Abbruch":GOTO 222
221PRINTTAB(0,25);"Fahrten ";an%;"   Zurueck ";j%;"   Ziel ";ab%
222PRINTTAB(0,26);FNda:IFaj$<>"" THEN PRINTTAB(0,27);aj$
223IF(k%=3)=0 THEN 226
224IFh%(0)=0 THEN PRINTTAB(0,28);"Ufer 1 -> Ufer 2" ELSE PRINTTAB(0,28);"Ufer 2 -> Ufer 1"
225GOTO 227
226PRINTTAB(0,28);"0 Allein  F Fuchs  C Huhn  G Korn"
227PRINTTAB(0,29);"U Zurueck   H Tipp   R Neu   Q Ende":PRINTTAB(0,30);FNcz:ENDPROC
228DEF PROCcm(b%,x%,y%)
229LOCALp%:p%=224+9*(b%-1):VDU 5:MOVEx%-48,y%+48:VDU p%,p%+1,p%+2:MOVEx%-48,y%+16:VDU p%+3,p%+4,p%+5
230MOVEx%-48,y%-16:VDU p%+6,p%+7,p%+8:VDU 4:ENDPROC
231DEF PROCap(cn%)
232IFu%(cn%)<9999 u%(cn%)=u%(cn%)+1
233ENDPROC
234DEF FNbz(aa%)
235IFaa%=1 THEN ="1 Alle hinueber"
236IFaa%=2 THEN ="2 Korn unter Verschluss"
237IFaa%=3 THEN ="3 Zahmer Fuchs"
238IFaa%=4 THEN ="4 Nur F + G ans Ufer 2"
239IFaa%=5 THEN ="5 Alle zurueck"
240IFaa%=6 THEN ="Mein Raetsel "+FNco(bd%,q%,v%)
241=""
242DEF FNcl
243IF(g%=6)=0 THEN 246
244IFv%=0 ="Kein Paar braucht Aufsicht."
245="Huete die Paare   "+FNaw(v%)
246IFg%=2 ="Nur Fuchs + Huhn brauchen Aufsicht."
247IFg%=3 ="Nur Huhn + Korn brauchen Aufsicht."
248="Huete Fuchs + Huhn sowie Huhn + Korn."
249DEF FNdc(f%)
250IFf%=0 THEN ="Sicher. Hier droht keine Gefahr."
251IFf%=1 THEN ="Der Fuchs koennte das Huhn fangen."
252IFf%=2 THEN ="Das Huhn koennte das Korn fressen."
253IFf%=3 THEN ="Beide Paare waeren unbewacht."
254IFf%=4 THEN ="Der Fuchs koennte das Korn verteilen."
255="Unbewacht   "+FNaw(f%)
256=""
257DEF PROCcv(c$)
258LOCALa%,ca%:IFc$="Q" THEN bp%=TRUE:ENDPROC
259IFe%=7 THEN PROCdd(c$):ENDPROC
260IFc$="L" OR c$="X" THEN e%=0:ENDPROC
261IF(e%=1)=0 THEN 267
262IFc$="D" THEN PROCbq:ENDPROC
263IF INSTR("12345",c$)>0 THEN PROCg(VAL(c$)):ENDPROC
264IFc$="T" AND j%>0 e%=2:at%=j%-1
265IFc$="C" AND l%<2 e%=3
266GOTO 286
267IF(e%=2)=0 THEN 272
268IF(c$=CHR$(136) OR c$="1") AND at%>0 at%=at%-1
269IF(c$=CHR$(137) OR c$="2") AND at%+1<j% at%=at%+1
270IFc$=" " e%=1
271GOTO 286
272IF(e%=3)=0 THEN 275
273a%=INSTR("0FCG",c$)-1:IF FNau(FNs,a%)>=0 THEN bc%=a%:e%=4
274GOTO 286
275IF(e%=4)=0 THEN 280
276IF(INSTR("0123",c$)>0 OR ((v% AND 4)<>0 AND INSTR("4567",c$)>0))=0 THEN 279
277ca%=VAL(c$):de%=ca%:PROCap(5):IFca%=FNbe(FNau(FNs,bc%)) PROCap(4)
278e%=5
279GOTO 286
280IF(e%=5)=0 THEN 285
281IFc$="C" e%=3
282IF(c$=" " OR c$=CHR$(13))=0 THEN 284
283e%=0:PROCag:IFai% THEN PROCce(bc%) ELSE PROCbs(bc%)
284GOTO 286
285IFe%=6 THEN PROCdf(c$)
286ENDPROC
287DEF PROCdb
288LOCALb%,m%,a%,t%,f%:IFe%=6 THEN PROCdg:ENDPROC
289IFe%=7 THEN PROCdh:ENDPROC
290PRINTTAB(1,1);"FLUSSLABOR";TAB(15,1);FNbz(g%):PRINTTAB(1,3);FNcl:IF(e%=1)=0 THEN 298
291PRINTTAB(1,5);"Neue Aufgabe starten";TAB(30,5);"Geloest":FOR b%=1 TO 5:PRINTTAB(1,5+b%*2);FNbz(b%)
292IFu%(7) AND (2^(b%-1)) THEN PRINTTAB(32,5+b%*2);"OK"
293NEXT:PRINTTAB(1,16);"D  Raetsel bauen oder laden"
294IFj%>0 THEN PRINTTAB(1,18);"T  Jede Fahrt einzeln ansehen" ELSE PRINTTAB(1,18);"T  Rueckblick ab der ersten Fahrt"
295IFl%<2 THEN PRINTTAB(1,20);"C  Eine Fahrt vorhersagen" ELSE PRINTTAB(1,20);"Fuer Vorhersagen U oder R druecken."
296PRINTTAB(1,23);"Siege ";u%(0);TAB(20,23);"Optimal ";u%(1):PRINTTAB(1,24);"Fahrten ";u%(2);TAB(20,24);"Gefahr ";u%(3)
297PRINTTAB(1,25);"Richtig ";u%(4);"/";u%(5);TAB(20,25);"Tipps ";u%(6):GOTO 312
298m%=FNs:a%=bc%:IF(e%=2)=0 THEN 300
299m%=am%?(at%):a%=az%?(at%):PRINTTAB(1,5);"Rueckblick Fahrt ";an%-j%+at%+1;"/";an%:GOTO 301
300PRINTTAB(1,5);"Was wird dir bei der Fahrt drohen?"
301PRINTTAB(1,7);"M=Bauer";TAB(14,7);"Ufer 1";TAB(28,7);"Ufer 2"
302PRINTTAB(1,9);"Vorher";TAB(14,9);FNo(m%,0);TAB(28,9);FNo(m%,1):IF(e%=3)=0 THEN 305
303PRINTTAB(1,12);"Was nimmt der Bauer mit?":FOR b%=0 TO 3:IF FNau(m%,b%)>=0 PRINTTAB(4,14+b%*2);FNaq(b%)
304NEXT:GOTO 312
305t%=FNau(m%,a%):f%=FNbe(t%):PRINTTAB(1,11);"An Bord     ";FNaq(a%):IF(e%=4)=0 THEN 311
306PRINTTAB(1,14);"Wer geraet ohne den Bauern in Gefahr?":PRINTTAB(4,17);"0  Keine Gefahr":PRINTTAB(4,19);"1  Fuchs + Huhn"
307PRINTTAB(4,21);"2  Huhn + Korn":IF(v% AND 4)=0 THEN 309
308PRINTTAB(4,23);"4  Fuchs + Korn":PRINTTAB(4,25);"Bei mehreren Gefahren addieren.":GOTO 310
309PRINTTAB(4,23);"3  Beide Paare"
310GOTO 312
311PROCdi(m%,t%,f%)
312PRINTTAB(1,29);"L oder X  Zum Boot          Q Ende":ENDPROC
313DEF PROCdi(m%,t%,f%)
314LOCALcb%:PRINTTAB(1,13);"Danach";TAB(14,13);FNo(t%,0);TAB(28,13);FNo(t%,1):IF(e%=5)=0 THEN 316
315IFde%=f% THEN PRINTTAB(1,15);"Richtig!" ELSE PRINTTAB(1,15);"Schau genau hin. Loesung ";f%
316PRINTTAB(1,17);"Ohne Bauer   ";FNo(t%,m% MOD 2):PRINTTAB(1,19);FNdc(f%):IF(f%=0)=0 THEN 321
317PROCbl(m%):cb%=ae%(q%):PROCbl(t%):PRINTTAB(1,21);"Fahrten bis zum Ziel ";cb%;" -> ";ae%(q%):IF(ae%(q%)<cb%)=0 THEN 319
318PRINTTAB(1,23);"Einen Schritt naeher.":GOTO 320
319PRINTTAB(1,23);"Sicherer Umweg. Andere Fracht waehlen?"
320GOTO 324
321IF(g%=6)=0 THEN 323
322PROCbl(m%):PRINTTAB(1,21);"Versuch   ";FNaq(av%(q%)):GOTO 324
323PRINTTAB(1,21);"Versuche es mit dem Huhn."
324IF(e%=2)=0 THEN 326
325PRINTTAB(1,26);"1/2 oder Pfeile  Blaettern   Leer Labor":GOTO 327
326IFai% THEN PRINTTAB(1,26);"Leer  Einladen      C  Neue Prognose" ELSE PRINTTAB(1,26);"Leer  Fahren        C  Neue Prognose"
327ENDPROC
328DEF FNco(dj%,dk%,ao%)
329=RIGHT$("0"+STR$(dj%),2)+RIGHT$("0"+STR$(dk%),2)+STR$(ao%)
330DEF FNaw(ac%)
331LOCALbg$:bg$="":IFac% AND 1 bg$=bg$+"F+C "
332IFac% AND 2 bg$=bg$+"C+G "
333IFac% AND 4 bg$=bg$+"F+G "
334=bg$
335DEF PROCbq
336af%=bd%:z%=q%:ah%=v%:ax%=FALSE:e%=6:PROCcc:ENDPROC
337DEF PROCcc
338LOCALf%:bh%=0:cp%=0:bi$="":f%=FNbk(af%,ah%):IFf%<>0 THEN bi$="Gefahr am Start   "+FNaw(f%):ENDPROC
339f%=FNbk(z%,ah%):IFf%<>0 THEN bi$="Gefahr am Ziel   "+FNaw(f%):ENDPROC
340IFz%=af% THEN bi$="Start und Ziel sind gleich.":ENDPROC
341PROCcj(af%,ah%):IFba%(z%)=0 THEN bi$="Kein Weg. Entferne eine Regel.":ENDPROC
342bh%=ae%(z%):cp%=bb%(z%):ENDPROC
343DEF PROCdf(c$)
344LOCALcd%:IF(c$="T" OR c$=CHR$(138) OR c$=CHR$(139))=0 THEN 346
345ax%=NOT ax%:ENDPROC:GOTO 361
346IF(c$="M" OR c$="F" OR c$="C" OR c$="G")=0 THEN 349
347cd%=2^(INSTR("MFCG",c$)-1):IFax% THEN z%=z% EOR cd% ELSE af%=af% EOR cd%
348GOTO 361
349IF(c$="1" OR c$="2" OR c$="4")=0 THEN 351
350ah%=ah% EOR VAL(c$):GOTO 361
351IF(c$="R")=0 THEN 353
352PROCbq:ENDPROC:GOTO 361
353IF(c$="K")=0 THEN 355
354r$="":e%=7:ENDPROC:GOTO 361
355IF(c$=CHR$(13) OR c$=" ")=0 THEN 360
356IF(bh%>0)=0 THEN 358
357bd%=af%:q%=z%:v%=ah%:ab%=bh%:g%=6:PROCg(6)
358ENDPROC
359GOTO 361
360ENDPROC
361PROCcc:ENDPROC
362DEF PROCdd(c$)
363IF(c$="X" OR c$="L")=0 THEN 365
364e%=6:GOTO 373
365IF(c$=CHR$(8) OR c$=CHR$(127))=0 THEN 368
366IF LEN(r$)>0 r$=LEFT$(r$,LEN(r$)-1)
367GOTO 373
368IF(c$=CHR$(13) OR c$=" ")=0 THEN 372
369IF(FNcq(r$))=0 THEN 371
370af%=VAL(LEFT$(r$,2)):z%=VAL(MID$(r$,3,2)):ah%=VAL(RIGHT$(r$,1)):ax%=FALSE:e%=6:PROCcc
371GOTO 373
372IF LEN(r$)<5 AND INSTR("0123456789",c$)>0 r$=r$+c$
373ENDPROC
374DEF FNcq(bj$)
375LOCALi%:IF LEN(bj$)<>5 =FALSE
376i%=1
377IF(i%<=5)=0 THEN 380
378IF INSTR("0123456789",MID$(bj$,i%,1))=0 =FALSE
379i%=i%+1:GOTO 377
380=VAL(LEFT$(bj$,2))<16 AND VAL(MID$(bj$,3,2))<16 AND VAL(RIGHT$(bj$,1))<8
381DEF PROCdg
382LOCALi%,bo$:PRINTTAB(1,1);"RAeTSELWERKSTATT";TAB(23,1);"Code ";FNco(af%,z%,ah%)
383PRINTTAB(1,3);"T  Zeile    M F C G  Ufer wechseln":PRINTTAB(1,4);"M  Bauer   F  Fuchs   C  Huhn  G  Korn"
384PRINTTAB(13,6);"Ufer 1";TAB(26,6);"Ufer 2":IF NOT ax% THEN PRINTTAB(1,8);">"
385PRINTTAB(3,8);"Start";TAB(13,8);FNo(af%,0);TAB(26,8);FNo(af%,1):IFax% THEN PRINTTAB(1,10);">"
386PRINTTAB(3,10);"Ziel";TAB(13,10);FNo(z%,0);TAB(26,10);FNo(z%,1):PRINTTAB(1,12);"1 2 4  Wer braucht den Bauern?"
387FOR i%=1 TO 3:IFi%=1 bo$="Fuchs + Huhn"
388IFi%=2 bo$="Huhn + Korn"
389IFi%=3 bo$="Fuchs + Korn"
390PRINTTAB(3,13+i%);2^(i%-1);"   ";bo$:IFah% AND (2^(i%-1)) THEN PRINTTAB(27,13+i%);"[X]" ELSE PRINTTAB(27,13+i%);"[ ]"
391NEXT:IF(bh%>0)=0 THEN 394
392PRINTTAB(1,19);"Kuerzeste Loesung: ";bh%:PRINTTAB(1,20);"Kuerzeste Wege   ";cp%
393PRINTTAB(1,23);"Enter  Spielen und Fahrt ersetzen":GOTO 395
394PRINTTAB(1,19);bi$:PRINTTAB(1,23);"Aendere ein Ufer oder eine Regel."
395PRINTTAB(1,25);"K  Code laden    R  Entwurf zurueck":PRINTTAB(1,27);"Gib die fuenf Ziffern weiter."
396PRINTTAB(1,29);"X  Abbrechen                   Q Ende":ENDPROC
397DEF PROCdh
398PRINTTAB(1,1);"RAeTSEL LADEN":PRINTTAB(1,5);"Tippe alle fuenf Ziffern mit Nullen."
399PRINTTAB(1,7);"Start 00-15    Ziel 00-15   Regeln 0-7":PRINTTAB(1,9);"1 F+C   2 C+G   4 F+G   Addiere sie."
400PRINTTAB(1,12);"Teste 00155. Wer muss zuerst fahren?":PRINTTAB(1,14);"Teste 00157. Was musst du aendern?"
401PRINTTAB(1,18);"> ";r$;STRING$(5-LEN(r$),"_"):IF(LEN(r$)=5)=0 THEN 403
402IF FNcq(r$) THEN PRINTTAB(1,20);"Enter  Entwurf ansehen" ELSE PRINTTAB(1,20);"Pruefe die Zahlenbereiche oben."
403PRINTTAB(1,25);"Ruecktaste  Letzte Ziffer loeschen":PRINTTAB(1,29);"X  Zum Entwurf                 Q Ende":ENDPROC
404DEF PROCbox(x%,y%,w%,h%,fill%)
405MOVEx%,y%:IFfill% MOVEx%+w%,y%:PLOT85,x%,y%+h%:PLOT85,x%+w%,y%+h%:ENDPROC
406DRAWx%+w%,y%:DRAWx%+w%,y%+h%:DRAWx%,y%+h%:DRAWx%,y%:ENDPROC
