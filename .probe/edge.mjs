import SB3Creator from '../src/utils/sb3Creator.js';
import JSZip from 'jszip';
import { loadSb3, exportGame } from '../src/game/export.js';
import { loadJsGame, runVm, runJs } from '../test/helpers/game-differential.mjs';
const c = new SB3Creator();
c.parse(`GLOBAL fires
GLOBAL sfires
GLOBAL cfires
GLOBAL limit
GLOBAL ticks
GLOBAL loud

SPRITE A:
  SHAPE circle 10
  WHEN flag clicked:
    set fires to 0
    set sfires to 0
    set cfires to 0
    set limit to 1
    set ticks to 0
    set loud to loudness
    FOREVER:
      change ticks by 1
      IF ticks = 40 THEN:
        reset timer
        create clone of myself
`);
const bytes0 = new Uint8Array(await (await c.generateSB3()).arrayBuffer());
const zip = await JSZip.loadAsync(bytes0);
const project = JSON.parse(await zip.file('project.json').async('string'));
let n = 0;
const hat = (t, menu, value, body) => {
  const id = `edge${n++}`;
  t.blocks[id] = { opcode: 'event_whengreaterthan', next: null, parent: null, inputs: { VALUE: value }, fields: { WHENGREATERTHANMENU: [menu, null] }, shadow: false, topLevel: true, x: 0, y: 0 };
  let prev = id;
  for (const b of body) { const bid = `${id}_${n++}`; t.blocks[bid] = { ...b, parent: prev, next: null, shadow: false, topLevel: false }; t.blocks[prev].next = bid; prev = bid; }
  return id;
};
const stage = project.targets.find(t => t.isStage), A = project.targets.find(t => t.name === 'A');
const vid = name => Object.entries(stage.variables).find(([, v]) => v[0] === name)[0];
const change = (name) => ({ opcode: 'data_changevariableby', inputs: { VALUE: [1, [4, '1']] }, fields: { VARIABLE: [name, vid(name)] } });
const wait = s => ({ opcode: 'control_wait', inputs: { DURATION: [1, [5, String(s)]] }, fields: {} });
hat(A, 'TIMER', [1, [4, '0.5']], [change('fires'), wait(0.4)]);
hat(stage, 'TIMER', [3, [12, 'limit', vid('limit')], [4, '0']], [change('sfires')]);
hat(A, 'LOUDNESS', [1, [4, '10']], [change('cfires')]);
zip.file('project.json', JSON.stringify(project));
const bytes = new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
const input = await loadSb3(bytes);
const trace = { frames: 120, sample: Array.from({ length: 24 }, (_, i) => (i + 1) * 5), events: [{ frame: 0, type: 'flag' }] };
const vm = await runVm(bytes, trace, 1);
const { game } = await loadJsGame(input, 1);
const js = runJs(game, trace);
const pick = s => [s.frame, s.vars.fires, s.vars.sfires, s.vars.cfires, s.vars.loud, s.sprites.length].join(',');
console.log('vm', vm.map(pick).join(' | '));
console.log('js', js.map(pick).join(' | '));
console.log('equal', JSON.stringify(vm) === JSON.stringify(js));
if (process.argv[2]) { const { writeFileSync } = await import('node:fs'); writeFileSync(process.argv[2], bytes); }
