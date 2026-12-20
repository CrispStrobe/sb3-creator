# lab32-line-follower — expected behaviour

## Circuit

A drawn line-following robot with no microcontroller: three 10 kΩ
potentiometers model the left, centre and right line sensors between VCC and
GND; a 10 kΩ/10 kΩ divider provides the 2.5 V reference. Two LM393 dual
comparators compare each sensor against the reference. Their open-collector
outputs have 10 kΩ pull-ups to VCC and drive a 74HC32 OR gate (the spare gate
inputs/outputs are tied low). One dual H-bridge has both enables tied to VCC,
IN2/IN4 tied to GND, and switches OUT1/OUT2 and OUT3/OUT4 across two DC
motors. The OR gate output left wheel drive is `center OR right`; the right
wheel drive is `center OR left`.

## Controls

The Controller face has three sliders bound to the sensor potentiometers:
left, centre and right, each 0..1 (0 = dark, 1 = bright line, 0.5 = 2.5 V
threshold). Initial values are left 0.2, centre 0.8, right 0.2.

## Observable behaviour

- For each sensor above 0.5 its comparator output is high (pulled up); below
  0.5 the open-collector comparator pulls the bit low. The 74HC32 outputs are
  `leftDrive = center || right` and `rightDrive = center || left` for all eight
  sensor combinations.
- Centre sensor high with left/right low drives both H-bridge halves forward;
  both motors spin forward with equal speed after a few milliseconds and the
  robot goes straight.
- Left sensor high with centre/right low brakes the left motor while the right
  motor runs forward, so the robot turns left toward the line. Right sensor
  high with the other two low mirrors this: the left motor runs and the right
  motor brakes, so the robot turns right.
- With all three sensors dark both motor drives are low and both motors brake;
  after 20 ms both are stopped, and returning the centre sensor to the line
  spins both forward again.
- The response is purely electrical: changing a sensor slider changes the
  comparator bit, the OR-gate output and the motor direction without software.
