# ACK language generation and conversion plan

Status: documented producer contract; new generators/readers deferred,
2026-11-29. Source inspected: `83d8e519e15080525c26ff6f2d694144de6e42fe`.

The [Brickwright language plan](https://github.com/CrispStrobe/brickwright/blob/main/docs/ACK-LANGUAGE-PLAN.md)
uses the existing [CrispStrobe/ack fork](https://github.com/CrispStrobe/ack), with
compiler work tracked by its
[integration plan](https://github.com/CrispStrobe/ack/blob/default/doc/BRICKWRIGHT-PLAN.md).
No new repository is required. The linked plans name their intended
default-branch destinations; coordinated changes may initially be under review.

## Current boundaries

This repository owns the shared IR, source generators, subset readers and
conversion diagnostics. It does not gain a complete parser for a language when
an external compiler is connected to Brickwright.

| Route | Existing contract | Consequence for ACK |
| --- | --- | --- |
| Host C | Portable C99 with a generated runtime for Scratch-like values and operations. | ACK's ANSI-era C/runtime is not an automatically compatible backend. |
| Device C | Target-specific lowering, headers, memory maps and I/O conventions. | A Z80 or 8086 CPU match does not establish CP/M or DOS ABI compatibility. |
| BBC BASIC / CrispBASIC | Defined generators and qualified reverse-reader subsets; portable programs retain a required-runtime marker. | ACK BASIC is a separate dialect. BBC syntax and simulation procedures must not be silently redirected to it. |
| Source-to-blocks readers | Recognized source shapes with explicit warnings/refusals for unrepresentable constructs. | Successful external compilation does not establish a lossless blocks round trip. |

See [CrispBASIC generation](CRISPBASIC-GENERATION.md), the
[existing C target descriptions](../README.md#two-c-targets-deliberately), and
[upstream adoption rules](UPSTREAM-WIP.md). Those remain authoritative for
current support.

## First phase: authored text can compile independently

The first ACK implementation adds reproducible compiler/qualification helpers
in the fork and media lab. Generalizing Brickwright's existing Pascal compile
service for named languages and DOS86/CP/M remains pending its claim-first
review process. The planned service route can compile authored source
independently of adding an IR lowering or reverse reader here; actual execution
still requires a qualified machine/runtime path.

- [x] Record ownership and the distinction between compilation and conversion.
- [ ] Preserve the user's source and selected dialect in the consumer.
- [ ] Keep **Run**, **Generate from blocks** and **Convert to blocks** as
  separate capabilities. A missing generator/reader should give an explicit
  diagnostic, not an empty translation or invented pseudocode.
- [ ] Expose language/platform support only with the relevant compiler and
  actual guest execution evidence. ACK CP/M floating point is unsupported;
  BASIC execution must be qualified separately from compilation.
- [ ] Retain the current C99 and BBC/CrispBASIC routes and exact producer pins.

This documentation checkpoint adds no new language selector, generator,
reader, runtime marker or shared IR opcode.

## Later generator work: one qualified subset at a time

### 1. Specify the semantic profile

Choose a concrete target and an initial console subset: checked integer values,
assignment, comparisons, bounded loops, procedures and console output are a
reasonable starting proposal. Set numeric widths, truth values, conversion and
overflow rules, string/array bounds, evaluation order and runtime errors before
implementation. Different source languages need different explicit contracts.

An ACK C profile should be named for its accepted ANSI-era dialect and runtime,
not advertised as arbitrary C99. Pascal, Modula-2 and ACK BASIC need independent
syntax and semantic definitions. Hardware verbs need a platform adapter; do not
turn missing hardware operations into empty stubs that appear runnable.

### 2. Implement reusable producers here

Add each generator to the existing IR/generator architecture. Preserve source
maps and actionable refusal messages. Keep the existing host C, device C and
BBC generation defaults intact. Extend capability/claim censuses only for
actually reachable, implemented operations.

For any proposed C99-to-C89 lowering, first inventory the generated runtime's
language and library requirements. Renaming an output file or choosing another
compiler executable cannot supply missing types, arithmetic, allocation or
library behaviour.

### 3. Prove generated programs on the intended machine

Compile the generated source with an exact ACK fork revision and execute the
result through the matching DOS or CP/M runner. Compare independently specified
results with the IR's intended behaviour, including boundary and refusal cases.
Capture generated source, diagnostics, compiler arguments, binary hash, machine
commit, console output, termination and work budgets.

Keep the four distinct questions separate: did generation succeed, did the real
compiler accept it, did the guest run correctly, and did the actual editor
consumer exercise that same producer revision? The same `.com` extension on
DOS and CP/M is not evidence that the same loader can execute both.

### 4. Add reverse conversion only for a declared subset

Start with the emitted source forms and explicitly supported authored edits.
Test both positive round trips and unsupported constructs. Preserve source
locations and refusal details; a source program outside the reader's grammar
must not lose statements on the way to blocks. Full ANSI C, Pascal, Modula-2 or
BASIC round trips are not promised by this plan.

Portable CrispBASIC programs retain their runtime marker and the existing
refusals for other-runtime export. A future ACK profile needs its own qualified
contract; it does not inherit BBC compatibility from the word BASIC.

### 5. Adopt the producer through the existing mechanism

Land and qualify changes here first. Brickwright then reviews the full range
from its previous pin, adopts a full Git SHA, derives its transformed mirrors
and runs the applicable consumer gates. Sibling test-fixture pins and the
application's shipping pin remain distinct authorities. Do not introduce a
second private generator copy or update unrelated pins for this documentation
work.

## Dependencies and later work

Compiler correctness belongs in the ACK fork; service request handling and
editor routing belong in Brickwright; firmware toolchains stay in
`stc-compiler`; BBC semantics remain in `crispbasic`; compiled sample provenance
and actual machine execution belong in the media lab and `bw-board` layers.
New machine targets, a browser-hosted ACK compiler and an EM22 interpreter are
later projects with separate acceptance criteria. They do not grant new IR
semantics or round-trip guarantees by themselves.
