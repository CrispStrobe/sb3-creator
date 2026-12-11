// Device → designer part kind. One table, three consumers.
export const DEVPART = {
  'pico': 'pi_pico',
  'stc12c5a60s2': 'mcu', 'stc89c52rc': 'mcu', 'stc15f2k60s2': 'stc15_mcu',
  'arduino-uno': 'arduino_uno', 'arduino-nano': 'arduino_nano',
  'arduino-mega': 'arduino_mega', 'atmega168p': 'arduino_uno',
  'attiny88': 'attiny88', 'attiny85': 'attiny85',
  'stm32f030': 'stm32f030', 'esp8266': 'mcu',
};

// A device whose package is the generic `mcu` part but not the STC DIP-40
// names itself in the part's params, which is how the designer picks its
// face (bw-circuit-ui getMcuSidecar). Its terminals are lowercase GPIO names.
export const DEVICE_PARAMS = {
  'esp8266': { device: 'esp8266' },
};

// The bench supply for a device whose GPIO is not 5 V. The ESP8266 is a 3.3 V
// part with no on-board regulator in the designer's GPIO interface, which is
// also what bw-circuit-ui's own inference gives it (infer-seated benchVolts).
export const DEVICE_VCC = {
  'esp8266': 3.3,
};

// A device can have more than one electrically equivalent package in the
// designer. DEVPART remains the default generated-bench package; authored
// circuits may deliberately use one of these real package variants.
export const DEVICE_PART_KINDS = {
  'attiny88': new Set(['attiny88', 'attiny88_qfn32']),
};

export const partKindsForDevice = device =>
  DEVICE_PART_KINDS[device] || new Set(DEVPART[device] ? [DEVPART[device]] : []);
