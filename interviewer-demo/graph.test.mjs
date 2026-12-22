import test from 'node:test';
import assert from 'node:assert/strict';
import {graph} from './graph.js';

for (const [id, days, inspect, expected] of [
  ['ORD-1006', 30, false, 'Within return window'],
  ['ORD-1006', 31, false, 'Outside return window'],
  ['ORD-1009', 45, false, 'Within return window'],
  ['ORD-1009', 46, false, 'Outside return window'],
  ['ORD-1009', 10, true, 'Manual review'],
  ['ORD-1007', 10, false, 'Manual review'],
  ['missing', 10, false, 'Manual review'],
]) {
  test(`${id} on day ${days} → ${expected}`, async () => {
    const result = await graph.invoke({id, days, inspect});
    assert.equal(result.decision[0], expected);
  });
}
