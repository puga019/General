// Game rules, solver and puzzle generator. No drawing code here, so it runs in Node too.
//
// A level is an array of row strings:
//   . empty   # wall   C cat   B basket   A alarm clock   Y ball of yarn
// Each tilt turns the room a quarter turn, then the cat and yarn fall "down" the screen.

// Direction of gravity in room coordinates after 0-3 clockwise quarter turns.
const DOWN = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function parse(rows) {
  const n = rows.length;
  const level = { n, walls: new Set(), clocks: new Set(), basket: -1, start: null };
  let cat = -1;
  const yarn = [];
  rows.join('').split('').forEach((c, i) => {
    if (c === '#') level.walls.add(i);
    if (c === 'A') level.clocks.add(i);
    if (c === 'B') level.basket = i;
    if (c === 'C') cat = i;
    if (c === 'Y') yarn.push(i);
  });
  level.start = { turn: 0, cat, yarn, status: 'play' };
  return level;
}

function fall(level, state) {
  const { n, walls, clocks, basket } = level;
  const [dx, dy] = DOWN[state.turn];
  const depth = i => (i % n) * dx + Math.floor(i / n) * dy;
  const next = i => {
    const x = (i % n) + dx, y = Math.floor(i / n) + dy;
    return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
  };
  let cat = state.cat, status = 'play';
  const yarn = [...state.yarn];
  const settled = new Set();
  // Whatever is lowest lands first, so things stack.
  const movers = [{ at: cat, id: -1 }, ...yarn.map((at, id) => ({ at, id }))]
    .sort((a, b) => depth(b.at) - depth(a.at));
  for (const { at, id } of movers) {
    let p = at;
    for (;;) {
      const q = next(p);
      if (q < 0 || walls.has(q) || settled.has(q)) break;
      if (id >= 0 && (q === basket || clocks.has(q))) break; // yarn rests against these
      p = q;
      if (id < 0 && p === basket) { status = 'home'; break; }
      if (id < 0 && clocks.has(p)) { status = 'awake'; break; }
    }
    settled.add(p);
    if (id < 0) cat = p; else yarn[id] = p;
  }
  return { turn: state.turn, cat, yarn, status };
}

/** dir is 1 for clockwise, -1 for anticlockwise. */
export function tilt(level, state, dir) {
  if (state.status !== 'play') return state;
  return fall(level, { ...state, turn: (state.turn + dir + 4) % 4 });
}

const key = s => `${s.turn}|${s.cat}|${[...s.yarn].sort((a, b) => a - b)}`;

/** Shortest list of tilts to the basket, or null if it can't be reached. */
export function solve(level, from = level.start) {
  if (from.status !== 'play') return null;
  const queue = [{ s: from, dir: 0, prev: null }];
  const seen = new Set([key(from)]);
  for (let i = 0; i < queue.length; i++) {
    for (const dir of [-1, 1]) {
      const s = tilt(level, queue[i].s, dir);
      const node = { s, dir, prev: queue[i] };
      if (s.status === 'home') {
        const path = [];
        for (let k = node; k.prev; k = k.prev) path.unshift(k.dir);
        return path;
      }
      if (s.status === 'awake' || seen.has(key(s))) continue;
      seen.add(key(s));
      queue.push(node);
    }
  }
  return null;
}

export function stars(moves, best) {
  return moves <= best ? 3 : moves <= best + 3 ? 2 : 1;
}

// Seeded random numbers, so everyone gets the same daily puzzle.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** spec: { n, walls, clocks, yarn, min, max } where min/max bound the shortest solution. */
export function generate(rng, spec, tries = 4000) {
  let fallback = null;
  for (let t = 0; t < tries; t++) {
    const cells = Array(spec.n * spec.n).fill('.');
    const put = (c, count) => {
      while (count > 0) {
        const i = Math.floor(rng() * cells.length);
        if (cells[i] === '.') { cells[i] = c; count--; }
      }
    };
    put('#', spec.walls); put('A', spec.clocks); put('Y', spec.yarn); put('B', 1); put('C', 1);
    const toRows = a => Array.from({ length: spec.n }, (_, y) => a.slice(y * spec.n, (y + 1) * spec.n).join(''));

    // Let everything land first, so the puzzle opens at rest.
    const level = parse(toRows(cells));
    const rest = fall(level, level.start);
    if (rest.status !== 'play') continue;
    const placed = cells.map(c => (c === 'C' || c === 'Y' ? '.' : c));
    placed[rest.cat] = 'C';
    rest.yarn.forEach(i => { placed[i] = 'Y'; });
    const rows = toRows(placed);
    const best = solve(parse(rows))?.length;
    if (!best || best > spec.max) continue;
    if (!fallback || best > fallback.best) fallback = { rows, best };
    if (best < spec.min) continue;

    // Clocks and yarn must matter: taking them away has to change the answer.
    const without = c => solve(parse(rows.map(r => r.replaceAll(c, '.'))))?.length;
    if (spec.clocks && without('A') === best) continue;
    if (spec.yarn && without('Y') === best) continue;
    return { rows, best };
  }
  return fallback;
}

/** date is the player's local date. */
export function daily(date) {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return generate(seeded(seed), { n: 6, walls: 8, clocks: 2, yarn: 1, min: 6, max: 10 });
}
