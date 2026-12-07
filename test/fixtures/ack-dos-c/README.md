# ACK DOS (8086 .COM) fixture

`main-nl.com` and `main-plain.com` are `main.c` built by the packaged ACK
compiler (`overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs`, target `msdos86`,
`optimize: 1`) with and without `lineNumbers` (`ack -NL`). The `-NL` build
stores each statement's line to `hol0` (offset 03F0h here) with
`MOV word [hol0],imm16` and `INC word [hol0]`, and the file name pointer to
`hol0+4` at each function's entry; `total` is at offset 03EEh.
