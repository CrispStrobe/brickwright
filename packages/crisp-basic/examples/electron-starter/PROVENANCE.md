# Authorship and references

This directory contains new BBC BASIC implementations of educational activities
described for the Acorn Electron Introductory Cassette. The new source,
instructions, procedural geometry and sound choices use the repository's
[BSD-3-Clause licence](https://github.com/CrispStrobe/crispbasic/blob/main/LICENSE). This is an independent project with its
own presentation, not an Acorn release or an authorised edition of the cassette.

## Initial implementation process

The research stage read descriptive documentation, catalogues and a firsthand
review. It did not download or read cassette images, program binaries, original
BASIC listings, detokenised source, disassembly, sprite tables or music data.
Implementation contributors were started with only a behavioural brief and the
current CrispBASIC runtime interfaces. Each wrote its specification before its
implementation. The historical review, which also comments on implementation
details, was not supplied to implementation contributors.

The group specifications record the prototype's new design decisions. Original
screenshots were not inspected before these eighteen implementations were
written. Their first screenshot checks examined only the newly generated output.
That work established modern runtime behaviour, not historical fidelity.

## Subsequent visual review — 9 December 2026

After the user asked for original-screen comparisons, researchers downloaded
and actually viewed original program captures, public video thumbnails and
storyboard stills. [VISUAL-REVIEW.md](VISUAL-REVIEW.md) records the sources,
platform/edition distinctions, visible differences and gaps. No BASIC program
was changed during that review. It identified BYE in the English index and
showed that several prototype screens and interactions differ substantially.

This later search did not intentionally open cassette images, program downloads,
source listings or disassemblies. Broad search results did automatically expose
short User Guide implementation excerpts concerning BUGZAP and MARSLANDER.
Those excerpts were excluded from the observation brief and were not used to
write code. The earlier review also contains implementation commentary; the
record must not be read as a claim that no researcher ever encountered any
implementation-related material.

For subsequent work, record observable inputs, outputs and screen functions in
a fresh behavioural brief. Keep original listings and internal implementation
details out of that brief. Write source, explanatory text, geometry and sound
choices independently. Historical screenshots are reference evidence, not
BSD-licensed production assets; none is included in this collection.

This record describes the materials used in this development session. It does
not assert that an AI model's training corpus is known or that a process label
alone proves legal independence.

## Descriptive sources consulted by the research stage

1. Acorn Computers, *Electron User Guide*, chapter 4, printed pp. 9-14:
   <https://www.acornelectron.co.uk/ugs/electron/acorn_computers/ug-english/chapter004_eng.html>.
   Purpose and controls of fourteen named entries, including INTRO and MESSAGE.
2. Acorn Computers, *Electron* promotional brochure, four pages:
   <https://static1.squarespace.com/static/668031d72eeda76df26fd015/t/69f35d33c67d0f6d08a113a8/1777556788567/Acorn%2Belectron%2B-%2Bpromotional%2BMaterial.pdf>.
   Advertises nineteen programs; also describes the platform's memory/display.
3. Masoud Yazdani, "ELECTRON GOTO", letter in *Acorn User* (1983), indexed scan:
   <https://manuals.plus/m/0b30e44afdb44d3571ae7d5555b7f45ad436ec47da4c19d3ad839192f9e288c6>.
   Author's confirmation of the turtle, maze, greeter and river-puzzle activities.
4. Dave E, "Start Programming With The Electron", firsthand review, *EUG* 71:
   <https://acornelectron.co.uk/eug/revs/addison/Start_Programming_With_The_Electron_000.html>.
   Names and observed functions of GREETER, RIVERGAME, TURTLE and SOLVER.
5. Centre for Computing History, physical cassette CH7026:
   <https://www.computinghistory.org.uk/det/7026/Acorn-Eledtron-Introductory-Cassette/>.
   Catalogues the cassette as 1983; Acorn Electron World's catalogue instead
   labels it 1982. No claim is made here that 1982 is a verified copyright date.

## Scope and dependencies

Nineteen names are now identified: the English INTRO menu shows fifteen main
entries, including BYE, and descriptive sources identify four book activities.
Only eighteen are implemented; BYE remains absent. This reconciles the name
count without asserting a verified physical tape edition or complete directory.
The screenshot review supplies the visual references for this correction.

The suite includes no historical recordings, ROMs, extracted character sets,
binary assets or third-party BASIC code. All pictures are constructed by the
new BASIC drawing procedures. Text glyphs and sound synthesis are supplied by
the selected runtime; the suite's licence does not relicense that runtime or
its fonts. BBCSDL's existing notices remain applicable.

Original Electron execution, exact historical timings and pixel-identical
output are not established by modern SDL execution. Track each qualification
separately in the manifest and README.
