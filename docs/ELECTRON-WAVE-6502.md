# BIORHYTHMS 6502 plotting trial

The [standalone probe](../scripts/probe-electron-wave-6502.mjs) generates
the two BASIC II program tapes available in **Examples → Acorn Electron →
BIORHYTHMS** on the 6502 rows. The usual BIORHYTHMS and INTRO selections
retain their BASIC plotter. Choose the [6502 visitor or guided tour](ELECTRON-MOTION-6502.md#gallery-choices)
to use the assembly routine with INTRO.
The trial uses the same 32 KiB Acorn Electron configuration
and [pinned ElkJS checkout](ELECTRON-MEMORY.md#reproduction).

```sh
node --test test/electron-wave-6502.test.mjs
ELKJS=/path/to/elkjs node --test test/electron-wave-6502.test.mjs
node scripts/probe-electron-wave-6502.mjs --elkjs /path/to/elkjs --out wave-trial
```

Use a fresh output directory. After loading the English or German tape
enter `RUN`, then press Return for the sample. Try **Z** twice for the
two other zooms. Choose **1** to show the first wave and **N** to advance
by one period. Choose **3**, **0**, **H** and **Q** to complete the test.

## What runs on the 6502

The original program stores 23, 28 and 33 daily samples as decimal strings.
The trial stores each 10-bit height as two printable characters. BASIC II
assembles a routine at startup that walks the sample table, wraps the phase,
advances the horizontal coordinate and sends VDU 25 to the Electron OS.
In the seven-day zoom, accumulating sevenths keeps the plot aligned with
the original integer positions. BASIC retains calendar arithmetic, the
full-precision sine for numeric readouts, the centre markers and the lesson.
The 6502 routine uses the user zero-page area from `&70` to `&77`.

## Local emulator measurements

Each pair below gives English and German results in that order. The timing
starts after the date input and excludes typing, tokenization, assembly,
and cassette loading. An emulator frame is the unit of measurement.
Physical hardware timing remains unverified.

| Program | First plot, frames | ±30 days, frames | Tokenized bytes | Smallest free gap at a key, bytes |
| --- | ---: | ---: | ---: | ---: |
| Existing BASIC | 774 / 773 | 961 / 959 | 7,182 / 7,217 | 615 / 586 |
| Packed BASIC, original drawing loop | 742 / 741 | 928 / 926 | 6,355 / 6,390 | 1,442 / 1,413 |
| Packed BASIC with the 6502 routine | 585 / 584 | 605 / 604 | 6,930 / 6,965 | 760 / 731 |
| Same 6502 edition loaded through the tape ROM | 600 / 598 | 620 / 619 | 6,930 / 6,965 | 760 / 731 |

The packed BASIC control joins short statements and removes optional
keyword spaces. Replacing its drawing loop saved 157 frames on the first
plot and 323 / 322 on the wide view. Compared with the current gallery
listing, the trial uses 252 fewer program bytes and leaves 145 more
bytes free at the tightest sampled key request in either language.

The probe compares the complete VDU output and the 20,480 bytes of MODE 1
display memory at each of eight key requests. It also compares VDU output
for paced drawing two days from each end of the calendar. The UEF replay
must reproduce every ROM-tokenized byte. The free gap is sampled when the
program requests a key. Deeper execution paths could use more memory.

The optional tests also compare browser tokenization against the ROM tape
and exercise 45 invalid date responses followed by 25 blank responses
in both languages.

## Date correction and help

The first 6502 visitor could draw the sample but hit `No room` during
the first crossing calculation after an invalid date. The new spacing
pass saves 267 bytes in both accelerated listings, including their
visitor variants. To reproduce the longer check, load the trial visitor
directly. Enter `29/02/1900`, then press Return at the correction prompt.
Open **H**, return with Space and use **Z 1 N 2 N 3 N 0 Z**. Jump with
**J** to `31/12/9999`, try Right and Return, then choose **R**. Enter
`01/01/0001` for both dates. Finish with **Z Q**. Both languages matched
the gallery visitor at all 17 key requests, including the two calendar
limits. See the [combined checks](ELECTRON-MOTION-6502.md#longer-sessions-and-tours)
for the measured workspace.

## Packaged gallery checks

The [NMOS test](../test/crispbasic-electron-wave.test.mjs) runs without
firmware using the same processor as the integrated Electron. It verifies
that the four pinned 6502 listings (single and visit, EN and DE) share
the same plotter and sample tables. Each saves 252 tokenized bytes against
the corresponding BASIC listing.

The test encodes the 111-byte assembly block from the listings, places
the sample table across a page boundary and records calls to OSWRCH
and OSBYTE. The comparison uses the original decimal samples and computes
each x coordinate independently. It checks the initial move, every line
endpoint, one delay per point in paced mode and a balanced CPU stack.
The 8,172 calls cover 223,728 points across all three periods and zooms,
every starting phase, clipping at either edge and every combination of
two clipped edges. These include the single point left when both dates
are the last day of year 9999. This exercises the assembly routine
directly. BASIC input, date arithmetic and MOS rendering require firmware.

Run the first command after installing the pinned dependencies. For the
second, use the [supported private ROM pair](ELECTRON-ROM-RUNNER.md#repeat-the-checks).

```sh
node --test test/crispbasic-electron-wave.test.mjs test/crispbasic-electron-session.test.mjs
ELECTRON_ROMS=/path/to/private/images node --test test/crispbasic-electron-session.test.mjs
```

The second command runs both regular and accelerated tours in both
languages, including all 37 loads per tour. It also compares the ordinary
and accelerated single programs and visits at 26 input requests each.
The route corrects 29 February 1900, plots the leap day in 2000, opens
help, advances each curve by its period and rejects a jump before the
start. It then checks the upper limit, the next crossings beyond 9999,
Return to the reference day and the lower limit at 1 January 0001.
Each visit must return to INTRO with one mark.

For each comparison the test checks the rendered pixels and VDU bytes
at the same input requests. Diagnostics report emulated CPU cycles for
the first and wide plots and the minimum heap-to-stack gap at timed key
requests. A faster plot and a larger minimum gap are required in each
case. The accelerated rows remain optional pending a fresh successful
run with both ROMs. A skipped ROM test supplies no timing evidence.
