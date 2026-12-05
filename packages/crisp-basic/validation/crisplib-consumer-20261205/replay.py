# SPDX-License-Identifier: BSD-3-Clause
"""Run the pinned CrispLib supplier's BASIC fixtures on this compiler checkout."""
import argparse
import importlib.util
import os
from pathlib import Path
import subprocess
import sys
import tempfile

SDK_COMMIT = "942ab904cd0d10dc0ec537fba107e38b28bbd953"
COMPILER = Path(__file__).resolve().parents[2]


def load(path):
    spec = importlib.util.spec_from_file_location(path.stem.replace("-", "_"), path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sdk", type=Path)
    parser.add_argument("--cc", default=os.environ.get("CC", "cc"))
    for name in ("basic-native", "emcc", "ack-sdk", "ack-boot", "i386-runner",
                 "cpm-runner", "basic-wasm", "chromium"):
        parser.add_argument("--" + name, type=lambda value: Path(value).resolve())
    parser.add_argument("--clang-dispatch", action="store_true")
    options = parser.parse_args()
    sdk = options.sdk.resolve()
    actual = subprocess.check_output(["git", "-C", sdk, "rev-parse", "HEAD"], text=True).strip()
    if actual != SDK_COMMIT:
        parser.error(f"this replay uses the supplier qualification API at {SDK_COMMIT}")
    if options.cpm_runner and not (options.ack_sdk and options.ack_boot):
        parser.error("CP/M needs --ack-sdk and --ack-boot")
    if options.i386_runner and not options.ack_sdk:
        parser.error("i386 needs --ack-sdk")

    scripts = sdk / "tools"
    sys.path.insert(0, str(scripts))
    crc = load(scripts / "test-basic-logo.py")
    search = load(scripts / "test-search-basic-logo.py")
    # The historical SDK CLI reapplies frontend patches to a pinned old checkout.
    # Only replace its checkout selection. The programs, calls, compilers,
    # missing-provider controls and expected outputs come from the supplier.
    crc.checkout = lambda language, local, work: COMPILER
    for suite in (crc, search):
        with tempfile.TemporaryDirectory() as directory:
            suite.qualify("basic", COMPILER, options, Path(directory))

    if options.basic_wasm:
        with tempfile.TemporaryDirectory() as directory:
            work = Path(directory)
            search.browser({"basic": COMPILER}, options, work)
            browser = load(scripts / "test-basic-logo-browser.py")
            fixture, expected = crc.corpus("basic", work)
            adapter = (sdk / "bindings/basic/standalone.bas").read_text()
            errors = (sdk / "tests/basic/type-errors.bas").read_text()
            browser.run_workers(work / "public", [
                ("basic", fixture.read_text() + adapter, expected, False),
                ("basic", errors + adapter, [6, 6, -1, -1], False)
            ], options.chromium)


if __name__ == "__main__":
    main()
