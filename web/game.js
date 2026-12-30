import { parse, tilt, solve, daily, stars } from './logic.js';
import { ROOMS } from './levels.js';
import { CATS, BASKETS, catArt, basketBack, basketFront, clockArt, yarnArt } from './art.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LEVELS = ROOMS.flatMap(r => r.levels.map((l, i) => ({ ...l, room: r, name: `${r.name} ${i + 1}` })));
const LOOK = {
  bedroom: { frame: '#a33f4a', edge: '#c65a60', paper: '#f8cfa4', mark: '#f3bd8b' },
  kitchen: { frame: '#d8713b', edge: '#ee9058', paper: '#fbe9b7', mark: '#f3d88d' },
  attic: { frame: '#5b4a78', edge: '#7a679a', paper: '#e3c3b4', mark: '#d6ae9d' },
};
const TIPS = {
  0: 'Tilt the room so the cat slides into its basket. Swipe, or use the arrows.',
  1: 'The cat slides until something stops it.',
  4: 'New: alarm clocks. Touch one and the cat wakes up.',
  8: 'New: yarn. It rolls too, and the cat can rest against it.',
};

// ---- Saved progress (this device only) ----
const save = { at: 0, moves: [], best: {}, cat: 'ginger', basket: 'wicker', sound: true, streak: 0, lastDaily: '', dailyMoves: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem('sleepy-cat'))); } catch { /* play without saving */ }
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
  if (at !== 'daily' && !LEVELS[at]) at = 0;
  if (at === 'daily') {
    const now = new Date();
    puzzle = { ...daily(now), date: day(), room: ROOMS[now.getDate() % ROOMS.length], name: 'Daily puzzle' };
  } else puzzle = LEVELS[at];
  save.at = at;
  level = parse(puzzle.rows);
  history = [level.start]; dirs = [];
  for (const d of moves) { history.push(tilt(level, history.at(-1), d)); dirs.push(d); }
  state = history.at(-1);
  angle = state.turn * 90;
  remember(); build(); refresh();
}
// The day is stored so yesterday's moves are never replayed on today's puzzle.
const remember = () => { save.moves = dirs; save.movesDay = day(); keep(); };

// ---- Drawing ----
const xy = i => [(i % level.n + .5) * 100, (Math.floor(i / level.n) + .5) * 100];
const catLook = () => CATS.find(c => c.id === save.cat) ?? CATS[0];
const basketLook = () => BASKETS.find(b => b.id === save.basket) ?? BASKETS[0];

function build() {
  const S = level.n * 100, half = S / 2 + 40, c = LOOK[puzzle.room.id];
  const wall = i => level.walls.has(i);
  const blocks = [...level.walls].map(i => {
    const x = i % level.n, y = Math.floor(i / level.n);
    // Run into neighbouring walls so they read as one piece.
    const l = x === 0 || wall(i - 1), r = x === level.n - 1 || wall(i + 1), t = y === 0 || wall(i - level.n), b = y === level.n - 1 || wall(i + level.n);
    const bar = (a, w, u, h) => `<rect x="${x * 100 + a}" y="${y * 100 + u}" width="${w}" height="${h}"/>`;
    return `<rect x="${x * 100 + 2}" y="${y * 100 + 2}" width="96" height="96" rx="20"/>` +
      (l ? bar(-3, 53, 2, 96) : '') + (r ? bar(50, 53, 2, 96) : '') + (t ? bar(2, 96, -3, 53) : '') + (b ? bar(2, 96, 50, 53) : '') +
      (l && t ? bar(0, 24, 0, 24) : '') + (r && t ? bar(76, 24, 0, 24) : '') + (l && b ? bar(0, 24, 76, 24) : '') + (r && b ? bar(76, 24, 76, 24) : '');
  }).join('');
  const pattern = {
    bedroom: '<path d="M25 0V100M75 0V100" stroke-width="14"/>',
    kitchen: '<path d="M0 0H100M0 0V100" stroke-width="6"/>',
    attic: '<path d="M0 0H100M0 50H100M30 0V50M80 50V100" stroke-width="5"/>',
  }[puzzle.room.id];
  $('room').setAttribute('viewBox', `${-half} ${-half} ${half * 2} ${half * 2}`);
  $('room').innerHTML = `<defs><pattern id="paper" width="100" height="100" patternUnits="userSpaceOnUse"><g stroke="${c.mark}">${pattern}</g></pattern></defs>
    <g id="spin"><g transform="translate(${-S / 2} ${-S / 2})">
      <rect x="-34" y="-34" width="${S + 68}" height="${S + 68}" rx="46" fill="${c.edge}"/>
      <rect x="-26" y="-26" width="${S + 52}" height="${S + 52}" rx="38" fill="${c.frame}"/>
      <rect width="${S}" height="${S}" rx="22" fill="${c.paper}"/><rect width="${S}" height="${S}" rx="22" fill="url(#paper)"/>
      <g fill="${c.frame}">${blocks}</g>
      <g data-at="${level.basket}" class="up">${basketBack(basketLook())}</g>
      ${[...level.clocks].map(i => `<g data-at="${i}" class="up">${clockArt}</g>`).join('')}
      ${state.yarn.map(() => `<g class="yarn">${yarnArt}</g>`).join('')}
      <g id="cat"></g>
      <g data-at="${level.basket}" class="up">${basketFront(basketLook())}</g>
      <g id="zzz"></g>
    </g></g>`;
  drawCat(); place(state.cat, state.yarn);
}

function drawCat() {
  const home = state.status === 'home', awake = state.status === 'awake';
  $('cat').innerHTML = `<g transform="${home ? 'translate(0 -14) scale(.76)' : 'translate(0 5) scale(.9)'}">${catArt(catLook(), awake)}</g>`;
  $('zzz').innerHTML = awake ? '' : '<g class="zzz"><text x="4" y="-16">z</text><text x="18" y="-28">z</text><text x="32" y="-40">z</text></g>';
}

// Positions may be cell numbers or [x, y] points mid-fall.
function place(cat, yarn) {
  const pt = p => (Array.isArray(p) ? p : xy(p));
  const put = (el, p) => el.setAttribute('transform', `translate(${pt(p)}) rotate(${-angle})`);
  const rad = angle * Math.PI / 180;
  // Shrink slightly mid-turn so the corners stay on screen.
  $('spin').setAttribute('transform', `rotate(${angle}) scale(${1 / (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)))})`);
  $('room').querySelectorAll('.up').forEach(el => put(el, +el.dataset.at));
  $('room').querySelectorAll('.yarn').forEach((el, i) => put(el, yarn[i]));
  put($('cat'), cat); put($('zzz'), cat);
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

  await animate(280, t => { angle = from + dir * 90 * (t * t * (3 - 2 * t)); place(before.cat, before.yarn); });
  if (mine !== run) return;

  const falls = [before.cat, ...before.yarn].map((a, i) => {
    const p = xy(a), q = xy(i ? state.yarn[i - 1] : state.cat);
    return { p, q, ms: 150 * Math.sqrt((Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1])) / 100) };
  });
  const longest = Math.max(...falls.map(f => f.ms));
  await animate(longest, t => {
    const [cat, ...yarn] = falls.map(({ p, q, ms }) => {
      const k = ms ? Math.min(1, t * longest / ms) ** 2 : 1;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    });
    place(cat, yarn);
  });
  if (mine !== run) return;

  angle = state.turn * 90; busy = false;
  drawCat(); place(state.cat, state.yarn);
  if (state.status === 'home') { win(); tune([523, 659, 784, 1047], .11); }
  else if (state.status === 'awake') tune([1200, 900, 1200, 900], .07, 'square');
  else if (longest) tune([110], .08);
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
  `<path class="${i < n ? 'on' : ''}" transform="translate(${i * 22})" d="M11 1l3 6.6 7 .8-5.200 4.900 1.400 7.100L11 16.900 4.800 20.400l1.400-7.100L1 8.400l7-.8Z"/>`).join('')}</svg>`;

function refresh() {
  const { status } = state, home = status === 'home', isDaily = save.at === 'daily';
  $('title').textContent = puzzle.name;
  $('sub').textContent = `${count(dirs.length)}, best possible ${puzzle.best}` + (isDaily ? `. Streak: ${streak()}` : '');
  if (home) $('tip').innerHTML = `<span>${starRow(stars(dirs.length, puzzle.best))} Fast asleep in ${count(dirs.length)}</span>`;
  else $('tip').textContent = status === 'awake' ? 'The alarm went off! Undo that tilt, or start again.'
    : (!isDaily && TIPS[save.at]) || (isDaily ? 'One new puzzle a day, the same for everyone.' : 'Get the cat to its basket.');
  $('play').hidden = home; $('done').hidden = !home;
  $('share').hidden = !isDaily; $('share').textContent = 'Copy result';
  $('next').textContent = isDaily ? 'Back to levels' : save.at === LEVELS.length - 1 ? 'See all levels' : 'Next level';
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

// Levels open a few ahead of the ones solved, so one hard level never blocks the game.
function showLevels() {
  const reach = Object.keys(save.best).length + 3;
  let i = 0;
  $('level-list').innerHTML = ROOMS.map(r => `<h3>${r.name}</h3><div class="grid">${r.levels.map((l, k) => {
    const at = i++, best = save.best[at];
    return `<button data-level="${at}" aria-current="${at === save.at}" ${at >= reach && !best ? 'disabled' : ''}>${k + 1}<small>${best ? starRow(stars(best, l.best)) : at < reach ? 'Open' : 'Locked'}</small></button>`;
  }).join('')}</div>`).join('');
  $('levels').showModal();
}

function showCats() {
  const card = (kind, o, art) => `<button data-${kind}="${o.id}" aria-pressed="${save[kind] === o.id}"><svg viewBox="-52 -56 104 112" aria-hidden="true">${art}</svg>${o.name}<small>${o.price ?? 'Free'}</small></button>`;
  $('cat-list').innerHTML = `<h3>Cats</h3><div class="grid">${CATS.map(c => card('cat', c, catArt(c))).join('')}</div>
    <h3>Baskets</h3><div class="grid">${BASKETS.map(b => card('basket', b, basketBack(b) + basketFront(b))).join('')}</div>`;
  if (!$('cats').open) $('cats').showModal();
}

$('left').onclick = () => turn(-1);
$('right').onclick = () => turn(1);
$('undo').onclick = undo;
$('restart').onclick = $('again').onclick = () => open(save.at);
$('hint').onclick = hint;
$('open-levels').onclick = showLevels;
$('open-daily').onclick = () => open('daily');
$('open-cats').onclick = showCats;
$('sound').onclick = () => { save.sound = !save.sound; keep(); refresh(); tune([660], .1); };
$('next').onclick = () => (save.at === 'daily' || save.at === LEVELS.length - 1 ? showLevels() : open(save.at + 1));
$('share').onclick = async () => {
  const text = `Sleepy cat daily, ${new Date().toLocaleDateString()}: asleep in ${count(dirs.length)} (best possible ${puzzle.best}). Streak: ${streak()}`;
  try { await navigator.clipboard.writeText(text); $('share').textContent = 'Copied'; } catch { $('tip').textContent = text; }
};
$('level-list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.level); } };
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
