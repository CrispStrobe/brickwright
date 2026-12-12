## Reproduce

```sh
df -h ~                                  # >= 15 GB free first
./build.sh default                       # build/default/cbasic.{ihx,map,full}
./build.sh asm -DFP_ASM                  # with the asm float core
node tests/run-tests.mjs                 # host build + build/default
node tests/run-tests.mjs build/asm
node bench/run-bench.mjs build/asm       # readable benchmark table
./matrix.sh                              # all variants -> results/*.json
node tools/tables.mjs                    # the tables in this report
./build.sh prof -Dstatic= && node harness/profile-all.mjs build/prof
node tests/accuracy.mjs                  # needs ./host_basic
```

Host build: `clang -std=c89 -pedantic -Wall -Wno-long-long -fno-strict-aliasing -O2 -Isrc -o host_basic src/{fp,fpio,fmath,fconsts,strs,token,expr,stmt,hal_host}.c`

## Sources

1. CPCWiki, "BASIC Benchmark" (results table, seconds): https://oldwiki.cpcwiki.eu/index.php/BASIC_Benchmark
2. Wikipedia, "Rugg/Feldman benchmarks" (listings; Kilobaud June/Oct 1977, PCW Feb/Nov 1978): https://en.wikipedia.org/wiki/Rugg/Feldman_benchmarks
3. BBC BASIC (Z80) README, R. T. Russell: https://github.com/rtrussell/BBCZ80 ("(just!) fits in 16 Kbytes so could be held in a ROM of this size")
