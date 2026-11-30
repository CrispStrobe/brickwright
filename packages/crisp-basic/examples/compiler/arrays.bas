REM Exercise scalar broadcast, partial numeric lists and string lists.
DIM spans(2),words$(1)
spans()=1
spans()=3,2
words$()="string","check"
PRINT LEFT$(words$(0),spans(0))+RIGHT$(words$(spans(2)),spans(1))
END
