program Checksum;
var data: string;
begin
  data := '123456789';
  writeln(CrispCRC16(data))
end.
