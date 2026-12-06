#!/usr/bin/env python3
"""Bootstrap Pascal-P5's compiler and interpreter from source for the ACK EM44 host."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile


P5_REVISION = "f730c1c03de861dfcf1a88c7b320268c3a456bcc"
ACK_REVISION = "734ac2999c30323dda7d699130ee4fa4abbd3ff5"
SOURCE_HASHES = {
    "pcom.pas": "d91b3509cadc65a926a09a4a6603a792f5a60bfbcc6496d6c3a20987342b7bc8",
    "pint.pas": "8f02d4c96c89c682e85e78fe9474578205766466b4d6056169e77e110eb36b3d",
    "mpb32.inc": "87ea33d2f6502377d5d62bb24f36df03ae673c229d4662262f9dd00f93380f15",
}
IMAGE_HASHES = {
    "pcom.em": "c3f25d4de80cfcc0f5b0923ca8ef0d2c5ce3dd7ff1b36b23e82a495bd12a2d46",
    "pint.em": "986e238924f27beb525e139e55c51f565a1262b9a7cf8f82b501d942b4c78370",
}


def verify_file(path, expected):
    data = path.read_bytes()
    actual = hashlib.sha256(data).hexdigest()
    if actual != expected:
        raise ValueError(f"{path}: expected SHA-256 {expected}, got {actual}")
    return {"bytes": len(data), "sha256": actual}


def machine_source(source, stem):
    # The pinned upstream files have only non-nested configuration blocks.
    # Select their standard 32-bit, non-self-hosted configuration directly.
    # A C preprocessor can misread Pascal quotes in compiler instruction tables.
    selected = True
    lines = []
    for line in (source / f"{stem}.pas").read_bytes().splitlines(keepends=True):
        directive = line.rstrip()
        if directive.startswith((b"#if ", b"#ifdef ", b"#ifndef ")):
            selected = directive in (b"#ifdef WRDSIZ32", b"#ifndef SELF_COMPILE")
        elif directive == b"#else":
            selected = not selected
        elif directive == b"#endif":
            selected = True
        elif selected:
            if directive == b'#include "mpb32.inc"':
                lines.append((source / "mpb32.inc").read_bytes())
            elif directive.startswith(b"#"):
                raise ValueError(f"Unsupported selected P5 directive: {directive!r}")
            else:
                lines.append(line)
    return b"".join(lines)


def archive_tools(work):
    notices = Path(__file__).resolve().parent / "notices"
    with zipfile.ZipFile(work / "pascal-p5-em44.zip", "w") as archive:
        for name in ("pcom.em", "pint.em", "build.json",
                     "notices/Pascal-P5.txt", "notices/ACK-Copyright.txt"):
            path = notices / Path(name).name if name.startswith("notices/") else work / name
            entry = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


def build(source, ackdir, output, *, ack_wasm=None, node="node", paged_definedness=False):
    hashes = IMAGE_HASHES.copy()
    if paged_definedness:
        from paged_definedness import PINT_SHA256, page_bitmap
        hashes["pint.em"] = PINT_SHA256
    if ackdir is not None:
        ackdir = ackdir.resolve()
        sdk = json.loads((ackdir / "SOURCE.json").read_text(encoding="utf-8"))
        if sdk["revision"] != ACK_REVISION:
            raise ValueError(f"Expected the ACK SDK from {ACK_REVISION}, got {sdk['revision']}")
    source = source.resolve() / "source"
    inputs = {name: verify_file(source / name, digest) for name, digest in SOURCE_HASHES.items()}

    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as temporary:
        work = Path(temporary)
        images = {}
        for stem in ("pcom", "pint"):
            pascal = f"{stem}.p"
            image = f"{stem}.em"
            # ACK's Pascal front end defaults to a maximum integer set element of 127.
            translated = machine_source(source, stem)
            if stem == "pint":
                # All three upstream error paths jump to the normal "program complete"
                # trailer and exit zero. Give the host a status independent of guest text.
                translated = translated.replace(b"goto 1\n", b"halt(1)\n")
                translated = translated.replace(b"label 1;\n", b"\n")
                translated = translated.replace(b"  1 : { abort run }\n", b"\n")
                if paged_definedness:
                    translated = page_bitmap(translated)
            (work / pascal).write_bytes(b"{$i255}\n" + translated)
            if ack_wasm is None:
                subprocess.run(
                    [ackdir / "bin/ack", "-mem44", "-o", image, pascal],
                    cwd=work, env={**os.environ, "ACKDIR": str(ackdir)}, check=True,
                )
            else:
                bootstrap = Path(__file__).resolve().parent / "bootstrap-wasm.mjs"
                subprocess.run([node, bootstrap, ack_wasm, pascal, image], cwd=work, check=True)
            images[image] = verify_file(work / image, hashes[image])

        receipt = {
            "schemaVersion": 1,
            "p5Revision": P5_REVISION,
            "ackRevision": ACK_REVISION,
            "p5WordBits": 32,
            "hostTarget": "em44",
            "sources": inputs,
            "images": images,
        }
        if paged_definedness:
            receipt["pintInitialization"] = "paged-definedness-v1"
        (work / "build.json").write_bytes((json.dumps(receipt, indent=2) + "\n").encode("utf-8"))
        archive_tools(work)
        output.mkdir(exist_ok=True)
        for name in (*images, "build.json", "pascal-p5-em44.zip"):
            (work / name).replace(output / name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help="pinned upstream Pascal-P5 source tree")
    parser.add_argument("--ackdir", required=True, type=Path, help="extracted ACK SDK containing bin/ack")
    parser.add_argument("--out", required=True, type=Path, help="output directory for EM images, receipt and archive with notices")
    parser.add_argument("--paged-definedness", action="store_true",
                        help="build the optional page-copy interpreter for startup qualification")
    args = parser.parse_args()
    try:
        build(args.source, args.ackdir, args.out.resolve(), paged_definedness=args.paged_definedness)
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"{parser.prog}: {error}\n")


if __name__ == "__main__":
    main()
