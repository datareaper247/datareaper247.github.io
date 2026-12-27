import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flip, long, timeline, START} from '../../js/labs/pattern.js';

test('the opening flower has four alternating pairs', () => {
  assert.deepEqual(timeline(START), {beats: [0, 1, 3, 4, 6, 7, 9, 10], total: 12});
  assert.equal(timeline(0).total, 8);
  assert.equal(timeline(255).total, 16);
});
test('all 256 patterns are distinct and every change flips one interval reversibly', () => {
  const unique = new Set();
  for (let p = 0; p < 256; p++) {
    const {beats, total} = timeline(p);
    assert.equal(beats.length, 8);
    assert.equal(beats[0], 0);
    unique.add([...beats, total].join(','));
    for (let i = 0; i < 8; i++) {
      const previous = long(p, i);
      assert.equal((beats[i + 1] ?? total) - beats[i], previous ? 2 : 1);
      const result = flip(p, i);
      assert.equal(long(result, i), !previous);
      assert.equal(timeline(result).total, total + (previous ? -1 : 1));
      assert.equal(flip(result, i), p);
    }
  }
  assert.equal(unique.size, 256);
});
