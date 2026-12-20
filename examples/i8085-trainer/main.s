; i8085-trainer — Intel 8085 trainer with latched multiplexed bus
; ROM is 32 KiB at 0000-7FFF (reset at 0000); RAM is 32 KiB at 8000-FFFF.
; A 74HC373 latches AD0-AD7 on ALE. A 74HC244 input buffer on port 42h reads
; eight switches and a 74HC374 output latch on port 42h drives eight LEDs.
        ORG 0000h
START:
        MVI A, 5Ah
        STA 8000h       ; mark the RAM page through the latched address bus
LOOP:
        IN  42h         ; sample the 74HC244 input buffer
        OUT 42h         ; update the 74HC374 LED latch
        JMP LOOP
        END
