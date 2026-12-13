// Declared-terminal audit for shipped circuit benches.
//
// A part that lists `terminals` exposes only those pins: the board header, the
// seated leads and the Circuit pane's endpoints are drawn from that list. A wire
// that names a pin outside it still resolves in the netlist, so the corpus
// invariant test passes, but the drawn wire misses the header and the runtime
// can leave the load dark. That is how the reseat pass lost the Mega D13, D22-D29
// and A9 wires, how retargeting produced ultrasonic benches without their echo
// pin, and how the STC12 calibration bench kept a P1.1 header for a P1.4 LED.
//
// The audit is purely declarative, so it runs before anything is written: in
// sync-examples (the import point), in the corpus test and from the CLI.
//
// Flat export wires can expose supply connections made implicitly by a
// breadboard seat. The exporter declares those pins before validating the
// resulting net partition. The shipped corpus requires every wired terminal.

import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';

export const SUPPLY_TERMINAL = /^(?:v(?:cc|dd|bus|sys|in|ss)|avcc|agnd|[35]v3?|3\.3v|3v3(?:_out|_en)?|gnd(?:_?\d+)?|ioref|aref)$/i;

export const SUPPLY_BASELINE = Object.freeze({endpoints: 0, files: 0});

export const isCircuitFile = name => /^circuit(?:-flat)?(?:\.[\w-]+)?\.json$/.test(name);

const endpointOf = (wire, side) => {
    const raw = wire[side];
    if (raw && typeof raw === 'object') {
        if (raw.board) return null;
        return {part: raw.part, terminal: raw.terminal};
    }
    return {part: raw, terminal: wire[`${side}Terminal`]};
};

/**
 * @param {object} data parsed circuit JSON
 * @returns {{part: string, kind: string, terminal: string, side: string, wire: number,
 *   declared: string[], supply: boolean}[]} every wire endpoint naming a pin its part does not declare
 */
export function undeclaredEndpoints (data) {
    const parts = new Map((data?.parts || []).map(part => [part.id, part]));
    const found = [];
    (data?.wires || []).forEach((wire, index) => {
        for (const side of ['from', 'to']) {
            const ep = endpointOf(wire, side);
            if (!ep) continue;
            const part = parts.get(ep.part);
            if (!part || !Array.isArray(part.terminals) || !part.terminals.length) continue;
            const wanted = String(ep.terminal).toLowerCase();
            if (part.terminals.some(t => String(t).toLowerCase() === wanted)) continue;
            found.push({part: ep.part, kind: part.kind, terminal: String(ep.terminal), side, wire: index,
                declared: part.terminals.map(String), supply: SUPPLY_TERMINAL.test(String(ep.terminal))});
        }
    });
    return found;
}

/** Restore only wired supply terminals omitted by the original flat exporter. */
export function declareFlatSupplyTerminals (data) {
    const parts = new Map((data.parts || []).map(part => [part.id, part]));
    const supplies = undeclaredEndpoints(data).filter(item => item.supply);
    let restored = 0;
    for (const {part, terminal} of supplies) {
        const list = parts.get(part).terminals;
        if (list.some(name => String(name).toLowerCase() === terminal.toLowerCase())) continue;
        list.push(terminal);
        restored++;
    }
    return restored;
}

/**
 * Audit a set of circuit documents.
 * @param {Iterable<[string, object]>} entries [relative path, parsed JSON]
 */
export function auditCircuits (entries) {
    const signal = [];
    const supplyFiles = new Set();
    let supply = 0;
    let files = 0;
    for (const [rel, data] of entries) {
        files++;
        for (const item of undeclaredEndpoints(data)) {
            if (item.supply) {
                supply++;
                supplyFiles.add(rel);
            } else {
                signal.push(`${rel}: ${item.part} (${item.kind}) wires ${item.terminal} but declares only ` +
                    `[${item.declared.join(', ')}]`);
            }
        }
    }
    return {files, signal, supply: {endpoints: supply, files: supplyFiles.size}};
}

/** Problems that must stop a generator or sync from writing the tree. */
export function auditFailures (report, baseline = SUPPLY_BASELINE) {
    const failures = [...report.signal];
    if (report.supply.endpoints > baseline.endpoints || report.supply.files > baseline.files) {
        failures.push(`undeclared supply pins grew to ${report.supply.endpoints} endpoints in ` +
            `${report.supply.files} files (baseline ${baseline.endpoints} in ${baseline.files})`);
    }
    return failures;
}

/** Read every circuit*.json under an examples directory (one level of lesson dirs). */
export function readCircuitTree (examplesDir) {
    const entries = [];
    for (const dirent of readdirSync(examplesDir, {withFileTypes: true})) {
        if (!dirent.isDirectory()) continue;
        for (const name of readdirSync(path.join(examplesDir, dirent.name)).sort()) {
            if (!isCircuitFile(name)) continue;
            const rel = `${dirent.name}/${name}`;
            entries.push([rel, JSON.parse(readFileSync(path.join(examplesDir, rel), 'utf8'))]);
        }
    }
    return entries.sort((a, b) => a[0].localeCompare(b[0]));
}

/**
 * For generators: throw before writing a bench that wires an undeclared signal pin.
 * Supply omissions are left to the corpus ratchet.
 */
export function assertDeclaredTerminals (label, data) {
    const missing = undeclaredEndpoints(data);
    if (!missing.length) return;
    throw new Error(`${label}: wires undeclared pins ` +
        missing.map(item => `${item.part}.${item.terminal} (declares ${item.declared.join(', ')})`).join('; '));
}
