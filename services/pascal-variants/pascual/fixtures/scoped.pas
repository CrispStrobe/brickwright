program Scoped;
type Numbers = array[1..2] of integer;
var values: Numbers;
    labelText: string;

procedure Multiply(var value: integer; factor: integer);
begin
  value := value * factor
end;

begin
  values[1] := 6;
  values[2] := 7;
  Multiply(values[1], values[2]);
  labelText := 'Pas' + 'cal';
  writeln(labelText, ' ', values[1])
end.
