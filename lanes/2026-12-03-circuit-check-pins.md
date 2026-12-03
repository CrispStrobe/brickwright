# Circuit Check fixes: bw-board, bw-circuit-ui and sb3-creator pin move

Owner: Claude (Circuit Check review requested by CrispStrobe). Status: DONE.

Scope: move vendor-pins.json for bw-circuit-ui, bw-board and sb3-creator to the
merged Circuit Check fixes, with every current-pin position, the regenerated
census, bw8051 firmware sources and reports, and the 18 example files that
sync-examples writes. No other source changes.

Worktree: ~/code/local/bw-pin-circuit-check (branch pin/circuit-check-fixes-20261203).
Claim: e1a57ebe7 on main.

Pins:
- bw-circuit-ui a1f737d3 -> b330e9a9 (#193): the run arming no longer sets
  VCC/GND/RST/XTAL leads, DRC reads the circuit's resolved nets (seated power
  pins, seated flyback diodes and pull-ups were invisible), and L293D outputs
  count as clamped.
- bw-board cac5b9e2 -> 76669a25 (#830, #831): "output pin is driving but nothing
  is connected" only for pins a program actively drives, and a powered reset()
  solves like a power-on. 54-motor-driver no longer fails its first advance
  after the green flag on STC12/STC15.
- sb3-creator 914906c7 -> 64dd9fb7 (#284, fast-forward of 3): 77-keypad
  STC12/STC15 lose stale column pull-downs (idle 2.04 V -> 5.00 V), and
  74-ammeter gets I2C pull-ups on every device. src/ is byte-identical.

Evidence (local, with the pinned packages installed from git archives):
- Every example bench through the real arming and Circuit Check, 1,923 benches:
  "driving into nothing" 7,483 -> 0, power-pin notes 119 -> 0, flyback 40 -> 30,
  pull-up 32 -> 18 (74-ammeter's remaining notes are fixed by this sb3 pin),
  no new findings. Unconverged after reset: 4 -> 0 over 2,902 bench files.
- `bwlite circuit test`, all 1,997 benches: 1,992 smoke pass. Every MCU and
  lesson bench passes; the 30 exceptions are analog lab-* benches with no
  executable behavior, timeouts under load, or the RF solver on
  lab-meissner-squegg, the same with the previous pins.
- All 44 package-adoption tests, census --check, bw8051 --check, pin-packages
  --check and sync-examples --check pass. pin-move-chain has the same 3
  failures as main (stale LIVE_X86_SB3, sealed x86 scripts, CrispBASIC receipts).
