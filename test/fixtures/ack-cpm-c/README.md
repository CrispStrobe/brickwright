# ACK CP/M (8080) fixture

`main-nl.com` and `main-plain.com` are `main.c` built by the packaged ACK
compiler (`overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs`, target `cpm`,
`optimize: 1`) with and without `lineNumbers` (`ack -NL`). The `-NL` build
stores each statement's line to `hol0` (0x05B5 here) and the file name pointer
to `hol0+4` at each function's entry; `total` is at 0x05B3.

`main-pas-nl.com` (`main.pas`) and `main-mod-nl.com` (`main.mod`) are the same
compiler's Pascal and Modula-2 builds with `lineNumbers`. The Modula-2 runtime
modules carry their own line stores under their own file names; only
`main.mod`'s lines are sites.
