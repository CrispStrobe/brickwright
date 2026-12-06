# Pascal-P5 compiler and interpreter evaluation

Owner: Brickwright Pascal workbench, branch `feat/pascal-p5-native-evaluation`.
Base: `bded09591cfcfdbb5a47fd2918a7f61503974954`. Status: completed in [#2325](https://github.com/CrispStrobe/brickwright/pull/2325), pending hosted replay and merge.

BW-ENG-01 covers `services/pascal-variants/p5/`. Rebuild the pinned P5 compiler and interpreter, qualify edited source and diagnostics on the reference runner, and exercise an offline browser worker if the same artifacts run there. Record source and package identities, notices, working store and a clean replay. The Code profile and ACK provider pin have separate owners.

The [build recipe and recorded results](../services/pascal-variants/p5/README.md) cover source bootstrap, independently reproducible archives, native EM44 execution and disconnected Chromium. The scoped Pascal-P5 workflow rebuilds the tools and replays the pinned CrispLib caller. A separate Stage integration owns the gallery, Controller and project lifecycle.
