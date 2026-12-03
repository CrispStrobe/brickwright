#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Use Cowgol's native EM44 source driver and Brickwright's bundled ACK linker."""

import json
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile


def build(plan, driver):
    source = Path(plan["source"])
    stages = Path(plan["bindir"])
    inputs = [source, Path(plan["packageDir"]), *driver["protected_files"](stages)]
    destination = driver["check_destination"](plan["out"], inputs)
    with tempfile.TemporaryDirectory(prefix="bwlite-cowgol-em-") as work:
        module = Path(work) / "program.e"
        image = Path(work) / "program.out"
        driver["compile_em"](source, module, stages, plan["includes"], dependencies=inputs)
        driver["check_destination"](destination, inputs)
        subprocess.run([*plan["ack"], module, "--out", image], check=True)
        mode = 0o755 if plan["target"] == "linux386" else 0o644
        driver["publish"]([(image, destination, mode)], inputs)


def main():
    plan = json.load(sys.stdin)
    script = Path(plan["driver"])
    try:
        driver = runpy.run_path(str(script))
    except OSError as error:
        print(f"Cowgol EM: cannot load {script}: {error}", file=sys.stderr)
        return 2
    expected_api = ("BuildError", "protected_files", "check_destination", "compile_em", "publish")
    if not all(name in driver for name in expected_api):
        print("Cowgol EM: checkout is missing the EM driver API; use Cowgol 628df0a6 or later", file=sys.stderr)
        return 2
    try:
        build(plan, driver)
        return 0
    except subprocess.CalledProcessError:
        # The ACK CLI has already printed the linker diagnostic.
        return 2
    except (driver["BuildError"], OSError) as error:
        print(f"Cowgol EM: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
