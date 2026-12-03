#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Use Cowgol's native EM source driver and Brickwright's bundled ACK linker."""

import json
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile


def check_outputs(outputs, inputs, driver):
    for index, output in enumerate(outputs):
        driver["check_destination"](output, inputs + outputs[:index] + outputs[index + 1:])


def build(plan, driver):
    source = Path(plan["source"])
    stages = Path(plan["bindir"])
    model = plan["model"]
    if model == "em22" and model not in driver.get("MODELS", {}):
        raise driver["BuildError"]("EM22 requires the Cowgol EM22 backend (4737f60d or later)")
    # Older Cowgol revisions accept no model parameter and default to EM44.
    options = {"model": model} if model == "em22" else {}
    inputs = [source, Path(plan["packageDir"]), *driver["protected_files"](stages, **options)]
    destination = Path(plan["out"])
    readable = Path(plan["emitEm"]) if plan["emitEm"] is not None else None
    outputs = [destination] + ([readable] if readable is not None else [])
    check_outputs(outputs, inputs, driver)
    with tempfile.TemporaryDirectory(prefix="bwlite-cowgol-em-") as work:
        module = Path(work) / "program.e"
        image = Path(work) / "program.out"
        driver["compile_em"](source, module, stages, plan["includes"], dependencies=inputs, **options)
        check_outputs(outputs, inputs, driver)
        subprocess.run([*plan["ack"], module, "--out", image], check=True)
        mode = 0o755 if plan["target"] == "linux386" else 0o644
        artifacts = [(image, destination, mode)]
        if readable is not None:
            artifacts.append((module, readable, 0o644))
        driver["publish"](artifacts, inputs)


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
