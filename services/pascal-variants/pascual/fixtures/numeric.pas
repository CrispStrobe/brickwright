program Numeric;
var r: real; code, i: integer;
begin
  val('1.23456789012345', r, code);
  writeln(code, ' ', r);
  i := -2147483647;
  writeln(i - 1);
  if eof(input) then writeln('EOF')
end.
