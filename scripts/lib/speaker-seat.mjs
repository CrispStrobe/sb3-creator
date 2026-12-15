// Seating rule for a pin DECLARED as a speaker.
//
// `PIN speaker = D8 TONE` (or spk1..spk3) used to be seated as a `buzzer`:
// bw-board's inferNetlist puts a buzzer on every TONE pin, and the authored
// tone lessons drew one too. A buzzer is a piezo and takes no series resistor.
// A speaker is an 8 Ω voice coil: hung straight on a GPIO it asks the pin for
// far more than the ~20 mA a port pin is rated for (5 V / 8 Ω = 625 mA), so a
// real bench puts a resistor in series, exactly as it does for an LED. Since
// bw-circuit-ui 7f98562f there is a real `speaker` footprint (bw-board's
// voice-coil model), so the name now NAMES a part, and the generator draws it:
//
//   pin ── R (SPEAKER_SERIES_OHMS) ── speaker.a   speaker.b ── GND
//
// 220 Ω: 5 V / (220 + 8) Ω ≈ 22 mA, at the pin's rated level on the 5 V
// families; 3.3 V / 228 Ω ≈ 14 mA on the 3.3 V ones. Quieter than the
// Arduino tutorials' 100 Ω, and the price of not overdriving the pin.
//
// Two forms, because the generator writes two:
//   - speakerSeatNetlist: the {parts, nets} netlist inferNetlist returns
//     (examples with no authored circuit, e.g. melody-lists);
//   - speakerSeatWired: an authored circuit's {parts, wires} (the authored
//     transform carries every wire to each device's bench).
// Both are idempotent: a part that is already a speaker is left alone.

export const SPEAKER_SERIES_OHMS = 220;

/** Whether a declared pin name asserts a loudspeaker (not a piezo buzzer). */
export function assertsSpeaker(declName) {
  const name = String(declName || '').toLowerCase();
  if (/buzz|beep|piezo/.test(name)) return false;
  return /speaker|spk/.test(name);
}

const isTarget = (p) => p.kind === 'buzzer' && assertsSpeaker(p.declName);
const resistorId = (spkId, ids) => {
  let id = `R_SER_${spkId}`.replace(/[^a-zA-Z0-9_]/g, '_');
  while (ids.has(id)) id += '_';
  ids.add(id);
  return id;
};

/**
 * Netlist form. The buzzer's `a` sits on the pin's net, `b` on ground (how
 * inferNetlist wires a TONE pin). Moves `a` behind a series resistor.
 * Mutates and returns `nl`; the count of speakers seated is `nl._speakers`.
 */
export function speakerSeatNetlist(nl) {
  const ids = new Set(nl.parts.map((p) => p.id));
  let seated = 0;
  for (const part of [...nl.parts]) {
    if (!isTarget(part)) continue;
    const pinNet = nl.nets.find((n) => n.terminals.some((t) => t.part === part.id && t.terminal === 'a'));
    if (!pinNet) throw new Error(`speaker ${part.id}: no net on terminal a`);
    const rId = resistorId(part.id, ids);
    part.kind = 'speaker';
    part.terminals = ['a', 'b'];
    nl.parts.splice(nl.parts.indexOf(part) + 1, 0,
      {id: rId, kind: 'resistor', params: {ohms: SPEAKER_SERIES_OHMS}, terminals: ['a', 'b']});
    pinNet.terminals = pinNet.terminals.map((t) =>
      t.part === part.id && t.terminal === 'a' ? {part: rId, terminal: 'a'} : t);
    nl.nets.push({id: `net_${part.id}_coil`,
      terminals: [{part: rId, terminal: 'b'}, {part: part.id, terminal: 'a'}]});
    seated++;
  }
  Object.defineProperty(nl, '_speakers', {value: seated, enumerable: false, configurable: true});
  return nl;
}

// A buzzer's leads are spelled pos/neg in hand-authored circuits and a/b
// everywhere else; a speaker's are a/b.
const LEAD = {pos: 'a', neg: 'b', a: 'a', b: 'b'};

/**
 * Wired (authored) form. Every wire that reaches the buzzer's driven lead
 * now reaches the resistor's `a`; one new wire joins the resistor's `b` to
 * the speaker. The resistor sits just below the speaker on the canvas,
 * unseated: it is wired, so it needs no breadboard strip, and it cannot land
 * on a strip that something else already occupies.
 * Returns the number of speakers seated.
 */
export function speakerSeatWired(data) {
  const ids = new Set(data.parts.map((p) => p.id));
  const wires = data.wires || (data.wires = []);
  const end = (w, side) => (typeof w[side] === 'object'
    ? {part: w[side].part, terminal: w[side].terminal}
    : {part: w[side], terminal: w[`${side}Terminal`]});
  const setEnd = (w, side, part, terminal) => {
    if (typeof w[side] === 'object') w[side] = {part, terminal};
    else { w[side] = part; w[`${side}Terminal`] = terminal; }
  };
  let seated = 0;
  for (const part of [...data.parts]) {
    if (!isTarget(part)) continue;
    const touching = wires.flatMap((w) => ['from', 'to']
      .filter((s) => end(w, s).part === part.id).map((side) => ({w, side})));
    const driven = touching.filter(({w, side}) => LEAD[String(end(w, side).terminal).toLowerCase()] === 'a');
    if (!driven.length) throw new Error(`speaker ${part.id}: no wire reaches its driven lead`);
    const rId = resistorId(part.id, ids);
    part.kind = 'speaker';
    if (part.terminals) part.terminals = ['a', 'b'];
    for (const {w, side} of touching) {
      const lead = LEAD[String(end(w, side).terminal).toLowerCase()];
      if (lead === 'a') setEnd(w, side, rId, 'a');
      else if (lead) setEnd(w, side, part.id, lead);
    }
    const r = {id: rId, kind: 'resistor', params: {ohms: SPEAKER_SERIES_OHMS}};
    if (part.terminals) r.terminals = ['a', 'b'];
    if (part.x !== undefined) { r.x = part.x; r.y = (part.y ?? 0) + 60; r.rotation = 0; }
    data.parts.splice(data.parts.indexOf(part) + 1, 0, r);
    const object = typeof wires[0]?.from === 'object';
    wires.push(object
      ? {from: {part: rId, terminal: 'b'}, to: {part: part.id, terminal: 'a'}}
      : {from: rId, fromTerminal: 'b', to: part.id, toTerminal: 'a'});
    seated++;
  }
  return seated;
}
