# Step from BBC BASIC into a 6502 routine

In the **Code** tab, choose **Scratch stage → BAS → BBC BASIC + NMOS 6502**.
The first selection opens **Multiply with USR and CALL**. If you already have a draft,
save it first and use **Examples** to select that lesson. Its BASIC loop assembles the
same routine twice per multiplier so that forward branches resolve on the second pass.
The 6502 adds the multiplier to the accumulator X times, stores the low byte and returns.

## Trace the first product

Use the shortcuts with focus in the editor. The debugger also has buttons for running,
stepping and stopping.

1. Put the cursor on line 22, `PRINT USR(entry) AND 255`. Press **F9** and **F5**.
   Execution stops before BASIC evaluates the expression. Press **F9** again to remove
   the breakpoint for later iterations.
2. Press **F11**. Line 8, `LDA #0`, has just executed. BASIC is still waiting for the
   result of `USR`. Each further **Step into** runs one instruction inside the routine.
3. Enter `&2007` in **After PC** and click **Continue**. The first `ADC #n%` has
   added 7. Clear that field or every trip around the loop will stop there.
4. Enter `&201F` in **On write** and continue. On line 17, the bytes `8D 1F 20`
   store the accumulator at that address. Both A and the highlighted RAM byte now
   read `2A` in hexadecimal, or 42 in decimal. The processor has used 63 cycles.
5. Clear the watch and click **Next BASIC** (**F10**). The first printed value is
   42 and line 23, `X%=10`, is next. **F5** finishes the program.

| Value on line 2 | First three output lines | Last three output lines |
| --- | --- | --- |
| `base%=7` | 42, 70, 0 | 54, 90, 0 |
| `base%=30` | 180, 44, 0 | 192, 64, 0 |

Try the second row. The program generates a new immediate operand from `n%` each
time the outer loop runs. For X = 10, the two products are 300 and 320. Only the
low byte survives, so the two results are 44 and 64.

## Explore the other examples

- **CALL with three references** passes a scalar, an array and a string. Watch
  `&0700` to see the temporary result. Clear the watch and step back to BASIC
  to see the caller's updated values. The output is `Sum: 42 42`.
- **Change an instruction** patches an operand in RAM. The listing identifies
  changed bytes and the debugger withholds a source highlight when it can no
  longer match the instruction to the assembled bytes.
- **Nested subroutines** shows stack use. The other examples cover carry, lookup
  tables, reversing bytes, bit counting, register results, finding a maximum,
  pointer arithmetic and a Fibonacci table.

In an assembler block, press **Ctrl+Space** to complete an instruction or label.
Hover over a mnemonic for its encodings and cycle counts. **F12** jumps from a
reference to a unique local label definition. Use the outline to find a label.
Enter decimal integers, one per line, in **Input** before running a program that
reads input. Look in **Problems** for a rejected instruction such as `STZ`.

## Stops and lifetime

| Control | When execution pauses |
| --- | --- |
| **F9** or a click in the gutter | Before a BASIC operation on that physical editor line. Use the address control to stop on an instruction inside an assembly block. |
| **After PC** | After executing the instruction that started at the given hexadecimal address. The displayed PC can already point elsewhere. |
| **On write** | Immediately after a CPU instruction writes to the specified RAM address. |
| **F11** | At the next BASIC operation or just after one CPU instruction. |
| **F10** | At the next BASIC operation, subject to any intervening stop. |

Separate multiple addresses with commas or spaces. **Stop** or **Shift+F5** ends
the worker. An edit, profile change or closing the Code tab also ends the current
session. Continuing a paused run preserves the BASIC expression, registers, stack
and RAM. A new run starts with its own 64 KiB of memory.

## Save and reopen offline

Serve the built editor over HTTPS or localhost. For a first visit, let the service
worker install and reload once while connected. Open this profile, run the example
and open the Examples picker so the browser caches the lazily loaded modules.
Use **File → Save to your computer**. After disconnecting you can reload the
editor and use **File → Load from your computer** to open the `.sb3`. Return to
**Code** and run it. The project stores the active source and profile. It does
not contain a running worker, a RAM snapshot or a copy of the editor. A second
browser needs the editor and modules cached separately.

## Scope and checks

This profile uses the [CrispBASIC source interpreter](../packages/crisp-basic/examples/assembler/INTERPRETER.md)
and its [CALL convention](../packages/crisp-basic/examples/assembler/CALL.md).
Numeric BASIC values are integers. The worker allows 100,000 BASIC statements
per run, 100,000 instructions per guest call and one million instructions across
the session. Source, input and output each have a 64 KiB limit. A browser can
run edited code without a compiler service. The normal CrispBASIC, BBCSDL,
SDL web, Eater and Z80 routes retain their separate capabilities. Five-byte
floating-point arguments, W65C02 instructions, BBC MOS, peripherals and
firmware export are outside this profile.

From an integrated checkout with GUI dependencies, run the focused tests.
The last command expects a built GUI with the staged CrispBASIC assets.

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/basic-6502-*.test.mjs test/code-language-bbc6502.test.mjs
node scripts/verify-code-language-service-browser.mjs
node scripts/verify-code-basic-6502.mjs packages/scratch-gui/build
```

The browser check closes the HTTP server as well as putting Chromium offline.
It checks the register and RAM values, cancellation and recovery, downloads an
edited project, runs every lesson and reloads the app in an independently warmed
browser context before importing the saved file. Set `BW_BASIC_6502_ARTIFACTS`
to a directory to keep both screenshots and the edited project.
