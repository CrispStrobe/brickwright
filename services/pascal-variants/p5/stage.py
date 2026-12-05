#!/usr/bin/env python3
"""Stage the verified Pascal-P5 tools and the exact ACK browser interpreter."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import time
from urllib.request import urlopen
from zipfile import ZipFile

from build import ACK_REVISION, IMAGE_HASHES, P5_REVISION, SOURCE_HASHES, build, verify_file

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
P5_ZIP = "ae1ace5b6e7244d1be4661a0f503f0d721bf2fc4337e870bc52abc63e45654d9"
ACK_ZIP = "b51baf6255c9ad109d5eb6b17d78609347e2296557c4e1c127880a7b95794ca8"
ACK_MANIFEST = "8d7d6d85248aabce3f09459a83b9760f589b1c51122d2d69ffe512b111026ee4"
P5_RECEIPT = "c7ec4a84778720fa2ce0b60d6a3ca2be39d3fabb578b0db9dfb301d9a203c910"
ACK_RUNTIME = ("em.mjs", "em-worker.mjs", "em-runtime.mjs", "cpm-runtime.mjs",
               "cpm.mjs", "stage-em-int.mjs", "stage-em-int.wasm")
P5_NOTICES = ("notices/Pascal-P5.txt", "notices/ACK-Copyright.txt")
ADAPTERS = ("worker.mjs",)


def obtain(path, expected, url):
    if path.is_file():
        verify_file(path, expected)
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        download = Path(tmp) / "download"
        for attempt in range(3):
            try:
                with urlopen(url, timeout=60) as response, download.open("wb") as dest:
                    shutil.copyfileobj(response, dest)
                break
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(2 ** attempt)
        verify_file(download, expected)
        download.replace(path)
    return path


def ack_members(manifest_bytes):
    if hashlib.sha256(manifest_bytes).hexdigest() != ACK_MANIFEST:
        raise ValueError("Incorrect pinned ACK manifest")
    manifest = json.loads(manifest_bytes)
    if manifest["source"]["revision"] != ACK_REVISION:
        raise ValueError("Incorrect ACK source revision")
    inventory = {entry["path"]: entry["sha256"] for entry in manifest["files"]}
    notices = [name for name in inventory if name.lower().endswith(".txt") and
               any(term in name.lower() for term in ("copyright", "license", "notice", "copying"))]
    return {name: inventory[name] for name in (*ACK_RUNTIME, *notices)}


def check(destination):
    if destination.is_symlink():
        raise ValueError(f"Unexpected linked P5 directory: {destination}")
    expected = {**IMAGE_HASHES, "build.json": P5_RECEIPT, "ack/manifest.json": ACK_MANIFEST}
    for name, digest in ack_members((destination / "ack/manifest.json").read_bytes()).items():
        expected[f"ack/{name}"] = digest
    for name in (*P5_NOTICES, *ADAPTERS):
        expected[name] = hashlib.sha256((HERE / name).read_bytes()).hexdigest()
    paths = list(destination.rglob("*"))
    if any(path.is_symlink() for path in paths):
        raise ValueError("Unexpected link in P5 package")
    if {p.relative_to(destination).as_posix() for p in paths if not p.is_dir()} != set(expected):
        raise ValueError("P5 package inventory has changed")
    for name, digest in expected.items():
        verify_file(destination / name, digest)


def stage(args):
    cache = args.cache.resolve()
    cache.mkdir(parents=True, exist_ok=True)
    ack_zip = args.ack_zip or obtain(cache / f"ack-{ACK_ZIP}.zip", ACK_ZIP,
        f"https://github.com/CrispStrobe/ack/releases/download/brickwright-wasm-{ACK_REVISION}/ack-wasm.zip")
    verify_file(ack_zip, ACK_ZIP)
    p5_zip = args.p5_zip or cache / f"p5-{P5_ZIP}.zip"
    if not p5_zip.exists() and args.p5_zip is None:
        source = args.source or cache / P5_REVISION
        if args.source is None:
            for name, digest in SOURCE_HASHES.items():
                obtain(source / "source" / name, digest,
                       f"https://raw.githubusercontent.com/samiam95124/Pascal-P5/{P5_REVISION}/source/{name}")
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            work = Path(tmp)
            host = work / "host"
            with ZipFile(ack_zip) as archive:
                archive.extractall(host)
            build(source, None, work / "images", ack_wasm=host, node=args.node)
            product = work / "images/pascal-p5-em44.zip"
            verify_file(product, P5_ZIP)
            product.replace(p5_zip)
    verify_file(p5_zip, P5_ZIP)
    destination = args.destination.resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        candidate = Path(tmp) / "pascal-p5"
        with ZipFile(p5_zip) as archive:
            archive.extractall(candidate)
        for name in ADAPTERS:
            shutil.copyfile(HERE / name, candidate / name)
        with ZipFile(ack_zip) as archive:
            manifest = archive.read("manifest.json")
            (candidate / "ack").mkdir()
            (candidate / "ack/manifest.json").write_bytes(manifest)
            for name in ack_members(manifest):
                (candidate / "ack" / name).write_bytes(archive.read(name))
        check(candidate)
        # integrate owns this generated package directory. Preserve unrelated
        # contents if present. Replace known generated files atomically so a
        # refreshed adapter or interrupted build can be staged again.
        if args.destination.is_symlink():
            raise ValueError(f"Refusing linked destination: {args.destination}")
        if not destination.exists():
            try:
                candidate.rename(destination)
                return
            except OSError:
                if not destination.is_dir():
                    raise
        paths = list(destination.rglob("*"))
        if any(p.is_symlink() or not (candidate / p.relative_to(destination)).exists() for p in paths):
            raise ValueError(f"Unexpected files or links in {destination}")
        for file in candidate.rglob("*"):
            if file.is_file():
                target = destination / file.relative_to(candidate)
                target.parent.mkdir(parents=True, exist_ok=True)
                os.replace(file, target)
        check(destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destination", type=Path, default=ROOT / "packages/scratch-gui/static/pascal-p5")
    parser.add_argument("--cache", type=Path, default=ROOT / ".build/pascal-p5")
    parser.add_argument("--source", type=Path, help="pinned upstream P5 checkout for the portable bootstrap")
    parser.add_argument("--ack-zip", type=Path)
    parser.add_argument("--p5-zip", type=Path)
    parser.add_argument("--node", default="node")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.check:
        check(args.destination)
    else:
        stage(args)
    print(f"Verified Pascal-P5 and ACK Stage assets at {args.destination}")


if __name__ == "__main__":
    main()
