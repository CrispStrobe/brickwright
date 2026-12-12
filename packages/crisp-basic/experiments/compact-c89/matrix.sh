#!/bin/sh
# matrix.sh -- build every variant, run the test suite, record sizes and benchmarks
# results land in results/<variant>.{sizes,bench}.json and results/<variant>.tests.txt
cd "$(dirname "$0")"
variants="${VARIANTS:-default size speed alloc cc0 asm asm-size}"
flags() {
  case $1 in
    default) echo "";;
    size) echo "--opt-code-size";;
    speed) echo "--opt-code-speed";;
    alloc) echo "--max-allocs-per-node 100000";;
    cc0) echo "--sdcccall 0";;
    asm) echo "-DFP_ASM";;
    asm-size) echo "-DFP_ASM --opt-code-size";;
  esac
}
for v in $variants; do
  if [ -z "$NOBUILD" ]; then ./build.sh $v $(flags $v) > results/$v.build.txt 2>&1 || { echo "$v: build failed"; continue; }; fi
  node tools/sizes.mjs build/$v --json > results/$v.sizes.json
  node tests/run-tests.mjs build/$v > results/$v.tests.txt 2>&1; echo "$v tests: $(tail -1 results/$v.tests.txt)"
  [ -n "$NOBENCH" ] || node bench/run-bench.mjs build/$v --json > results/$v.bench.json
  echo "$v done"
done
