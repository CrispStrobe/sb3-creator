---
level: advanced
age: 16+
prereqs: [eater6502-vdp-hello]
teaches: [w65c02, ay-3-8912, tms9918, via, sound, video]
---
## Was du siehst

Ein W65C02-Breadboard-Arbeitsplatz mit AY-3-8912-Soundchip, TMS9918A-Video und
W65C22-VIA. Das ROM installiert die Zuordnung `$4000/$6000/$7000`, zeichnet
im TMS9918-Textmodus eine 13-Pixel-Note und lässt `$55` an VIA-Port B stehen.
Klicke auf das Video und halte eine Pfeil-/WASD-Taste, um einen Ton zu spielen.

## Probiere aus

1. Starte die Simulation: Der Bildschirm zeigt die Note, das Audio-Widget
   listet die drei AY-Stimmen als still und VIA B als `$55`, und das
   VIA-Status-Widget zeigt die Port-A-Tastenleitungen.
2. Klicke auf die Anzeige und halte Taste 0 (unten/W): VIA Status zeigt die
   gedrückte Taste und VIA B `$10`; das Audio-Widget zeigt AY-Stimme A aktiv
   bei 440 Hz.
3. Halte eine zweite Taste dazu: Die höhere Taste gewinnt, die AY-Periode
   ändert sich, und nach dem Loslassen gilt wieder die gehaltene Taste.
4. Lass alle Tasten los: Port B kehrt zu `$55` zurück, der Ton verstummt.

## So funktioniert es

- 74HC00-Gatter dekodieren A15/A14 für RAM/ROM, A13/A12 für das
  `$4000-$5FFF`-AY-Fenster, `$6000-$6FFF` für den TMS9918 und `$7000-$7FFF`
  für die VIA.
- BDIR/BC1 des AY entstehen aus AY-Select, `R/W` und A0: `$4000` wählt ein
  Register, `$4001` schreibt den Wert.
- Der TMS9918-Textmodus setzt Zeichen 1 in die erste Zelle der Name-Tabelle
  und lädt seine acht Glyph-Zeilen bei VRAM `$0808`; VIA-Port-A-Bits 0–3
  sind aktiv niedrige Tasten, die das ROM abfragt.

[65C02-Assembler](main.s) · [C-Quelltext](program.c) · [Linker-Konfiguration](rom.cfg) · [Quellprofile](profiles.json)

## Verdrahtung prüfen

```sh
node overlay/scratch-gui/examples/w65c02-music-workstation/check-extract.mjs
```
