#!/usr/bin/env python3
"""Replay original fixtures on Pascal-P5 using the native full ACK EM interpreter."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

FIXTURES = Path(__file__).resolve().parent / "fixtures"
RUN_HEADER = b"P5 Pascal interpreter vs. 1.4\n\nAssembling/loading program\nRunning program\n\n"
RUN_FOOTER = b"\nprogram complete\n"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def invoke(em_int, image, work, names, stdin=b""):
    return subprocess.run(
        [em_int, image, *names], cwd=work, input=stdin,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60, check=False,
    )


def compile_source(em_int, images, name, source, expect_error=False):
    with TemporaryDirectory() as directory:
        work = Path(directory)
        (work / name).write_bytes(source)
        result = invoke(em_int, images / "pcom.em", work, [name, "program.p5"])
        log = result.stdout.decode("latin-1")
        require(result.returncode == 0, f"pcom failed on {name}: {log} {result.stderr!r}")
        summary = re.search(r"^Errors in program: (\d+)$", log, re.MULTILINE)
        require(summary, f"Missing compiler summary: {log}")
        if expect_error:
            require(int(summary[1]) == 1 and re.search(r"^\s*3 +\*{4} +\^104$", log, re.MULTILINE)
                    and "104  Identifier not declared" in log, f"Unexpected {name} diagnostic: {log}")
            return None
        require(int(summary[1]) == 0, f"{name} did not compile: {log}")
        return (work / "program.p5").read_bytes()


def interpret(em_int, images, deck, stdin=b""):
    with TemporaryDirectory() as directory:
        work = Path(directory)
        (work / "program.p5").write_bytes(deck)
        return invoke(em_int, images / "pint.em", work, ["program.p5", "aux.out"], stdin)


def check_output(result, expected):
    require(result.returncode == 0, f"pint exited {result.returncode}: {result.stdout!r} {result.stderr!r}")
    require(result.stdout == RUN_HEADER + expected + RUN_FOOTER, f"Unexpected transcript: {result.stdout!r}")


def replay(ackdir, images):
    em_int = ackdir.resolve() / "lib/ack/em_int"
    images = images.resolve()
    records = {}
    product = (FIXTURES / "product.pas").read_bytes()
    require(product.count(b"6 * 7") == 1, "The edit fixture needs one product")
    for name, source, stdin, expected in [
        ("product", product, b"", b"42\n"),
        ("edited", product.replace(b"6 * 7", b"6 * 8"), b"", b"48\n"),
        ("scoped", (FIXTURES / "scoped.pas").read_bytes(), b"7\n", b"42 56\n"),
    ]:
        deck = compile_source(em_int, images, name + ".pas", source)
        check_output(interpret(em_int, images, deck, stdin), expected)
        records[name] = {"sourceSha256": hashlib.sha256(source).hexdigest(),
                         "pcodeSha256": hashlib.sha256(deck).hexdigest(),
                         "pcodeBytes": len(deck), "stdout": expected.decode("ascii")}
    require(records["product"]["pcodeSha256"] != records["edited"]["pcodeSha256"], "Edit reused P-code")

    compile_source(em_int, images, "undeclared.pas", (FIXTURES / "undeclared.pas").read_bytes(),
                   expect_error=True)
    records["diagnostic"] = {"file": "undeclared.pas", "line": 3, "code": 104}

    bounds = compile_source(em_int, images, "bounds.pas", (FIXTURES / "bounds.pas").read_bytes())
    bad = interpret(em_int, images, bounds, b"3\n")
    require(bad.returncode == 1 and b"*** Runtime error [6]: Value out of range" in bad.stdout,
            f"Expected a failing bounds check: {bad.returncode}, {bad.stdout!r}")
    check_output(interpret(em_int, images, bounds, b"2\n"), b"8\n")
    records["bounds"] = {"file": "bounds.pas", "line": 6, "exit": bad.returncode, "rerunStdout": "8\n"}
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ackdir", type=Path, required=True)
    parser.add_argument("--images", type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps(replay(args.ackdir, args.images), indent=2))


if __name__ == "__main__":
    main()
