import test from 'node:test';
import assert from 'node:assert/strict';
import {webSerialTransport} from '../src/utils/picoRepl.js';

function port(chunks) {
    return {
        readable: {getReader: () => ({read: async () => chunks.length ? {done: false, value: chunks.shift()} : {done: true}})},
        writable: {getWriter: () => ({write: async () => {}})}
    };
}

test('WebSerial preserves UTF-8 split between reads', async () => {
    const bytes = new TextEncoder().encode('🌱');
    const transport = webSerialTransport(port([bytes.slice(0, 2), bytes.slice(2)]));
    assert.equal(await transport.read(), '');
    assert.equal(await transport.read(), '🌱');
    assert.equal(await transport.read(), '');
});

test('WebSerial opts in to a distinct disconnection failure', async () => {
    const transport = webSerialTransport(port([]), {throwOnEof: true});
    await assert.rejects(transport.read(), /serial adapter disconnected/);
    assert.equal(await webSerialTransport(port([])).read(), '', 'legacy EOF behavior remains available');
});

test('Pico Web Serial releases the writer if the reader cannot be acquired', () => {
    let releases = 0;
    const port = {
        writable: {getWriter: () => ({releaseLock: () => { releases++; }})},
        readable: {getReader: () => { throw new Error('Read stream is locked'); }}
    };
    assert.throws(() => webSerialTransport(port), /Read stream is locked/);
    assert.equal(releases, 1);
});

test('Pico Web Serial closes the port once even if cancellation rejects after disconnect', async () => {
    const calls = [];
    const port = {
        writable: {getWriter: () => ({releaseLock: () => calls.push('writer')})},
        readable: {getReader: () => ({cancel: async () => { throw new Error('Disconnected'); },
            releaseLock: () => calls.push('reader')})},
        close: async () => calls.push('close')
    };
    const transport = webSerialTransport(port);
    const pending = transport.close();
    assert.equal(transport.close(), pending);
    await pending;
    assert.deepEqual(calls, ['writer', 'reader', 'close']);
});
