DIM a%(3)
a%()=1
a%()=0,a%(0)-1,a%(1)-1
a%(3)=4+\
\38
DIM a%(3)
PRINT "ARRAY ";a%(3);",";a%(0)+a%(1)+a%(2)
PRINT "QUERY ";DIM(a%());",";DIM(a%(),1);",";SUM a%()
left%=-\
\17:right%=5
PRINT "ARITH ";left%+right%;",";left%-right%;",";left%*right%;",";left% DIV right%;",";left% MOD right%
left%=-46336:right%=46301
PRINT "MUL ";left%*\
\right%;",";(-left%)*right%
PRINT ;~(-1 >>> 1)
PRINT ;~(1 << 31)
PRINT "SHIFT ";(-8 >> 2)
sum%=0
FOR index%=3 TO 1 STEP -1
sum%+=index%
NEXT
PRINT "LOOP ";sum%
PRINT "FMT";SPC2;TAB(8);"x";TAB(2);"y";TAB(65,66);COUNT
END
