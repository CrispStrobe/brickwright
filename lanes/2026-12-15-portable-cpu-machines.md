# Portable CPU ROM runner in Machines

- Owner: Codex.
- Base: af602161d.
- Status: DONE.
- Scope: Independent bw-board CPU runner asset pin and staging, the Machines dialog and its tracked mirror, webpack static asset handling, focused checks, and the browser runner status in the reusable emulator note. The board and circuit pins, machine firmware launches and roadmap restructure remain under their current lanes.
- Verification: two asset rejection tests, verified offline cache reuse, parsed JSX, and a windowless macOS WebKit iframe probe for W65C02, NMOS 6502 and Z80 load, step, memory write and reset. Full app build and installed native UI remain unverified.
