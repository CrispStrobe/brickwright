#!/usr/bin/env python3
"""Exercise the numbered BBCSDL calendar library beside its adjacent SDK libraries."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--sdk", type=Path, required=True)
parser.add_argument("--native", type=Path, required=True)
parser.add_argument("--clang-dispatch", action="store_true")
args = parser.parse_args()
sdk = args.sdk.resolve()
modules = ("calendar", "isqrt", "gcd")
definitions = {}
sources = []
for module in modules:
    prefix = sdk / "bindings/basic" / (module + "-interpreter")
    sources.extend([prefix.with_suffix(".c"), sdk / f"c/core/{module}.c"])
    for line in prefix.with_suffix(".bas").read_text().splitlines():
        number = int(line.split(None, 1)[0])
        if number in definitions:
            raise ValueError(f"Duplicate BASIC line {number} in {prefix.name}")
        definitions[number] = line

with tempfile.TemporaryDirectory() as temporary:
    directory = Path(temporary)
    shim = directory / "calendar-math.so"
    flags = ["-DCL_BBCSDL_CLANG_DISPATCH"] if args.clang_dispatch else []
    subprocess.run([os.environ.get("CC", "cc"), "-std=c99", "-shared", "-fPIC", *flags,
                    "-I", sdk / "include", *sources, "-o", shim], check=True)
    program = directory / "calendar-math.bas"
    program.write_text("10 d%=FNclgcd(58,FNclisqrt(841))\n"
                       "20 PRINT ;FNcldaysinmonth(2000,2)\n"
                       "30 PRINT ;FNcldatevalid(2000,2,d%)\n"
                       "40 PRINT ;FNcldatevalid(1900,2,d%)\n50 END\n"
                       + "".join(definitions[n] + "\n" for n in sorted(definitions)))
    result = subprocess.run([args.native.resolve(), program], env=dict(os.environ, LD_PRELOAD=str(shim)),
                            check=True, stdout=subprocess.PIPE, text=True, timeout=30)
    if result.stdout.splitlines() != ["29", "1", "0"]:
        raise ValueError(f"Unexpected calendar/GCD/square-root output: {result.stdout!r}")
print("Gregorian calendar, GCD and square root share a numbered native BASIC program")
