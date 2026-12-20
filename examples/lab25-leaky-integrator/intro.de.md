---
level: advanced
age: 14+
prereqs: [lab-opamp-integrator]
teaches: [op-amp, integrator, first-order, time-constant, saturation]
---
## Was du siehst
Ein invertierender Op-Amp-Leaky-Integrator erster Ordnung: Ein LM358 läuft an +5 V / −5 V, mit einem 10-kΩ-Eingangswiderstand RIN zum invertierenden Eingang, einem 10-kΩ-Rückkopplungswiderstand RF und einem 0,2-µF-Kondensator CF vom Ausgang zurück zum invertierenden Eingang; der nicht-invertierende Eingang liegt auf Masse. Eine −1-V-Quelle wird über **Input step** auf RIN geschaltet, während ein 10-kΩ-Pulldown den Eingang bei offenem Schalter auf 0 V zieht. Ein zweiter Schalter **High gain** legt 1 kΩ parallel zu RIN. Ein analoges Messgerät zeigt die Ausgangsspannung.

## Probier das aus
1. Klicke mit beiden Schaltern offen auf **Run**. Der Kondensator ist ungeladen und der Ausgang liegt bei 0 V.
2. Klicke auf **Input step**, um −1 V über 10 kΩ an den invertierenden Eingang zu legen. Der Ausgang steigt von 0 V in Richtung +1 V (Verstärkung −RF/RIN = −1) und erreicht nach einer Zeitkonstanten τ = RF·CF = 10 kΩ × 0,2 µF = 2 ms etwa 63 % des Endwerts sowie nach zwei Zeitkonstanten (4 ms) etwa 86 %. Beobachte das Messgerät.
3. Klicke erneut auf **Input step**, um die Quelle zu entfernen. Der Eingang geht über den Pulldown auf 0 V zurück, und der Ausgang fällt in Richtung 0 V: Nach 2 ms sind noch etwa 37 % übrig, nach weiteren 2 ms etwa 14 % — dieselbe Zeitkonstante von 2 ms in beiden Richtungen.
4. Klicke **Input step** und **High gain** gemeinsam. Der 1-kΩ-Widerstand parallel zu 10 kΩ ergibt einen Eingangswiderstand von etwa 909 Ω, also eine Zielverstärkung von etwa 11. Der Verstärker möchte etwa +11 V ausgeben, läuft aber an +5 V. Der Ausgang sättigt bei etwa 3,4 V, deutlich unter der +5-V-Schiene, und das Messgerät steigt nicht weiter.
5. Öffne beide Schalter und beobachte, wie der gesättigte Ausgang über RF und CF wieder auf 0 V entlädt. Die Nadel fällt vom geklemmten Wert statt vom 11-V-Ziel — die Schaltung hat nur gespeichert, was der Ausgang erreichen konnte.

## Was passiert da
Ein idealer Op-Amp mit Gegenkopplung hält seinen invertierenden Eingang auf demselben Potenzial wie den nicht-invertierenden, hier 0 V. Der Eingangsstrom durch RIN wird daher von V_IN und RIN bestimmt; da der invertierende Knoten keinen Strom aufnimmt, fließt dieser Strom durch die RF/CF-Rückkopplung. Mit Widerstand und Kondensator parallel im Rückkopplungszweig erfüllt der Ausgang die Differentialgleichung dV_out/dt + V_out/(RF·CF) = −V_IN/(RIN·CF): ein Leaky-Integrator. Mit V_IN = −1 V ist der Endwert −(−1)·RF/RIN = +1 V und die Zeitkonstante τ = RF·CF = 2 ms, also lautet die Sprungantwort 1 − e^(−t/τ) und beim Zurückgehen des Eingangs auf 0 V klingt der Ausgang als e^(−t/τ) ab. Ein zusätzlicher 1-kΩ-Widerstand parallel zu RIN erhöht die Verstärkung auf ~11; der Ausgang stößt an den oberen Ausgangshub des LM358 (etwa 3,4 V bei 5 V Versorgung). Das ist Sättigung: Die Rückkopplung kann den invertierenden Knoten nicht weiter in Richtung Zielwert ziehen, der Verstärkerausgang klemmt und die Kondensatorspannung ändert sich nicht mehr.

## Warum das wichtig ist
Op-Amp-Schaltungen erster Ordnung sind Bausteine von Analogrechnern, Filtern und Regelkreisen. Dieselbe Zeitkonstante beschreibt Auf- und Entladen, und der Vergleich der Messwerte nach einer und zwei Zeitkonstanten mit e^(−1) und e^(−2) prüft, ob das reale Verhalten zur Differentialgleichung passt. Sättigung ist ebenso wichtig: Ein realer Verstärker kann nicht über seine Versorgungsschienen schwingen, daher klemmen Verstärkungseinstellungen, die mehr Aussteuerung verlangen, einfach und verlieren Information.
