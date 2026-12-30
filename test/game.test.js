import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, tilt, play, targets, solve, daily, stars, seeded } from '../web/logic.js';
import { ROOMS } from '../web/levels.js';
import { CLASSICS } from '../web/classics.js';

const after = (rows, ...dirs) => { const l = parse(rows); return dirs.reduce((s, d) => tilt(l, s, d), l.start); };

test('cat slides to the wall, or into the basket', () => {
  assert.equal(after(['...', '...', 'C.B'], 1).status, 'home'); // clockwise: falls to the room's right
  assert.equal(after(['...', '...', 'C.B'], -1).cat, 6);
});
test('alarm clock wakes the cat and ends the attempt', () => {
  const s = after(['...', '...', 'CAB'], 1);
  assert.deepEqual([s.status, s.woke], ['awake', 'clock']);
  assert.equal(tilt(parse(['...', '...', 'CAB']), s, 1), s);
});
test('cat stacks on yarn', () => {
  const s = after(['...', '...', 'CY.'], 1);
  assert.deepEqual([s.cat, s.yarn], [7, [8]]);
});
test('a hole carries the cat to the other side, still falling', () => {
  const s = after(['O...', '....', '#...', 'C..O'], 1); // slides into 15, out at 0, on to 3
  assert.deepEqual([s.cat, s.frames[0].cat], [3, [[12, 15], [0, 3]]]);
});
test('dog wakes the cat by landing on it or walking into it', () => {
  assert.equal(after(['...', '...', 'D.C'], 1).woke, 'dog');
  const s = after(['....', '....', '....', '#..#'].map((r, i) => (i === 0 ? 'C..D' : r)), 1);
  assert.equal(s.woke, 'dog');
});
test('dog takes one step towards the cat after each tilt', () => {
  const s = after(['C...', '....', '....', 'D...'], 1); // both slide right; dog then steps up the room
  assert.deepEqual([s.cat, s.dog, s.status], [3, 11, 'play']);
});
test('bird flies up and holds the cat', () => {
  const s = after(['....', '....', '....', 'C.F.'], 1);
  assert.deepEqual([s.cat, s.bird], [13, 14]);
});
test('basket stays shut, and solid, until everything is collected', () => {
  assert.deepEqual((s => [s.cat, s.status])(after(['M..', '...', 'C.B'], 1)), [7, 'play']);
  assert.equal(after(['...', '...', 'CMB'], 1).status, 'home'); // collected on the way in
});

for (const [name, rooms] of [['new', ROOMS], ['classic', CLASSICS]]) {
  test(`every ${name} level is solvable in exactly its stated best`, () => {
    for (const { levels } of rooms) for (const { rows, best } of levels) {
      const l = parse(rows), path = solve(l);
      assert.equal(path.length, best);
      assert.equal(path.reduce((s, d) => tilt(l, s, d), l.start).status, 'home');
    }
  });
}
test('dart collects from afar, and can open a basket the cat is sitting on', () => {
  const l = parse(['M..', 'C..', 'B..']);
  assert.equal(play(l, l.start, 'dart 0').status, 'home');
  assert.equal(play(l, l.start, 'dart 7'), l.start); // nothing there
});
test('clearing furniture removes the whole piece and lets things fall', () => {
  const l = parse(['C...', '##..', '...B', '....']);
  const s = play(l, l.start, 'clear cell 4');
  assert.deepEqual([s.cat, s.gone], [12, [4, 5]]);
  assert.deepEqual(targets(l, s, 'clear'), []);
  assert.equal(solve(l, s).reduce((a, d) => play(l, a, d), s).status, 'home');
});
test('clearing the dog, bird, yarn and clock', () => {
  const l = parse(['F...', '....', '....', 'CDYA']);
  const s = ['clear dog', 'clear bird', 'clear yarn 0', 'clear cell 15'].reduce((a, m) => play(l, a, m), l.start);
  assert.deepEqual([s.dog, s.bird, s.yarn, tilt(l, s, 1).cat], [-1, -1, [], 15]);
});
test('rooms and collections keep growing', () => {
  const size = ROOMS.map(r => r.levels.at(-1).rows.length), items = ROOMS.map(r => r.levels.at(-1).rows.join('').match(/[SKM]/g).length);
  for (const list of [size, items]) assert.deepEqual(list, [...list].sort((a, b) => a - b));
  assert.deepEqual([size.at(-1), items.at(-1)], [10, 6]);
});
test('new levels ask for one item, then two, then three', () => {
  const counts = ROOMS.flatMap(r => r.levels.map(l => new Set(l.rows.join('').match(/[SKM]/g)).size));
  assert.deepEqual(counts, [1, 2, ...Array(88).fill(3)]);
});
test('no two things ever share a cell, and tilts always settle', () => {
  const rng = seeded(1);
  for (const { levels } of ROOMS) for (const { rows } of levels) {
    const l = parse(rows);
    for (let t = 0; t < 40; t++) {
      let s = l.start;
      for (let k = 0; k < 25 && s.status === 'play'; k++) {
        s = tilt(l, s, rng() < .5 ? 1 : -1);
        const all = [s.cat, ...s.yarn, s.dog, s.bird].filter(i => i >= 0);
        assert.equal(new Set(all).size, all.length, rows.join('/'));
        assert.ok(all.every(i => !l.walls.has(i)));
        assert.ok(s.frames.length < 12);
      }
    }
  }
});
test('a year of daily puzzles: solvable, repeatable, quick to make', () => {
  let slowest = 0, sum = 0;
  for (let d = 0; d < 366; d++) {
    const date = new Date(2027, 0, 1 + d), t = performance.now(), p = daily(date);
    slowest = Math.max(slowest, performance.now() - t); sum += p.best;
    assert.ok(p.best >= 4 && p.best <= 9, `${date}: ${p.best}`);
    assert.equal(p.rows.join('').match(/[SKM]/g).length, 3);
    assert.equal(solve(parse(p.rows)).length, p.best);
    if (d < 7) assert.deepEqual(daily(date), p);
  }
  console.log(`slowest daily: ${slowest.toFixed(0)} ms, average best ${(sum / 366).toFixed(1)}`);
  assert.ok(slowest < 2000);
});
test('stars', () => assert.deepEqual([5, 6, 8, 9].map(m => stars(m, 5)), [3, 2, 2, 1]));
