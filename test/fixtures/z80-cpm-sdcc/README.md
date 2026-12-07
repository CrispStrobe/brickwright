# SDCC CP/M fixture

`main.com` and `main.cdb` come from stc-compiler's `z80-cpm` build with
`lines` (CrispStrobe/stc-compiler#34), replayed locally with SDCC 4.5.0 and the
service's `cpm-crt0.s`:

```sh
sdcc -mz80 --std-c99 --debug -S main.c
sdasz80 -ogy main.rel main.asm
sdasz80 -o crt0.rel crt0.s
sdcc -mz80 --debug --no-std-crt0 --code-loc 0x0100 --data-loc 0 crt0.rel main.rel -o main.ihx
makebin -p -s 53248 main.ihx    # main.com is this image from 0100h on
```

`main.cdb` keeps the rows the service returns (`L:C$`, `L:G$`, `L:XG$`, `F:`).
The image is byte-identical to the build without `--debug`.
