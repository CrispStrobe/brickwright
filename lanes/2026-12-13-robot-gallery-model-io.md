# Preserve the Robot Lab scene during example and model file operations

- Owner: Codex
- Status: Done
- Base: fbbb56856e74cc43222f3aa50b9ec81dcb744eda
- Scope: Robot Lab gallery interaction, bundled-program and model preparation, model export ownership, and focused app and simulator tests. Excludes media activation, TFT work, physics and saved machine library changes.
- Qualification: Reproduce failed or cancelled opens and retired saves, and exercise shipping model and program formats with the existing simulator suites.
- Evidence: All 19 new regression cases failed on the prior code. All 300 Robot Lab checks passed, including the shipped Meridian program and model, an imported three-motor model under Jolt, and React gallery interactions.
