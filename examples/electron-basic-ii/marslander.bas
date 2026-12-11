1REM SPDX-License-Identifier: BSD-3-Clause
2MODE 4:save%=@%:@%=0:A%=4:X%=1:Y%=0:arrows%=(USR(&FFF4) AND &FF00) DIV 256:PROCmain:A%=4:X%=arrows%:Y%=0:CALL &FFF4:@%=save%
3END
4DEF PROCmain
5LOCALb$,br%,u%,ac%,cv%,bs%,dv%,dw%:VDU 23,1,0;0;0;0;:PROCfb:PROCbt:PROCai:u%=TIME:ac%=0:bs%=TIME:REPEAT
6b$=INKEY$(1):IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
7IF(b$="M")=0 THEN 9
8PROCfc:sky%=0:PROCai:u%=TIME:bs%=u%
9IF(b$="L")=0 THEN 11
10PROCfd:sky%=0:PROCai:u%=TIME:bs%=u%
11IFb$="Q" bh%=TRUE
12IF(b$="R")=0 THEN 14
13PROCbt:ac%=0:u%=TIME:PROCai
14IF(b$="E")=0 THEN 16
15PROCbt:ba%=TRUE:af%=1:PROCcw:ac%=0:u%=TIME:PROCai
16IF(b$="S")=0 THEN 18
17PROCfe:ac%=0:u%=TIME:PROCai
18IF(b$="T")=0 THEN 23
19IF(an%)=0 THEN 21
20an%=FALSE:GOTO 22
21PROCbt:an%=TRUE:cc%=TRUE
22ac%=0:u%=TIME:PROCai
23IF(b$="P")=0 THEN 26
24IF NOT bb% ad%=NOT ad%
25ac%=0:u%=TIME:PROCai
26IF(b$="H")=0 THEN 28
27PROCff:ac%=0:u%=TIME:PROCai
28IF(NOT ad% AND NOT an%)=0 THEN 32
29IF(b$="N")=0 THEN 31
30PROCdz:ac%=0:u%=TIME
31PROCbc(b$)
32br%=TIME:IF NOT ad% ac%=ac%+br%-u%
33u%=br%:IFac%>20 OR ac%<0 ac%=20
34cv%=0:dv%=e%:dw%=(j<20)
35IF(ac%>=2 AND cv%<10)=0 THEN 37
36PROCfg:ac%=ac%-2:cv%=cv%+1:GOTO 35
37IF NOT dw% AND j<20 AND e%=0 SOUND17,-8,45,4
38IF(e%<>dv% AND e%<>0)=0 THEN 42
39IF(e%=1 OR e%=3)=0 THEN 41
40SOUND17,-10,101,4:GOTO 42
41SOUND17,-10,28,6
42IF(br%-bs%>=5)=0 THEN 44
43PROCai:bs%=br%
44UNTIL bh%:SOUND17,0,0,1:VDU 23,1,1;0;0;0;:CLS:PRINT "Mars courier signed off.":ENDPROC
45DEF PROCtilt
46LOCALc:oldh=h:c=h*PI/180:sn=SIN(c):cs=COS(c):ENDPROC
47DEF PROCmap(id%)
48LOCALi%,d%,ix%:RESTORE:FOR ix%=1 TO id%:d%=12:IFix%=1 d%=10
49FOR i%=0 TO d%:READq(i%),ty(i%):NEXT:NEXT:ENDPROC
50DEF PROCfb
51oldh=0:sn=0:cs=1:sky%=0:bi%=0:ea%=0:DIMeb%(11),cz% 11,cd% 11,ce% 11:DIMec(11),ed(11),ee(11),ef(11),da(11)
52DIMdb% 11,dc(11),eg(11):DIMdd%(11),eh%(11),ei% 11,ej% 11:DIMq(12),ty(12),bj%(4):bh%=FALSE:de%=0:bb%=FALSE:af%=0:ENDPROC
53DEF PROCbt
54sky%=0:ea%=ea%+1:ba%=FALSE:r%=TRUE:an%=FALSE:cc%=FALSE:au%=0:df%=0:dg%=10:bd%=2:ao%=0:af%=0:FOR ix%=0 TO 4:bj%(ix%)=0:NEXT
55PROCmap(1):av=300:bu%=0:ek%=1:aj%=0:bk=-10000:cf%=1:el%=0:ad%=FALSE:ak%=0:bb%=FALSE:PROCfh:ENDPROC
56DEF PROCfe
57LOCALem%:em%=af% MOD 3+1:PROCbt:af%=em%:PROCcw:ENDPROC
58DEF PROCcw
59ao%=0:FOR ix%=0 TO 4:bj%(ix%)=0:NEXT:h=0:ag=0:ap%=FALSE:v%=FALSE:bl%=FALSE:e%=0:el%=0:ak%=0:bk=-10000:r%=FALSE:dg%=12:bd%=4
60PROCmap(2):x=170:y=815:m=150:t=8:IF(af%=2)=0 THEN 62
61PROCmap(3):x=1110:m=-150
62IF(af%=3)=0 THEN 64
63PROCmap(4):x=388:m=170
64av=0:ENDPROC
65DEF PROCfg
66IFad% ENDPROC
67IFan% PROCfi
68PROCfj(0.02):ENDPROC
69DEF PROCfi
70LOCALcg%,aw%,dh%,i%,ch$,di$:IF(e%<>0)=0 THEN 74
71IFe%<>1 OR aj%>=3 THEN an%=FALSE:ENDPROC
72df%=df%+1:IFdf%<120 ENDPROC
73PROCdz:df%=0:au%=0
74au%=au%+1:IF(aj%=0)=0 THEN 78
75IFau%=280 PROCbc("B")
76IFv% AND t>= -5 PROCbc("B")
77ENDPROC
78IF(aj%=1)=0 THEN 80
79dh%=6:cg%=82:aw%=376:ch$="X":di$="Z":GOTO 81
80dh%=5:cg%=80:aw%=451:ch$="Z":di$="X"
81IF(au%=1 OR au%=aw%+1)=0 THEN 84
82IFau%>1 ch$=di$
83FOR i%=1 TO dh%:PROCbc(ch$):NEXT:PROCbc("B")
84IFau%=cg%+1 OR au%=aw%+cg%+1 THEN PROCbc("B"):PROCbc("0")
85ENDPROC
86DEF PROCfh
87x=315:y=820:m=0:t=-8:IFek% MOD 2=0 x=912
88h=0:j=100:ag=0:e%=0:bl%=FALSE:al%=0:v%=FALSE:ap%=FALSE:ENDPROC
89DEF PROCdz
90IFad% OR (e%<>1 AND e%<>3) ENDPROC
91IFj<=0 THEN al%=1:e%=2:ENDPROC
92IF(ba% AND ao%=4)=0 THEN 95
93IFaf%=3 ENDPROC
94af%=af%+1:PROCcw:ENDPROC
95IFe%=1 ek%=ek%+1
96e%=0:h=0:m=0:t=28:ak%=0:ag=0.55:bl%=FALSE:v%=FALSE:y=FNbm(x)+22:ENDPROC
97DEF PROCbc(b$)
98LOCALbe%:IF LEN(b$)=0 OR e%<>0 OR ad% ENDPROC
99be%=ASC(b$):IF(b$="V")=0 THEN 105
100IFr% ENDPROC
101IFap% THEN PROCdj:ENDPROC
102IF(j>0 AND ABS(m)>1.3)=0 THEN 104
103ap%=TRUE:v%=TRUE:ag=0:IFm>0 THEN h=-63 ELSE h=63
104ENDPROC
105IF(ap%)=0 THEN 108
106IF(INSTR("aAyYzZdDxXbBwW 0",b$) OR be%=136 OR be%=137 OR be%=139)=0 THEN 108
107PROCdj:IFb$="B" ENDPROC
108IFb$="A" OR b$="Y" OR b$="Z" OR be%=136 h=h-7
109IFb$="D" OR b$="X" OR be%=137 h=h+7
110IFh< -65 h=-65
111IFh>65 h=65
112IF(b$="B")=0 THEN 115
113IFj>0 v%=NOT v%
114ag=0
115IFb$="W" OR b$=" " OR be%=139 THEN v%=FALSE:ag=0.20
116IFb$="0" h=0
117ENDPROC
118DEF PROCdj
119ap%=FALSE:v%=FALSE:h=0:ENDPROC
120DEF FNfk
121=FNbv(x+m*ABS(m)/(144*SIN(63*PI/180)))
122DEF PROCff
123IF(bb%)=0 THEN 125
124bb%=FALSE:ad%=fl%:GOTO 126
125fl%=ad%:bb%=TRUE:ad%=TRUE
126ENDPROC
127DEF FNen
128LOCALae:ae=y-16-FNbm(x):IFae<0 ae=0
129=INT(ae)
130DEF FNbn(p%)
131IFr% THEN =4*p%-2
132=3*p%-2
133DEF FNbf(p%)
134=(q(FNbn(p%))+q(FNbn(p%)+1))/2
135DEF FNbv(w)
136=w-1280*INT(w/1280)
137DEF FNbg(eo)
138IFr% THEN =eo
139=FNbv(eo+640)-640
140DEF FNbo(p%)
141IFr% THEN =(p%=cf%)
142IFao%=0 AND ba% THEN =TRUE
143IFaj%=0 THEN =TRUE
144=ABS(FNbg(FNbf(p%)-bk))>=av
145DEF FNah
146LOCALi%,dk,ah%,dl:IFr% THEN =cf%
147dl=1281:FOR i%=1 TO bd%:dk=ABS(FNbg(FNbf(i%)-x)):IF FNbo(i%) AND dk<dl THEN ah%=i%:dl=dk
148NEXT:=ah%
149DEF FNfn(g%)
150LOCALdm,dn:IFh<>oldh PROCtilt
151dm=x-16*sn:dn=10*cs:=(FNg(dm-dn)=g% AND FNg(dm+dn)=g%)
152DEF FNep
153=FNeq(-t,m,h)
154DEF FNeq(l,s,o)
155=(ABS(o)<=10 AND ABS(s)<=22 AND l<50 AND l>=0)
156DEF FNfo
157LOCALer:IFt>= -40 THEN =0
158er=72*cs-24:=-INT(-(t*t-1600)/(2*er))
159DEF FNbm(w)
160LOCALi%,f:IF NOT r% w=FNbv(w)
161IFw<=0 THEN =ty(0)
162IFw>=1280 THEN =ty(dg%)
163i%=ix%:IFi%>=dg% OR w<q(i%) i%=0
164IF(w>q(i%+1))=0 THEN 166
165i%=i%+1:GOTO 164
166ix%=i%:IFty(i%)=ty(i%+1) THEN =ty(i%)
167f=(w-q(i%))/(q(i%+1)-q(i%)):=ty(i%)+(ty(i%+1)-ty(i%))*f
168DEF FNg(w)
169LOCALp%,a%:IF NOT r% w=FNbv(w)
170p%=1
171IF(p%<=bd%)=0 THEN 174
172a%=FNbn(p%):IFw>=q(a%) AND w<=q(a%+1) THEN =p%
173p%=p%+1:GOTO 171
174=0
175DEF FNdo(l,s,o)
176LOCALaz%:az%=INT(5000-100*SQR(l*l+s*s)+0.5):IFaz%<0 az%=0
177=az%
178DEF FNdp(g%)
179IFr% THEN =FALSE
180=(ao%=4 OR NOT bj%(g%))
181DEF FNes(aq%,l,s,o)
182LOCALci%:ci%=30:IF NOT r% AND l<=20 AND ABS(s)<=10 AND ABS(o)<=5 ci%=ci%+10
183IFaq% AND ba% ci%=ci%+20
184=ci%
185DEF FNbw(g%)
186IFbk=-10000 OR g%=0 THEN =-1
187=ABS(FNbg(FNbf(g%)-bk))
188DEF PROCfp(g%)
189LOCALbz,aq%:bz=j:cj%=0:bw=FNbw(g%):et=av:el%=g%:ak%=0:al%=0:e%=3:IF(FNbo(g%))=0 THEN 198
190e%=1:aj%=aj%+1:ak%=FNdo(t,m,h):aq%=FNdp(g%):cj%=FNes(aq%,-t,m,h):j=j+cj%:IF(r%)=0 THEN 192
191bk=x:cf%=3-g%:GOTO 196
192IFao%=4 THEN ao%=0:FOR ix%=0 TO 4:bj%(ix%)=0:NEXT
193IFaq% THEN bj%(g%)=TRUE:ao%=ao%+1:ak%=ak%+500
194bk=FNbf(g%):av=230:IFaj% MOD 3=2 av=350
195IFaj% MOD 3=0 av=500
196IFj>100 j=100
197bu%=bu%+ak%:IF NOT cc% AND bu%>de% de%=bu%
198PROCeu(g%,bz):h=0:m=0:t=0:ag=0:bl%=FALSE:y=FNbm(x)+16:ENDPROC
199DEF FNnear(px,py)
200LOCALlimit:IFy>940 OR x<20 OR px<20 OR x>1260 OR px>1260 THEN =TRUE
201IFy>460 AND py>460 THEN =FALSE
202limit=FNbm(x):IF(ty(ix%)=ty(ix%+1) AND ABS(x-px)+19<x-q(ix%) AND ABS(x-px)+19<q(ix%+1)-x)=0 THEN 204
203limit=limit+16*cs+10*ABS(sn)+0.001:=y<=limit OR py<=limit
204limit=limit+45+2.1*ABS(x-px):=y<=limit OR py<=limit
205DEF PROCfj(dt)
206LOCALck,cl,am:IFe%<>0 OR dt<=0 OR ad% ENDPROC
207ck=x:cl=y:am=0:IF((v% OR ag>0) AND j>0)=0 THEN 210
208am=dt:IF NOT v% AND am>ag am=ag
209IFam>j/10 am=j/10
210ag=ag-dt:IFag<0 ag=0
211j=j-am*10:IFj<0.000001 j=0:v%=FALSE:ap%=FALSE
212bl%=(am>0):IFh<>oldh PROCtilt
213m=m+72*sn*am:t=t+72*cs*am-24*dt:x=x+m*dt:y=y+t*dt:IF(FNnear(ck,cl))=0 THEN 227
214LOCALcm,ev,cn,ew,ex,n%,i%,f,z,cy,ar%,co%,cp%:cm=-10*cs-16*sn:ev=10*sn-16*cs:cn=10*cs-16*sn:ew=-10*sn-16*cs
215ex=ABS(x-ck)+ABS(y-cl):n%=INT(ex)+1:cp%=FALSE:FOR i%=0 TO n%:IF(NOT cp%)=0 THEN 226
216f=i%/n%:z=ck+(x-ck)*f:cy=cl+(y-cl)*f:IF((r% AND (z+cm<0 OR z+cn>1280)) OR cy>940)=0 THEN 218
217e%=2:cp%=TRUE:al%=2:x=z:y=cy:GOTO 226
218IF(cy+ev<=FNbm(z+cm) OR cy+ew<=FNbm(z+cn))=0 THEN 226
219x=z:y=cy:ar%=FNg(z+cm):co%=FNg(z+cn):e%=2:al%=3:IF(ar%<>0 AND ar%=co%)=0 THEN 223
220al%=4:IFt>0 al%=5
221IF ABS(m)>22 al%=6
222IF ABS(h)>10 al%=7
223IF(ar%<>0 AND ar%=co% AND FNep)=0 THEN 225
224ca=m:cb=t:dq=h:PROCfp(ar%)
225cp%=TRUE
226NEXT
227IF NOT r% x=FNbv(x)
228IF(e%=2)=0 THEN 231
229ca=m:cb=t:dq=h:IFar%<>co% ar%=0
230PROCeu(ar%,j):bl%=FALSE
231IFap% AND ABS(m)<=1.3 AND e%=0 PROCdj
232IF(e%<>0)=0 THEN 234
233v%=FALSE:ap%=FALSE:ey=SQR(ca*ca+cb*cb)
234ENDPROC
235DEF PROCfq
236LOCALdr$,cq$,aw%,ah%,bg:IF(e%<>0)=0 THEN 243
237PRINTTAB(0,27);"SPEED ";INT(ey*10+0.5)/10;"  DRIFT ";INT(ca);"  DOWN ";INT(-cb)
238PRINTTAB(0,28);"TILT ";INT(dq);"  SCORE +";ak%;:IF(e%<>2)=0 THEN 242
239IF(ABS(cb)<=20 AND ABS(ca)<=10 AND ABS(dq)<=5)=0 THEN 241
240PRINT "  SILK":GOTO 242
241IFey<=35 THEN PRINT "  STEADY" ELSE PRINT "  ROUGH"
242ENDPROC
243alt%=FNen:PRINTTAB(0,27);"ALT ";alt%;"  DRIFT ";INT(m);"  DOWN ";INT(-t):IF FNep THEN dr$="READY" ELSE dr$="ADJUST"
244PRINTTAB(0,28);"TILT ";INT(h);"  LANDING ";dr$;:ah%=FNah:bg=FNbf(ah%):IFr% bg=INT(bg)
245bg=FNbg(bg-x):IFbg<0 THEN cq$=" < PAD " ELSE cq$=" > PAD "
246IF FNfn(ah%) cq$=" OVER PAD "
247PRINTcq$;ah%:IFj=0 THEN PRINTTAB(0,29);"NO FUEL - coast to a pad.":ENDPROC
248aw%=FNfo:IFap% THEN PRINTTAB(0,29);"Stopping drift. V cancels.":ENDPROC
249IF(v%)=0 THEN 251
250PRINTTAB(0,29);"FULL BURN! B cuts thrust.":GOTO 258
251IF(aw%>0 AND alt%<=aw%-0.6*t)=0 THEN 253
252PRINTTAB(0,29);"BRAKE NOW! B for full thrust.":GOTO 258
253IF(j<20)=0 THEN 255
254PRINTTAB(0,29);"LOW FUEL - land to refuel.":GOTO 258
255IF(NOT r% AND ABS(m)>22)=0 THEN 257
256PRINTTAB(0,29);"V brakes drift to the white arrow":GOTO 258
257PRINTTAB(0,29);"Side <=22  Down <50  Tilt <=10"
258ENDPROC
259DEF PROCai
260LOCALi%,ax,ay,bx,by,z,cy,dx,dy,as%,bp%,ae%:fly%=(r% AND y>610 AND y<885 AND e%=0 AND NOT ad% AND NOT bb%)
261IF(sky% AND fly%)=0 THEN 263
262VDU 28,0,13,39,0,12,28,0,29,39,27,12,26:GOTO 268
263CLS:GCOL 0,1:MOVE0,ty(0):FOR i%=1 TO dg%:DRAWq(i%),ty(i%):NEXT:FOR i%=1 TO bd%:as%=q(FNbn(i%)):ae%=ty(FNbn(i%))
264bp%=q(FNbn(i%)+1)-as%:IF FNbo(i%) PROCbox(as%,ae%-8,bp%,8,1)
265MOVEas%,ae%:DRAWas%,ae%+30:MOVEas%+bp%,ae%:DRAWas%+bp%,ae%+30:IF(ABS(x-as%-bp%/2)>70 OR y>ae%+125)=0 THEN 267
266PRINTTAB((as%+bp%/2) DIV 32-1,(1024-ae%) DIV 32-2);"0";i%;:IFbj%(i%) PRINT "*"
267NEXT
268sky%=fly%:IF(NOT r% AND ABS(m)>22 AND e%=0 AND j>0)=0 THEN 270
269ax=FNfk:ay=FNbm(ax)+74:MOVEax-16,ay+18:DRAWax,ay:DRAWax+16,ay+18:MOVEax,ay:DRAWax,ay+46
270IFh<>oldh PROCtilt
271ax=x+18*sn:ay=y+18*cs:bx=x-12*cs-8*sn:by=y+12*sn-8*cs:z=x+12*cs-8*sn:cy=y-12*sn-8*cs:MOVEax,ay:MOVEbx,by:PLOT85,z,cy
272dx=x-10*cs-16*sn:dy=y+10*sn-16*cs:MOVEbx,by:DRAWdx,dy:MOVEdx-5,dy:DRAWdx+5,dy:dx=x+10*cs-16*sn:dy=y-10*sn-16*cs
273MOVEz,cy:DRAWdx,dy:MOVEdx-5,dy:DRAWdx+5,dy:IFbl% AND e%=0 AND NOT ad% THEN MOVEbx,by:DRAWx-33*sn,y-33*cs:DRAWz,cy
274IF(e%=2)=0 THEN 276
275MOVEx-38,y-24:DRAWx+38,y+24:MOVEx-38,y+24:DRAWx+38,y-24
276PRINTTAB(0,0);"MARSLANDER  SCORE ";bu%;"  BEST ";de%
277PRINTTAB(0,1);"DELIVERY ";aj%+1;"   FUEL ";INT(j);"%";TAB(24,1);"L Log":PROCbox(928,966,320,18,0)
278IFj>0 PROCbox(932,970,3.12*j,10,1)
279IF(NOT r%)=0 THEN 282
280IFba% THEN PRINTTAB(0,2);"TREK "; ELSE PRINTTAB(0,2);"SURVEY ";
281PRINT STR$(af%);"  ";ao%;"/4  MIN ";av;"  * MAPPED":GOTO 297
282IF(cc%)=0 THEN 296
283IF(an% AND e%=0)=0 THEN 292
284IF(NOT v%)=0 THEN 286
285PRINTTAB(0,2);"Coast. T: take control":GOTO 291
286IF(h=0)=0 THEN 288
287PRINTTAB(0,2);"B: slow descent. T: take control":GOTO 291
288IF(h*m>0)=0 THEN 290
289PRINTTAB(0,2);"Tilt + B: gain speed. T: take over":GOTO 291
290PRINTTAB(0,2);"Reverse + B: brake. T: take over"
291GOTO 295
292IF(an% AND aj%<3)=0 THEN 294
293PRINTTAB(0,2);"N: launch. T: take control":GOTO 295
294PRINTTAB(0,2);"Practice flight. R: scored run"
295GOTO 297
296PRINTTAB(0,2);"T: watch a flight  S: map  E: trek"
297PROCfq:IF(e%=1)=0 THEN 306
298IF(ba% AND ao%=4)=0 THEN 303
299IF(af%=3)=0 THEN 301
300PRINTTAB(0,29);"All 12 mapped! L log  E new trek":GOTO 302
301PRINTTAB(0,29);"N to map ";af%+1;". Keep fuel and score!"
302GOTO 306
303IF(an% AND aj%<3)=0 THEN 305
304PRINTTAB(0,29);"Delivery +";ak%;". Next leg soon":GOTO 306
305PRINTTAB(0,29);"Delivery +";ak%;". N: take off"
306IFe%=2 PRINTTAB(0,29);FNwhy(al%)
307IFe%=3 PRINTTAB(0,29);"Too close. No award. N: take off"
308PRINTTAB(0,30);"Z or Y/X tilt SPACE burn 0 level H help":PRINTTAB(0,31);"B full on/off P pause R restart Q quit";
309IF(ad% AND NOT bb%)=0 THEN 311
310GCOL 0,0:PROCbox(256,520,768,96,1):PRINTTAB(9,13);"PAUSED - P resumes"
311IFbb% PROCfr
312ENDPROC
313DEF PROCfr
314GCOL 0,0:PROCbox(64,220,1152,660,1):GCOL 0,1:PROCbox(64,220,1152,660,0):PRINTTAB(4,5);"MARS COURIER / FLIGHT GUIDE"
315PRINTTAB(4,7);"T flies 3 legs. T again to pilot.":PRINTTAB(4,8);"Z or Y left. X right. 0 levels."
316PRINTTAB(4,9);"SPACE or W gives a short burn.":PRINTTAB(4,10);"B full thrust. B again cuts it."
317PRINTTAB(4,11);"V brakes drift in survey mode.":PRINTTAB(4,12);"Brake cue assumes level terrain."
318PRINTTAB(4,13);"Watch DOWN. Stop burning near 0.":PRINTTAB(4,14);"Both feet on the thick pad:"
319PRINTTAB(4,16);"drift <=22, down <50, tilt <=10.":PRINTTAB(4,17);"N launches. Earn 30 fuel per stop."
320PRINTTAB(4,18);"S maps. E trek. Edges wrap.":PRINTTAB(4,19);"Thick pads meet the MIN range."
321PRINTTAB(4,20);"New site +500. Soft stop +10 fuel":PRINTTAB(4,21);"at 20 down, 10 drift, 5 tilt max."
322PRINTTAB(4,22);"E: 12 sites. +20 fuel per new site":PRINTTAB(4,23);"M landing lab. L flight log."
323PRINTTAB(4,24);"H returns. P pauses. Q quits.":ENDPROC
324DEF PROCfc
325LOCALb$,g%,l%,s%,o%,aa%:g%=FNah:l%=20:s%=0:o%=0:aa%=INT(j):REPEAT:PROCfs(g%,l%,s%,o%,aa%)
326b$=GET$:IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
327IF INSTR("1234",b$)>0 AND VAL(b$)<=bd% g%=VAL(b$)
328IF(b$=CHR$(138))=0 THEN 331
329IFl%<60 l%=l%+5
330GOTO 355
331IF(b$=CHR$(139))=0 THEN 334
332IFl%>0 l%=l%-5
333GOTO 355
334IF(b$=CHR$(136))=0 THEN 337
335IFs%> -24 s%=s%-2
336GOTO 355
337IF(b$=CHR$(137))=0 THEN 340
338IFs%<24 s%=s%+2
339GOTO 355
340IF(b$="Z")=0 THEN 343
341IFo%> -15 o%=o%-5
342GOTO 355
343IF(b$="X")=0 THEN 346
344IFo%<15 o%=o%+5
345GOTO 355
346IF(b$="F")=0 THEN 349
347aa%=aa%-10:IFaa%<0 aa%=100
348GOTO 355
349IF(b$="G")=0 THEN 352
350aa%=aa%+10:IFaa%>100 aa%=0
351GOTO 355
352IF(b$="R")=0 THEN 354
353g%=FNah:l%=20:s%=0:o%=0:aa%=INT(j):GOTO 355
354IFb$="Q" THEN bh%=TRUE
355UNTIL b$="M" OR b$=" " OR bh%:ENDPROC
356DEF PROCfs(g%,l%,s%,o%,aa%)
357LOCALp%,d,aq%,cr%,bq%,az%,cs%,ab%:CLS:PRINTTAB(1,0);"LANDING LAB     Flight suspended"
358PRINTTAB(1,2);"Assume both feet on the chosen pad.":IF(r%)=0 THEN 360
359PRINTTAB(1,4);"Deliver to the marked pad.":GOTO 361
360PRINTTAB(1,4);"Minimum distance ";STR$(av)
361PRINTTAB(1,5);"Pad  Range    Credit    Map bonus":FOR p%=1 TO bd%:ab%=5+p%:IFp%=g% THEN PRINTTAB(0,ab%);">"
362PRINTTAB(2,ab%);STR$(p%):d=FNbw(p%):IFd>=0 AND NOT r% THEN PRINTTAB(6,ab%);STR$(d) ELSE PRINTTAB(6,ab%);"-"
363IF(FNbo(p%))=0 THEN 366
364PRINTTAB(15,ab%);"Yes":IF FNdp(p%) PRINTTAB(25,ab%);"+500"
365GOTO 367
366PRINTTAB(15,ab%);"No"
367NEXT:PRINTTAB(1,11);"Down ";STR$(l%);"  Drift ";STR$(s%);"  Tilt ";STR$(o%):PRINTTAB(1,13);"Fuel at contact ";STR$(aa%)
368IF(NOT FNeq(l%,s%,o%))=0 THEN 370
369PRINTTAB(1,15);"Crash! Check all three limits.":PRINTTAB(1,17);"Down <50  Drift +/-22  Tilt +/-10":GOTO 379
370IF(NOT FNbo(g%))=0 THEN 372
371PRINTTAB(1,15);"Safe. No delivery or fuel here.":GOTO 379
372aq%=FNdp(g%):cr%=FNes(aq%,l%,s%,o%):bq%=cr%:IFaa%+bq%>100 bq%=100-aa%
373az%=FNdo(l%,s%,o%):cs%=0:IFaq% cs%=500
374PRINTTAB(1,15);"Points ";STR$(az%);" + ";STR$(cs%);" = ";STR$(az%+cs%)
375PRINTTAB(1,17);"Fuel offered ";STR$(cr%);"   Kept ";STR$(bq%)
376PRINTTAB(1,18);"Overflow ";STR$(cr%-bq%);"   Tank ";STR$(aa%+bq%);"/100"
377IF NOT r% PRINTTAB(1,20);"Soft +10 at 20 / 10 / 5 or below."
378IFba% PRINTTAB(1,21);"New sites add 20 fuel on this trek."
379PRINTTAB(1,23);"1-";STR$(bd%);" pad    Up/Down change descent":PRINTTAB(1,24);"Left/Right drift    Z/X tilt"
380PRINTTAB(1,25);"F/G fuel   R reset   No score change":PRINTTAB(1,28);"M or Space back              Q quit":ENDPROC
381DEF PROCfd
382LOCALb$,at%,ct%:at%=bi%:ct%=bi%-12+1:IFct%<1 ct%=1
383REPEAT:PROCft(at%):b$=GET$:IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
384IFb$=CHR$(136) AND at%>ct% at%=at%-1
385IFb$=CHR$(137) AND at%<bi% at%=at%+1
386IFb$="Q" bh%=TRUE
387UNTIL b$="L" OR b$=" " OR bh%:ENDPROC
388DEF PROCeu(bf%,bz)
389LOCALk%:k%=bi% MOD 12:bi%=bi%+1:eb%(k%)=ea%:cz%?k%=bf%:cd%?k%=af%:ce%?k%=e%:ej%?k%=cc%:ec(k%)=-t:ed(k%)=m:ee(k%)=h
390ef(k%)=bz:da(k%)=j-bz:IFe%=2 THEN cj%=0:bw=-1:et=0
391db%?k%=cj%:dc(k%)=bw:eg(k%)=et:dd%(k%)=ak%:eh%(k%)=bu%:ei%?k%=al%:ENDPROC
392DEF PROCds(ab%,fu$,fv,fw$,fx%)
393PRINTTAB(1,ab%);fu$;TAB(10,ab%);INT(fv*100+0.5)/100;TAB(21,ab%);fw$
394IFfx% THEN PRINTTAB(34,ab%);"OK" ELSE PRINTTAB(34,ab%);"!"
395ENDPROC
396DEF PROCft(at%)
397LOCALk%,du%,l,cu,o:CLS:PRINTTAB(1,1);"MARS / FLIGHT LOG";TAB(24,1);at%;"/";bi%:IF(at%=0)=0 THEN 400
398PRINTTAB(1,7);"No flights recorded yet.":PRINTTAB(1,10);"Try T to watch three landings."
399PRINTTAB(1,12);"Then compare their speed and reward.":GOTO 420
400k%=(at%-1) MOD 12:l=ec(k%):cu=ed(k%):o=ee(k%):PRINTTAB(1,3);"Run ";eb%(k%);TAB(13,3);:IF(ej%?k%)=0 THEN 402
401PRINT "Practice":GOTO 403
402IFcd%?k%=0 THEN PRINT "Courier" ELSE PRINT "Survey ";cd%?k%
403IFcz%?k%>0 PRINTTAB(28,3);"Pad ";cz%?k%
404IF(ce%?k%=1)=0 THEN 406
405PRINTTAB(1,5);"Delivered":GOTO 409
406IF(ce%?k%=2)=0 THEN 408
407PRINTTAB(1,5);FNwhy(ei%?k%):GOTO 409
408IFce%?k%=3 THEN PRINTTAB(1,5);"Safe, but outside the delivery goal."
409PRINTTAB(1,8);"Contact";TAB(10,8);"Reading";TAB(21,8);"Limits":@%=&500:PROCds(10,"Down",l,"0 to <50",l>=0 AND l<50)
410PROCds(12,"Drift",cu,"-22 .. 22",ABS(cu)<=22):PROCds(14,"Tilt",o,"-10 .. 10",ABS(o)<=10)
411PRINTTAB(1,17);"Fuel ";INT(ef(k%)*10+0.5)/10;" + ";INT(da(k%)*10+0.5)/10:@%=0
412PRINTTAB(1,18);"Offered ";STR$(db%?k%);"   Overflow ";STR$(INT((db%?k%-da(k%))*10+0.5)/10)
413IFcd%?k%>0 AND dc(k%)>=0 PRINTTAB(1,23);"Distance ";STR$(dc(k%));"   Min ";STR$(eg(k%))
414PRINTTAB(1,19);"Points +";dd%(k%);TAB(21,19);"Total ";eh%(k%):IF(ce%?k%=1)=0 THEN 417
415du%=FNdo(l,cu,o):PRINTTAB(1,21);"Speed points ";du%;"   Map +";dd%(k%)-du%:PRINTTAB(1,24);"Less speed earns more points."
416GOTO 420
417IF(ce%?k%=3)=0 THEN 419
418PRINTTAB(1,24);"Aim for a thick pad next time.":GOTO 420
419PRINTTAB(1,24);"Check every ! and both feet."
420PRINTTAB(1,27);"Left older   Right newer   Last 12":PRINTTAB(1,29);"L or Space back             Q quit":ENDPROC
421DEF FNwhy(id%)
422IFid%=1 ="Out of fuel. R or S restarts."
423IFid%=2 ="Flight boundary crossed."
424IFid%=3 ="Both feet must reach one pad."
425IFid%=4 ="Reduce descent below 50."
426IFid%=5 ="Touch down while descending."
427IFid%=6 ="Limit sideways speed to 22."
428IFid%=7 ="Level the hull within 10 degrees."
429=""
430DATA 0,255,120,305,220,170,410,170,535,340,670,285,805,225,1020,225,1120,335,1200,290,1280,365
431DATA 0,310,80,195,225,195,310,348,390,230,515,230,610,305,740,185,860,185,945,360,1045,255,1195,255,1280,310
432DATA 0,280,100,285,220,285,330,370,425,185,535,185,640,365,760,225,870,225,970,410,1080,210,1180,210,1280,280
433DATA 0,360,124,230,196,230,320,440,446,190,514,190,605,350,764,270,836,270,966,380,1088,250,1152,250,1280,360
434DEF PROCbox(x%,y%,w%,h%,fill%)
435MOVEx%,y%:IFfill% MOVEx%+w%,y%:PLOT85,x%,y%+h%:PLOT85,x%+w%,y%+h%:ENDPROC
436DRAWx%+w%,y%:DRAWx%+w%,y%+h%:DRAWx%,y%+h%:DRAWx%,y%:ENDPROC
