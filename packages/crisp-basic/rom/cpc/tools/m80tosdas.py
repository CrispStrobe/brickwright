# Convert BBCZ80 sources (M80 / SLR Z80ASM syntax) to SDCC's sdasz80 syntax.
# Usage: python -I m80tosdas.py IN.Z80 OUT.s [AREA]
import re
import sys

src, dst = sys.argv[1], sys.argv[2]
area = sys.argv[3] if len(sys.argv) > 3 else '_CODE'

REGS = {'A', 'B', 'C', 'D', 'E', 'H', 'L', 'I', 'R', 'AF', "AF'", 'BC', 'DE', 'HL', 'SP', 'IX', 'IY',
        'IXH', 'IXL', 'IYH', 'IYL', 'F'}
CONDS = {'NZ', 'Z', 'NC', 'C', 'PO', 'PE', 'P', 'M'}
IMMEDIATE_OPS = {'LD', 'ADD', 'ADC', 'SUB', 'SBC', 'AND', 'OR', 'XOR', 'CP'}
NO_HASH = {'JP', 'JR', 'CALL', 'DJNZ', 'RST', 'IM', 'BIT', 'SET', 'RES', 'RET', 'EX', 'PUSH', 'POP',
           'INC', 'DEC', 'IN', 'OUT', 'RL', 'RR', 'RLC', 'RRC', 'SLA', 'SRA', 'SRL'}


def split_comment(line):
    quote = None
    for i, ch in enumerate(line):
        if quote:
            if ch == quote:
                quote = None
        elif ch in "'\"":
            quote = ch
        elif ch == ';':
            return line[:i], line[i:]
    return line, ''


def split_operands(text):
    out, cur, quote, depth = [], '', None, 0
    for ch in text:
        if quote:
            cur += ch
            if ch == quote:
                quote = None
            continue
        if ch in "'\"":
            quote = ch
        elif ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur.strip())
            cur = ''
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return out


def number(tok):
    m = re.fullmatch(r'([0-9][0-9A-Fa-f]*)[Hh]', tok)
    if m:
        return '0x' + m.group(1)
    m = re.fullmatch(r'([01]+)[Bb]', tok)
    if m:
        return '0b' + m.group(1)
    return tok


OPWORDS = {'AND', 'OR', 'XOR', 'MOD', 'NOT'}


def expr(text):
    # A symbol named like an operator (BBCZ80 token constants AND, OR, MOD)
    stripped = text.strip()
    if stripped.upper() in OPWORDS:
        return 'TOK_' + stripped.upper()
    text = text.replace("''''", '(39)')
    # character constants 'x' -> their code; then numbers, operators, $
    def charlit(m):
        body = m.group(1)
        if len(body) == 1:
            return f'({ord(body)})'
        return m.group(0)
    text = re.sub(r"'(.)'", charlit, text)
    text = re.sub(r"\b[0-9][0-9A-Fa-f]*[Hh]\b|\b[01]+[Bb]\b", lambda m: number(m.group(0)), text)
    infix = lambda word, sym, t: re.sub(r'(?<=[\w)])\s+' + word + r'\s+(?=[\w(\'.])', ' ' + sym + ' ', t, flags=re.I)
    text = infix('AND', '&', text)
    text = infix('XOR', '^', text)
    text = infix('OR', '|', text)
    text = infix('MOD', '%', text)
    text = re.sub(r'(^|[(\s])NOT\s+(?=[\w(])', r'\1~', text, flags=re.I)
    text = re.sub(r'(?<![\w.])\$(?![\w])', '.', text)
    return text


def operand(op, mnemonic, index, nops):
    up = op.upper()
    m = re.fullmatch(r'\(\s*(IX|IY)\s*([+-].*)?\)', op, re.I)
    if m:
        disp = m.group(2) or '0'
        disp = disp.strip()
        if disp.startswith('+'):
            disp = disp[1:].strip()
        return f'{expr(disp)}({m.group(1).lower()})'
    if up in REGS or (up in CONDS and mnemonic in ('JP', 'JR', 'CALL', 'RET') and index == 0 and nops == 2):
        return op.lower()
    if up in CONDS and mnemonic == 'RET':
        return op.lower()
    if op.startswith('(') and op.endswith(')'):
        inner = op[1:-1].strip()
        if inner.upper() in REGS:
            return op.lower()
        return '(' + expr(inner) + ')'
    value = expr(op)
    if mnemonic in IMMEDIATE_OPS and mnemonic not in NO_HASH:
        return '#' + value
    return value


def data_items(items, word=False):
    out = []
    for item in items:
        if not word and re.fullmatch(r"'(?:[^']|'')*'|\"[^\"]*\"", item) and len(item) != 3 and item != "''''":
            body = item[1:-1].replace("''", "'").replace('\\', '\\\\').replace('"', '\\"')
            out.append(('.ascii', f'"{body}"'))
        else:
            out.append(('.dw' if word else '.db', expr(item)))
    # merge consecutive numeric items
    merged = []
    for kind, value in out:
        if merged and merged[-1][0] == kind and kind != '.ascii':
            merged[-1] = (kind, merged[-1][1] + ', ' + value)
        else:
            merged.append((kind, value))
    return merged


module = re.sub(r"\W", "_", src.split("/")[-1].split(".")[0]).lower()
out = [f'\t.module\t{module}', f'\t.area\t{area}']
for raw in open(src, encoding='latin-1'):
    raw = raw.rstrip('\r\n').replace('\x1a', '')
    code, comment = split_comment(raw)
    comment = comment.replace('\\', '/')
    if not code.strip():
        out.append(comment)
        continue
    label = ''
    m = re.match(r'^([A-Za-z_][\w]*)(:?)', code)
    rest = code
    if m:
        label = m.group(1)
        rest = code[m.end():]
    parts = rest.strip().split(None, 1)
    mnemonic = parts[0].upper() if parts else ''
    args = parts[1] if len(parts) > 1 else ''
    if mnemonic == 'EQU':
        name = 'TOK_' + label.upper() if label.upper() in OPWORDS else label
        out.append(f'{name}\t=\t{expr(args.strip())}\t{comment}')
        continue
    lines = []
    if label:
        lines.append(f'{label}:')
    if mnemonic in ('TITLE', 'END', 'ASEG', 'CSEG', 'DSEG', ''):
        pass
    elif mnemonic in ('GLOBAL', 'EXTRN', 'PUBLIC', 'EXTERNAL'):
        lines.append('\t.globl\t' + ', '.join(a.strip() for a in args.split(',')))
    elif mnemonic in ('DEFB', 'DB', 'DEFM'):
        for kind, value in data_items(split_operands(args)):
            lines.append(f'\t{kind}\t{value}')
    elif mnemonic in ('DEFW', 'DW'):
        for kind, value in data_items(split_operands(args), word=True):
            lines.append(f'\t{kind}\t{value}')
    elif mnemonic in ('DEFS', 'DS'):
        items = split_operands(args)
        if len(items) == 1:
            lines.append(f'\t.ds\t{expr(items[0])}')
        else:
            lines.append(f'\t.rept\t{expr(items[0])}\n\t.db\t{expr(items[1])}\n\t.endm')
    elif mnemonic == 'ORG':
        lines.append(f'\t.org\t{expr(args.strip())}')
    elif mnemonic in ('IF', 'ENDIF'):
        lines.append(f'; {mnemonic} {args}  (dropped)')
    else:
        ops = split_operands(args)
        conv = [operand(o, mnemonic, i, len(ops)) for i, o in enumerate(ops)]
        lines.append('\t' + mnemonic.lower() + ('\t' + ', '.join(conv) if conv else ''))
    if lines:
        lines[-1] += ('\t' + comment if comment else '')
    out.extend(lines)
open(dst, 'w').write('\n'.join(out) + '\n')
