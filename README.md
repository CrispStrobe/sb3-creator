# sb3-creator

sb3-creator converts Brickwright pseudocode to Scratch 3 projects. The same
compiler supplies Brickwright with text generators, source readers and a
shared program representation for supported conversions between text and
blocks.

[Open the live editor](https://crispstrobe.github.io/sb3-creator/) to load
an example, edit its pseudocode, and download an `.sb3` you can open in
Brickwright or Scratch.

## Quickstart

Use Node.js 26 from `.nvmrc`. From the checkout, install the locked dependencies
and start the development editor at http://localhost:5173.

```sh
npm ci
npm run dev
```

To run the compiler from the terminal, save a pseudocode program such as the
one below as `hello.txt`.

```text
SPRITE Greeter:
  WHEN flag clicked:
    say "Hello!"
```

```sh
node bin/sb3c.mjs --check hello.txt
node bin/sb3c.mjs hello.txt hello.sb3
```

## Choose a workflow

| I want to | Start here |
| --- | --- |
| Write pseudocode and compile a Scratch project | [Language and compiler walkthrough](docs/WORKFLOWS.md#write-and-compile-pseudocode) |
| Edit generated source and bring it back into blocks | [Conversion and diagnostics](docs/WORKFLOWS.md#convert-and-round-trip-a-program) |
| Generate desktop or device C | [C target selection](docs/WORKFLOWS.md#two-c-targets) |
| Work with Cowgol or BBC BASIC source | [Cowgol conversion](docs/COWGOL-CONVERSION.md) and [CrispBASIC generation](docs/CRISPBASIC-GENERATION.md) |
| Package a game for the web or pygame | [Game export](docs/GAME-EXPORT.md) |
| Test a change or update Brickwright's compiler pin | [Development and adoption](docs/WORKFLOWS.md#develop-and-test-a-change) |

## Licence

MPL-2.0 — see [LICENSE](LICENSE).

Attribution is required, and changes to these files stay open. The code may
still be combined into a larger work distributed under other terms, which is
what keeps app-store distribution possible.

## Affiliation and trademarks

sb3-creator is an independent project and is not affiliated with, authorized by,
or endorsed by Scratch / MIT, nor by STC, the Micro:bit Educational Foundation,
Raspberry Pi, or any other company whose hardware or software it targets or names
for compatibility. Those names identify compatible targets only; all trademarks
belong to their respective owners.
