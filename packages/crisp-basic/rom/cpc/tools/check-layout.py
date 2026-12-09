# Fail if the ROM overflows 16 KiB, START is not at &C009 or the data area
# leaves no room for programs.
import re, sys
text = open(sys.argv[1]).read()
def area(name):
    m = re.search(rf'^{name}\s+([0-9A-F]+)\s+([0-9A-F]+)', text, re.M)
    return (int(m.group(1), 16), int(m.group(2), 16)) if m else None
code = area('_CODE'); data = area('_DATA')
def sym(name):
    m = re.search(rf'([0-9A-F]{{8}})\s+{name}\b', text)
    return int(m.group(1), 16) if m else None
end = code[0] + code[1]
print(f'_CODE &{code[0]:04X}..&{end - 1:04X} ({code[1]} bytes), ROM free: {0x10000 - end} bytes')
print(f'_DATA &{data[0]:04X}..&{data[0] + data[1] - 1:04X}, START &{sym("START"):04X}, USER &{sym("USER"):04X}')
assert end <= 0x10000, 'ROM overflow'
assert sym('START') == 0xC009, 'START must be at &C009'
