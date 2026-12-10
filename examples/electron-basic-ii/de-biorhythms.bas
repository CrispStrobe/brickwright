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
13IF (af%=0)=0 THEN 46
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
27b$=""
28IF (NOT (af% OR b$="r" OR b$="R"))=0 THEN 44
29PROCbe
30REPEAT
31b$=INKEY$(10)
32UNTIL b$<>""
33IF (b$="j" OR b$="J")=0 THEN 38
34c%=FNap(3,c%,g%,FALSE)
35IF c%<0 ENDPROC
36VDU 23,1,0;0;0;0;
37GOTO 42
38IF (b$="H" OR b$="h")=0 THEN 41
39IF NOT FNbd THEN VDU 23,1,1;0;0;0;:ENDPROC
40GOTO 42
41PROCbm(b$)
42af%=(b$="Q" OR b$="q")
43GOTO 28
44VDU 23,1,1;0;0;0;
45GOTO 13
46ENDPROC
47DEF FNap(ar%,bf%,g%,w%)
48LOCAL l$,ag%,z%,ah$,ai$,as%
49ai$="1 / Startdatum"
50IF ar%=2 ai$="2 / Stichtag"
51IF ar%=3 ai$="Zu einem Datum springen"
52ah$=""
53IF (ag%=0)=0 THEN 94
54CLS
55COLOUR 2
56PRINT TAB(1,1);"BIORHYTHMS    /    WELLEN UND ZEIT"
57COLOUR 1
58PRINT TAB(1,4);"Drei Sinuskurven starten bei null."
59PRINT TAB(1,5);"Wann treffen sie wieder auf null?"
60PRINT TAB(1,7);"Eine Matheaufgabe. Diese Kurven sagen"
61PRINT TAB(1,8);"weder Gesundheit noch Zukunft voraus."
62COLOUR 2
63PRINT TAB(1,11);ai$
64COLOUR 1
65IF ar%>1 PRINT TAB(1,13);"Start  ";FNp(g%)
66PRINT TAB(1,15);"TT/MM/JJJJ oder acht Ziffern tippen."
67PRINT TAB(1,16);"Du kannst Tag, Monat und Jahr auch"
68PRINT TAB(1,17);"einzeln eingeben. Jahre 0001 bis 9999."
69IF (w%)=0 THEN 73
70PRINT TAB(1,19);"Enter zeigt den Schalttag im Beispiel"
71PRINT TAB(1,20);"01/01/2000 bis 29/02/2000"
72GOTO 74
73PRINT TAB(1,19);"Enter behaelt ";FNp(bf%)
74COLOUR 3
75PRINT TAB(1,26);ah$
76COLOUR 1
77PRINT TAB(1,30);"Q und Enter beenden"
78PRINT TAB(1,23);
79VDU 23,1,1;0;0;0;
80INPUT LINE "> " l$
81bl%=(w% AND l$="")
82IF l$="q" OR l$="Q" THEN =-1
83IF l$="" THEN =bf%
84as%=(LEN(l$)<=2 AND FNat(l$))
85IF (as%)=0 THEN 88
86l$=FNbn(l$)
87IF l$="" THEN =-1
88ag%=FNbo(l$)
89ah$="Ungueltiges Datum. Nutze TT/MM/JJJJ."
90IF (ag%)=0 THEN 93
91z%=FNac(bg%,bh%,bi%)
92IF z%<g% ag%=FALSE:ah$="Waehle ein Datum ab dem Starttag."
93GOTO 53
94IF as% bb%=TRUE
95=z%
96DEF FNat(f$)
97LOCAL i%
98IF LEN(f$)=0 THEN =FALSE
99i%=1
100IF (i%<=LEN(f$))=0 THEN 104
101IF INSTR("0123456789",MID$(f$,i%,1))=0 THEN =FALSE
102i%=i%+1
103GOTO 100
104=TRUE
105DEF FNbn(h$)
106LOCAL a$,d$
107IF VAL(h$)<1 OR VAL(h$)>31 THEN ="invalid"
108PRINT TAB(1,24);
109PRINT "Monat 1-12   ";:INPUT LINE a$
110IF a$="Q" OR a$="q" THEN =""
111IF LEN(a$)>2 OR NOT FNat(a$) THEN ="invalid"
112IF VAL(a$)<1 OR VAL(a$)>12 THEN ="invalid"
113PRINT TAB(1,25);
114PRINT "Jahr 1-9999  ";:INPUT LINE d$
115IF d$="Q" OR d$="q" THEN =""
116IF LEN(d$)>4 OR NOT FNat(d$) THEN ="invalid"
117=RIGHT$("0"+h$,2)+"/"+RIGHT$("0"+a$,2)+"/"+RIGHT$("000"+d$,4)
118DEF FNbo(f$)
119IF LEN(f$)=8 f$=LEFT$(f$,2)+"/"+MID$(f$,3,2)+"/"+RIGHT$(f$,4)
120=FNbp(f$)
121DEF FNbp(f$)
122IF LEN(f$)<>10 THEN =0
123IF MID$(f$,3,1)<>"/" OR MID$(f$,6,1)<>"/" THEN =0
124IF NOT FNat(LEFT$(f$,2)+MID$(f$,4,2)+RIGHT$(f$,4)) THEN =0
125bg%=VAL(LEFT$(f$,2))
126bh%=VAL(MID$(f$,4,2))
127bi%=VAL(RIGHT$(f$,4))
128=FNbj(bg%,bh%,bi%)
129DEF FNbq(d%)
130=(d% MOD 4=0) AND ((d% MOD 100<>0) OR (d% MOD 400=0))
131DEF FNaj(a%,d%)
132IF a%<1 OR a%>12 THEN =0
133IF a%=2 THEN =28-FNbq(d%)
134IF a%=4 OR a%=6 OR a%=9 OR a%=11 THEN =30
135=31
136DEF FNbj(h%,a%,d%)
137IF d%<1 OR d%>9999 THEN =0
138IF a%<1 OR a%>12 THEN =0
139IF h%<1 OR h%>FNaj(a%,d%) THEN =0
140=-1
141DEF FNac(h%,a%,d%)
142LOCAL ad%,av%,m%
143IF NOT FNbj(h%,a%,d%) THEN =-1
144ad%=d%-1
145av%=365*ad%+ad% DIV 4-ad% DIV 100+ad% DIV 400+h%-1
146m%=1
147IF (m%<a%)=0 THEN 151
148av%=av%+FNaj(m%,d%)
149m%=m%+1
150GOTO 147
151=av%
152DEF FNaw(j%,e%)
153IF e%<1 THEN =0
154=SIN(2*PI*(j% MOD e%)/e%)
155DEF FNp(r%)
156LOCAL s%,ak%,al%,a%,h%,am%
157IF r%<0 OR r%>3652058 THEN =""
158s%=1:ak%=10000
159IF (s%+1<ak%)=0 THEN 163
160al%=(s%+ak%) DIV 2
161IF FNac(1,1,al%)<=r% s%=al% ELSE ak%=al%
162GOTO 159
163h%=r%-FNac(1,1,s%)+1
164a%=1:am%=FNaj(a%,s%)
165IF (h%>am%)=0 THEN 168
166h%=h%-am%:a%=a%+1:am%=FNaj(a%,s%)
167GOTO 165
168=RIGHT$("0"+STR$(h%),2)+"/"+RIGHT$("0"+STR$(a%),2)+"/"+RIGHT$("000"+STR$(s%),4)
169DEF FNbr(j%,e%)
170LOCAL t%,an$,z$
171t%=INT(100*FNaw(j%,e%)+0.5)
172an$="+"
173IF t%<0 an$="-"
174IF t%=0 an$=" "
175t%=ABS(t%)
176z$=STR$(t% DIV 100)+"."+RIGHT$("0"+STR$(t% MOD 100),2)
177=an$+z$
178DEF PROCbc(g%,n%)
179o%=g%:bs%=n%:c%=n%
180u%=0:k%=15:aq%=FALSE
181ENDPROC
182DEF PROCbm(b$)
183LOCAL q%,v%
184IF LEN(b$)<>1 ENDPROC
185q%=ASC(b$)
186v%=0
187IF q%=136 v%=-1
188IF q%=137 v%=1
189IF q%=138 v%=-7
190IF q%=139 v%=7
191IF (b$="n" OR b$="N")=0 THEN 193
192IF u%>0 v%=18+u%*5
193IF q%=13 c%=bs%
194IF q%>=48 AND q%<=51 u%=q%-48
195IF (b$="Z" OR b$="z")=0 THEN 203
196IF (k%=15)=0 THEN 199
197k%=7
198GOTO 203
199IF (k%=7)=0 THEN 202
200k%=30
201GOTO 203
202k%=15
203c%=c%+v%
204IF c%<o% c%=o%
205IF c%>3652058 c%=3652058
206ENDPROC
207DEF FNax(bk%,bt%,e%)
208LOCAL ay%,r%,az$
209IF e%<1 THEN =""
210ay%=((2*(bt%-bk%)) DIV e%+1)*e%
211r%=bk%+ay% DIV 2
212IF r%>3652058 THEN ="Nach 9999"
213az$=" 00:00"
214IF ay% MOD 2 az$=" 12:00"
215=FNp(r%)+az$
216DEF FNbd
217LOCAL b$
218CLS
219COLOUR 2
220PRINT TAB(1,1);"SO LIEST DU DIE KURVEN"
221COLOUR 1
222PRINT TAB(1,4);"Von ";FNp(o%);" bis ";FNp(c%)
223PRINT TAB(1,5);"Vergangene Tage   ";c%-o%
224PRINT TAB(1,8);"Eine Sinuskurve geht pro Periode"
225PRINT TAB(1,9);"zweimal durch null. Bei ungerader"
226PRINT TAB(1,10);"Tageszahl auch genau mittags."
227PRINT TAB(1,13);"Tage   Alter Name   Naechste Null"
228PRINT TAB(1,15);"23     Koerper       ";FNax(o%,c%,23)
229COLOUR 2
230PRINT TAB(1,17);"28     Gefuehl       ";FNax(o%,c%,28)
231COLOUR 3
232PRINT TAB(1,19);"33     Verstand     ";FNax(o%,c%,33)
233COLOUR 1
234PRINT TAB(1,22);"Die alten Namen geben eine Annahme"
235PRINT TAB(1,23);"wieder. Die Kurven sagen nichts ueber"
236PRINT TAB(1,24);"Koerper, Gefuehle oder Koennen aus."
237COLOUR 2
238PRINT TAB(1,28);"Leertaste zeichnet Kurven     Q Ende"
239REPEAT
240b$=INKEY$(10)
241UNTIL b$=" " OR b$=CHR$(13) OR b$="Q" OR b$="q" OR b$="h" OR b$="H"
242=(b$<>"Q" AND b$<>"q")
243DEF PROCbu(j%)
244PROCbc(0,j%)
245PROCbe
246ENDPROC
247DEF PROCbe
248LOCAL j%,aa%,e%,x%,y%,ab%,ae%,ao%,ba$
249j%=c%-o%
250ab%=-k%:ae%=k%
251IF j%<k% ab%=-j%
252IF c%+k%>3652058 ae%=3652058-c%
253CLS
254COLOUR 2
255PRINT TAB(1,0);"BIORHYTHMS   /   ";MID$("Mo.Di.Mi.Do.Fr.Sa.So.",1+3*(c% MOD 7),3);" ";FNp(c%)
256COLOUR 1
257PRINT TAB(1,2);"Start ";FNp(o%);"     Tag ";j%
258PRINT TAB(0,6);"+1";TAB(1,12);"0";TAB(0,18);"-1"
259GCOL 0,1
260FOR x%=100 TO 1180 STEP 24
261MOVE x%,624:DRAW x%+4,624
262NEXT
263FOR y%=432 TO 816 STEP 24
264MOVE 640,y%:DRAW 640,y%+4
265NEXT
266FOR aa%=1 TO 3
267IF (u%=0 OR u%=aa%)=0 THEN 282
268e%=18+aa%*5
269COLOUR aa%
270PRINT TAB(1+(aa%-1)*13,4);e%;"d ";FNbr(j%,e%)
271GCOL 0,aa%
272IF aa%=1 wave$="624675723764794811815804780745700650597547502467443432436453483524572"
273IF aa%=2 wave$="624666707743774796811816811796774743707666624581540504473451436432436451473504540581"
274IF aa%=3 wave$="624660695727756780798810815814805790769742711678642605569536505478457442433432437449467491520552587"
275FOR ao%=ab% TO ae%
276x%=640+ao%*540/k%
277y%=VAL(MID$(wave$,1+3*((j%+ao%) MOD e%),3))
278IF ao%=ab% MOVE x%,y% ELSE DRAW x%,y%
279IF aq% A%=19:CALL &FFF4
280NEXT
281PROCdisc(640,624+INT(192*FNaw(j%,e%)),10)
282NEXT
283aq%=FALSE
284COLOUR 1
285IF ab%=-k% PRINT TAB(1,20);FNp(c%+ab%)
286IF ae%=k% PRINT TAB(29,20);FNp(c%+ae%)
287PRINT TAB(15,20);"+/-";k%;" Tage"
288COLOUR 2
289ba$="1 2 3  Einzelne Kurve    0  Alle"
290IF (u%>0)=0 THEN 293
291e%=18+u%*5
292ba$="Phase "+STR$(j% MOD e%)+"/"+STR$(e%)+"   N +"+STR$(e%)+" Tage   0 alle"
293PRINT TAB(1,22);ba$
294COLOUR 1
295PRINT TAB(1,24);"Links/rechts -/+ Tag  Auf/ab +/- Woche"
296PRINT TAB(1,25);"J Sprung   Z Zoom   Enter Stichtag"
297PRINT TAB(1,26);"R Daten   H Nullstellen    Q Ende"
298COLOUR 3
299IF (c%=3652058)=0 THEN 302
300PRINT TAB(1,28);"Letzter Tag im Jahr 9999."
301GOTO 303
302IF c%=o% PRINT TAB(1,28);"Am Start. Nach rechts geht es weiter."
303COLOUR 1
304PRINT TAB(1,30);"Keine Vorhersage zur Gesundheit."
305ENDPROC
306DEF PROCdisc(x%,y%,r%)
307LOCAL i%,d%
308FOR i%=-r% TO r% STEP 4
309d%=SQR(r%*r%-i%*i%)
310MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
311NEXT
312ENDPROC
