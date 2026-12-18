/*
 * w65c02-music-workstation — C source counterpart of rom.bin.
 *
 * The committed ROM is generated from the executable blocks program
 * (program.bw -> generated C -> cc65) by scripts/build-block-roms.mjs; this
 * file documents the same reset sequence as a readable C source profile.
 *
 * Map:
 *   $0000-$3FFF RAM
 *   $4000/$4001 AY-3-8912 register select/data
 *   $6000/$6001 TMS9918A data/control
 *   $7000-$700F W65C22 VIA (A keys, B marker)
 *   $8000-$FFFF ROM
 */

#define AY_SELECT (*(volatile unsigned char *)0x4000u)
#define AY_DATA   (*(volatile unsigned char *)0x4001u)
#define VDP_DATA  (*(volatile unsigned char *)0x6000u)
#define VDP_CTRL  (*(volatile unsigned char *)0x6001u)
#define VIA_ORB   (*(volatile unsigned char *)0x7000u)
#define VIA_ORA   (*(volatile unsigned char *)0x7001u)
#define VIA_DDRB  (*(volatile unsigned char *)0x7002u)
#define VIA_DDRA  (*(volatile unsigned char *)0x7003u)

static void ay_write(unsigned char reg, unsigned char val)
{
    AY_SELECT = reg;
    AY_DATA = val;
}

static void vdp_register(unsigned char reg, unsigned char val)
{
    VDP_CTRL = val;
    VDP_CTRL = (unsigned char)(0x80u | reg);
}

static void vdp_write_addr(unsigned int addr)
{
    VDP_CTRL = (unsigned char)(addr & 0xFFu);
    VDP_CTRL = (unsigned char)(0x40u | ((addr >> 8) & 0x3Fu));
}

static const unsigned char note_glyph[8] = {
    0x10, 0x18, 0x14, 0x10, 0x10, 0x70, 0x70, 0x00
};

static const unsigned char periods[4] = { 71, 60, 55, 48 };

void main(void)
{
    unsigned char key, last = 0xFF;
    unsigned char i;

    VIA_DDRB = 0xFF;
    VIA_ORB = 0x55;           /* resting marker */
    VIA_DDRA = 0x00;          /* PA0-PA3 are active-low keys */

    ay_write(1, 0);           /* AY R1 = 0 */
    ay_write(7, 0x3E);        /* tone A on, noise off */
    ay_write(8, 0);           /* silent until a key is pressed */
    ay_write(0, 71);          /* default period */

    vdp_register(1, 0xD0);    /* text mode, display on, no IRQ */
    vdp_register(2, 0x00);    /* name table */
    vdp_register(4, 0x01);    /* pattern table */
    vdp_register(7, 0xF1);    /* white on black */

    vdp_write_addr(0);        /* name table first cell = character 1 */
    VDP_DATA = 0x01;
    /* Write each glyph row through the same address/data sequence the
       blocks program emits (bw_vdp_vram per byte), so assembly, C and blocks
       agree on the ordered register-write trace as well as the final frame. */
    for (i = 0; i < 8; i++) {
        vdp_write_addr((unsigned int)(0x0808u + i));
        VDP_DATA = note_glyph[i];
    }

    for (;;) {
        if (!(VIA_ORA & 0x08u)) key = 3;
        else if (!(VIA_ORA & 0x04u)) key = 2;
        else if (!(VIA_ORA & 0x02u)) key = 1;
        else if (!(VIA_ORA & 0x01u)) key = 0;
        else key = 0xFF;

        if (key == 0xFF) {
            if (last != 0xFF) {
                last = 0xFF;
                VIA_ORB = 0x55;
                ay_write(8, 0);   /* silence on release */
            }
            continue;
        }
        if (key == last) continue;
        last = key;
        VIA_ORB = (unsigned char)(0x10u | key);
        ay_write(0, periods[key]);
        ay_write(8, 15);      /* tone A volume full */
    }
}
