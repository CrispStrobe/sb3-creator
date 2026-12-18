---
level: advanced
age: 16+
prereqs: [z80-bench]
teaches: [z80-cpu, crtc, text-terminal, ps2-keyboard, shared-ram]
---
## Was du siehst

Ein Z80-Breadboard-Computer mit 40-Spalten-Textanzeige und serieller Konsole.
Das ROM programmiert den MC6845 über die Ports `$00/$01`, schreibt `A` in den
gemeinsamen Bildschirm-RAM ab `$F000` und sendet `K` über die MC6850-ACIA.
Der Bildschirm ist 320 × 200 groß und nutzt den freien FUNSCII-Zeichensatz.

## Probiere aus

1. Klicke auf Starten und suche das `A` auf dem CRTC-Bildschirm und `K` in der
   seriellen Konsole; das Machine-Status-Widget meldet die 40×25×8-Geometrie
   und das PS/2-Scanbyte.
2. Tippe auf der Tastatur: Das PS/2-Scanbyte landet bei `$F001`, ersetzt das
   angezeigte Zeichen bei `$F000` und aktualisiert das Status-Widget.
3. Stelle die Anzeige über Register R1 des CRTC auf 40 Spalten um und
   beobachte die Änderung der Bildbreite.

## So funktioniert es

- Der Z80 holt Befehle aus dem ROM bei `$0000–$7FFF` und nutzt RAM ab
  `$8000`. 74HC00-Gatter dekodieren `/MREQ` und `/IORQ`.
- `$00/$01` ist das Adress-/Datenpaar des MC6845. Sein Bildpuffer ist das
  gemeinsame RAM-Fenster ab `$F000`; ein CPU-Schreibzugriff erscheint ohne
  Kopie auf dem Bildschirm. Fehlt das Zeichen-ROM, warnen Oberfläche und
  Video-Schnittstelle vor den Ersatzzeichen.
- `$40` liest den 74HC244-Puffer des 9-poligen parallelen PS/2-Tastaturmoduls.
  Sein DA-Signal (Daten verfügbar) wird über ein freies 74HC00-Gatter auf den
  `/INT`-Eingang des Z80 invertiert und steuert die Erfassung; fehlt DA,
  liest der Tastaturpuffer blind. `$80–$FF` hält die bestehende serielle ACIA
  funktionsfähig.

[Originaler Z80-Assemblerquelltext](main.s)

## Verdrahtung prüfen

```sh
node overlay/scratch-gui/examples/z80-text-terminal/check-extract.mjs
```
