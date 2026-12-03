// SPDX-License-Identifier: BSD-3-Clause

// Each lesson uses the common Brickwright console on the Z80 and 8080 CP/M
// toolchains. The gallery can offer the same source under either profile.
export const cowgolCpmLessons = [
    ['temperature', 'Convert Celsius to Fahrenheit', 'Celsius in Fahrenheit umrechnen', `
var celsius: int32 := -10;
var fahrenheit: int32 := celsius * 9 / 5 + 32;
bw_print_number(fahrenheit);`],
    ['elapsed-time', 'Split seconds into hours, minutes and seconds', 'Sekunden in Stunden, Minuten und Sekunden zerlegen', `
var elapsed: int32 := 7384;
bw_print_number(elapsed / 3600);
bw_print_number((elapsed / 60) % 60);
bw_print_number(elapsed % 60);`],
    ['calibration', 'Calibrate readings with a subroutine', 'Messwerte mit einem Unterprogramm kalibrieren', `
sub calibrate(raw: int32): (corrected: int32) is
    corrected := (raw - 12) * 2;
end sub;

bw_print_number(calibrate(32));
bw_print_number(calibrate(7));`],
    ['histogram', 'Count readings in three bins', 'Messwerte in drei Klassen zählen', `
var levels: uint8[] := {2, 0, 1, 2, 2, 0, 1, 2};
var bins: uint8[] := {0, 0, 0};
var i: uint8 := 0;
while i < 8 loop
    var bin: uint8 := levels[i];
    bins[bin] := bins[bin] + 1;
    i := i + 1;
end loop;
bw_print_number(bins[0] as int32);
bw_print_number(bins[1] as int32);
bw_print_number(bins[2] as int32);`],
    ['range', 'Find the lowest and highest reading', 'Kleinsten und größten Messwert finden', `
var readings: int32[] := {18, 12, 27, -4, 21};
var low: int32 := readings[0];
var high: int32 := readings[0];
var i: uint8 := 1;
while i < 5 loop
    var value: int32 := readings[i];
    if value < low then low := value; end if;
    if value > high then high := value; end if;
    i := i + 1;
end loop;
bw_print_number(low);
bw_print_number(high);
bw_print_number(high - low);`],
    ['primes', 'Find primes by crossing out multiples', 'Primzahlen durch Streichen von Vielfachen finden', `
var crossed: uint8[20];
var n: uint8 := 0;
while n < 20 loop
    crossed[n] := 0;
    n := n + 1;
end loop;

n := 2;
while n < 20 loop
    if crossed[n] == 0 then
        bw_print_number(n as int32);
        var multiple: uint8 := n + n;
        while multiple < 20 loop
            crossed[multiple] := 1;
            multiple := multiple + n;
        end loop;
    end if;
    n := n + 1;
end loop;`],
    ['insertion-sort', 'Sort measurements by insertion', 'Messwerte durch Einfügen sortieren', `
var readings: int32[] := {12, 3, 5, 3, -2};
var i: uint8 := 1;
while i < 5 loop
    var saved: int32 := readings[i];
    var j: uint8 := i;
    while j > 0 loop
        var previous: uint8 := j - 1;
        if readings[previous] <= saved then break; end if;
        readings[j] := readings[previous];
        j := previous;
    end loop;
    readings[j] := saved;
    i := i + 1;
end loop;

i := 0;
while i < 5 loop
    bw_print_number(readings[i]);
    i := i + 1;
end loop;`],
    ['weighted-sum', 'Combine scores with weights', 'Punktzahlen gewichtet zusammenfassen', `
var scores: int32[] := {8, 2, 7};
var weights: int32[] := {3, 1, 2};
var total: int32 := 0;
var i: uint8 := 0;
while i < 3 loop
    total := total + scores[i] * weights[i];
    i := i + 1;
end loop;
bw_print_number(total);`],
    ['reverse-digits', 'Reverse the decimal digits of a number', 'Dezimalziffern einer Zahl umkehren', `
var remaining: int32 := 6204;
var reversed: int32 := 0;
while remaining != 0 loop
    reversed := reversed * 10 + remaining % 10;
    remaining := remaining / 10;
end loop;
bw_print_number(reversed);`],
    ['status-flags', 'Pack three settings into a status byte', 'Drei Einstellungen in ein Statusbyte packen', `
var flags: uint8 := 0;
flags := flags | 1;      # Enable power
flags := flags | 4;      # Enable the indicator
flags := flags ^ 1;      # Toggle power off

bw_print_number(flags as int32);
if (flags & 4) != 0 then bw_print_text("indicator enabled"); end if;
if (flags & 1) == 0 then bw_print_text("power disabled"); end if;`],
    ['ring-buffer', 'Keep the last three readings in a ring buffer', 'Die letzten drei Messwerte in einem Ringpuffer speichern', `
var samples: int32[] := {11, 18, 24, 19, 30};
var ring: int32[3];
var next: uint8 := 0;
var i: uint8 := 0;
while i < 5 loop
    ring[next] := samples[i];
    next := (next + 1) % 3;
    i := i + 1;
end loop;

i := 0;
while i < 3 loop
    bw_print_number(ring[(next + i) % 3]);
    i := i + 1;
end loop;`],
    ['inventory', 'Track inventory with a record', 'Bestände mit einem Datensatz verwalten', `
record Inventory is
    stock: int32;
    reserved: int32;
end record;

var item: Inventory;
item.stock := 12;
item.reserved := 4;
item.stock := item.stock + 5;
bw_print_number(item.stock - item.reserved);`]
];
