# Let a toolbar popup take focus the first time it opens

- Owner: Claude, repairing the red browser gates of main run 49360772353.
- Base: 77d78cfc5a679e4deb4401ded7f4a5a234c90214
- Status: DONE
- Scope: the unplaced style of `Popup` in `sim-lab-toolbar.jsx` and one regression in `test/shared-toolbar-interactions.test.mjs`. Placement, dismissal and keyboard handling are unchanged.
- Cause: 1b5d2802a renders a popup `visibility: hidden` until it is placed. Openers focus a control inside it in that first commit, and browsers ignore `focus()` on a hidden element.
- Qualification: the regression fails on the previous component. In the official build of the base commit the "editor help" gate failed 2 of 2 runs and text typed after first opening Code > Examples went nowhere; with this style in that build the gate passed and the text reached the search field.
