1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5VDU 23,1,0;0;0;0;:DIMw% 703,v% 703,q% 1201,u% 511,d%(7):d%(0)=32:d%(1)=1:d%(2)=-32:d%(3)=-1
6d%(4)=33:d%(5)=-31:d%(6)=-33:d%(7)=31:PROCcode:r$="BEST":quit%=0:auto%=0:cmd%=0:last$="":PROCmap(1):REPEAT:PROCshow
7IF(cmd%)=0 THEN 14
8IF(auto%)=0 THEN 12
9k%=INKEY(4):IFk%<0 THEN PROCstep ELSE auto%=0
10IFk%=81 OR k%=113 quit%=-1
11GOTO 13
12PROCrun(FNline)
13GOTO 24
14IFrun% AND st%=0 THEN k%=INKEY(3) ELSE k%=GET
15IFk%>=97 AND k%<=122 k%=k%-32
16IFk%>=136 AND k%<=139 k%=ASC(MID$("ADSW",k%-135,1))
17k$=CHR$(k% AND 255):IFk$="Q" quit%=-1
18IFk%=13 PROCwalk:cmd%=-1
19IF(k$="T")=0 THEN 22
20IFwalk% THEN walk%=0:PROCclear ELSE PROCwalk
21GOTO 23
22IFwalk% THEN PROCkey ELSE PROCedit
23IFrun% AND st%=0 PROCnext
24UNTIL quit%:VDU 23,1,1;0;0;0;:CLS:ENDPROC
25DEF PROCmap(n%)
26LOCALi%,j%,x%,y%,s$:RESTORE:FOR i%=1 TO n%:READs%,e%,s$:NEXT:a%=15:b%=9:IFn%>7 a%=30:b%=20
27FOR i%=0 TO 700 STEP 4:w%!i%=&80808080:NEXT:i%=0:FOR y%=1 TO b%:FOR x%=1 TO a%
28IF(x%-1) MOD 6=0 i%=i%+1:j%=ASC(MID$(s$,i%,1))-48
29w%?(32*y%+x%)=(j% AND 1)*128:j%=j% DIV 2:NEXT:NEXT:p%=s%:walk%=0:resume%=0:PROCclear:ENDPROC
30DEF PROCclear
31run%=0:st%=-1:full%=-1:ENDPROC
32DEF PROCedit
33LOCALz%:IFk%>=48 AND k%<=57 THEN PROCmap(k%-48-10*(k%=48)):ENDPROC
34IFk$="C" PROCmap(2-9*(a%=30)):ENDPROC
35IFk$="R" PROCmap(1):ENDPROC
36IFk$="X" PROCclear:ENDPROC
37IF(k$="P" OR k$="N")=0 THEN 41
38IFst%<>0 PROCstart(s%)
39IFk$="N" THEN run%=0:PROCnext ELSE run%=NOT run%
40ENDPROC
41z%=p%:IFk$="W" z%=p%+32
42IFk$="A" z%=p%-1
43IFk$="S" z%=p%-32
44IFk$="D" z%=p%+1
45IF FNin(z%) p%=z%
46IFk$<>" " AND k$<>"B" AND k$<>"E" ENDPROC
47IFp%=s% OR p%=e% ENDPROC
48IFk$=" " w%?p%=(w%?p% AND 128) EOR 128
49IFk$="B" s%=p%:w%?p%=0
50IFk$="E" e%=p%:w%?p%=0
51resume%=0:PROCclear:ENDPROC
52DEF FNin(j%)
53=j% MOD 32>0 AND j% MOD 32<=a% AND j% DIV 32>0 AND j% DIV 32<=b%
54DEF PROCstart(j%)
55CALL init%:v%?j%=5:!q%=v%+j%-32:!&70=q%:!&72=q%+2:!&76=v%+e%-32:st%=0:len%=0:full%=-1:ENDPROC
56DEF PROCnext
57?&78=0:CALL one%:st%=?&78:IFst%=1 PROCpath
58ENDPROC
59DEF PROCpath
60LOCALj%,c%:j%=e%:len%=0:hint%=-1
61IF((v%?j% AND 7)<>5)=0 THEN 63
62c%=(v%?j% AND 7)-1:hint%=c% EOR 1:v%?j%=14:j%=j%-d%(hint%):len%=len%+1:GOTO 61
63ENDPROC
64DEF PROCbest
65PROCstart(m%):CALL all%:hint%=-1:len%=-1:IF ?&78=1 PROCpath
66PROCclear:ENDPROC
67DEF PROCwalk
68walk%=-1:PROCclear:IF NOT resume% PROCreset ELSE PROCstop
69ENDPROC
70DEF PROCreset
71LOCALi%:FOR i%=0 TO 700 STEP 4:w%!i%=w%!i% AND &80808080:NEXT
72m%=s%:angle%=0:steps%=0:free%=0:mark%=42:down%=-1:undo%=0:top%=0:resume%=-1:PROCbest:best%=len%:PROCstop
73h$="Finde E. Drehen kostet nichts.":IFbest%<0 h$="Kein Weg. T zum Bearbeiten."
74ENDPROC
75DEF PROCstop
76auto%=0:CALL wipe%:ENDPROC
77DEF PROCsave
78u%!top%=m%+1024*(angle%+8*(mark%+128*(ABS(down%)+2*(w%?m% AND 127)))):top%=(top%+4) MOD 512:IFundo%<128 undo%=undo%+1
79ENDPROC
80DEF PROCundo
81LOCALj%:IFundo%=0 h$="Nichts zum Zuruecknehmen.":ENDPROC
82top%=(top%+508) MOD 512:undo%=undo%-1:j%=u%!top%:IFm%<>j% MOD 1024 steps%=steps%-1
83m%=j% MOD 1024:angle%=j% DIV 1024 MOD 8:mark%=j% DIV 8192 MOD 128:down%=-(j% DIV 1048576 MOD 2)
84w%?m%=(w%?m% AND 128)+j% DIV 2097152:h$="Aktion zurueckgenommen.":ENDPROC
85DEF PROCturn(n%)
86LOCALj%:PROCsave:j%=(2*(angle% MOD 4)+angle% DIV 4+n%+8) MOD 8:angle%=j% DIV 2+4*(j% MOD 2):h$="Richtung "+FNdir(angle%)
87ENDPROC
88DEF FNdir(j%)
89=MID$("N O S W NOSOSWNW",1+2*j%,2)
90DEF PROCgo
91LOCALj%:j%=m%+d%(angle%):blocked%=-1:IF NOT FNin(j%) h$="Kartenrand.":ENDPROC
92IF NOT free% AND w%?j%>=128 h$="Wand voraus. Drehen oder Tipp holen.":ENDPROC
93PROCsave:blocked%=0:IFdown% w%?m%=(w%?m% AND 128)+mark%
94m%=j%:steps%=steps%+1:h$="Folge der Spur.":IFm%<>e% ENDPROC
95auto%=0:h$="Ziel! Umwege "+STR$(steps%-best%):IFsteps%=best% h$="Ziel! Ein kuerzester Weg."
96IFfree% h$="Frei. Keine Wertung."
97ENDPROC
98DEF PROCkey
99IFk$="R" PROCreset:ENDPROC
100IFk$="U" PROCundo:ENDPROC
101IF(k$="G")=0 THEN 104
102IFfree% THEN PROCreset ELSE free%=-1:h$="Durch Waende gehen."
103ENDPROC
104IFm%=e% ENDPROC
105IFk$="A" PROCturn(-2)
106IFk$="D" PROCturn(2)
107IFk$="S" PROCturn(4)
108IFk$="W" OR k$=" " PROCgo
109IFk$<>"H" ENDPROC
110IFfree% h$="Erst SAFE eingeben.":ENDPROC
111PROCbest:IFhint%<0 h$="Kein Weg.":ENDPROC
112h$="Tipp "+FNdir(hint%)+"  "+STR$(len%)+" Schritte":ENDPROC
113DEF PROCshow
114LOCALi%,j%,y%,x%,g%,a$:IFfull% CLS
115IF(walk%)=0 THEN 123
116PRINTTAB(0,0);"SOLVER  X ";m% MOD 32;" Y ";m% DIV 32;"  ";FNdir(angle%);"  ";CHR$(mark%);" ";MID$("PUPD",1-2*down%,2);SPC(5)
117PRINT "Schritte ";steps%;"   Minimum ";best%;"  ";MID$("SAFEFREE",1-4*free%,4);SPC(4):PRINTTAB(0,26);h$;SPC(39-LEN(h$));
118IF(cmd%)=0 THEN 121
119PRINTTAB(0,27);"H Hilfe  ? Tipp  Z zurueck  Q Ende":PRINT "LAB   RULE ";r$;"   STEP   GO   RESET"
120PRINT "Enter fuer Tasten   Oben letzte Zeile":GOTO 122
121PRINTTAB(0,27);"WASD   H Tipp  U zurueck  R Reset":PRINT "G Free/Safe   T Editor   Q Ende":PRINT "Enter fuer Befehle"
122GOTO 129
123PRINTTAB(0,0);"SOLVER  X ";p% MOD 32;" Y ";p% DIV 32;SPC(4):PRINTTAB(0,1);"WASD  Leer Wand  B/E  C leer  1-9 0"
124PRINTTAB(0,26);"P Start/Pause  N Schritt  X Stop  Q Ende":PRINT "T gehen   Enter fuer Befehle"
125IFst%=-1 PRINT "Baue ein Labyrinth oder suche."
126IFst%=0 PRINT "Besucht ";((!&70 AND 65535)-q%) DIV 2;"  Rand ";((!&72 AND 65535)-(!&70 AND 65535)) DIV 2;SPC(5)
127IFst%=1 PRINT "Kuerzester Weg = ";len%;SPC(10)
128IFst%=255 PRINT "Kein Weg. Aendere eine Wand."
129x%=(40-a%) DIV 2:y%=14+b% DIV 2:IF(full%)=0 THEN 132
130FOR i%=1 TO b%:PRINTTAB(x%,y%-i%);:!&78=v%+32*i%:!&7A=w%+32*i%:?&7C=a%+1:?&7D=st%:CALL row%:NEXT
131PROCput(s%,"S"):PROCput(e%,"E")
132IF(walk%)=0 THEN 134
133PROCput(m%,MID$("^>v<1234",angle%+1,1)):GOTO 135
134MOVE(x%+p% MOD 32-1)*32,1020-(y%-p% DIV 32)*32:GCOL 3,1:PLOT1,28,0:PLOT1,0,-28:PLOT1,-28,0:PLOT1,0,28
135full%=-1:ENDPROC
136DEF PROCput(j%,a$)
137PRINTTAB(x%+j% MOD 32-1,y%-j% DIV 32);a$;:ENDPROC
138DEF FNline
139LOCALl$,k%:REPEAT:PRINTTAB(0,30);">";RIGHT$(l$,37);SPC(38-LEN(RIGHT$(l$,37)));:k%=GET:IFk%=139 l$=last$
140IFk%>=97 AND k%<=122 k%=k%-32
141IF(k%=8 OR k%=127) AND LEN(l$)>0 l$=LEFT$(l$,LEN(l$)-1)
142IFk%>=32 AND k%<=126 AND LEN(l$)<121 l$=l$+CHR$(k%)
143UNTIL k%=13:=l$
144DEF FNtrim(a$)
145IF(LEFT$(a$,1)=" ")=0 THEN 147
146a$=MID$(a$,2):GOTO 145
147IF(RIGHT$(a$,1)=" ")=0 THEN 149
148a$=LEFT$(a$,LEN(a$)-1):GOTO 147
149=a$
150DEF FNnum(a$)
151LOCALi%:a$=FNtrim(a$):IFa$="I" THEN =iter%
152IFa$="" OR LEN(a$)>3 THEN =-1
153i%=1
154IF(i%<=LEN(a$))=0 THEN 157
155IF INSTR("0123456789",MID$(a$,i%,1))=0 THEN =-1
156i%=i%+1:GOTO 154
157=VAL(a$)
158DEF FNexpr(a$)
159LOCALi%,j%,n%,op$,c$,x%,y%:j%=1:op$="+":a$=a$+"+":i%=1
160IF(i%<=LEN(a$))=0 THEN 169
161c$=MID$(a$,i%,1):IF(INSTR("+-*",c$))=0 THEN 168
162n%=FNnum(MID$(a$,j%,i%-j%)):IFn%<0 THEN =-1
163IF(op$="*")=0 THEN 165
164y%=y%*n%:GOTO 166
165x%=x%+y%:y%=n%:IFop$="-" y%=-n%
166IF ABS(x%)>999 OR ABS(y%)>999 THEN =-1
167j%=i%+1:op$=c$
168i%=i%+1:GOTO 160
169=x%+y%
170DEF PROCrun(l$)
171LOCALi%,j%,n%,a$,b$,c$,k$,rep%,go%,count%:l$=FNtrim(l$):IFl$="Q" quit%=-1:ENDPROC
172IFl$="H" PROChelp:ENDPROC
173IFl$="LAB" PROClab:ENDPROC
174IFl$="STEP" OR l$="GO" auto%=(l$="GO"):PROCstep:ENDPROC
175PROCstop:IFl$="" cmd%=0:ENDPROC
176IFl$="?" k$="H":PROCkey:PROCstop:ENDPROC
177IFl$="Z" OR l$="UNDO" PROCundo:ENDPROC
178IFl$="RESET" PROCreset:ENDPROC
179IFl$="FREE" free%=-1:h$="Waende offen.":ENDPROC
180IF(l$="SAFE")=0 THEN 183
181IFfree% PROCreset
182ENDPROC
183IF(LEFT$(l$,5)="RULE ")=0 THEN 187
184a$=FNtrim(MID$(l$,6)):h$="Beispiel RULE RFLB":IF LEN(a$)<>4 ENDPROC
185IFa$<>"BEST" AND INSTR(a$,"F")*INSTR(a$,"L")*INSTR(a$,"R")*INSTR(a$,"B")=0 ENDPROC
186r$=a$:h$=r$+"  STEP / GO":ENDPROC
187iter%=-1:IF(LEFT$(l$,4)="BIG ")=0 THEN 191
188n%=FNnum(MID$(l$,5)):h$="BIG 0-3":IFn%<0 OR n%>3 ENDPROC
189IFn%=0 THEN PROCmap(11) ELSE PROCmap(n%+7)
190PROCwalk:ENDPROC
191h$="Zeile pruefen. H fuer Hilfe.":IF LEN(l$)>120 ENDPROC
192last$=l$:rep%=1:IF(LEFT$(l$,11)="FOR I=1 TO " AND RIGHT$(l$,5)=":NEXT")=0 THEN 196
193i%=INSTR(l$,":"):IFi%<13 ENDPROC
194rep%=FNnum(MID$(l$,12,i%-12)):IFrep%<1 OR rep%>36 ENDPROC
195iter%=1:l$=MID$(l$,i%+1,LEN(l$)-i%-5)
196go%=0:blocked%=0
197IF(go%<=1)=0 THEN 235
198IFiter%>0 iter%=1
199j%=1
200IF(j%<=rep%)=0 THEN 234
201b$=l$:count%=0
202IF(b$<>"")=0 THEN 232
203i%=INSTR(b$+":",":"):n%=INSTR(b$+";",";"):IFn%<i% i%=n%
204a$=FNtrim(LEFT$(b$,i%-1)):b$=MID$(b$,i%+1):count%=count%+1
205IFcount%>16 OR a$="" OR RIGHT$(l$,1)=":" OR RIGHT$(l$,1)=";" ENDPROC
206IF(LEFT$(a$,4)="PROC")=0 THEN 208
207a$=MID$(a$,5):i%=INSTR(a$,"("):IFi%>0 AND RIGHT$(a$,1)=")" a$=LEFT$(a$,i%-1)+" "+MID$(a$,i%+1,LEN(a$)-i%-1)
208i%=INSTR(a$+" "," "):k$=LEFT$(a$,i%-1):c$=FNtrim(MID$(a$,i%+1)):n%=FNexpr(c$):IF(k$="GETMAZE" OR k$="MAZE")=0 THEN 211
209IFcount%<>1 OR b$<>"" OR iter%>0 OR n%<1 OR n%>7 ENDPROC
210PROCmap(n%):PROCwalk:ENDPROC
211IFm%=e% ENDPROC
212IF(k$="CHANGEPAINT" OR k$="PAINT")=0 THEN 217
213IF LEN(c$)=3 AND LEFT$(c$,1)=CHR$(34) AND RIGHT$(c$,1)=CHR$(34) c$=MID$(c$,2,1)
214IF LEN(c$)<>1 OR ASC(c$)=34 ENDPROC
215IFgo% PROCsave:mark%=ASC(c$):h$="PAINT "+c$
216GOTO 231
217IF(k$="PENUP" OR k$="PU" OR k$="PENDOWN" OR k$="PD")=0 THEN 221
218IFc$<>"" ENDPROC
219IFgo% PROCsave:down%=(k$="PD" OR k$="PENDOWN"):h$=k$
220GOTO 231
221IFn%<1 OR n%>999 ENDPROC
222IF(k$="FORWARD" OR k$="F")=0 THEN 227
223IF(go% AND n%>0 AND NOT blocked% AND m%<>e%)=0 THEN 225
224PROCgo:n%=n%-1:GOTO 223
225IFblocked% ENDPROC
226GOTO 231
227IFk$<>"L" AND k$<>"R" AND k$<>"LEFT" AND k$<>"RIGHT" ENDPROC
228IFn% MOD 45 OR n%>360 OR (n% MOD 90<>0 AND NOT free%) ENDPROC
229IF LEFT$(k$,1)="L" n%=-n%
230IFgo% PROCturn(n% DIV 45)
231GOTO 202
232IFiter%>0 iter%=iter%+1
233j%=j%+1:GOTO 200
234go%=go%+1:GOTO 197
235ENDPROC
236DEF PROChelp
237CLS:PRINT "SOLVER   Befehle":PRINT "MAZE 1-7   BIG 1-3   BIG 0 leer":PRINT "R 90 rechts  L 90 links  F 3 vor"
238PRINT "MAZE 4":PRINT "R 90:F 9:L 90:F 6:L 90:F 7":PRINT "? Tipp   Z zurueck   RESET":PRINT "PU Stift hoch   PD Stift ab"
239PRINT "PAINT X   FREE durch Waende":PRINT "PROCRIGHT(45):PROCFORWARD(3)":PRINT "SAFE Neustart mit Waenden"
240PRINT "FOR I=1 TO 3:F I:NEXT":PRINT "Max. 120 Zeichen, 16 Aktionen":PRINT "LAB 24 Regeln vergleichen"
241PRINT "RULE RFLB   STEP   GO   RULE BEST":PRINT "Taste fuer Rueckkehr":k%=GET:ENDPROC
242DEF PROCbot(a$,z%,face%,many%)
243LOCALi%:FOR i%=0 TO 3:rel%?i%=INSTR("FRBL",MID$(a$,i%+1,1))-1:NEXT:!&70=w%+z%-32:!&72=q%+z%-32:!&74=w%+e%-32:!&76=0
244?&78=face%:?&79=many%:CALL bot%:ENDPROC
245DEF PROCstep
246LOCALn%:IFfree% OR m%=e% auto%=0:h$="SAFE / RESET":ENDPROC
247IF(r$="BEST")=0 THEN 249
248PROCbest:GOTO 250
249PROCbot(r$,m%,angle%,0):hint%=?&78
250IFhint%<0 OR hint%=255 auto%=0:h$="Schleife oder Falle. RULE wechseln.":ENDPROC
251n%=(hint%-angle%+4) MOD 4:IFn%<>0 PROCturn(2*n%)
252PROCgo:ENDPROC
253DEF PROClab
254LOCALi%,j%,k%,a$,b$,z%,n%,good%,opt%:CLS:PRINT "SOLVER   LAB   S -> E":PRINT "Reihenfolge der Richtungen"
255PRINT "F vor  R rechts  L links  B zurueck":PRINT "* Minimum   - Schleife oder Falle":b$="RFLB":n%=0:FOR i%=1 TO 4
256FOR j%=1 TO 4:FOR k%=1 TO 4:IF(i%<>j% AND i%<>k% AND j%<>k%)=0 THEN 262
257a$=MID$(b$,i%,1)+MID$(b$,j%,1)+MID$(b$,k%,1)+MID$(b$,10-i%-j%-k%,1):PRINTTAB(2+19*(n% DIV 12),6+n% MOD 12);a$;"  ";
258CALL wipe%:PROCbot(a$,s%,0,1):z%=!&76 AND 65535:IF(?&78=255)=0 THEN 260
259PRINT "-";:GOTO 261
260good%=good%+1:PRINTz%;:IFz%=best% opt%=opt%+1:PRINT "*";
261n%=n%+1
262NEXT:NEXT:NEXT:PRINTTAB(0,20);"Geloest ";good%;"/24   Optimal ";opt%:PRINT "RULE RFLB  STEP  GO"
263PRINT "RESET   RULE LFRB  GO":PRINT "RULE BEST  nutzt die Karte":PRINT "Taste fuer Rueckkehr":PROCstop:k%=GET:ENDPROC
264DEF PROCcode
265LOCALi%:DIMmc% 367,ofs% 3,rel% 3,turn% 3,bit% 3:!ofs%=&21401F00:!turn%=&1F002140:!bit%=&08040201:FOR i%=0 TO 2 STEP 2
266P%=mc%:[OPT i%:.init% LDX #0:.lp% LDA w%,X:AND #128:STA v%,X:LDA w%+256,X:AND #128:STA v%+256,X:CPX #192:BCS tail%
267LDA w%+512,X:AND #128:STA v%+512,X:.tail% INX:BNE lp%:RTS:.one% LDY #0:LDA (&70),Y:STA &74:INY:LDA (&70),Y:STA &75
268JSR inc%:LDY #32:LDA (&74),Y:ORA #8:STA (&74),Y:LDA &74:CMP &76:BNE expand%:LDA &75:CMP &77:BNE expand%:INC &78:RTS
269.expand% LDX #3:.try% LDY ofs%,X:LDA (&74),Y:BNE skip%:TXA:EOR #3:CLC:ADC #1:STA (&74),Y:TYA:LDY #0:CLC:ADC &74:STA (&72),Y
270INY:LDA &75:ADC #0:STA (&72),Y:SEC:LDY #0:LDA (&72),Y:SBC #32:STA (&72),Y:INY:LDA (&72),Y:SBC #0:STA (&72),Y
271INC &72:BNE plus%:INC &73:.plus% INC &72:BNE skip%:INC &73:.skip% DEX:BPL try%
272LDA &70:CMP &72:BNE ok%:LDA &71:CMP &73:BNE ok%:DEC &78:.ok% RTS:.inc% INC &70:BNE inc2%:INC &71
273.inc2% INC &70:BNE ok%:INC &71:RTS:.all% JSR one%:LDA &78:BEQ all%:RTS:.row% LDY #1:.cell% LDA (&7A),Y:BMI wall%
274LDX &7D:BMI trail%:LDA (&78),Y:BEQ blank%:CMP #14:BEQ route%:CMP #8:BCS seen%:LDA #43:BNE put%:.seen% LDA #111:BNE put%
275.route% LDA #42:BNE put%:.trail% CMP #0:BEQ blank%:BNE put%:.wall% LDA #35:BNE put%:.blank% LDA #46
276.put% JSR &FFEE:INY:CPY &7C:BCC cell%:RTS:.wipe% LDX #0:LDA #0:.zero% STA q%,X:STA q%+256,X:STA q%+448,X:INX:BNE zero%:RTS
277.bot% LDX &78:LDY #32:LDA (&72),Y:AND bit%,X:BNE fail%:LDA (&72),Y:ORA bit%,X:STA (&72),Y:LDX #0
278.look% LDA rel%,X:CLC:ADC &78:AND #3:STA &7A:TAY:LDA turn%,Y:TAY:LDA (&70),Y:BPL found%:INX:CPX #4:BCC look%
279.fail% LDA #255:STA &78:RTS:.found% LDA &7A:STA &78:TYA:SEC:SBC #32:STA &7B:LDX #0:CMP #128:BCC positive%:DEX
280.positive% CLC:ADC &70:STA &70:TXA:ADC &71:STA &71:CLC:LDA &7B:ADC &72:STA &72:TXA:ADC &73:STA &73
281INC &76:BNE moved%:INC &77:.moved% LDA &70:CMP &74:BNE test%:LDA &71:CMP &75:BEQ ok2%:.test% LDA &79:BNE bot%:.ok2% RTS:]
282NEXT:IF P%>mc%+368 STOP
283ENDPROC
284DATA 33,303,"000oo3000no7000oo3000no7000"
285DATA 33,303,"000000000000000000000000000"
286DATA 33,303,"8R00008R08R08R08R08R00008R0"
287DATA 68,262,"000000000000oo0000000000000"
288DATA 33,303,"DE1DD14E1@E1DE1DE0D51DA1DE1"
289DATA 161,175,"000ZZ2000ZZ2000ZZ2000ZZ2000"
290DATA 161,175,"000DE1DE1DE1DE1DE1DE1DE1000"
291DATA 68,454,"000000000000000oooon@842P00000kooo_@842Q0000Loooon@842P00000koooo@842Q00000oooon@842P000000000000000"
292DATA 33,670,"2PPPPj_^jj:XZ2RZ^Z__XP:8X_ojk[R0R8Xjk_^_28XXPnoZk^0822Zk[on[8:20Xnjjo_22:8P^o[[o80X:Xjo_j[20020ooooO"
293DATA 33,336,"00000noooK2000@ZoooG:000DZoo_EZ000EZjoOEZ20@EZ20@EZ200EZ20@EZnoOE:000EZoooA:000DjoooG0000@noooO00000"
294DATA 33,670,"0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000"
