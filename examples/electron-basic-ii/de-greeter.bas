1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALb$:VDU 23,1,0;0;0;0;:COLOUR 1:PROCby:REPEAT:IFe%<0 PROCbz
6IF(NOT k%)=0 THEN 26
7PROCca:b$=FNn("GNSTMFALPDQ"):IF(b$="G")=0 THEN 9
8af%=(af%+1) MOD 3:GOTO 26
9IF(b$="N")=0 THEN 11
10e%=-1:GOTO 26
11IF(b$="A")=0 THEN 13
12ae%=TRUE:e%=-1:GOTO 26
13IF(b$="S")=0 THEN 15
14PROCcb:GOTO 26
15IF(b$="T")=0 THEN 17
16PROCbn:GOTO 26
17IF(b$="M")=0 THEN 19
18PROCq:GOTO 26
19IF(b$="F")=0 THEN 21
20PROCcc:GOTO 26
21IF(b$="L")=0 THEN 23
22PROCcd:GOTO 26
23IF(b$="D")=0 THEN 25
24PROCbo:GOTO 26
25IFb$="P" THEN PROCce
26UNTIL k%:VDU 23,1,1;0;0;0;:ENDPROC
27DEF PROCby
28LOCALi%:DIMr$(7),ad$(7),y%(7),w%(7):DIMan% 31,ay% 1119,o%(7):DIMz% 23,aa% 23,ab% 23,t% 839,az%(3):FOR i%=0 TO 7:PROCbq(i%)
29r$(i%)="":ad$(i%)="":y%(i%)=1:w%(i%)=0:NEXT:e%=-1:p%=0:af%=0:ae%=FALSE:k%=FALSE:q%=0:ao%=0:at%=o%(5) MOD 60:ENDPROC
30DEF FNau(u$)
31IF(LEN(u$)>0 AND LEFT$(u$,1)=" ")=0 THEN 33
32u$=MID$(u$,2):GOTO 31
33IF(LEN(u$)>0 AND RIGHT$(u$,1)=" ")=0 THEN 35
34u$=LEFT$(u$,LEN(u$)-1):GOTO 33
35=u$
36DEF FNav(u$)
37LOCALi%,c%,bh$:bh$="":FOR i%=1 TO LEN(u$):c%=ASC(MID$(u$,i%,1)):IFc%>=97 AND c%<=122 c%=c%-32
38bh$=bh$+CHR$(c%):NEXT:=bh$
39DEF FNcf(s$)
40LOCALi%,aw%,ag%:s$=FNau(s$):IFs$="" OR LEN(s$)>24 =FALSE
41aw%=-1:ag%=-1:FOR i%=0 TO 7:IFr$(i%)="" AND aw%<0 aw%=i%
42IF FNav(r$(i%))=FNav(s$) ag%=i%
43NEXT:IF(ag%<0)=0 THEN 46
44IFaw%<0 =FALSE
45ag%=aw%:r$(ag%)=s$:p%=p%+1
46e%=ag%:af%=0:w%(ag%)=w%(ag%)+1:PROCp(0):IFw%(ag%)>1 PROCp(1)
47=TRUE
48DEF PROCcg(d$)
49d$=FNau(d$):IFe%<0 OR d$="" OR LEN(d$)>34 ENDPROC
50IFd$="-" d$=""
51IFad$(e%)<>d$ AND d$<>"" THEN PROCp(2)
52ad$(e%)=d$:ENDPROC
53DEF PROCch
54IFe%<0 ENDPROC
55PROCbq(e%):r$(e%)="":ad$(e%)="":y%(e%)=1:w%(e%)=0:p%=p%-1:e%=-1:q%=0:ENDPROC
56DEF PROCbz
57LOCALs$,ai%,ap$:q%=0:ai%=FALSE:ap$="":IFae% PROCq
58IF(NOT ai% AND NOT k%)=0 THEN 65
59PROCci(ap$):s$=FNba(24):IF(s$="" AND NOT k%)=0 THEN 62
60ae%=NOT ae%:q%=0:ap$="":IFae% PROCq
61GOTO 64
62IF NOT k% ai%=FNcf(s$)
63IF NOT ai% ap$="Voll. Namen eingeben und F druecken."
64GOTO 58
65IFk% ENDPROC
66IFae% AND w%(e%)=1 PROCbn
67ENDPROC
68DEF PROCci(ap$)
69LOCALi%,bb%:PROCv("Gaestebuch"):PRINTTAB(2,7);"Tippe einen Namen und druecke Enter."
70PRINTTAB(2,8);"Namen und Saetze bleiben im Buch.":PRINTTAB(2,11);"NUR IN DIESER RUNDE":IF(p%=0)=0 THEN 73
71PRINTTAB(2,13);"Lehre mich pro Gast einen Satz.":PRINTTAB(2,15);"Komm mit demselben Namen wieder"
72PRINTTAB(2,16);"und schau, was ich sage.":GOTO 77
73bb%=12:FOR i%=0 TO 7:IF(r$(i%)<>"")=0 THEN 76
74PRINTTAB(2,bb%);r$(i%):IFad$(i%)<>"" PRINTTAB(29,bb%);"gelernt"
75bb%=bb%+1
76NEXT
77PRINTTAB(2,21);ap$:PRINTTAB(2,23);"Dein Name (max. 24 Zeichen)":IF(ae%)=0 THEN 79
78PRINTTAB(2,28);"Nur Enter fuer den schnellen Gruss.":GOTO 80
79PRINTTAB(2,28);"Nur Enter fuer ein Gespraech."
80ENDPROC
81DEF PROCq
82LOCALb$:PROCv("Wie geht es dir heute?"):PRINTTAB(2,8);"Wie fuehlst du dich gerade?":PRINTTAB(2,10);"1   Voller Energie"
83PRINTTAB(2,12);"2   Neugierig":PRINTTAB(2,14);"3   Etwas muede":PRINTTAB(2,16);"0   Frage ueberspringen"
84PRINTTAB(2,20);"Ich antworte nach festen Regeln.":PRINTTAB(2,21);"Mit L aenderst du meine Antworten"
85PRINTTAB(2,22);"fuer jeden Gast und jede Stimmung.":PRINTTAB(2,29);"0-3 waehlen                  Q Ende":b$=FNn("0123Q")
86IF NOT k% q%=VAL(b$)
87ENDPROC
88DEF PROCbn
89LOCALd$:PROCv("Bring mir einen Gruss bei"):PRINTTAB(2,7);"Wenn dieser Name wieder auftaucht...":PRINTTAB(2,9);r$(e%)
90PRINTTAB(2,12);"Was soll ich sagen?":PRINTTAB(2,14);"Etwa   Bereit fuers Abenteuer?":IF(ad$(e%)<>"")=0 THEN 92
91PRINTTAB(2,17);"Bisheriger Gruss":PRINTTAB(2,18);ad$(e%)
92PRINTTAB(2,23);"Neuer Gruss (max. 34 Zeichen)":PRINTTAB(2,28);"Leer lassen zum Behalten. - loescht.":d$=FNba(34)
93IF NOT k% PROCcg(d$)
94ENDPROC
95DEF PROCcb
96LOCALb$:PROCv("Waehle einen Tonfall"):PRINTTAB(2,8);"1   Herzlich   Wie zu Hause"
97PRINTTAB(2,11);"2   Foermlich  Wie am Koenigshof":PRINTTAB(2,14);"3   Verspielt  Die Parade beginnt!"
98PRINTTAB(2,20);"Gilt nur fuer diesen Gast.":PRINTTAB(2,29);"1-3 waehlen                  Q Ende":b$=FNn("123Q")
99IF NOT k% y%(e%)=VAL(b$):af%=0
100ENDPROC
101DEF PROCcc
102LOCALb$:PROCv("Einen Gast vergessen?"):PRINTTAB(2,10);r$(e%):PRINTTAB(2,13);"Die Seite mit Gruss, Regeln,"
103PRINTTAB(2,14);"Tonfall und Besuchszahl loeschen?":PRINTTAB(2,20);"Y vergessen    N behalten    Q Ende":b$=FNn("YNQ")
104IFb$="Y" PROCch
105ENDPROC
106DEF PROCca
107LOCALi%,g$:i%=e%:g$=FNbc(y%(i%)):IF(w%(i%)=1)=0 THEN 109
108PROCv("Neuer Gast"):GOTO 110
109PROCv("Ich kenne dich schon!")
110PRINTTAB(2,7);g$;"   /   Besuch ";w%(i%):PROCcj(r$(i%),y%(i%),af%):IF(ad$(i%)<>"")=0 THEN 112
111PRINTTAB(2,13);ad$(i%):GOTO 113
112PRINTTAB(2,13);"Mit T lerne ich deinen Gruss."
113PRINTTAB(2,16);FNbr(q%):PRINTTAB(2,17);"D  Regeln bauen   ";FNbi(FNaq(q%,w%(i%),y%(i%))):GCOL 0,1:MOVE64,430:DRAW1216,430
114PRINTTAB(2,20);"T  Gruss aendern     N  Naechster Gast":PRINTTAB(2,22);"S  Tonfall         G  Neuer Gruss"
115PRINTTAB(2,24);"M  Stimmung        F  Vergessen":PRINTTAB(2,26);"L  Regeln          P  Vorhersagen"
116PRINTTAB(2,28);"A  Gespraech        Q  Ende":PRINTTAB(2,30);"Beim Schliessen leere ich das Buch.":ENDPROC
117DEF PROCcj(s$,g%,l%)
118IF(g%=1)=0 THEN 125
119PRINTTAB(2,9);"Hallo, ";s$;"!":IF(l% MOD 3=0)=0 THEN 121
120PRINTTAB(2,10);"Am Fenster ist noch ein Platz frei.":GOTO 124
121IF(l% MOD 3=1)=0 THEN 123
122PRINTTAB(2,10);"Wollen wir Tee kochen?":GOTO 124
123IFl% MOD 3=2 THEN PRINTTAB(2,10);"Der letzte Keks ist fuer dich."
124GOTO 138
125IF(g%=2)=0 THEN 132
126PRINTTAB(2,9);"Willkommen, ";s$;".":IF(l% MOD 3=0)=0 THEN 128
127PRINTTAB(2,10);"Eure Kutsche wartet.":GOTO 131
128IF(l% MOD 3=1)=0 THEN 130
129PRINTTAB(2,10);"Der Westturm ist fuer Euch bereit.":GOTO 131
130IFl% MOD 3=2 THEN PRINTTAB(2,10);"Euer Name steht im Hofregister."
131GOTO 138
132IF(g%=3)=0 THEN 138
133PRINTTAB(2,9);"Hoch lebe ";s$;"!":IF(l% MOD 3=0)=0 THEN 135
134PRINTTAB(2,10);"Lasst das Kazoo-Orchester spielen!":GOTO 138
135IF(l% MOD 3=1)=0 THEN 137
136PRINTTAB(2,10);"Hier kommt die Parade der Minibots.":GOTO 138
137IFl% MOD 3=2 THEN PRINTTAB(2,10);"Ein Kommaregen fuer unseren Gast!"
138ENDPROC
139DEF PROCv(ck$)
140LOCALx%:CLS:PRINTTAB(2,1);"G R E E T E R    ";p%;"/8":PRINTTAB(2,4);ck$:ENDPROC
141DEF FNn(ar$)
142LOCALb$:REPEAT:b$=FNav(INKEY$(10)):UNTIL LEN(b$)=1 AND INSTR(ar$,b$)>0:IFb$="Q" k%=TRUE
143=b$
144DEF FNba(cl%)
145LOCALd$,b$,al%,ai%:d$="":al%=0:ai%=FALSE:REPEAT:PRINTTAB(2,25);SPC(37):PRINTTAB(2,25);">";d$;"_":IF(al%>0)=0 THEN 147
146PRINTTAB(2,30);SPC(36):PRINTTAB(2,30);"Per Ruecktaste entfernen: ";al%:GOTO 148
147PRINTTAB(2,30);"Enter bestaetigt. Q und Enter Ende. "
148REPEAT:b$=INKEY$(10):UNTIL b$<>"":IF(ASC(b$)=8 OR ASC(b$)=127)=0 THEN 153
149IF(al%>0)=0 THEN 151
150al%=al%-1:GOTO 152
151IF LEN(d$)>0 d$=LEFT$(d$,LEN(d$)-1)
152GOTO 157
153IF(ASC(b$)=13)=0 THEN 155
154ai%=(al%=0):GOTO 157
155IF(ASC(b$)>=32 AND ASC(b$)<=126)=0 THEN 157
156IF LEN(d$)<cl% THEN d$=d$+b$ ELSE al%=al%+1
157UNTIL ai%:d$=FNau(d$):IF FNav(d$)="Q" k%=TRUE
158=d$
159DEF PROCbq(bj%)
160LOCALa%,f%:FOR a%=0 TO 3:f%=bj%*4+a%:an%?(f%)=a%:$(ay%+35*(f%))="":NEXT:FOR f%=bj%*3 TO bj%*3+2
161z%?(f%)=4:aa%?(f%)=0:ab%?(f%)=0:$(t%+35*(f%))="":NEXT:ENDPROC
162DEF PROCp(f%)
163IFo%(f%)<9999 o%(f%)=o%(f%)+1
164ENDPROC
165DEF FNaj(a%)
166IFa%=1 THEN ="Munter"
167IFa%=2 THEN ="Neugierig"
168IFa%=3 THEN ="Muede"
169="Keine Angabe"
170DEF FNbd(l%)
171IFl%=1 THEN ="1 Musik"
172IFl%=2 THEN ="2 Experiment"
173IFl%=3 THEN ="3 Ruhe"
174IFl%=4 THEN ="T Eigene Antwort"
175="0 Neuer Besuch"
176DEF FNbr(a%)
177=FNbs(a%,w%(e%),y%(e%))
178DEF FNbe(a%)
179LOCALf%:f%=e%*4+a%:IFan%?(f%)=1 THEN ="Mit so viel Schwung ab ans Klavier!"
180IFan%?(f%)=2 THEN ="Was, wenn du meinen Gruss aenderst?"
181IFan%?(f%)=3 THEN ="Wir koennen eine Weile still sein."
182IFan%?(f%)=4 THEN =$(ay%+35*(f%))
183="Druecke N und tippe den Namen erneut."
184DEF PROCbt(a%,l%,d$)
185LOCALf%:IFe%<0 OR a%<0 OR a%>3 OR l%<0 OR l%>4 ENDPROC
186f%=e%*4+a%:d$=FNau(d$):IF(l%=4)=0 THEN 190
187IFd$="" OR LEN(d$)>34 ENDPROC
188IFd$="-" THEN l%=a%:d$=""
189GOTO 191
190d$=""
191IFan%?(f%)=l% AND $(ay%+35*(f%))=d$ ENDPROC
192an%?(f%)=l%:$(ay%+35*(f%))=d$:PROCp(3):ENDPROC
193DEF PROCcd
194LOCALa%,i%,b$,d$,ac%:a%=q%:ac%=FALSE:REPEAT:PROCv("Regeln fuer diesen Gast"):PRINTTAB(2,6);r$(e%)
195PRINTTAB(2,8);"WENN Stimmung";TAB(19,8);"DANN Antwort":FOR i%=0 TO 3:IFi%=a% THEN PRINTTAB(1,10+i%);">"
196PRINTTAB(3,10+i%);i%;" ";FNaj(i%);TAB(19,10+i%);FNbd(an%?(e%*4+i%)):NEXT:PRINTTAB(2,15);"Ergebnis fuer ";FNaj(a%)
197PRINTTAB(2,16);FNbe(a%):PRINTTAB(2,18);"Besuche ";o%(0);TAB(20,18);"Wieder da ";o%(1)
198PRINTTAB(2,19);"Gruesse ";o%(2);TAB(20,19);"Geaendert ";o%(3):PRINTTAB(2,20);"Versuche ";o%(7);TAB(20,20);"Serie ";o%(6)
199PRINTTAB(2,21);"Prognosen ";o%(4);"/";o%(5):PRINTTAB(2,23);"0-3  Aendern      G  Auf Karte testen"
200PRINTTAB(2,25);"Pfeile  Andere Stimmung testen":PRINTTAB(2,27);"Leer  Zur Karte               Q Ende"
201PRINTTAB(2,29);"D  Regeln mit Vorrang bearbeiten.":b$=FNn("0123DG Q"+CHR$(138)+CHR$(139)+CHR$(136)+CHR$(137))
202IF(b$=" " OR b$="Q")=0 THEN 204
203ac%=TRUE:GOTO 220
204IF(b$="G")=0 THEN 206
205q%=a%:ac%=TRUE:GOTO 220
206IF(b$="D")=0 THEN 208
207PROCbo:GOTO 220
208IF(b$=CHR$(138) OR b$=CHR$(137))=0 THEN 210
209a%=(a%+1) MOD 4:GOTO 220
210IF(b$=CHR$(139) OR b$=CHR$(136))=0 THEN 212
211a%=(a%+3) MOD 4:GOTO 220
212a%=VAL(b$):PROCv("Eine Regel aendern"):PRINTTAB(2,7);"WENN ";FNaj(a%);" DANN":PRINTTAB(2,9);FNbe(a%):FOR i%=0 TO 4
213PRINTTAB(4,12+i%*2);FNbd(i%):NEXT:PRINTTAB(2,23);"0-3 oder T ersetzt die Antwort."
214PRINTTAB(2,26);"Leer  Behalten                Q Ende":b$=FNn("0123T Q"):IF(b$="T")=0 THEN 219
215PROCv("Eigene Antwort schreiben"):PRINTTAB(2,8);"WENN ";FNaj(a%);" DANN":PRINTTAB(2,10);FNbe(a%)
216PRINTTAB(2,14);"Etwa   Lust auf ein Raetsel?":PRINTTAB(2,21);"Leer behaelt sie. - fuer Standard."
217PRINTTAB(2,23);"Antwort (max. 34 Zeichen)":d$=FNba(34):IF NOT k% PROCbt(a%,4,d$)
218GOTO 220
219IF INSTR("0123",b$)>0 PROCbt(a%,VAL(b$),"")
220IF NOT ac% AND NOT k% THEN PROCp(7)
221UNTIL ac% OR k%:ENDPROC
222DEF PROCce
223LOCALbk%,a%,bf%,b$,am$,ar$,ac%,i%,bg%,m%:ac%=FALSE:REPEAT:bk%=at% MOD 3:a%=(q%+at% DIV 3) MOD 4:bf%=1+(at% DIV 3) MOD 5
224PROCv("Was werde ich sagen?"):PRINTTAB(2,6);r$(e%):ar$="123":IF(bk%=0)=0 THEN 228
225PRINTTAB(2,8);"Mein Gast waehlt diese Stimmung":PRINTTAB(2,10);FNaj(a%):PRINTTAB(2,12);"Wie wuerde ich antworten?"
226FOR i%=0 TO 4:PRINTTAB(4,14+i%);FNbd(i%):NEXT:ar$="0123T":m%=FNaq(a%,w%(e%),y%(e%)):bg%=an%?(e%*4+a%):IFm%>0 bg%=4
227am$=MID$(ar$,bg%+1,1):PRINTTAB(2,11);FNbc(y%(e%));"   /   Besuch ";w%(e%):GOTO 235
228IF(bk%=1)=0 THEN 232
229PRINTTAB(2,8);"Meine drei Gruesse wechseln sich ab.":PRINTTAB(2,10);"Aktuelle Zeile ";af%+1
230PRINTTAB(2,12);"So oft drueckst du G ";bf%:PRINTTAB(2,14);"Welche Zeile kommt dann?"
231PRINTTAB(2,16);"1   Erste    2   Zweite    3   Dritte":am$=STR$(1+(af%+bf%) MOD 3):GOTO 235
232IF(bk%=2)=0 THEN 235
233PRINTTAB(2,8);"Nun tippt jemand diesen Namen":PRINTTAB(2,10);FNav(r$(e%)):PRINTTAB(2,12);"Welchen Tonfall waehle ich?"
234PRINTTAB(2,15);"1 Herzlich  2 Foermlich  3 Verspielt":am$=STR$(y%(e%))
235PRINTTAB(2,29);"Waehlen oder Leer zurueck       Q Ende":b$=FNn(ar$+" Q"):IF(b$=" " OR k%)=0 THEN 237
236ac%=TRUE:GOTO 246
237PROCbu(b$=am$):IFb$=am$ THEN PRINTTAB(2,20);"Richtig!" ELSE PRINTTAB(2,20);"Schau genau hin. Loesung ";am$
238IF(bk%=0)=0 THEN 240
239PRINTTAB(2,22);FNaj(a%);" -> ";FNbd(bg%):PRINTTAB(2,23);FNbr(a%):PRINTTAB(2,24);FNbi(m%):GOTO 244
240IF(bk%=1)=0 THEN 242
241PRINTTAB(2,22);"Nach 3 geht es mit 1 weiter.":PRINTTAB(2,23);af%+1;" + ";bf%;" -> ";am$:GOTO 244
242IF(bk%=2)=0 THEN 244
243PRINTTAB(2,22);"Gross oder klein ist hier egal.":PRINTTAB(2,23);"Seite ";e%+1;" -> ";r$(e%)
244PRINTTAB(2,26);"Richtig ";o%(4);"/";o%(5);TAB(23,26);"Serie ";ao%:PRINTTAB(2,29);"P  Weiter   Leer  Zurueck      Q Ende"
245b$=FNn("P Q"):ac%=(b$<>"P")
246UNTIL ac%:ENDPROC
247DEF PROCbu(cm%)
248at%=(at%+1) MOD 60:PROCp(5):IF(cm%)=0 THEN 252
249PROCp(4):IFao%<9999 ao%=ao%+1
250IFao%>o%(6) o%(6)=ao%
251GOTO 253
252ao%=0
253ENDPROC
254DEF FNbv(f%,a%,h%,g%)
255IF $(t%+35*(f%))="" =FALSE
256IFz%?(f%)<>4 AND z%?(f%)<>a% =FALSE
257IFaa%?(f%)=1 AND h%<>1 =FALSE
258IFaa%?(f%)>1 AND h%<aa%?(f%) =FALSE
259=ab%?(f%)=0 OR ab%?(f%)=g%
260DEF FNaq(a%,h%,g%)
261LOCALj%:j%=1
262IF(j%<=3)=0 THEN 265
263IF FNbv(e%*3+j%-1,a%,h%,g%) THEN =j%
264j%=j%+1:GOTO 262
265=0
266DEF FNbs(a%,h%,g%)
267LOCALm%:m%=FNaq(a%,h%,g%):IFm%=0 =FNbe(a%)
268=$(t%+35*(e%*3+m%-1))
269DEF FNbc(g%)
270IFg%=1 THEN ="Herzlich"
271IFg%=2 THEN ="Foermlich"
272IFg%=3 THEN ="Verspielt"
273="Egal"
274DEF FNcn(h%)
275IFh%=1 THEN ="1"
276IFh%=2 THEN ="2+"
277IFh%=3 THEN ="3+"
278="Egal"
279DEF FNbi(j%)
280IFj%=0 ="L Stimmung"
281="Regel "+STR$(j%)
282DEF PROCbl
283LOCALa%,h%,g%,m%:FOR m%=0 TO 3:az%(m%)=0:NEXT:FOR a%=0 TO 3:FOR h%=1 TO 3:FOR g%=1 TO 3:m%=FNaq(a%,h%,g%):az%(m%)=az%(m%)+1
284NEXT:NEXT:NEXT:ENDPROC
285DEF PROCbw(j%,a%,h%,g%,d$)
286LOCALf%:IFe%<0 OR j%<1 OR j%>3 ENDPROC
287IFa%<0 OR a%>4 OR h%<0 OR h%>3 OR g%<0 OR g%>3 ENDPROC
288f%=e%*3+j%-1:d$=FNau(d$):IFd$="" OR LEN(d$)>34 ENDPROC
289IFd$="-" THEN d$="":a%=4:h%=0:g%=0
290IFz%?(f%)=a% AND aa%?(f%)=h% AND ab%?(f%)=g% AND $(t%+35*(f%))=d$ ENDPROC
291z%?(f%)=a%:aa%?(f%)=h%:ab%?(f%)=g%:$(t%+35*(f%))=d$:PROCp(3):ENDPROC
292DEF PROCco(j%)
293LOCALi%,l%,d$:IFe%<0 OR j%<2 OR j%>3 ENDPROC
294i%=e%*3+j%-1:IF $(t%+35*(i%))="" ENDPROC
295l%=z%?(i%):z%?(i%)=z%?(i%-1):z%?(i%-1)=l%:l%=aa%?(i%):aa%?(i%)=aa%?(i%-1):aa%?(i%-1)=l%
296l%=ab%?(i%):ab%?(i%)=ab%?(i%-1):ab%?(i%-1)=l%:d$=$(t%+35*(i%)):$(t%+35*(i%))=$(t%+35*(i%-1)):$(t%+35*(i%-1))=d$:PROCp(3)
297ENDPROC
298DEF PROCbo
299LOCALa%,h%,g%,b$,ak%,as%:a%=q%:g%=y%(e%):h%=w%(e%):IFh%>3 h%=3
300as%=(a%*3+h%-1)*3+g%-1:ak%=-1:PROCbl
301IF(NOT k%)=0 THEN 322
302PROCbx(a%,h%,g%,ak%,FALSE):b$=FNn("123UMVSP Q"):ak%=-1:IF(b$=" " OR b$="Q")=0 THEN 305
303ENDPROC
304GOTO 320
305IF(b$="1" OR b$="2" OR b$="3")=0 THEN 307
306PROCcp(VAL(b$)):PROCbl:GOTO 320
307IF(b$="U")=0 THEN 310
308PRINTTAB(2,30);"2 oder 3 hoch      Leer Abbruch":b$=FNn("23 Q"):IFb$="2" OR b$="3" THEN PROCco(VAL(b$)):PROCbl
309GOTO 320
310IF(b$="M")=0 THEN 312
311a%=(a%+1) MOD 4:GOTO 320
312IF(b$="V")=0 THEN 314
313h%=h% MOD 3+1:GOTO 320
314IF(b$="S")=0 THEN 316
315g%=g% MOD 3+1:GOTO 320
316IF(b$="P")=0 THEN 320
317as%=(as%+13) MOD 36:a%=as% DIV 9:h%=(as% DIV 3) MOD 3+1:g%=as% MOD 3+1:PROCbx(a%,h%,g%,-1,TRUE):b$=FNn("0123 Q")
318IF(INSTR("0123",b$)>0)=0 THEN 320
319ak%=VAL(b$):PROCbu(ak%=FNaq(a%,h%,g%))
320IF NOT k% THEN PROCp(7)
321GOTO 301
322ENDPROC
323DEF PROCbx(a%,h%,g%,ak%,cq%)
324LOCALj%,i%,ax$,m%,bm%:PROCv("Regeln mit Vorrang"):PRINTTAB(2,6);"Alles muss passen. Erste Regel gilt."
325PRINTTAB(5,7);"Stimmung";TAB(18,7);"Bes.";TAB(24,7);"Tonfall";TAB(34,7);"/36":bm%=FALSE:ax$="":FOR j%=1 TO 3:i%=e%*3+j%-1
326PRINTTAB(2,6+j%*3);j%:IF($(t%+35*(i%))="")=0 THEN 328
327PRINTTAB(5,6+j%*3);"Neue Regel schreiben":GOTO 332
328IFaz%(j%)=0 THEN bm%=TRUE
329IFz%?(i%)=4 THEN PRINTTAB(5,6+j%*3);"Egal" ELSE PRINTTAB(5,6+j%*3);FNaj(z%?(i%))
330PRINTTAB(18,6+j%*3);FNcn(aa%?(i%));TAB(24,6+j%*3);FNbc(ab%?(i%));TAB(34,6+j%*3);az%(j%):PRINTTAB(3,7+j%*3);$(t%+35*(i%))
331IF FNbv(i%,a%,h%,g%) ax$=ax$+STR$(j%)+" "
332NEXT:PRINTTAB(2,18);"Test ";FNaj(a%);TAB(20,18);h%;TAB(24,18);FNbc(g%):IF(cq%)=0 THEN 335
333PRINTTAB(2,21);"Welche Regel gilt jetzt?":PRINTTAB(2,23);"1-3  Regel      0  Stimmung"
334PRINTTAB(2,28);"Leer  Ueberspringen           Q Ende":ENDPROC
335m%=FNaq(a%,h%,g%):IFax$="" ax$="-"
336PRINTTAB(2,19);"Passend ";ax$;TAB(20,19);"-> ";FNbi(m%):PRINTTAB(2,20);FNbs(a%,h%,g%):IF(ak%>=0)=0 THEN 339
337IFak%=m% THEN PRINTTAB(2,22);"Richtig!" ELSE PRINTTAB(2,22);"Schau genau hin. Loesung ";m%
338GOTO 340
339IFbm% THEN PRINTTAB(2,22);"0 Treffer? Schieb die Regel hoch." ELSE PRINTTAB(2,22);"/36 zeigt, wie oft die Regel gilt."
340PRINTTAB(2,24);"1-3  Aendern, loeschen     U  Hoch":PRINTTAB(2,26);"M  Stimmung  V  Besuch  S  Tonfall"
341PRINTTAB(2,28);"P  Raten    Leer  Zurueck    Q Ende":ENDPROC
342DEF PROCcp(j%)
343LOCALa%,h%,g%,b$,d$:PROCv("Regel schreiben "+STR$(j%)):PRINTTAB(2,6);"Pro Zeile eine Taste druecken."
344PRINTTAB(2,8);"WENN Stimmung":PRINTTAB(2,9);"0 Ohne  1 Munter  2 Neugierig  3 Muede":PRINTTAB(2,10);"4 Egal"
345PRINTTAB(2,12);"UND Besuch":PRINTTAB(2,13);"0 Egal  1 Erster  2 Ab 2.  3 Ab 3.":PRINTTAB(2,15);"UND Tonfall"
346PRINTTAB(2,16);"0 Egal 1 Herzlich 2 Foerml 3 Verspielt":PRINTTAB(2,21);"Leer  Abbruch     D  Regel loeschen"
347PRINTTAB(2,29);"Q Ende":PRINTTAB(32,8);">":b$=FNn("01234D Q"):IF(b$="D")=0 THEN 350
348PRINTTAB(2,23);"Regel loeschen?    Y Ja    N Nein":IF FNn("YN Q")="Y" PROCbw(j%,4,0,0,"-")
349ENDPROC
350IFk% OR b$=" " ENDPROC
351a%=VAL(b$):PRINTTAB(34,8);b$:PRINTTAB(2,21);"Leer  Abbruch                       ":PRINTTAB(32,12);">":b$=FNn("0123 Q")
352IFk% OR b$=" " ENDPROC
353h%=VAL(b$):PRINTTAB(34,12);b$:PRINTTAB(32,15);">":b$=FNn("0123 Q"):IFk% OR b$=" " ENDPROC
354g%=VAL(b$):PRINTTAB(34,15);b$:PRINTTAB(2,18);"DANN sage   (max. 34 Zeichen)":PRINTTAB(2,19);$(t%+35*(e%*3+j%-1))
355PRINTTAB(2,21);"Neu schreiben oder leer abbrechen.  ":PRINTTAB(2,29);SPC(35):d$=FNba(34)
356IF NOT k% AND d$<>"-" PROCbw(j%,a%,h%,g%,d$)
357ENDPROC
