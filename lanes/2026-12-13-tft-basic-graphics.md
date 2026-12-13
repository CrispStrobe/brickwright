# Repair shared BASIC graphics on the PyBadge and micro:bit TFTs

- Owner: Codex
- Status: Active
- Base: 2c34c08247730ee39725e28fdff0265ff8bd0dc3
- Scope: Shared ST7735 graphics commands and firmware regression tests for the two TFT routes. Leaves LabWired, compiler pins, Circuit views and serial transport unchanged.
- Qualification: Replay compiler VDU packets through the production firmware renderer and check its pixel writes and off-screen behavior.
