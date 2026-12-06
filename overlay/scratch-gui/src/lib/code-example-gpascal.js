// SPDX-License-Identifier: BSD-3-Clause
import {GPASCAL_ACTION} from './bw-machines/gpascal.js';

const lessons = [
    ['greeting', 'A first message', 'Eine erste Nachricht', `
begin
  writeln("Hello, Brickwright!")
end.`],
    ['rectangle-area', 'Area of a rectangle', 'Fläche eines Rechtecks', `
begin
  writeln(6 * 7)
end.`],
    ['count-up', 'Count from one to five', 'Von eins bis fünf zählen', `
var i: integer;
begin
  for i := 1 to 5 do writeln(i)
end.`],
    ['count-down', 'A countdown', 'Ein Countdown', `
var i: integer;
begin
  for i := 5 downto 1 do writeln(i);
  writeln("Go!")
end.`],
    ['choose-message', 'Choose a response', 'Eine Antwort wählen', `
begin
  if 3 < 5 then writeln("below limit") else writeln("above limit")
end.`],
    ['sum', 'Add the first five numbers', 'Die ersten fünf Zahlen addieren', `
var i, total: integer;
begin
  total := 0;
  for i := 1 to 5 do total := total + i;
  writeln(total)
end.`],
    ['squares', 'Print the first five squares', 'Die ersten fünf Quadratzahlen ausgeben', `
var i: integer;
begin
  for i := 1 to 5 do writeln(i * i)
end.`],
    ['coordinates', 'Count with nested loops', 'Mit verschachtelten Schleifen zählen', `
var row, col: integer;
begin
  for row := 1 to 2 do
    for col := 1 to 3 do writeln(row * 10 + col)
end.`],
    ['powers-of-two', 'Double a number repeatedly', 'Eine Zahl wiederholt verdoppeln', `
var i, n: integer;
begin
  n := 1;
  for i := 1 to 6 do
  begin
    writeln(n);
    n := n * 2
  end
end.`],
    ['swap', 'Exchange two values', 'Zwei Werte vertauschen', `
var a, b, saved: integer;
begin
  a := 14;
  b := 25;
  saved := a;
  a := b;
  b := saved;
  writeln(a);
  writeln(b)
end.`],
    ['minutes-and-seconds', 'Split seconds into minutes and seconds', 'Sekunden in Minuten und Sekunden aufteilen', `
var seconds: integer;
begin
  seconds := 754;
  writeln(seconds div 60);
  writeln(seconds mod 60)
end.`],
    ['while', 'Count by threes with WHILE', 'Mit WHILE in Dreierschritten zählen', `
var n: integer;
begin
  n := 3;
  while n <= 12 do
  begin
    writeln(n);
    n := n + 3
  end
end.`]
];

export default lessons.map(([lesson, en, de, source]) => ({
    id: 'pascal-gpascal-' + lesson, title: {en, de}, source: source.trim() + '\n',
    language: 'pascal', machine: 'eater6502', kind: 'simulator', pascalEngine: 'gpascal',
    routes: ['gpascal'], runProfile: GPASCAL_ACTION
}));
