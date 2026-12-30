// Rebuilds web/levels.js. Change the specs or the seed, then run: npm run levels
import { writeFileSync } from 'node:fs';
import { generate, seeded } from '../web/logic.js';

const rng = seeded(4021);
const spec = (n, walls, clocks, yarn, best) => ({ n, walls, clocks, yarn, min: best, max: best });
const rooms = [
  { id: 'bedroom', name: 'Bedroom', specs: [
    spec(4, 3, 0, 0, 1), spec(5, 5, 0, 0, 2), spec(5, 6, 0, 0, 3), spec(5, 6, 0, 0, 4),
    spec(5, 5, 1, 0, 3), spec(5, 6, 1, 0, 4), spec(5, 6, 1, 0, 5), spec(5, 6, 2, 0, 5)] },
  { id: 'kitchen', name: 'Kitchen', specs: [
    spec(5, 5, 1, 1, 3), spec(5, 5, 1, 1, 4), spec(6, 8, 1, 1, 5), spec(6, 8, 2, 0, 6),
    spec(6, 8, 2, 1, 6), spec(6, 9, 2, 1, 7), spec(6, 8, 2, 1, 7), spec(6, 8, 2, 1, 8)] },
  { id: 'attic', name: 'Attic', specs: [
    spec(6, 8, 2, 1, 7), spec(6, 7, 2, 2, 8), spec(6, 8, 2, 2, 8), spec(7, 11, 2, 1, 9),
    spec(7, 10, 3, 2, 9), spec(7, 11, 3, 2, 10), spec(7, 11, 3, 2, 11), spec(7, 11, 3, 2, 12)] },
];

const out = rooms.map(({ id, name, specs }) => ({
  id, name,
  levels: specs.map(s => {
    const level = generate(rng, s, 400000);
    if (level?.best !== s.min) throw new Error(`No level found for ${JSON.stringify(s)}`);
    return level;
  }),
}));

writeFileSync(new URL('../web/levels.js', import.meta.url),
  `// Made by tools/make-levels.mjs. "best" is the fewest tilts that solve the level.
export const ROOMS = ${JSON.stringify(out, null, 1).replace(/\[\s+"([^\]]+)\]/g, m => m.replace(/\s+/g, ' '))};\n`);
