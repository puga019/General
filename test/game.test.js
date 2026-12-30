import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, tilt, solve, daily, stars } from '../web/logic.js';
import { ROOMS } from '../web/levels.js';

test('cat slides to the wall when the room tilts', () => {
  const l = parse(['...', '...', 'C.B'].map(r => r));
  assert.equal(tilt(l, l.start, 1).status, 'home');   // clockwise: falls to the room's right
  assert.equal(tilt(l, l.start, -1).cat, 6);          // already against the left wall
});

test('alarm clock wakes the cat and ends the attempt', () => {
  const l = parse(['...', '...', 'CAB']);
  const s = tilt(l, l.start, 1);
  assert.equal(s.status, 'awake');
  assert.equal(tilt(l, s, 1), s);
});

test('cat stacks on yarn', () => {
  const l = parse(['...', '...', 'CY.']);
  const s = tilt(l, l.start, 1);
  assert.deepEqual([s.cat, s.yarn], [7, [8]]);
});

test('every level is solvable in exactly its stated best, and starts at rest', () => {
  for (const { levels } of ROOMS) for (const { rows, best } of levels) {
    const l = parse(rows);
    const path = solve(l);
    assert.equal(path.length, best);
    assert.equal(path.reduce((s, d) => tilt(l, s, d), l.start).status, 'home');
  }
});

test('a year of daily puzzles: solvable, repeatable, hard enough, quick to make', () => {
  let slowest = 0;
  for (let d = 0; d < 366; d++) {
    const date = new Date(2027, 0, 1 + d);
    const t = performance.now();
    const p = daily(date);
    slowest = Math.max(slowest, performance.now() - t);
    assert.ok(p.best >= 6 && p.best <= 10, `${date}: ${p.best}`);
    assert.equal(solve(parse(p.rows)).length, p.best);
    if (d < 5) assert.deepEqual(daily(date), p);
  }
  console.log(`slowest daily: ${slowest.toFixed(0)} ms`);
  assert.ok(slowest < 2000);
});

test('stars', () => assert.deepEqual([5, 6, 8, 9].map(m => stars(m, 5)), [3, 2, 2, 1]));
