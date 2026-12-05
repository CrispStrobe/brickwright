#!/usr/bin/env python3
"""Export edited Pascal as a self-contained, rebuildable desktop C or browser Wasm application ZIP."""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
PASCUAL = "a99dc89fe39ad6949fa20fce614e2a48f7218001"
CRISPLIB = "35655fae4ed1acf40c93c156fbc273fdbf642821"
# These additions are applied in a temporary copy of the pinned compiler.
TRACE_PREFIX = "BW-PASCUAL-INPUT:"
TRACE = f"  writeln(StdErr, '{TRACE_PREFIX}', Filename);\n"
REGISTER_CRC = """  AddFunction(MakeFunction1('CRISPCRC16', PrimitiveTypes.PtInteger,
              MakeConstArg('TEXT', PrimitiveTypes.PtString)));
"""


def git_files(repo, revision, *paths):
    data = subprocess.check_output(["git", "-C", repo, "archive", revision, "--", *paths])
    with tarfile.open(fileobj=io.BytesIO(data)) as archive:
        return {member.name: (archive.extractfile(member).read(), member.mode)
                for member in archive if member.isfile()}


def replace_once(path, anchor, replacement):
    source = path.read_text()
    if source.count(anchor) != 1:
        raise ValueError(f"Unexpected pinned compiler source in {path.name}")
    path.write_text(source.replace(anchor, replacement))


def prepare(work, pascual, cc, crisplib):
    tool = work / "pascual"
    for name, (data, mode) in git_files(pascual, PASCUAL, "Makefile", "LICENSE", "compiler", "runtime").items():
        file = tool / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(data)
        file.chmod(mode & 0o777)
    lexer = tool / "compiler/lexer.inc.pas"
    replace_once(lexer, "  Lexer.Input.Name := Filename;", TRACE + "  Lexer.Input.Name := Filename;")
    replace_once(lexer, "(Lexer.Line[1] = ' ') do", "(Lexer.Line[1] in [' ', #9, #13]) do")
    replace_once(lexer, "      Comment := Comment + ' ';", """      if Eof(Lexer.Input.Src) then CompileError('Unterminated comment');
      Comment := Comment + ' ';""")
    if crisplib:
        replace_once(tool / "compiler/globals.inc.pas", "  RegisterGlobals_Strings;",
                     REGISTER_CRC + "  RegisterGlobals_Strings;")
    subprocess.run(["make", "CC=" + cc, "CFLAGS=-Os -std=gnu11"], cwd=tool, check=True)
    return tool


def translate(compiler, root, entry, destination):
    # Pascual reports the files its own lexer opens, including nested directives.
    # Names are relative to the entry point's directory, just as in the editor draft.
    argument = "./" + entry
    if len(os.fsencode(argument)) > 255:
        raise ValueError("Pascual input names are limited to 255 bytes")
    # Keep the OS output path out of the guest compiler's 255-byte Pascal strings.
    with destination.open("wb") as generated:
        result = subprocess.run([compiler, argument, "-o", "-"], cwd=root,
                                stdout=generated, stderr=subprocess.PIPE, timeout=60)
    prefix = TRACE_PREFIX.encode()
    names = set()
    for line in result.stderr.splitlines(keepends=True):
        if line.startswith(prefix):
            names.add(os.fsdecode(line[len(prefix):].rstrip(b"\n")))
        else:
            sys.stderr.buffer.write(line)
    result.check_returncode()
    if "./" + entry not in names:
        raise ValueError("Pascual did not report its entry source")
    return names


def read_source(path, name):
    data = path.read_bytes()
    for number, line in enumerate(data.split(b"\n"), 1):
        line = line.removesuffix(b"\r")
        if len(line) > 255:
            raise ValueError(f"{name}:{number}: Pascual reads at most 255 bytes per source line")
        if b"\r" in line:
            raise ValueError(f"{name}:{number}: use LF or CRLF source line endings")
    return data


def stage_sources(compiler, source, project, work):
    read_source(source, source.name)
    first = work / "first.c"
    names = translate(compiler, source.parent, source.name, first)
    source_root = project / "source"
    for name in sorted(names):
        path = Path(name)
        if path.is_absolute():
            raise ValueError(f"Export needs relative include paths: {name}")
        # Keep original relative layout; an archive may be extracted anywhere.
        original = source.parent / path
        normalized = Path(os.path.normpath(path))
        if not original.resolve().is_relative_to(source.parent.resolve()) or ".." in normalized.parts:
            raise ValueError(f"Include is outside the Pascal source directory: {name}")
        # Recreate directories traversed by a relative include, even if a later
        # parent component backs out of a directory containing no source files.
        directory = source_root
        for part in path.parts[:-1]:
            directory = directory.parent if part == ".." else directory / part
            if not directory.is_relative_to(source_root):
                raise ValueError(f"Include leaves the Pascal source directory: {name}")
            directory.mkdir(parents=True, exist_ok=True)
        target = source_root / normalized
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(read_source(original, name))
    second = project / "program.c"
    if translate(compiler, source_root, source.name, second) != names or first.read_bytes() != second.read_bytes():
        raise ValueError("Exported Pascal inputs did not reproduce the generated C")


def add_provider(repo, project):
    provider = project / "crisplib"
    files = {"c/core/crc16.c": "crc16.c", "include/crisp/types.h": "include/crisp/types.h",
             "include/crisp/crc16.h": "include/crisp/crc16.h", "LICENSE": "LICENSE"}
    upstream = git_files(repo, CRISPLIB, *files)
    for name, dest in files.items():
        target = provider / dest
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(upstream[name][0])
    for name in ("adapter.c", "adapter.h"):
        shutil.copyfile(HERE / "crc16" / name, provider / name)


def package(project, output, manifest, work):
    files = {file.relative_to(project).as_posix(): file.read_bytes()
             for file in sorted(project.rglob("*")) if file.is_file()}
    manifest["files"] = {name: {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
                         for name, data in files.items()}
    empty_dirs = [directory.relative_to(project).as_posix() + "/" for directory in sorted(project.rglob("*"))
                  if directory.is_dir() and not any(directory.iterdir())]
    manifest["emptyDirectories"] = empty_dirs
    files["manifest.json"] = (json.dumps(manifest, indent=2, sort_keys=True) + "\n").encode()
    archive = work / "export.zip"
    with ZipFile(archive, "w") as zipped:
        for name in empty_dirs:
            directory = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            directory.create_system = 3
            directory.external_attr = (0o40755 << 16) | 0x10
            zipped.writestr(directory, b"")
        for name, data in sorted(files.items()):
            info = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            zipped.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    archive.replace(output)


def adapt_wasm_numbers(number):
    # The pinned runtime uses LP64 longs for decimal conversion. wasm32 uses ILP32.
    replace_once(number, '  unsigned long mag = neg ? -(long)num : num;',
                 '  uint64_t mag = neg ? -(int64_t)num : num;')
    replace_once(number, "const unsigned long kMaxMantissa = ~9ul / 10;",
                 "const uint64_t kMaxMantissa = (UINT64_MAX - 9) / 10;")
    for name, value in (("mantissa", "0"), ("mantissa", "num"), ("rounder", "1"),
                        ("rem", "mantissa % rounder"), ("divisor", "1000000000000000ul")):
        replace_once(number, f"unsigned long {name} = {value};", f"uint64_t {name} = {value};")


def build_browser(project, emcc):
    adapt_wasm_numbers(project / "runtime/number.c")
    (project / "browser").mkdir()
    for name in ("build.py", "host.html"):
        shutil.copyfile(HERE / "browser" / name, project / "browser" / name)
    shutil.copyfile(HERE / "browser/README.export.txt", project / "README.txt")
    receipt = subprocess.check_output([sys.executable, project / "browser/build.py", "--emcc", emcc], text=True)
    return json.loads(receipt)


def export(source, output, pascual, crisplib, cc, profile="desktop-c", emcc="emcc"):
    source = source.absolute()
    output = output.absolute()
    if output.suffix.lower() != ".zip" or output == source:
        raise ValueError("Choose a separate .zip destination")
    compiler = shutil.which(cc)
    if not compiler:
        raise ValueError(f"C compiler not found: {cc}")
    version = subprocess.check_output([compiler, "--version"], text=True).splitlines()[0]
    if "clang" not in version.lower():
        raise ValueError("This export profile requires Clang")
    target = subprocess.check_output([compiler, "-dumpmachine"], text=True).strip()
    with tempfile.TemporaryDirectory(dir=output.parent) as temporary:
        work = Path(temporary)
        tool = prepare(work, pascual, compiler, crisplib)
        project = work / "export"
        project.mkdir()
        stage_sources(tool / "dist/pascual", source, project, work)
        runtime = project / "runtime"
        runtime.mkdir()
        for file in (tool / "runtime").iterdir():
            if file.suffix in (".c", ".h"):
                shutil.copyfile(file, runtime / file.name)
        shutil.copyfile(tool / "LICENSE", runtime / "LICENSE")
        shutil.copyfile(HERE / "Makefile.export", project / "Makefile")
        shutil.copyfile(HERE / "README.export.txt", project / "README.txt")
        shutil.copyfile(HERE.parents[2] / "LICENSE", project / "LICENSE.Brickwright")
        if crisplib:
            add_provider(crisplib, project)
        manifest = {"format": "brickwright-pascual-c-v1", "entry": "source/" + source.name,
                    "generated": "program.c", "pascualRevision": PASCUAL,
                    "compilerAdapterSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                    "crisplibRevision": CRISPLIB if crisplib else None, "cc": version, "target": target,
                    "build": "make CC=clang", "run": "./app"}
        if profile == "browser-wasm":
            manifest.update(build_browser(project, emcc), format="brickwright-pascual-browser-wasm-v1",
                            compilerHost=target, target="wasm32-emscripten", build="python3 browser/build.py",
                            run="Open app.html in Chromium", module="app.wasm")
        else:
            subprocess.run(["make", "CC=" + compiler], cwd=project, check=True)
            subprocess.run(["make", "clean"], cwd=project, check=True)
        package(project, output, manifest, work)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("-o", "--output", required=True, type=Path)
    parser.add_argument("--pascual", required=True, type=Path, help="Pascual Git checkout containing the pinned commit")
    parser.add_argument("--crisplib", type=Path, help="CrispLib Git checkout to enable the CrispCRC16 function")
    parser.add_argument("--cc", default="clang", help="Clang executable")
    parser.add_argument("--target", choices=("desktop-c", "browser-wasm"), default="desktop-c")
    parser.add_argument("--emcc", default="emcc", help="Application compiler for browser-wasm")
    args = parser.parse_args()
    try:
        export(args.source, args.output, args.pascual, args.crisplib, args.cc, args.target, args.emcc)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        sys.exit(str(error))
    print(f"Exported {args.output}")


if __name__ == "__main__":
    main()
