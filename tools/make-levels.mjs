// Rebuilds web/levels.js. Change the specs or the seed, then run: npm run levels
// Doing that after release changes the levels people already have stars on.
import { writeFileSync } from 'node:fs';
import { generate, seeded } from '../web/logic.js';

// Each room brings in one new thing, starts easy, and ends with a couple of harder levels.
// Lists run level 1 to 10: room size, furniture, fewest tilts, share of random play that wins.
const room = (id, name, sizes, walls, best, ease, extras) => ({
  id, name, specs: best.map((b, i) => ({ n: sizes[i], walls: walls[i], min: b, max: b, ease: ease[i], ...extras(i) })),
});
const gentle = [.6, .5, .45, .4, .35, .3, .25, .2, .15, .1];
const rooms = [
  room('bedroom', 'Bedroom', [4, 5, 5, 5, 5, 5, 5, 6, 6, 6], [3, 5, 5, 6, 6, 6, 7, 8, 8, 9], [1, 1, 2, 2, 2, 3, 3, 3, 4, 4], gentle,
    i => ({ mouse: i > 1 ? 1 : 0 })),
  room('kitchen', 'Kitchen', [5, 5, 5, 5, 6, 6, 6, 6, 6, 6], [5, 5, 6, 6, 7, 8, 8, 8, 8, 8], [2, 2, 3, 3, 3, 3, 4, 4, 5, 5], gentle.map(e => e * .8),
    i => ({ mouse: 1, clocks: 1, yarn: i > 4 ? 1 : 0 })),
  room('library', 'Library', [5, 5, 5, 6, 6, 6, 6, 6, 7, 7], [5, 5, 6, 7, 8, 8, 8, 8, 10, 11], [1, 2, 2, 3, 3, 4, 4, 4, 5, 6], gentle.map(e => e * .8),
    i => ({ mouse: 1, holes: 1, clocks: i > 5 ? 1 : 0 })),
  room('lounge', 'Living room', [5, 5, 6, 6, 6, 6, 6, 7, 7, 7], [5, 5, 7, 7, 8, 8, 8, 10, 10, 11], [2, 2, 2, 3, 3, 4, 4, 4, 5, 6], gentle.map(e => e * .7),
    i => ({ mouse: 1, dog: 1, holes: i > 5 ? 1 : 0 })),
  room('sunroom', 'Sun room', [5, 5, 6, 6, 6, 6, 7, 7, 7, 7], [5, 5, 7, 7, 8, 8, 10, 10, 11, 11], [2, 2, 3, 3, 3, 4, 4, 5, 5, 6], gentle.map(e => e * .7),
    i => ({ mouse: 1, bird: 1, dog: i > 5 ? 1 : 0, clocks: i === 4 || i === 5 ? 1 : 0 })),
  room('attic', 'Attic', [6, 6, 7, 7, 7, 7, 7, 8, 8, 8], [8, 8, 10, 10, 11, 11, 11, 14, 14, 15], [3, 4, 4, 5, 5, 5, 6, 6, 7, 8], gentle.map(e => e * .4),
    i => ({ mouse: 1, dog: 1, holes: i % 2, bird: i % 2 ? 0 : 1, clocks: i > 6 ? 1 : 0, yarn: i === 5 || i > 7 ? 1 : 0 })),
];

const out = rooms.map(({ id, name, specs }, r) => ({
  id, name,
  levels: specs.map((s, i) => {
    const level = generate(seeded(7000 + r * 100 + i), s, 60000);
    if (level?.best !== s.min || (s.mouse && !level.rows.join('').includes('M'))) throw new Error(`No level found for ${name} ${i + 1}: ${JSON.stringify(s)}`);
    return level;
  }),
}));

writeFileSync(new URL('../web/levels.js', import.meta.url),
  `// Made by tools/make-levels.mjs. "best" is the fewest tilts that solve the level.
export const ROOMS = ${JSON.stringify(out, null, 1).replace(/\[\s+"([^\]]+)\]/g, m => m.replace(/\s+/g, ' '))};\n`);
