import { parse, tilt, solve, daily, stars } from './logic.js';
import { ROOMS } from './levels.js';
import { CLASSICS } from './classics.js';
import { CATS, BASKETS, FURNITURE, ITEMS, itemArt, lidArt, catArt, basketBack, basketFront, clockArt, yarnArt, dogArt, birdArt, holeArt, heartArt } from './art.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HOUSE = [...ROOMS.map(r => ({ ...r, key: r.id })), ...CLASSICS.map(r => ({ ...r, key: `classic-${r.id}`, name: `Classic ${r.name.toLowerCase()}`, classic: true }))];
const LEVELS = HOUSE.flatMap(r => r.levels.map((l, i) => ({ ...l, id: `${r.key}-${i + 1}`, room: r, name: `${r.name} ${i + 1}` })));
const LOOK = {
  bedroom: { frame: '#a33f4a', edge: '#c65a60', paper: '#f8cfa4', mark: '#f3bd8b', cloth: '#c2475a' },
  kitchen: { frame: '#d8713b', edge: '#ee9058', paper: '#fbe9b7', mark: '#f3d88d', cloth: '#3f8f8a' },
  library: { frame: '#2f6b5e', edge: '#478a7a', paper: '#e9dcb8', mark: '#dccb9d', cloth: '#a33f4a' },
  lounge: { frame: '#35598c', edge: '#5179b0', paper: '#f6d9c8', mark: '#ecc6b0', cloth: '#d8713b' },
  sunroom: { frame: '#5f8a3a', edge: '#7fab55', paper: '#fdf3c9', mark: '#f2e29c', cloth: '#d3567d' },
  attic: { frame: '#5b4a78', edge: '#7a679a', paper: '#e3c3b4', mark: '#d6ae9d', cloth: '#7a679a' },
};
const TIPS = {
  'bedroom-1': 'Swipe or use the arrows to tilt the room. Get the fish to open the basket, then get in.',
  'bedroom-2': 'Two things to collect now. The cat slides until something stops it.',
  'bedroom-3': 'From here on it is all three: fish, milk and mouse. Any order will do.',
  'kitchen-1': 'New: alarm clocks. Touch one and the cat wakes up.',
  'kitchen-6': 'New: yarn. It rolls too, and the cat can rest against it.',
  'library-1': 'New: holes. Fall in one side and come out of the other.',
  'lounge-1': 'New: the dog. It takes one step towards the cat after every tilt.',
  'sunroom-1': 'New: the bird. It always flies up, and it can hold the cat.',
};

// ---- Saved progress (this device only) ----
const save = { v: 3, at: 'bedroom-1', moves: [], best: {}, cat: 'ginger', basket: 'wicker', sound: true, streak: 0, lastDaily: '', dailyMoves: 0 };
try {
  const old = JSON.parse(localStorage.getItem('sleepy-cat'));
  if (old && !old.v) { // first version: levels were numbered 0-23 and are now the classics
    old.best = Object.fromEntries(Object.entries(old.best ?? {}).map(([k, m]) => [`classic-${['bedroom', 'kitchen', 'attic'][Math.floor(k / 8)]}-${k % 8 + 1}`, m]));
    old.at = 'bedroom-1'; old.moves = []; old.v = 2;
  }
  if (old?.v === 2) { old.moves = []; old.v = 3; } // rooms were rebuilt for collecting; stars are kept
  Object.assign(save, old);
} catch { /* play without saving */ }
const keep = () => { try { localStorage.setItem('sleepy-cat', JSON.stringify(save)); } catch { /* as above */ } };
const day = (offset = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const streak = () => (save.lastDaily === day() || save.lastDaily === day(-1) ? save.streak : 0);

// ---- Current puzzle ----
let puzzle, level, history, dirs, state, angle, busy = false, queued = 0, run = 0;

function open(at, moves = []) {
  run++; busy = false; queued = 0;
  if (at !== 'daily' && !LEVELS.some(l => l.id === at)) at = 'bedroom-1';
  if (at === 'daily') {
    const now = new Date();
    puzzle = { ...daily(now), date: day(), room: HOUSE[now.getDate() % ROOMS.length], name: 'Daily puzzle' };
  } else puzzle = LEVELS.find(l => l.id === at);
  save.at = at;
  level = parse(puzzle.rows);
  history = [level.start]; dirs = [];
  for (const d of moves) { history.push(tilt(level, history.at(-1), d)); dirs.push(d); }
  state = history.at(-1);
  angle = state.turn * 90; $('stage').classList.remove('shake');
  remember(); build(); refresh();
}
// The day is stored so yesterday's moves are never replayed on today's puzzle.
const remember = () => { save.moves = dirs; save.movesDay = day(); keep(); };

// ---- Drawing ----
const xy = i => [(i % level.n + .5) * 100, (Math.floor(i / level.n) + .5) * 100];
const catLook = () => CATS.find(c => c.id === save.cat) ?? CATS[0];
const basketLook = () => BASKETS.find(b => b.id === save.basket) ?? BASKETS[0];

// Lone and paired wall cells become furniture. Bigger clumps stay as walls.
function furnish() {
  const { n, walls } = level, seen = new Set(), solid = new Set(), cloth = LOOK[puzzle.room.id].cloth;
  let art = '';
  for (const i of walls) {
    if (seen.has(i)) continue;
    const group = [i]; seen.add(i);
    for (const g of group) for (const j of [g % n ? g - 1 : -1, g % n < n - 1 ? g + 1 : -1, g - n, g + n])
      if (walls.has(j) && !seen.has(j)) { seen.add(j); group.push(j); }
    if (group.length > 2) { group.forEach(g => solid.add(g)); continue; }
    const at = Math.min(...group);
    const set = FURNITURE[group.length === 1 ? 'single' : Math.abs(group[0] - group[1]) === 1 ? 'wide' : 'tall'];
    art += `<g transform="translate(${at % n * 100} ${Math.floor(at / n) * 100})">${set[(at * 7 + n) % set.length](cloth)}</g>`;
  }
  return { solid, art };
}

function build() {
  const S = level.n * 100, half = S / 2 + 36, c = LOOK[puzzle.room.id];
  const { solid, art } = furnish();
  const wall = i => solid.has(i);
  const blocks = [...solid].map(i => {
    const x = i % level.n, y = Math.floor(i / level.n);
    // Run into neighbouring walls so they read as one piece.
    const l = x === 0 || wall(i - 1), r = x === level.n - 1 || wall(i + 1), t = y === 0 || wall(i - level.n), b = y === level.n - 1 || wall(i + level.n);
    const bar = (a, w, u, h) => `<rect x="${x * 100 + a}" y="${y * 100 + u}" width="${w}" height="${h}"/>`;
    return `<rect x="${x * 100 + 2}" y="${y * 100 + 2}" width="96" height="96" rx="20"/>` +
      (l ? bar(-3, 53, 2, 96) : '') + (r ? bar(50, 53, 2, 96) : '') + (t ? bar(2, 96, -3, 53) : '') + (b ? bar(2, 96, 50, 53) : '') +
      (l && t ? bar(0, 24, 0, 24) : '') + (r && t ? bar(76, 24, 0, 24) : '') + (l && b ? bar(0, 24, 76, 24) : '') + (r && b ? bar(76, 24, 76, 24) : '');
  }).join('');
  const stripes = '<path d="M25 0V100M75 0V100" stroke-width="14"/>', tiles = '<path d="M0 0H100M0 0V100" stroke-width="6"/>';
  const pattern = {
    bedroom: stripes, kitchen: tiles, sunroom: tiles,
    library: '<path d="M50 0L100 50L50 100L0 50Z" stroke-width="5" fill="none"/>',
    lounge: '<path d="M50 38V62M38 50H62M0-12V12M100-12V12M0 88V112M100 88V112" stroke-width="9" stroke-linecap="round"/>',
    attic: '<path d="M0 0H100M0 50H100M30 0V50M80 50V100" stroke-width="5"/>',
  }[puzzle.room.id];
  $('room').setAttribute('viewBox', `${-half} ${-half} ${half * 2} ${half * 2}`);
  $('room').innerHTML = `<defs><pattern id="paper" width="100" height="100" patternUnits="userSpaceOnUse"><g stroke="${c.mark}">${pattern}</g></pattern></defs>
    <g id="spin"><g transform="translate(${-S / 2} ${-S / 2})">
      <rect x="-34" y="-34" width="${S + 68}" height="${S + 68}" rx="46" fill="${c.edge}"/>
      <rect x="-26" y="-26" width="${S + 52}" height="${S + 52}" rx="38" fill="${c.frame}"/>
      <rect width="${S}" height="${S}" rx="22" fill="${c.paper}"/><rect width="${S}" height="${S}" rx="22" fill="url(#paper)"/>
      ${level.holes.map(i => { const [x, y] = xy(i); return `<g transform="translate(${x} ${y})">${holeArt}</g>`; }).join('')}
      <g fill="${c.frame}">${blocks}</g>${art}
      <g data-at="${level.basket}" class="up">${basketBack(basketLook())}</g>
      ${[...level.clocks].map(i => `<g data-at="${i}" class="up">${clockArt}</g>`).join('')}
      ${level.items.map((i, m) => `<g data-at="${i}" data-item="${m}" class="up"><g class="bob">${itemArt(ITEMS[level.kinds[m]])}</g></g>`).join('')}
      ${state.yarn.map(() => `<g class="yarn">${yarnArt}</g>`).join('')}
      ${state.bird < 0 ? '' : `<g id="bird">${birdArt}</g>`}
      ${state.dog < 0 ? '' : `<g id="dog"><g id="dog-face">${dogArt}</g></g>`}
      <g id="cat"></g>
      <g data-at="${level.basket}" class="up">${basketFront(basketLook())}<g id="lid">${lidArt(basketLook())}</g></g>
      <g id="zzz"></g><g id="burst"></g>
    </g></g>`;
  drawCat(); place(state); showItems(state.got);
}

function drawCat() {
  const home = state.status === 'home', awake = state.status === 'awake';
  $('cat').innerHTML = `<g transform="${home ? 'translate(0 -14) scale(.76)' : 'translate(0 5) scale(.9)'}">${catArt(catLook(), awake)}</g>`;
  $('zzz').innerHTML = awake ? '' : '<g class="zzz"><text x="4" y="-16">z</text><text x="18" y="-28">z</text><text x="32" y="-40">z</text></g>';
}

// Positions may be cell numbers or [x, y] points mid-fall.
function place({ cat, yarn, dog, bird }) {
  const pt = p => (Array.isArray(p) ? p : xy(p));
  const put = (el, p) => el.setAttribute('transform', `translate(${pt(p)}) rotate(${-angle})`);
  const rad = angle * Math.PI / 180;
  // Shrink slightly mid-turn so the corners stay on screen.
  $('spin').setAttribute('transform', `rotate(${angle}) scale(${1 / (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)))})`);
  $('room').querySelectorAll('.up').forEach(el => put(el, +el.dataset.at));
  $('room').querySelectorAll('.yarn').forEach((el, i) => put(el, yarn[i]));
  put($('cat'), cat); put($('zzz'), cat);
  if ($('bird')) put($('bird'), bird);
  if ($('dog')) {
    put($('dog'), dog);
    const a = pt(cat), b = pt(dog), side = (a[0] - b[0]) * Math.cos(rad) - (a[1] - b[1]) * Math.sin(rad); // left or right on screen
    if (Math.abs(side) > 20) $('dog-face').setAttribute('transform', `scale(${side > 0 ? -1 : 1} 1)`);
  }
}
function showItems(got) {
  $('room').querySelectorAll('[data-item]').forEach(el => { el.style.display = got.includes(+el.dataset.item) ? 'none' : ''; });
  $('lid').style.display = got.length === level.items.length ? 'none' : '';
  $('tray').hidden = !level.items.length;
  $('tray').setAttribute('aria-label', `Collected ${got.length} of ${level.items.length}`);
  $('tray').innerHTML = [...'SKM'].filter(k => level.kinds.includes(k)).map(k =>
    `<svg class="${got.includes(level.kinds.indexOf(k)) ? 'on' : ''}" viewBox="-46 -19 92 92" aria-hidden="true">${ITEMS[k].icon}</svg>`).join('');
}

function burst(i, colour, count) {
  if (calm.matches) return;
  const [x, y] = xy(i);
  $('burst').innerHTML = `<g transform="translate(${x} ${y}) rotate(${-angle})" fill="${colour}">${Array.from({ length: count }, (_, k) => {
    const a = k / count * 2 * Math.PI, far = 80 + k % 3 * 30;
    return `<g class="fly" style="--x:${Math.cos(a) * far}px;--y:${Math.sin(a) * far - 30}px">${heartArt}</g>`;
  }).join('')}</g>`;
}

const animate = (ms, step) => new Promise(done => {
  if (calm.matches || !ms) { step(1); return done(); }
  const mine = run, t0 = performance.now();
  const frame = now => {
    if (mine !== run) return done(); // level changed or restarted
    const t = Math.min(1, Math.max(0, now - t0) / ms);
    step(t);
    if (t < 1) requestAnimationFrame(frame); else done();
  };
  requestAnimationFrame(frame);
});

async function turn(dir) {
  if (state.status !== 'play') return;
  if (busy) { queued = dir; return; }
  busy = true;
  const mine = run, before = state, from = angle;
  state = tilt(level, before, dir);
  history.push(state); dirs.push(dir); remember();
  $('left').classList.remove('nudge'); $('right').classList.remove('nudge');

  await animate(280, t => { angle = from + dir * 90 * (t * t * (3 - 2 * t)); place(before); });
  if (mine !== run) return;

  let thud = false, held = before.got;
  for (const frame of state.frames) {
    // Each thing follows its legs. A second leg starts elsewhere: that is the cat going through a hole.
    const track = legs => {
      if (!legs?.length) return null;
      const pts = legs.map(l => l.map(xy)), len = pts.map(([p, q]) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]));
      const total = len[0] + (len[1] ?? 0);
      return { ms: frame.walk ? 240 : 150 * Math.sqrt(total / 100), at(k) {
        let d = total * k, j = 0;
        if (pts.length > 1 && (d > len[0] || k === 1)) { d -= len[0]; j = 1; }
        const [p, q] = pts[j], f = len[j] ? d / len[j] : 1;
        return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      } };
    };
    const all = { cat: track(frame.cat), dog: track(frame.dog), bird: track(frame.bird), yarn: frame.yarn.map(track) };
    const longest = Math.max(...[all.cat, all.dog, all.bird, ...all.yarn].map(a => a?.ms ?? 0));
    if (frame.walk) tune([190, 150], .09, 'triangle');
    if (frame.cat.length > 1) tune([300, 450, 640], .06);
    await animate(longest, t => {
      const at = a => a && a.at(a.ms ? Math.min(1, t * longest / a.ms) ** (frame.walk ? 1 : 2) : 1);
      const now = { cat: at(all.cat), dog: at(all.dog), bird: at(all.bird), yarn: all.yarn.map(at) };
      place(now);
      for (const m of state.got) {
        const [x, y] = xy(level.items[m]);
        if (held.includes(m) || Math.hypot(now.cat[0] - x, now.cat[1] - y) >= 45) continue;
        held = [...held, m]; showItems(held);
        if (held.length === level.items.length) { burst(level.basket, '#f4c542', 8); tune([784, 988, 1319], .09); } // lid comes off
        else { burst(level.items[m], ITEMS[level.kinds[m]].balloon, 6); tune([1300, 1700], .06); }
      }
    });
    if (mine !== run) return;
    thud ||= !frame.walk;
  }

  angle = state.turn * 90; busy = false;
  drawCat(); place(state); showItems(state.got);
  if (state.status === 'home') { win(); burst(state.cat, '#ff7a5c', 10); tune([523, 659, 784, 1047], .11); }
  else if (state.status === 'awake') {
    $('stage').classList.add('shake');
    if (state.woke === 'dog') tune([260, 180, 260, 180], .08, 'square'); else tune([1200, 900, 1200, 900], .07, 'square');
  } else if (thud) tune([110], .08);
  refresh();
  if (queued) { const d = queued; queued = 0; turn(d); }
}

function win() {
  const moves = dirs.length;
  if (save.at === 'daily') {
    if (save.lastDaily !== puzzle.date) {
      save.streak = streak() + 1; save.lastDaily = puzzle.date; save.dailyMoves = moves;
    } else save.dailyMoves = Math.min(save.dailyMoves, moves);
  } else save.best[save.at] = Math.min(save.best[save.at] ?? Infinity, moves);
  keep();
}

// ---- Sound ----
let audio;
function tune(notes, gap, type = 'sine') {
  if (!save.sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * gap;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(type === 'square' ? .04 : .16, t); g.gain.exponentialRampToValueAtTime(.001, t + gap * 2);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + gap * 2);
    });
  } catch { /* silent is fine */ }
}

// ---- Text and buttons ----
const count = n => `${n} tilt${n === 1 ? '' : 's'}`;
const starRow = n => `<svg class="stars" viewBox="0 0 66 22" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i =>
  `<path class="${i < n ? 'on' : ''}" transform="translate(${i * 22})" d="M11 1l3 6.6 7 .8-5.2 4.9 1.4 7.1L11 16.9 4.8 20.4l1.4-7.1L1 8.4l7-.8Z"/>`).join('')}</svg>`;

function goal() {
  const left = [...'SKM'].filter(k => level.kinds.includes(k) && !state.got.includes(level.kinds.indexOf(k))).map(k => ITEMS[k].name);
  if (!left.length) return level.items.length ? 'The basket is open. Take the cat home!' : 'Get the cat to its basket.';
  return `Collect the ${left.join(', ').replace(/, (\w+)$/, ' and $1')} to open the basket.`;
}

// Close enough that the next step or two could reach the cat.
function dogNear() {
  if (state.dog < 0 || !dirs.length) return false;
  const [a, b] = [xy(state.cat), xy(state.dog)];
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) <= 200;
}

function refresh() {
  const { status } = state, home = status === 'home', isDaily = save.at === 'daily';
  $('title').textContent = puzzle.name;
  $('sub').textContent = `${count(dirs.length)}, best possible ${puzzle.best}` + (isDaily ? `. Streak: ${streak()}` : '');
  if (home) $('tip').innerHTML = `<span>${starRow(stars(dirs.length, puzzle.best))} Fast asleep in ${count(dirs.length)}</span>`;
  else $('tip').textContent = status === 'awake' ? (state.woke === 'dog' ? 'The dog got the cat! Take back that tilt and try something else.' : 'The alarm went off! Take back that tilt and try something else.')
    : dogNear() ? 'Careful, the dog is close!'
    : !dirs.length && isDaily ? 'One new puzzle a day, the same for everyone.' : !dirs.length && TIPS[save.at] ? TIPS[save.at] : goal();
  const awake = status === 'awake', last = save.at === LEVELS.at(-1).id || save.at === LAST;
  $('play').hidden = home || awake; $('done').hidden = !home; $('woken').hidden = !awake;
  $('share').hidden = !isDaily; $('share').textContent = 'Copy result';
  $('next').textContent = isDaily ? 'Back to levels' : last ? 'See all levels' : 'Next level';
  $('undo').disabled = $('restart').disabled = !dirs.length;
  $('left').disabled = $('right').disabled = $('hint').disabled = status !== 'play';
  $('sound').textContent = save.sound ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', save.sound);
}

function undo() { if (dirs.length) open(save.at, dirs.slice(0, -1)); }

function hint() {
  if (busy || state.status !== 'play') return;
  const path = solve(level, state);
  if (!path) { $('tip').textContent = 'The cat is stuck here. Undo a tilt or two.'; return; }
  $('tip').textContent = `Tilt ${path[0] > 0 ? 'right' : 'left'} next. ${count(path.length)} to go.`;
  $('left').classList.toggle('nudge', path[0] < 0); $('right').classList.toggle('nudge', path[0] > 0);
}

const LAST = LEVELS.findLast(l => !l.room.classic).id;
// Levels open a few ahead of the ones solved, and each room's first is always open, so one hard level never blocks the game.
function showLevels() {
  const reach = LEVELS.filter(l => !l.room.classic && save.best[l.id]).length + 5;
  const card = (l, k) => {
    const best = save.best[l.id], free = best || k === 0 || l.room.classic || LEVELS.indexOf(l) < reach;
    return `<button data-level="${l.id}" aria-current="${l.id === save.at}" ${free ? '' : 'disabled'}>${k + 1}<small>${best ? starRow(stars(best, l.best)) : free ? 'Open' : 'Locked'}</small></button>`;
  };
  $('level-list').innerHTML = HOUSE.map(r => (r === HOUSE[ROOMS.length] ? '<p class="note">The first 24 levels. These are the hard ones.</p>' : '') +
    `<h3>${r.name}</h3><div class="grid">${LEVELS.filter(l => l.room === r).map(card).join('')}</div>`).join('');
  $('levels').showModal();
  $('level-list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'center' });
}

function showCats() {
  const card = (kind, o, art) => `<button data-${kind}="${o.id}" aria-pressed="${save[kind] === o.id}"><svg viewBox="-52 -56 104 112" aria-hidden="true">${art}</svg>${o.name}<small>${o.price ?? 'Free'}</small></button>`;
  $('cat-list').innerHTML = `<h3>Cats</h3><div class="grid">${CATS.map(c => card('cat', c, catArt(c))).join('')}</div>
    <h3>Baskets</h3><div class="grid">${BASKETS.map(b => card('basket', b, basketBack(b) + basketFront(b))).join('')}</div>`;
  if (!$('cats').open) $('cats').showModal();
}

$('left').onclick = () => turn(-1);
$('right').onclick = () => turn(1);
$('undo').onclick = $('back').onclick = undo;
$('restart').onclick = $('again').onclick = $('over').onclick = () => open(save.at);
$('hint').onclick = hint;
$('open-levels').onclick = showLevels;
$('open-daily').onclick = () => open('daily');
$('open-cats').onclick = showCats;
$('sound').onclick = () => { save.sound = !save.sound; keep(); refresh(); tune([660], .1); };
$('next').onclick = () => {
  const next = LEVELS[LEVELS.findIndex(l => l.id === save.at) + 1];
  if (save.at === 'daily' || save.at === LAST || !next) showLevels(); else open(next.id);
};
$('share').onclick = async () => {
  const text = `Sleepy cat daily, ${new Date().toLocaleDateString()}: asleep in ${count(dirs.length)} (best possible ${puzzle.best}). Streak: ${streak()}`;
  try { await navigator.clipboard.writeText(text); $('share').textContent = 'Copied'; } catch { $('tip').textContent = text; }
};
$('level-list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(b.dataset.level); } };
$('cat-list').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.cat) save.cat = b.dataset.cat; else save.basket = b.dataset.basket;
  open(save.at, dirs); showCats();
  $('cat-list').querySelector(b.dataset.cat ? `[data-cat=${save.cat}]` : `[data-basket=${save.basket}]`).focus();
};
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  const act = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), z: undo, r: () => open(save.at) }[e.key];
  if (act && !e.ctrlKey && !e.metaKey) { e.preventDefault(); act(); }
});
let startX = null;
$('stage').onpointerdown = e => { startX = e.clientX; $('stage').setPointerCapture(e.pointerId); };
$('stage').onpointerup = e => {
  const d = e.clientX - startX;
  if (startX !== null && Math.abs(d) > 30) turn(Math.sign(d));
  startX = null;
};
$('stage').onpointercancel = () => { startX = null; };

const stale = save.at === 'daily' && save.movesDay !== day();
open(save.at, stale ? [] : save.moves);
