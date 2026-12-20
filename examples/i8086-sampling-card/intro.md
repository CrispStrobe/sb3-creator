---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [8086, 8088, adc0809, dac0832, 8255-ppi, analog-to-digital]
---
## What you see
An Intel 8088 sampling card on a bus: an ADC0809 8-channel analog-to-digital converter at I/O ports 0300h-030Fh, a DAC0832 8-bit digital-to-analog converter at 0310h-031Fh, and an 8255 PPI at 0320h-032Fh. Two potentiometers divide the 5 V rail down to analog voltages on ADC channels 0 and 1. Eight 74HC logic chips decode memory: 62256 SRAM at 00000h-1FFFFh and 28C256 ROM at E0000h-FFFFFh. The ROM program selects an ADC channel, waits for the end-of-conversion bit, reads the converter code, shows it on eight port B LEDs and writes the same code to the DAC.

## Try this
1. Click **Run**. The **Channel** switch starts open, so the program samples ADC channel 0. Drag the **ADC0 pot** slider to see the eight LEDs change from 00000000 at 0 V toward 11111111 at 5 V.
2. Click **Channel** to close the PA0 switch. The program now selects ADC channel 1; drag **ADC1 pot** and watch the LEDs follow that channel independently.
3. Watch the **LED0**–**LED7** gauges: they mirror the PPI port B output pins, one bit per LED, with LED7 as the most significant bit. Open the **Debugger** and inspect the 8255 output latch, the 8088 I/O trace, and the DAC state.
4. Find the I/O decoder: the 74HC138 at 0320h-enable decodes the sampling-card window, Y0 drives the ADC's ALE/START/OE through an inverter, Y1 selects the DAC, and Y2 selects the 8255. Try the design on paper: removing the EOC wire leaves the wait loop spinning.

## What is going on
The ADC0809 has an internal 8-channel analog multiplexer and a successive-approximation converter. Writing to the channel's own port (0300h for channel 0, 0301h for channel 1; A0-A2 select the mux channel) starts a conversion; the program polls port 0308h until the EOC bit is set, then reads the 8-bit code at port 0300h. The DAC0832 is a double-buffered multiplying DAC: with its transfer and write strobes strapped for direct flow, writing a byte to port 0310h updates its output latch immediately. The 8255 PPI gives the 8088 a parallel switch input on PA0 and an 8-bit LED output on port B, so the sampled byte can be observed without a second converter or a serial terminal. The address decoder uses the 8088's M/IO, A8-A15 and A4-A6 lines to place the ADC, DAC and PPI in a small I/O window at 0300h-037Fh.

## Why it matters
Sampling cards of this shape were how early microcomputers connected to the analog world: a multiplexed ADC for sensors, a DAC for control voltages or sound, and a parallel port for status and user controls. Once you can see a channel select, an EOC poll, and a code crossing from port 0300h to the LEDs and DAC, you have the pattern behind data-acquisition cards, digital audio output, and closed-loop control interfaces.
