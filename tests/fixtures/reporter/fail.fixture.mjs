import test from 'node:test';
import assert from 'node:assert/strict';
test('synthetic failing case', () => { console.error('SYNTHETIC_FAILURE_CONTEXT'); assert.equal('actual', 'expected'); });
