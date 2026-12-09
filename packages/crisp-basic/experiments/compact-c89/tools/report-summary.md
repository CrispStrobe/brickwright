## Summary

| | pure C (SDCC default) | C + 951-byte asm float core | best size (asm + `--max-allocs-per-node 100000`) |
|---|---:|---:|---:|
| ROM image (code + consts + runtime) | 20,054 B | 18,250 B | **17,243 B** |
| fits | 32 KiB (2 banks) | 32 KiB | 32 KiB (859 B over 16 KiB) |
| Rugg/Feldman BM1-7 vs Locomotive BASIC (geo-mean time ratio) | 1.69x slower | 1.06x | 1.05x (1.02x with 3 C fixes) |
| BM8 (`^` LOG SIN, 100x) | 10.3 s (Locomotive: 34 s) | 4.6 s | 4.4 s |
| tests (23 programs, exact output) | pass | pass | pass |

* **Size:** this deliberately minimal subset (42 keywords, a 5-byte float,
  strings with GC, 1-D arrays) is **17-20 KB**. It misses 16 KiB even at the
  best setting and fits two 16 KiB banks. *Estimate* for full Locomotive-level
  features in C: about 30-40 KB, i.e. three ROMs. A C build is about 2-2.5x
  the size of a hand-written assembly BASIC.
* **Speed:** pure C is **1.4-2.0x slower** than Locomotive BASIC on BM1-7,
  still faster than the Spectrum and close to the C64. Replacing only
  add/sub/mul/div/cmp with 951 bytes of hand-written Z80 brings it to **parity
  with Locomotive** (0.72x-1.22x per test). The C expression evaluator then
  takes about half of the run time.
* **Verdict:** feasible as a **two-ROM (32 KiB) CPC BASIC with
  Locomotive-class speed**, if the float core is assembly from the start and
  the evaluator's inner loop follows (about 2-3 KB of asm in total). A
  single-ROM, pure-C BASIC is not realistic.
