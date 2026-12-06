program scoped(input, output);
type pair = array[1..2] of integer;
var values: pair;

procedure evaluate(var result: pair);
var factor: integer;

  procedure multiply(var value: integer);
  begin
    value := value * factor
  end;

begin
  readln(factor);
  multiply(result[1]);
  multiply(result[2])
end;

begin
  values[1] := 6;
  values[2] := 8;
  evaluate(values);
  writeln(values[1]:1, ' ', values[2]:1)
end.
