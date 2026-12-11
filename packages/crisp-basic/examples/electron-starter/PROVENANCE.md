# Authorship and references

This directory contains new BBC BASIC implementations of educational activities
described for the Acorn Electron Introductory Cassette. The new source,
instructions, procedural geometry and sound choices use the repository's
[BSD-3-Clause licence](https://github.com/CrispStrobe/crispbasic/blob/5d1a7848438ccc736d338f9b48a8e694724b0eaa/LICENSE). This is an independent project with its
own presentation, not an Acorn release or an authorised edition of the cassette.

## Current work — 10 December 2026

The fourth pass repeated 33 scripted journeys, including controlled game
inputs, completed graphics loads and [additional book commands](BOOK-REPLAY.md).
German text translates our own program interfaces. It makes no claim about
the contents or behaviour of any historical German cassette.

The third pass on PR #156 used the English UEF image as an external input
to Electron emulators. We operated the keyboard and tape transport, observed
the display and tested specific user commands. The [observation notes](WORKFLOWS.md)
and [replay record](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/validation/electron-starter-workflows-20261210/README.md)
document the scope, versions, frame hashes and limitations. No historical
listing, disassembly or extracted graphics were used. No original media or
emulator code is distributed with this collection. All gallery pictures
show our independently authored programs.

Earlier stages are retained below in order to distinguish their sources and
methods from this subsequent emulation pass.

## First implementation improvement — 10 December 2026

This update used the recorded 9 December visual observations and the externally
visible instructions in [User Guide chapter 4](https://www.acornelectron.co.uk/ugs/electron/acorn_computers/ug-english/chapter004_eng.html).
No original BASIC listing, cassette binary, disassembly, sprite table, font or
music asset was used to write the changes. Contributors worked from our existing
source, the observation matrix and the documented controls/rules. The new
keyboard lessons, retained drawing/music data, game geometry, physics, wire
projection and menu adapter are independently authored.

The new SDL output was captured and viewed. Those images are our own program
output and may be included in this repository; they are not historical
screenshots. The [updated visual status](VISUAL-REVIEW.md) keeps implemented
motifs separate from unobserved timing, AI, original source compatibility and
remaining historical gaps. At that stage the physical edition and BYE sequence were
unverified. This record describes independent authorship, not a formal legal
certification of a clean-room process.

## Further usability work — 10 December 2026

The second PR #156 pass was designed from this repository's current source,
its tests and the rendered output of the new activities. It did not perform
new historical observation. Keyboard browsing and activity cards, the turtle
command language and recipes, sketch redo, piano rests/tempo/score editing,
river-puzzle hints and undo, maze presets and single stepping, and the arcade
instruments/help/streak bonuses are new usability and teaching decisions.
They should not be attributed to the historical cassette.

All new drawings use independently written BASIC geometry. The additional
screenshots are captured from these programs by a reproducible script; the
capture record includes source, runtime and image hashes. The
[current qualification](https://github.com/CrispStrobe/crispbasic/blob/5d1a7848438ccc736d338f9b48a8e694724b0eaa/validation/electron-starter-polish-20261210/README.md)
retains the earlier report as a separate record and states which runtime was
actually exercised.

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

All fifteen main programs and four companion-book entries have new
implementations. This count describes the names identified and exercised in
the English image. The physical release and pressing remain unverified.

The suite includes no historical recordings, ROMs, extracted character sets,
binary assets or third-party BASIC code. All pictures are constructed by the
new BASIC drawing procedures. Text glyphs and sound synthesis are supplied by
the selected runtime; the suite's licence does not relicense that runtime or
its fonts. BBCSDL's existing notices remain applicable.

Original Electron execution, exact historical timings and pixel-identical
output are not established by modern SDL execution. Track each qualification
separately in the manifest and README.

## Further observations on 10 December

A [second set of keyboard trials](https://github.com/CrispStrobe/crispbasic/blob/df3c30fb4f22499d44bbfad2a951dc49d389c289/validation/electron-starter-depth-20261210/README.md)
records user inputs, display hashes and observations for MARSLANDER,
BUGZAP, GOMOKU, TURTLE and SOLVER. The practice pilot, survey routes,
Storm, teaching positions, drawing procedures, rule lab, generated mazes
and browser interface are original work. The offline player embeds the
current CrispBASIC WASM interpreter, its dependencies and their notices.

The [next set of trials](https://github.com/CrispStrobe/crispbasic/tree/a465f533a13616dfa9d791faf221183a058eb9d5/validation/electron-starter-studio-20261210)
compares manual and automatic transport, clock resets, paced note sequences,
drawing modes and repeated design inputs. It includes keyboard and timing
data plus display digests. The teaching exercises, project format, browser
transport, mathematical models and visual designs are independently authored.
