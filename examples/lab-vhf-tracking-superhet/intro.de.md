# Ein UKW-Superhet, der über das ganze Band mitläuft

Ein FM-Empfänger für das ganze UKW-Rundfunkband, dessen Oszillator aus einem einzelnen HF-Transistor besteht. Eine Abstimmspannung verstellt zwei Schwingkreise, den Antennen- und den Oszillatorkreis. Sie sind so bemessen, dass sie von einem Bandende bis zum anderen 10,7 MHz Abstand halten. Ein Markierungsträger knapp unter dem Band zeigt, wo die Skala anfangen muss.

**Lernziel:** Gleichlauf zweier mit Kapazitätsdioden abgestimmter Kreise, ein Verkürzungskondensator, ein diskreter Colpitts-Oszillator im UKW-Bereich, den Bandanfang mit der Oszillatorspule einstellen

## Was du tun kannst

Klicke auf **Sim** und höre in den Ohrhörer: Der Sender auf 98 MHz spielt einen 1-kHz-Ton. Drehe das **Abstimmpoti** auf etwa 0,15 für den Sender auf 92 MHz (600 Hz) und auf etwa 0,78 für 106 MHz (1,5 kHz). Am unteren Anschlag des Potis hörst du die 400 Hz des Markierungsträgers.

## Was du beobachten kannst

- Jeder Sender liegt an seiner eigenen Stelle des Potis, an beiden Bandenden gleich klar.
- Am unteren Anschlag: der Markierungsträger knapp unter dem Band.
- Ist die Oszillatorspule verstimmt (ihre Induktivität ein paar Prozent daneben), ist der Markierungsträger nicht mehr am Anschlag: Das ganze Band ist verschoben.

## Warum das so ist

Die Kapazität einer Kapazitätsdiode sinkt mit ihrer Sperrspannung. Der Antennenkreis hat einen festen Kondensator parallel zu seiner Diode; das engt seinen Abstimmbereich auf das Frequenzverhältnis des Bandes ein, etwa 1,25. Der Oszillator muss ein etwas kleineres Verhältnis überstreichen, weil seine Frequenz immer 10,7 MHz höher liegt. Ein Verkürzungskondensator (470 pF) in Reihe mit seiner Diode staucht den Bereich gerade so weit. Mit den richtigen Spulen folgen dann beide Kreise demselben Diodengesetz und halten ihren Abstand über das ganze Band. Ohne das würden sie nur bei einer Einstellung übereinstimmen. Die Oszillatorspule legt fest, wo das Band anfängt: ein paar Prozent mehr Induktivität, und der Anschlag landet unter dem Markierungsträger, jeder Sender weiter oben auf der Skala.
