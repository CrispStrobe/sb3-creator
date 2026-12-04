---
level: beginner
age: 8+
prereqs: []
teaches: [ohms-law, resistance, current]
---

## Was du siehst

Eine Spannungsquelle, ein Widerstand und eine LED sind in Reihe geschaltet. Die
Spannung ueber dem Widerstand und der Strom durch die Schaltung werden
angezeigt. Das ist die einfachste vollstaendige Schaltung ueberhaupt: eine
Quelle, eine Last und ein Draht, der sie verbindet.

## Probier das aus

1. Klick auf **Sim** und lies die Spannung ueber dem Widerstand und den Strom
   durch die Schaltung ab.
2. Verdopple den Widerstandswert. Vergleiche den neuen Strom mit der
   Hälfte des ursprünglichen Stroms und prüfe die Spannung an der LED.
3. Halbiere den ursprünglichen Widerstandswert. Vergleiche den neuen Strom
   mit dem Doppelten des ersten Messwerts. Teile jeweils die gemessene
   Spannung am Widerstand durch seinen Wert und prüfe damit den Strom.

## Was passiert hier

Das Ohmsche Gesetz sagt, dass der Strom gleich der Spannung geteilt durch den
Widerstand ist (I = U / R). Am Widerstand liegt die Versorgungsspannung
abzüglich der Durchlassspannung der LED an, die vom Strom abhängt. Der
Nennwert von 2,0 V liefert eine erste Schätzung. In dieser Simulation bei
5 V und 1 kΩ fallen an der LED etwa 1,75 V ab und es fließen etwa 3,25 mA.
Das Ohmsche Gesetz gilt für den Widerstand an jedem Arbeitspunkt. Die
angenommene Halbierung oder Verdopplung des Stroms setzt eine konstante
Spannung am Widerstand voraus.

## Warum das wichtig ist

Jede Schaltungsberechnung beginnt mit dem Ohmschen Gesetz. Einen Widerstand fuer
eine LED waehlen, ein Netzteil dimensionieren, verstehen, warum ein Draht heiss
wird -- alles fuehrt zurueck auf U = I * R. Es sind drei Buchstaben, und es ist
das Fundament fuer alles andere in der Elektronik.

## Weiter geht's

- **Widerstaende zusammenschalten:**
  [35-series-resistors](../35-series-resistors) -- was passiert, wenn man zwei
  Widerstaende hintereinander schaltet.
- **Die LED ohne ihren Widerstand:**
  [31-no-resistor-led](../31-no-resistor-led) -- warum das Weglassen von R
  zerstoererisch ist.
- **Zum Ausprobieren:** Probiere bei festem Widerstand Versorgungsspannungen von
  3,3 V und 5 V. Berechne den erwarteten Strom fuer beide, bevor du simulierst,
  und pruefe dann nach. Wenn deine Vorhersage daneben liegt, denk daran, zuerst
  die Flussspannung der LED abzuziehen.
