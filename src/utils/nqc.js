// Blocks -> NQC for the LEGO RCX (`generateNQC`).
//
// The third C-family target beside `generateC` (8051 bare metal) and the host C target, and
// the one with the hardest limits: the RCX has no heap, no strings, 16-bit signed integers and
// a firmware that counts everything. The rule is the one `generateBASIC` and `generateCowgol`
// keep: a program the brick cannot run is REFUSED BY NAME, with the limit it hits spelled in
// the reason, never trimmed or truncated to fit. `{ok, nqc, reasons, warnings}`.
//
// The limits (RCX2 firmware, as NQC compiles for it; Brickwright's Robot Lab RCX VM enforces
// the same numbers, docs/ROBOT-LAB-RCX.md "Program model"):
//   - 32 global variables (RCX2 adds 16 per-task locals; we use none, so 32 is the whole budget),
//   - 10 tasks (task 0 is `main`),
//   - 8 subroutines, one call level: a `sub` may not call another `sub`, directly or not,
//     and so cannot recurse,
//   - 16-bit signed integers: a literal outside -32768..32767 is refused, and so is every
//     non-integer literal and Scratch's `/` (a fractional quotient the brick cannot hold),
//   - no strings, no lists, no arguments to subs, and no event hats other than green flag
//     (the RCX has events, but they are configured with SetEvent, not hat blocks).
//
// This is a whole Scratch project, NOT the RCX extension's vocabulary: the extension transpiles
// its own blocks to NQC already. This covers the Scratch core subset that has an integer
// equivalent; any other opcode is refused by its name.
//
// Not two-way: there is no `nqcToPseudocode`, and a lossy round trip through the Code tab would
// silently eat blocks.

export const NQC_LIMITS = Object.freeze({variables: 32, tasks: 10, subroutines: 8, intMin: -32768, intMax: 32767});

const infixOps = {
    operator_add: '+', operator_subtract: '-', operator_multiply: '*',
    operator_mod: '%', operator_lt: '<', operator_gt: '>', operator_equals: '==',
    operator_and: '&&', operator_or: '||'
};

const ident = (s, fallback) => {
    const base = String(s).replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || fallback;
    return /^[0-9]/.test(base) ? `${fallback}_${base}` : base;
};

const procName = proccode => String(proccode).replace(/\s*%[sbn]/g, '').trim();
const hasArgs = proccode => /%[sbn]/.test(String(proccode));

export function generateNQC(creator, project = creator.project, _opts = {}) {
    const reasons = [];
    const warnings = [];
    const refuse = message => { if (!reasons.includes(message)) reasons.push(message); };
    const refused = () => ({ok: false, reasons, warnings});
    if (!project || !Array.isArray(project.targets)) {
        refuse('no project to generate from');
        return refused();
    }

    // ---- variables: one flat 32-slot budget across the Stage and every sprite ----
    const varNames = new Map();     // `${targetIdx}:${id}` -> C name
    const usedNames = new Set();
    const inits = [];
    const unique = base => {
        let name = base, n = 2;
        while (usedNames.has(name)) name = `${base}_${n++}`;
        usedNames.add(name);
        return name;
    };
    project.targets.forEach((target, ti) => {
        for (const [id, entry] of Object.entries(target.variables || {})) {
            const [name, value] = entry;
            const cname = unique(`v_${ident(target.isStage ? name : `${target.name}_${name}`, 'var')}`);
            varNames.set(`${ti}:${id}`, cname);
            if (typeof value === 'string' && value !== '' && !/^-?\d+$/.test(value.trim())) {
                refuse(`NQC has no strings: variable "${name}" starts as text ${JSON.stringify(value)}`);
            } else if (typeof value === 'number' && !Number.isInteger(value)) {
                refuse(`NQC is integer-only: variable "${name}" starts as ${value}`);
            } else {
                const num = value === '' || value == null ? 0 : Number(value);
                if (num < NQC_LIMITS.intMin || num > NQC_LIMITS.intMax) {
                    refuse(`NQC integers are 16-bit: variable "${name}" starts as ${num}`);
                } else if (num !== 0) inits.push([cname, num]);
            }
        }
        const lists = Object.values(target.lists || {});
        for (const l of lists) refuse(`NQC has no lists or arrays on the RCX: list "${l[0]}"`);
    });
    if (varNames.size > NQC_LIMITS.variables) {
        refuse(`NQC on the RCX allows 32 global variables; this project declares ${varNames.size}`);
    }

    // ---- scripts: hats -> tasks, procedure definitions -> subs ----
    const tasks = [];       // {ti, blocks, hat}
    const subs = new Map(); // proccode -> {name, ti, blocks, body, calls:Set}
    project.targets.forEach((target, ti) => {
        const blocks = target.blocks || {};
        for (const [id, b] of Object.entries(blocks)) {
            if (!b || !b.topLevel && b.parent) continue;
            if (b.opcode === 'procedures_definition') {
                const proto = blocks[b.inputs && b.inputs.custom_block && b.inputs.custom_block[1]];
                const code = proto && proto.mutation && proto.mutation.proccode;
                if (!code) { refuse('a custom block definition has no prototype'); continue; }
                if (hasArgs(code)) refuse(`NQC subroutines take no arguments: "${code}"`);
                if (subs.has(code)) refuse(`two custom blocks are named "${procName(code)}"`);
                subs.set(code, {name: unique(`s_${ident(procName(code), 'sub')}`), ti, blocks, body: b.next, calls: new Set(), shown: procName(code)});
            } else if (b.opcode === 'event_whenflagclicked') {
                tasks.push({ti, blocks, id, body: b.next});
            } else if (/^(event_when|control_start_as_clone)/.test(b.opcode)) {
                refuse(`NQC has no "${b.opcode}" hat: only green flag scripts become tasks (RCX events are set with SetEvent, not hats)`);
            }
        }
    });
    if (!tasks.length) refuse('no "when flag clicked" script: NQC needs a task main');
    if (tasks.length > NQC_LIMITS.tasks) {
        refuse(`NQC on the RCX allows 10 tasks; this project has ${tasks.length} green flag scripts`);
    }
    if (subs.size > NQC_LIMITS.subroutines) {
        refuse(`NQC on the RCX allows 8 subroutines; this project defines ${subs.size} custom blocks`);
    }

    // ---- emit ----
    let ctx = null;         // {ti, blocks, owner: sub|null}
    const lit = (raw, what) => {
        const text = String(raw == null ? '' : raw).trim();
        if (text === '') return '0';
        if (!/^[+-]?\d+(\.0+)?$/.test(text)) {
            if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text)) refuse(`NQC is integer-only: literal ${text} in ${what}`);
            else refuse(`NQC has no strings: text ${JSON.stringify(text)} in ${what}`);
            return '0';
        }
        const n = parseInt(text, 10);
        if (n < NQC_LIMITS.intMin || n > NQC_LIMITS.intMax) refuse(`NQC integers are 16-bit: literal ${n} in ${what} is outside -32768..32767`);
        return n < 0 ? `(${n})` : String(n);
    };
    const expr = (input, what) => {
        if (!Array.isArray(input)) return '0';
        const shadow = input[1];
        const blockOf = input[0] === 1 ? null : input[1];
        if (Array.isArray(shadow)) {
            if (shadow[0] === 12) return varRef(shadow[2], shadow[1]);
            return lit(shadow[1], what);
        }
        if (typeof blockOf === 'string') return blockExpr(ctx.blocks[blockOf], what);
        if (Array.isArray(input[2])) return lit(input[2][1], what);
        return '0';
    };
    const varRef = (id, name) => {
        const key = `${ctx.ti}:${id}`;
        let c = varNames.get(key);
        if (!c) { // a Stage variable seen from a sprite
            const stage = project.targets.findIndex(t => t.isStage);
            c = varNames.get(`${stage}:${id}`);
        }
        if (!c) { refuse(`variable "${name}" is not declared`); return '0'; }
        return c;
    };
    const blockExpr = (b, what) => {
        if (!b) return '0';
        const i = b.inputs || {};
        const op = b.opcode;
        if (infixOps[op]) {
            const [a, bb] = op === 'operator_and' || op === 'operator_or'
                ? [cond(i.OPERAND1, what), cond(i.OPERAND2, what)]
                : [expr(i.NUM1 || i.OPERAND1, what), expr(i.NUM2 || i.OPERAND2, what)];
            return `(${a} ${infixOps[op]} ${bb})`;
        }
        switch (op) {
        case 'operator_not': return `(!${cond(i.OPERAND, what)})`;
        case 'operator_divide':
            refuse('NQC is integer-only: "/" would truncate where Scratch gives a fraction; the brick cannot hold the quotient');
            return '0';
        case 'operator_random':
            return `(${expr(i.FROM, what)} + Random(${expr(i.TO, what)} - ${expr(i.FROM, what)}))`;
        case 'data_variable': return varRef(b.fields.VARIABLE[1], b.fields.VARIABLE[0]);
        case 'argument_reporter_string_number':
        case 'argument_reporter_boolean':
            refuse('NQC subroutines take no arguments');
            return '0';
        default:
            refuse(`NQC has no equivalent for the "${op}" reporter`);
            return '0';
        }
    };
    const cond = (input, what) => {
        if (!Array.isArray(input) || input[1] == null) { refuse(`empty condition in ${what}`); return '0'; }
        return expr(input, what);
    };

    const pad = n => '    '.repeat(n);
    const stack = (id, level, out) => {
        for (let cur = id; cur; cur = ctx.blocks[cur].next) {
            const b = ctx.blocks[cur];
            if (b) statement(b, level, out);
        }
    };
    const sub = (input, level, out) => {
        if (Array.isArray(input) && typeof input[1] === 'string') stack(input[1], level, out);
    };
    const statement = (b, level, out) => {
        const i = b.inputs || {};
        const f = b.fields || {};
        const p = pad(level);
        switch (b.opcode) {
        case 'data_setvariableto':
            out.push(`${p}${varRef(f.VARIABLE[1], f.VARIABLE[0])} = ${expr(i.VALUE, 'set variable')};`);
            break;
        case 'data_changevariableby':
            out.push(`${p}${varRef(f.VARIABLE[1], f.VARIABLE[0])} += ${expr(i.VALUE, 'change variable')};`);
            break;
        case 'control_repeat':
            out.push(`${p}repeat (${expr(i.TIMES, 'repeat')}) {`);
            sub(i.SUBSTACK, level + 1, out);
            out.push(`${p}}`);
            break;
        case 'control_forever':
            out.push(`${p}while (true) {`);
            sub(i.SUBSTACK, level + 1, out);
            out.push(`${p}}`);
            break;
        case 'control_if':
        case 'control_if_else':
            out.push(`${p}if (${cond(i.CONDITION, 'if')}) {`);
            sub(i.SUBSTACK, level + 1, out);
            if (b.opcode === 'control_if_else') {
                out.push(`${p}} else {`);
                sub(i.SUBSTACK2, level + 1, out);
            }
            out.push(`${p}}`);
            break;
        case 'control_repeat_until':
            out.push(`${p}while (!${cond(i.CONDITION, 'repeat until')}) {`);
            sub(i.SUBSTACK, level + 1, out);
            out.push(`${p}}`);
            break;
        case 'control_wait_until':
            out.push(`${p}until (${cond(i.CONDITION, 'wait until')});`);
            break;
        case 'control_wait': {
            // Wait counts 10 ms ticks; Scratch counts seconds.
            const d = i.DURATION && i.DURATION[1];
            if (Array.isArray(d) && d[0] === 4 && i.DURATION[0] === 1) {
                const ticks = Math.round(Number(d[1]) * 100);
                if (!Number.isFinite(ticks) || ticks < 0 || ticks > NQC_LIMITS.intMax) refuse(`NQC Wait counts 10 ms ticks up to 32767: wait ${d[1]} s does not fit`);
                out.push(`${p}Wait(${Number.isFinite(ticks) ? ticks : 0});`);
            } else out.push(`${p}Wait(${expr(i.DURATION, 'wait')} * 100);`);
            break;
        }
        case 'control_stop':
            if (f.STOP_OPTION && f.STOP_OPTION[0] === 'all') out.push(`${p}StopAllTasks();`);
            else refuse(`NQC has no "stop ${f.STOP_OPTION ? f.STOP_OPTION[0] : 'this script'}" block`);
            break;
        case 'procedures_call': {
            const code = b.mutation && b.mutation.proccode;
            const target = subs.get(code);
            if (!target) { refuse(`custom block "${procName(code)}" is called but not defined`); break; }
            if (ctx.owner) ctx.owner.calls.add(code);
            out.push(`${p}${target.name}();`);
            break;
        }
        case 'procedures_definition':
            break;
        default:
            refuse(`NQC has no equivalent for the "${b.opcode}" block`);
        }
    };

    // Subroutine bodies first so nesting/recursion is known before tasks are written.
    const subSource = [];
    for (const [code, s] of subs) {
        ctx = {ti: s.ti, blocks: s.blocks, owner: s};
        const out = [];
        stack(s.body, 1, out);
        subSource.push(`sub ${s.name}()\n{\n${out.join('\n')}\n}\n`);
        s.code = code;
    }
    for (const s of subs.values()) {
        for (const callee of s.calls) {
            if (callee === s.code) refuse(`NQC subroutines cannot recurse: "${s.shown}" calls itself`);
            else refuse(`NQC subroutines cannot nest: "${s.shown}" calls "${procName(callee)}" (one call level on the RCX)`);
        }
    }
    // Indirect cycles (a -> b -> a) are nesting already refused above; name the recursion too.
    for (const s of subs.values()) {
        const seen = new Set();
        const walk = code => {
            if (seen.has(code)) return false;
            seen.add(code);
            const t = subs.get(code);
            if (!t) return false;
            return [...t.calls].some(c => c === s.code || walk(c));
        };
        if (!s.calls.has(s.code) && [...s.calls].some(c => walk(c))) refuse(`NQC subroutines cannot recurse: "${s.shown}" reaches itself through other subroutines`);
    }

    const taskSource = tasks.map((t, n) => {
        ctx = {ti: t.ti, blocks: t.blocks, owner: null};
        const out = [];
        if (n === 0) {
            for (const [name, value] of inits) out.push(`    ${name} = ${value};`);
            for (let k = 1; k < tasks.length; k++) out.push(`    start t_${k};`);
        }
        stack(t.body, 1, out);
        return `task ${n === 0 ? 'main' : `t_${n}`}()\n{\n${out.join('\n')}\n}\n`;
    });

    if (reasons.length) return refused();
    const vars = [...varNames.values()].map(v => `int ${v};`);
    const header = `// Generated by SB3 Creator for the LEGO RCX (NQC). Limits: 32 variables, 10 tasks, 8 subroutines.\n`;
    const nqc = [header, vars.join('\n'), ...subSource, ...taskSource].filter(Boolean).join('\n');
    return {ok: true, nqc, reasons: [], warnings,
        stats: {variables: varNames.size, tasks: tasks.length, subroutines: subs.size}};
}
