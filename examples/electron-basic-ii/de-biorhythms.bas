1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 1:save%=@%:@%=0:PROCmain:@%=save%
3END
4DEF PROCmain
5LOCAL b$,g%,n%,af%,w%
6VDU 19,0,0,0,0,0
7VDU 19,1,7,0,0,0
8VDU 19,2,6,0,0,0
9VDU 19,3,3,0,0,0
10COLOUR 128:COLOUR 1
11g%=FNac(1,1,2000):n%=FNac(29,2,2000)
12w%=TRUE:af%=FALSE
13REPEAT
14bb%=FALSE
15g%=FNap(1,g%,0,w%)
16IF g%<0 ENDPROC
17IF (NOT bl%)=0 THEN 21
18IF n%<g% n%=g%
19n%=FNap(2,n%,g%,FALSE)
20IF n%<0 ENDPROC
21w%=FALSE
22VDU 23,1,0;0;0;0;
23PROCbc(g%,n%)
24IF (bb%)=0 THEN 27
25IF NOT FNbd THEN VDU 23,1,1;0;0;0;:ENDPROC
26aq%=TRUE
27REPEAT
28PROCbe
29REPEAT
30b$=INKEY$(10)
31UNTIL b$<>""
32IF (b$="j" OR b$="J")=0 THEN 37
33c%=FNap(3,c%,g%,FALSE)
34IF c%<0 ENDPROC
35VDU 23,1,0;0;0;0;
36GOTO 41
37IF (b$="H" OR b$="h")=0 THEN 40
38IF NOT FNbd THEN VDU 23,1,1;0;0;0;:ENDPROC
39GOTO 41
40PROCbm(b$)
41af%=(b$="Q" OR b$="q")
42UNTIL af% OR b$="r" OR b$="R"
43VDU 23,1,1;0;0;0;
44UNTIL af%
45ENDPROC
46DEF FNap(ar%,bf%,g%,w%)
47LOCAL l$,ag%,z%,ah$,ai$,as%
48ai$="1 / Startdatum"
49IF ar%=2 ai$="2 / Stichtag"
50IF ar%=3 ai$="Zu einem Datum springen"
51ah$=""
52REPEAT
53CLS
54COLOUR 2
55PRINT TAB(1,1);"BIORHYTHMS    /    WELLEN UND ZEIT"
56COLOUR 1
57PRINT TAB(1,4);"Drei Sinuskurven starten bei null."
58PRINT TAB(1,5);"Wann treffen sie wieder auf null?"
59PRINT TAB(1,7);"Eine Matheaufgabe. Diese Kurven sagen"
60PRINT TAB(1,8);"weder Gesundheit noch Zukunft voraus."
61COLOUR 2
62PRINT TAB(1,11);ai$
63COLOUR 1
64IF ar%>1 PRINT TAB(1,13);"Start  ";FNp(g%)
65PRINT TAB(1,15);"TT/MM/JJJJ oder acht Ziffern tippen."
66PRINT TAB(1,16);"Du kannst Tag, Monat und Jahr auch"
67PRINT TAB(1,17);"einzeln eingeben. Jahre 0001 bis 9999."
68IF (w%)=0 THEN 72
69PRINT TAB(1,19);"Enter zeigt den Schalttag im Beispiel"
70PRINT TAB(1,20);"01/01/2000 bis 29/02/2000"
71GOTO 73
72PRINT TAB(1,19);"Enter behaelt ";FNp(bf%)
73COLOUR 3
74PRINT TAB(1,26);ah$
75COLOUR 1
76PRINT TAB(1,30);"Q und Enter beenden"
77PRINT TAB(1,23);
78VDU 23,1,1;0;0;0;
79INPUT LINE "> " l$
80bl%=(w% AND l$="")
81IF l$="q" OR l$="Q" THEN =-1
82IF l$="" THEN =bf%
83as%=(LEN(l$)<=2 AND FNat(l$))
84IF (as%)=0 THEN 87
85l$=FNbn(l$)
86IF l$="" THEN =-1
87ag%=FNbo(l$)
88ah$="Ungueltiges Datum. Nutze TT/MM/JJJJ."
89IF (ag%)=0 THEN 92
90z%=FNac(bg%,bh%,bi%)
91IF z%<g% ag%=FALSE:ah$="Waehle ein Datum ab dem Starttag."
92UNTIL ag%
93IF as% bb%=TRUE
94=z%
95DEF FNat(f$)
96LOCAL i%
97IF LEN(f$)=0 THEN =FALSE
98FOR i%=1 TO LEN(f$)
99IF INSTR("0123456789",MID$(f$,i%,1))=0 THEN =FALSE
100NEXT
101=TRUE
102DEF FNbn(h$)
103LOCAL a$,d$
104IF VAL(h$)<1 OR VAL(h$)>31 THEN ="invalid"
105PRINT TAB(1,24);
106PRINT "Monat 1-12   ";:INPUT LINE a$
107IF a$="Q" OR a$="q" THEN =""
108IF LEN(a$)>2 OR NOT FNat(a$) THEN ="invalid"
109IF VAL(a$)<1 OR VAL(a$)>12 THEN ="invalid"
110PRINT TAB(1,25);
111PRINT "Jahr 1-9999  ";:INPUT LINE d$
112IF d$="Q" OR d$="q" THEN =""
113IF LEN(d$)>4 OR NOT FNat(d$) THEN ="invalid"
114=RIGHT$("0"+h$,2)+"/"+RIGHT$("0"+a$,2)+"/"+RIGHT$("000"+d$,4)
115DEF FNbo(f$)
116IF LEN(f$)=8 f$=LEFT$(f$,2)+"/"+MID$(f$,3,2)+"/"+RIGHT$(f$,4)
117=FNbp(f$)
118DEF FNbp(f$)
119LOCAL i%,au%
120IF LEN(f$)<>10 THEN =0
121IF MID$(f$,3,1)<>"/" OR MID$(f$,6,1)<>"/" THEN =0
122FOR i%=1 TO 10
123IF (i%<>3 AND i%<>6)=0 THEN 126
124au%=ASC(MID$(f$,i%,1))
125IF au%<48 OR au%>57 THEN =0
126NEXT
127bg%=VAL(LEFT$(f$,2))
128bh%=VAL(MID$(f$,4,2))
129bi%=VAL(RIGHT$(f$,4))
130=FNbj(bg%,bh%,bi%)
131DEF FNbq(d%)
132=(d% MOD 4=0) AND ((d% MOD 100<>0) OR (d% MOD 400=0))
133DEF FNaj(a%,d%)
134IF a%<1 OR a%>12 THEN =0
135IF a%=2 THEN =28-FNbq(d%)
136IF a%=4 OR a%=6 OR a%=9 OR a%=11 THEN =30
137=31
138DEF FNbj(h%,a%,d%)
139IF d%<1 OR d%>9999 THEN =0
140IF a%<1 OR a%>12 THEN =0
141IF h%<1 OR h%>FNaj(a%,d%) THEN =0
142=-1
143DEF FNac(h%,a%,d%)
144LOCAL ad%,av%,m%
145IF NOT FNbj(h%,a%,d%) THEN =-1
146ad%=d%-1
147av%=365*ad%+ad% DIV 4-ad% DIV 100+ad% DIV 400+h%-1
148m%=1
149IF (m%<a%)=0 THEN 153
150av%=av%+FNaj(m%,d%)
151m%=m%+1
152GOTO 149
153=av%
154DEF FNaw(j%,e%)
155IF e%<1 THEN =0
156=SIN(2*PI*(j% MOD e%)/e%)
157DEF FNp(r%)
158LOCAL s%,ak%,al%,a%,h%,am%
159IF r%<0 OR r%>3652058 THEN =""
160s%=1:ak%=10000
161IF (s%+1<ak%)=0 THEN 165
162al%=(s%+ak%) DIV 2
163IF FNac(1,1,al%)<=r% s%=al% ELSE ak%=al%
164GOTO 161
165h%=r%-FNac(1,1,s%)+1
166a%=1:am%=FNaj(a%,s%)
167IF (h%>am%)=0 THEN 170
168h%=h%-am%:a%=a%+1:am%=FNaj(a%,s%)
169GOTO 167
170=RIGHT$("0"+STR$(h%),2)+"/"+RIGHT$("0"+STR$(a%),2)+"/"+RIGHT$("000"+STR$(s%),4)
171DEF FNbr(j%,e%)
172LOCAL t%,an$,z$
173t%=INT(100*FNaw(j%,e%)+0.5)
174an$="+"
175IF t%<0 an$="-"
176IF t%=0 an$=" "
177t%=ABS(t%)
178z$=STR$(t% DIV 100)+"."+RIGHT$("0"+STR$(t% MOD 100),2)
179=an$+z$
180DEF PROCbc(g%,n%)
181o%=g%:bs%=n%:c%=n%
182u%=0:k%=15:aq%=FALSE
183ENDPROC
184DEF PROCbm(b$)
185LOCAL q%,v%
186IF LEN(b$)<>1 ENDPROC
187q%=ASC(b$)
188v%=0
189IF q%=136 v%=-1
190IF q%=137 v%=1
191IF q%=138 v%=-7
192IF q%=139 v%=7
193IF (b$="n" OR b$="N")=0 THEN 195
194IF u%>0 v%=18+u%*5
195IF q%=13 c%=bs%
196IF q%>=48 AND q%<=51 u%=q%-48
197IF (b$="Z" OR b$="z")=0 THEN 205
198IF (k%=15)=0 THEN 201
199k%=7
200GOTO 205
201IF (k%=7)=0 THEN 204
202k%=30
203GOTO 205
204k%=15
205c%=c%+v%
206IF c%<o% c%=o%
207IF c%>3652058 c%=3652058
208ENDPROC
209DEF FNax(bk%,bt%,e%)
210LOCAL ay%,r%,az$
211IF e%<1 THEN =""
212ay%=((2*(bt%-bk%)) DIV e%+1)*e%
213r%=bk%+ay% DIV 2
214IF r%>3652058 THEN ="Nach 9999"
215az$=" 00:00"
216IF ay% MOD 2 az$=" 12:00"
217=FNp(r%)+az$
218DEF FNbd
219LOCAL b$
220CLS
221COLOUR 2
222PRINT TAB(1,1);"SO LIEST DU DIE KURVEN"
223COLOUR 1
224PRINT TAB(1,4);"Von ";FNp(o%);" bis ";FNp(c%)
225PRINT TAB(1,5);"Vergangene Tage   ";c%-o%
226PRINT TAB(1,8);"Eine Sinuskurve geht pro Periode"
227PRINT TAB(1,9);"zweimal durch null. Bei ungerader"
228PRINT TAB(1,10);"Tageszahl auch genau mittags."
229PRINT TAB(1,13);"Tage   Alter Name   Naechste Null"
230PRINT TAB(1,15);"23     Koerper       ";FNax(o%,c%,23)
231COLOUR 2
232PRINT TAB(1,17);"28     Gefuehl       ";FNax(o%,c%,28)
233COLOUR 3
234PRINT TAB(1,19);"33     Verstand     ";FNax(o%,c%,33)
235COLOUR 1
236PRINT TAB(1,22);"Die alten Namen geben eine Annahme"
237PRINT TAB(1,23);"wieder. Die Kurven sagen nichts ueber"
238PRINT TAB(1,24);"Koerper, Gefuehle oder Koennen aus."
239COLOUR 2
240PRINT TAB(1,28);"Leertaste zeichnet Kurven     Q Ende"
241REPEAT
242b$=INKEY$(10)
243UNTIL b$=" " OR b$=CHR$(13) OR b$="Q" OR b$="q" OR b$="h" OR b$="H"
244=(b$<>"Q" AND b$<>"q")
245DEF PROCbu(j%)
246PROCbc(0,j%)
247PROCbe
248ENDPROC
249DEF PROCbe
250LOCAL j%,aa%,e%,x%,y%,ab%,ae%,ao%,ba$
251j%=c%-o%
252ab%=-k%:ae%=k%
253IF j%<k% ab%=-j%
254IF c%+k%>3652058 ae%=3652058-c%
255CLS
256COLOUR 2
257PRINT TAB(1,0);"BIORHYTHMS   /   ";MID$("Mo.Di.Mi.Do.Fr.Sa.So.",1+3*(c% MOD 7),3);" ";FNp(c%)
258COLOUR 1
259PRINT TAB(1,2);"Start ";FNp(o%);"     Tag ";j%
260PRINT TAB(0,6);"+1";TAB(1,12);"0";TAB(0,18);"-1"
261GCOL 0,1
262FOR x%=100 TO 1180 STEP 24
263MOVE x%,624:DRAW x%+4,624
264NEXT
265FOR y%=432 TO 816 STEP 24
266MOVE 640,y%:DRAW 640,y%+4
267NEXT
268FOR aa%=1 TO 3
269IF (u%=0 OR u%=aa%)=0 THEN 284
270e%=18+aa%*5
271COLOUR aa%
272PRINT TAB(1+(aa%-1)*13,4);e%;"d ";FNbr(j%,e%)
273GCOL 0,aa%
274IF aa%=1 wave$="624675723764794811815804780745700650597547502467443432436453483524572"
275IF aa%=2 wave$="624666707743774796811816811796774743707666624581540504473451436432436451473504540581"
276IF aa%=3 wave$="624660695727756780798810815814805790769742711678642605569536505478457442433432437449467491520552587"
277FOR ao%=ab% TO ae%
278x%=640+ao%*540/k%
279y%=VAL(MID$(wave$,1+3*((j%+ao%) MOD e%),3))
280IF ao%=ab% MOVE x%,y% ELSE DRAW x%,y%
281IF aq% A%=19:CALL &FFF4
282NEXT
283PROCdisc(640,624+INT(192*FNaw(j%,e%)),10)
284NEXT
285aq%=FALSE
286COLOUR 1
287IF ab%=-k% PRINT TAB(1,20);FNp(c%+ab%)
288IF ae%=k% PRINT TAB(29,20);FNp(c%+ae%)
289PRINT TAB(15,20);"+/-";k%;" Tage"
290COLOUR 2
291ba$="1 2 3  Einzelne Kurve    0  Alle"
292IF (u%>0)=0 THEN 295
293e%=18+u%*5
294ba$="Phase "+STR$(j% MOD e%)+"/"+STR$(e%)+"   N +"+STR$(e%)+" Tage   0 alle"
295PRINT TAB(1,22);ba$
296COLOUR 1
297PRINT TAB(1,24);"Links/rechts -/+ Tag  Auf/ab +/- Woche"
298PRINT TAB(1,25);"J Sprung   Z Zoom   Enter Stichtag"
299PRINT TAB(1,26);"R Daten   H Nullstellen    Q Ende"
300COLOUR 3
301IF (c%=3652058)=0 THEN 304
302PRINT TAB(1,28);"Letzter Tag im Jahr 9999."
303GOTO 305
304IF c%=o% PRINT TAB(1,28);"Am Start. Nach rechts geht es weiter."
305COLOUR 1
306PRINT TAB(1,30);"Keine Vorhersage zur Gesundheit."
307ENDPROC
308DEF PROCdisc(x%,y%,r%)
309LOCAL i%,d%
310FOR i%=-r% TO r% STEP 4
311d%=SQR(r%*r%-i%*i%)
312MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
313NEXT
314ENDPROC
