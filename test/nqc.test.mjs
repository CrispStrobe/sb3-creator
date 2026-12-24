// generateNQC: blocks -> NQC for the LEGO RCX, and the refusals that name each RCX limit.
// Limits: 32 global variables, 10 tasks, 8 subroutines, no nested/recursive subs, 16-bit
// integers only, no strings/lists/sub arguments.
import test from 'node:test';
import assert from 'node:assert/strict';
import SB3Creator from '../src/utils/sb3Creator.js';

const build = src => { const c = new SB3Creator(); c.parse(src); return c; };
const nqcOf = src => build(src).generateNQC();
const refusal = (src, pattern) => {
    const r = nqcOf(src);
    assert.equal(r.ok, false, `expected a refusal:\n${src}`);
    assert.equal(r.nqc, undefined, 'a refused program must not ship partial NQC');
    assert.ok(r.reasons.some(x => pattern.test(x)), `no reason matches ${pattern}: ${r.reasons.join(' | ')}`);
    return r;
};

test('a small program becomes NQC with the {ok, nqc, reasons} shape', () => {
    const r = nqcOf('GLOBAL n = 3\nWHEN flag clicked:\n  REPEAT 4:\n    CHANGE n BY 2\n  IF n > 5 THEN:\n    wait 0.5 seconds\n  ELSE:\n    SET n TO 0\n');
    assert.equal(r.ok, true, r.reasons.join('; '));
    assert.deepEqual(r.reasons, []);
    assert.match(r.nqc, /int v_n;/);
    assert.match(r.nqc, /task main\(\)/);
    assert.match(r.nqc, /v_n = 3;/);
    assert.match(r.nqc, /repeat \(4\) \{/);
    assert.match(r.nqc, /v_n \+= 2;/);
    assert.match(r.nqc, /Wait\(50\);/);
    assert.deepEqual(r.stats, {variables: 1, tasks: 1, subroutines: 0});
});

test('a subroutine called from a task is emitted as a sub', () => {
    const r = nqcOf('WHEN flag clicked:\n  CALL beep\nDEFINE beep:\n  wait 1 seconds\n');
    assert.equal(r.ok, true, r.reasons.join('; '));
    assert.match(r.nqc, /sub s_beep\(\)/);
    assert.match(r.nqc, /s_beep\(\);/);
});

test('exactly 32 variables fit; the 33rd is refused by name', () => {
    const decl = n => Array.from({length: n}, (_, i) => `GLOBAL v${i} = 0`).join('\n');
    const body = '\nWHEN flag clicked:\n  SET v0 TO 1\n';
    assert.equal(nqcOf(decl(32) + body).ok, true);
    const r = refusal(decl(33) + body, /32 global variables.*33/);
    assert.equal(r.reasons.length, 1);
});

test('sprite-local variables count against the same 32', () => {
    const globals = Array.from({length: 30}, (_, i) => `GLOBAL g${i} = 0`).join('\n');
    const src = `${globals}\nSPRITE A:\n  LOCAL a = 0\n  LOCAL b = 0\n  LOCAL c = 0\n  WHEN flag clicked:\n    SET a TO 1\n`;
    const c = build(src);
    const r = c.generateNQC();
    assert.equal(r.ok, false);
    assert.match(r.reasons.join(' '), /32 global variables/);
});

test('exactly 10 tasks fit; the 11th is refused by name', () => {
    const scripts = n => Array.from({length: n}, () => 'WHEN flag clicked:\n  wait 1 seconds\n').join('');
    const ok = nqcOf(scripts(10));
    assert.equal(ok.ok, true, ok.reasons.join('; '));
    assert.equal(ok.stats.tasks, 10);
    assert.match(ok.nqc, /start t_9;/);
    refusal(scripts(11), /10 tasks.*11/);
});

test('exactly 8 subroutines fit; the 9th is refused by name', () => {
    const defs = n => Array.from({length: n}, (_, i) => `DEFINE sub${String.fromCharCode(97 + i)}:\n  wait 1 seconds\n`).join('');
    const calls = n => 'WHEN flag clicked:\n' + Array.from({length: n}, (_, i) => `  CALL sub${String.fromCharCode(97 + i)}\n`).join('');
    const ok = nqcOf(calls(8) + defs(8));
    assert.equal(ok.ok, true, ok.reasons.join('; '));
    refusal(calls(9) + defs(9), /8 subroutines.*9/);
});

test('a subroutine calling another subroutine is refused as nesting', () => {
    refusal('WHEN flag clicked:\n  CALL outer\nDEFINE outer:\n  CALL inner\nDEFINE inner:\n  wait 1 seconds\n', /cannot nest: "outer" calls "inner"/);
});

test('a subroutine calling itself is refused as recursion', () => {
    refusal('WHEN flag clicked:\n  CALL again\nDEFINE again:\n  CALL again\n', /cannot recurse: "again" calls itself/);
});

test('mutual recursion is refused as both nesting and recursion', () => {
    const r = refusal('WHEN flag clicked:\n  CALL ping\nDEFINE ping:\n  CALL pong\nDEFINE pong:\n  CALL ping\n', /cannot nest/);
    assert.ok(r.reasons.some(x => /cannot recurse: "ping" reaches itself/.test(x)));
});

test('sub arguments are refused', () => {
    refusal('WHEN flag clicked:\n  CALL foo 4\nDEFINE foo (n):\n  CHANGE total BY n\n', /subroutines take no arguments/);
});

test('integer-only: fractional literals and "/" are refused by name', () => {
    refusal('GLOBAL count = 0\nWHEN flag clicked:\n  SET count TO 1.5\n', /integer-only: literal 1\.5/);
    refusal('GLOBAL count = 0\nWHEN flag clicked:\n  SET count TO count / 2\n', /integer-only: "\/"/);
});

test('16-bit integers: out-of-range literals are refused', () => {
    refusal('GLOBAL count = 0\nWHEN flag clicked:\n  SET count TO 40000\n', /16-bit.*40000/);
    assert.equal(nqcOf('GLOBAL count = 0\nWHEN flag clicked:\n  SET count TO 32767\n').ok, true);
});

test('strings and lists are refused by name', () => {
    refusal('GLOBAL count = 0\nWHEN flag clicked:\n  SET count TO "hello"\n', /no strings/);
    refusal('GLOBAL s = "abc"\nWHEN flag clicked:\n  SET s TO 1\n', /no strings: variable "s"/);
    refusal('LIST items\nWHEN flag clicked:\n  wait 1 seconds\n', /no lists or arrays.*items/);
});

test('a project with no green flag script, or only other hats, is refused', () => {
    refusal('GLOBAL count = 0\n', /task main/);
    refusal('WHEN space key pressed:\n  wait 1 seconds\n', /no "event_whenkeypressed" hat/);
});

test('a block with no integer equivalent is refused by its opcode', () => {
    refusal('WHEN flag clicked:\n  say "hi"\n', /"looks_say"/);
});

test('every refusal is a reason, not a throw, and several limits report together', () => {
    const r = nqcOf('LIST l\nWHEN flag clicked:\n  CALL a\nDEFINE a:\n  CALL a\n');
    assert.equal(r.ok, false);
    // Both limits, each named once: the list and the recursion.
    assert.deepEqual(r.reasons, [
        'NQC has no lists or arrays on the RCX: list "l"',
        'NQC subroutines cannot recurse: "a" calls itself'
    ]);
});
