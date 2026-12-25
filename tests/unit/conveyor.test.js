import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Conveyor} from '../../js/conveyor-state.js';

test('each parcel gets its own number', () => {
  const conveyor = new Conveyor();
  assert.deepEqual([conveyor.issue(), conveyor.issue()], [1, 2]);
});

test('a parcel is billed once, however often it arrives', () => {
  const conveyor = new Conveyor();
  assert.equal(conveyor.arrive(1), 'billed');
  assert.equal(conveyor.arrive(1), 'repeat');
  assert.deepEqual(conveyor.counts, {shipped: 0, billed: 1, waiting: 0, ignored: 1});
});

test('bills wait while billing is down', () => {
  const conveyor = new Conveyor();
  conveyor.breakBilling();
  assert.equal(conveyor.arrive(1), 'waiting');
  assert.equal(conveyor.arrive(2), 'waiting');
  assert.equal(conveyor.arrive(2), 'waiting');
  assert.deepEqual(conveyor.counts, {shipped: 0, billed: 0, waiting: 2, ignored: 0});
});

test('a repaired billing works through the queue in order and still bills once', () => {
  const conveyor = new Conveyor();
  conveyor.breakBilling();
  for (const id of [1, 2, 1]) conveyor.arrive(id);
  assert.deepEqual(conveyor.fixBilling(), [
    {id: 1, outcome: 'billed'},
    {id: 2, outcome: 'billed'},
    {id: 1, outcome: 'repeat'},
  ]);
  assert.deepEqual(conveyor.counts, {shipped: 0, billed: 2, waiting: 0, ignored: 1});
  assert.deepEqual(conveyor.queue, []);
});

test('a parcel billed before the outage is not counted as waiting', () => {
  const conveyor = new Conveyor();
  conveyor.arrive(1);
  conveyor.breakBilling();
  conveyor.arrive(1);
  assert.equal(conveyor.counts.waiting, 0);
  assert.deepEqual(conveyor.fixBilling(), [{id: 1, outcome: 'repeat'}]);
});

test('parcels ship while billing is down, and their bills wait', () => {
  const conveyor = new Conveyor();
  conveyor.breakBilling();
  conveyor.arrive(1);
  conveyor.ship(1);
  assert.deepEqual(conveyor.counts, {shipped: 1, billed: 0, waiting: 1, ignored: 0});
  conveyor.fixBilling();
  assert.deepEqual(conveyor.counts, {shipped: 1, billed: 1, waiting: 0, ignored: 0});
});

test('a repeated event is remembered by its parcel number', () => {
  const conveyor = new Conveyor();
  for (const id of [4, 4]) conveyor.arrive(id);
  conveyor.ship(4);
  assert.deepEqual(conveyor.repeats, [4]);
  assert.equal(conveyor.counts.shipped, 1);
});
