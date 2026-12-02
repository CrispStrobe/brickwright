#!/usr/bin/env python3
"""Run independent C99/BBCSDL comparisons on actual ARM ELFs through QEMU."""
# SPDX-License-Identifier: BSD-3-Clause
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
TARGETS = {
    "linux-armv7": {"triplet": "arm-linux-gnueabihf", "emulator": "qemu-arm", "cpu": "cortex-a7", "elf_class": 1, "machine": 40},
    "linux-arm64": {"triplet": "aarch64-linux-gnu", "emulator": "qemu-aarch64", "cpu": "cortex-a53", "elf_class": 2, "machine": 183},
}


def sha256(filename):
    return hashlib.sha256(Path(filename).read_bytes()).hexdigest()


def verify_elf(filename, configuration):
    data = Path(filename).read_bytes()
    if len(data) < 20 or data[:4] != b"\x7fELF" or data[5] != 1:
        raise ValueError(f"Expected a little-endian ELF: {filename}")
    machine = int.from_bytes(data[18:20], "little")
    if data[4] != configuration["elf_class"] or machine != configuration["machine"]:
        raise ValueError(f"Wrong ELF architecture for {configuration['target']}: class={data[4]}, machine={machine}, file={filename}")
    return {"elfClass": data[4], "machine": machine, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def output_path(arguments):
    for index, argument in enumerate(arguments):
        if argument == "-o":
            if index + 1 >= len(arguments):
                raise ValueError("Missing compiler output after -o")
            return Path(arguments[index + 1])
        if argument.startswith("-o") and len(argument) > 2:
            return Path(argument[2:])
    return None


def compiler_wrapper(configuration, arguments):
    """Forward GCC arguments, then expose a verified guest executable as a launcher."""
    result = subprocess.run([configuration["cc"], *arguments], check=False)
    if result.returncode:
        return result.returncode
    output = output_path(arguments)
    if output is None or any(flag in arguments for flag in ("-c", "-S", "-E", "-fsyntax-only", "-shared", "-r")):
        return 0
    identity = verify_elf(output, configuration)
    binary = output.with_name(output.name + ".guest-elf")
    output.replace(binary)
    command = [configuration["emulator"], "-cpu", configuration["cpu"], "-L", configuration["sysroot"], str(binary.resolve())]
    output.write_text("#!/bin/sh\nexec " + shlex.join(command) + ' "$@"\n', encoding="utf-8")
    output.chmod(0o755)
    # One bounded append is safe when node:test launches multiple GCC jobs.
    if configuration.get("elf_log"):
        record = json.dumps({"output": str(binary.resolve()), **identity}, separators=(",", ":")) + "\n"
        descriptor = os.open(configuration["elf_log"], os.O_CREAT | os.O_WRONLY | os.O_APPEND, 0o644)
        try:
            os.write(descriptor, record.encode("utf-8"))
        finally:
            os.close(descriptor)
    return 0


def executable(command):
    resolved = shutil.which(command)
    if not resolved:
        raise ValueError(f"Required executable is unavailable: {command}")
    return str(Path(resolved).resolve())


def identity(command):
    result = subprocess.run([command, "--version"], check=True, capture_output=True, text=True)
    return {"path": command, "sha256": sha256(command), "version": result.stdout.strip()}


def run_tests(options):
    target = TARGETS[options.target]
    directory = Path(options.output_dir or ROOT / ".build" / f"compiler-cpu-{options.target}").resolve()
    directory.mkdir(parents=True, exist_ok=True)
    interpreter = Path(options.native_executable or ROOT / ".build" / "targets" / options.target / "crispbasic-native").resolve()
    configuration = {**target, "target": options.target,
        "cc": executable(options.cc or target["triplet"] + "-gcc"),
        "emulator": executable(options.emulator or target["emulator"]),
        "cpu": options.cpu or target["cpu"],
        "sysroot": str(Path(options.sysroot or "/usr/" + target["triplet"]).resolve()),
        "elf_log": str(directory / "compiled-elfs.jsonl")}
    if not Path(configuration["sysroot"]).is_dir():
        raise ValueError("Guest sysroot is unavailable: " + configuration["sysroot"])
    interpreter_identity = verify_elf(interpreter, configuration)
    config_path = directory / "configuration.json"
    config_path.write_text(json.dumps(configuration, indent=2) + "\n", encoding="utf-8")
    wrapper = directory / "gcc-through-qemu"
    wrapper.write_text("#!/bin/sh\nexec " + shlex.join([sys.executable, str(Path(__file__).resolve()), "--compiler-wrapper", str(config_path)]) + ' "$@"\n', encoding="utf-8")
    wrapper.chmod(0o755)
    Path(configuration["elf_log"]).write_text("", encoding="utf-8")
    environment = {**os.environ,
        "CRISP_BASIC_C99_CC": str(wrapper),
        "CRISP_BASIC_TEST_NATIVE_TARGET": options.target,
        "CRISP_BASIC_TEST_NATIVE_EXECUTABLE": str(interpreter),
        "CRISP_BASIC_TEST_NATIVE_RUNNER": json.dumps({"executable": configuration["emulator"],
            "args": ["-cpu", configuration["cpu"], "-L", configuration["sysroot"]]})}
    command = [executable("npm"), "run", "test:compiler:parity:guest"]
    report = {"schemaVersion": 1, "status": "running", "target": options.target,
        "sourceCommit": subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip(),
        "command": command, "configuration": configuration,
        "compiler": identity(configuration["cc"]), "emulator": identity(configuration["emulator"]),
        "interpreter": {"path": str(interpreter), **interpreter_identity},
        "runnerSha256": sha256(__file__),
        "limits": ["Guest CPU emulation; not physical hardware or a full machine.",
            "The interpreter and independent generated C both execute target-specific guest ELF instructions.",
            "The controlled TIME$ clock oracle is exercised by direct Linux native parity."]}
    receipt = directory / "receipt.json"
    receipt.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    log_path = directory / "tests.log"
    with log_path.open("w", encoding="utf-8") as log:
        process = subprocess.Popen(command, cwd=ROOT, env=environment, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, text=True, encoding="utf-8")
        for line in process.stdout:
            print(line, end="", flush=True)
            log.write(line)
        returncode = process.wait()
    log_text = log_path.read_text(encoding="utf-8")
    counts = {name: int(value) for name, value in re.findall(r"(?:#|ℹ)\s+(tests|pass|fail|cancelled|skipped|todo)\s+(\d+)", log_text)}
    artifacts = [json.loads(line) for line in Path(configuration["elf_log"]).read_text(encoding="utf-8").splitlines()]
    complete = counts.get("tests", 0) > 0 and counts.get("pass") == counts.get("tests") and all(counts.get(name) == 0 for name in ("fail", "cancelled", "skipped", "todo"))
    report.update({"status": "passed" if returncode == 0 and complete and artifacts else "failed",
        "exitCode": returncode, "counts": counts, "compiledElfCount": len(artifacts),
        "testLogSha256": sha256(log_path), "compiledElfLogSha256": sha256(configuration["elf_log"])})
    receipt.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["status"] == "passed" else 1


def main():
    if len(sys.argv) > 2 and sys.argv[1] == "--compiler-wrapper":
        return compiler_wrapper(json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")), sys.argv[3:])
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, choices=TARGETS)
    parser.add_argument("--cc")
    parser.add_argument("--emulator")
    parser.add_argument("--cpu")
    parser.add_argument("--sysroot")
    parser.add_argument("--native-executable")
    parser.add_argument("--output-dir")
    return run_tests(parser.parse_args())


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(f"Compiler CPU qualification failed: {error}", file=sys.stderr)
        sys.exit(1)
