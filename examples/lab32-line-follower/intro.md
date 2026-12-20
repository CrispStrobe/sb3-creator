---
level: intermediate
age: 12+
prereqs: [comparators]
teaches: [lm393, comparator, 74hc32, h-bridge, motor, control]
---
## What you see
A line-following robot built from three analog line sensors, two LM393 comparators, a 74HC32 OR gate, one dual H-bridge and two DC motors — with no microcontroller. Three potentiometers model the left, centre and right sensors: each wiper can be slid between 0 (dark) and 1 (bright line), covering the 0–5 V sensor range. A 10 kΩ/10 kΩ divider makes a fixed 2.5 V reference. Each comparator compares a sensor against that reference and pulls its open-collector output low when the sensor is dark; 10 kΩ pull-ups turn the released outputs into clean logic levels. The 74HC32 OR gates combine the sensors so that the centre sensor drives both wheels, the left sensor stops the left wheel while the right wheel keeps going, the right sensor does the mirror image, and all-dark brakes both motors.

## Try this
1. With the sliders at their starting positions (left 0.2, centre 0.8, right 0.2) the centre sensor is above 2.5 V: both comparator bits are arranged to drive both wheels forward, and both motors spin together.
2. Drag **Center sensor** below 0.5 (dark) and **Left sensor** above 0.5 (line). The left comparator output goes high, the left H-bridge input is no longer driven, and the left wheel brakes to a stop while the right wheel keeps turning — the robot turns left to re-center on the line.
3. Mirror the inputs: center low, right high, left low. Now the right wheel brakes and the left wheel drives forward, turning the robot right.
4. Move all three sensors below 0.5: both comparator bits go low, both H-bridge inputs go low, and the motors brake to rest (the lost-line stop). Return the centre sensor above 0.5 and both wheels spin up again.
5. Notice why there is no program: the decision is purely electrical. The LM393's open-collector outputs and pull-ups form the threshold detectors, the OR gates compute `left = center OR right` and `right = center OR left`, and the H-bridge turns those logic levels into motor polarity and braking.

## What is going on
An LM393 is a dual voltage comparator with open-collector outputs: when the non-inverting input is above the inverting reference the output transistor turns off and the pull-up resistor raises the node to logic high; when the sensor is below the reference the transistor pulls the node low. One LM393 provides two comparators, so two chips cover all three sensors (one half is spare and tied to ground). The 74HC32 is a quad 2-input OR gate; two of its gates feed the H-bridge inputs. The H-bridge has two halves, each with an enable and two direction inputs: enable high with IN1 high and IN2 low drives the motor forward across OUT1/OUT2, while both inputs low brake the winding. Because the left enable/in2 pair is strapped for forward-only operation, removing the left OR gate's high signal lets that half-bridge fall into brake mode, which is exactly the steering behavior of a small line-following robot.

## Why it matters
Line followers were one of the first widely built autonomous mobile robots, and their control loop is a clean example of analog sensing followed by combinational logic and power electronics. The same three-stage structure — threshold sensor, boolean steering rule, H-bridge actuator — appears in industrial edge guidance, robot sumo rings and classroom mobile robots. Testing it interactively shows how sensor threshold, boolean steering and motor braking interact without software hiding the wiring.
