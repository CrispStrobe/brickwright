// CrispBASIC modifications to pinned BBCSDL sources. Original files remain
// hash-verified in the checkout; only generated build copies are modified.
// Exact-match checks make upstream drift fail rather than silently mispatch.
export function patchUpstream(path, original, {platform = 'linux', nativeModuleBounds = true} = {}) {
    if (platform !== 'linux' && platform !== 'darwin') throw new Error('Unsupported native platform ' + platform);
    let source = original;
    const replace = (before, after, expected = 1) => {
        const count = source.split(before).length - 1;
        if (count !== expected) throw new Error(path + ': patch expected ' + expected + ' match(es), found ' + count);
        source = source.split(before).join(after);
    };
    if (path === 'src/bbccon.c') {
        replace('int main (int argc, char* argv[])', 'int crisp_unused_console_main (int argc, char* argv[])');
        replace('static void *mymap (uintptr_t size)', 'void *crisp_find_mapping (uintptr_t size)');
        replace('base = mymap (MaximumRAM)', 'base = crisp_find_mapping (MaximumRAM)');
        // The host may probe several reservation sizes. Close each maps scan.
        replace('return base ;\n\t\tbase =', 'break ;\n\t\tbase =');
        replace('\treturn base ;\n}\n#endif', '\tfclose (fp) ;\n\treturn base ;\n}\n#endif');
        replace('"BBC BASIC for "PLATFORM" Console "VERSION', '"CrispBASIC native (BBCSDL "VERSION")"');
        for (const declaration of [
            'void oswrch (unsigned char vdu)',
            'void osline (char *buffer)',
            'unsigned char osrdch (void)',
            'int oskey (int wait)',
            'void getcsr(int *px, int *py)',
            'void sound (short chan, signed char ampl, unsigned char pitch, unsigned char duration)',
            'void envel (signed char *env)'
        ]) {
            replace(declaration, declaration.replace(/(oswrch|osline|osrdch|oskey|getcsr|sound|envel)/, 'crisp_unused_$1'));
        }
        // The old definitions still contain calls; declare replacement hooks.
        replace('#include "bbccon.h"', '#include "bbccon.h"\nvoid oswrch(unsigned char);\nvoid osline(char *);\nunsigned char osrdch(void);\nint oskey(int);');
        replace('xeqvdu (0x1700, 0, 0x1F) ;', '/* CrispBASIC: no ANSI terminal initialisation in raw VDU mode. */');
        replace('vflags = UTF8 ;', 'vflags = 0 ;');
    } else if (path === 'src/bbdata_arm_64.s' && platform === 'linux') {
        // Identical to console/rpi64/makefile's sed 's/_\([a-z]*\)/\1/g'.
        // The shared upstream data file spells symbols for Mach-O. Linux ELF
        // symbols have no leading underscore; constants are transformed too.
        source = source.replace(/_([a-z]*)/g, '$1');
        // On darwin (console/macm1) the file is assembled unmodified: Mach-O
        // C symbols carry the leading underscore it already has.
    } else if (path === 'src/bbexec.c' && nativeModuleBounds) {
        // The POSIX reservation is already mapped. Verify each INSTALL/CALL
        // write against it before forming an end pointer or narrowing a size.
        replace('heapptr oshwm (void *, int) ;', 'int crisp_room_above_himem(const void *, uint64_t);\nheapptr oshwm (void *, int) ;');
        replace('int size ;\n\t\t\t\tsigned char *edi = libase', 'long long size ;\n\t\t\t\tsigned char *edi = libase');
        replace('oshwm (edi + 1, 0) ;', 'if (!crisp_room_above_himem(edi, 1)) error(0, NULL);');
        replace('oshwm (edi + v.s.l + 5 + size, 0) ;',
            'if (size < 0 || size > INT32_MAX ||\n' +
            '\t\t\t\t\t    !crisp_room_above_himem(edi, (uint64_t)v.s.l + 5 + size))\n' +
            '\t\t\t\t\t\terror(0, NULL);');
        replace('ISTORE(newtop, 0xF8000005) ;',
            'if (!crisp_room_above_himem(newtop, 6)) { *edi = 0; error(0, NULL); }\n' +
            '\t\t\t\t\t\tISTORE(newtop, 0xF8000005) ;');
    } else if (path === 'src/bbmain.c') {
        replace('#include <setjmp.h>', '#include <setjmp.h>\nvoid crisp_runtime_error(int, const char *, unsigned short);\nvoid crisp_set_exit(int);');
        // Source loading uses the tokenizer's actual string/DATA/REM/star modes.
        // A separate REM text search rejects compact syntax and misses raw DATA.
        // Ordinary lexan remains unchanged for existing runtime callers.
        replace("char *lexan (char *esi, char *ebx, unsigned char mode)\n{",
            "static char *crisp_lexan_impl (char *esi, char *ebx, unsigned char mode, int text_only)\n{");
        replace("al = *esi ;\n\t\tif (al == 0x0D) break ;\n\t\tif (!range1(al))",
            "al = *esi ;\n\t\tif (al == 0x0D) break ;\n\t\tif (text_only && !(mode & (BIT6 | BIT7))) {\n\t\t\tif ((unsigned char) al >= 128) return NULL ;\n\t\t\tif (al == '\\t') al = ' ' ;\n\t\t}\n\t\tif (!range1(al))");
        replace("\treturn ebx ;\n}\n\nvoid crlf (void) ;",
            "\treturn ebx ;\n}\n\nchar *lexan (char *esi, char *ebx, unsigned char mode)\n{\n\treturn crisp_lexan_impl (esi, ebx, mode, 0) ;\n}\n\nchar *crisp_lexan_text (char *esi, char *ebx, unsigned char mode)\n{\n\treturn crisp_lexan_impl (esi, ebx, mode, 1) ;\n}\n\nvoid crlf (void) ;");
        replace('int basic (void *ecx, void *edx, void *prompt)\n{',
            'int basic (void *ecx, void *edx, void *prompt)\n{\n\tconst int crisp_batch = (prompt == (void *)-1);');
        // ON ERROR changes prompt, so preserve the original batch decision.
        replace('if (prompt == (void *) -1)', 'if (crisp_batch)', 2);
        replace('if (errcode < 0)\n\t\treturn ~errcode ;',
            'if (errcode < 0) { crisp_set_exit(~errcode); return ~errcode; }');
        replace('unsigned short lino ;\n\t\t\ttracen = 0 ;',
            'unsigned short lino ;\n\t\t\tif (crisp_batch) {\n\t\t\t\tcrisp_runtime_error(errcode, errtxt, report());\n\t\t\t\treturn errcode;\n\t\t\t}\n\t\t\ttracen = 0 ;');
    }
    if (source !== original) source = '/* Modified for CrispBASIC: see native/patch-upstream.mjs. */\n' + source;
    return source;
}
