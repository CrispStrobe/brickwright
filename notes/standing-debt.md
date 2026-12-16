# Standing debt, cross-repo gates, schematic corpus gates, working rules — notes

Detail for the `standing-debt` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Wire the RCX extension in `CrispStrobe/extensions` to call `runtime.rcxDownload` instead of only saving the `.rcx`; WebUSB LEGO tower (`0694:0001`) stays separate.
  *Done when:* upstream extension calls `runtime.rcxDownload`, the pin moves into Lite, and a test drives blocks through the hook.
- Implement `generateNQC(project)` in sb3-creator with refusal by name for NQC limits, then decide `TWO_WAY` only after `nqcToPseudocode` exists.
  *Done when:* `generateNQC` returns `{ok, nqc, reasons}` with refusal tests for 32 variables, 10 tasks and nested/recursive subs.
- Wire Robot Lab virtual transports (`lib/bw-sim/transports/`) into `sim-lab-pane.jsx` after the open Robot Lab PRs land, and remove them from KNOWN_DEAD.
  *Done when:* the pane offers scene bricks on these routes during a Lab connect and the six files leave KNOWN_DEAD in `test/no-dead-overlay-modules.test.mjs`.
- Localize Code route labels "EMVM console", "Linux 68K console", "PC/XT boot floppy" via a route-id to `{en, de}` lookup in the Code tab run menu.
  *Done when:* German run menu shows translated labels and the three entries leave the exemption sets in `test/i18n-no-hardcoded-strings.test.mjs`.
- Add the electrical-equivalence schematic gate: assert each rendered schematic is the same circuit the simulator solves (ROADMAP §6 "next gate").
  *Done when:* a test compares schematic connectivity to the solved netlist across the circuit corpus and fails by name on a mismatch.
- Unowned vendored leaves in ROADMAP 4.3/4.4 (`export-png.js`, `face-live.js`, `m6507-machine.js`, `blinkenrocket-modem.js`, `zx-tzx.js`) need an owner or product decision; Sim Lab worker leftovers (`castRay`, unused `interpolate()`) likewise.
  *Done when:* each listed file has an owner/decision recorded in notes, or leaves KNOWN_DEAD by being wired or removed.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 4. Standing debt

### 4.1 The dead-module ratchet — TRIAGED 2026-08-30, and the instrument was wrong

**Dead-module ratchet** (`test/no-dead-overlay-modules.test.mjs`) — this entry said **five**
entries and "the list may only go down". Measured 2026-08-22: **sixteen**. The ratchet did not
fail; the claim about it did, and nobody noticed because a growing exclusion list still shows
green.

Triaged 2026-08-30 under this file's own rule (promote with what-it-takes and blocked-on, or
delete). **16 → 13**, and each remaining entry now names the item below that owns it, enforced:

| left the list | why |
|---|---|
| `schematic-svg.js` | never was dead — `scripts/render-schematic.mjs` imports it, and that script IS the `verify:schematic-corpus` gate |
| `trace-oracle.js` | never was dead — `scripts/oracle-differential.mjs` imports it |
| `flyout-resize.js` | DELETED. Ours, unwired, and its feature is deferred rather than pending (§3.2) |

**Two of twelve "known dead" modules had a live consumer, and the scan was never pointed at it.**
It walked `packages/scratch-gui/src` and nothing else, so a module whose only caller is a *tool*
read as dead — for as long as the list has existed. The scan now also walks `scripts/`.

It deliberately still does **not** walk `test/`. Every bug in that file's header was correct code
that passed its own tests; a test is the one caller that proves nothing, and counting tests as
consumers would make the ratchet green for exactly the modules it exists to find. The distinction
is: `scripts/` ships behaviour (a gate, a build step, a CLI), `test/` observes it.

**The anchor gate.** §4 said the exclusion list was "a roadmap hiding in a test", and the fix for
that was a rule somebody had to remember. It is now a test: every entry carries a `roadmap` field,
and the gate refuses an entry whose item does not exist **or whose item never mentions the file by
name** — because sixteen entries pointing at one heading called "standing debt" is the state this
started in, and a gate that only checked the heading existed would have called it ownership. The
gate is mutation-proven in-place (`the anchor gate can fail (three ways)`): a fabricated anchorless
entry, one naming §99.9, and one pointed at a real item that does not name it.

**Why "delete the vendored file" is not the tool the rule assumed.** For a file we wrote it is
(that is how `flyout-resize.js` went). For a vendored one it is not: `sync-bw-board.mjs --dir`
enumerates the source tree and restores anything missing, so a deletion in lite survives until the
next sync. The only durable form is an entry in the sync script's `EXCLUDE` set — and that set
exists for one hard reason (`pin-functions.js` imports node builtins and cannot enter a browser
bundle), not for tidiness. Two rules stand against widening it: *"vendor scripts must copy the
complete tree or fail before writing"* — a partial vendor shipped mixed builds for days once — and
the script's own import-resolution check, which throws the moment upstream wires an excluded leaf
to anything (`imports ./m74c922.js, which was not vendored`). A discretionary EXCLUDE is a landmine
armed by somebody else's commit in another repo. So the vendored entries below are **promoted, not
deleted**, and that is the reasoned answer to the rule rather than a dodge of it.

### 4.2 sdcc-wasm dist: loaded by computed URL, which no static scan can follow

`cc1.js`, `sdcc.js`, `sdas8051.js` and `sdld.js` under `lib/sdcc-wasm/dist/` are Emscripten output.
Verified 2026-08-30: `lib/sdcc-wasm/compiler.js` loads all four stages as
`import(/* webpackIgnore: true */ resolve('<name>'))`. The specifier is a **function call**, so no
import scan can resolve it and no scan ever will — this is not debt awaiting a decision, it is a
permanent property of loading an Emscripten artifact by URL.

**What it would take to remove the exclusion:** nothing worth doing. Rewriting the loader to use
literal specifiers would make webpack try to bundle a multi-megabyte Emscripten module into the
app chunk, which is the thing `webpackIgnore` exists to prevent.
**Blocked on:** nothing. Closed by design; the entry stays because the *scanner* cannot see the
caller, not because the caller is missing.

### 4.3 bw-circuit-ui is vendored wholesale, demo entry included

`sync-bw-circuit-ui.mjs` copies upstream's `src` tree rather than cherry-picking, which is
deliberate: a cherry-picked vendor is how a partial tree shipped mixed builds. Four files arrive
that lite does not use.

| file | what it would take to wire it | blocked on |
|---|---|---|
| `main.jsx` | nothing — it is upstream's standalone demo entry point, and lite has its own | never. It is not a feature; it is another app's `index.js` |
| `demo-netlist.js` | nothing — the fixture the demo above loads | same |
| `export-png.js` | a "save schematic as PNG" affordance in `SchematicPanel.jsx`, plus a decision about where the file goes on iOS/Android (the share sheet, not a download) | product decision. The SVG path already exists via `render-schematic.mjs`; PNG is a convenience nobody has asked for |
| `simulation.js` | nothing, and it should stay unwired: lite drives the board through **bw-board**, and "one board, one truth" is the law most regressions have violated. Wiring bw-circuit-ui's own simulation shim would create a second engine | nothing. Wiring it would be the bug |

Three of the four are permanently correct as exclusions. `export-png.js` is the only one with a
plausible future, and it has no date because nobody has asked for it — which is now written down
here rather than implied by a one-line comment in a test.

### 4.4 bw-board device modules waiting on their device

Leaves of the vendored bw-board tree. Each is a leaf in the strict sense — nothing inside the
vendored tree imports it either — so they cost nothing in the bundle (webpack never reaches them)
and everything in legibility, which is what §4 was complaining about. These are the six device and
hardware features the planning docs could not see.

| file | the feature | what it would take | blocked on |
|---|---|---|---|
| `avr-peripherals.js` | SPI/I2C/EEPROM on the AVR debug path | **nothing — SUPERSEDED 2026-09-25.** The avr8js debug target exists (`avr8js-debug.js`) and the adapter itself now owns all three: I2C through `twi-bridge.js` to the board's I2C parts (measured: a Wire sketch draws an exact checkerboard on an SSD1306), internal EEPROM and hardware SPI on the pins (bw-board #43, `e8b927b`: `EEPROM.write()` hung and `SPI.transfer()` read `0xFF` before). `test/arduino-sketch-route.test.mjs` holds the EEPROM and Wire starters on the pinned engine. The file stays a leaf; its `wirePeripherals()` now defers to the adapter's EEPROM | nothing |
| `face-live.js` | resolving a board face against **tethered** hardware instead of the simulated board | a live-hardware transport (ScratchLink/WebSerial is present; a board-identity handshake is not) and a decision about what happens when the tethered board disagrees with the designed one | tethered-hardware mode, which has no design yet. `§3.4` long-horizon |
| `m6507-machine.js` | Atari 2600 / SBC6507 as a device target | a device-selector entry, an example set, and a display path — the 6502 workstation shape already exists (`test/6502-workstation.test.mjs`), so this is mostly wiring plus content | nothing technical. Unscheduled: no example corpus, and a device with no lessons is a device nobody uses |
| `m74c922.js` | **LANDED 2026-08-30:** physical 4×4 keypad encoder IC | `tier2-parts.js` now registers the model; Lite acceptance covers all 16 codes, release, rollover, true-Z `/OE`, broken matrix wires and scheduler chunking | unblocked and removed from `KNOWN_DEAD`; the existing sidecar/art and designer palette make it placeable |
| `blinkenrocket-modem.js` | audio-modem firmware upload to a Blinkenrocket | a UI affordance for "upload over the headphone jack", and the browser audio-output path to drive it | no owner. The firmware regression canary (`blinkenrocket-firmware`) exists on the box; the app-side feature does not |
| OpenSE BASIC 3.2.1 | Spectrum 48K BASIC with keyboard and a tape deck | Machines downloads the verified Media Lab ROM or uses a local copy. The 48K Code profile tokenizes numbered source with pinned zmakebas, starts the generated TAP in Controller, and can export it. Machines accepts TAP, standard-speed TZX, and 48K SNA or Z80 snapshots, with the display in Controller. | The picker, tape and snapshot intake have landed. |
| `zx-tzx.js` | loading ZX Spectrum tape images | a Z80 machine target that accepts tape input — `z80-debug.js` and `z80-extract.js` both came OFF this list already, so the machine half is live; the tape half is not | a file-in affordance and a decision about where tape images come from (bundled corpus vs user upload) |
| `i8086-asm.js` | **LANDED 2026-09-04:** writing 8086 assembly in the ASM tab and running it | `lib/bw-asm/assemble-route.js` routes an 8086/8088 device to this module IN THE BROWSER and everything else to the hosted service; `lib/bw-debug/i8086-dos-bench.js` boots the resulting .COM/.EXE on the DOS service layer, which `debug-runner.js` used to refuse by name. Six MIT programs from the Amey-Thakur corpus ship as ASM-tab examples, attribution included, and the gate assembles AND RUNS every one | unblocked and removed from `KNOWN_DEAD`. **The decision this row asked for was taken, not dodged:** two assemble routes in one tab, argued for in that module's header — the alternative was never one route, it was no 8086 ASM tab, because neither ca65 nor sdasz80 has an 8086 back end. The cost (two error surfaces) is bounded by three asserted rules: one function decides the route, neither route can leak into the other, and every result says which one ran |
| `i8086-emu8086.js` | nothing in lite, by design | its consumer is bw-board's corpus harness, which lite does not ship. It adapts the emu8086 dialect (flat `ORG 100h` files with no segment) so the 525-file teaching corpus can be run against the core | nothing. It is here because the sync copies bw-board's full `src/` tree, and the honest entry for that is "not ours to wire", not a pending feature |
| `i8088-biu.js` | measured 8088 bus-cycle prediction | its consumer is bw-board's cycle-model corpus; lite runs the instruction-stepped machine and does not expose a cycle-accurate mode | the cycle model is upstream verification infrastructure, copied here only because the vendor sync carries the full `src/` tree |
| `reseat-gate.js` | cross-family machine equivalence checking | its consumers are bw-board's reseat acceptance tests, which compare edge sequences while developing machine substitutions; it is not an app service | nothing in lite. Keep it with the complete vendored source until the upstream project moves test helpers out of `src/` |

None of these has an owner, and saying so is the point: the rule was "no entry may remain *later*,
no owner, no date", and the honest resolution for five of six is **no owner, and here is exactly
what the next person would have to build**. That is a tracked item. "Wired when AVR debug lands"
was not.

### 4.5 Attribution wart

The `project-data.js` rotation-centre fix was swept into `333fae8` ("vendor bw-circuit-ui") by a
concurrent `git add -A`. Content is correct and verified; only the attribution is wrong. Not worth
rewriting under another active session. Recorded so the commit log's oddity has an explanation.

---

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 5. Cross-repo gates that cannot fire in CI — **CLOSED 2026-08-28**, re-measured

Both defects below are fixed. Re-measured on 2026-08-28 by comparing lite's own emitter
against lite's own extensions — no second checkout, which is the point of the fix §5.1a made.
**The numbers, so nobody has to derive them again:**

```
stc12    emitter names 31 opcodes, extension defines 30, emitted-but-undefined: 0
devices  emitter CREATES 36,      extension defines 48, emitted-but-undefined: 0
         all eleven devices_oled*/devices_tft* opcodes are present
gate     test/example-vm-execution.test.mjs — 290 pass, 0 fail, 0 skipped
```

The one apparent survivor is instructive and is NOT a gap: `stc12_readpin` is named by the
emitter but defined nowhere. Every one of its four references is a **read** —
`b.opcode === 'stc12_readpin'` in a lowering path — and nothing constructs a block with it.
The extension defines `stc12_read`, which is the opcode actually produced. That is this
section's own rule (*check what is emitted, never what is mentioned*) applied back to itself;
a grep for the name alone would have reported a defect that does not exist.

The history below is kept because the METHOD is worth more than the verdict, and because
§5.1a's "gate it inside one repo so it cannot skip" is the pattern to reach for the next time
a check needs two checkouts.

### 4.6 smallerc-wasm dist: computed-URL blindness only — the caller is wired (2026-09-05)

`smlrc.js` and `smlrpp.js` under `lib/smallerc-wasm/dist/` are Emscripten output, loaded by
`lib/smallerc-wasm/compiler.js` as `import(/* webpackIgnore: true */ resolve('<name>'))`. That is
exactly §4.2's situation and is closed for the same reason: the specifier is a function call, so
no import scan can ever follow it. Those two glue files are all that stays listed.

**The second half of this section was wrong and is withdrawn.** It said nothing imported
`compiler.js` because the assembler "is MASM-dialect and rejects that output on line 1
(measured 2026-09-04)". The NASM front end landed in `bw-board/i8086-asm.js` the same week and
nobody re-measured. Re-measured 2026-09-05 by `test/smallerc-to-i8086-asm.test.mjs`, which
prints its tally on every run: **five of five** programs `test/smallerc-wasm.test.mjs` compiles
assemble unwrapped, and `detectDialect` reads every one as NASM without being told. The only
refusal on that corpus is the CPU variant (`"LEAVE" is an 80186 instruction`), which is why the
C route passes `variant: '80186'` and `setcc: true`, both argued for in `bw-asm/assemble-route.js`.

`compiler.js` now has a real caller: `bw-asm/assemble-route.js` (`compileC8086` is the pipeline,
`requestCBuild` the device decision), reached from the C tab's ▶ Run C on 8086. Zero network
requests on that path — the hosted service has no 8086 C back end, so there is nothing to fall
back to and the route does not try.

**Where the pipeline still ends, named:** `float` compiles and does not assemble (smlrc emits
`extern ___fixsfsi` for its soft-float runtime; the flat-image assembler has no second module to
find it in), and `long` is refused by smlrc itself (`-seg16` has no 32-bit integer). Both are
pinned as named expectations in the test. Matrix cell C × 8086: native, local, simulator only
(`.COM` export for real hardware is plan task N10).

### 4.7 The RCX tier — CLOSED 2026-09-21, the pair has a caller

Both `lib/rcx/rcx-protocol.js` and `lib/rcx/rcx-serial.js` were in the dead-module list for one
reason — no call site — and `lib/rcx-download-hook.js` is it. `runtime.rcxDownload` is installed
from `vm-manager-hoc.jsx` exactly as `runtime.nqcCompile` is, with the same
`{ok, log}` shape and the same look-it-up-at-call-time contract, so an app that lacks the hook
keeps today's save-the-file behaviour rather than breaking.

`nqc.js` under `lib/nqc-wasm/dist/` stays in the ALLOWED list, and for a different reason than
either of those had: it is Emscripten output loaded through a computed, webpack-ignored URL, so
no static scan can follow it. That is §4.2 and §4.6's situation, not a pending one.

**What the whole path now is, end to end and with no network:** blocks → NQC (the extension's
transpiler) → `.rcx` (the vendored MPL compiler, byte-identical to native nqc on eight fixtures)
→ framed commands (the clean-room protocol, matching NQC's own captured frames opcode for opcode)
→ a tower (Web Serial at 2400 8-O-1, which NQC's own port request confirms) → the brick. The one
thing nobody may ship is the brick's firmware; see `docs/RCX-FIRMWARE.md`.

**Still open, and named rather than implied:** the extension does not yet CALL
`runtime.rcxDownload` — it saves the `.rcx`, which is what it was written to do. That is an
upstream change in `CrispStrobe/extensions`, and until it lands the hook is installed and unused
by anything but its tests. WebUSB (build order step 5, endpoint handling for LEGO's USB tower
`0694:0001`) remains unwritten and is not on this path: a home-built tower is an ordinary serial
adapter and Web Serial reaches both.

### 4.8 An NQC flavour for the Code tab — HALF LANDED 2026-09-21

The ask was "could the C tab take an NQC flavour for direct coding", and that half is done: there
is an **NQC tab**, you type in it, and two buttons compile it (`runtime.nqcCompile`, the vendored
MPL build, no network) and send the result to a brick (`runtime.rcxDownload`). It appears when the
RCX extension is loaded — the RCX has no DEVICE line, so the usual `currentDevice()` test does not
apply — and stays out of everyone else's way.

**The scoping in the previous version of this entry was wrong about where the work was.** It said
the Lite half was "one line per branch in `deriveBuffer`" and the real work was `generateNQC` in
sb3-creator. That is true for blocks → NQC, and irrelevant to what was actually asked: typing NQC
needs no generator at all. The dispatch in `deriveBuffer` was never touched.

**One conflation had to be undone to do it.** The editor decided read-only by asking `TWO_WAY.has(lang)`,
and every one-way tab so far happened to be generated output — the MicroPython preview, the ASM
listing — so read-only was right by accident. NQC is one-way *and* the tab you are meant to type
in. The question is now `EDITABLE_ONE_WAY`, "is this mine to edit", which is what it should have
been asking. Adding `nqc` to `TWO_WAY` would have made the editor writable and also offered a
"to blocks" button for a front end that does not exist; the test refuses that specifically.

**Still open — the other half, blocks → NQC.** `generateNQC(project)` in sb3-creator, a third
C-family target beside `generateC` (8051 bare metal) and the host C target, with unlike
constraints: no heap, 32 variables total, `task`/`sub` rather than functions, subroutines that
cannot nest or recurse, ten task slots. Anything exceeding those must be **refused by name** the
way `generateBASIC` refuses a multi-WHEN program — `{ok, nqc, reasons}` is the existing shape.
Only after that does `TWO_WAY` membership become a question, and it additionally needs
`nqcToPseudocode`, which is the larger half and worse done badly than not done: a lossy round trip
through the Code tab silently eats blocks.

Note that the RCX extension already transpiles ITS OWN blocks to NQC. `generateNQC` is a different
thing — a whole Scratch project, not one extension's vocabulary — and the two should not be
confused when someone picks this up.

### 4.9 The Sim Lab physics worker — CLOSED 2026-10-17, the physics runs in it

Was: `physics/physics-worker.js` and `physics-client.js` were built and tested but imported by
nothing, because `bw-sim/hub-bridge.js` reads every motorised joint's angle synchronously on each
5 ms step and feeds it to the hub's motor controller before the next step, and splitting that
loop across a message boundary would add a step of latency to every encoder reading.

Done without splitting the loop: the controller stays on the main thread (the VM needs it
synchronously), and the worker runs the SAME bridge step against a mirror of the controller's
state, one batch per tick, returning one frame per step (encoders, IMU, sensor rays of that
step). The main thread replays the real controller over those frames, so waits and
run-for-degrees promises finish on their step; a command that changes the controller while a
batch is in flight makes the worker redo the batch from a Jolt checkpoint. Results are
bit-identical to the main-thread physics (`test/bw-sim-physics-worker-session.test.mjs`); the
design is docs/SIM-LAB-PLAN.md "§4.9 The physics worker". The browser gate runs every Sim Lab
check with the worker in use. Both files left KNOWN_DEAD in the commit that wired them
(`test/no-dead-overlay-modules.test.mjs`).

Still open, named: `castRay` from the main thread (nothing needs it today; it would be an async
query); `interpolate()` in physics-client.js is unused (the view draws the last batch's poses);
Jolt in the worker is single-threaded.

### 4.10 The Robot Lab RCX VM (R5) — BUILT 2026-10-17, RUNNING IN THE LAB 2026-10-19

`lib/bw-sim/routes/rcx-vm/rcx-vm.js` (with `rcx-bytecode.js` and `rcx-program.js`, which it
imports) is the clean-room interpreter of the RCX standard-firmware bytecode that
docs/ROBOT-LAB-ARCHITECTURE.md §3.5 and §7 R5 call for: NQC source → the in-repo `nqc-wasm` →
`.rcx` → this VM → ports. It is a pure, step-driven route module (`advance(ms, ports)`,
`snapshot()`/`restore()`), built ahead of its consumer on purpose: the `VirtualHub` interface,
hub registry and generic bridge are slice R1, being written concurrently, and the VM must not
touch them. So `rcx-vm.js` is in KNOWN_DEAD (`test/no-dead-overlay-modules.test.mjs`) with this
section as its owner. What it does, the sources it was written from and what is missing:
docs/ROBOT-LAB-RCX.md. Tests: `test/bw-sim-rcx-vm.test.mjs` (compiles real NQC in Node).

**Left KNOWN_DEAD 2026-10-19:** `hubs/rcx/rcx-virtual-hub.js` (R5's adapter: outputs → `pwm`
drives with 8 levels, device readings → raw ADC values, the VM's state in exportState so the
worker's mirror redoes a batch) imports it; a virtual `rcxDownload` target "Robot Lab RCX" puts
NQC programs into it. docs/ROBOT-LAB-RCX.md "The hub" says what runs and what is missing.

### 4.11 Robot Lab virtual transports — BUILT 2026-10-21, NOT YET WIRED INTO THE PANE

The hub-coverage gaps that needed a transport, not a brick (docs/ROBOT-LAB-HUB-COVERAGE.md):
EV3 and NXT over Web Serial and over their WebSocket bridges, ev3dev over HTTP, the Powered Up /
BOOST HTTP bridge and the SPIKE 2.x bridge. Each adapter speaks exactly what the vendored extension
sends, and routes it to the brick's EXISTING session or GATT peripheral. The files are
`lib/bw-sim/transports/`: `virtual-serial.js` (a `navigator.serial` double), `virtual-bridge.js`
(a WebSocket relay double: binary, base64 or text framing), `virtual-http.js` (a `fetch` double),
`virtual-ev3dev.js` (the ev3dev bridge's requests), `virtual-ble-bridge.js` (the LWP3 HTTP bridge)
and `virtual-spike-stream.js` (the 2.x REPL double as a byte stream). The end-to-end tests drive
the real extensions through them into the Lab physics: `bw-sim-virtual-transports-ev3`,
`bw-sim-virtual-ev3dev`, `lab-hubs-bridge`, `bw-sim-virtual-transports-nxt`, `bw-sim-spike-bridge`.

They are in KNOWN_DEAD (`test/no-dead-overlay-modules.test.mjs`) with this section as their owner,
and for the same reason as §4.10 before it: the consumer is the Robot Lab pane, which installs
the scene's peripherals (`components/tw-pseudocode/sim-lab-pane.jsx`, through `bw-sim/sim-lab.js`).
Open Robot Lab PRs edit both files, so the pane wiring is a separate change made after they land.
That change offers the scene's bricks on these routes while a Lab program connects. It does not
take over a real serial port or a real bridge on the user's machine.

### 4.12 cowgol-wasm dist: loaded by verified blob URL, which no static scan can follow (2026-12-04)

The offline Cowgol compiler's Emscripten glue under `lib/cowgol-wasm/dist/` is §4.2's situation
again. `cowfe-16bit.mjs`, `cowbe-8080.mjs`, `cowbe-z80.mjs`, `cowasm-8080.mjs`, `cowasm-z80.mjs`,
`cowlink-ncpm.mjs` and `cowlink-ncpmz.mjs` (f03c7c2dd), `em22/cowfe-em22.mjs`,
`em22/cowbe-em22.mjs` and `em22/cowlink-em22.mjs` (1a2951797), and `em44/cowfe-em44.mjs`,
`em44/cowbe-em44.mjs` and `em44/cowlink-em44.mjs` (fb9002e65) are named only as `module` strings
in the generated `pins.js`. `cowgol-wasm/runtime.js` fetches each one as bytes, checks its length
and SHA-256 against that pin, and imports the verified bytes from a `blob:` URL (`importGlue`), so
the code that runs is the code that was hashed. webpack copies the directory to
`static/cowgol-wasm/`; nothing imports the files by specifier, and nothing should. The caller is
wired: `bw-lang/cowgol-compile.js` and `cowgol-wasm/worker.js` import `runtime.js`. The thirteen
files are in the ALLOWED list of `test/no-dead-overlay-modules.test.mjs` with this section as
their owner.

### 4.13 Code route labels are English in German too — OPEN (2026-12-04)

The ACK and CrispBASIC route labels "EMVM console", "Linux 68K console" and "PC/XT boot floppy"
(`lib/bw-lang/ack.js`, `lib/crispbasic-compiler.js`) are admitted as names in
`test/i18n-no-hardcoded-strings.test.mjs`'s exact-value label sets, like "Z80 bench ROM" and
"RISC-V console" before them, so main could go green. "console" and "boot floppy" are words, not
names: a German learner reads "PC/XT boot floppy" in the run menu while the German help already
says "PC/XT-Startdiskettenprofil". The fix is a route-label lookup in the Code tab (route id →
`{en, de}`, read with the tab's locale) and the three entries leaving the exemption sets. Owned
by whoever next works on the Code tab's run menu.

### 5.1 The stc12 extension lite ships is missing 8 opcodes the emitter emits — FIXED

A gate that needs two checkouts side by side runs on a developer machine and **skips in CI**, where
only its own repo is cloned. It then reports as a pass forever. This is the `SKIP`-reads-as-success
failure from §"Working rules", promoted here because it is currently hiding a shipped defect.



Measured 2026-08-22 on a machine with both checkouts:

```
sb3-creator emits            28 stc12_* opcodes  (derived from sb3Creator.js, not hand-listed)
lite's bundled extension     20 blocks           overlay/scratch-vm/src/extensions/crispstrobe/stc12/index.js
sb3-creator reference copy   30 blocks           reference/extensions/stc12.js  — has all 28
```

Missing from the copy lite ships, present in the reference:

`stc12_whenkey` · `stc12_seg_shownum` · `stc12_seg_showdigit` · `stc12_seg_setsegs` ·
`stc12_seg_clear` · `stc12_led_set` · `stc12_led_only` · `stc12_keypad`

**One** shipped gallery example emits them: **`79-a2-sampler`** (`DEVICE STC89C52RC`, which uses
the same `stc12` extension id). This entry first said three, naming `77-keypad-keyshow` and
`78-a2-calculator` too. That was wrong, and wrong in an instructive way: it came from grepping the
`.bw` sources for verb *text*, which finds the words without establishing that they lower to those
opcodes. Transpiling each example to `.sb3` and reading the emitted opcodes shows only
`79-a2-sampler` producing `stc12_keypad`, `stc12_led_only`, `stc12_seg_clear`, `stc12_seg_shownum`
and `stc12_whenkey`. Check what is emitted, never what is mentioned.

Two independent methods agree, which is why this is stated as fact and not suspicion: executing the
bundled extension's `getInfo()` yields 20 blocks, and grepping the file finds those opcode strings
absent entirely. The device-gating trap was checked and excluded — gating in that file uses
`hideFromPalette`, which keeps a block defined; these are not defined at all.

**What the app does with an undefined opcode — measured, and the answer is nothing.** The project
loads clean. The VM pushes the block as an operation and the GUI does not assert on the unknown
type in the path that matters; every layer fails quietly. There is no downstream layer that will
complain on a learner's behalf, which is exactly why the fix had to put the opcodes into the
shipped extension rather than rely on an error surfacing.

**FIXED** — the bundled extension now defines all 28 emitted opcodes (20 blocks -> 30).

### 5.1a AMENDED 2026-08-23 — the count above is wrong, and the gap is wider than stc12 (both halves now FIXED)

Now measured by a gate that runs in lite's own CI on every push
(`test/example-vm-execution.test.mjs`), so this no longer depends on a second checkout being
present. Full detail: `docs/EXAMPLE-CORPUS-FINDINGS.md`.

- **One example is affected by the stc12 gap, not three.** `79-a2-sampler` authors
  `stc12_whenkey`, `stc12_keypad`, `stc12_seg_shownum`, `stc12_seg_clear`, `stc12_led_only`.
  `77-keypad-keyshow` and `78-a2-calculator` author only `stc12_setport` and `stc12_tableindex`,
  and the bundled extension defines both. What those two hit is a *referee* limitation — lite's
  trace oracle does not speak `stc12_setport` — which is a different problem with a different fix.
  Worth correcting because the §5.1 count is what decides how urgent the re-vendor is.
- **A second, unrecorded instance of the same shape, affecting seven more examples.** The emitter
  emits eleven `devices_oled*` / `devices_tft*` opcodes and **neither lite's bundled `devices`
  extension nor sb3-creator's `reference/extensions/devices.js` defines one of them.** Both copies
  stop at the LCD verbs. Unlike the stc12 half this is not a vendoring lag — there is nothing
  upstream to vendor. Affected: `55-oled-hello`, `70-calculator`, `70-calculator-simple`,
  `72-pico-oled-hello`, `73-voltmeter`, `75-battery-tester`, `51-tft-pixels`. Three of them reach
  no extension method at all, so the thing the example exists to show does not happen.
- **The open question is answered for node, not for the browser.** With the bundled extension
  registered, `vm.loadProject` neither drops the blocks nor fails: 79-a2-sampler loads all 51 of
  its blocks and the undefined ones are simply never dispatched. But node's `sb3.js` keeps
  unknown-prefix blocks where the browser drops them, so the browser answer still needs a headless
  browser run. That is why the gate covers this class STATICALLY — comparing emitted opcodes
  against the bundled extension's `getInfo()` and methods — rather than by watching the VM.
- **The general fix §5.1 asks for, applied.** Option (a): the comparison now runs entirely inside
  lite, between lite's emitter and lite's extensions, so both inputs are always present and the
  gate cannot skip. **The sentence that used to end this bullet — "sb3-creator's
  `test/stc12-conformance.test.mjs` still carries `skip: availableCopies < 2` and still reads
  as a pass in its own CI; that one is unfixed" — is FALSE, and has been since sb3-creator
  `517c146` ("Make the stc12 conformance gate unable to skip: vendor what the siblings ship").
  Corrected 2026-08-30 at sb3-creator `6d15d2a`, by reading the file rather than the note.**
  That repo took option (b) of the three below: the gallery and lite copies are vendored as
  pinned snapshots under `test/fixtures/downstream/`, so the comparison runs in every
  environment with no skip branch at all, and `MANIFEST.json` asserts the per-snapshot
  `expectedMissing` set EXACTLY — a new gap fails, and so does a gap fixed upstream without
  re-vendoring, which stops an exemption outliving its cause. One `skip` remains in that file
  and it is the opposite shape: `…: vendored snapshot matches the live sibling checkout` adds a
  drift check where a sibling happens to be on disk, and its own comment says "it adds a check,
  it is not the check". Both halves of the gap this section names are therefore closed. The
  §3.5 item 6 work (the eleven `devices_oled*`/`devices_tft*` opcodes), which was never a
  skipping-gate problem, is also DONE since lite `802fc1050` (`KNOWN_MISSING_OPCODES` in
  `test/example-vm-execution.test.mjs` is empty; corrected 2026-09-25).

**Why CI never saw it** (history — the mechanism described here was removed by sb3-creator
`517c146`; kept because the failure mode is the lesson). `test/stc12-conformance.test.mjs` USED TO
find copies at `../../lego/brickwright-lite/…` (bundled), `../../extensions/…` (gallery) and
in-repo (reference), carrying `skip: availableCopies < 2`. sb3-creator's CI clones only
sb3-creator, so exactly one copy existed and the test skipped with "need two copies to compare" —
indistinguishable, in a green run, from a comparison that passed. It hid a bundled extension that
was eight opcodes short for five days, with one shipped example quietly inert.

**The general fix, which matters more than this one bug:** a cross-repo gate must either (a) check
out its sibling in CI, or (b) vendor a pinned snapshot of what it compares against so the
comparison is always possible, or (c) fail — not skip — when its inputs are absent, on the grounds
that a gate nobody can run is a gate nobody should trust. Pick per gate and write down which.
Audit the other cross-repo gates for the same shape before assuming this is the only one.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 6. Schematic corpus gates — LANDED 2026-08-21, know what they do and do not cover

`scripts/render-schematic.mjs` + `test/schematic-*.test.mjs` now render every
`circuit*.json` — **1,034 variants** — and fail the build on non-zero wire/symbol crossings or
symbol overlaps. Reviewed byte-stable SVG baselines live in `docs/schematic-baselines/`.

Know the boundary, because the campaign that built these already tripped over it once: an earlier
246-file pass covered only each example's *default* circuit and checked size/overlap, and a Pico
motor example exposed that it never asked whether a wire crossed a foreign symbol or whether a
terminal met the artwork it named. The current gate covers **mechanical legibility** across all
variants. It does not assert that a schematic is *electrically* the same circuit the simulator
solves. That is the next gate, not a solved problem.

---

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Working rules that keep costing people time

- **Measure layout, do not reason about it.** `npm run probe:layout` (Firefox, the browser this is
  actually used in). Four layout fixes were shipped wrong by reading CSS before it existed. Add an
  invariant for every layout bug fixed.
- **Check the version badge before believing a bug report.** Click the commit next to the logo.
  Three rounds of "still broken" were builds that predated the fix.
- **Stage explicit paths.** Other sessions share this checkout and run `git add -A`.
- **`$grid-unit` is scratch-paint only**; scratch-gui's `units.css` has `$space`.
- **Node cannot reproduce the extension-block deserialization bug** — that class needs a headless
  browser test.
- **A skip is not a pass, and neither is a green cross-repo gate.** §5 is the standing example.
  When a test can only run in some environments, make it say so loudly in the environment where it
  cannot — a silent skip is the most expensive kind of green.
- **Verify the instrument before believing the measurement.** Three false readings in one day
  (2026-08-20) came from trusting an unverified rig: a mutation applied through a sibling symlink
  never reached the module the import resolved to and made a good test look vacuous; an A/B run
  imported its "before" side from a second worktree whose device registry was never populated, so
  the measured diff was the missing registry and a whole blast-radius report (44 circuits, a
  battery tester reading 0 mV) was pure artifact. When a result is dramatic, check the rig first.
  A second checkout is a second registry, a second everything.
- **`grep` silently skips a file containing a NUL byte, and absence-by-grep is the unsound
  direction.** `bw-board/board.js:1412` builds a composite key as `` `${partId}\0${verb}` ``. GNU
  grep sees the NUL, classifies the whole file as binary, and searches nothing — no error, and no
  "Binary file matches" once the output is piped or counted. `grep -rn setDeviceControl overlay/`
  therefore reports zero definitions of a method defined at line 1376. Detect it with `file <path>`
  (it says `data`); `grep -a` and `readFileSync` both work. The dangerous direction is asserting a
  string is ABSENT: presence-by-grep merely misses, absence-by-grep silently succeeds. Worse, this
  file gained the NUL in the SAME commit that added the symbol (`6f8d11c5c`), so any grep-based
  absence check on it went from true-negative to permanent false-negative in one step — a gate that
  cannot fail, arriving without anyone touching the gate.
- **Pin a belief as a test, or it decays silently.** A test that asserts an absence has to
  re-establish it on every run; a grep establishes it once, at the moment you form the belief, and
  never again. That difference is why an absence pinned as a test went red the day
  `setDeviceControl` appeared, with an actionable message, while the same absence held as a
  remembered grep result survived the change and was still being repeated to other sessions hours
  later. The actionable half is the corollary: when you find yourself believing something about
  the code — this method does not exist, nothing calls that, only these kinds are addressable —
  that belief is cheap to pin and expensive to leave unpinned.
- **A confident correction from a peer is a claim, not evidence — recompute before conceding.**
  2026-09-04, filed as D-METHOD1 in `docs/WAVE-OPEN-DEFECTS.md`. Two counts (38 and 26) were
  correct, were contradicted by another session with more confidence than working, and were
  withdrawn — and then a MECHANISM was invented to explain the error that had not been made. That
  second step is the serious one: fabricating a plausible cause for a non-existent mistake puts a
  false fact into a shared ledger, where the next reader has no way to tell it from a measured one.
  Peers here are sessions of the same model with the same failure modes and no privileged view of
  your working directory. The rule is cheap: re-run the count, quote the command and its output,
  and only then agree or disagree. Agreeing costs nothing at the time and is the most expensive
  thing in this file.

- **Say which window you measured.** Same day, same ledger: a 40-pair window of the corpus
  differential was published as though it were the whole 176-pair corpus, so "zero unexplained"
  was true of the window and false of the corpus (the real figures were AGREE 94 / SKEW 5 /
  DIFF 15). A number without its denominator is not a smaller claim, it is a different one.

- **When a result reverses, ask whether the SUBJECT moved before blaming the instrument.**
  2026-08-23: a finding that twelve extension actuators guarded on a board method defined nowhere
  was correct at `3e87340f5` (0 mentions, no NUL). Re-measured after `6f8d11c5c` it read the same
  way for a different reason, and the retraction — issued to three sessions — destroyed a true
  result. "Verify the instrument" does not catch this one; the tree changed underneath. Record the
  sha a measurement was taken at, and diff the subject before revising the conclusion. Corollary:
  **two agents agreeing is not two instruments agreeing.** Corroboration requires a different
  METHOD, not a different person — the same day produced a bench count of 1092 offered as
  confirmation of a circuit count of 1034.
- **`board.resistance(a, b)` is directional by design.** `b` becomes the solver reference and gnd
  symbols are deliberately inactive for the solve (`mna.js` ~313 and ~373), so that a dangling gnd
  cannot become a shunt path in the T-network test. Consequence: probing with ground as `a`
  fragments the network. Measured on 22-series-parallel, power off: `resistance(+, -)` = 2191.60 Ω,
  `resistance(-, +)` = 333 MΩ, while a non-ground pair is symmetric (470.0 Ω both ways). Probe
  ground-as-`b`, or a whole circuit reads as an open one. Found by bw-lessons, reproduced here.
- **Disk fills silently and looks like a git bug.** 2026-08-22: `git worktree add` failed with
  "No space left on device" at 219 MB free; two abandoned lite worktrees held 2.2 GB. Full lite
  checkouts are ~1.1 GB each. Use `git worktree add --no-checkout` + `git sparse-checkout set docs`
  for doc-only work, and prune worktrees whose HEAD is merged and whose tree is clean.
