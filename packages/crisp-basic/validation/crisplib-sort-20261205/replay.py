# SPDX-License-Identifier: BSD-3-Clause
"""Use the supplier's sort-only and combined BASIC test programs on this checkout."""
import argparse
import os
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile


def check_scalars(compiler, sdk, opts, work):
    here = Path(__file__).resolve().parent
    cli = ["node", compiler / "bin/crispbasic.mjs", "compile"]
    for profile, dialect in (("portable-integer", "c89"), ("native-bbcsdl", "c99"), ("binary64", "c99")):
        fixtures = [("scalar.bas", ["1,0,0", "-1,-1,-1,-1"])]
        if dialect == "c99":
            fixtures.append(("rich-errors.bas", ["-1,-1", "50,25"]))
        for name, expected in fixtures:
            generated, binary = work / "scalar.c", work / "scalar"
            subprocess.run([*cli, here / name, "--numeric-profile", profile, "--emit-c",
                            "--allow-crisplib-sort", "-o", generated], check=True, capture_output=True)
            flags = (["-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-fno-pie", "-no-pie"]
                     if opts.sanitize else [])
            subprocess.run([opts.cc, "-std=" + dialect, "-pedantic-errors", *flags, "-I" + str(sdk),
                            "-I" + str(sdk / "include"), generated, sdk / "c/core/sort.c", "-lm",
                            "-o", binary], check=True)
            env = dict(os.environ, ASAN_OPTIONS="detect_leaks=0") if opts.sanitize else None
            result = subprocess.run([binary], check=True, capture_output=True, text=True, env=env)
            if result.stdout.splitlines() != expected or result.stderr:
                raise RuntimeError(f"{profile} {name}: {result.stdout!r} {result.stderr!r}")
            print(f"PASS {profile} {name}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sdk", type=Path)
    parser.add_argument("--cc", default=os.environ.get("CC", "cc"))
    for name in ("basic-native", "emcc", "ack-sdk", "ack-boot", "i386-runner",
                 "cpm-runner", "basic-wasm", "chromium"):
        parser.add_argument("--" + name, type=lambda value: Path(value).resolve())
    parser.add_argument("--sanitize", action="store_true", help="run the scalar fixtures under Linux ASan/UBSan")
    parser.add_argument("--clang-dispatch", action="store_true")
    opts = parser.parse_args()
    sdk = opts.sdk.resolve()
    pin = "259574574bd57690ec3708d1b2c6b89390844daf"
    if subprocess.check_output(["git", "-C", sdk, "rev-parse", "HEAD"], text=True).strip() != pin:
        parser.error(f"this replay uses the qualification routines at {pin}")
    if (opts.cpm_runner and not opts.ack_boot) or ((opts.i386_runner or opts.cpm_runner) and not opts.ack_sdk):
        parser.error("emulated targets need --ack-sdk; CP/M also needs --ack-boot")
    sys.path.insert(0, str(sdk / "tools"))
    suite = runpy.run_path(str(sdk / "tools/test-sort-basic-logo.py"))
    compiler = Path(__file__).resolve().parents[2]
    with tempfile.TemporaryDirectory() as work:
        check_scalars(compiler, sdk, opts, Path(work))
    for opts.combined in (False, True):
        with tempfile.TemporaryDirectory() as work:
            suite["qualify"]("basic", compiler, opts, Path(work))
            if opts.basic_wasm:
                suite["browser"]({"basic": compiler}, opts, Path(work))


if __name__ == "__main__":
    main()
