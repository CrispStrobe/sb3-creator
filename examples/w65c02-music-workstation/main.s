; SPDX-License-Identifier: BSD-3-Clause
; w65c02-music-workstation — readable, executable 65C02 assembly profile.
; Same map and ordered register writes as program.bw and program.c:
;   $4000/$4001 AY-3-8912 select/data, $6000/$6001 TMS9918A data/control,
;   $7000-$7003 W65C22 ORB/ORA/DDRB/DDRA, ROM at $8000 with reset vector.
.setcpu "65C02"

AY_SELECT = $4000
AY_DATA   = $4001
VDP_DATA  = $6000
VDP_CTRL  = $6001
VIA_ORB   = $7000
VIA_ORA   = $7001
VIA_DDRB  = $7002
VIA_DDRA  = $7003

key  = $10
last = $11
keys = $12

.segment "CODE"
reset:
        sei
        cld
        ldx #$FF
        txs

        lda #$FF
        sta VIA_DDRB
        lda #$55
        sta VIA_ORB
        lda #$00
        sta VIA_DDRA

        ; AY: R1=0, R7=$3E, R8=0, R0=71
        lda #1
        sta AY_SELECT
        lda #0
        sta AY_DATA
        lda #7
        sta AY_SELECT
        lda #$3E
        sta AY_DATA
        lda #8
        sta AY_SELECT
        lda #0
        sta AY_DATA
        lda #0
        sta AY_SELECT
        lda #71
        sta AY_DATA

        ; TMS9918A text mode registers 1,2,4,7 = $D0,$00,$01,$F1
        lda #$D0
        sta VDP_CTRL
        lda #$81
        sta VDP_CTRL
        lda #$00
        sta VDP_CTRL
        lda #$82
        sta VDP_CTRL
        lda #$01
        sta VDP_CTRL
        lda #$84
        sta VDP_CTRL
        lda #$F1
        sta VDP_CTRL
        lda #$87
        sta VDP_CTRL

        ; Name-table cell 0 = character 1
        lda #$00
        sta VDP_CTRL
        lda #$40
        sta VDP_CTRL
        lda #$01
        sta VDP_DATA

        ; Character 1 glyph rows at VRAM $0808, one address/data sequence per
        ; row to match the blocks generator's bw_vdp_vram trace exactly.
        ldx #0
glyph_loop:
        txa
        ora #$08
        sta VDP_CTRL           ; low address byte ($08 + row)
        lda #$48
        sta VDP_CTRL           ; $40 | high address byte ($08)
        lda note_glyph,x
        sta VDP_DATA
        inx
        cpx #8
        bne glyph_loop

        lda #$FF
        sta last

main_loop:
        lda #$FF
        sta key
        lda VIA_ORA
        sta keys
        and #$08
        bne try_key2
        lda #3
        sta key
        bra check_key
try_key2:
        lda keys
        and #$04
        bne try_key1
        lda #2
        sta key
        bra check_key
try_key1:
        lda keys
        and #$02
        bne try_key0
        lda #1
        sta key
        bra check_key
try_key0:
        lda keys
        and #$01
        bne check_key
        lda #0
        sta key

check_key:
        lda key
        cmp last
        beq main_loop
        sta last
        cmp #$FF
        bne key_pressed
        lda #$55
        sta VIA_ORB
        lda #8
        sta AY_SELECT
        lda #0
        sta AY_DATA
        bra main_loop

key_pressed:
        lda key
        ora #$10
        sta VIA_ORB
        lda #0
        sta AY_SELECT
        ldx key
        lda periods,x
        sta AY_DATA
        lda #8
        sta AY_SELECT
        lda #15
        sta AY_DATA
        bra main_loop

note_glyph:
        .byte $10, $18, $14, $10, $10, $70, $70, $00
periods:
        .byte 71, 60, 55, 48

.segment "VECTORS"
        .addr reset, reset, reset
