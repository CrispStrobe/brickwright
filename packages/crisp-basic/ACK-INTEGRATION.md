# CrispBASIC and the ACK integration plan

Status: documented boundary and deferred compatibility work, 2026-11-29.
Source inspected: `02a561e5c26f3373fab7560938b9889021111676`.

The [Brickwright language plan](https://github.com/CrispStrobe/brickwright/blob/main/docs/ACK-LANGUAGE-PLAN.md)
adds an explicit retro-language route using the existing
[CrispStrobe/ack fork](https://github.com/CrispStrobe/ack). The
[fork plan](https://github.com/CrispStrobe/ack/blob/default/doc/BRICKWRIGHT-PLAN.md)
owns compiler work; no new repository is needed. These cross-repository plan
links name the intended default-branch destinations of coordinated changes that
may initially be under review.

## Preserve the two CrispBASIC routes

| Route | Existing contract | Relationship to ACK |
| --- | --- | --- |
| Interpret or bundle BBC BASIC | The pinned BBCSDL C interpreter runs in native processes or restricted WASM workers. Bundling includes the interpreter and program. | This remains the BBC-compatible language/runtime route. ACK BASIC is a different dialect and cannot silently replace it. |
| Compile the qualified BBC subset | The independent parser/generator emits C99 and a support runtime, then uses a qualified C toolchain for native, Pico or Uno output. | ACK's ANSI-era C frontend/runtime is a possible future porting target, not an already compatible compiler for this output. |

See [the compiler contract](COMPILER.md),
[board compilation](COMPILING-BOARDS.md), [bundling](BUNDLING.md), and
[Brickwright integration](BRICKWRIGHT.md) for the actual supported syntax,
toolchains and consumer boundaries. Keep those documents authoritative; an ACK
project or a BASIC filename does not broaden them.

Logical circuit profiles execute host-side BASIC and drive the declared
simulation interface. They do not imply that the BBCSDL interpreter runs on
each controller. Native MCU firmware generated through the C99 compiler is a
separate route with its own toolchain and execution evidence.

## First phase: independent retro support

The first implementation builds reproducible compile/qualification helpers in
the compiler fork and media lab. The planned Brickwright increment generalizes
its existing Pascal compiler service for explicit languages and the `msdos86`
and `cpm` platforms after its claim-first review process. That API change is
still pending. CrispBASIC does not need executable changes for these steps.

- [x] Record the distinct language/runtime contracts and link the shared plan.
- [ ] Keep the editor's BBC BASIC and ACK BASIC choices explicit when the ACK
  frontend is exposed. Preserve authored source when switching profiles.
- [ ] Report unsupported syntax or runtime requirements rather than interpreting
  BBC `PROC`, `FN`, VDU or portable-pin programs as another BASIC dialect.
- [ ] Keep the existing C99, Pico SDK and AVR binary64 toolchain requirements.
  Do not redirect a build merely because ACK accepts a file with a `.c` suffix.
- [ ] Treat an ACK service response, a successful retro-machine run and an
  available deployed editor route as independent acceptance results.

The upstream [CP/M platform](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/cpm/README)
does not support floating point. This is particularly relevant to BASIC:
simple-looking expressions may still use floating-point runtime operations.
An ACK BASIC CP/M build must not be presented as a qualified execution route
until the actual guest has passed its declared numeric profile.

## Optional later experiment: a deliberate C89/ACK port

This is deferred work, not a new compiler target advertised by this change.
Begin only after the ordinary ACK DOS/CP/M route has useful execution evidence
and there is a concrete BBC program that justifies the port.

1. **Inventory the generated C contract.** Enumerate C99 syntax, headers,
   integer widths, floating-point operations, formatting, allocation, string
   representation, runtime error propagation and required library functions.
   Distinguish generator changes from platform runtime changes.
2. **Define a named numeric and memory profile.** Current compilation preserves
   checked signed-32 integer semantics and binary64 requirements on qualified
   targets. A 16-bit address space and limited retro runtime need explicit
   bounds. Do not silently reduce precision, wrap values or change scope rules.
3. **Introduce an explicit lowering/runtime adapter if feasible.** Preserve
   the existing C99 emitter and default target behaviour. Unsupported syntax,
   unavailable library calls or impossible resource requirements must produce
   source diagnostics before an artifact is advertised as usable.
4. **Compare actual execution.** Use a bounded differential corpus against the
   existing BBC interpreter for evaluation order, conversion, overflow, string
   lifetime, arrays, local scope, I/O and runtime diagnostics. Run the produced
   binary on the selected retro machine; a host compiler test alone is
   insufficient.
5. **Adopt deliberately.** Retain the compiler SHA, runtime/adapter identity,
   flags, source and binary hashes, machine commit and raw results. Expose a
   new profile only after the producer and Brickwright consumer gates pass.

If preserving the existing semantics cannot fit a target, retain that refusal
or propose a separately named restricted profile. The presence of an ACK
backend does not establish BBC BASIC source compatibility, support for all
logical board profiles, or a route to arbitrary microcontroller firmware.

## Repository responsibilities

`crispbasic` owns BBC semantics, its standalone interpreter/compiler and any
future explicit compatibility adapter. `sb3-creator` owns the qualified
pseudocode/BBC generators and reverse-reader contracts. Brickwright owns editor
state, engine selection and integration. `stc-compiler` retains its existing
MCU toolchains; `ack` owns retro compiler changes; `brickwright-media-lab` and
`bw-board` retain sample and machine evidence. Coordinate exact source adoption
through the existing [repository process](README.md#repository-coordination).
