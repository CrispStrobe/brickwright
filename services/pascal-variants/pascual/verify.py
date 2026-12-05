#!/usr/bin/env python3
"""Exercise the native export CLI and build the resulting archives after relocation."""

import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
FIXTURES = HERE / "fixtures"


def run(argv, cwd=None, success=True):
    result = subprocess.run(argv, cwd=cwd, capture_output=True)
    if success != (result.returncode == 0):
        raise RuntimeError(f"{argv} exited {result.returncode}\n" +
                           (result.stdout + result.stderr).decode(errors="replace"))
    return result


def main(args):
    cc = shutil.which(args.cc)
    if not cc:
        raise ValueError("Clang is required")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        source_dir = root / "edited Pascal"
        source_dir.mkdir()
        source = source_dir / "main.pas"
        long_destination = root / ("a" * 120) / ("b" * 120)
        long_destination.mkdir(parents=True)
        archive = long_destination / "application.zip"
        command = [sys.executable, HERE / "export.py", source, "-o", archive, "--cc", cc,
                   "--pascual", args.pascual.resolve()]
        provider = ["--crisplib", args.crisplib.resolve()]
        builds = []

        def replay(name, expected, use_provider=False):
            run(command + (provider if use_provider else []))
            dest = root / ("relocated " + name)
            with ZipFile(archive) as zipped:
                manifest = json.loads(zipped.read("manifest.json"))
                assert set(zipped.namelist()) == set(manifest["files"]) | set(manifest["emptyDirectories"]) | {"manifest.json"}
                for filename, record in manifest["files"].items():
                    data = zipped.read(filename)
                    assert len(data) == record["bytes"]
                    assert hashlib.sha256(data).hexdigest() == record["sha256"]
                assert zipped.read(manifest["entry"]) == source.read_bytes()
                assert ("crisplib/LICENSE" in zipped.namelist()) == use_provider
                assert {"Makefile", "runtime/LICENSE", "LICENSE.Brickwright"} <= set(zipped.namelist())
                assert not any(n.endswith((".o", ".a", "/app")) or n == "app" for n in zipped.namelist())
                zipped.extractall(dest)
            run(["make", "CC=" + cc], cwd=dest)
            result = run([dest / "app"], cwd=dest, success=expected is not None)
            if expected is None:
                assert b"Run-time error: Out of bounds" in result.stderr, result.stderr
            else:
                assert result.stdout == expected and not result.stderr, result
            builds.append({"name": name, "stdout": result.stdout.decode(), "exit": result.returncode,
                           "sourceSha256": manifest["files"][manifest["entry"]]["sha256"],
                           "generatedCBytes": (dest / "program.c").stat().st_size,
                           "generatedCSha256": manifest["files"]["program.c"]["sha256"],
                           "archiveBytes": archive.stat().st_size,
                           "executableBytes": (dest / "app").stat().st_size})
            return dest

        scoped = (FIXTURES / "scoped.pas").read_bytes()
        source.write_bytes(scoped)
        replay("product", b"Pascal 42\n")
        source.write_bytes(scoped.replace(b":= 7", b":= 8"))
        replay("edited-product", b"Pascal 48\n")

        crc = (FIXTURES / "checksum.pas").read_bytes()
        source.write_bytes(crc)
        replay("checksum", b"10673\n", True)
        source.write_bytes(crc.replace(b"123456789", b"123456788"))
        replay("edited-checksum", b"14736\n", True)
        saved = archive.read_bytes()
        run(command + provider)
        assert archive.read_bytes() == saved, "Repeated checksum export changed"

        # Open includes through the real lexer and preserve the complete source layout.
        (source_dir / "inc").mkdir()
        (source_dir / "inc" / "empty").mkdir()
        (source_dir / "inc" / "a.inc").write_bytes(b"{$I empty/../../more.inc}\r\n")
        (source_dir / "more.inc").write_bytes(b"const testValue = 'A'#0#$ff;\r\n")
        source.write_bytes(b"program Bytes;\r\n{$I inc/a.inc}\r\nbegin\r\n"
                           b"  writeln(CrispCRC16('')); writeln(CrispCRC16(testValue))\r\nend.\r\n")
        dest = replay("binary-and-empty", b"65535\n63729\n", True)
        assert (dest / "source/inc/empty").is_dir()
        for name in ("inc/a.inc", "more.inc"):
            assert (dest / "source" / name).read_bytes() == (source_dir / name).read_bytes()

        source.write_text("program Bounds; var a: array[1..2] of integer; i: integer;\n"
                          "begin i := 3; a[i] := 42; writeln(a[i]) end.\n")
        replay("bounds", None)
        good = archive.read_bytes()
        source.write_text("program Bad;\nbegin\n  writeln(missing)\nend.\n")
        result = run(command, success=False)
        assert b"Unknown identifier: MISSING" in result.stderr and b"row 3" in result.stderr, result.stderr
        assert good == archive.read_bytes()

        source.write_bytes((FIXTURES / "nested.pas").read_bytes())
        result = run(command, success=False)
        assert b"program.c:" in result.stderr and b"function definition is not allowed here" in result.stderr
        assert good == archive.read_bytes()

        source.write_bytes(crc)
        result = run(command, success=False)
        assert b"Unknown identifier: CRISPCRC16" in result.stderr
        assert good == archive.read_bytes()
        source.write_bytes(b"program Bad;\nbegin { unfinished\n")
        assert b"Unterminated comment" in run(command, success=False).stderr
        assert good == archive.read_bytes()
        source.write_bytes(b"program Bad;\n" + b" " * 256 + b"begin end.\n")
        assert b"main.pas:2: Pascual reads at most 255 bytes" in run(command, success=False).stderr
        assert good == archive.read_bytes()
        reference = json.loads((HERE / "native-reference.json").read_text())
        fields = ("name", "stdout", "sourceSha256", "generatedCBytes", "generatedCSha256")
        for local, prior in zip(builds, reference["samples"], strict=True):
            for field in fields:
                assert local[field] == prior[field], (local["name"], field, local[field], prior[field])
        print(json.dumps(builds, indent=2))
        print("Repeated ZIP identical. Five failed exports preserved the earlier archive.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pascual", type=Path, required=True)
    parser.add_argument("--crisplib", type=Path, required=True)
    parser.add_argument("--cc", default="clang")
    main(parser.parse_args())
