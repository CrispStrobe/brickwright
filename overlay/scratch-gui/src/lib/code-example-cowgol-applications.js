// SPDX-License-Identifier: BSD-3-Clause

export const cowgolApplicationLessons = {
    'wasm32-wasi': [
        ['wasm-console', 'Print from a WASI application', 'Aus einer WASI-Anwendung schreiben',
            'print("Cowgol WASI is running!\\n");'],
        ['wasi-speed', 'Convert kilometres per hour to metres per second', 'Kilometer pro Stunde in Meter pro Sekunde umrechnen', `
var speed: uint32 := 72;
var metres_per_second: uint32 := speed * 5 / 18;
print_i32(metres_per_second);
print(" m/s\\n");`],
        ['wasi-countdown', 'Print a countdown', 'Einen Countdown ausgeben', `
var seconds: uint8 := 5;
while seconds > 0 loop
    print_i8(seconds);
    print_nl();
    seconds := seconds - 1;
end loop;
print("Launch!\\n");`],
        ['wasi-temperature', 'Classify a temperature reading', 'Einen Temperaturwert einordnen', `
var temperature: uint8 := 22;
if temperature < 16 then
    print("Cool\\n");
elseif temperature < 26 then
    print("Comfortable\\n");
else
    print("Warm\\n");
end if;`],
        ['wasi-energy', 'Total four energy readings', 'Vier Energiemesswerte addieren', `
var readings: uint32[] := {31, 29, 34, 26};
var index: uint8 := 0;
var total: uint32 := 0;
while index < 4 loop
    total := total + readings[index];
    index := index + 1;
end loop;
print_i32(total);
print(" Wh\\n");`],
        ['wasi-peak', 'Find the highest reading in an array', 'Den höchsten Messwert in einem Array finden', `
var readings: uint8[] := {18, 31, 24, 27, 21};
var peak: uint8 := readings[0];
var index: uint8 := 1;
while index < 5 loop
    if readings[index] > peak then
        peak := readings[index];
    end if;
    index := index + 1;
end loop;
print("Peak reading: ");
print_i8(peak);
print_nl();`],
        ['wasi-triangle', 'Calculate triangular numbers with a subroutine', 'Dreieckszahlen mit einem Unterprogramm berechnen', `
sub triangular(n: uint32): (result: uint32) is
    result := n * (n + 1) / 2;
end sub;

print_i32(triangular(8));
print_nl();`],
        ['wasi-gcd', 'Find a greatest common divisor', 'Den größten gemeinsamen Teiler finden', `
var a: uint32 := 84;
var b: uint32 := 30;
while b != 0 loop
    var remainder: uint32 := a % b;
    a := b;
    b := remainder;
end loop;
print("Greatest common divisor: ");
print_i32(a);
print_nl();`],
        ['wasi-bitmask', 'Decode status bits in hexadecimal', 'Statusbits in Hexadezimalform auswerten', `
var flags: uint8 := 0x05;
print("Status byte: 0x");
print_hex_i8(flags);
print_nl();
if (flags & 4) != 0 then
    print("Warning is active\\n");
end if;
if (flags & 1) != 0 then
    print("Sensor is ready\\n");
end if;`],
        ['wasi-table', 'Print a multiplication table', 'Eine Einmaleins-Tabelle ausgeben', `
var factor: uint8 := 1;
while factor <= 5 loop
    print("7 x ");
    print_i8(factor);
    print(" = ");
    print_i8(7 * factor);
    print_nl();
    factor := factor + 1;
end loop;`],
        ['wasi-letters', 'Count letters through a string pointer', 'Buchstaben über einen Zeiger zählen', `
var letter: [uint8] := "Cowgol";
var count: uint8 := 0;
while [letter] != 0 loop
    count := count + 1;
    letter := @next letter;
end loop;
print_i8(count);
print(" letters\\n");`],
        ['wasi-signed', 'Format a signed calibration difference', 'Eine vorzeichenbehaftete Kalibrierdifferenz formatieren', `
var measured: int32 := 17;
var reference: int32 := 22;
var adjustment: int32 := measured - reference;
var buffer: uint8[12];
var end_address := IToA(adjustment, 10, &buffer[0]);
print("Adjustment: ");
print(&buffer[0]);
print_nl();`]
    ],
    'wasm32-brickwright': [
        ['wasm-canvas', 'Draw a rectangle and a pixel', 'Ein Rechteck und einen Pixel zeichnen', `
bw_canvas_clear(0);
bw_canvas_rect(10, 10, 60, 40, 0xff0000, 1);
bw_canvas_pixel(85, 24, 0x0000ff);
bw_canvas_present();
bw_print_text("Cowgol canvas is ready!");`],
        ['wasm-bars', 'Plot four temperature bars', 'Vier Temperaturbalken zeichnen', `
var values: int32[] := {16, 24, 20, 29};
var day: uint8 := 0;
bw_canvas_clear(0x102030);
bw_canvas_text(24, 20, "Temperatures", 0xffffff);
while day < 4 loop
    var height: int32 := values[day] * 5;
    bw_canvas_rect(32 + (day as int32) * 58, 240 - height, 44, height, 0x67d5b5, 1);
    day := day + 1;
end loop;
bw_canvas_line(24, 240, 260, 240, 0xffffff);
bw_canvas_present();`],
        ['wasm-checkerboard', 'Draw a checkerboard with nested loops', 'Ein Schachbrett mit verschachtelten Schleifen zeichnen', `
bw_canvas_clear(0x303541);
var row: int32 := 0;
while row < 8 loop
    var column: int32 := 0;
    while column < 8 loop
        var ink: int32 := 0x43688a;
        if (row + column) % 2 == 0 then
            ink := 0xf1e3c2;
        end if;
        bw_canvas_rect(112 + column * 32, 52 + row * 32, 32, 32, ink, 1);
        column := column + 1;
    end loop;
    row := row + 1;
end loop;
bw_canvas_present();`],
        ['wasm-traffic-light', 'Draw a three-lamp traffic signal', 'Eine Ampel mit drei Lampen zeichnen', `
bw_canvas_clear(0x536479);
bw_canvas_rect(174, 28, 132, 304, 0x21252e, 1);
bw_canvas_circle(240, 90, 38, 0xc13e45, 1);
bw_canvas_circle(240, 180, 38, 0xffc857, 1);
bw_canvas_circle(240, 270, 38, 0x376f60, 1);
bw_canvas_present();`],
        ['wasm-parabola', 'Plot a parabola one pixel at a time', 'Eine Parabel Pixel für Pixel zeichnen', `
bw_canvas_clear(0x132035);
bw_canvas_line(24, 290, 456, 290, 0x99aabb);
bw_canvas_line(240, 44, 240, 306, 0x99aabb);
var x: int32 := -120;
while x <= 120 loop
    bw_canvas_pixel(240 + x, 290 - x * x / 100, 0xffc857);
    x := x + 1;
end loop;
bw_canvas_present();`],
        ['wasm-line-fan', 'Draw a fan of coloured lines', 'Einen Fächer aus farbigen Linien zeichnen', `
bw_canvas_clear(0x171831);
var x: int32 := 30;
while x <= 450 loop
    bw_canvas_line(240, 60, x, 300, 0x52d5e0);
    x := x + 20;
end loop;
bw_canvas_circle(240, 60, 6, 0xffdd66, 1);
bw_canvas_present();`],
        ['wasm-window', 'Reuse a subroutine to draw windows', 'Fenster mit einem Unterprogramm zeichnen', `
sub window_at(x: int32, y: int32) is
    bw_canvas_rect(x, y, 56, 64, 0xffdf84, 1);
    bw_canvas_line(x + 28, y, x + 28, y + 64, 0x814633);
    bw_canvas_line(x, y + 32, x + 56, y + 32, 0x814633);
end sub;

bw_canvas_clear(0x173054);
bw_canvas_rect(136, 44, 208, 274, 0x814633, 1);
window_at(160, 76);
window_at(264, 76);
window_at(160, 164);
window_at(264, 164);
bw_canvas_present();`],
        ['wasm-clock', 'Draw a clock face and hour hands', 'Ein Zifferblatt mit Uhrzeigern zeichnen', `
bw_canvas_clear(0x202633);
bw_canvas_circle(240, 180, 120, 0xe9eff5, 1);
bw_canvas_text(233, 68, "12", 0x202633);
bw_canvas_text(338, 172, "3", 0x202633);
bw_canvas_text(237, 273, "6", 0x202633);
bw_canvas_text(133, 172, "9", 0x202633);
bw_canvas_line(240, 180, 288, 180, 0x202633);
bw_canvas_line(240, 180, 240, 93, 0x202633);
bw_canvas_circle(240, 180, 5, 0xc13e45, 1);
bw_canvas_present();`],
        ['wasm-turtle-square', 'Make a turtle turn four right angles', 'Eine Schildkröte vier rechte Winkel drehen lassen', `
bw_canvas_clear(0x162447);
bw_go_to(-65, 65);
bw_point_direction(90);
bw_pen_colour(0xe4c978);
bw_pen_size(4);
bw_pen_down();
var side: uint8 := 0;
while side < 4 loop
    bw_move(130);
    bw_turn(90);
    side := side + 1;
end loop;
bw_pen_up();
bw_canvas_present();`],
        ['wasm-turtle-spiral', 'Grow a square spiral with a turtle', 'Eine quadratische Schildkrötenspirale wachsen lassen', `
bw_canvas_clear(0x171831);
bw_point_direction(90);
bw_pen_colour(0xeb8c7c);
bw_pen_size(3);
bw_pen_down();
var length: int32 := 10;
while length <= 160 loop
    bw_move(length);
    bw_turn(90);
    length := length + 9;
end loop;
bw_pen_up();
bw_canvas_present();`],
        ['wasm-turtle-dashes', 'Lift a turtle pen to make dashes', 'Mit angehobenem Stift eine gestrichelte Linie zeichnen', `
bw_canvas_clear(0x2a3446);
bw_go_to(-145, 0);
bw_point_direction(90);
bw_pen_colour(0xdff3f3);
bw_pen_size(6);
var dash: uint8 := 0;
while dash < 10 loop
    bw_pen_down();
    bw_move(18);
    bw_pen_up();
    bw_move(10);
    dash := dash + 1;
end loop;
bw_canvas_present();`],
        ['wasm-turtle-readback', 'Report the turtle position after a move', 'Die Schildkrötenposition nach einem Schritt ausgeben', `
bw_canvas_clear(0x263e49);
bw_go_to(-100, -60);
bw_point_direction(90);
bw_pen_colour(0x96ed89);
bw_pen_size(5);
bw_pen_down();
bw_move(90);
bw_turn(-90);
bw_move(100);
bw_pen_up();
bw_canvas_text(24, 24, "Final turtle position", 0xffffff);
bw_canvas_present();
bw_print_number(bw_x());
bw_print_number(bw_y());`]
    ]
};
