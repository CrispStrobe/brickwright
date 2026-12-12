# micro:bit BASIC circuit requirements

Owner: Codex.
Scope: B7. Identify the supported micro:bit hardware in the BASIC Circuit
error when the canvas is empty or a different controller is fitted.
Worktree: isolated sparse checkout.
Status: DONE. Hosted qualification pending.

67 VPS tests passed against the pinned Board engine. A focused regression
checked an empty canvas, an Uno circuit, and a compatible micro:bit circuit.
The first two report the wiring requirement without acquiring the clock.
The micro:bit circuit acquires the clock and releases it on disposal.
