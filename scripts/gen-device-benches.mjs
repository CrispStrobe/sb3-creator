// The WORE bench pipeline — one role program, every bench derived.
// PROVEN AT CATALOG SCALE (2026-08-16): 278 benches generated, model-
// validated, and seated across 75 examples with zero rejections and zero
// seating failures (commits 0e7900a, 5d981c4, manifest e54b079).
//
// Subcommands:
//   node scripts/gen-device-benches.mjs batch   — generate + model-validate
//     circuit.<device>.json for every (multi-device program example ×
//     mapped device) that lacks one. Retarget refusals are honest
//     incompatibilities; engine rejections abort loudly.
//   node scripts/gen-device-benches.mjs seat    — seat every unseated
//     generated bench via the cui seat generator (nets→wires bridge,
//     scratch dirs under /tmp/wore-batch).
//   node scripts/gen-device-benches.mjs seat --reseat — deliberately rebuild
//     every generated bench after a geometry/power seating migration.
//   node scripts/gen-device-benches.mjs unseat-unhonoured — drop every stored
//     seat the designer cannot honour (see dropUnhonouredSeats); `seat` applies
//     the same rule to what it writes.
//   node scripts/gen-device-benches.mjs polarity — align existing authored
//     transforms with each target program's declared output polarity without
//     disturbing seats or internal branch wiring.
//   node scripts/gen-device-benches.mjs speakers — draw each authored
//     circuit's declared speaker as a voice coil behind a series resistor
//     (scripts/lib/speaker-seat.mjs); `batch` applies the same rule.
//   node scripts/gen-device-benches.mjs index   — regenerate the benches
//     map in examples/index.json from the filesystem (the picker's
//     contract; never hand-maintained).
// Run all three in order after adding/migrating examples.
//
// Requires sibling checkouts: bw-board (engine) and bw-circuit-ui (model +
// seat generator) — paths below; adjust per environment.
// Device→part table. Machine-class (eater6502, z80) is out of scope by
// nature — canonical benches, not generated ones. Pico joined 2026-08-17:
// the gp25 onboard-LED contract landed on both sides (engine ccfda9b,
// sidecar cui 3750d86), and the LED needs no wires — it is on the PCB.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

// Node 22 supplies fs.globSync; the documented Node 20 fallback must use an
// ESM-compatible require rather than referencing the undefined global.
const globSync = fs.globSync
  ? fs.globSync.bind(fs)
  : createRequire(import.meta.url)('glob').sync;

// Resolved the way every gate in this repo resolves them (BW_BOARD /
// BW_CIRCUIT_UI, else the sibling checkout). The defaults used to be one
// machine's home directory and a DEAD agent scratch path under ~/.claude/jobs
// — this script could not run anywhere, including here.
const BW_BOARD = locateSibling('bw-board');
const CUI = locateSibling('bw-circuit-ui');
import { DEVPART, DEVICE_PARAMS, DEVICE_VCC } from './lib/devpart.mjs';
import { assertDeclaredTerminals } from './lib/circuit-terminal-audit.mjs';
import { injectEngine, registerSidecars, locateSibling } from './lib/engine-surface.mjs';
import { speakerSeatNetlist, speakerSeatWired } from './lib/speaker-seat.mjs';

const cmd = process.argv[2];

import { alignAuthoredBenchPolarity, isRetargetableExample, parseRetargetedPins,
  transformAuthored } from './lib/authored-transform.mjs';

async function batch() {
  const regenerate = process.argv.includes('--regenerate');
  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt === -1 ? null : process.argv[onlyAt + 1];
  const SB3Creator = (await import('../src/utils/sb3Creator.js')).default;
  // hasDevice WITHOUT getDevice was the stale surface: bw-circuit-ui's
  // engineKindFor asks for getDevice, so every registered board kind collapsed
  // to a generic 'mcu' and this generator wrote benches whose pin sources were
  // keyed by the netlist's own spelling rather than the part's terminal list.
  const cmod = await injectEngine({ board: BW_BOARD, cui: CUI });
  const eng = cmod.surface;
  // Authored circuits omit terminals on sidecar-known kinds — register the
  // sidecars so Circuit.fromJSON resolves them (same bulk-load as the
  // seat generator).
  await registerSidecars(CUI);
  const idx = JSON.parse(fs.readFileSync('examples/index.json', 'utf8'));
  const list = Array.isArray(idx) ? idx : idx.examples;
  let gen = 0, refused = 0, transformed = 0;
  for (const e of list) {
    if (only && e.id !== only) continue;
    // Some lessons are claims about one concrete chip, not portable syntax.
    // `retarget: false` remains authoritative even if somebody later widens
    // `devices`: otherwise a catalog recompute silently manufactures benches
    // that teach a different electrical limit.
    if (!isRetargetableExample(e)) continue;
    let src;
    try { src = fs.readFileSync(`examples/${e.id}/program.bw`, 'utf8'); } catch { continue; }
    const authoredPath = `examples/${e.id}/circuit.json`;
    const hasAuthored = fs.existsSync(authoredPath);
    const exDev = ((src.match(/^DEVICE\s+([\w-]+)/im) || [])[1] || '')
      .toLowerCase().replace(/_/g, '-');
    for (const device of e.devices) {
      if (!DEVPART[device]) continue;
      const out = `examples/${e.id}/circuit.${device}.json`;
      if (fs.existsSync(out)) {
        const current = JSON.parse(fs.readFileSync(out, 'utf8'));
        if (!regenerate || !String(current.generated || '').startsWith('benchFor')) continue;
      }
      // The authored device loads the authored circuit itself — a
      // generated file for it would never be requested and could only
      // disagree.
      if (hasAuthored && device === exDev) continue;
      // retargetPseudocode is the IDENTITY for the program's own device
      // (returns the source verbatim) — the authored pins ARE the
      // assignment, so the bench pairs with the program the app runs
      // (49-lcd-hello dark on the STC12, owner report 2026-08-17).
      const r = SB3Creator.retargetPseudocode(src, device);
      if (!r.ok) { refused++; continue; }
      if (hasAuthored) {
        const data = JSON.parse(fs.readFileSync(authoredPath, 'utf8'));
        // Parse the retargeted program: the transform needs pin DIRECTIONS
        // to synthesize pull-downs for active-high inputs on targets
        // without internal ones.
        const parsed = parseRetargetedPins(SB3Creator, r.pseudocode ?? src);
        if (!parsed.ok) {
          console.log(`${e.id} x ${device}: authored transform refused — ${parsed.reason}`);
          refused++; continue;
        }
        const t = transformAuthored(data, DEVPART[device], r.pinMap || [], cmod.Circuit,
          SB3Creator.RETARGET_POOLS[device], device, parsed.pins);
        if (!t.ok) {
          console.log(`${e.id} x ${device}: authored transform refused — ${t.reason}`);
          refused++; continue;
        }
        // The authored circuit already draws a declared speaker with its
        // series resistor (`speakers` subcommand); applied again here so an
        // authored file that regresses cannot ship a coil on a bare pin.
        speakerSeatWired(t.out);
        assertDeclaredTerminals(`${e.id} x ${device} (authored transform)`, t.out);
        fs.writeFileSync(out, JSON.stringify(t.out, null, 1));
        transformed++; continue;
      }
      const c = new SB3Creator();
      try { c.parse(r.pseudocode ?? r.src ?? r.text); } catch { refused++; continue; }
      // A program drives hardware through PIN declarations OR a PART
      // binding (PART leds = 74HC595 claims pins with zero PIN lines).
      // Gating on pins alone refused every PART-only program — the 8-LED
      // chaser never got a single bench, so the app's device picker fell
      // back to the authored STC12 circuit on every device (owner report,
      // 2026-08-17).
      if (!c.project?.stc?.pins?.length && !c.project?.stc?.parts?.length) { refused++; continue; }
      const usesLcd = /^\s*lcd /m.test(src);
      const nl = eng.inferNetlist(c.project.stc, { display: usesLcd ? 'lcd' : 'oled' });
      // inferNetlist hangs a buzzer on every TONE pin. A pin DECLARED a
      // speaker gets a voice coil behind a series resistor instead.
      speakerSeatNetlist(nl);
      const kind = DEVPART[device];
      const devParams = DEVICE_PARAMS[device];
      const lower = kind !== 'mcu' || Boolean(devParams);
      const ids = new Set();
      for (const p of nl.parts) if (p.kind === 'mcu') {
        p.kind = kind; ids.add(p.id);
        if (devParams) p.params = { ...(p.params || {}), ...devParams };
        if (lower) p.terminals = p.terminals.map(t => String(t).toLowerCase());
      }
      if (lower) for (const n of nl.nets) for (const t of n.terminals)
        if (ids.has(t.part)) t.terminal = String(t.terminal).toLowerCase();
      const vcc = DEVICE_VCC[device] ?? 5;
      const circ = cmod.Circuit.fromJSON({ vcc, parts: nl.parts, wires: [], holeWires: [] });
      circ.syncWithExternalNets(nl.nets);
      if (circ.netlistError != null) {
        throw new Error(`${e.id} x ${device}: engine rejected — ${String(circ.netlistError).split('\n')[1]}`);
      }
      fs.writeFileSync(out, JSON.stringify({ vcc, parts: nl.parts, nets: nl.nets,
        generated: 'benchFor' }, null, 1));
      gen++;
    }
  }
  console.log(`batch: generated ${gen}, transformed ${transformed}, retarget-refused ${refused}`);
}

// The seat generator picks a package by part kind (FOOTPRINTS[kind]); the
// designer picks it by the part (breadboardFootprintForPart), and a device
// param can say there is none: an `mcu` with device esp8266 is a module, not
// a DIP. The generator then seats it as the generic 8051 DIP-40 and every load
// drops that seat again (Brickwright's B17 census flagged all 47 ESP8266
// benches of #301). A stored seat must survive load, so the designer's rule
// decides here too.
let footprintRule = null;
async function dropUnhonouredSeats(d) {
  if (!footprintRule) {
    await registerSidecars(CUI);
    const { FOOTPRINTS } = await import(path.join(CUI, 'src/model/footprints.js'));
    const { breadboardFootprintForPart } = await import(path.join(CUI, 'src/model/carriers.js'));
    footprintRule = p => !FOOTPRINTS[p.kind] || Boolean(breadboardFootprintForPart(p, FOOTPRINTS));
  }
  let dropped = 0;
  for (const p of d.parts ?? []) {
    if (p.seat && !footprintRule(p)) { delete p.seat; dropped++; }
  }
  return dropped;
}

async function unseatUnhonoured() {
  let files = 0, seats = 0;
  for (const f of globSync('examples/*/circuit*.json')) {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const n = await dropUnhonouredSeats(d);
    if (!n) continue;
    fs.writeFileSync(f, JSON.stringify(d, null, 1));
    files++; seats += n;
  }
  console.log(`unseat-unhonoured: ${seats} seats the designer cannot honour dropped from ${files} files`);
}

async function seat() {
  const seatgen = path.join(CUI, 'scripts/seat-examples.mjs');
  const reseatExisting = process.argv.includes('--reseat');
  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt === -1 ? null : process.argv[onlyAt + 1];
  let seated = 0, failed = 0, unseated = 0;
  for (const f of globSync('examples/*/circuit.*.json')) {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!reseatExisting && d.parts.some(p => p.seat)) continue;
    const exid = f.split(path.sep)[1];
    if (only && exid !== only) continue;
    const device = path.basename(f).replace('circuit.', '').replace('.json', '');
    // Wires-form benches (the authored-circuit transforms) keep their
    // wires; nets-form benches (synthesis output) convert nets to a
    // star of wires. Assuming nets-form unconditionally staged every
    // TRANSFORMED bench with ZERO wires — the seat pass then wrote back
    // a parts list with no connectivity at all (the black calculator
    // OLED on the Pico: firmware bit-banged perfectly into a bus that
    // did not exist).
    const wires = [...(d.wires ?? [])];
    for (const net of d.nets ?? []) {
      const ts = net.terminals;
      for (const t of ts.slice(1)) wires.push({ from: ts[0].part, fromTerminal: ts[0].terminal,
        to: t.part, toTerminal: t.terminal });
    }
    const scratch = `/tmp/wore-batch/${exid}-${device}/${exid}`;
    fs.mkdirSync(scratch, { recursive: true });
    fs.writeFileSync(path.join(scratch, 'circuit.json'),
      JSON.stringify({ vcc: d.vcc, parts: d.parts, wires, holeWires: d.holeWires ?? [] }, null, 1));
    // A transformed authored circuit CARRIES its boards, with floating
    // hand-laid parts — re-author it: --reseat strips the bb* boards,
    // seats every part, and generates jumpers + rail power. Without it
    // the CUI generator skipped 'has-board' and the bench shipped
    // UNSEATED (owner screenshot: buttons hovering between boards, no
    // visible wiring anywhere).
    const args = [seatgen, '--examples', `/tmp/wore-batch/${exid}-${device}`, '--only', exid];
    if (reseatExisting || d.parts.some((p) => p.kind === 'breadboard')) args.push('--reseat');
    const outText = execFileSync('node', args, { encoding: 'utf8' });
    // Success is SEATS IN THE OUTPUT, not a substring: the old
    // outText.includes('seated') matched the summary line even on a
    // skip, restamped the unchanged file as benchFor+seat, and shipped
    // it unseated.
    const seatedD = JSON.parse(fs.readFileSync(path.join(scratch, 'circuit.json'), 'utf8'));
    await dropUnhonouredSeats(seatedD);
    if (seatedD.parts.some((p) => p.seat)) {
      seatedD.generated = String(d.generated || '').includes('authored')
        ? 'benchFor+authored+seat' : 'benchFor+seat';
      assertDeclaredTerminals(`${exid} x ${device} (seat)`, seatedD);
      fs.writeFileSync(f, JSON.stringify(seatedD, null, 1));
      seated++;
    } else if (/skipped/.test(outText)) {
      // 'nothing-seatable' is a legitimate bench: a dev board with no
      // breadboard footprint (the Mega) plus power symbols and its
      // logical wires — the serial-only lessons. The transform output
      // on disk IS the bench; nothing to seat, nothing to fail.
      unseated++;
    } else {
      console.log(`seat: ${exid} x ${device} produced no seats — ${outText.split('\n').find((l) => l.includes(exid)) || 'no detail'}`);
      failed++;
    }
  }
  console.log(`seat: ${seated} seated, ${unseated} legitimately unseated, ${failed} failed`);
  if (failed) process.exit(1);
}

async function polarity() {
  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt === -1 ? null : process.argv[onlyAt + 1];
  const SB3Creator = (await import('../src/utils/sb3Creator.js')).default;
  const cmod = await injectEngine({board: BW_BOARD, cui: CUI});
  await registerSidecars(CUI);
  let files = 0, branches = 0;
  const candidates = fs.readdirSync('examples', {withFileTypes: true})
    .filter(entry => entry.isDirectory())
    .flatMap(entry => fs.readdirSync(path.join('examples', entry.name))
      .filter(name => /^circuit\..+\.json$/.test(name))
      .map(name => path.join('examples', entry.name, name)))
    .sort();
  for (const f of candidates) {
    const exid = f.split(path.sep)[1];
    if (only && exid !== only) continue;
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!String(d.generated || '').startsWith('benchFor+authored')) continue;
    const device = path.basename(f).replace('circuit.', '').replace('.json', '');
    const src = fs.readFileSync(`examples/${exid}/program.bw`, 'utf8');
    const retargeted = SB3Creator.retargetPseudocode(src, device);
    if (!retargeted.ok) {
      throw new Error(`${exid} x ${device}: shipped authored bench no longer retargets — ${retargeted.reason || 'unknown refusal'}`);
    }
    const parsed = parseRetargetedPins(SB3Creator, retargeted.pseudocode ?? src);
    if (!parsed.ok) throw new Error(`${exid} x ${device}: ${parsed.reason}`);
    const aligned = alignAuthoredBenchPolarity(d, cmod.Circuit, parsed.pins);
    if (!aligned.ok) throw new Error(`${exid} x ${device}: ${aligned.reason}`);
    if (!aligned.polarityRewrites) continue;
    fs.writeFileSync(f, JSON.stringify(aligned.out, null, 1));
    files++;
    branches += aligned.polarityRewrites;
  }
  console.log(`polarity: aligned ${branches} LED branches across ${files} authored benches`);
}

// Draw every declared speaker in the AUTHORED circuits as a voice coil
// behind its series resistor (scripts/lib/speaker-seat.mjs). The generated
// benches inherit it through `batch --regenerate`. Wired benches `batch`
// never rewrites (the authored device's own circuit.<device>.json, a copy of
// circuit.json) are swept too; flat twins follow from vendor-flat-partitions.
function speakers() {
  let files = 0, parts = 0;
  const wired = globSync('examples/*/circuit.*.json').filter((f) => !/circuit-flat/.test(f));
  for (const f of [...globSync('examples/*/circuit.json'), ...wired].sort()) {
    const text = fs.readFileSync(f, 'utf8');
    const d = JSON.parse(text);
    if (d.nets) continue; // netlist-form benches are batch's (speakerSeatNetlist)
    const n = speakerSeatWired(d);
    if (!n) continue;
    fs.writeFileSync(f, JSON.stringify(d, null, 1) + (text.endsWith('\n') ? '\n' : ''));
    files++; parts += n;
    console.log(`speakers: ${f}: ${n}`);
  }
  console.log(`speakers: ${parts} speaker(s) given a series resistor across ${files} authored circuits`);
}

function index() {
  const p = 'examples/index.json';
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  const list = Array.isArray(d) ? d : d.examples;
  let touched = 0;
  for (const e of list) {
    const files = globSync(`examples/${e.id}/circuit.*.json`).sort();
    const devs = files.map(f => path.basename(f).replace('circuit.', '').replace('.json', ''));
    if (devs.length) { e.benches = Object.fromEntries(devs.map(v => [v, `${e.id}/circuit.${v}.json`])); touched++; }
    else if (e.benches) { delete e.benches; touched++; }
  }
  fs.writeFileSync(p, JSON.stringify(d, null, 1) + '\n');
  console.log(`index: ${touched} entries carry a benches map`);
}

if (cmd === 'batch') await batch();
else if (cmd === 'seat') await seat();
else if (cmd === 'unseat-unhonoured') await unseatUnhonoured();
else if (cmd === 'polarity') await polarity();
else if (cmd === 'index') index();
else if (cmd === 'speakers') speakers();
else { console.error('usage: gen-device-benches.mjs batch [--regenerate] [--only id]|seat [--reseat] [--only id]|unseat-unhonoured|polarity [--only id]|speakers|index'); process.exit(1); }
