# BIORHYTHMS 6502 plotting trial

The [standalone probe](../scripts/probe-electron-wave-6502.mjs) generates
two additional BASIC II listings and program tapes on request. The gallery,
guided tours, and checked-in example files still use their existing
plotter. The trial uses the same 32 KiB Acorn Electron configuration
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
| Packed BASIC, original drawing loop | 745 / 745 | 931 / 931 | 6,623 / 6,658 | 1,174 / 1,145 |
| Packed BASIC with the 6502 routine | 589 / 588 | 608 / 607 | 7,197 / 7,232 | 493 / 464 |
| Same 6502 edition loaded through the tape ROM | 603 / 603 | 624 / 623 | 7,197 / 7,232 | 493 / 464 |

The packed BASIC control isolates the effect of joining short statements.
Against that control, replacing the drawing loop saved 156–157 frames on
the first plot and 323–324 on the wide view. The new routine occupies
more memory. Compared with the current gallery listing, the measured gap
decreased by 122 bytes in both languages.

The probe compares the complete VDU output and the 20,480 bytes of MODE 1
display memory at each of eight key requests. It also compares VDU output
for paced drawing two days from each end of the calendar. The UEF replay
must reproduce every ROM-tokenized byte. The free gap is sampled when the
program requests a key. Deeper execution paths could use more memory.

The optional tests also compare browser tokenization against the ROM tape
and exercise 45 invalid date responses followed by 25 blank responses
in both languages. Before changing the gallery, repeat the long-session
checks with the reduced workspace, refresh source pins and replay both
complete tours.
