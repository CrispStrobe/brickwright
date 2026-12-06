// SPDX-License-Identifier: MIT
// Each span begins at upstream line 1 of the pinned routine in the unedited example.
export const crispLibPascalCrcOrigins = [
    {path: 'pascal/core/crc16-type.p.inc', firstLine: 5, lastLine: 6,
        sha256: '0fffdad4d09f0d563c1221747b272e7d75d8f20fb5c278c1f280c4ca8e4e7d43'},
    {path: 'pascal/core/crc16.p.inc', firstLine: 8, lastLine: 48,
        sha256: '939e461d87533444dadb571c58afc56e987d7b0b214fe1a9073f4ce4814d5184'}
];

export const crispLibPascalCrcSource = `program checksum(output);
{ Edit the text and run again. Use a string of at least two ASCII characters. }
const input = '123456789';

{ Generated from abi/bindings/ack-v1.json. SPDX-License-Identifier: MIT }
type clcrcdata = packed array[1..16] of char;

{ SPDX-License-Identifier: MIT }
procedure clcrcstep(var hi, lo: integer; octet: integer; var status: integer);
var bit, carry, feedback: integer;
begin
  if (hi < 0) or (hi > 255) or (lo < 0) or (lo > 255) or
     (octet < 0) or (octet > 255) then
    status := 1
  else
  begin
    for bit := 1 to 8 do
    begin
      feedback := (hi div 128 + octet div 128) mod 2;
      carry := lo div 128;
      hi := (hi mod 128) * 2 + carry;
      lo := (lo mod 128) * 2;
      if feedback = 1 then
      begin
        { Toggle the x^12, x^5 and constant coefficients of 0x1021. }
        if (hi div 16) mod 2 = 0 then hi := hi + 16 else hi := hi - 16;
        if (lo div 32) mod 2 = 0 then lo := lo + 32 else lo := lo - 32;
        lo := lo + 1
      end;
      octet := (octet mod 128) * 2
    end;
    status := 0
  end
end;

procedure clcrcblock(var hi, lo: integer; var bytes: clcrcdata;
                     length: integer; var status: integer);
var i: integer;
begin
  if (hi < 0) or (hi > 255) or (lo < 0) or (lo > 255) or
     (length < 0) or (length > 16) then
    status := 1
  else
  begin
    status := 0;
    for i := 1 to length do clcrcstep(hi, lo, ord(bytes[i]), status)
  end
end;

procedure printCrc(message: packed array[first..last: integer] of char);
var hi, lo, i, status: integer;
begin
  hi := 255;
  lo := 255;
  for i := first to last do clcrcstep(hi, lo, ord(message[i]), status);
  writeln(hi * 256 + lo:1)
end;

begin
  printCrc(input)
end.

{ CrispLib routines from https://github.com/CrispStrobe/CrispLib
  at 505ecb6803dff500fe5f908851c3946592f7439c.
MIT License

Copyright (c) 2026 CrispLib contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
}
`;
