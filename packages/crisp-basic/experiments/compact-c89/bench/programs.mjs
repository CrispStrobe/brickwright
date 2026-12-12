// Benchmark programs. Times are measured between the two hal_mark() calls
// that bracket RUN (so they exclude typing the program in).
const bm = (body) => body.trim().split('\n').map(s => s.trim()).join('\n');
export const programs = {
  'a FOR+arith (1000)': '10 FOR I=1 TO 1000:X=X+I*2:NEXT',
  'b string concat (1000)': '10 A$="":FOR I=1 TO 1000:A$=A$+"X":IF LEN(A$)>=100 THEN A$=""\n20 NEXT',
  'c SIN+SQR (100)': '10 FOR I=1 TO 100:X=SIN(I/10):Y=SQR(I):NEXT',
  'd GOSUB (1000)': '10 FOR I=1 TO 1000:GOSUB 100:NEXT:END\n100 RETURN',
  BM1: bm(`300 PRINT"S"
    400 FOR K=1 TO 1000
    500 NEXT K
    700 PRINT"E"
    800 END`),
  BM2: bm(`300 PRINT"S"
    400 K=0
    500 K=K+1
    600 IF K<1000 THEN 500
    700 PRINT"E"
    800 END`),
  BM3: bm(`300 PRINT"S"
    400 K=0
    500 K=K+1
    510 LET A=K/K*K+K-K
    600 IF K<1000 THEN 500
    700 PRINT"E"
    800 END`),
  BM4: bm(`300 PRINT"S"
    400 K=0
    500 K=K+1
    510 LET A=K/2*3+4-5
    600 IF K<1000 THEN 500
    700 PRINT"E"
    800 END`),
  BM5: bm(`300 PRINT"S"
    400 K=0
    500 K=K+1
    510 LET A=K/2*3+4-5
    520 GOSUB 820
    600 IF K<1000 THEN 500
    700 PRINT"E"
    800 END
    820 RETURN`),
  BM6: bm(`300 PRINT"S"
    400 K=0
    430 DIM M(5)
    500 K=K+1
    510 LET A=K/2*3+4-5
    520 GOSUB 820
    530 FOR L=1 TO 5
    540 NEXT L
    600 IF K<1000 THEN 500
    700 PRINT"E"
    800 END
    820 RETURN`),
  BM7: bm(`300 PRINT"S"
    400 K=0
    430 DIM M(5)
    500 K=K+1
    510 LET A=K/2*3+4-5
    520 GOSUB 820
    530 FOR L=1 TO 5
    535 M(L)=A
    540 NEXT L
    600 IF K<1000 THEN 500
    700 PRINT"E"
    800 END
    820 RETURN`),
  BM8: bm(`300 PRINT"S"
    400 K=0
    500 K=K+1
    530 A=K^2
    540 B=LOG(K)
    550 C=SIN(K)
    600 IF K<100 THEN 500
    700 PRINT"E"
    800 END`),
};
// Published Locomotive BASIC (Amstrad CPC) Rugg/Feldman/PCW timings, seconds
// (CPCWiki "BASIC Benchmark" page); BBC Micro from the same table.
export const published = {
  CPC: { BM1: 1.1, BM2: 3.4, BM3: 9.2, BM4: 9.7, BM5: 10.3, BM6: 19.2, BM7: 29.0, BM8: 34 },
  BBC: { BM1: 0.6, BM2: 3.2, BM3: 8.1, BM4: 8.8, BM5: 9.9, BM6: 14.3, BM7: 21.9, BM8: 48 },
  Spectrum: { BM1: 4.8, BM2: 8.7, BM3: 21.1, BM4: 20.4, BM5: 24.0, BM6: 55.3, BM7: 80.7, BM8: 253 },
  C64: { BM1: 1.2, BM2: 9.3, BM3: 17.6, BM4: 19.5, BM5: 21.0, BM6: 29.5, BM7: 47.5, BM8: 119.3 },
};
