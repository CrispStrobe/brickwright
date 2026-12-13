# Repair shared BASIC graphics on the PyBadge and micro:bit TFTs

- Owner: Codex
- Status: Done
- Base: 2c34c08247730ee39725e28fdff0265ff8bd0dc3
- Scope: Shared ST7735 graphics commands and firmware regression tests for the two TFT routes.
- Qualification: Replay compiler VDU packets through the production firmware renderer and check its pixel writes and off-screen behavior.

- Evidence: All 142 focused tests passed. Twenty of 23 renderer cases failed with the previous header. BASIC compiled for both boards drew the expected pixels in the renderer harness. The shared renderer cross-compiled for Cortex-M4, and 1,600 mixed VDU packets ran under address and undefined-behavior sanitizers.
