// Game rules, solver and puzzle generator. No drawing code here, so it runs in Node too.
//
// A level is an array of row strings:
//   . empty        # furniture or wall    C cat     B basket
//   A alarm clock  Y yarn                 D dog     F bird (flies up)
//   O hole (a level has none or two)      S fish    K milk    M mouse
//
// The basket has a lid until the cat has collected every fish, milk and mouse. A closed
// basket is solid.
//
// Each tilt turns the room a quarter turn. The cat, yarn and dog fall down the screen, the
// bird flies up, then the dog takes one step towards the cat.

// Direction of gravity in room coordinates after 0-3 clockwise quarter turns.
const ITEMS = 'SKM';
const DOWN = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function parse(rows) {
  const n = rows.length;
  const level = { n, walls: new Set(), clocks: new Set(), holes: [], items: [], kinds: [], basket: -1, start: null };
  let cat = -1, dog = -1, bird = -1;
  const yarn = [];
  rows.join('').split('').forEach((c, i) => {
    if (c === '#') level.walls.add(i);
    if (c === 'A') level.clocks.add(i);
    if (c === 'O') level.holes.push(i);
    if (ITEMS.includes(c)) { level.items.push(i); level.kinds.push(c); }
    if (c === 'B') level.basket = i;
    if (c === 'C') cat = i;
    if (c === 'Y') yarn.push(i);
    if (c === 'D') dog = i;
    if (c === 'F') bird = i;
  });
  level.start = { turn: 0, cat, yarn, dog, bird, got: [], gone: [], status: 'play', woke: '', frames: [] };
  return level;
}

/** Lone and paired wall cells are furniture; bigger clumps are walls. Returns lists of cells. */
export function groups({ n, walls }) {
  const seen = new Set(), out = [];
  for (const i of walls) {
    if (seen.has(i)) continue;
    const group = [i]; seen.add(i);
    for (const g of group) for (const j of [g % n ? g - 1 : -1, g % n < n - 1 ? g + 1 : -1, g - n, g + n])
      if (walls.has(j) && !seen.has(j)) { seen.add(j); group.push(j); }
    out.push(group.sort((a, b) => a - b));
  }
  return out;
}

/** The level as it stands once the player has cleared things out of it. */
export function current(level, state) {
  if (!state.gone.length) return level;
  const keep = set => new Set([...set].filter(i => !state.gone.includes(i)));
  return { ...level, walls: keep(level.walls), clocks: keep(level.clocks) };
}

function step(level, i, [dx, dy]) {
  const x = (i % level.n) + dx, y = Math.floor(i / level.n) + dy;
  return x < 0 || y < 0 || x >= level.n || y >= level.n ? -1 : y * level.n + x;
}

// One round of falling. Returns true if anything moved, and records the movement as a frame:
// a list of [from, to] legs for each thing (the cat has two legs when it goes through a hole).
function fallOnce(level, s) {
  const { n, walls, clocks, holes, basket, items } = level;
  const d = DOWN[s.turn];
  const depth = i => (i % n) * d[0] + Math.floor(i / n) * d[1];
  const movers = [{ at: s.cat, id: 'cat' }, ...s.yarn.map((at, id) => ({ at, id }))];
  if (s.dog >= 0) movers.push({ at: s.dog, id: 'dog' });
  movers.sort((a, b) => depth(b.at) - depth(a.at)); // lowest lands first, so things stack
  const settled = new Map(s.bird >= 0 ? [[s.bird, 'bird']] : []);
  const waiting = new Set(movers.map(m => m.at));
  const frame = { cat: [], yarn: [], dog: [], bird: [] };
  let moved = false;

  for (const { at, id } of movers) {
    waiting.delete(at);
    let p = at, from = at, warped = false;
    const legs = [];
    for (;;) {
      const q = step(level, p, d);
      if (q < 0 || walls.has(q) || settled.has(q) || (warped && waiting.has(q))) {
        const pair = [id, settled.get(q)];
        if (q >= 0 && pair.includes('cat') && pair.includes('dog') && s.status === 'play') { s.status = 'awake'; s.woke = 'dog'; }
        break;
      }
      if (id !== 'cat' && (q === basket || clocks.has(q))) break; // these only let the cat in
      if (q === basket && s.got.length < items.length) break; // lid still on
      p = q;
      if (id !== 'cat') continue;
      const item = items.indexOf(p);
      if (item >= 0 && !s.got.includes(item)) s.got = [...s.got, item];
      if (p === basket) { s.status = 'home'; break; }
      if (clocks.has(p)) { s.status = 'awake'; s.woke = 'clock'; break; }
      if (!warped && holes.includes(p)) {
        const exit = holes[0] === p ? holes[1] : holes[0];
        if (!settled.has(exit) && !waiting.has(exit)) { legs.push([from, p]); p = from = exit; warped = true; }
      }
    }
    legs.push([from, p]);
    if (p !== at || warped) moved = true;
    settled.set(p, id);
    if (id === 'cat') { s.cat = p; frame.cat = legs; }
    else if (id === 'dog') { s.dog = p; frame.dog = legs; }
    else { s.yarn[id] = p; frame.yarn[id] = legs; }
  }

  if (s.bird >= 0) {
    const from = s.bird;
    for (;;) {
      const q = step(level, s.bird, [-d[0], -d[1]]);
      if (q < 0 || walls.has(q) || clocks.has(q) || q === basket || (settled.has(q) && q !== from)) break;
      s.bird = q; moved = true;
    }
    frame.bird = [[from, s.bird]];
  }
  if (moved) s.frames.push(frame);
  return moved;
}

function settle(level, s) {
  for (let i = 0; i < 12 && s.status === 'play' && fallOnce(level, s); i++);
}

/** dir is 1 for clockwise, -1 for anticlockwise. */
export function tilt(level, state, dir) {
  if (state.status !== 'play') return state;
  level = current(level, state);
  const s = { ...state, yarn: [...state.yarn], turn: (state.turn + dir + 4) % 4, frames: [] };
  settle(level, s);
  if (s.status === 'play' && s.dog >= 0) {
    const [dx, dy] = DOWN[s.turn], n = level.n;
    const gap = (s.cat % n - s.dog % n) * dy - (Math.floor(s.cat / n) - Math.floor(s.dog / n)) * dx; // along the screen
    const q = gap ? step(level, s.dog, [dy * Math.sign(gap), -dx * Math.sign(gap)]) : -1;
    const blocked = q < 0 || level.walls.has(q) || level.clocks.has(q) || q === level.basket || q === s.bird || s.yarn.includes(q);
    if (!blocked) {
      s.frames.push({ walk: true, cat: [[s.cat, s.cat]], yarn: s.yarn.map(y => [[y, y]]), dog: [[s.dog, q]], bird: s.bird < 0 ? [] : [[s.bird, s.bird]] });
      if (q === s.cat) { s.status = 'awake'; s.woke = 'dog'; }
      else { s.dog = q; settle(level, s); }
    }
  }
  return s;
}

/** What a helper can be used on: [{ use, cells, name }]. `use` is the text saved in the move list. */
export function targets(level, state, tool) {
  if (state.status !== 'play') return [];
  if (tool === 'dart') return level.items.map((i, k) => ({ use: `dart ${k}`, cells: [i], name: 'balloon' })).filter((_, k) => !state.got.includes(k));
  const now = current(level, state);
  return [
    ...groups(now).filter(g => g.length < 3).map(cells => ({ use: `clear cell ${cells[0]}`, cells, name: 'furniture' })),
    ...[...now.clocks].map(i => ({ use: `clear cell ${i}`, cells: [i], name: 'alarm clock' })),
    ...state.yarn.map((i, k) => ({ use: `clear yarn ${k}`, cells: [i], name: 'yarn' })),
    ...(state.dog < 0 ? [] : [{ use: 'clear dog', cells: [state.dog], name: 'dog' }]),
    ...(state.bird < 0 ? [] : [{ use: 'clear bird', cells: [state.bird], name: 'bird' }]),
  ];
}

/** One move: 1 or -1 to tilt, or the `use` text of a helper. Helpers can make things fall, but the dog stays put. */
export function play(level, state, move) {
  if (typeof move === 'number') return tilt(level, state, move);
  const target = targets(level, state, move.split(' ')[0]).find(t => t.use === move);
  if (!target) return state;
  const s = { ...state, yarn: [...state.yarn], frames: [] };
  const [tool, what, k] = move.split(' ');
  if (tool === 'dart') s.got = [...s.got, +what];
  else if (what === 'cell') s.gone = [...s.gone, ...target.cells];
  else if (what === 'yarn') s.yarn.splice(+k, 1);
  else s[what] = -1;
  settle(current(level, s), s);
  return s;
}

// Everything that affects play, packed into one number.
function key(n, s) {
  const cells = n * n + 1;
  let k = s.turn;
  for (const i of [s.cat, s.dog + 1, s.bird + 1, ...(s.yarn.length > 1 ? [...s.yarn].sort((a, b) => a - b) : s.yarn)]) k = k * cells + i;
  let got = 0;
  for (const g of s.got) got |= 1 << g;
  return k * 64 + got;
}

/** Shortest list of tilts that collects everything and reaches the basket, or null if there is none within `limit`. */
export function solve(level, from = level.start, limit = Infinity) {
  if (from.status !== 'play') return null;
  level = current(level, from);
  from = { ...from, gone: [] };
  const queue = [{ s: from, dir: 0, prev: null, depth: 0 }];
  const seen = new Set([key(level.n, from)]);
  for (let i = 0; i < queue.length && queue[i].depth < limit; i++) {
    for (const dir of [-1, 1]) {
      const s = tilt(level, queue[i].s, dir);
      const node = { s, dir, prev: queue[i], depth: queue[i].depth + 1 };
      if (s.status === 'home') {
        const path = [];
        for (let k = node; k.prev; k = k.prev) path.unshift(k.dir);
        return path;
      }
      if (s.status !== 'play') continue;
      const id = key(level.n, s);
      if (seen.has(id)) continue;
      seen.add(id);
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

/** How a player tilting at random gets on: share of tries that win, and that each danger ends. */
export function luck(level, best, rng, tries = 60) {
  const out = { home: 0, clock: 0, dog: 0 };
  for (let t = 0; t < tries; t++) {
    let s = level.start;
    for (let k = 0; k < best * 3 + 6 && s.status === 'play'; k++) s = tilt(level, s, rng() < .5 ? -1 : 1);
    if (s.status === 'home') out.home += 1 / tries;
    if (s.status === 'awake') out[s.woke] += 1 / tries;
  }
  return out;
}

/**
 * spec: { n, walls, clocks, yarn, dog, bird, holes, items, min, max, ease }
 * min/max bound the shortest solution. ease is the least share of random play that must win.
 */
export function generate(rng, spec, tries = 6000, maxMs = Infinity) {
  const began = maxMs < Infinity ? performance.now() : 0; // the daily puzzle never uses a clock, so it is the same everywhere
  const { n, walls = 0, clocks = 0, yarn = 0, dog = 0, bird = 0, holes = 0, items = 0, min, max, ease = 0 } = spec;
  const pick = k => Math.floor(rng() * k);
  const toRows = a => Array.from({ length: n }, (_, y) => a.slice(y * n, (y + 1) * n).join(''));
  let fallback = null;
  for (let t = 0; t < tries; t++) {
    if (began && performance.now() - began > maxMs) break;
    const cells = Array(n * n).fill('.');
    if (holes) { // on opposite sides of the room
      const a = pick(n), b = pick(n), across = rng() < .5;
      cells[across ? a * n : a] = 'O';
      cells[across ? b * n + n - 1 : (n - 1) * n + b] = 'O';
    }
    for (let left = walls; left > 0;) { // single pieces and pairs, so they can be drawn as furniture
      const i = pick(n * n);
      if (cells[i] !== '.') continue;
      cells[i] = '#'; left--;
      const j = rng() < .5 ? (i % n < n - 1 ? i + 1 : -1) : i + n;
      if (left && rng() < .6 && cells[j] === '.') { cells[j] = '#'; left--; }
    }
    const put = (c, count) => { while (count > 0) { const i = pick(n * n); if (cells[i] === '.') { cells[i] = c; count--; } } };
    put('A', clocks); put('Y', yarn); put('D', dog); put('F', bird); put('B', 1); put('C', 1);

    // Let everything land first, so the puzzle opens at rest.
    const first = parse(toRows(cells));
    const rest = { ...first.start, yarn: [...first.start.yarn], frames: [] };
    settle(first, rest);
    if (rest.status !== 'play' || first.holes.some(h => [rest.cat, rest.dog, rest.bird, ...rest.yarn].includes(h))) continue;
    const placed = cells.map(c => ('CYDF'.includes(c) ? '.' : c));
    placed[rest.cat] = 'C';
    rest.yarn.forEach(i => { placed[i] = 'Y'; });
    if (dog) placed[rest.dog] = 'D';
    if (bird) placed[rest.bird] = 'F';
    if (!solve(parse(toRows(placed)))) continue;
    const free = placed.map((c, i) => (c === '.' ? i : -1)).filter(i => i >= 0);
    let rows, best;
    for (let k = 0; k < 6; k++) {
      const trial = [...placed];
      for (const c of ITEMS.repeat(3).slice(0, items)) { let i; do i = free[pick(free.length)]; while (trial[i] !== '.'); trial[i] = c; }
      rows = toRows(trial);
      best = solve(parse(rows), undefined, max)?.length;
      if (best && best <= max && (!fallback || best > fallback.best)) fallback = { rows, best };
      if (best >= min && best <= max) break;
      best = 0;
    }
    if (!best) continue;

    // Everything in the room must earn its place: helpers change the answer, dangers actually bite.
    const without = c => solve(parse(rows.map(r => r.replaceAll(c, '.'))), undefined, best)?.length;
    const idle = [yarn && 'Y', bird && 'F', holes && 'O'].filter(Boolean).map(c => without(c) === best);
    if (spec.loose ? idle.length && idle.every(Boolean) : idle.some(Boolean)) continue; // in busy rooms one that matters is enough
    const odds = luck(parse(rows), best, rng);
    if (odds.home < ease || (clocks && odds.clock < .08) || (dog && odds.dog < .08)) continue;

    return { rows, best, done: true };
  }
  return fallback;
}

// The daily puzzle has a different star each day of the week, Sunday first.
const WEEK = [
  { dog: 1, bird: 1, min: 5, max: 9 }, { yarn: 1, clocks: 1, min: 4, max: 7 }, { holes: 1, clocks: 1, min: 4, max: 7 }, { dog: 1, min: 4, max: 7 },
  { bird: 1, clocks: 1, min: 4, max: 8 }, { dog: 1, holes: 1, min: 5, max: 8 }, { bird: 1, holes: 1, min: 5, max: 9 },
];

/** date is the player's local date. */
export function daily(date) {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return generate(seeded(seed), { n: 6, walls: 8, items: 3, ease: .05, ...WEEK[date.getDay()] });
}
