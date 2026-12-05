program Nested;
procedure Outer;
var captured: integer;
  procedure Inner;
  begin writeln(captured) end;
begin captured := 42; Inner end;
begin Outer end.
