---
level: beginner
age: 10+
teaches: [led-matrix, max7219, spi, pixel]
---
## What you see
A bar of eight lit pixels moves across the 8×8 matrix. Watch the matrix
on the circuit canvas as the program runs.

## Try this
1. Choose a chip and language, then switch to **Sim mode**. Watch the
   bar move on the matrix.
2. To edit a source-language version, open **Code**. Change the pattern
   byte from 255 to 129 to light just the two end pixels, then choose
   **Run in Circuit**.

## What is going on
The program sets the brightness, turns off digit decoding, and tells the
MAX7219 to scan all eight rows. It sends each row address and an eight-bit
pixel pattern over DIN, CLK, and LOAD. Every 200 ms it clears the old
pattern and lights the next row.

## Why it matters
LED matrices are used for scrolling text, simple graphics, and status
indicators. The MAX7219 handles multiplexing so the MCU only sends data.
