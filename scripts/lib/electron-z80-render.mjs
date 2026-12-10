// SPDX-License-Identifier: BSD-3-Clause
// All geometry still runs on BBCBASIC.COM. Keep the original sampling,
// draw order and arithmetic order, including the tilt/depth tests.
export function prepareRender(source, id) {
    function edit(before, after) {
        if (source.split(before).length !== 2) throw new Error('Review Z80 ' + id + ' adaptation for ' + before);
        source = source.replace(before, () => after);
    }
    if (id === 'island') {
        // The beach and grass share the same coast. Calculate their 322
        // fixed VDU rectangles once, retaining only the plotted integers.
        if (!source.includes('DEF FNcoastY(x)\n=472+20*SIN(x*PI/640)+12*SIN(x*PI/160)\n')) {
            throw new Error('Review Z80 island coast');
        }
        edit('DIM sailQueue%(64),sailDist%(64),sailFirst%(64)', `DIM sailQueue%(64),sailDist%(64),sailFirst%(64)
  DIM leafX(6),leafY(6),leafRise(6)
  DIM gust(11),sandY%(170),sandH%(170),grassY%(150),grassH%(150)
  PROCshore`);
        edit(`DEF PROCislandLand
LOCAL x%,offset,height,coast
GCOL 0,3
FOR x%=300 TO 980 STEP 4
  offset=(x%-640)/340
  height=56*SQR(1-offset*offset)
  coast=FNcoastY(x%)-16
  RECTANGLE FILL x%,coast-height/2,4,1.5*height
NEXT
GCOL 0,13
FOR x%=340 TO 940 STEP 4
  offset=(x%-640)/300
  height=44*SQR(1-offset*offset)
  RECTANGLE FILL x%,FNcoastY(x%)+8,4,height
NEXT`, `DEF PROCshore
LOCAL x%,i%,offset,height,coast,angle
FOR i%=0 TO 6
  angle=PI*(0.1+i%*0.145)
  leafX(i%)=136*COS(angle):leafY(i%)=38*SIN(angle):leafRise(i%)=46*SIN(angle)
NEXT
FOR i%=0 TO 170
  x%=300+i%*4
  offset=(x%-640)/340
  height=56*SQR(1-offset*offset)
  coast=FNcoastY(x%)
  sandY%(i%)=coast-16-height/2:sandH%(i%)=1.5*height
  IF x%>=340 AND x%<=940 THEN
    offset=(x%-640)/300
    grassY%(i%-10)=coast+8:grassH%(i%-10)=44*SQR(1-offset*offset)
  ENDIF
NEXT
ENDPROC

DEF PROCislandLand
LOCAL i%
GCOL 0,3
FOR i%=0 TO 170
  RECTANGLE FILL 300+i%*4,sandY%(i%),4,sandH%(i%)
NEXT
GCOL 0,13
FOR i%=0 TO 150
  RECTANGLE FILL 340+i%*4,grassY%(i%),4,grassH%(i%)
NEXT`);
        // Wind moves the palm without changing its seven frond offsets.
        edit(`  angle=PI*(0.1+leaf%*0.145)
  tipx=tx+136*COS(angle)
  tipy=ty+38*SIN(angle)-36`, `  tipx=tx+leafX(leaf%)
  tipy=ty+leafY(leaf%)-36`);
        for (const delta of ['+7', '-11']) edit('ty+46*SIN(angle)' + delta, 'ty+leafRise(leaf%)' + delta);

        // One phase per frame, one slope per row and one gust per
        // column. Keep the additions in the same order as FNwaveY.
        edit(`DEF FNwaveY(x,row%,tick%)
=144+row%*48+9*SIN(x/88+tick%*2*PI/320+row%)`, '');
        edit('LOCAL row%,x%,y,shift%,length%', 'LOCAL row%,x%,y,shift%,length%,phase,slope,base%,column%');
        edit(`FOR row%=0 TO 7
  shift%=(tick% DIV (4+row%)+row%*53) MOD 128
  FOR x%=-128 TO 1280 STEP 128
    y=12+FNwaveY(x%,row%,tick%)
    IF islandRough% y+=8*SIN(x%/44-tick%/19)
    LINE x%+shift%,y,x%+shift%+56,y+3*SIN(tick%/43+row%)`, `phase=tick%*2*PI/320
IF islandRough% THEN
  FOR column%=0 TO 11
    gust(column%)=8*SIN((column%-1)*128/44-tick%/19)
  NEXT
ENDIF
FOR row%=0 TO 7
  shift%=(tick% DIV (4+row%)+row%*53) MOD 128
  slope=3*SIN(tick%/43+row%):base%=144+row%*48
  FOR column%=0 TO 11
    x%=(column%-1)*128
    y=12+(base%+9*SIN(x%/88+phase+row%))
    IF islandRough% y+=gust(column%)
    LINE x%+shift%,y,x%+shift%+56,y+slope`);
    }
    if (id === 'planets') {
        // Sample all 33 longitudes just once per sphere. A meridian
        // at k*pi/4 uses sample 4*k. Cache the 25 latitude projections
        // shared by all eight meridians. Keep the clipped point test.
        edit('planetTilt%=15:planetGuide%=TRUE', `planetTilt%=15:planetGuide%=TRUE
DIM east(32),north(32),belt(24),rise(24),depth(24)
DIM pathX%(263),pathY%(263),pathE%(7),pathSlant%(7)
DIM dotX%(7),dotY%(7),dotNear%(7),ringCos(24),ringSin(24)
dotTarget%=0:dotE%=0:dotSlant%=0
FOR i%=0 TO 24
  ringCos(i%)=COS(-PI/2+i%*PI/24):ringSin(i%)=SIN(-PI/2+i%*PI/24)
NEXT`);
        edit(`DEF PROCwirePoint(radius,latitude,longitude)
PROCwireProject(radius,latitude,longitude,COS(0.32),SIN(0.32))
ENDPROC

DEF PROCwireProject(radius,latitude,longitude,ct,st)
LOCAL x,y,z
x=radius*COS(latitude)*SIN(longitude)
y=radius*SIN(latitude)
z=radius*COS(latitude)*COS(longitude)
REM Rotate about the horizontal axis and retain depth for clipping.
wireX=x
wireY=y*ct+z*st
wireDepth=z*ct-y*st
ENDPROC

`, '');
        edit('LOCAL band%,point%,visible%,latitude,longitude',
            'LOCAL band%,point%,pen%,latitude,longitude,ct,st,r,y,z,lineY,lineD,s,c');
        const plot = `    PROCwireProject(radius,latitude,longitude,planetCos,-planetSin)
    IF wireDepth>=0 THEN
      IF visible% THEN DRAW cx+wireX,cy+wireY ELSE MOVE cx+wireX,cy+wireY
      visible%=TRUE
    ELSE
      visible%=FALSE
    ENDIF`;
        // PLOT 4 moves the pen, PLOT 5 draws to a visible neighbour.
        function project(radius, cosine, sine, rise, depth) {
            return `    z=${radius}*${cosine}
    IF z*ct-${depth}<0 THEN pen%=4 ELSE PLOT pen%,cx+${radius}*${sine},cy+(${rise}+z*st):pen%=5`;
        }
        edit(`FOR band%=-2 TO 2
  latitude=band%*PI/6:visible%=FALSE
  FOR point%=0 TO 32
    longitude=point%*PI/16+phase
${plot}`, `ct=planetCos:st=-planetSin
FOR point%=0 TO 32
  longitude=point%*PI/16+phase
  east(point%)=SIN(longitude):north(point%)=COS(longitude)
NEXT
FOR band%=-2 TO 2
  latitude=band%*PI/6:pen%=4
  r=radius*COS(latitude):y=radius*SIN(latitude)
  lineY=y*ct:lineD=y*st
  FOR point%=0 TO 32
${project('r', 'north(point%)', 'east(point%)', 'lineY', 'lineD')}`);
        edit(`FOR band%=0 TO 7
  longitude=band%*PI/4+phase:visible%=FALSE
  FOR point%=0 TO 24
    latitude=-PI/2+point%*PI/24
${plot}`, `FOR point%=0 TO 24
  belt(point%)=radius*ringCos(point%):y=radius*ringSin(point%)
  rise(point%)=y*ct:depth(point%)=y*st
NEXT
FOR band%=0 TO 7
  s=east(band%*4):c=north(band%*4):pen%=4
  FOR point%=0 TO 24
${project('belt(point%)', 'c', 's', 'rise(point%)', 'depth(point%)')}`);

        // For paths only, inline the two plotted coordinates without
        // calculating hidden depth. Guard the source projection. Body
        // motion and time dots still call the full Kepler solver.
        const projection = [
            `DEF PROCorbitPoint(radius,angle)
orbitX=640+radius*COS(angle)
orbitY=492+0.30*radius*SIN(angle)
orbitDepth=-radius*SIN(angle)
ENDPROC`,
            `DEF PROCellipsePoint(body%,u)
LOCAL e,a,z
e=planetE%(body%)/10:a=planetRadius(body%)
PROCorbitPoint(a,u-PI/2)
orbitX=640+(orbitX-640)*SQR(1-e*e)
z=orbitDepth-a*e
orbitY=492-z*planetSlant%/10
orbitDepth=z*SQR(1-(planetSlant%/10)^2)
ENDPROC`
        ];
        if (!projection.every(code => source.includes(code))) throw new Error('Review Z80 planets projection');

        // Reuse each arc until its own eccentricity or the common
        // slant changes. Colours and body positions are still live.
        edit(`LOCAL i%,j%,join,begin,span
FOR i%=1 TO 4
  join=ACS(planetE%(i%)/10)
  begin=join:span=2*PI-2*join
  IF front% begin=-join:span=2*join
  GCOL 0,4
  IF i%=planetTarget% GCOL 0,6
  FOR j%=0 TO 32
    PROCellipsePoint(i%,begin+span*j%/32)
    IF j%=0 THEN MOVE orbitX,orbitY ELSE DRAW orbitX,orbitY
  NEXT`, `LOCAL i%,j%,join,begin,span,arc%,first%,a,e,minor,angle,x,z
FOR i%=1 TO 4
  arc%=i%-1
  IF front% arc%+=4
  first%=33*arc%
  IF pathE%(arc%)<>1+planetE%(i%) OR pathSlant%(arc%)<>planetSlant% THEN
    pathE%(arc%)=1+planetE%(i%):pathSlant%(arc%)=planetSlant%
    e=planetE%(i%)/10:a=planetRadius(i%):minor=SQR(1-e*e)
    join=ACS(e)
    begin=join:span=2*PI-2*join
    IF front% begin=-join:span=2*join
    FOR j%=0 TO 32
      angle=begin+span*j%/32-PI/2
      x=640+a*COS(angle):z=-a*SIN(angle)-a*e
      pathX%(first%+j%)=640+(x-640)*minor:pathY%(first%+j%)=492-z*planetSlant%/10
    NEXT
  ENDIF
  GCOL 0,4
  IF i%=planetTarget% GCOL 0,6
  MOVE pathX%(first%),pathY%(first%)
  FOR j%=1 TO 32
    DRAW pathX%(first%+j%),pathY%(first%+j%)
  NEXT`);

        // Time dots sample fixed instants of just the selected orbit.
        // Only recompute them when that selection or its path changes.
        edit(`FOR j%=0 TO 7
  PROCorbitAt(planetTarget%,j%*planetPeriod%(planetTarget%) DIV 8)
  IF (orbitDepth>=0)=front% CIRCLE FILL orbitX,orbitY,6
NEXT`, `IF dotTarget%<>planetTarget% OR dotE%<>planetE%(planetTarget%) OR dotSlant%<>planetSlant% THEN
  dotTarget%=planetTarget%:dotE%=planetE%(planetTarget%):dotSlant%=planetSlant%
  FOR j%=0 TO 7
    PROCorbitAt(planetTarget%,j%*planetPeriod%(planetTarget%) DIV 8)
    dotX%(j%)=orbitX:dotY%(j%)=orbitY:dotNear%(j%)=(orbitDepth>=0)
  NEXT
ENDIF
FOR j%=0 TO 7
  IF dotNear%(j%)=front% CIRCLE FILL dotX%(j%),dotY%(j%),6
NEXT`);
    }
    return source;
}
