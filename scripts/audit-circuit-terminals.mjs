#!/usr/bin/env node
// Fail when a shipped bench wires a pin its part does not declare.
//
//   node scripts/audit-circuit-terminals.mjs [--dir <examples dir>] [--json]
//
// Default dir: examples/. Brickwright vendors the same check and runs it on
// its synced copy (scripts/sync-examples.mjs).
// See scripts/lib/circuit-terminal-audit.mjs for what is checked and why.
import path from 'node:path';
import {auditCircuits, auditFailures, readCircuitTree, SUPPLY_BASELINE} from './lib/circuit-terminal-audit.mjs';

const args = process.argv.slice(2);
const at = flag => {
    const i = args.indexOf(flag);
    return i < 0 ? null : args[i + 1];
};
const dir = path.resolve(at('--dir') || path.join(import.meta.dirname, '../examples'));
const report = auditCircuits(readCircuitTree(dir));
const failures = auditFailures(report);

if (args.includes('--json')) {
    console.log(JSON.stringify({dir, ...report, baseline: SUPPLY_BASELINE, failures}, null, 2));
} else {
    console.log(`${report.files} circuit files; ${report.signal.length} undeclared signal endpoints; ` +
        `${report.supply.endpoints} undeclared supply endpoints in ${report.supply.files} files ` +
        `(baseline ${SUPPLY_BASELINE.endpoints} in ${SUPPLY_BASELINE.files})`);
    for (const failure of failures) console.error(`FAIL ${failure}`);
    if (!failures.length && (report.supply.endpoints < SUPPLY_BASELINE.endpoints ||
        report.supply.files < SUPPLY_BASELINE.files)) {
        console.log('Supply debt fell: lower SUPPLY_BASELINE in scripts/lib/circuit-terminal-audit.mjs.');
    }
}
process.exit(failures.length ? 1 : 0);
