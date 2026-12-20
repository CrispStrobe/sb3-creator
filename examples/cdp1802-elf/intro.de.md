---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [cdp1802, cosmac, elf, front-panel, q-output, ef-switch]
---
## Was du siehst
Ein RCA-CDP1802-COSMAC-ELF-Frontpanel: ein CDP1802, ein 62256-SRAM für die 256-Byte-Seite des ELF über MA0-MA7, ein EF1-Schalter mit 10-kOhm-Pulldown und eine grüne LED am Q-Ausgang über 330 Ohm. Das geladene ROM-Abbild ist eine Blinkschleife mit Software-Verzögerung: Solange EF1 offen bleibt, schaltet sie Q zwischen High und Low um; ist EF1 geschlossen, springt sie zur IDL-Instruktion und bleibt stehen.

## Probier das aus
1. Klicke auf **Run**. Bei offenem **EF1** (Low) läuft die Blinkschleife: SEQ setzt Q hoch, REQ setzt Q niedrig, und zwei verschachtelte Warteschleifen lassen die grüne LED blinken.
2. Klicke in **Controller** auf **EF1**, um den Schalter zu schließen (High). Beim nächsten Durchlauf des Branches bei 0000h springt der 1802 auf IDL und der Q-Ausgang behält seinen Zustand. Öffne **EF1** wieder: Die CPU bleibt bis zu einem Reset im IDL-Zustand.
3. Öffne den **Debugger** und prüfe R0-RF, D, DF, Q und die EF-Eingänge. Das Programm nutzt R1 und R2 als verschachtelte Zähler und hält bei IDL an.
4. Betrachte die Adressverdrahtung des 62256: Nur MA0-MA7 sind verbunden, A8-A14 liegen an Masse, daher wiederholt sich die Seite alle 256 Bytes – genau wie beim 256-Byte-RAM des COSMAC ELF.

## Was passiert da
Der CDP1802 ist ein früher 8-Bit-CMOS-Mikroprozessor mit sechzehn 16-Bit-Registern, einem einbitigen Q-Ausgang und vier EF-Eingangspins. Einen separaten Programmzähler im üblichen Sinn gibt es nicht: Jedes Register kann über P als PC dienen, und kurze Sprünge testen Q, D, DF oder EF1-EF4. Der COSMAC ELF nutzt Q als Audio-/Bildausgabe und EF-Schalter als Frontplatteneingabe. Hier setzt SEQ Q, REQ löscht es, zwei Schleifen über R2 und R1 erzeugen eine Verzögerung; ein geschlossenes EF1 lässt den B1-Sprung bei Adresse 0000h IDL erreichen, das die CPU bis zum Reset anhält.

## Warum das wichtig ist
Der COSMAC ELF war ein Meilenstein unter den Heimcomputern, weil er mit wenigen Bauteilen auskam: ein 1802, etwas RAM und Frontplattenschalter und LEDs. Sein Q-Ausgang kann direkt einen Lautsprecher oder eine LED treiben, und die Sprünge auf EF-Pins machen einen einzigen Schalter zur vollständigen Frontplattensteuerung. Diese kleinen Registerschleifen zu lesen zeigt direkt, wie frühe Mikroprozessoren mit wenig Hardware so viel erreichten.
