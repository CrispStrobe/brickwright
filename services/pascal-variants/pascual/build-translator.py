#!/usr/bin/env python3
"""Build a standalone offline Pascual-to-C editor and desktop project exporter."""

import argparse
import base64
import hashlib
import html
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from export import HERE, PASCUAL, CRISPLIB, adapt_wasm_numbers, add_provider, prepare


def encoded(data):
    return base64.b64encode(data).decode("ascii")


def build(args, work):
    cc = shutil.which(args.cc)
    emcc = shutil.which(args.emcc)
    if not cc or "clang" not in subprocess.check_output([cc, "--version"], text=True).lower() or not emcc:
        raise ValueError("Install native Clang and Emscripten")
    tool = prepare(work, args.pascual, cc, args.crisplib)
    runtime = tool / "runtime"
    # Native stage one incorporates the same lexer and provider as the CLI.
    # Translate that compiler to C, then cross-compile the compiler itself.
    generated = work / "translator.c"
    with generated.open("wb") as stream:
        subprocess.run([tool / "dist/pascual", "compiler.pas", "-o", "-"],
                       cwd=tool / "compiler", stdout=stream, check=True)
    project = work / "project"
    project.mkdir()
    add_provider(args.crisplib, project)
    destination = project / "runtime"
    destination.mkdir()
    for file in sorted(runtime.iterdir()):
        if file.suffix in (".c", ".h"):
            shutil.copyfile(file, destination / file.name)
    shutil.copyfile(tool / "LICENSE", destination / "LICENSE")
    shutil.copyfile(HERE.parents[2] / "LICENSE", project / "LICENSE.Brickwright")
    shutil.copyfile(HERE / "Makefile.export", project / "Makefile")
    shutil.copyfile(HERE / "compiler/README.export.txt", project / "README.txt")
    # The template keeps the native runtime. Only the compiler runs on wasm32.
    adapt_wasm_numbers(runtime / "number.c")
    script = work / "compiler.js"
    # The generated parser passes 256-byte Pascal strings and records by value.
    # Stack checks also turn excess nesting into a reported worker error.
    # Untyped Pascal var parameters and absolute pointer aliases share storage.
    subprocess.run([emcc, "-O1", "-fno-strict-aliasing", "-std=gnu11", "-iquote", runtime, generated, *sorted(runtime.glob("*.c")),
                    "-lm", "-sMODULARIZE", "-sEXPORT_NAME=createTranslator", "-sENVIRONMENT=worker",
                    "-sINVOKE_RUN=0", "-sEXPORTED_RUNTIME_METHODS=callMain,FS", "-sALLOW_MEMORY_GROWTH=1",
                    "-sSTACK_SIZE=1048576", "-sSTACK_OVERFLOW_CHECK=2",
                    "-sEXIT_RUNTIME=1", "-o", script], check=True)
    wasm = script.with_suffix(".wasm").read_bytes()
    seed = {f.relative_to(project).as_posix(): encoded(f.read_bytes())
            for f in sorted(project.rglob("*")) if f.is_file()}
    identity = {"pascualRevision": PASCUAL, "crisplibRevision": CRISPLIB,
                "compilerWasmSha256": hashlib.sha256(wasm).hexdigest(),
                "emcc": subprocess.check_output([emcc, "--version"], text=True).splitlines()[0]}
    packages = HERE.parents[2] / "node_modules"
    sdk = Path(emcc).resolve().parent
    notice_files = [project / "LICENSE.Brickwright", destination / "LICENSE", project / "crisplib/LICENSE",
                    sdk / "LICENSE", sdk / "AUTHORS", sdk / "system/lib/libc/musl/COPYRIGHT",
                    sdk / "system/lib/compiler-rt/LICENSE.TXT", sdk / "system/lib/llvm-libc/LICENSE.TXT"]
    notice_files.extend(packages / p for p in ("pako/LICENSE", "lie/license.md", "immediate/LICENSE.txt",
                                               "setimmediate/LICENSE.txt"))
    notices = [f"{p.parent.name}/{p.name}\n{p.read_text()}" for p in notice_files]
    notices.append("JSZip, MIT option\n" + (packages / "jszip/LICENSE.markdown").read_text().split("GPL version 3")[0])
    zlib = (packages / "pako/lib/zlib/deflate.js").read_text().split("\n\n")[1]
    notices.append("pako zlib port\n" + zlib)
    fields = {"@@COMPILER_JS@@": encoded(script.read_bytes()), "@@WASM@@": encoded(wasm),
              "@@JSZIP@@": encoded((packages / "jszip/dist/jszip.min.js").read_bytes()),
              "@@RUNTIME@@": json.dumps(seed), "@@IDENTITY@@": json.dumps(identity),
              "@@EXAMPLE@@": html.escape((HERE / "fixtures/checksum.pas").read_text()),
              "@@WORKER@@": (HERE / "compiler/worker.js").read_text(),
              "@@NOTICES@@": html.escape("\n\n".join(notices))}
    bundle = (HERE / "compiler/editor.html").read_text()
    for marker, value in fields.items():
        bundle = bundle.replace(marker, value)
    output = work / "compiler.html"
    output.write_text(bundle)
    if args.output.suffix.lower() == ".zip":
        archive = work / "editor.zip"
        with ZipFile(archive, "w") as zipped:
            for name, file in (("compiler.html", output), ("checksum.pas", HERE / "fixtures/checksum.pas"),
                               ("README.txt", HERE / "compiler/README.portable.txt")):
                entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                zipped.writestr(entry, file.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
        output = archive
    output.replace(args.output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pascual", required=True, type=Path)
    parser.add_argument("--crisplib", required=True, type=Path)
    parser.add_argument("--cc", default="clang")
    parser.add_argument("--emcc", default="emcc")
    parser.add_argument("-o", "--output", required=True, type=Path)
    arguments = parser.parse_args()
    if arguments.output.suffix.lower() not in (".html", ".zip"):
        parser.error("Choose a .html page or .zip archive")
    with tempfile.TemporaryDirectory(dir=arguments.output.resolve().parent) as directory:
        build(arguments, Path(directory))
