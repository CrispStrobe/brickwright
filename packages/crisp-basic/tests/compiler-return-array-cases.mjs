// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

// Original fixtures with exact anchors independently observed in both pinned
// BBCSDL profiles, including null descriptors and caller-local marker errors.
export const returnArrayCases = [
    {
        "id": "fresh",
        "name": "a RETURN array creates and dimensions a new caller binding",
        "source": "PROCmake(a%())\nPRINT ;DIM(a%());\":\";a%(0)\nEND\nDEF PROCmake(RETURN v%())\nDIM v%(0)\nv%(0)=7\nENDPROC\n",
        "output": "1:7\r\n"
    },
    {
        "id": "existing",
        "name": "RETURN arrays preserve shared mutations of existing element storage",
        "source": "DIM a%(0):a%(0)=3\nPROCmake(a%())\nPRINT ;a%(0)\nEND\nDEF PROCmake(RETURN v%())\nv%(0)+=7\nENDPROC\n",
        "output": "10\r\n"
    },
    {
        "id": "same",
        "name": "same-name RETURN array destinations are not overwritten by formal restoration",
        "source": "PROCmake(a%())\nPRINT ;a%(0)\nEND\nDEF PROCmake(RETURN a%())\nDIM a%(0)\na%(0)=7\nENDPROC\n",
        "output": "7\r\n"
    },
    {
        "id": "callerlocal",
        "name": "an undimensioned caller LOCAL marker is rejected before the callee runs",
        "source": "PROCcaller\nEND\nDEF PROCcaller\nLOCAL a%()\nPROCmake(a%())\nPRINT ;a%(0)\nENDPROC\nDEF PROCmake(RETURN v%())\nDIM v%(0)\nv%(0)=7\nENDPROC\n",
        "output": "",
        "line": 5,
        "errorCode": 14
    },
    {
        "id": "callerlocaldim",
        "name": "dimensioned caller LOCAL arrays can be returned with owned storage",
        "source": "PROCcaller\nEND\nDEF PROCcaller\nLOCAL a%()\nDIM a%(0)\nPROCmake(a%())\nPRINT ;a%(0)\nENDPROC\nDEF PROCmake(RETURN v%())\nv%(0)=7\nENDPROC\n",
        "output": "7\r\n"
    },
    {
        "id": "crossed",
        "name": "crossed array formals copy back staged descriptors",
        "source": "DIM a%(0),b%(0):a%(0)=3:b%(0)=4\nPROCmake(a%(),b%())\nPRINT ;a%(0);\":\";b%(0)\nEND\nDEF PROCmake(RETURN b%(),RETURN a%())\na%(0)+=10:b%(0)+=20\nENDPROC\n",
        "output": "23:14\r\n"
    },
    {
        "id": "duplicate",
        "name": "duplicate array destinations copy back in reverse order so the first formal wins",
        "source": "PROCmake(a%(),a%())\nPRINT ;a%(0)\nEND\nDEF PROCmake(RETURN x%(),RETURN y%())\nDIM x%(0),y%(0)\nx%(0)=7:y%(0)=9\nENDPROC\n",
        "output": "7\r\n"
    },
    {
        "id": "nested",
        "name": "nested RETURN calls propagate a new array allocation",
        "source": "PROCmake(a%())\nPRINT ;a%(0)\nEND\nDEF PROCmake(RETURN v%())\nPROCinner(v%())\nENDPROC\nDEF PROCinner(RETURN x%())\nDIM x%(0)\nx%(0)=8\nENDPROC\n",
        "output": "8\r\n"
    },
    {
        "id": "localformal",
        "name": "LOCAL array formals restore before array RETURN copyback",
        "source": "DIM a%(0):a%(0)=4\nPROCmake(a%())\nPRINT ;a%(0)\nEND\nDEF PROCmake(RETURN v%())\nv%(0)+=1\nLOCAL v%()\nDIM v%(0)\nv%(0)=9\nENDPROC\n",
        "output": "5\r\n"
    },
    {
        "id": "laterdimension",
        "name": "a captured null array is independent of later argument allocation",
        "source": "PROCmake(a%(),FNside)\nPRINT ;a%(0)\nEND\nDEF FNside\nDIM a%(0)\na%(0)=9\n=0\nDEF PROCmake(RETURN v%(),n%)\nDIM v%(0)\nv%(0)=7\nENDPROC\n",
        "output": "7\r\n"
    },
    {
        "id": "privateactual",
        "name": "private array descriptors can receive RETURN copyback and persist",
        "source": "PROCcaller:PROCcaller\nEND\nDEF PROCcaller\nPRIVATE a%()\nPROCmake(a%())\nPRINT ;a%(0)\nENDPROC\nDEF PROCmake(RETURN v%())\nDIM v%(0)\nv%(0)+=1\nENDPROC\n",
        "output": "1\r\n2\r\n"
    },
    {
        "id": "newfn",
        "name": "an FN can return a scalar and a new array descriptor together",
        "source": "PRINT ;FNmake(a%());\":\";a%(0)\nEND\nDEF FNmake(RETURN v%())\nDIM v%(0)\nv%(0)=7\n=9\n",
        "output": "9:7\r\n"
    },
    {
        "id": "returnmix",
        "name": "mixed scalar and whole-array RETURN parameters copy back their respective values",
        "source": "x%=4\nPROCmake(a%(),x%)\nPRINT ;a%(0);\":\";x%\nEND\nDEF PROCmake(RETURN v%(),RETURN n%)\nDIM v%(0)\nv%(0)=n%:n%+=1\nENDPROC\n",
        "output": "4:5\r\n"
    },
    {
        "id": "types",
        "name": "new string-array RETURN allocations retain their element ownership",
        "source": "PROCmake(a$())\nPRINT a$(0)\nEND\nDEF PROCmake(RETURN v$())\nDIM v$(0)\nv$(0)=\"hello\"\nENDPROC\n",
        "output": "hello\r\n"
    },
    {
        "id": "later-swap",
        "name": "RETURN destinations retain their descriptor identity across later argument swaps",
        "source": "DIM a%(0),b%(0):a%(0)=3:b%(0)=9\nPROCmake(a%(),FNside)\nPRINT ;a%(0);\":\";b%(0)\nEND\nDEF FNside\nSWAP a%(),b%()\n=0\nDEF PROCmake(RETURN v%(),n%)\nv%(0)+=7\nENDPROC\n",
        "output": "10:10\r\n"
    },
    {
        "id": "recursive",
        "name": "recursive RETURN arrays propagate new descriptors back through each caller",
        "source": "PROCmake(a%(),3)\nPRINT ;a%(0)\nEND\nDEF PROCmake(RETURN v%(),n%)\nIF n% THEN PROCmake(v%(),n%-1):ENDPROC\nDIM v%(0)\nv%(0)=8\nENDPROC\n",
        "output": "8\r\n"
    },
    {
        "id": "array-and-scalar",
        "name": "same-spelling scalar and whole-array RETURN parameters stay independent",
        "source": "a%=3\nPROCmake(a%(),a%)\nPRINT ;a%(0);\":\";a%\nEND\nDEF PROCmake(RETURN v%(),RETURN v%)\nDIM v%(0)\nv%(0)=v%:v%+=1\nENDPROC\n",
        "output": "3:4\r\n"
    },
    {
        "id": "string-result",
        "name": "FN string results retain their own storage after string-array descriptor copyback",
        "source": "PRINT FNmake$(a$());\":\";a$(0)\nEND\nDEF FNmake$(RETURN v$())\nDIM v$(0)\nv$(0)=\"array\"\n=v$(0)+\"!\"\n",
        "output": "array!:array\r\n"
    },
    {
        "id": "private-formal",
        "name": "PRIVATE restores an array RETURN formal before copying its descriptor",
        "source": "PROCmake(a%()):PRINT ;a%(0)\nPROCmake(a%()):PRINT ;a%(0)\nEND\nDEF PROCmake(RETURN v%())\nDIM v%(0)\nv%(0)+=1\nPRIVATE v%()\nDIM v%(0)\nv%(0)+=10\nPRINT ;v%(0)\nENDPROC\n",
        "output": "10\r\n1\r\n20\r\n2\r\n"
    },
    {
        "id": "local-string-result",
        "name": "LOCAL string-array return values outlive their body array without replacing the RETURN formal",
        "source": "PRINT FNmake$(a$());\":\";a$(0)\nEND\nDEF FNmake$(RETURN v$())\nDIM v$(0)\nv$(0)=\"returned\"\nLOCAL v$()\nDIM v$(0)\nv$(0)=\"local\"\n=v$(0)\n",
        "output": "local:returned\r\n"
    },
    {
        "id": "nonreturn-formal-destination",
        "name": "ordinary array formals cannot restore over a RETURN destination",
        "source": "DIM a%(0),b%(0):a%(0)=3:b%(0)=9\nPROCmake(a%(),b%())\nPRINT ;a%(0);\":\";b%(0)\nEND\nDEF PROCmake(RETURN v%(),a%())\nv%(0)+=1\na%(0)+=2\nENDPROC\n",
        "output": "4:11\r\n"
    },
    {
        "id": "multidimensional",
        "name": "multidimensional numeric byte and string RETURN arrays retain shape and element types",
        "source": "PROCmake(a(),b&(),c$())\nPRINT ;DIM(a());\":\";DIM(a(),2);\":\";a(1,2);\":\";b&(0);\":\";c$(0)\nEND\nDEF PROCmake(RETURN x(),RETURN y&(),RETURN z$())\nDIM x(1,2),y&(0),z$(0)\nx(1,2)=1.25:y&(0)=257:z$(0)=\"text\"\nENDPROC\n",
        "output": "2:2:1.25:1:text\r\n"
    },
    {
        "id": "null-copyback",
        "name": "an unused undimensioned RETURN array leaves a present null caller binding",
        "source": "PROCmake(a%())\nPROCnormal(a%())\nEND\nDEF PROCmake(RETURN v%())\nENDPROC\nDEF PROCnormal(v%())\nPRINT \"present\"\nENDPROC\n",
        "output": "present\r\n"
    },
    {
        "id": "local-guard-order",
        "name": "undimensioned LOCAL array refusal precedes later argument side effects",
        "source": "PROCcaller\nEND\nDEF PROCcaller\nLOCAL a%()\nPROCmake(a%(),FNside)\nENDPROC\nDEF FNside\nPRINT \"wrong\"\n=0\nDEF PROCmake(RETURN v%(),n%)\nENDPROC\n",
        "output": "",
        "line": 5,
        "errorCode": 14
    },
    {
        "id": "churn",
        "name": "repeated RETURN array creation and caller-local release does not accumulate allocations",
        "source": "FOR i%=1 TO 100\nPROCcaller\nNEXT\nPRINT \"done\"\nEND\nDEF PROCcaller\nLOCAL a$()\nDIM a$(0)\nPROCmake(a$())\nENDPROC\nDEF PROCmake(RETURN v$())\nv$(0)=\"value\"\nENDPROC\n",
        "output": "done\r\n"
    },
    {
        "id": "double",
        "name": "double RETURN arrays preserve binary64 storage",
        "source": "PROCmake(a#())\nPRINT ;a#(0)\nEND\nDEF PROCmake(RETURN v#())\nDIM v#(0)\nv#(0)=1.5\nENDPROC\n",
        "output": "1.5\r\n"
    }
];

export function registerCompilerReturnArrays({name, createSession, numericProfile}) {
    for (const fixture of returnArrayCases) {
        test(`compiler RETURN array / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'return-array.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected, 'reference matches fixed observed bytes');
            if (fixture.line) {
                assert.equal(reference.error.line, fixture.line);
                assert.equal(reference.error.code, fixture.errorCode);
            }
            const actual = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(actual.status, fixture.line ? 1 : 0, actual.stderr.toString());
            assert.deepEqual(actual.stdout, expected);
            if (fixture.line) assert.match(actual.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
            else assert.equal(actual.stderr.length, 0);
        });
    }
}
