# cc65 Eater 6502 fixture

`main.rom` and `main.dbg` replay stc-compiler's `eater6502` C build with cc65
2.19 locally, adding the debug flags:

```sh
cc65 -t none --cpu 65C02 -O -g -o main.s main.c
ca65 --cpu 65C02 -g -o main.o main.s
ca65 --cpu 65C02 -o crt0.o crt0.s           # the service's crt0.s
ld65 -C eater.cfg --dbgfile main.dbg -o main.rom crt0.o main.o none.lib
```

The ROM is byte-identical to the build without `-g`. `main.dbg` keeps the
`file`, `seg`, `span`, `line` and `scope` rows, with host paths and mtimes
removed. `total` is at 0x0225 (BSS).
