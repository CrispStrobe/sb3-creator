; z80-timer-sound-storage — Z80 timer, AY sound and CompactFlash card trainer
; ROM 0000-7FFF, RAM 8000-FFFF. CTC 10h-13h, AY 20h/21h, CF 30h-37h,
; 74HC374 LED latch 40h, 74HC244 switch buffer 50h.
START:
        LD SP, 0FFFFh
        LD A, 00h
        LD (8000h), A
        LD A, 02h
        LD (8001h), A       ; IM 2 vector table -> ISR at 0200h
        LD A, 80h
        LD I, A
        IM 2
        LD A, 00h
        OUT (10h), A        ; CTC vector base 0
        LD A, 85h
        OUT (10h), A        ; channel 0 timer, IE, prescale 16, TC follows
        LD A, 50
        OUT (10h), A        ; 50 * 16 = 800 cycles / interrupt
        LD A, 00h
        OUT (20h), A
        LD A, 100
        OUT (21h), A
        LD A, 01h
        OUT (20h), A
        XOR A
        OUT (21h), A
        LD A, 07h
        OUT (20h), A
        LD A, 3Eh
        OUT (21h), A
        LD A, 08h
        OUT (20h), A
        LD A, 0Fh
        OUT (21h), A
        XOR A
        OUT (33h), A        ; LBA0
        OUT (34h), A        ; LBA1
        OUT (35h), A        ; LBA2
        LD A, 30h
        OUT (37h), A        ; WRITE SECTORS
        LD A, 100
        OUT (30h), A        ; save AY tone period low
        XOR A
        OUT (30h), A        ; save tone period high
        LD A, 3Eh
        OUT (30h), A        ; save mixer
        LD A, 0Fh
        OUT (30h), A        ; save volume
        LD BC, 01FCh
SAVETAIL:
        XOR A
        OUT (30h), A
        DEC BC
        LD A, B
        OR C
        JR NZ, SAVETAIL
        EI
LOOP:
        IN A, (50h)
        OUT (40h), A
        JR LOOP

        ORG 0200h
ISR:
        PUSH AF
        PUSH BC
        PUSH HL
        LD A, (8002h)
        INC A
        LD (8002h), A
        AND 01h
        JR Z, EVEN
        LD A, 96            ; 150 -> 208 Hz
        JR HAVE
EVEN:
        LD A, 64            ; 100 -> 313 Hz
HAVE:
        LD B, A
        LD A, 00h
        OUT (20h), A
        LD A, B
        OUT (21h), A
        LD A, 01h
        OUT (20h), A
        XOR A
        OUT (21h), A
        EI
        POP HL
        POP BC
        POP AF
        RETI
