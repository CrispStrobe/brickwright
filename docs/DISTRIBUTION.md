# Distribution and licensing

## Simulator and oracle policy

The browser and the shipped app use **only permissively licensed execution
paths**. External emulators are developer-side test oracles — they cross-check
our results in CI and are **never bundled** into the product or its dependency
graph:

- `ucsim-stc` (GPL) — an STC/8051 oracle, paired with the MIT `emu8051-stc`
  differential runner.
- `simavr` — an optional external AVR hardware/peripheral oracle.
- MIT `cemeyer/avr-emu` and `Gregwar/avrel` — independent CPU-level cross-checks.

GPL/AGPL oracle code stays outside the product entirely.

---

## Licensing

CrispWright's application code is **BSD-3-Clause**. The shipped dependency
set is open source under BSD-3-Clause, Apache-2.0, MIT and MPL-2.0 — **no GPL or
AGPL code is bundled**. [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) has the
exact file-and-package inventory.

### Why this base

The Scratch Foundation relicensed its whole stack from BSD-3-Clause to AGPL-3.0
on 2024-11-25 (scratch-gui commit `3de24da0`). CrispWright pins the **last
BSD-3 commit** of each component:

| Component | Pin | License |
|---|---|---|
| **scratch-gui** | `7a72429477eb` (v4.1.7, 2024-11-23) | **BSD-3-Clause** |
| **scratch-blocks** | `1.3.0` | **Apache-2.0** |
| **scratch-vm** | `4.8.115` | **BSD-3-Clause** |
| **scratch-paint** | `2.2.518` | **BSD-3-Clause** |
| scratch-render / audio / storage / svg-renderer | pinned | **BSD-3-Clause** |

> **Do not** swap in `scratch-blocks@2.x` — it is a ground-up Blockly rewrite
> incompatible with the v4 GUI.

Web and native editions can opt into **separately distributed** GPL tools or
media, with each tool's license and corresponding source shown at the point of
download; those user-initiated downloads stay separate from the BSD-3
application. A review-specific, self-contained build can disable remote
toolchains, machine images and extension JavaScript at compile time with
`BW_REMOTE_CODE_POLICY=deny` (the normal build policy is `allow`). The narrower
`BW_REMOTE_EXTENSIONS_POLICY`, `BW_REMOTE_TOOLCHAINS_POLICY` and
`BW_REMOTE_MACHINE_IMAGES_POLICY` variables override that umbrella
independently, so a review channel does not disable unrelated features.

### The bundled extensions

The 23 extensions under `overlay/scratch-vm/src/extensions/crispstrobe/` are
**20 MPL-2.0 and 3 MIT**. MPL-2.0 is file-level weak copyleft: the files may be
combined into a larger work under other terms, provided the MPL files stay MPL
and their source stays available — it is, in this repository. The upstream
`TurboWarp/extensions` gallery's GPL-3.0 covers its images, dev server and
website, not the extension code, and none of that is vendored here.

This was established by re-runnable checks, not by trust:

| check | result |
|---|---|
| license header of every bundled extension | 20 MPL-2.0, 3 MIT, 0 GPL |
| our 21 gallery extensions vs 129 third-party, distinctive lines ≥ 60 chars | **0 shared of 3,114** |
| bundled vs upstream TurboWarp's own extensions | **0 shared** |
| bundled vs every copyleft-flagged third-party extension | **0 shared of 424** |
| gallery images / dev server / site code vendored | **none** |

### How this differs from mainline Brickwright and from TurboWarp

CrispWright freezes a BSD-licensed Scratch stack (so upstream security and
compatibility fixes must be ported deliberately) and does **not** use
TurboWarp's compiler or addon system. In exchange it ships its own electronics,
debugger, lesson and native-device layers — including direct LEGO Bluetooth —
without depending on TurboWarp. CrispWright is not a TurboWarp fork.

### Trademarks

CrispWright is an independent project. **Not affiliated with or endorsed
by Scratch, MIT, the LEGO Group, STC, Arduino, or Raspberry Pi, nor by the makers of the
circuit file formats the Circuit tab imports and exports (KiCad, EasyEDA, EAGLE,
LTspice). All trademarks belong to their owners.** It is likewise not authorized
or sponsored by any company whose products, hardware, file formats or trademarks
it names for compatibility.

In particular, **LEGO®, MINDSTORMS, SPIKE, WeDo, BOOST, Powered Up and Technic
are trademarks of the LEGO Group, which does not sponsor, authorize or endorse
this project.** CrispWright uses these names only to identify the LEGO
products it supports. The virtual SPIKE hub is an independent reimplementation
and bundles no LEGO firmware (the LEGO MINDSTORMS MicroPython firmware that
real-hardware USB use requires is supplied by the user). Scratch is a trademark of the Scratch Foundation / MIT;
micro:bit is a trademark of the Micro:bit Educational Foundation; MakeCode is a
Microsoft project; and Arduino, Raspberry Pi, STC, Adafruit, Arduboy, and the
circuit file formats the Circuit tab reads and writes (KiCad, EasyEDA, EAGLE,
LTspice) are trademarks of their respective owners.

All such names are used only to identify compatible hardware, software and file
formats. Their use does not imply any affiliation or endorsement, and all
trademarks remain the property of their respective owners.

The virtual SPIKE hub uses an
[independent simulator backend](independent-spike/README.md) for Scratch
and native programs, with shared arena state and deterministic motor control;
supported LEGO SPIKE App 3 Python imports run through the same virtual hub.
