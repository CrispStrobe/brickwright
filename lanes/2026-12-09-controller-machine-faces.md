# Controller screen faces (CPC 6128, C64, Code-tab program screens)

- Owner: Claude (bw-machine-faces session)
- Status: PR open (feat/controller-machine-faces); contains #2638 and lands after it
- Worktree: original isolated checkout, removed after publication.
- Scope: one Controller "screen face" widget for every program/machine screen: the CPC 6128 and C64
  (retro-chips), in-app CrispBASIC, CrispBASIC · SDL (Controller), compiled Wasm and P5 console output.
- Excludes: code-languages.js profile rows and capabilities.js DEVICES (fix/retro-machines-under-devices),
  CrispBASIC runtime/compiler crash fixes (the electron-starter sweep lane).

## The design

- Faces `cpc`, `c64` and `code-screen` (`lib/controller-machine-faces.js`: `addScreenFace`,
  `isScreenFace`, `screenFaceSession`, `isScreenFaceVisible`). They are ordinary `machine` widgets: added
  once per face below the layout, moved, resized, removed and serialised like CHIP-8/KIM-1; outside edit
  mode they hide while no session is bound (the CHIP-8/ACE KIM rule).
- Binding: `window.bwMountScreenSession(session)` (gui.jsx) binds a frame-producing machine
  (`{face, title, frames, keyDown, keyUp, keys, help}`) and adds its face; `window.bwMountCodeDisplay`
  now adds the `code-screen` face instead of replacing the whole Controller panel.
- One component, `screen-face.jsx`: the CHIP-8/KIM-1 dark header (title, ⓘ help on demand, full screen),
  the screen filling the widget at the machine's aspect, and only where needed one row of machine keys
  (CPC ESC; C64 RUN/STOP, CLR/HOME). `code-screen-face.jsx` puts the VDU, SDL viewer, Wasm canvas or
  console in the same face and routes typed keys to BBC BASIC (INKEY$, GET; INPUT gets a line field).
- Performance: CPC/C64 frames go through a latest-value channel and are painted with `putImageData` on
  animation frames; before, every 20 ms frame was a `setState` on the 15k-line Code editor. Code display
  output goes through a store only the face subscribes to; before, every chunk re-rendered the GUI.
- The Code-tab CPC/C64 canvas remains only as the fallback when no Controller is mounted (embeddings).
  The vendored CPCBasic keeps its Code-tab canvas (follow-up).

## Measured (production build, Chromium, 4x CPU throttling, 4 s windows)

| Session | rAF p50 / p95 / max (ms) | long tasks (ms) |
|---|---|---|
| C64 before (frames via editor setState, Code-tab canvas) | 66.3 / 83.4 / 99.7 | 59 (3551) |
| C64 screen face | 33.0 / 34.3 / 50.7 | 0 |
| CPC before | 50.4 / 67.4 / 84.3 | 36 (2011) |
| CPC screen face | 16.7 / 33.7 / 67.4 | 1 (51) |
| bugzap.bas, in-app CrispBASIC, VDU face | 16.7 / 17.6 / 17.7 | 0; main thread 12 % busy |

The emulators themselves still fill the throttled main thread (moving chips into a worker is the next step).

## Browser findings

- C64: RUN/STOP on the face breaks a loop; `print 6*7` typed on the face answers 42.
- CPC (CrispBASIC CPC, open firmware): typed keys reach the program, but ESC does not break a running
  loop there (firmware or key-code question, follow-up).
- bugzap.bas: MODE 1, COLOUR l,r,g,b, OFF, RECTANGLE, CIRCLE FILL and TAB rows 29/30 render; A/D move
  the launcher; firing hits `SOUND`, which the CrispBASIC WASM backend refuses ("SOUND is not available")
  and the program stops (runtime gap, sweep lane).

## Survey: which machines have a Controller face

| Machine / session | Screen, keys, LEDs, console | Controller face today | Should it? / next step |
|---|---|---|---|
| Amstrad CPC 6128 (crispbasic-cpc, compact-cpc, cpc6128-basic) | 768×272 RGBA, full keyboard, audio | **`cpc` face (this PR)** | done |
| Commodore 64 (c64-basic, compact-c64) | 392×272 RGBA, keyboard, audio | **`c64` face (this PR)** | done; RESTORE needs an NMI export in the chips wrapper |
| CrispBASIC (in app) | VDU text + graphics, INKEY$/GET/INPUT | **`code-screen` face (this PR)**; was output under the editor | done |
| CrispBASIC · SDL (Controller), compiled Wasm, P5/Cowgol console | SDL iframe / Wasm canvas / console | **`code-screen` face (this PR)**; was a whole-panel takeover | done; SDL viewer chrome compacted |
| CrispBASIC · EM44/EM22 (Controller), CP/M, 8052, PDP-11, RISC-V xv6, Z80 bench, Eater 6502, AVR/Pico UART | serial console | `serial` face (MachineTerminal) | has one; restyle onto ScreenFace chrome later |
| ZX Spectrum 48K/128K | 256×192 screen, Spectrum keyboard, snapshots | none: `MachineConsole` screen takeover of a mirrored `simplevga` widget | yes: move MachineConsole into a `zx` screen face (frames channel fits `runner.video()`) |
| 8086/286/386 DOS benches, CrispBASIC PC-XT/DOS (Controller) | VGA/CGA text+graphics, XT/AT keyboard, mouse, floppy capture | none: MachineConsole takeover | yes: same port as the Spectrum (`pc` face) |
| CP/M 64K TMS9918 | TMS9918 screen + CP/M drive | none: MachineConsole takeover | yes, with the DOS/Spectrum port |
| KIM-1 / K-1008 | 7-segment + keypad / video | `kim1`, `kim1-video` faces | has one |
| ACE KIM | trainer panel | `ace-kim` face | has one |
| CHIP-8 | 64×32 + hex keypad | `chip8` face | has one |
| Kosmos CP1, CARDIAC, Busch Microtronic | trainer panels | `cp1`, `cardiac`, `microtronic` faces | have one |
| micro:bit, Calliope mini | LED matrix, buttons | simulator widget in the Controller | own widget; fine |
| Arduboy, MakeCode Arcade, PyBadge | small LCD, buttons | simulator widget in the Controller | own widget; fine |
| Arduino/ATtiny/STC/STM32/ESP8266/SAMD51 boards | circuit parts, UART | Circuit tab parts + `serial` face | no machine face needed |
| CPCBasic (vendored, `cpcbasic`) | CPC screen in a worker | Code-tab canvas | yes: feed its frames into the `cpc` face |

## Follow-ups

1. Port `MachineConsole` (Spectrum, PC benches, CP/M TMS9918) into the screen face: keep its keyboard
   sets, mouse and capture buttons, drop the Screen/Widgets takeover.
2. CPCBasic's frames into the `cpc` face.
3. Joystick on the CPC/C64 faces: `bw_joystick(handle, j1, j2)` is exported but a pressed joystick does
   not reach `PEEK(56320)`; the chips wrapper probably needs a joystick type in its desc.
4. C64 RESTORE (NMI) needs a wrapper export.
5. The VDU preview is still a subset renderer (no windows, GCOL modes 1-4, flood fill, dotted PLOT 9 is
   drawn solid); the full renderer is the SDL profile.
6. Z80-bench BBC BASIC (`bbc` profile): its VDU bytes (`state.basicRawOutput`) and keys
   (`_retroBasicRun.keys`) can feed the same `code-screen` face.
7. SDL profile: since #2639 it opens an isolated pop-up when the app is not cross-origin isolated; when
   isolated it is the iframe inside the `code-screen` face (compacted here).
8. Run the chips emulator in a worker and transfer frame buffers (the remaining main-thread load).
