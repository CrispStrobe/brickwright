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
63IF NOT ai% ap$="Full. Type a listed name, then use F."
64GOTO 58
65IFk% ENDPROC
66IFae% AND w%(e%)=1 PROCbn
67ENDPROC
68DEF PROCci(ap$)
69LOCALi%,bb%:PROCv("Visitor book"):PRINTTAB(2,7);"Type a name and press Return."
70PRINTTAB(2,8);"Names and words stay in this book.":PRINTTAB(2,11);"THIS SESSION ONLY":IF(p%=0)=0 THEN 73
71PRINTTAB(2,13);"Teach me a line for each visitor.":PRINTTAB(2,15);"Come back with the same name"
72PRINTTAB(2,16);"and see what I say.":GOTO 77
73bb%=12:FOR i%=0 TO 7:IF(r$(i%)<>"")=0 THEN 76
74PRINTTAB(2,bb%);r$(i%):IFad$(i%)<>"" PRINTTAB(29,bb%);"learned"
75bb%=bb%+1
76NEXT
77PRINTTAB(2,21);ap$:PRINTTAB(2,23);"Your name (up to 24 characters)":IF(ae%)=0 THEN 79
78PRINTTAB(2,28);"Blank + Return for quick greetings.":GOTO 80
79PRINTTAB(2,28);"Blank + Return for a guided chat."
80ENDPROC
81DEF PROCq
82LOCALb$:PROCv("How is today going?"):PRINTTAB(2,8);"Pick a feeling for this visit.":PRINTTAB(2,10);"1   Full of energy"
83PRINTTAB(2,12);"2   Curious":PRINTTAB(2,14);"3   A little tired":PRINTTAB(2,16);"0   Skip this question"
84PRINTTAB(2,20);"My responses are written rules.":PRINTTAB(2,21);"L lets you change what I say"
85PRINTTAB(2,22);"for each feeling and visitor.":PRINTTAB(2,29);"0-3 choose                  Q quit":b$=FNn("0123Q")
86IF NOT k% q%=VAL(b$)
87ENDPROC
88DEF PROCbn
89LOCALd$:PROCv("Teach me a greeting"):PRINTTAB(2,7);"When this name comes back...":PRINTTAB(2,9);r$(e%)
90PRINTTAB(2,12);"What should I say?":PRINTTAB(2,14);"Try   Ready for another adventure?":IF(ad$(e%)<>"")=0 THEN 92
91PRINTTAB(2,17);"Current greeting":PRINTTAB(2,18);ad$(e%)
92PRINTTAB(2,23);"New greeting (up to 34 characters)":PRINTTAB(2,28);"Blank keeps it. A single - clears it.":d$=FNba(34)
93IF NOT k% PROCcg(d$)
94ENDPROC
95DEF PROCcb
96LOCALb$:PROCv("Choose a voice"):PRINTTAB(2,8);"1   Warm      A cosy welcome"
97PRINTTAB(2,11);"2   Formal    The royal treatment":PRINTTAB(2,14);"3   Playful   Let the parade begin!"
98PRINTTAB(2,20);"Only changes this visitor's voice.":PRINTTAB(2,29);"1-3 choose                  Q quit":b$=FNn("123Q")
99IF NOT k% y%(e%)=VAL(b$):af%=0
100ENDPROC
101DEF PROCcc
102LOCALb$:PROCv("Forget a visitor?"):PRINTTAB(2,10);r$(e%):PRINTTAB(2,13);"Remove this page, its greeting,"
103PRINTTAB(2,14);"rules, voice and visit count?":PRINTTAB(2,20);"Y forget    N keep    Q quit":b$=FNn("YNQ"):IFb$="Y" PROCch
104ENDPROC
105DEF PROCca
106LOCALi%,g$:i%=e%:g$=FNbc(y%(i%)):IF(w%(i%)=1)=0 THEN 108
107PROCv("A new visitor"):GOTO 109
108PROCv("I remember you!")
109PRINTTAB(2,7);g$;" voice   /   Visit ";w%(i%):PROCcj(r$(i%),y%(i%),af%):IF(ad$(i%)<>"")=0 THEN 111
110PRINTTAB(2,13);ad$(i%):GOTO 112
111PRINTTAB(2,13);"T teaches me your own greeting."
112PRINTTAB(2,16);FNbr(q%):PRINTTAB(2,17);"D  Design rules   ";FNbi(FNaq(q%,w%(i%),y%(i%))):GCOL 0,1:MOVE64,430:DRAW1216,430
113PRINTTAB(2,20);"T  Teach or edit    N  Next visitor":PRINTTAB(2,22);"S  Style            G  Greet again"
114PRINTTAB(2,24);"M  Mood             F  Forget":PRINTTAB(2,26);"L  Rules and trace  P  Predict"
115PRINTTAB(2,28);"A  Guided chat      Q  Quit":PRINTTAB(2,30);"Closing the book clears every page.":ENDPROC
116DEF PROCcj(s$,g%,l%)
117IF(g%=1)=0 THEN 124
118PRINTTAB(2,9);"Hello, ";s$;"!":IF(l% MOD 3=0)=0 THEN 120
119PRINTTAB(2,10);"I kept a window seat for you.":GOTO 123
120IF(l% MOD 3=1)=0 THEN 122
121PRINTTAB(2,10);"Shall we put the kettle on?":GOTO 123
122IFl% MOD 3=2 THEN PRINTTAB(2,10);"The last biscuit is yours."
123GOTO 137
124IF(g%=2)=0 THEN 131
125PRINTTAB(2,9);"Welcome, ";s$;".":IF(l% MOD 3=0)=0 THEN 127
126PRINTTAB(2,10);"Your carriage awaits.":GOTO 130
127IF(l% MOD 3=1)=0 THEN 129
128PRINTTAB(2,10);"I have reserved the west tower.":GOTO 130
129IFl% MOD 3=2 THEN PRINTTAB(2,10);"Your name is in the royal register."
130GOTO 137
131IF(g%=3)=0 THEN 137
132PRINTTAB(2,9);"Cheers for ";s$;"!":IF(l% MOD 3=0)=0 THEN 134
133PRINTTAB(2,10);"Strike up the kazoo orchestra!":GOTO 137
134IF(l% MOD 3=1)=0 THEN 136
135PRINTTAB(2,10);"Here comes a parade of tiny robots.":GOTO 137
136IFl% MOD 3=2 THEN PRINTTAB(2,10);"A shower of commas for our guest!"
137ENDPROC
138DEF PROCv(ck$)
139LOCALx%:CLS:PRINTTAB(2,1);"G R E E T E R    ";p%;"/8":PRINTTAB(2,4);ck$:ENDPROC
140DEF FNn(ar$)
141LOCALb$:REPEAT:b$=FNav(INKEY$(10)):UNTIL LEN(b$)=1 AND INSTR(ar$,b$)>0:IFb$="Q" k%=TRUE
142=b$
143DEF FNba(cl%)
144LOCALd$,b$,al%,ai%:d$="":al%=0:ai%=FALSE:REPEAT:PRINTTAB(2,25);SPC(37):PRINTTAB(2,25);">";d$;"_":IF(al%>0)=0 THEN 146
145PRINTTAB(2,30);SPC(36):PRINTTAB(2,30);"Backspace to remove excess: ";al%:GOTO 147
146PRINTTAB(2,30);"Return accepts. Q + Return quits.  "
147REPEAT:b$=INKEY$(10):UNTIL b$<>"":IF(ASC(b$)=8 OR ASC(b$)=127)=0 THEN 152
148IF(al%>0)=0 THEN 150
149al%=al%-1:GOTO 151
150IF LEN(d$)>0 d$=LEFT$(d$,LEN(d$)-1)
151GOTO 156
152IF(ASC(b$)=13)=0 THEN 154
153ai%=(al%=0):GOTO 156
154IF(ASC(b$)>=32 AND ASC(b$)<=126)=0 THEN 156
155IF LEN(d$)<cl% THEN d$=d$+b$ ELSE al%=al%+1
156UNTIL ai%:d$=FNau(d$):IF FNav(d$)="Q" k%=TRUE
157=d$
158DEF PROCbq(bj%)
159LOCALa%,f%:FOR a%=0 TO 3:f%=bj%*4+a%:an%?(f%)=a%:$(ay%+35*(f%))="":NEXT:FOR f%=bj%*3 TO bj%*3+2
160z%?(f%)=4:aa%?(f%)=0:ab%?(f%)=0:$(t%+35*(f%))="":NEXT:ENDPROC
161DEF PROCp(f%)
162IFo%(f%)<9999 o%(f%)=o%(f%)+1
163ENDPROC
164DEF FNaj(a%)
165IFa%=1 THEN ="Lively"
166IFa%=2 THEN ="Curious"
167IFa%=3 THEN ="Tired"
168="Skipped"
169DEF FNbd(l%)
170IFl%=1 THEN ="1 Music"
171IFl%=2 THEN ="2 Experiment"
172IFl%=3 THEN ="3 Quiet"
173IFl%=4 THEN ="T My own reply"
174="0 Return visit"
175DEF FNbr(a%)
176=FNbs(a%,w%(e%),y%(e%))
177DEF FNbe(a%)
178LOCALf%:f%=e%*4+a%:IFan%?(f%)=1 THEN ="Let's put that energy into a tune."
179IFan%?(f%)=2 THEN ="What happens if you change my words?"
180IFan%?(f%)=3 THEN ="We can sit quietly for a while."
181IFan%?(f%)=4 THEN =$(ay%+35*(f%))
182="Try N and type this name again."
183DEF PROCbt(a%,l%,d$)
184LOCALf%:IFe%<0 OR a%<0 OR a%>3 OR l%<0 OR l%>4 ENDPROC
185f%=e%*4+a%:d$=FNau(d$):IF(l%=4)=0 THEN 189
186IFd$="" OR LEN(d$)>34 ENDPROC
187IFd$="-" THEN l%=a%:d$=""
188GOTO 190
189d$=""
190IFan%?(f%)=l% AND $(ay%+35*(f%))=d$ ENDPROC
191an%?(f%)=l%:$(ay%+35*(f%))=d$:PROCp(3):ENDPROC
192DEF PROCcd
193LOCALa%,i%,b$,d$,ac%:a%=q%:ac%=FALSE:REPEAT:PROCv("Rules for this visitor"):PRINTTAB(2,6);r$(e%)
194PRINTTAB(2,8);"IF mood";TAB(19,8);"THEN reply":FOR i%=0 TO 3:IFi%=a% THEN PRINTTAB(1,10+i%);">"
195PRINTTAB(3,10+i%);i%;" ";FNaj(i%);TAB(19,10+i%);FNbd(an%?(e%*4+i%)):NEXT:PRINTTAB(2,15);"Result for ";FNaj(a%)
196PRINTTAB(2,16);FNbe(a%):PRINTTAB(2,18);"Visits ";o%(0);TAB(20,18);"Returns ";o%(1)
197PRINTTAB(2,19);"Phrases ";o%(2);TAB(20,19);"Rules edited ";o%(3)
198PRINTTAB(2,20);"Trials ";o%(7);TAB(20,20);"Best streak ";o%(6):PRINTTAB(2,21);"Predictions ";o%(4);"/";o%(5)
199PRINTTAB(2,23);"0-3  Edit a mood     G  Try on card":PRINTTAB(2,25);"Arrows  Test another feeling"
200PRINTTAB(2,27);"Space  Back to card          Q Quit":PRINTTAB(2,29);"D  Priority rules run before these."
201b$=FNn("0123DG Q"+CHR$(138)+CHR$(139)+CHR$(136)+CHR$(137)):IF(b$=" " OR b$="Q")=0 THEN 203
202ac%=TRUE:GOTO 219
203IF(b$="G")=0 THEN 205
204q%=a%:ac%=TRUE:GOTO 219
205IF(b$="D")=0 THEN 207
206PROCbo:GOTO 219
207IF(b$=CHR$(138) OR b$=CHR$(137))=0 THEN 209
208a%=(a%+1) MOD 4:GOTO 219
209IF(b$=CHR$(139) OR b$=CHR$(136))=0 THEN 211
210a%=(a%+3) MOD 4:GOTO 219
211a%=VAL(b$):PROCv("Change one rule"):PRINTTAB(2,7);"IF ";FNaj(a%);" THEN":PRINTTAB(2,9);FNbe(a%):FOR i%=0 TO 4
212PRINTTAB(4,12+i%*2);FNbd(i%):NEXT:PRINTTAB(2,23);"0-3 or T replaces the reply."
213PRINTTAB(2,26);"Space  Keep it               Q Quit":b$=FNn("0123T Q"):IF(b$="T")=0 THEN 218
214PROCv("Write your own reply"):PRINTTAB(2,8);"IF ";FNaj(a%);" THEN":PRINTTAB(2,10);FNbe(a%)
215PRINTTAB(2,14);"Try   Shall we start a puzzle?":PRINTTAB(2,21);"Blank keeps it. - restores default."
216PRINTTAB(2,23);"Reply (up to 34 characters)":d$=FNba(34):IF NOT k% PROCbt(a%,4,d$)
217GOTO 219
218IF INSTR("0123",b$)>0 PROCbt(a%,VAL(b$),"")
219IF NOT ac% AND NOT k% THEN PROCp(7)
220UNTIL ac% OR k%:ENDPROC
221DEF PROCce
222LOCALbk%,a%,bf%,b$,am$,ar$,ac%,i%,bg%,m%:ac%=FALSE:REPEAT:bk%=at% MOD 3:a%=(q%+at% DIV 3) MOD 4:bf%=1+(at% DIV 3) MOD 5
223PROCv("What will I say?"):PRINTTAB(2,6);r$(e%):ar$="123":IF(bk%=0)=0 THEN 227
224PRINTTAB(2,8);"Suppose my visitor chose":PRINTTAB(2,10);FNaj(a%):PRINTTAB(2,12);"Which reply would I use?":FOR i%=0 TO 4
225PRINTTAB(4,14+i%);FNbd(i%):NEXT:ar$="0123T":m%=FNaq(a%,w%(e%),y%(e%)):bg%=an%?(e%*4+a%):IFm%>0 bg%=4
226am$=MID$(ar$,bg%+1,1):PRINTTAB(2,11);FNbc(y%(e%));" voice   /   Visit ";w%(e%):GOTO 234
227IF(bk%=1)=0 THEN 231
228PRINTTAB(2,8);"My three greetings repeat in order.":PRINTTAB(2,10);"Current line ";af%+1
229PRINTTAB(2,12);"Number of G presses ";bf%:PRINTTAB(2,14);"Which line will come up?"
230PRINTTAB(2,16);"1   First    2   Second    3   Third":am$=STR$(1+(af%+bf%) MOD 3):GOTO 234
231IF(bk%=2)=0 THEN 234
232PRINTTAB(2,8);"Now someone types this name":PRINTTAB(2,10);FNav(r$(e%)):PRINTTAB(2,12);"Which voice will they hear?"
233PRINTTAB(2,15);"1  Warm     2  Formal     3  Playful":am$=STR$(y%(e%))
234PRINTTAB(2,29);"Choose or Space to leave     Q Quit":b$=FNn(ar$+" Q"):IF(b$=" " OR k%)=0 THEN 236
235ac%=TRUE:GOTO 245
236PROCbu(b$=am$):IFb$=am$ THEN PRINTTAB(2,20);"Correct!" ELSE PRINTTAB(2,20);"Check again. Answer ";am$
237IF(bk%=0)=0 THEN 239
238PRINTTAB(2,22);FNaj(a%);" -> ";FNbd(bg%):PRINTTAB(2,23);FNbr(a%):PRINTTAB(2,24);FNbi(m%):GOTO 243
239IF(bk%=1)=0 THEN 241
240PRINTTAB(2,22);"After 3 we go back to line 1.":PRINTTAB(2,23);af%+1;" + ";bf%;" -> ";am$:GOTO 243
241IF(bk%=2)=0 THEN 243
242PRINTTAB(2,22);"Case does not matter in this book.":PRINTTAB(2,23);"Page ";e%+1;" -> ";r$(e%)
243PRINTTAB(2,26);"Correct ";o%(4);"/";o%(5);TAB(23,26);"Streak ";ao%:PRINTTAB(2,29);"P  Next   Space  Back        Q Quit"
244b$=FNn("P Q"):ac%=(b$<>"P")
245UNTIL ac%:ENDPROC
246DEF PROCbu(cm%)
247at%=(at%+1) MOD 60:PROCp(5):IF(cm%)=0 THEN 251
248PROCp(4):IFao%<9999 ao%=ao%+1
249IFao%>o%(6) o%(6)=ao%
250GOTO 252
251ao%=0
252ENDPROC
253DEF FNbv(f%,a%,h%,g%)
254IF $(t%+35*(f%))="" =FALSE
255IFz%?(f%)<>4 AND z%?(f%)<>a% =FALSE
256IFaa%?(f%)=1 AND h%<>1 =FALSE
257IFaa%?(f%)>1 AND h%<aa%?(f%) =FALSE
258=ab%?(f%)=0 OR ab%?(f%)=g%
259DEF FNaq(a%,h%,g%)
260LOCALj%:j%=1
261IF(j%<=3)=0 THEN 264
262IF FNbv(e%*3+j%-1,a%,h%,g%) THEN =j%
263j%=j%+1:GOTO 261
264=0
265DEF FNbs(a%,h%,g%)
266LOCALm%:m%=FNaq(a%,h%,g%):IFm%=0 =FNbe(a%)
267=$(t%+35*(e%*3+m%-1))
268DEF FNbc(g%)
269IFg%=1 THEN ="Warm"
270IFg%=2 THEN ="Formal"
271IFg%=3 THEN ="Playful"
272="Any"
273DEF FNcn(h%)
274IFh%=1 THEN ="1"
275IFh%=2 THEN ="2+"
276IFh%=3 THEN ="3+"
277="Any"
278DEF FNbi(j%)
279IFj%=0 ="L Mood table"
280="Rule "+STR$(j%)
281DEF PROCbl
282LOCALa%,h%,g%,m%:FOR m%=0 TO 3:az%(m%)=0:NEXT:FOR a%=0 TO 3:FOR h%=1 TO 3:FOR g%=1 TO 3:m%=FNaq(a%,h%,g%):az%(m%)=az%(m%)+1
283NEXT:NEXT:NEXT:ENDPROC
284DEF PROCbw(j%,a%,h%,g%,d$)
285LOCALf%:IFe%<0 OR j%<1 OR j%>3 ENDPROC
286IFa%<0 OR a%>4 OR h%<0 OR h%>3 OR g%<0 OR g%>3 ENDPROC
287f%=e%*3+j%-1:d$=FNau(d$):IFd$="" OR LEN(d$)>34 ENDPROC
288IFd$="-" THEN d$="":a%=4:h%=0:g%=0
289IFz%?(f%)=a% AND aa%?(f%)=h% AND ab%?(f%)=g% AND $(t%+35*(f%))=d$ ENDPROC
290z%?(f%)=a%:aa%?(f%)=h%:ab%?(f%)=g%:$(t%+35*(f%))=d$:PROCp(3):ENDPROC
291DEF PROCco(j%)
292LOCALi%,l%,d$:IFe%<0 OR j%<2 OR j%>3 ENDPROC
293i%=e%*3+j%-1:IF $(t%+35*(i%))="" ENDPROC
294l%=z%?(i%):z%?(i%)=z%?(i%-1):z%?(i%-1)=l%:l%=aa%?(i%):aa%?(i%)=aa%?(i%-1):aa%?(i%-1)=l%
295l%=ab%?(i%):ab%?(i%)=ab%?(i%-1):ab%?(i%-1)=l%:d$=$(t%+35*(i%)):$(t%+35*(i%))=$(t%+35*(i%-1)):$(t%+35*(i%-1))=d$:PROCp(3)
296ENDPROC
297DEF PROCbo
298LOCALa%,h%,g%,b$,ak%,as%:a%=q%:g%=y%(e%):h%=w%(e%):IFh%>3 h%=3
299as%=(a%*3+h%-1)*3+g%-1:ak%=-1:PROCbl
300IF(NOT k%)=0 THEN 321
301PROCbx(a%,h%,g%,ak%,FALSE):b$=FNn("123UMVSP Q"):ak%=-1:IF(b$=" " OR b$="Q")=0 THEN 304
302ENDPROC
303GOTO 319
304IF(b$="1" OR b$="2" OR b$="3")=0 THEN 306
305PROCcp(VAL(b$)):PROCbl:GOTO 319
306IF(b$="U")=0 THEN 309
307PRINTTAB(2,30);"2 or 3  Move up     Space  Cancel":b$=FNn("23 Q"):IFb$="2" OR b$="3" THEN PROCco(VAL(b$)):PROCbl
308GOTO 319
309IF(b$="M")=0 THEN 311
310a%=(a%+1) MOD 4:GOTO 319
311IF(b$="V")=0 THEN 313
312h%=h% MOD 3+1:GOTO 319
313IF(b$="S")=0 THEN 315
314g%=g% MOD 3+1:GOTO 319
315IF(b$="P")=0 THEN 319
316as%=(as%+13) MOD 36:a%=as% DIV 9:h%=(as% DIV 3) MOD 3+1:g%=as% MOD 3+1:PROCbx(a%,h%,g%,-1,TRUE):b$=FNn("0123 Q")
317IF(INSTR("0123",b$)>0)=0 THEN 319
318ak%=VAL(b$):PROCbu(ak%=FNaq(a%,h%,g%))
319IF NOT k% THEN PROCp(7)
320GOTO 300
321ENDPROC
322DEF PROCbx(a%,h%,g%,ak%,cq%)
323LOCALj%,i%,ax$,m%,bm%:PROCv("Priority rules"):PRINTTAB(2,6);"All columns must match. First wins."
324PRINTTAB(5,7);"Mood";TAB(18,7);"Visit";TAB(24,7);"Voice";TAB(34,7);"/36":bm%=FALSE:ax$="":FOR j%=1 TO 3:i%=e%*3+j%-1
325PRINTTAB(2,6+j%*3);j%:IF($(t%+35*(i%))="")=0 THEN 327
326PRINTTAB(5,6+j%*3);"Write a new rule":GOTO 331
327IFaz%(j%)=0 THEN bm%=TRUE
328IFz%?(i%)=4 THEN PRINTTAB(5,6+j%*3);"Any" ELSE PRINTTAB(5,6+j%*3);FNaj(z%?(i%))
329PRINTTAB(18,6+j%*3);FNcn(aa%?(i%));TAB(24,6+j%*3);FNbc(ab%?(i%));TAB(34,6+j%*3);az%(j%):PRINTTAB(3,7+j%*3);$(t%+35*(i%))
330IF FNbv(i%,a%,h%,g%) ax$=ax$+STR$(j%)+" "
331NEXT:PRINTTAB(2,18);"Test ";FNaj(a%);TAB(20,18);h%;TAB(24,18);FNbc(g%):IF(cq%)=0 THEN 334
332PRINTTAB(2,21);"Which rule wins this time?":PRINTTAB(2,23);"1-3  Rule      0  Mood table"
333PRINTTAB(2,28);"Space  Skip                 Q Quit":ENDPROC
334m%=FNaq(a%,h%,g%):IFax$="" ax$="-"
335PRINTTAB(2,19);"Matches ";ax$;TAB(20,19);"-> ";FNbi(m%):PRINTTAB(2,20);FNbs(a%,h%,g%):IF(ak%>=0)=0 THEN 338
336IFak%=m% THEN PRINTTAB(2,22);"Correct!" ELSE PRINTTAB(2,22);"Check again. Answer ";m%
337GOTO 339
338IFbm% THEN PRINTTAB(2,22);"0 wins? Move the hidden rule up." ELSE PRINTTAB(2,22);"/36 counts wins across all tests."
339PRINTTAB(2,24);"1-3  Write or delete     U  Move up":PRINTTAB(2,26);"M  Mood   V  Visit   S  Voice"
340PRINTTAB(2,28);"P  Predict    Space  Back    Q Quit":ENDPROC
341DEF PROCcp(j%)
342LOCALa%,h%,g%,b$,d$:PROCv("Write rule "+STR$(j%)):PRINTTAB(2,6);"Pick one key on each line.":PRINTTAB(2,8);"IF mood"
343PRINTTAB(2,9);"0 Skip  1 Lively  2 Curious  3 Tired":PRINTTAB(2,10);"4 Any":PRINTTAB(2,12);"AND visit"
344PRINTTAB(2,13);"0 Any  1 First  2 Return  3 Third+":PRINTTAB(2,15);"AND voice"
345PRINTTAB(2,16);"0 Any  1 Warm  2 Formal  3 Playful":PRINTTAB(2,21);"Space  Cancel      D  Delete rule"
346PRINTTAB(2,29);"Q Quit":PRINTTAB(32,8);">":b$=FNn("01234D Q"):IF(b$="D")=0 THEN 349
347PRINTTAB(2,23);"Delete this rule?    Y Yes    N No":IF FNn("YN Q")="Y" PROCbw(j%,4,0,0,"-")
348ENDPROC
349IFk% OR b$=" " ENDPROC
350a%=VAL(b$):PRINTTAB(34,8);b$:PRINTTAB(2,21);"Space  Cancel                     ":PRINTTAB(32,12);">":b$=FNn("0123 Q")
351IFk% OR b$=" " ENDPROC
352h%=VAL(b$):PRINTTAB(34,12);b$:PRINTTAB(32,15);">":b$=FNn("0123 Q"):IFk% OR b$=" " ENDPROC
353g%=VAL(b$):PRINTTAB(34,15);b$:PRINTTAB(2,18);"THEN say   (up to 34 characters)":PRINTTAB(2,19);$(t%+35*(e%*3+j%-1))
354PRINTTAB(2,21);"Blank cancels. Type a new reply.   ":PRINTTAB(2,29);SPC(35):d$=FNba(34)
355IF NOT k% AND d$<>"-" PROCbw(j%,a%,h%,g%,d$)
356ENDPROC
