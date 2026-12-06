"""Optional P5 EM44 qualification profile for the pinned 32-bit machine source."""

PINT_SHA256 = "319a2c0e0517f937f6457f1d853cecc5c4ee4d559717685c1ae1a59050944fc9"


def page_bitmap(pascal):
    """Use packed 1 KiB pages; every flag byte still receives an explicit zero."""
    replacements = (
        (b"      maxdigh     =",
         b"      defpagesize = 1024; lastdefbyte = 1023; lastdefpage = 2048;\n"
         b"      maxdigh     =", 1),
        (b"      bytfil      =",
         b"      defpage     = packed array [0..lastdefbyte] of byte;\n"
         b"      bytfil      =", 1),
        (b"packed array [0..maxdef] of byte; { defined bits }",
         b"array [0..lastdefpage] of defpage; { defined bits }", 1),
        (b"storedef[a div 8]",
         b"storedef[a div (8*defpagesize)][a div 8 mod defpagesize]", 3),
        (b"for sdi := 0 to maxdef do storedef[sdi] := 0;",
         b"for sdi := 0 to defpagesize-1 do storedef[0][sdi] := 0;\n"
         b"  for sdi := 1 to maxdef div defpagesize do storedef[sdi] := storedef[0];", 1),
    )
    for old, new, count in replacements:
        if pascal.count(old) != count:
            raise ValueError(f"Unexpected pinned P5 bitmap source at {old!r}")
        pascal = pascal.replace(old, new)
    return pascal
