import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {PINS} from './helpers/siblings.mjs';

const siblingsUrl = new URL('./helpers/siblings.mjs', import.meta.url).href;
const selectorUrl = new URL('./helpers/cowgol-siblings.mjs', import.meta.url).href;
const workflow = '.github/workflows/cowgol.yml';

function git(work, ...args) {
    const result = spawnSync('git', ['-C', work, ...args], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
}
function commit(work, message) {
    git(work, '-c', 'user.name=Sibling profile fixture', '-c', 'user.email=fixture@example.invalid',
        'commit', '--allow-empty', '--no-gpg-sign', '-q', '-m', message);
    return git(work, 'rev-parse', 'HEAD');
}
function fixture(t) {
    const work = fs.mkdtempSync(path.join(process.env.BW_PROFILE_TEST_TMP || os.tmpdir(), 'bw-sibling-profile-'));
    t.after(() => fs.rmSync(work, {recursive: true, force: true}));
    git(work, 'init', '-q', '--object-format=sha1');
    const marker = path.join(work, PINS.siblings['bw-board'].marker);
    fs.mkdirSync(path.dirname(marker), {recursive: true});
    fs.writeFileSync(marker, 'profile fixture\n');
    git(work, 'add', '.');
    return {work: fs.realpathSync(work), marker, revision: commit(work, 'profile fixture')};
}
function probe(expression, overrides = {}) {
    const env = {...process.env, CI: '', GITHUB_ACTIONS: '', BW_ALLOW_MISSING_SIBLINGS: '1'};
    delete env.COWGOL_BW_BOARD;
    delete env.BW_BOARD;
    delete env.BW_TEST_ORACLE;
    Object.assign(env, overrides);
    const code = [
        'import {requireSiblingProfile, siblingGuardTest} from ' + JSON.stringify(siblingsUrl) + ';',
        'import {cowgolMachineSiblings} from ' + JSON.stringify(selectorUrl) + ';',
        'const gate = ' + expression + ';',
        'console.log("PROFILE " + JSON.stringify({skip: gate.skip, path: gate.paths["bw-board"], ' +
            'revision: gate.revision, actualRevision: gate.actualRevision, configured: gate.configured}));',
        'siblingGuardTest(gate, "profile fixture");'
    ].join('\n');
    return spawnSync(process.execPath, ['--input-type=module', '-e', code], {encoding: 'utf8', env});
}
function explicit(revision) {
    return 'requireSiblingProfile(' + JSON.stringify({
        name: 'bw-board', env: 'BW_TEST_ORACLE', revision, workflow
    }) + ')';
}
function details(result) {
    const line = result.stdout.split('\n').find(value => value.startsWith('PROFILE '));
    assert.ok(line, result.stdout + result.stderr);
    return JSON.parse(line.slice('PROFILE '.length));
}
function refused(result, reason) {
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout + result.stderr, reason);
    assert.match(result.stdout + result.stderr, /Explicit profile \.github\/workflows\/cowgol\.yml/);
    assert.equal(details(result).path, null);
}

test('an explicit oracle profile returns the actual clean checkout at its full pinned revision', t => {
    const repo = fixture(t);
    const result = probe(explicit(repo.revision), {BW_TEST_ORACLE: repo.work});
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(details(result), {
        skip: false, path: repo.work, revision: repo.revision, actualRevision: repo.revision
    });
});

test('an explicit missing profile fails even with the ordinary local skip opt-out', t => {
    const repo = fixture(t);
    refused(probe(explicit(repo.revision), {
        BW_TEST_ORACLE: path.join(repo.work, 'missing'), BW_BOARD: repo.work
    }), /is missing from BW_TEST_ORACLE/);
});

test('an explicit revision mismatch fails rather than selecting a present default sibling', t => {
    const repo = fixture(t);
    const moved = commit(repo.work, 'different revision');
    const result = probe(explicit(repo.revision), {BW_TEST_ORACLE: repo.work, BW_BOARD: repo.work});
    refused(result, /has revision .*; expected/);
    assert.equal(details(result).actualRevision, moved);
    assert.notEqual(moved, repo.revision);
});

test('an explicit profile refuses uncommitted source at the otherwise correct revision', t => {
    const repo = fixture(t);
    fs.appendFileSync(repo.marker, 'uncommitted source\n');
    refused(probe(explicit(repo.revision), {BW_TEST_ORACLE: repo.work}), /uncommitted worktree/);
});

test('the actual Cowgol selector keeps an unconfigured normal profile unchanged', t => {
    const repo = fixture(t);
    const result = probe('cowgolMachineSiblings(false)', {BW_BOARD: repo.work});
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(details(result), {skip: false, path: repo.work, configured: false});
});

test('the actual Cowgol selector preserves the default local missing-sibling skip', t => {
    const repo = fixture(t);
    const result = probe('cowgolMachineSiblings(false)', {BW_BOARD: path.join(repo.work, 'missing')});
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(details(result).configured, false);
    assert.match(details(result).skip, /needs bw-board/);
});

test('required Cowgol mode cannot fall back when its explicit path is unset', t => {
    const repo = fixture(t);
    const result = probe('cowgolMachineSiblings(true)', {BW_BOARD: repo.work});
    refused(result, /COWGOL_BW_BOARD \(unset\)/);
    assert.equal(details(result).configured, true);
});

test('an explicitly empty Cowgol path selects the strict profile without a required flag', t => {
    const repo = fixture(t);
    const result = probe('cowgolMachineSiblings(false)', {BW_BOARD: repo.work, COWGOL_BW_BOARD: ''});
    refused(result, /COWGOL_BW_BOARD \(empty\)/);
    assert.equal(details(result).configured, true);
});

test('the actual Cowgol selector refuses a non-oracle revision even when the default path exists', t => {
    const repo = fixture(t);
    const result = probe('cowgolMachineSiblings(false)', {BW_BOARD: repo.work, COWGOL_BW_BOARD: repo.work});
    refused(result, /has revision .*; expected d21d6d8b819263eb08231134b7556efa82289a90/);
    assert.equal(details(result).configured, true);
});
