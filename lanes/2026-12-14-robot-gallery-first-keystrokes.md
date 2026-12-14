# Keep text typed while the Robot Lab gallery opens

- Owner: Claude, repairing the red browser gates of main run 49360772353.
- Base: 77d78cfc5a679e4deb4401ded7f4a5a234c90214
- Status: DONE
- Scope: the thumbnail effect of `sim-lab-examples.jsx` and one regression in `test/sim-lab-pane-ux.test.mjs`. Catalogue, artwork loading and lessons are unchanged.
- Cause: 312ba3212 resets the failed thumbnails in a passive effect. React 16 flushes it when the next input event arrives, and that render restores the empty search field before `onChange` is considered.
- Qualification: the regression fails on the previous component. In the official build of the base commit, text typed right after opening was lost; with the effect changed in that build it stayed for every delay from 0 to 1000 ms.
