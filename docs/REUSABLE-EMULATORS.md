# Reusable emulator packages

Keep the existing suppliers as the source of truth. Start with versioned
packages and documented entry points in bw-board and bw-circuit-ui. Give a
module its own repository when it has an independent release cycle, a useful
consumer outside Brickwright, and a dependency graph that stands on its own.
Brickwright should consume the same released artifact as those consumers.
The Media Lab supplies versioned media manifests and source provenance.

## Candidates

| Order | What exists | First standalone deliverable |
| --- | --- | --- |
| 1 | W65C02 and documented-opcode NMOS 6502 cores | Bus callback API and a CLI that runs a redistributable ROM fixture. Next expose a functional 6502 bench and a KIM-1 monitor profile. |
| 2 | Instruction-stepped Z80 core, Z80 bench, CP/M and Spectrum machine support | Core API and CLI, then a CP/M serial profile and Spectrum screen/input profile. Keep the optional floooh/chips cycle backend separately declared. |
| 3 | Functional 8086/8088, experimental 286 and 386 AT machines, and the 386 worker session | Headless PC runner with media slots, keyboard, screen capture, terminal I/O and disk export. Add a standalone PC player over the same worker API. Report coverage per CPU and profile. |
| 4 | CARDIAC, MCS-48/8049 with Kosmos CP1, and TMS1600 with Busch Microtronic | Small standalone trainers. Provide program loading and stepping in the CLI and the corresponding card tray, keypad or display in an embeddable player. Keep optional firmware packages separate. |
| 5 | Circuit engines and device models in bw-board, with board authoring in bw-circuit-ui | CLI for circuit validation, simulation and signal capture, plus an embeddable editor. Start with shared VIA, ACIA, UART, video and timer devices. Keep circuit-owned clocks and buses in the wired API. |
| 6 | RV32 core and machine, UART, interrupts, timer and virtual block device | Deterministic execution API and serial CLI using a bare-metal fixture. Add a Linux serial/disk profile once its separate guest-image contract passes. |
| Later | AVR, 8051/STC, RP2040, ESP8266 and LabWired adapters | Publish a stable adapter contract over the existing suppliers. Record each supplied engine and firmware license. Take NES and Amiga through their own supplier qualification before advertising reusable targets. |

Keep a CPU-only package distinct from complete computers. Publishing a CPU
API does not require bundling its ROMs, device graphics, disks or operating
system. A functional machine owns its configured peripherals. A wired machine
takes memory, I/O and timing from the circuit and must detect disconnections.
Expose these as explicit capabilities, with independent tests for each mode.

## Public surfaces

- **API.** Begin with JS/TypeScript exports for reset, bounded stepping, state,
  memory and bus callbacks. Add versioned machine capabilities and media
  slots. Keep worker transport, frame production and input at the machine
  boundary. Expose a C or WASM ABI only for a qualified portable backend.
- **CLI.** Run an authored program or load a manifest with explicit limits.
  Offer scriptable input, standard output for guest output and an optional
  machine-readable result. Keep media acquisition explicit. Ship one fixture
  and a reproducible invocation with each package.
- **GUI.** Provide a small embeddable emulator or trainer. Use the same
  session API for Controller integration and the standalone demo. Reuse
  bw-circuit-ui for circuit-authoring surfaces. Keep Brickwright's project
  format and editor outside the emulator package.

## Licensing and release evidence

Retain the existing license and notices on each file and track contributions
and dependencies before deciding to add MPL 2.0. Use MPL for new first-party
files where we want reciprocal sharing of distributed changes. Existing MIT
releases remain available on those terms. If a new MPL file incorporates
permissive code, keep the original notices and follow Mozilla's combination
guidance. Third-party cores, ROMs, disks and OS images retain their own terms
and need independent redistribution decisions.
[Mozilla MPL FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)
[Permissive code in MPL files](https://www.mozilla.org/en-US/MPL/2.0/permissive-code-into-mpl/)

MPL 2.0 permits combining covered code with separately licensed files,
including proprietary ones. Distributors of covered executable files must
make the corresponding covered source available and tell recipients how to
obtain it. Check the actual release contents, including bundled or minified
JavaScript and WASM, before publishing.
[Mozilla Public License 2.0, sections 3.1–3.3](https://www.mozilla.org/en-US/MPL/2.0/)

For a first release, require a clean external install, a public API version,
artifact checksums and dependency notices, the existing CPU conformance suite
for the admitted variants, and one real headless guest result. A GUI claim
adds a real screen/input run. A wired claim adds a test proving a missing
wire affects execution. Validate Brickwright against the exact released
artifact before updating its pin.
