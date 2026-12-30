// Rebuilds web/levels.js. Change the specs or the seed, then run: npm run levels -- garage castle
// (name the rooms to rebuild; with none named it rebuilds them all)
// Doing that after release changes the levels people already have stars on.
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { generate, seeded } from '../web/logic.js';
import { ROOMS } from '../web/levels.js';

// Each room brings in one new thing, starts easy, and ends with a couple of harder levels.
// Lists run level 1 to 10: room size, furniture, fewest tilts, share of random play that wins.
const room = (id, name, sizes, walls, best, ease, extras) => ({
  id, name, specs: best.map((b, i) => ({ n: sizes[i], walls: walls[i], min: b, max: b, ease: ease[i], ...extras(i) })),
});
const big = (id, name, sizes, items, from, to) => ({
  id, name, specs: sizes.map((n, i) => {
    const min = Math.round(from + (to - from) * i / 9);
    return { n, walls: Math.round(n * n * .22), min, max: min + 2, ease: 0, loose: true, items,
      clocks: 1 + (i > 3) + (i > 7), ...[{ holes: 1, dog: 1 }, { bird: 1, yarn: 1 }, { holes: 1, yarn: 2 }, { dog: 1, bird: 1 }][i % 4] };
  }),
});
const gentle = [.6, .5, .4, .35, .3, .25, .2, .15, .1, .08];
const rooms = [
  room('bedroom', 'Bedroom', [4, 5, 5, 5, 5, 5, 5, 6, 6, 6], [3, 5, 5, 6, 6, 6, 7, 8, 8, 9], [2, 2, 3, 3, 3, 4, 4, 4, 5, 5], gentle,
    i => ({ items: Math.min(3, i + 1) })),
  room('kitchen', 'Kitchen', [5, 5, 5, 5, 6, 6, 6, 6, 6, 6], [5, 5, 6, 6, 7, 8, 8, 8, 8, 8], [3, 3, 4, 4, 4, 5, 5, 5, 6, 7], gentle.map(e => e * .6),
    i => ({ items: 3, clocks: 1, yarn: i > 4 ? 1 : 0 })),
  room('library', 'Library', [5, 5, 5, 6, 6, 6, 6, 6, 7, 7], [5, 5, 6, 7, 8, 8, 8, 8, 10, 11], [3, 3, 4, 4, 5, 5, 5, 6, 6, 7], gentle.map(e => e * .6),
    i => ({ items: 3, holes: 1, clocks: i > 5 ? 1 : 0 })),
  room('lounge', 'Living room', [5, 5, 6, 6, 6, 6, 6, 7, 7, 7], [5, 5, 7, 7, 8, 8, 8, 10, 10, 11], [3, 3, 4, 4, 5, 5, 5, 6, 6, 7], gentle.map(e => e * .5),
    i => ({ items: 3, dog: 1, holes: i > 5 ? 1 : 0 })),
  room('sunroom', 'Sun room', [5, 5, 6, 6, 6, 6, 7, 7, 7, 7], [5, 5, 7, 7, 8, 8, 10, 10, 11, 11], [3, 3, 4, 4, 5, 5, 6, 6, 7, 8], gentle.map(e => e * .5),
    i => ({ items: 3, bird: 1, dog: i > 5 ? 1 : 0, clocks: i === 4 || i === 5 ? 1 : 0 })),
  room('attic', 'Attic', [6, 6, 7, 7, 7, 7, 7, 8, 8, 8], [8, 8, 10, 10, 11, 11, 11, 14, 14, 15], [5, 5, 6, 6, 7, 7, 8, 8, 9, 10], gentle.map(e => e * .2),
    i => ({ items: 3, dog: 1, holes: i % 2, bird: i % 2 ? 0 : 1, clocks: i > 6 ? 1 : 0, yarn: i === 5 || i === 9 ? 1 : 0 })),
  // From here the rooms keep growing and there is more to collect: 4, then 5, then 6 things.
  big('garage', 'Garage', [8, 8, 8, 8, 8, 8, 8, 9, 9, 9], 4, 7, 9),
  big('garden', 'Garden', [9, 9, 9, 9, 9, 9, 9, 9, 9, 9], 5, 8, 11),
  big('castle', 'Castle', [9, 9, 10, 10, 10, 10, 10, 10, 10, 10], 6, 9, 13),
];

// Every level has its own seed, so rooms can be built side by side, one worker each.
function build({ id, name, specs }, r) {
  return { id, name, levels: specs.map((s, i) => {
    const t = performance.now(), level = generate(seeded(7000 + r * 100 + i), s, 60000, 12000);
    if (!level?.done) console.error(`No match for ${name} ${i + 1}: ${JSON.stringify(s)}`);
    else if (performance.now() - t > 3000) console.error(`${name} ${i + 1} was slow: ${Math.round(performance.now() - t)} ms`);
    return level?.done ? { rows: level.rows, best: level.best } : null;
  }) };
}

if (isMainThread) {
  const only = process.argv.slice(2);
  const out = await Promise.all(rooms.map((room, r) => only.length && !only.includes(room.id) ? ROOMS.find(o => o.id === room.id) : new Promise((ok, fail) =>
    new Worker(new URL(import.meta.url), { workerData: r }).on('message', ok).on('error', fail))));
  if (out.some(r => r.levels.includes(null))) {
    out.forEach(r => r.levels.forEach((l, i) => l || console.error(`Missing: ${r.name} ${i + 1}`)));
    console.error('Nothing written.'); process.exit(1);
  }
  writeFileSync(new URL('../web/levels.js', import.meta.url),
    `// Made by tools/make-levels.mjs. "best" is the fewest tilts that solve the level.
export const ROOMS = ${JSON.stringify(out, null, 1).replace(/\[\s+"([^\]]+)\]/g, m => m.replace(/\s+/g, ' '))};\n`);
} else parentPort.postMessage(build(rooms[workerData], workerData));
