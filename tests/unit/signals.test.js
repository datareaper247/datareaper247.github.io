import assert from 'node:assert/strict';
import {test} from 'node:test';
import {reading} from '../../js/labs/signals.js';

const KINDS = ['idle', 'ph', 'temperature', 'nutrients', 'water'];
const times = Array.from({length: 600}, (_, i) => i / 30);
const spread = values => Math.max(...values) - Math.min(...values);

test('every reading stays on the screen', () => {
  for (const kind of KINDS)
    for (const t of times) assert.ok(Math.abs(reading(kind, t)) <= 1, `${kind} at ${t}`);
});

test('pH settles and then only has fine noise', () => {
  assert.ok(spread(times.slice(90).map(t => reading('ph', t))) < 0.12);
});

test('temperature rises slowly', () => {
  assert.ok(reading('temperature', 8) > reading('temperature', 3) + 0.1);
});

test('the water level falls and is then topped up', () => {
  assert.ok(reading('water', 1) > reading('water', 5) + 0.4);
  assert.ok(reading('water', 6.1) > reading('water', 5.9) + 0.6);
});
