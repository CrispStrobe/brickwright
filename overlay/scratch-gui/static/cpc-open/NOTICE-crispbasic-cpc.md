# Notices

## BBCZ80

CrispBASIC CPC is built from the generic interpreter of [BBCZ80](https://github.com/rtrussell/BBCZ80)
(BBC BASIC (Z80) v5) by R.T. Russell, commit `1e932b5ad88e13edda54c785d0ce26ff6fa42089`,
modules MAIN, EXEC, EVAL, MATH, DATA, ACORN and ASMB. `build.sh` converts them to sdasz80
syntax, changes the start-up banner (MAIN) and points the Acorn module's MOS calls at the CPC
layer (`tools/patch-acorn.py`); those are altered versions in the sense of clause 2 below,
and the generated files say so. The name "BBC BASIC" is used by BBCZ80 with the BBC's permission,
which does not transfer to derived works, so this ROM is called CrispBASIC CPC.

```
Copyright (c) 2024, Richard T. Russell, http://www.rtrussell.co.uk/

This software is provided 'as-is', without any express or implied
warranty.  In no event will the authors be held liable for any damages
arising from the use of this software.

Permission is granted to anyone to use this software for any purpose,
including commercial applications, and to alter it and redistribute it
freely, subject to the following restrictions:

1. The origin of this software must not be misrepresented; you must not
   claim that you wrote the original software.  If you use this software
   in a product, an acknowledgment in the product documentation would be
   appreciated but is not required.

2. Altered source versions must be plainly marked as such, and must not be
   misrepresented as being the original software.

3. This notice may not be removed or altered from any source distribution.
```

## Brickwright

`src/cpc.s`, `tools/`, `build.sh` and `test/` are CrispBASIC code under the repository's
BSD-3-Clause licence.
