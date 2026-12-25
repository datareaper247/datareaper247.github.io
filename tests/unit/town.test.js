import assert from 'node:assert/strict';
import {test} from 'node:test';
import {almereTime, isNight} from '../../js/clock.js';
import {currentAt} from '../../js/spy.js';

test('the clock tells Almere time, in summer and in winter', () => {
  assert.equal(almereTime(new Date('2026-07-01T12:00:00Z')), '14:00');
  assert.equal(almereTime(new Date('2026-12-25T12:00:00Z')), '13:00');
});

test('night runs from nine in the evening to six in the morning', () => {
  const at = time => isNight(new Date(`2026-12-25T${time}:00+01:00`));
  assert.deepEqual(['20:59', '21:00', '00:00', '05:59', '06:00', '14:37'].map(at), [
    false,
    true,
    true,
    true,
    false,
    false,
  ]);
});

test('the current section is the last one whose top has passed the line', () => {
  assert.equal(currentAt([500, 900], 300), -1);
  assert.equal(currentAt([-400, 200, 900], 300), 1);
  assert.equal(currentAt([-400, 200, 900], 300, true), 2);
  assert.equal(currentAt([], 300, true), -1);
});
