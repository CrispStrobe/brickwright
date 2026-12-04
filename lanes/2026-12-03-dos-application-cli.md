# DOS application and EDR-DOS CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-dos-application-cli.rtTZJp
- Base: d87538c1a640971d69b247baf8584495d0aec706
- Status: DONE — candidate
- Scope: Extend the guest CLI for GW-BASIC, AMB Reader, MicroWeb, Relay Room and EDR-DOS XT/AT. Documentation and qualification only.
- Verification: all six added routes passed with real guest media and board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. 84 focused tests passed. A changed GW-BASIC loop produced and saved 55, which the expected-result check rejected.
- The MicroWeb glyphs and GIF pattern are shared with the existing hosted probe. Their definitions and the browser actions match the prior probe. No local browser launched.
- This candidate includes the preceding browser-free machine suite and OpenGEM repair through [PR #2144](https://github.com/CrispStrobe/brickwright/pull/2144).
