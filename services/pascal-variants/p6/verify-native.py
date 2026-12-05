#!/usr/bin/env python3
"""Replay the pinned Pascaline compiler, intermediate interpreter and C machine."""
import argparse
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

REVISION = "8dff319af35c2a4c54a7c275ba89d36985ae2c22"
CELL = "hosts/linux/x86/bit64/glibc2.29/bin"
SUBMODULES = {
    "amitk": "afb982d7c0313faabd5123dd1f49492e755739f8",
    "p5": "f730c1c03de861dfcf1a88c7b320268c3a456bcc",
}
HERE = Path(__file__).resolve().parent


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def identity(data):
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def invoke(argv, cwd, stdin="", check=True):
    result = subprocess.run(argv, cwd=cwd, input=stdin, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, text=True, timeout=120)
    if check:
        require(result.returncode == 0, f"{argv} exited {result.returncode}\n{result.stdout}")
    return result.stdout


def rebuild_pascal_tools(repo, work):
    """Run the pinned project's AMD64 build driver inside a fresh source snapshot."""
    root = work / "bootstrap"
    root.mkdir()
    cell = "hosts/linux/x86/bit64/glibc2.38"
    commands = ["pc", "pcom", "pgen", "pgen_amd64"]
    paths = ["source", "libs", "bin/pc.ins", cell + "/libs"]
    paths.extend(f"{cell}/bin/{name}" for name in commands)
    # An independent index/worktree lets a partial clone fetch just these
    # paths and leaves even a dirty upstream checkout alone.
    git_env = {**os.environ, "GIT_INDEX_FILE": str(work / "bootstrap.index")}
    subprocess.run(["git", "-C", repo, "--work-tree=" + str(root), "-c", "core.sparseCheckout=false",
                    "-c", "core.autocrlf=false", "restore", "--source=" + REVISION, "--worktree",
                    "--", *paths], env=git_env, check=True)
    shutil.copytree(root / cell / "libs", root / "libs", dirs_exist_ok=True)
    seeds = {}
    for name in commands:
        seed = root / cell / "bin" / name
        seeds[name] = identity(seed.read_bytes())
        shutil.copy2(seed, root / "bin" / name)

    env = {**os.environ, "PASCALP6": str(root), "PATH": str(root / "bin") + os.pathsep + os.environ["PATH"]}
    built = {}
    for name in ("pcom", "pint"):
        build = "build-" + name
        (root / build).mkdir()
        result = subprocess.run([root / "bin/pc", "source/" + name, "-bp=" + build, "-pgen", "-r"],
                                cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                text=True, timeout=300)
        binary = root / build / name
        require(result.returncode == 0 and binary.is_file() and binary.stat().st_size, result.stdout)
        shutil.copy2(binary, work / name)
        built[name] = identity(binary.read_bytes())
    tree_paths = ["source", "libs", cell + "/libs", "bin/pc.ins"]
    objects = {path: subprocess.check_output(["git", "-C", repo, "rev-parse", REVISION + ":" + path],
                                              text=True).strip() for path in tree_paths}
    return {"hostCell": cell, "hostSeeds": seeds, "buildInputs": objects, "rebuiltTools": built}


def build_tools(repo, work, rebuild):
    def git(*args):
        return subprocess.check_output(["git", "-C", str(repo), *args])

    for path, expected in SUBMODULES.items():
        entry = git("ls-tree", REVISION, path).decode().split()
        require(entry[:3] == ["160000", "commit", expected], f"Unexpected {path} gitlink")
    # Read the precise Git objects even in a dirty checkout. Neither submodule is
    # checked out or modified by this configuration.
    if rebuild:
        provenance = rebuild_pascal_tools(repo, work)
    else:
        seeds = {}
        for name in ("pcom", "pint"):
            data = git("show", f"{REVISION}:{CELL}/{name}")
            (work / name).write_bytes(data)
            (work / name).chmod(0o700)
            seeds[name] = identity(data)
        provenance = {"hostSeeds": seeds, "hostCell": CELL}
    source = git("show", f"{REVISION}:source/cmach/cmach.c")
    header = git("show", f"{REVISION}:source/cmach/mpb64.inc")
    # MAXDEF is a count in the C translation. The upstream Pascal array's
    # inclusive upper bound would write one byte past the end in C.
    before = b"for (sdi = 0; sdi <= MAXDEF; sdi++)"
    after = b"for (sdi = 0; sdi < MAXDEF; sdi++)"
    require(source.count(before) == 1, "Unexpected cmach initialization")
    patched = source.replace(before, after)
    (work / "cmach.c").write_bytes(patched)
    (work / "mpb64.inc").write_bytes(header)
    flags = ["-O2", "-DWRDSIZ64"]
    invoke(["gcc", *flags, "cmach.c", "-lm", "-o", "cmach"], work)
    return {"revision": REVISION, "gitlinks": SUBMODULES, **provenance, "machineSource": identity(source), "machineInput": identity(patched),
            "machineParameters": identity(header), "machineFlags": flags,
            "machineExecutable": identity((work / "cmach").read_bytes()),
            "cc": invoke(["gcc", "--version"], work).splitlines()[0]}


def compile_unit(tools, cwd, name, expected_error=None):
    filename = name + ".pas"
    target = cwd / (name + ".p6")
    target.unlink(missing_ok=True)
    listing = invoke([tools / "pcom", filename, target.name], cwd, check=expected_error is None)
    counts = re.findall(r"^Errors in program: (\d+)\s*$", listing, re.MULTILINE)
    require(len(counts) == 1, listing)
    if expected_error:
        line, number, message = expected_error
        pattern = rf"^\s*{line}\s+\*{{4}}\s+{number}\s+{re.escape(message)}\s*$"
        require(int(counts[0]) > 0 and re.search(pattern, listing, re.MULTILINE), listing)
        target.unlink(missing_ok=True)
        return {"filename": filename, "line": line, "diagnostic": message,
                "number": number, "errors": int(counts[0])}
    require(counts == ["0"] and target.is_file(), listing)
    return target.read_bytes()


def check_output(tools, cwd, code, expected, stdin):
    pcode = cwd / "program.p6"
    deck = cwd / "program.p6o"
    pcode.write_bytes(code)
    assembly = invoke([tools / "pint", pcode.name, deck.name, "--machdeck"], cwd)
    require("***" not in assembly and deck.stat().st_size > 0, assembly)
    for command in ([tools / "pint", pcode.name, "aux"], [tools / "cmach", deck.name]):
        transcript = invoke(command, cwd, stdin)
        require(transcript.endswith("Running program\n\n" + expected + "\nprogram complete\n"), transcript)
    return {"stdin": stdin, "stdout": expected, "machineDeck": identity(deck.read_bytes())}


def positive_case(tools, root, case, sources, expected, stdin=""):
    cwd = root / case
    cwd.mkdir()
    records = []
    units = []
    for name, source in sources.items():
        (cwd / (name + ".pas")).write_text(source, encoding="ascii")
    for name, source in sources.items():
        code = compile_unit(tools, cwd, name)
        # pcom's p record points at the authored file. Its colon records are
        # source line numbers in that unit; concatenating units preserves both.
        origin = re.search(rb"^p[ \t]+(.+?)\r?$", code, re.MULTILINE)
        require(origin and (cwd / origin[1].decode()).resolve() == cwd / (name + ".pas"),
                f"No source origin for {name}")
        lines = sorted({int(n) for n in re.findall(rb"^:(\d+)\s*$", code, re.MULTILINE)})
        require(lines and 4 in lines, f"No authored line markers in {name}")
        portable = code[:origin.start(1)] + (name + ".pas").encode("ascii") + code[origin.end(1):]
        records.append({"file": name + ".pas", "source": identity(source.encode("ascii")),
                        "intermediate": identity(code), "intermediateWithBasename": identity(portable),
                        "mappedLines": lines})
        units.append(code)
    return {"case": case, "units": records, **check_output(tools, cwd, b"".join(units), expected, stdin)}


def replay(repo, work, rebuild):
    require(platform.system() == "Linux" and platform.machine() == "x86_64",
            "The pinned native seeds require Linux x86-64")
    tools = work / "tools"
    tools.mkdir()
    report = build_tools(repo, tools, rebuild)
    fixtures = {p.stem: p.read_text(encoding="ascii") for p in (HERE / "fixtures").glob("*.pas")}
    scoped, factors, lesson = (fixtures[k] for k in ("scoped", "factors", "lesson"))
    cases = [
        positive_case(tools, work, "scoped", {"scoped": scoped}, "42 56\n", "7\n"),
        positive_case(tools, work, "scoped-edited", {"scoped": scoped.replace(":= 6;", ":= 9;")},
                      "63 56\n", "7\n"),
        positive_case(tools, work, "module", {"factors": factors, "lesson": lesson}, "42\n"),
        positive_case(tools, work, "caller-edited",
                      {"factors": factors, "lesson": lesson.replace("6, 7", "6, 8")}, "48\n"),
        positive_case(tools, work, "module-edited",
                      {"factors": factors.replace("a * b", "a * b + 1"), "lesson": lesson}, "43\n"),
    ]
    baseline, caller_edit, module_edit = cases[2:]
    for index, edited in ((0, caller_edit), (1, module_edit)):
        original_unit = baseline["units"][index]
        require(original_unit["intermediateWithBasename"] == edited["units"][index]["intermediateWithBasename"],
                f"Unchanged {original_unit['file']} emitted different instructions after relocation")
    require(len({c["machineDeck"]["sha256"] for c in cases}) == len(cases),
            "Expected a different assembled deck for each edit")
    # pint can emit a partial deck and return zero on a link failure.
    # Check the loader diagnostic and keep the partial output out of execution.
    reversed_units = work / "reversed"
    reversed_units.mkdir()
    modules = work / "module"
    (reversed_units / "wrong.p6").write_bytes((modules / "lesson.p6").read_bytes() +
                                             (modules / "factors.p6").read_bytes())
    refused = invoke([tools / "pint", "wrong.p6", "wrong.p6o", "--machdeck"],
                     reversed_units, check=False)
    require("*** Program load error:" in refused and "Module not present" in refused, refused)
    diagnostics = []
    for name, source, error in [
        ("lesson", lesson, (2, 264, "External file not found")),
        ("factors", factors.replace("a * b", "a * missingoperand"), (4, 104, "Identifier not declared")),
    ]:
        folder = work / ("invalid-" + name)
        folder.mkdir()
        (folder / (name + ".pas")).write_text(source, encoding="ascii")
        diagnostics.append(compile_unit(tools, folder, name, expected_error=error))
    # Absolute source locations and native executable build IDs can vary.
    # The executable decks and the authored units' normalized intermediates
    # are identical for both the released seeds and our source rebuild.
    reference = json.loads((HERE / "native-reference.json").read_text())
    require([c["case"] for c in cases] == [c["case"] for c in reference["cases"]], "Case list changed")
    for case, expected in zip(cases, reference["cases"]):
        require(case["machineDeck"] == expected["machineDeck"], f"Changed deck: {case['case']}")
        require(len(case["units"]) == len(expected["units"]), f"Unit count changed in {case['case']}")
        for unit, original in zip(case["units"], expected["units"]):
            require(unit["intermediateWithBasename"] == original["intermediateWithBasename"],
                    f"Changed instructions for {unit['file']} in {case['case']}")
    return {**report, "cases": cases, "diagnostics": diagnostics,
            "reversedLinkOrder": "Module not present"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="Git checkout containing the pinned Pascal-P6 commit")
    parser.add_argument("--rebuild-tools", action="store_true",
                        help="Build pcom and pint from Pascal using the upstream AMD64 bootstrap")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="p6-reference-") as tmp:
        print(json.dumps(replay(args.source.resolve(), Path(tmp).resolve(), args.rebuild_tools), indent=2))
