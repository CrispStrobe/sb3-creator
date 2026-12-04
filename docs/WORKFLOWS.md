# Write, convert and test a Brickwright program

## Write and compile pseudocode

Start with the [command-line example](../README.md#quickstart) or choose a
program in the [live editor](https://crispstrobe.github.io/sb3-creator/).
Open the editor's **Syntax Reference** for the accepted syntax. The
parser reports warnings with source line numbers.

- **Structure:** `SPRITE Name:`, `STAGE:`, `# comments`, and explicit scoping with
  `GLOBAL x`, `LOCAL x`, `LIST items` (overrides the legacy magic-name defaults).
- **Assets:** `COSTUME frame2` adds an animation frame, `BACKDROP night` a stage backdrop,
  and `SOUND jump 660` a generated tone (frequency optional). Parser warnings are tagged
  with their source line number, and typo'd sprite references are flagged.
- **Events:** `WHEN flag clicked:`, `WHEN <key> key pressed:`, `WHEN sprite clicked:`,
  `WHEN I receive "msg":`, `WHEN I start as a clone:`.
- **Control:** `FOREVER`, `REPEAT n`, `REPEAT UNTIL cond`, `IF … THEN` / `ELSE`,
  `wait until cond`, `stop all | this script | other scripts in sprite`.
- **Clones & messaging:** `create clone of myself|Sprite`, `delete this clone`,
  `broadcast "m"`, `broadcast "m" and wait`.
- **Expressions:** parentheses and correct precedence, `+ - * /`, `mod`,
  `pick random a to b`, `round`, `sqrt of`, `abs of`, `join`, `letter n of`,
  `length of`, and reporters like `x position`, `size`, `timer`, `answer`,
  `item n of list`, `x position of Sprite` (sensing-of), `current year`, `day of week`.
- **Conditions:** `< <= > >= =`, `and` / `or` / `not`, `touching X`,
  `touching color #hex`, `key X pressed?`, `mouse down?`, `list contains v`.
- **Lists:** `add`, `delete n of`, `delete all of`, `insert … at … of`,
  `replace item … of … with …`, `show/hide list`.
- **Custom blocks:** `DEFINE [FAST] name (arg) <boolArg>:` defines a reusable block
  (FAST = run without screen refresh); call it by name, e.g. `draw box 3 4`. Parameters
  are usable in the body.
- **Music:** `play note`, `play drum`, `rest for … beats`, `set/change tempo`.

Open a generated `.sb3` in Brickwright or Scratch and press the green flag.
Use `--check` when you only need parsing and project-integrity diagnostics.

## Convert and round-trip a program

In Brickwright, choose a supported text representation for your project and
review the generated source. When importing edited source, inspect the reader's
diagnostics and run the resulting project with the same inputs as before.
Readers support specific constructs and runtime calls. Review any declined
declarations, functions or statements before using the reconstructed project.

Python and JavaScript conversion use the supported Scratch runtime operations.
Device routes use their target's pins, libraries and execution rules. See
[Python conversion semantics](PYTHON-CONVERSION-SEMANTICS.md),
[MicroPython driver coverage](MICROPYTHON-DRIVER-COVERAGE.md),
[CrispBASIC generation](CRISPBASIC-GENERATION.md), and
[Cowgol conversion](COWGOL-CONVERSION.md) for their input and output contracts.

## Two C targets

| Target | When to use it |
| --- | --- |
| Host C99 | Use the Scratch-style runtime shim for sprites, lists, and other supported host operations. |
| 8051 device C | Use the device pin bindings and cooperative scheduler with the SDCC/STC toolchain. |

For a generic conversion, pin declarations select the device route.
When calling a specific generator, choose the output that matches the
runtime and board. See the [C front-end](../reference/c-front-end.md),
[C target contract](../reference/c-target.md), and
[ACK language plan](ACK-LANGUAGE-PLAN.md).

## Develop and test a change

Edit the shared parser, generators, readers, examples or contracts here. Use
the [compiler source](../src/utils/sb3Creator.js) and [reference contracts](../reference)
when adding a language feature. A reader change should exercise both accepted
source and the diagnostics for an unsupported form.

```sh
npm ci
npm run test:fast
npm run build
```

Use `npm test` for the full Node test entry point, including headless Scratch VM
execution. Rendered behavior has its own `test:browser` suite. Use an existing
Chromium installation configured for your environment. The
[CI workflow](../.github/workflows/ci.yml) shows how the suites and hosted editor
build fit together. For your own static host, serve `dist/` after `npm run build`
and set the Vite base path for the intended mount point.

Brickwright adopts a reviewed compiler commit and regenerates its vendored
files. The [adoption guide](UPSTREAM-WIP.md) describes the owning repository,
sibling test pins and adoption steps.
