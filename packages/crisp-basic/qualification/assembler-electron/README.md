# Reproduce the live Electron timing comparison

Use Node 24 and a separate checkout of [ElkJS at ff123355](https://github.com/dmcoles/elkjs/tree/ff123355407f79a91f808e31222dcca5d51ea87f).
The probe checks the four JavaScript files it uses and loads them only in
the external measurement process. Its memory starts with a small RAM
fixture and a synthetic interrupt vector. There are no ROM requests.
The application contains no external emulator code.

```sh
node qualification/assembler-electron/measure.mjs /path/to/elkjs > /tmp/elkjs-counts.json
cmp /tmp/elkjs-counts.json qualification/assembler-electron/elkjs.json
node --test tests/assembler-electron-live.test.mjs
```

The loop loads 85, stores it at &6000 and jumps back. The handler writes
32 to &FE05 to acknowledge the clock, paints &6001 and returns. Both models
receive a clock event after 100 rows of 128 nominal 2 MHz ticks. The
[reference run](measure.mjs) uses ElkJS's own RAM synchronisation, CPU,
display gating and IRQ logic. The [live run](compare.mjs) uses the
guest CPU and the monitor that the debugger uses. The fixture records
cumulative stores in rows 0–11 and 98–103, with row numbering from zero.

Two reference captures on 11 December 2026 agreed byte for byte. All
126 sampled cumulative counts matched across the seven modes. The first
12 rows produced 39 writes in modes 0–2, 47 in mode 3 and 86 in modes
4–6. Both models acknowledged the interrupt and wrote &6001 in row 100
in every mode. A first model charged five slow cycles at IRQ entry.
Four cumulative counts were one store low. Synchronising the three
stack writes and charging the other four cycles at full speed fixed the
difference. This is a calibration fixture. Agreement does not independently
validate every instruction, the initial phase of a real display or the
timing of a hardware interrupt.

The live model aligns RAM accesses to 1 MHz. In modes 0–3 it holds RAM
accesses beginning after slot 24 and before slot 96 until slot 96 on
active rows. Mode 3 leaves two rows free in every group of ten. It
approximates internal cycles as RAM accesses and a final ULA store as
a fast access. Device state updates at instruction boundaries. Synthetic
MOS calls keep their six-cycle timing. The underlying board still latches
display end at row 256 or row 250 for modes 3 and 6 and uses 40,000 ticks
per field. This probe stops before display end. That edge, mid-row
palette changes, interlace and physical IRQ latency remain unmeasured.

For the hardware context see the [Electron Service Manual](https://www.manuallib.com/download/2023-10-21/Acorn%20Electron%20Service%20Manual.pdf),
page 13. The [Electron User Guide, Appendix D](https://www.acornelectron.co.uk/ugs/electron/acorn_computers/ug-english/appendix_d_eng.html)
describes the 25-field half-period for flashing colours. The live lab
uses that default. It does not implement changing the period with *FX.
