---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [cdp1802, cosmac, elf, front-panel, q-output, ef-switch]
---
## What you see
An RCA CDP1802 COSMAC ELF front panel: a CDP1802 CPU, a 62256 SRAM holding the ELF's 256-byte page on MA0-MA7, an EF1 front-panel switch with a 10k pulldown, and a green LED driven from the CPU's Q output through 330 ohms. The loaded ROM image is the seven-byte-style blink loop with a software delay: it toggles Q high and low while EF1 stays open, and if EF1 is closed it branches to the IDL instruction and stops.

## Try this
1. Click **Run**. With **EF1** open (low) the CPU runs the blink program: SEQ sets Q high, REQ clears Q low, and the two nested delay loops make the green LED blink.
2. Click **EF1** in **Controller** to close the switch (high). On the next pass through the branch at 0000h the 1802 jumps to IDL and the Q output holds its current state. Open **EF1** again and the CPU stays in IDL until you reset or reload the program.
3. Open **Debugger** and inspect R0-RF, D, DF, Q and the EF input levels. The program uses R1 and R2 as nested delay counters and stops at IDL rather than HLT.
4. Find the 62256 address wiring: only MA0-MA7 are connected and A8-A14 are tied to ground, so the page wraps every 256 bytes, exactly like the COSMAC ELF's 256-byte RAM.

## What is going on
The CDP1802 is an early 8-bit CMOS microprocessor with sixteen 16-bit registers, a single-bit Q output and four EF input pins. There is no separate program counter in the usual sense: any register can act as the PC by selecting it with P, and short branches test Q, D, DF or EF1-EF4. The COSMAC ELF uses Q for its audio/visual output and EF switches for front-panel input. Here the program sets Q with SEQ, clears it with REQ, spends time in two loops that decrement R2 and R1, and repeats; closing EF1 makes the B1 branch at address 0000h reach IDL, which stops the clock until reset.

## Why it matters
The COSMAC ELF was a landmark hobbyist computer because it needed only a handful of chips: an 1802, some RAM and front-panel switches and LEDs. Its Q output can drive a speaker or an LED directly, and its branch-on-EF design makes a single switch a complete front-panel control. Learning to read these tiny register loops is a direct path to understanding how early microprocessors did so much with so little.
