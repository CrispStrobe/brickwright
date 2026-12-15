# Compare the Controller gate with the shipped PyBadge lessons

- Owner: Claude, repairing the red browser gates of main run 49360772353.
- Base: 77d78cfc5a679e4deb4401ded7f4a5a234c90214
- Status: DONE
- Scope: two assertions of `scripts/verify-code-example-controller.mjs`. No app change.
- Cause: the gate expected 12 PyBadge lessons. a0873bc16 added a thirteenth and 2823feb85 made them 24 on purpose (12 serial, 12 TFT), which `test/basic-example-execution.test.mjs` requires. The gate now compares the shown titles with the lesson module, so a missing or foreign lesson fails and a new one does not.
- Qualification: failed 2 of 2 runs against the official build of the base commit and runs to its end with this change.
