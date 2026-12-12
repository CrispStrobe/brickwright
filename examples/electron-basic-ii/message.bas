1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 1:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCAL b$,d%
6VDU 23,1,0;0;0;0;
7VDU 19,0,0,0,0,0
8VDU 19,1,2,0,0,0
9VDU 19,2,3,0,0,0
10VDU 19,3,7,0,0,0
11d%=FALSE
12PROCp
13REPEAT
14PROCq(d%)
15IF f% AND e% THEN b$=INKEY$(40) ELSE b$=GET$
16IF b$="q" OR b$="Q" VDU 23,1,1;0;0;0;:ENDPROC
17IF (b$="l" OR b$="L")=0 THEN 24
18IF (NOT f%)=0 THEN 22
19h%=d%:a%=40
20IF d% a%=0
21c$=""
22f%=NOT f%:e%=FALSE
23GOTO 32
24IF (f%)=0 THEN 27
25PROCs(b$)
26GOTO 32
27IF (b$=CHR$(136) OR b$="b" OR b$="B")=0 THEN 30
28d%=FALSE
29GOTO 32
30IF d% VDU 23,1,1;0;0;0;:ENDPROC
31d%=TRUE
32UNTIL FALSE
33ENDPROC
34DEF PROCj(d%)
35PROCp
36PROCq(d%)
37ENDPROC
38DEF PROCq(d%)
39LOCAL i%,x%,m,k%,j$,l%,n
40CLS
41IF f% d%=h%
42j$="A"
43IF d% j$="B"
44COLOUR 1:PRINT TAB(2,1);"MESSAGE - turning the page"
45GCOL 0,1
46PROCbox(204,510,872,384,0)
47PROCbox(216,522,848,360,0)
48GCOL 0,3
49PROCbox(260,578,760,244,1)
50GCOL 0,2:PROCbox(260,786,760,36,1)
51FOR i%=0 TO 1
52x%=438+404*i%
53k%=100
54IF (i%=0)<>d% k%=70
55IF (f%)=0 THEN 60
56l%=a%
57IF i%=0 l%=40-l%
58k%=INT(SQR(3600+160*l%))
59n=a%
60GCOL 0,0:PROCdisc(x%,686,k%)
61GCOL 0,3:PROCdisc(x%,686,42)
62GCOL 0,0
63FOR m=0 TO 5
64rot%=1+(m*3+n) MOD 18
65PROCdisc(x%+ASC(MID$("jhd]UKC<868<CKU]dh",rot%,1))-80,606+ASC(MID$("PYagjjgaYPG?9669?G",rot%,1)),8)
66NEXT
67NEXT
68GCOL 0,0
69PROCbox(550,646,180,80,1)
70COLOUR 2:PRINT TAB(17,10);"SIDE ";j$
71COLOUR 3
72IF f% THEN PROCt:ENDPROC
73PRINT TAB(2,30);"L  Try the recorder"
74IF (NOT d%)=0 THEN 82
75PRINT TAB(2,18);"Side A has reached the end."
76PRINT TAB(2,20);"Stop the recorder and turn the tape"
77PRINT TAB(2,21);"over without rewinding. Now play"
78PRINT TAB(2,22);"the next side from the other reel."
79PRINT TAB(2,25);"Here a key does the turning for you."
80COLOUR 2:PRINT TAB(2,28);"Space flip   Q finish"
81GOTO 94
82PRINT TAB(2,17);"Five more demonstrations"
83PRINT TAB(3,19);"PATTERNS       Find a symmetry"
84PRINT TAB(3,20);"MARSLANDER     Fly a delivery"
85PRINT TAB(3,21);"BUGZAP         Time a shot"
86PRINT TAB(3,22);"ISLAND         Change the wind"
87PRINT TAB(3,23);"PLANETS        Explore depth"
88COLOUR 1
89IF (Z%=&454C53 AND T%=8)=0 THEN 92
90PRINT TAB(2,26);"Next on your tour is PATTERNS."
91GOTO 93
92PRINT TAB(2,26);"In INTRO type G, Return, then 2."
93COLOUR 2:PRINT TAB(2,28);"Space finish   B turn back   Q quit"
94ENDPROC
95DEF PROCp
96f%=FALSE:e%=FALSE:h%=FALSE:a%=40
97g%=0:o%=0:c$=""
98ENDPROC
99DEF FNr(u%)
100IF (u%=0)=0 THEN 103
101="PATTERNS"
102GOTO 114
103IF (u%=1)=0 THEN 106
104="MARSLANDER"
105GOTO 114
106IF (u%=2)=0 THEN 109
107="BUGZAP"
108GOTO 114
109IF (u%=3)=0 THEN 112
110="ISLAND"
111GOTO 114
112IF (u%=4)=0 THEN 114
113="PLANETS"
114=""
115DEF PROCs(b$)
116IF (b$="" AND e%)=0 THEN 120
117a%=a%+1
118IF a%>=40 THEN e%=FALSE:c$="End of side. The recorder stopped."
119ENDPROC
120IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
121IF (b$="S")=0 THEN 124
122e%=FALSE:c$="Stopped. Now turn or cue the tape."
123GOTO 159
124IF (b$="N")=0 THEN 127
125g%=(g%+1) MOD 5:c$=""
126GOTO 159
127IF (b$="P")=0 THEN 140
128IF e% THEN c$="Press S before moving the tape.":ENDPROC
129IF a%=40 THEN c$="End. Turn over or rewind.":ENDPROC
130e%=TRUE
131IF (NOT h%)=0 THEN 134
132c$="Still on A. Stop and turn over."
133GOTO 139
134IF (a%=g%*8)=0 THEN 138
135o%=o% OR (2^g%)
136c$="On cue! N sets the next task."
137GOTO 139
138IF a%<g%*8 THEN c$="Too early. Stop and wind forward." ELSE c$="Too late. Stop and wind back."
139GOTO 159
140IF e% THEN c$="Press S before moving the tape.":ENDPROC
141IF (b$=" " OR b$=CHR$(13))=0 THEN 146
142h%=NOT h%
143c$="Turned. 40 - "+STR$(a%)+" = "+STR$(40-a%)
144a%=40-a%
145GOTO 157
146IF (b$="R")=0 THEN 149
147a%=0:c$="Rewound to the start of this side."
148GOTO 157
149IF (b$="F")=0 THEN 152
150a%=a%+8:c$="Fast forward by one section."
151GOTO 157
152IF (b$=CHR$(136))=0 THEN 155
153a%=a%-1:c$=""
154GOTO 157
155IF (b$=CHR$(137))=0 THEN 157
156a%=a%+1:c$=""
157IF a%>40 a%=40
158IF a%<0 a%=0
159ENDPROC
160DEF PROCt
161LOCAL i%,x%
162GCOL 0,3:MOVE 96,490:DRAW 1120,490
163FOR i%=0 TO 5
164x%=96+i%*1024 DIV 5
165MOVE x%,478:DRAW x%,502
166COLOUR 3:PRINT TAB(x% DIV 32,17);i%*8;
167IF i%<5 AND (o% AND (2^i%))<>0 THEN COLOUR 1:PRINT TAB(x% DIV 32+2,17);"OK";
168NEXT
169GCOL 0,2:PROCdisc(96+a%*1024 DIV 40,490,12)
170COLOUR 1:PRINT TAB(2,19);"Task B  ";FNr(g%);"   P @ ";g%*8
171COLOUR 3:PRINT TAB(2,21);"Position ";a%;"/40"
172IF e% THEN PRINT TAB(19,21);"PLAY" ELSE PRINT TAB(19,21);"STOP"
173IF h% AND a%<40 PRINT TAB(25,21);FNr(a% DIV 8)
174COLOUR 2:PRINT TAB(2,23);c$
175COLOUR 3
176PRINT TAB(2,25);"P Play   S Stop   Space Turn"
177PRINT TAB(2,26);"R Rewind   F +8   Left/Right -1/+1"
178PRINT TAB(2,28);"N Next task   L Back   Q Quit"
179COLOUR 1:PRINT TAB(2,30);"Practice scale in 40 units"
180ENDPROC
181DEF PROCbox(x%,y%,w%,h%,fill%)
182MOVE x%,y%
183IF fill% MOVE x%+w%,y%:PLOT 85,x%,y%+h%:PLOT 85,x%+w%,y%+h%:ENDPROC
184DRAW x%+w%,y%:DRAW x%+w%,y%+h%:DRAW x%,y%+h%:DRAW x%,y%
185ENDPROC
186DEF PROCdisc(x%,y%,r%)
187LOCAL d%
188d%=r%*41 DIV 100
189MOVE x%-r%,y%-d%:MOVE x%-r%,y%+d%
190PLOT 85,x%-d%,y%-r%:PLOT 85,x%-d%,y%+r%
191PLOT 85,x%+d%,y%-r%:PLOT 85,x%+d%,y%+r%
192PLOT 85,x%+r%,y%-d%:PLOT 85,x%+r%,y%+d%
193ENDPROC
