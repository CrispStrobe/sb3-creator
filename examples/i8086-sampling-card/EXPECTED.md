# i8086-sampling-card — expected behaviour

## Circuit

A drawn 8088 sampling card: 8088 CPU, 62256 SRAM at 00000h-1FFFFh, 28C256 ROM
at E0000h-FFFFFh (the reset vector), an ADC0809 at I/O ports 0300h-030Fh,
a DAC0832 at 0310h-031Fh, and an 8255 PPI at 0320h-032Fh. A 74HC138 +
74HC00 + 74HC32 + 74HC04 decode tree selects the three cards. Two 10k
potentiometers divide VCC to ADC channels in0 and in1; ADC REF+ is VCC and
REF- is GND. PPI port A bit 0 is wired to a clickable switch with a 10k
pulldown, and PPI port B drives eight LEDs through 330 ohm resistors.

## Program

The gallery ROM is assembled from main.s. It configures the 8255 for port A
input and port B output, then loops: read PA0, write to
ADC channel port 0300h (channel 0) or 0301h (channel 1), poll ADC status port 0308h until the EOC bit (bit 0) is set,
read the ADC code from port 0300h, write it to PPI port 0321h (LEDs) and to
DAC port 0310h, and repeat.

## Observable behaviour

- The extractor decodes RAM 00000h-1FFFFh, ROM E0000h-FFFFFh, and the
  ADC, DAC and PPI chips at ports 0300h, 0310h and 0320h.
- With the channel switch open (PA0=0), the program samples ADC channel 0.
  Setting the ADC0 potentiometer to 0.0, 0.5 or 1.0 produces a sampled code
  near 0, 128 or 255; the port B LEDs show that byte and the DAC receives
  the same code.
- Closing the channel switch (PA0=1) selects ADC channel 1; the sampled
  value follows the ADC1 potentiometer independently of channel 0.
- The EOC polling loop is observable: before the conversion deadline the
  status bit is 0, and only after the conversion completes does the program
  read a new code and update the LEDs/DAC. Removing the EOC wire leaves the
  loop waiting without updating outputs.
