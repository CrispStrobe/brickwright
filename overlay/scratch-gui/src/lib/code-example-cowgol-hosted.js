// SPDX-License-Identifier: BSD-3-Clause
export const cowgolHostedLessons = [
    ['larger-measurement', 'Find the larger measurement', 'Den größeren Messwert finden', `sub larger(first: int32, second: int32): (result: int32) is
    if first > second then
        result := first;
    else
        result := second;
    end if;
end sub;

bw_print_number(larger(14, 28));
bw_print_number(larger(9, -2));`],
    ['average-measurements', 'Average four measurements', 'Vier Messwerte mitteln', `var samples: int32[4];
samples[0] := 12;
samples[1] := 8;
samples[2] := 20;
samples[3] := 16;

var index: uint8 := 0;
var total: int32 := 0;
while index < 4 loop
    total := total + samples[index];
    index := index + 1;
end loop;
bw_print_number(total / 4);`]
];
