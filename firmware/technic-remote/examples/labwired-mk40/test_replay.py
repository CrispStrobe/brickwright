"""Check the on-air bytes and replay verdict without building firmware."""
from pathlib import Path
import re
import runpy
import unittest

from replay import check_trace

HERE = Path(__file__).resolve().parent


class ReplayTest(unittest.TestCase):
    def test_packets_match_direct_controller(self):
        packet = runpy.run_path(str(HERE.parent / "micropython" / "mk40.py"))["packet"]
        header = (HERE / "c3-mk40" / "mk40_packets.h").read_text()
        for name, advertisement in (
            ("bindPacket", packet(0x1234, bind=True)),
            ("motionPacket", packet(0x1234, (3, 0, 0, 0))),
            ("neutralPacket", packet(0x1234)),
        ):
            with self.subTest(packet=name):
                body = re.search(rf"{name}\[\]\s*=\s*\{{([^}}]+)}}", header)[1]
                data = bytes(int(value, 16) for value in re.findall(r"0x[0-9A-Fa-f]{2}", body))
                self.assertEqual(bytes((2, 1, 6, len(data) + 1, 255)) + data, advertisement)

    def test_trace_requires_both_roles_and_order(self):
        sender = "[A] MK40 COMPLETE"
        bind, motor, neutral, complete = (
            "[B] MK40 RX bind", "[B] MK40 RX A=3", "[B] MK40 RX neutral", "[B] MK40 COMPLETE"
        )
        check_trace("\n".join((bind, motor, sender, neutral, complete)))
        for trace in ((bind, motor, neutral, complete),
                      (motor, sender, bind, neutral, complete),
                      (bind, sender, motor, complete)):
            with self.subTest(trace=trace), self.assertRaises(ValueError):
                check_trace("\n".join(trace))


if __name__ == "__main__":
    unittest.main()
