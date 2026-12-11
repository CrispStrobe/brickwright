1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 1:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL a$,o%,j%
6VDU 23,1,0;0;0;0;
7VDU 19,0,0,0,0,0
8VDU 19,1,2,0,0,0
9VDU 19,2,3,0,0,0
10VDU 19,3,7,0,0,0
11j%=0
12IF Z%=&454C53 j%=FNs(S%)
13o%=j% MOD 4
14PROCt
15REPEAT
16PROCu(j%,o%)
17a$=GET$
18IF (a$="L" OR a$="l")=0 THEN 21
19PROCv
20IF p% a$="Q"
21IF a$="n" OR a$="N" o%=(o%+1) MOD 4
22UNTIL a$=" " OR a$=CHR$(13) OR a$="q" OR a$="Q"
23IF (a$=" " OR a$=CHR$(13))=0 THEN 26
24PROCw
25a$=GET$
26VDU 23,1,1;0;0;0;
27ENDPROC
28DEF FNs(z%)
29LOCAL i%,d%
30d%=0
31FOR i%=0 TO 16
32IF (z% AND (2^i%))<>0 d%=d%+1
33NEXT
34=d%
35DEF PROCu(j%,o%)
36LOCAL i%,x%
37CLS
38COLOUR 1:PRINT TAB(2,2);"BANDENDE"
39COLOUR 3:PRINT TAB(2,5);"Vom Tastendruck zum Programm"
40IF (j%>0)=0 THEN 49
41PRINT TAB(2,8);"Programme besucht   ";j%;" / 17"
42FOR i%=0 TO 16
43x%=72+i%*66
44GCOL 0,1
45PROCbox(x%,670,48,32,0)
46IF i%<j% PROCbox(x%,670,48,32,1)
47NEXT
48GOTO 51
49PRINT TAB(2,8);"Ein Bild, ein Lied, ein Raetsel..."
50PRINT TAB(2,10);"Was wuerdest du aendern?"
51COLOUR 2:PRINT TAB(2,14);"PROBIER ES AUS    ";o%+1;" / 4"
52COLOUR 3
53IF (o%=0)=0 THEN 57
54PRINT TAB(2,17);"Setze in de-piano.bas pianoTempo%=90."
55PRINT TAB(2,19);"Wie klingt die Melodie jetzt?"
56GOTO 67
57IF (o%=1)=0 THEN 61
58PRINT TAB(2,17);"In de-clock.bas roten Zeiger kuerzen."
59PRINT TAB(2,19);"Welcher Zeiger ist nun am laengsten?"
60GOTO 67
61IF (o%=2)=0 THEN 65
62PRINT TAB(2,17);"Halbiere sketchStep% in de-sketch.bas"
63PRINT TAB(2,19);"Gelingt dir eine kleinere Treppe?"
64GOTO 67
65PRINT TAB(2,17);"Schreib in de-keyboard.bas einen Satz"
66PRINT TAB(2,19);"zum Ueben fuer jemand anderen."
67COLOUR 1:PRINT TAB(2,24);"N andere Idee    Leertaste Abschied"
68COLOUR 3:PRINT TAB(2,27);"Q Ende"
69COLOUR 2:PRINT TAB(2,29);"L  Gestalte deinen Abschied"
70ENDPROC
71DEF PROCw
72CLS
73COLOUR 1
74PRINT TAB(9,15);"Bis zum naechsten Mal!"
75SOUND 17,-7,81,3
76SOUND 1,-7,69,3
77SOUND 1,-7,53,6
78COLOUR 3
79PRINT TAB(8,28);"Eine Taste zum Beenden"
80ENDPROC
81DEF PROCt
82p%=FALSE:r%=FALSE
83PROCaa
84ENDPROC
85DEF PROCaa
86k$="Bis zum naechsten Mal!"
87e%=3:f%=81:g%=1:l%=0
88ENDPROC
89DEF PROCq(b$,d%,h%,m%)
90IF LEN(b$)>22 OR b$="" OR INSTR(b$,CHR$(34))>0 ENDPROC
91IF d%<1 OR d%>6 OR h%<53 OR h%>129 OR m%<1 OR m%>3 ENDPROC
92IF b$=k$ AND d%=e% AND h%=f% AND m%=g% ENDPROC
93ab$=k$:ac%=e%:ad%=f%:ae%=g%
94r%=TRUE
95k$=b$:e%=d%:f%=h%:g%=m%:l%=0
96ENDPROC
97DEF PROCaf(a$)
98LOCAL d%,h%,m%,n%
99d%=e%:h%=f%:m%=g%
100IF (a$="Q")=0 THEN 103
101p%=TRUE
102GOTO 132
103IF (a$="D")=0 THEN 106
104PROCq("Bis zum naechsten Mal!",3,81,1)
105GOTO 132
106IF (a$="U")=0 THEN 109
107IF r% PROCq(ab$,ac%,ad%,ae%)
108GOTO 132
109IF (a$="R" OR a$="S")=0 THEN 117
110n%=l%+1
111IF a$="R" OR n%>e% n%=1
112REPEAT
113IF n%=1 THEN SOUND 17,-7,f%,3 ELSE SOUND 1,-7,f%,3
114l%=n%:n%=n%+1
115UNTIL a$="S" OR n%>e%
116GOTO 132
117IF (a$=CHR$(136))=0 THEN 120
118d%=d%-1
119GOTO 131
120IF (a$=CHR$(137))=0 THEN 123
121d%=d%+1
122GOTO 131
123IF (a$=CHR$(139))=0 THEN 126
124h%=h%+4
125GOTO 131
126IF (a$=CHR$(138))=0 THEN 129
127h%=h%-4
128GOTO 131
129IF (a$="1" OR a$="2" OR a$="3")=0 THEN 131
130m%=VAL(a$)
131PROCq(k$,d%,h%,m%)
132ENDPROC
133DEF PROCv
134LOCAL a$
135REPEAT
136PROCag
137a$=GET$
138IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
139IF (a$=CHR$(13))=0 THEN 143
140PROCah
141p%=TRUE
142GOTO 144
143IF a$="E" THEN PROCai ELSE PROCaf(a$)
144UNTIL a$=" " OR p%
145ENDPROC
146DEF PROCai
147LOCAL a$,b$,c%
148b$=""
149REPEAT
150COLOUR 3:PRINT TAB(1,24);"22 Zeichen ohne Anfuehrungszeichen. "
151PRINT TAB(1,25);SPC(37)
152PRINT TAB(1,25);">";b$;"_"
153PRINT TAB(1,26);"Enter uebernimmt. Leer behaelt Text."
154a$=GET$:c%=ASC(a$)
155IF (c%=8 OR c%=127)=0 THEN 158
156IF LEN(b$)>0 b$=LEFT$(b$,LEN(b$)-1)
157GOTO 159
158IF ((c%>=32 AND c%<=126 AND c%<>34) OR c%>=192) AND LEN(b$)<22 b$=b$+a$
159UNTIL c%=13
160PROCq(b$,e%,f%,g%)
161ENDPROC
162DEF PROCag
163LOCAL i%,x%,y%
164CLS
165COLOUR 1:PRINT TAB(1,1);"BYE   /   BASIC-Werkstatt"
166COLOUR 3
167PRINT TAB(2,4);"10 COLOUR ";g%
168PRINT TAB(2,5);"20 FOR I%=1 TO ";e%
169PRINT TAB(2,6);"30 PRINT ";CHR$(34);k$;CHR$(34)
170PRINT TAB(2,7);"40 SOUND 1,-7,";f%;",3"
171PRINT TAB(2,8);"50 NEXT"
172COLOUR 2
173PRINT TAB(1,11);"AUSGABE";TAB(22,11);"I% = ";l%;" / ";e%
174IF (l%=0)=0 THEN 177
175COLOUR 3:PRINT TAB(2,15);"Druecke S. Was wird R tun?"
176GOTO 184
177COLOUR g%
178FOR i%=1 TO l%
179PRINT TAB(2,12+i%);k$
180x%=844+(f%-53)*4:y%=1024-(13+i%)*32+12
181GCOL 0,g%:PROCdisc(x%,y%,11)
182MOVE x%+11,y%:DRAW x%+11,y%+21
183NEXT
184COLOUR 2
185IF (l%=e%)=0 THEN 188
186PRINT TAB(1,21);"Schleife beendet. S startet neu."
187GOTO 189
188PRINT TAB(1,21);"Naechster Durchlauf ";l%+1
189COLOUR 3
190PRINT TAB(1,24);"E Text    1-3 Farbe    D Standard"
191PRINT TAB(1,25);"Links/Rechts Anzahl  Auf/Ab Tonhoehe"
192PRINT TAB(1,26);"S Schritt  R Start  U Vor/Zurueck"
193COLOUR 1:PRINT TAB(1,29);"Enter Finale   Leer Zurueck   Q Ende"
194ENDPROC
195DEF PROCah
196LOCAL i%,x%,y%,a$
197CLS
198COLOUR g%
199x%=(40-LEN(k$)) DIV 2
200FOR i%=1 TO e%
201y%=14-e%+2*i%
202PRINT TAB(x%,y%);k$
203SOUND 1,-7,f%,3
204NEXT
205COLOUR 3:PRINT TAB(8,28);"Eine Taste zum Beenden"
206a$=GET$
207ENDPROC
208DEF PROCbox(x%,y%,w%,h%,fill%)
209MOVE x%,y%
210IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
211DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
212ENDPROC
213DEF PROCdisc(x%,y%,r%)
214LOCAL i%,d%
215FOR i%=-r% TO r% STEP 4
216d%=SQR(r%*r%-i%*i%)
217MOVE x%-d%,y%+i%:DRAW x%+d%,y%+i%
218NEXT
219ENDPROC
