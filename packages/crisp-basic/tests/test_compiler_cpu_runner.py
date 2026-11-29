"""Exercise the process wrapper with real host GCC, never claim guest execution."""
# SPDX-License-Identifier: BSD-3-Clause
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "run-compiler-cpu-tests.py"
spec = importlib.util.spec_from_file_location("compiler_cpu_runner", SCRIPT)
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)


class CompilerWrapperTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="crisp cpu wrapper ")
        self.addCleanup(self.temporary.cleanup)
        self.directory = Path(self.temporary.name)
        self.cc = shutil.which("gcc")
        self.assertIsNotNone(self.cc, "The wrapper tests require a real host GCC")
        self.source = self.directory / "input with spaces.c"
        self.source.write_text('#include <stdio.h>\nint main(int argc,char **argv){int c; printf("arg:%s\\n",argc>1?argv[1]:"none"); while((c=getchar())!=EOF) putchar(c); fputs("stderr-marker\\n",stderr); return 7;}\n')
        probe = self.directory / "host-probe"
        subprocess.run([self.cc, str(self.source), "-o", str(probe)], check=True)
        elf = probe.read_bytes()
        self.emulator_log = self.directory / "emulator-args.json"
        emulator = self.directory / "transparent emulator"
        emulator.write_text("#!" + sys.executable + "\nimport json,os,sys\n" +
            f"open({str(self.emulator_log)!r},'w').write(json.dumps(sys.argv[1:]))\n" +
            "assert sys.argv[1:5] == ['-cpu','wrapper-test-cpu','-L','/wrapper-test-sysroot']\n" +
            "os.execv(sys.argv[5],sys.argv[5:])\n")
        emulator.chmod(0o755)
        self.configuration = {"target": "host-wrapper-test", "cc": self.cc,
            "elf_class": elf[4], "machine": int.from_bytes(elf[18:20], "little"),
            "emulator": str(emulator), "cpu": "wrapper-test-cpu", "sysroot": "/wrapper-test-sysroot",
            "elf_log": str(self.directory / "elf-log.jsonl")}

    def test_link_wrapper_preserves_arguments_streams_and_exit_status(self):
        output = self.directory / "program with spaces"
        configuration = self.directory / "configuration with spaces.json"
        configuration.write_text(json.dumps(self.configuration))
        subprocess.run([sys.executable, str(SCRIPT), "--compiler-wrapper", str(configuration),
            str(self.source), "-o", str(output)], check=True)
        result = subprocess.run([str(output), "argument with '$ characters"], input=b"input\x00bytes\n", capture_output=True)
        self.assertEqual(result.returncode, 7)
        self.assertEqual(result.stdout, b"arg:argument with '$ characters\ninput\x00bytes\n")
        self.assertEqual(result.stderr, b"stderr-marker\n")
        args = json.loads(self.emulator_log.read_text())
        self.assertEqual(args[-1], "argument with '$ characters")
        event = json.loads(Path(self.configuration["elf_log"]).read_text())
        self.assertEqual(event["machine"], self.configuration["machine"])
        self.assertEqual(event["sha256"], runner.sha256(str(output) + ".guest-elf"))

    def test_compile_only_keeps_the_real_object_without_a_launcher(self):
        output = self.directory / "program.o"
        self.assertEqual(runner.compiler_wrapper(self.configuration, ["-c", str(self.source), "-o" + str(output)]), 0)
        self.assertEqual(output.read_bytes()[:4], b"\x7fELF")
        self.assertFalse(Path(str(output) + ".guest-elf").exists())
        self.assertFalse(Path(self.configuration["elf_log"]).exists())

    def test_wrong_guest_architecture_fails_before_executable_wrapping(self):
        output = self.directory / "wrong-architecture"
        configuration = {**self.configuration, "machine": 183 if self.configuration["machine"] != 183 else 40}
        with self.assertRaisesRegex(ValueError, "Wrong ELF architecture"):
            runner.compiler_wrapper(configuration, [str(self.source), "-o", str(output)])
        self.assertEqual(output.read_bytes()[:4], b"\x7fELF")
        self.assertFalse(Path(str(output) + ".guest-elf").exists())

    def test_compiler_failure_is_propagated_without_a_launcher(self):
        compiler = self.directory / "failed-compiler"
        compiler.write_text("#!/bin/sh\nexit 23\n")
        compiler.chmod(0o755)
        output = self.directory / "must-not-exist"
        self.assertEqual(runner.compiler_wrapper({**self.configuration, "cc": str(compiler)}, [str(self.source), "-o", str(output)]), 23)
        self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
