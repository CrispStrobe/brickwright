# Full-system debugger architecture

For the in-app controls, start with the [Debugger workflows](DEBUGGER-WORKFLOWS.md).

Started 2026-09-04. This is the contract and delivery plan for turning the
existing per-CPU debug adapters into a deterministic, inspectable,
time-travelling debugger without claiming fidelity a core does not possess.

## Delivery ledger

The implementation proceeds in this order; a later row does not make an
earlier row optional.

| step | deliverable | state |
| --- | --- | --- |
| 1 | checkpoint debugger-host state and retain parent-linked fork histories | complete — atomic host capture/restore/reconstruction plus transactional live branch payloads |
| 2 | run-to plus live-tested step over/out | complete — bounded address run-to on six cores; live depth-step certification |
| 3 | event-synchronized register, disassembly and memory panes | complete — one selected recorded cursor, three provenance-labelled panes |
| 4 | Z80 and 6502 checkpoint/replay certification | complete — shared omission-sensitive harness and repaired machine state |
| 5 | browser debugger workflows in GitHub CI | complete — production journeys and retained failure evidence, with no VPS browser workload |
| 6 | cycle-accurate core evaluation and justified integration | complete — strict provider contract, native 8051 provider, pinned adoption gates |

Debugger-host snapshots are deliberately separate from target snapshots.
Restore validates host state first, captures a target rollback point, restores
the target, and only then commits the prepared host state. Replay uses this
same transaction. Breakpoint definitions are topology-locked; counters,
one-shot consumption, enabled state and host action counters are restored, and
changed definitions fail closed. Branch cursors are `{branchId, eventCursor}`:
the same numeric event position on two siblings is never treated as the same
history location.

Each retained branch now owns a stable recorder, recording session, replay
controller and halt ledger. Fork reservations are invisible until a complete
child root checkpoint exists; failures resume the unchanged parent. Forward
execution from a restored point creates and activates that child, while branch
switching verifies replay before changing the active payload. Starting a new
recording explicitly begins a new epoch and releases stale lineage only after
the replacement root checkpoint succeeds. Replay reconstructs stateful
breakpoint predicates and deterministic debugger counters from verified
recorded events, suppresses external actions, and rolls back to its source
checkpoint on every failed replay phase.

Address run-to is an explicit capability, never inferred from ordinary
breakpoints. Each descriptor names its code-space bounds, before-execution
stop side and synchronous installation contract. The browser installs one
owned temporary breakpoint and pumps one bounded slice per animation frame;
pause, stop, target replacement, unrelated halts, exhaustion and cleanup all
terminate it visibly. Live core tests cover address run-to and call-depth
stepping on 8051, AVR, RP2040, Z80, 6502 and 8086. Those tests found and fixed
RP2040 leaf-function step-out (unchanged SP) and an 8086 step-over false stop
when an interrupt returned before the CALL instruction retired. Event/time
run-to remains explicitly named instruction-atomic: it stops at the complete
retire boundary after the matching interior event or requested time.

Timeline selection now projects one checkpoint-anchored, immutable recorded
cursor into register, disassembly and memory-write panes. These panes never
borrow values from the live target: missing evidence is labelled unavailable,
opaque checkpoint snapshots are not inspected, and memory history is bounded
with an exact truncation count. Retire producers for 8051, Z80, 6502 and 8086
capture executed bytes before execution (including self-modifying code), full
post-retire architectural registers and changed-register pairs only while an
event listener is active. 8086 write facts also carry width and passive prior
value. Fidelity remains instruction-recorded or reconstructed as appropriate;
none of this invents sub-instruction bus state.

Z80 and 6502 now pass one reusable certification contract for complete-state
restore, normalized event/state replay hashes, schema refusal atomicity and a
deliberately omitted functional field. The audit repaired Z80 ULA keyboard,
EAR and speaker queues that were previously reset on restore, and tightened
128K page/ROM/bank validation. The 6502 path now recursively validates paired
chip/device codec shapes and every CPU/machine field before mutation; logged
VIA buttons and ACIA serial input replay identically. Configurations with
unpaired mutable devices, unlogged board sampling, bit-bang queues or rendered
audio continue to refuse recording rather than claim incomplete checkpoints.

The existing production-build GitHub job now owns two fail-closed Playwright
journeys. One proves recording, a manual checkpoint, reverse step and the
automatic child branch created by running after reverse; the other proves
bounded address run-to and that one selected retire event drives the register,
disassembly and memory panes. Both reject page, console and request failures
and retain JSON plus screenshots independently, including on journey failure.
They reuse the job's single webpack build, server and Chromium installation.
The scripts refuse local execution unless explicitly overridden, keeping this
resource-heavy integration authority off the small development VPS.

Cycle execution now has a separate, fail-closed provider contract. The native
8051 engine is the first negotiated provider: it advances one real oscillator
clock and declares recorded/resumable fidelity, but explicitly claims neither
internal bus signals nor deterministic checkpoints. Timing tables cannot pass
this negotiation or unlock cycle stepping. The pinned candidate audit in
[`CYCLE-ACCURATE-CORE-EVALUATION.md`](CYCLE-ACCURATE-CORE-EVALUATION.md)
selects floooh/chips for a Z80 qualification lane, JSMoo for a W65C02 CI spike,
and MartyPC as the 8088 cycle oracle. None is shipped prematurely: each still
needs hosted bus-trace, mid-instruction snapshot, hook and browser-cost receipts.
The existing fast cores remain the default and continue to label aggregate
timing as predicted rather than recorded cycle evidence.

Two choices remain owner decisions, not implementation backlog that may be inferred from the
completed retire-boundary work. First, 8051 checkpoint/reverse stays refused until a versioned ABI
can capture the complete in-flight core, timer/interrupt, UART, program-time and input-latch state.
Second, the W65C02 instruction-atomic event path does not choose a cycle provider: adopting JSMoo
or another provider still requires explicit owner selection and the hosted bus-trace,
mid-instruction snapshot, hook and browser-cost receipts named above.

## Outcome

A learner must be able to stop on the event that matters, inspect why it
happened, move backward and forward without changing the result, and correlate
source, blocks, instructions, buses, devices, signals and rendered output on
one timeline. The same commands should mean the same thing on every target;
unsupported precision must be named, not simulated by the debugger UI.

The intended end state combines the strongest useful properties of legacy
in-circuit emulators, monitor/debuggers and logic analysers with modern record
and replay:

- instruction, source, block, task, oscillator, machine-cycle and bus-phase
  stepping where the target can actually expose those boundaries;
- step over, step out, run to cursor/event/time and interrupt-aware stepping;
- execute, read, write, access, change, I/O, interrupt, register, signal,
  device, time and expression breakpoints;
- conditional breakpoints, hit counts, one-shot stops, logpoints, tracepoints
  and checkpoint actions;
- a loss-bounded live trace and a lossless bounded recording mode;
- checkpoints, deterministic replay, reverse step/continue and forked
  experiments;
- synchronized source/blocks, disassembly, registers, memory, stack, task,
  interrupt, device, bus-waveform, serial, audio and video views;
- exportable traces with an explicit schema and enough provenance to compare
  with hardware or an independent emulator.

This is not one giant UI feature. It is an execution-data contract with several
consumers. The UI comes after the recorder can prove that it preserves and
replays the truth.

## Current baseline

| target | stepping now | stops/hooks now | fidelity limit |
| --- | --- | --- | --- |
| 8051/STC | instruction, oscillator cycle, block, over, out | code, yield, write; code/IRAM/SFR/XRAM/bit memory | strongest reference target; event transport and read hooks are incomplete |
| AVR | instruction, block, over, out | code, yield, write | core executes an instruction atomically |
| RP2040 | instruction, block, over, out | code, yield, write | core executes an instruction atomically |
| 6502 | instruction, block, over, out | code, yield, write, symbols | instruction-atomic despite a cycle-returning interface |
| Z80 | instruction, over, out | code, write | no source symbols/yield integration; instruction-atomic |
| 8086 | instruction, over, out | code, memory write, port, interrupt | instruction-atomic; timing is estimated, no BIU/prefetch/bus-phase state |
| labwired | instruction | execute only | read-only debugger memory and current-PC-only disassembly |
| physical serial | monitor-specific | monitor-specific | capabilities must be negotiated, never inferred |

The existing shared pieces are `debug-runner.js`, `trace.js`,
`breakpoints.js` and `frames.js`. They remain compatibility surfaces while the
new event and recording contracts land. Existing adapter refusals are valuable:
they prevent a control from pretending to work on a target that cannot support
it.

## Non-negotiable semantics

### Recorded, predicted and reconstructed are different

Every timing datum carries one of these fidelity labels:

- `recorded`: emitted by the executing model at that boundary;
- `predicted`: derived from an opcode/timing table and not evidence that the
  model visited intermediate states;
- `reconstructed`: inferred after execution from before/after state.

Only `recorded` events may drive cycle stepping, signal-edge breakpoints or a
hardware-comparison claim. Predicted timing remains useful for education and
profiling, but is displayed as such. A static list of T-states must never be
presented as a captured bus trace.

### Pausing is an execution transaction

A stop has one immutable cause and a total order. The debugger pauses only at a
boundary declared safe by the target. Inspection cannot advance timers, drain
UART queues, acknowledge interrupts or mutate a read-sensitive device. Debug
reads therefore declare whether an address space is passive; a target may
refuse a destructive read.

### Replay is a correctness feature

Reverse execution means restoring an earlier complete state and replaying the
same timestamped inputs to the requested event. It does not mean applying
register diffs backward. Replay must reproduce event hashes, visible output and
the eventual stop cause. A mismatch halts with a divergence report; it never
silently continues on a new history.

### Capabilities are negotiated

Targets return a versioned capability document. Controls and breakpoint kinds
are derived from it. Absence is not false support, and a remote monitor may
change capabilities after reconnecting or loading different firmware.

## Canonical event stream

The transport is a versioned stream of normalized events. CPU cores and machine
layers emit the facts they own; adapters attach symbols and source mappings but
do not invent execution phases.

```js
{
  schema: 1,
  seq: 184467,
  time: {ticks: 99321n, domain: 'oscillator', hz: 12000000},
  cpuId: 'main',
  kind: 'instruction', // bus, memory, port, interrupt, signal, device, scheduler
  phase: 'retire',
  fidelity: 'recorded',
  pcBefore: 0x0180,
  pcAfter: 0x0183,
  instruction: {address: 0x0180, bytes: [0x75, 0x90, 0xff], mnemonic: 'MOV'},
  changes: {registers: {A: {before: 0, after: 1}}},
  memory: {space: 'xram', address: 0x2000, width: 1,
           direction: 'write', before: 0, value: 1},
  source: {file: 'main.c', line: 18, blockId: null, task: 'main', state: null},
  device: {id: 'uart0', event: 'tx-ready'},
  signals: {rd: 1, wr: 0, ale: 1},
  cause: null
}
```

Fields irrelevant to an event are omitted. Integers whose width exceeds safe
JSON range use canonical hexadecimal strings at serialization boundaries.
Within a worker, hot events use numeric kind/field dictionaries and typed
arrays. The object above is the public decoded shape, not the per-cycle storage
layout.

Required invariants:

1. `seq` is strictly increasing within a recording and provides total order.
2. Time never decreases within one clock domain.
3. Every retire event identifies its pre- and post-PC.
4. Every mutation event identifies the owner, address/register and new value;
   the old value is present when the producer can supply it without side
   effects.
5. An event links to a checkpoint/input-log position without embedding a full
   snapshot.
6. Producers state loss. A ring overwrite increments a visible dropped-event
   counter and inserts a gap marker.
7. Schema negotiation rejects unknown required fields and ignores unknown
   optional fields.

The browser path is a producer-owned ring buffer with bulk drain, preferably a
`SharedArrayBuffer` where isolation permits and a transferable chunk fallback
elsewhere. One JavaScript/WASM crossing per event is prohibited for cycle-mode
cores; a core writes compact entries and the worker drains batches.

## Checkpoints and deterministic inputs

A checkpoint is only valid when it includes every state that can affect future
execution:

- CPU architectural and private microstate, including pending instruction,
  prefetch/microcode position and sleep/halt state where applicable;
- RAM and writable code/media state;
- devices, timers, DMA, interrupt controllers, UART queues, video scan state,
  audio phase, pin nets and analogue solver state;
- machine scheduler queues and simulated clock domains;
- deterministic PRNG state;
- debugger configuration that affects execution or event production;
- input-log cursor and event-sequence cursor.

External inputs are appended before they are applied. This includes keyboard,
buttons, pointer controls, sensors, serial/network receive, media insertion,
reset, clock changes, debugger memory/register edits, breakpoint actions that
mutate state, and any entropy source. Each input has simulation time, ordering
sequence, producer, payload and schema version.

Storage starts conservatively: periodic full snapshots plus deduplicated page
hashes and event/input chunks. Copy-on-write and deltas are optimizations only
after restore equivalence is proven. Recordings have explicit memory/time
budgets and eviction happens at checkpoint boundaries so every retained event
remains reachable from a retained restore point.

Checkpoint tests must prove:

- serialize/restore equality for every target-owned state component;
- replay from checkpoint produces the same normalized event hash;
- input at the same simulated timestamp retains insertion order;
- eviction leaves no dangling event range;
- schema/version mismatch fails closed with a useful reason;
- a deliberately omitted timer, queue or PRNG field causes the divergence gate
  to fail, proving the test is sensitive.

## Breakpoint and action engine

All breakpoints compile to predicates over events plus optional state reads.
The engine is target-neutral; capability negotiation determines which event
kinds can ever occur.

Breakpoint kinds:

- execute address/range, source line, block, yield, task and scheduler state;
- memory read, write, access or value change by space/range/width;
- I/O port read/write, interrupt request/acknowledge/vector/return and exception;
- register value/change/transition and expression transition (`false → true`);
- signal/pin edge, level duration and named bus phase;
- device event and device-register change;
- instruction/cycle/time count and run-until timestamp;
- call/return/depth, stack corruption and return-address watch;
- dataflow transition watchpoints added later by replay search.

Predicates support conditions, hit counts, modulo counts, ignore counts,
one-shot and enable windows. Actions are an ordered list of `halt`, `log`,
`capture`, `checkpoint`, `counter`, `script-safe-expression` and, only where
explicitly enabled, `write`. Logpoints and tracepoints do not require a stop.
Action failures become debugger events and cannot disappear into console logs.

Conditions use the existing safe expression machinery extended with a bounded,
side-effect-free context. No `eval`, function calls, getters or unbounded
memory reads. Reads against destructive device spaces are rejected at compile
time. A compiled predicate reports required event kinds so producers can avoid
generating unused high-volume events.

Stop arbitration is deterministic: collect every match for an event, sort by
breakpoint creation sequence, execute non-mutating actions, create an optional
checkpoint, then halt once with all matching breakpoint IDs attached.

## Commands and stepping

The common command surface is:

`pause`, `continue`, `stepInstruction`, `stepCycle`, `stepPhase`, `stepSource`,
`stepBlock`, `stepTask`, `stepOver`, `stepOut`, `runTo`, `reverseInstruction`,
`reverseCycle`, `reverseContinue`, `seekEvent`, `seekTime`, `checkpoint`,
`restore`, `fork`, `read`, `write` and `evaluate`.

Each command returns `{accepted, commandId, capability, boundary}` immediately
and later emits completion/stoppage. Unsupported commands return a structured
refusal naming the missing capability. `stepCycle` means the target advanced to
the next recorded target cycle boundary; it is not an alias for an instruction.

Step-over/out prefer target call/return metadata. A conservative temporary
execute breakpoint is allowed only when control-flow decoding proves a unique
safe return boundary; interrupts and task switches remain visible in the event
history. When that cannot be proven, the adapter refuses instead of guessing.

## User workspace

Every pane follows one selected event rather than independently querying “now”.
Selection synchronizes:

- source, blocks and disassembly with executed bytes and symbol provenance;
- registers/flags and before/after diffs;
- memory hex, typed interpretations, changed ranges and access heat;
- call stack, return sites, tasks and scheduler transitions;
- interrupt controller/request/acknowledge history;
- device registers and semantic device events;
- bus and pin waveforms, with cursor-aligned instruction/microcode phase;
- serial terminal, audio waveform and video frame/scan position;
- checkpoint/input/fork timeline and recording budget.

Live inspection stays lightweight. Full recording is opt-in and estimates its
event rate and retention window before starting. Filters reduce display work,
not historical truth, unless the UI clearly says the producer is no longer
recording a class. MartyPC-scale traces can reach gigabytes; exports stream and
the UI never materializes an entire recording at once.

Import/export starts with canonical JSON Lines for diagnostics and a compact
binary container for recordings. CSV and sigrok/VCD exports are derived views
for bus/signal work. Exports include schema, target/core versions, firmware
hashes, clock configuration, capability document, fidelity labels and gap
markers.

## CPU delivery plans

### 8051/STC — reference integration

Use the existing genuine oscillator-cycle boundary as the reference producer.
Add bulk event transport, passive read watchpoints, interrupt/timer/UART/device
events and complete snapshot serialization. Prove forward/reverse equivalence
here first because it already has the precision the architecture needs.

### 8086/8088 — first new cycle engine

Keep the validated functional core as the fast instruction mode and oracle.
That fast mode already schedules `runFor()` against an exact, unrounded CPU
cycle deadline and lets the DOS layer inject one explicit boundary-step
function while all state/time reads use the raw machine. Those are mandatory
internal fast-path invariants, not two execution modes and not a UI choice.
They do not make the core cycle-accurate: an instruction still retires
atomically.

Add a separate resumable execution engine that owns decoder, EU microstate, BIU,
prefetch queue, bus T1–T4/Tw phases, interrupt acknowledge, HOLD/DMA boundaries
and partial-instruction snapshot state. The two modes must agree on
architectural retire state.

Ground it against Intel documentation, SingleStepTests retire state, real-chip
cycle captures and black-box independent emulators. MartyPC is a behavioral and
workflow reference, not code to copy. The acceptance is captured bus/event
agreement, not a timing table that sums to the expected instruction total.

### 6502 and Z80 — true cycle cores

The present cores remain fast functional modes. Cycle stepping requires
resumable cores whose state machines expose each bus transaction and interrupt
sampling boundary. Validate retire state against existing vector suites and
cycle/bus traces against cycle-bearing vectors or hardware captures. Predicted
opcode timing can ship earlier, under the `predicted` label, but cannot unlock
cycle controls.

### AVR and RP2040

First supply deterministic snapshots, complete memory/I/O hooks, interrupts,
task/scheduler events and reverse instruction execution. Cycle or pipeline
stepping waits for cores that expose resumable microstate. RP2040 multicore
recordings require a deterministic machine scheduler and must show which core
owned each event.

### labwired and physical targets

Labwired gains arbitrary disassembly, symbols, safe writes, access hooks,
interrupt/peripheral events and serialization. Physical targets negotiate a
monitor protocol describing address spaces, hardware break/watch registers,
trace buffer, halt semantics and checkpoint support. Host-side polling is not a
watchpoint and must not be labelled one.

## Delivery slices and acceptance

### Slice 0 — contract and capability census

- this document, typed schemas and a target capability matrix;
- conformance tests for schema, ordering, gaps and structured refusals;
- no behavior change to existing adapters.

### Slice 1 — event foundation

- compact ring/chunk producer and decoded `DebugEvent` API;
- runner routes old trace consumers through an event compatibility adapter;
- 8051 and 8086 instruction-retire producers, mutation-proved for PC/order;
- bounded overhead benchmarks with tracing off, live ring and recording on.

Implementation status (2026-09-04): the decoded bounded stream, global
sequencer, runner subscription lifecycle and compatibility trace are delivered.
The 8051 emits recorded single-instruction retire and genuine oscillator-step
boundaries, plus native change-watchpoint evidence. The 8086 emits recorded
retires, program writes, port accesses and accepted interrupts. The current
instruction-atomic 6502 and Z80 cores emit recorded retires and conservatively
`reconstructed` ordered memory/port accesses because they cannot timestamp an
access within an instruction. None of these changes upgrades 8086, 6502 or Z80
to cycle stepping. The 8051 adapter now batch-decodes the pinned native
4,096-entry pin-transition ring, including native timestamps/modes/levels and
exact wrap-loss markers; an overflow test proves post-wrap head handling. This
is recorded pin evidence, not an internal address/data bus. Generic bulk CPU
transport and the three overhead modes remain acceptance work for this slice.

### Slice 2 — recorder and replay

- versioned snapshot/input contracts and storage budgets;
- checkpoint/restore on 8051 and 8086 instruction mode;
- deterministic replay hash and divergence reports;
- reverse instruction/continue implemented as restore plus replay.

Implementation status (2026-09-05): versioned recorder storage now enforces
per-domain input ordering, contiguous lossless event sequences, independent
input/event/checkpoint budgets and checkpoint-atomic eviction. Recordings may
anchor at a live stream cursor; first-divergence diagnostics identify hashes
and the absolute cursor without copying payloads. The runner has opt-in
recording commands and captures at the global sequencer rather than depending
on a UI drain.

The instruction-mode 8086 target can checkpoint and restore only configurations
whose CPU, RAM, clock, interrupt lines, chips and attached devices all expose a
paired state contract. Topology, processor variant, active bus tracing, audio
state and external DOS/boundary services are checked; incomplete configurations
withdraw the capability. Focused tests prove state equality and identical
replayed event hashes. The pinned 8051 WASM cannot truthfully checkpoint: its
ABI omits in-flight microstate, program time, timer/interrupt internals, UART
queues and input latches. It now refuses explicitly and tests prove the refusal
does not perturb later execution. Reverse commands remain disabled until input
application and restore-plus-replay are connected end to end.

The 6502 and Z80 machine targets now apply the same completeness rule. Their
checkpoints include private CPU state, RAM, clock, pin/input state, paired chip
and attached-device state, plus Z80 tape and 128K page/ROM/bank state. Machines
with host traps, live bit-banged queues, rendered-audio queues or an unpaired
component codec refuse and withdraw recording capability. Restore opens a new
event-time epoch. Cross-instance, topology, mutation-isolation and live
recording-session tests cover both architectures.
Both classic adapters now also expose the synchronous instruction-replay and
debug-clock boundary required by the target-neutral reverse engine. Focused
live tests restore and replay each real core to a recorded retire cursor and
compare the complete resulting machine state; stopped/WAI/HALT states refuse
when no recorded wake input can retire an instruction.

A target-neutral instruction replay controller can restore the nearest complete
checkpoint, reapply the exact input prefix at target-clock boundaries, execute
one real instruction at a time and compare every resulting event hash. It
refuses mid-instruction cursors and reports the first divergent absolute cursor
without exposing payloads. Real 8086 tests cover port, memory, retire and a
logged GPIO input. Reverse is composed by the runner only after every applicable
input path is appended before application; the target does not claim reverse by
itself.

The next input slice routes 8086 hardware UART receive, XT scancodes, PPI GPIO,
hot ROM/reset and NMI through an atomic recorder-before-application gate. Live
designer-board pin sampling withdraws checkpoints, and DOS service input remains
non-reversible because that service has opaque state. Classic targets expose
bounded replay facts for 6502 buttons/serial and Z80 buttons/keys/serial; live
6502 net sampling likewise withdraws checkpoint support. The 8051 adapter logs
deduplicated digital/ADC observations at its native boundary and can reapply
them in polling mode, but refuses replay while a live push callback owns the
input latch. These contracts still do not upgrade any target to cycle fidelity.

### Slice 3 — unified breakpoints

- predicate compiler and ordered action engine;
- execute, memory, port, interrupt, register transition and time predicates;
- legacy breakpoint migration and capability-sensitive refusals.

Implementation status (2026-09-05): the predicate compiler covers execute,
memory, port, interrupt, register, signal, source, block, task, scheduler,
device, call/return, time, count and generic event predicates. Conditions can
read only explicitly passive spaces. Ignore/hit/modulo/one-shot behavior and
creation-order arbitration are tested. Action dispatch executes every ordered
non-halt action, reports failures as data and issues one final halt containing
all matching breakpoint IDs. Runner halt/action wiring and legacy migration
remain acceptance work.

The first live action path is now wired for canonical 8086 events. Memory,
port and interrupt matches are evaluated once when observed but their entire
plans are held until the following instruction-retire boundary; only there may
checkpoint/capture/log/counter work run and one aggregate halt be delivered.
This avoids mid-instruction snapshots and gives halt history a replayable
cursor. Checkpoint actions require active deterministic recording, failures are
kept as bounded observable data, and verified replay is explicitly bracketed
so it cannot consume one-shot/count state or repeat actions. Other targets stay
observer-only until they expose an equally proven non-reentrant boundary latch.

Breakpoint definitions now have defensive summaries and generation-checked
list/enable/disable/remove/clear lifecycle operations, so a delayed control
cannot mutate a replacement that reused the same ID. The drawer shows bounded
action failures, log entries and counters without reading event or checkpoint
payloads. Target reattachment clears pending plans and rebinds the canonical
producer; dispatcher overflow or exceptions pause visibly instead of losing
breakpoint truth. Moving forward after a reverse marks the abandoned future as
branched and refuses further reverse navigation until a new recording epoch is
started.

### Slice 4 — timeline workspace

- event cursor and synchronized panes;
- recording controls, retention/gap visibility and streamed exports;
- checkpoint restore/fork and reverse controls.

Implementation status (2026-09-05): a bounded target-neutral timeline model
owns the selected event for synchronized consumers, supports older/newer/latest
and per-domain time seeking, preserves ring-gap evidence and moves a selection
safely when retention evicts it. The runner feeds it only from explicit bulk
drains, preserving the zero-consumer fast path. Visual panes and recording,
checkpoint, fork and reverse controls were not yet exposed in the initial model.

The drawer now exposes capability-gated Record, Checkpoint and Restore controls
for complete targets. Its live render path consumes snapshot-free checkpoint
summaries so it never clones full RAM at frame cadence. Restore currently means
the most recent retained checkpoint. Reverse Step is runner-gated, finds the
strict previous retire/checkpoint boundary through an O(log n) snapshot-free
index, then pauses, restores and verifies replay; refusals remain visible.
General event-cursor navigation, fork selection, reverse continue and reverse
cycle remain future UI work.

The first event-cursor UI slice is now present: an explicit bounded drain feeds
the runner-owned timeline, whose selected event can move older, newer, latest,
or to the event immediately before the newest checkpoint cursor. This is
inspection-only; selecting history never restores or executes the target, and
the render path reads checkpoint summaries rather than snapshots. Reverse
continue still requires a compact ledger of halt occurrences captured during
forward arbitration. Re-evaluating retained events against current breakpoint
definitions would be incorrect for conditions, hit counts, modulo/ignore rules,
one-shot breakpoints and native stops, so no such shortcut is exposed.

The timeline now also offers an explicit Go to selected command. Its separate
status path accepts only a selected canonical instruction-retire event and maps
that exact event to its half-open replay cursor; memory, port, interrupt and
other interior events are refused visibly rather than rounded. Successful
navigation uses verified restore/replay and resets reverse-continue occurrence
selection at the new boundary. A failed replay leaves both logical cursor and
reverse chain unchanged.

A bounded immutable halt-occurrence ledger and the first end-to-end Reverse
Continue path are now implemented for the fully replayable 8086 composition.
The ledger stores occurrence/boundary cursors, ordered breakpoint IDs,
definition generation and before/after stop semantics, never event payloads or
machine state. Native breakpoint, watchpoint, port and interrupt stops are
recorded only while deterministic recording is active. Reverse Continue uses
the historical decision without re-running breakpoint predicates or actions,
then delegates to the same quiesced, verified restore-and-replay path as Reverse
Step. Targets without a proven event boundary remain unsupported rather than
receiving an inferred cursor.

Debugger changes also have a path-filtered `debugger-focused` GitHub Actions
workflow. It vendors and integrates the pinned sources on a fresh runner, then
runs the debugger contracts and real-core checkpoint/event/replay tests. This
keeps the fast, resource-intensive validation off small development hosts; the
full build and browser matrix remains the final integration authority.

### Slice 5 — real cycle targets

Execution of the post-foundation work is tracked in
[`DEBUGGER-NEXT-ROADMAP.md`](DEBUGGER-NEXT-ROADMAP.md). Its ordered ledger and
acceptance evidence supersede the informal bullets below without weakening
their fidelity requirements.

- 8086/8088 resumable BIU/EU core first;
- 6502 and Z80 cycle cores next;
- waveform/hardware comparison harnesses and recorded-fidelity gates.

### Slice 6 — causal debugging

- replay-indexed “when did this become wrong?” transition search;
- dataflow provenance where producers can supply it;
- automated bisection between a known-good checkpoint and bad event;
- shareable minimal recording slices with firmware/source provenance.

Every slice must ship with executable acceptance tests, mutation evidence for
the central claim, documentation of unsupported cases and measurements of
runtime/memory cost. A green test that never observes a producer is not
evidence; producer activity and non-empty event ranges are preconditions.

### Verification resource policy

This repository's full suite includes CPU-heavy circuit, lesson and corpus
workers. The shared four-vCPU development host is for focused tests: changed
modules, their direct integration gates, overlay/package parity and quick
smokes. Before any local run, use `npm run check:load`; do not launch the full
`npm test` or production webpack build on this host. Push the reviewed commit
and let GitHub Actions run the parallel full suite/build on disposable runners.
If CI fails, reproduce only the named failing gate locally. This is an
execution policy, not permission to weaken or skip the full remote verdict.

## Work ownership and integration order

The coordinator owns contracts, cross-module integration, compatibility,
capability truthfulness, final verification and remote delivery. Independent
agents may own non-overlapping implementation units after the contract lands:

1. event schema/ring plus focused tests;
2. checkpoint/input recorder primitives plus focused tests;
3. predicate/action breakpoint engine plus focused tests;
4. later, CPU producers and UI panes in separate files.

No agent independently changes the public event shape. Contract questions go
through the coordinator. No agent pushes `main`; integration is reviewed and
committed from the isolated coordinating worktree. Overlay changes must be
mirrored into `packages/` through the repository integration script before a
delivery commit.

## References and design ancestry

- [MAME debugger](https://docs.mamedev.org/debugger/index.html): device address
  spaces, conditional breakpoint/watchpoint actions, register/exception points
  and annotations.
- [GDB process record and replay](https://sourceware.org/gdb/current/onlinedocs/gdb.html/Process-Record-and-Replay.html): reverse execution over recorded state.
- [Intel ICE-86A operating instructions](https://www.bitsavers.org/pdf/intel/ICE-86/162554-001_ICE-86A_Microsystem_In-Circuit_Emulator_Operating_Instructions_for_ISIS-II_Users_May81.pdf): period-appropriate in-circuit visibility and trigger workflows.
- [MartyPC user guide](https://github.com/dbalsom/martypc/wiki/MartyPC-User-Guide)
  and [releases](https://github.com/dbalsom/martypc/releases): instruction and
  cycle histories, machine/device windows, memory inspection and trace export.

These are capability references. Their implementations and licences do not
change the repository’s clean-room and dependency rules.
