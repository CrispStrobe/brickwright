# Wrap WebSocket once for virtual Scratch Link

- Owner: Claude, repairing the red browser gates of main run 49360772353.
- Base: 77d78cfc5a679e4deb4401ded7f4a5a234c90214
- Status: DONE
- Scope: the install mark on the WebSocket wrapper of `virtual-hub/scratch-link-ble.js` and one regression in `test/virtual-bt-classic-registry.test.mjs`. Claims, routing and the Robot Lab's own leases are unchanged.
- Cause: 34d41b04b installs the Classic wrapper again before each explicit Classic connection. It looks for its mark on the outermost WebSocket only, which is the BLE wrapper once the Robot Lab is loaded, so connecting an EV3 or NXT added a wrapper that stayed after the Lab closed.
- Qualification: the "EV3 and NXT over Scratch Link" gate failed 2 of 2 runs against the official build of the base commit because `window.WebSocket` was not restored; a trace showed the extra wrapper. With this mark in that build the unmodified gate passed.
