# Keep Robot Lab Run waiting while the dropdown opens a model

- Owner: Claude, repairing the red browser gates of main run 49360772353.
- Base: 77d78cfc5a679e4deb4401ded7f4a5a234c90214
- Status: DONE
- Scope: the model dropdown and the toolbar Run in `sim-lab-pane.jsx`, with regressions in `test/robot-lab-example-preparation.test.mjs`. The gallery, Code handoffs and scene admission are unchanged; a running robot still runs, and can be paused, until its replacement is ready.
- Cause: 09462559b downloads the program before the old scene is replaced, outside the `programLoading` state that disables Run. Run then started the robot being replaced, and the new model stopped it.
- Qualification: the "compact controls and responsive toolbar" gate failed 3 of 3 runs against the official build of the base commit. The same change in that build passes the assertion.
