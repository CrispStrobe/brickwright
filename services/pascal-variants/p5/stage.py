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
BOOTSTRAP_ZIP = "b51baf6255c9ad109d5eb6b17d78609347e2296557c4e1c127880a7b95794ca8"
HOST_LOCK = json.loads((HERE / "ack-host.lock.json").read_text(encoding="utf-8"))
P5_RECEIPT = "c7ec4a84778720fa2ce0b60d6a3ca2be39d3fabb578b0db9dfb301d9a203c910"
ACK_RUNTIME = ("em.mjs", "em-worker.mjs", "em-runtime.mjs", "cpm-runtime.mjs",
               "cpm.mjs", "stage-em-int.mjs", "stage-em-int.wasm")
P5_NOTICES = ("notices/Pascal-P5.txt", "notices/ACK-Copyright.txt")
ADAPTERS = ("worker.mjs", "ack-host.lock.json")


def unlinked(path):
    if path.is_symlink():
        raise ValueError(f"Unexpected link in P5 package inputs: {path}")
    return path


def cache_archive(source, target, digest):
    # A supplied offline archive must remain available after a fresh vendor or
    # integration. Verify the copy before publication, even if the source
    # changes while it is being read.
    verify_file(unlinked(source), digest)
    if unlinked(target).is_file():
        verify_file(target, digest)
        return target
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        copy = Path(tmp) / "archive"
        shutil.copyfile(source, copy)
        verify_file(copy, digest)
        copy.replace(target)
    return target


def obtain(path, expected, url):
    if unlinked(path).is_file():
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


def ack_archive(cache, revision, digest, supplied):
    target = cache / f"ack-{digest}.zip"
    if supplied:
        return cache_archive(supplied, target, digest)
    return obtain(target, digest,
                  f"https://github.com/CrispStrobe/ack/releases/download/brickwright-wasm-{revision}/ack-wasm.zip")


def ack_members(manifest_bytes):
    if hashlib.sha256(manifest_bytes).hexdigest() != HOST_LOCK["manifestSha256"]:
        raise ValueError("Incorrect pinned ACK manifest")
    manifest = json.loads(manifest_bytes)
    if type(HOST_LOCK["liveStdout"]) is not bool:
        raise ValueError("Expected a boolean liveStdout capability in the ACK host lock")
    if manifest["source"]["dirty"] is not False:
        raise ValueError("Expected an ACK host built from a clean source tree")
    if manifest["source"]["revision"] != HOST_LOCK["revision"]:
        raise ValueError("Incorrect ACK source revision")
    inventory = {entry["path"]: entry["sha256"] for entry in manifest["files"]}
    notices = [name for name in inventory if name.lower().endswith(".txt") and
               any(term in name.lower() for term in ("copyright", "license", "notice", "copying"))]
    return {name: inventory[name] for name in (*ACK_RUNTIME, *notices)}


def package_id():
    # The P5 archive fixes the guest images and notices. The adapter and its
    # lock fix the browser loader, full ACK archive and manifest together.
    digest = hashlib.sha256(bytes.fromhex(P5_ZIP))
    for name in ADAPTERS:
        digest.update(hashlib.sha256(unlinked(HERE / name).read_bytes()).digest())
    return digest.hexdigest()


def check(destination):
    if destination.is_symlink():
        raise ValueError(f"Unexpected linked P5 directory: {destination}")
    paths = list(destination.rglob("*"))
    if any(path.is_symlink() or not (path.is_dir() or path.is_file()) for path in paths):
        raise ValueError("Unexpected link or special file in P5 package")
    expected = {**IMAGE_HASHES, "build.json": P5_RECEIPT, "ack/manifest.json": HOST_LOCK["manifestSha256"]}
    for name, digest in ack_members((destination / "ack/manifest.json").read_bytes()).items():
        expected[f"ack/{name}"] = digest
    unlinked(HERE / "notices")
    for name in (*P5_NOTICES, *ADAPTERS):
        expected[name] = hashlib.sha256(unlinked(HERE / name).read_bytes()).hexdigest()
    expected["package-id.txt"] = hashlib.sha256((package_id() + "\n").encode("ascii")).hexdigest()
    if {p.relative_to(destination).as_posix() for p in paths if not p.is_dir()} != set(expected):
        raise ValueError("P5 package inventory has changed")
    for name, digest in expected.items():
        verify_file(destination / name, digest)


def check_emitted(destination):
    root = unlinked(destination)
    if {item.name for item in root.iterdir()} != {package_id()}:
        raise ValueError("Expected exactly the locked P5 package directory in Webpack output")
    check(root / package_id())


def stage(args):
    destination = unlinked(args.destination).resolve()
    # Avoid any network or cache requirement for an already integrated tree.
    # Explicit inputs always take the verification path.
    if destination.is_dir() and not (args.ack_zip or args.bootstrap_zip or args.p5_zip or args.source):
        try:
            check(destination)
            return
        except (FileNotFoundError, ValueError):
            pass
    cache = unlinked(args.cache).resolve()
    cache.mkdir(parents=True, exist_ok=True)
    # Validate an explicitly supplied compiler even if the P5 images are cached.
    if args.bootstrap_zip:
        ack_archive(cache, ACK_REVISION, BOOTSTRAP_ZIP, args.bootstrap_zip)
    host_zip = ack_archive(cache, HOST_LOCK["revision"], HOST_LOCK["archiveSha256"], args.ack_zip)
    p5_zip = unlinked(cache / f"p5-{P5_ZIP}.zip")
    if args.p5_zip:
        cache_archive(args.p5_zip, p5_zip, P5_ZIP)
    if args.source or not p5_zip.exists():
        source = unlinked(args.source or cache / P5_REVISION)
        source_dir = unlinked(source / "source")
        for name, digest in SOURCE_HASHES.items():
            path = unlinked(source_dir / name)
            if args.source:
                verify_file(path, digest)
            else:
                obtain(path, digest,
                       f"https://raw.githubusercontent.com/samiam95124/Pascal-P5/{P5_REVISION}/source/{name}")
    if not p5_zip.exists():
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            work = Path(tmp)
            host = work / "host"
            with ZipFile(ack_archive(cache, ACK_REVISION, BOOTSTRAP_ZIP, None)) as archive:
                archive.extractall(host)
            build(source, None, work / "images", ack_wasm=host, node=args.node)
            product = work / "images/pascal-p5-em44.zip"
            verify_file(product, P5_ZIP)
            product.replace(p5_zip)
    verify_file(p5_zip, P5_ZIP)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        candidate = Path(tmp) / "pascal-p5"
        with ZipFile(p5_zip) as archive:
            archive.extractall(candidate)
        for name in ADAPTERS:
            shutil.copyfile(HERE / name, candidate / name)
        (candidate / "package-id.txt").write_bytes((package_id() + "\n").encode("ascii"))
        with ZipFile(host_zip) as archive:
            manifest = archive.read("manifest.json")
            (candidate / "ack").mkdir()
            (candidate / "ack/manifest.json").write_bytes(manifest)
            for name in ack_members(manifest):
                (candidate / "ack" / name).write_bytes(archive.read(name))
        check(candidate)
        # integrate owns this generated package directory. Preserve unrelated
        # contents if present. Replace known generated files atomically so a
        # refreshed adapter or interrupted build can be staged again.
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
    parser.add_argument("--ack-zip", type=Path, help="offline copy of the locked browser host archive")
    parser.add_argument("--bootstrap-zip", type=Path, help="offline copy of the ACK compiler for rebuilding P5")
    parser.add_argument("--p5-zip", type=Path)
    parser.add_argument("--node", default="node")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--emitted", action="store_true", help="verify the versioned Webpack output directory")
    args = parser.parse_args()
    if args.emitted:
        if not args.check:
            parser.error("--emitted requires --check")
        check_emitted(args.destination)
    elif args.check:
        check(args.destination)
    else:
        stage(args)
    print(f"Verified Pascal-P5 and ACK Stage assets at {args.destination}")


if __name__ == "__main__":
    main()
