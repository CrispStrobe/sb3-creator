; cdp1802-elf — RCA CDP1802 COSMAC ELF front panel
; 256-byte page on MA0-MA7; EF1 switch: open (low) runs, closed (high) -> IDL.
; Q output drives the green LED; R1/R2 hold nested software delay counts.
; Opcode listing (hand assembled):
0000  34 22       B1 IDL      ; if EF1=1 jump to IDL
0002  7B          SEQ         ; Q=1
0003  F8 08       LDI 8       ; outer loop count
0005  A1          PLO R1
0006  F8 FF       LDI 255     ; inner loop count
0008  A2          PLO R2
0009  22          DEC R2
000A  82          GLO R2
000B  3A 09       BNZ 0009h
000D  21          DEC R1
000E  81          GLO R1
000F  3A 06       BNZ 0006h
0011  7A          REQ         ; Q=0
0012  F8 08       LDI 8
0014  A1          PLO R1
0015  F8 FF       LDI 255
0017  A2          PLO R2
0018  22          DEC R2
0019  82          GLO R2
001A  3A 18       BNZ 0018h
001C  21          DEC R1
001D  81          GLO R1
001E  3A 15       BNZ 0015h
0020  30 00       BR 0000h    ; back to the EF1 check
0022  00          IDL
        END
