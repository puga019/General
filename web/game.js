import { parse, play, targets, groups, current, solve, daily, stars } from './logic.js';
import { ROOMS } from './levels.js';
import { CLASSICS } from './classics.js';
import { CATS, BASKETS, FURNITURE, ITEMS, HELPERS, OFFERS, COIN, dartArt, itemArt, lidArt, catArt, basketBack, basketFront, clockArt, yarnArt, dogArt, birdArt, holeArt, heartArt } from './art.js';
import { party, stopParty } from './party.js';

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
  garage: { frame: '#4d5b66', edge: '#6d7d89', paper: '#dfe3dc', mark: '#cdd3cb', cloth: '#d8a22b' },
  garden: { frame: '#3f7a3c', edge: '#5c9c55', paper: '#d5ebb0', mark: '#c2de98', cloth: '#d3567d' },
  castle: { frame: '#7b2f4b', edge: '#a04b69', paper: '#ead8c6', mark: '#dbc4ae', cloth: '#35598c' },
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
  'garage-1': 'A bigger room, and four things to collect.',
  'garden-1': 'Bigger still, with five things to collect. Darts are handy here.',
  'castle-1': 'The grand finale: six things to collect in the biggest rooms.',
  'sunroom-1': 'New: the bird. It always flies up, and it can hold the cat.',
};

// Points for finishing: a base, more for each thing collected, more for each star.
function worth(l, moves) { return 20 + 10 * (l.rows.join('').match(/[SKM]/g)?.length ?? 0) + 10 * stars(moves, l.best); }

// ---- Saved progress (this device only) ----
const save = { v: 4, at: 'bedroom-1', moves: [], best: {}, cat: 'ginger', basket: 'wicker', sound: true, streak: 0, lastDaily: '', dailyMoves: 0,
  points: 0, paid: {}, dart: 3, clear: 2, hint: 5 };
try {
  const old = JSON.parse(localStorage.getItem('sleepy-cat'));
  if (old && !old.v) { // first version: levels were numbered 0-23 and are now the classics
    old.best = Object.fromEntries(Object.entries(old.best ?? {}).map(([k, m]) => [`classic-${['bedroom', 'kitchen', 'attic'][Math.floor(k / 8)]}-${k % 8 + 1}`, m]));
    old.at = 'bedroom-1'; old.moves = []; old.v = 2;
  }
  if (old?.v === 2) { old.moves = []; old.v = 3; } // rooms were rebuilt for collecting; stars are kept
  if (old?.v === 3) { // points arrived: pay out for stars already earned
    old.v = 4; old.points = 0; old.paid = {};
    for (const l of LEVELS) if (old.best?.[l.id]) old.points += old.paid[l.id] = worth(l, old.best[l.id]);
  }
  Object.assign(save, old);
} catch { /* play without saving */ }
const keep = () => { try { localStorage.setItem('sleepy-cat', JSON.stringify(save)); } catch { /* as above */ } };
const day = (offset = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const streak = () => (save.lastDaily === day() || save.lastDaily === day(-1) ? save.streak : 0);

// ---- Current puzzle ----
let puzzle, level, history, dirs, state, angle, busy = false, queued = 0, run = 0, aiming = '', gained = 0, hinted = '';
const tilts = () => dirs.filter(d => typeof d === 'number').length;
const now = () => current(level, state);

// Helpers used on an attempt that was undone or abandoned go back in the bag.
function refund(moves) { for (const m of moves) if (typeof m === 'string') save[m.split(' ')[0]]++; }

function open(at, moves = []) {
  run++; busy = false; queued = 0; aiming = ''; gained = 0; stopParty();
  if (state && state.status !== 'home') refund(dirs.slice(at === save.at ? moves.length : 0));
  if (at !== 'daily' && !LEVELS.some(l => l.id === at)) at = 'bedroom-1';
  if (at === 'daily') {
    const now = new Date();
    puzzle = { ...daily(now), date: day(), room: HOUSE[now.getDate() % ROOMS.length], name: 'Daily puzzle' };
  } else puzzle = LEVELS.find(l => l.id === at);
  save.at = at;
  level = parse(puzzle.rows);
  history = [level.start]; dirs = [];
  for (const d of moves) { history.push(play(level, history.at(-1), d)); dirs.push(d); }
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
  const n = level.n, solid = new Set(), cloth = LOOK[puzzle.room.id].cloth;
  let art = '';
  for (const group of groups(now())) {
    if (group.length > 2) { group.forEach(g => solid.add(g)); continue; }
    const at = group[0];
    const set = FURNITURE[group.length === 1 ? 'single' : group[1] - at === 1 ? 'wide' : 'tall'];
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
    garage: '<path d="M0 0H100M0 50H100" stroke-width="8"/>', castle: tiles,
    garden: '<path d="M18 40V22M30 40L36 26M68 88V70M80 88L86 74" stroke-width="7" stroke-linecap="round"/>',
    attic: '<path d="M0 0H100M0 50H100M30 0V50M80 50V100" stroke-width="5"/>',
  }[puzzle.room.id];
  $('room').setAttribute('viewBox', `${-half} ${-half} ${half * 2} ${half * 2}`);
  $('room').innerHTML = `<defs><pattern id="paper" width="100" height="100" patternUnits="userSpaceOnUse"><g stroke="${c.mark}">${pattern}</g></pattern></defs>
    <g id="spin"><g id="cells" transform="translate(${-S / 2} ${-S / 2})">
      <rect x="-34" y="-34" width="${S + 68}" height="${S + 68}" rx="46" fill="${c.edge}"/>
      <rect x="-26" y="-26" width="${S + 52}" height="${S + 52}" rx="38" fill="${c.frame}"/>
      <rect width="${S}" height="${S}" rx="22" fill="${c.paper}"/><rect width="${S}" height="${S}" rx="22" fill="url(#paper)"/>
      ${level.holes.map(i => { const [x, y] = xy(i); return `<g transform="translate(${x} ${y})">${holeArt}</g>`; }).join('')}
      <g fill="${c.frame}">${blocks}</g>${art}
      <g data-at="${level.basket}" class="up">${basketBack(basketLook())}</g>
      ${[...now().clocks].map(i => `<g data-at="${i}" class="up">${clockArt}</g>`).join('')}
      ${level.items.map((i, m) => `<g data-at="${i}" data-item="${m}" class="up"><g class="bob">${itemArt(ITEMS[level.kinds[m]])}</g></g>`).join('')}
      ${state.yarn.map(() => `<g class="yarn">${yarnArt}</g>`).join('')}
      ${state.bird < 0 ? '' : `<g id="bird">${birdArt}</g>`}
      ${state.dog < 0 ? '' : `<g id="dog"><g id="dog-face">${dogArt}</g></g>`}
      <g id="cat"></g>
      <g data-at="${level.basket}" class="up">${basketFront(basketLook())}<g id="lid">${lidArt(basketLook())}</g></g>
      <g id="zzz"></g><g id="burst"></g><g id="words"></g><g id="aim"></g>
    </g></g>`;
  drawCat(); place(state); showItems(state.got);
}

function drawCat() {
  const home = state.status === 'home', awake = state.status === 'awake';
  $('cat').innerHTML = `<g transform="${home ? 'translate(0 -14) scale(.76)' : 'translate(0 5) scale(.9)'}"><g class="${home ? 'joy' : ''}">${catArt(catLook(), awake)}</g></g>`;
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
  $('tray').innerHTML = [...'SKM'].map(k => {
    const all = level.kinds.filter(x => x === k).length, have = got.filter(g => level.kinds[g] === k).length;
    return all && `<span class="${have === all ? 'on' : ''}"><svg viewBox="-46 -19 92 92" aria-hidden="true">${ITEMS[k].icon}</svg>${all > 1 ? `<b>${have}/${all}</b>` : ''}</span>`;
  }).filter(Boolean).join('');
}

function burst(i, colour, count, text = '') {
  if (calm.matches) return;
  const [x, y] = xy(i);
  $('burst').innerHTML = `<g transform="translate(${x} ${y}) rotate(${-angle})" fill="${colour}">${Array.from({ length: count }, (_, k) => {
    const a = k / count * 2 * Math.PI, far = 80 + k % 3 * 30;
    return `<g class="fly" style="--x:${Math.cos(a) * far}px;--y:${Math.sin(a) * far - 30}px">${heartArt}</g>`;
  }).join('')}${text && `<text class="rise" text-anchor="middle">${text}</text>`}</g>`;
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
  busy = true; aim('');
  const mine = run, before = state, from = angle;
  state = play(level, before, dir);
  history.push(state); dirs.push(dir); remember();
  $('left').classList.remove('nudge'); $('right').classList.remove('nudge'); $('words').innerHTML = '';

  await animate(280, t => { angle = from + dir * 90 * (t * t * (3 - 2 * t)); place(before); });
  if (mine !== run) return;
  await playOut(before, mine);
}

// Shows everything that moved after a tilt or a helper, then settles the result.
async function playOut(before, mine) {
  const plus = save.at === 'daily' || save.paid[save.at] ? '' : '+10'; // points only count once per level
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
        if (held.length === level.items.length) { burst(level.basket, '#f4c542', 8, plus); tune([784, 988, 1319], .09); } // lid comes off
        else { burst(level.items[m], ITEMS[level.kinds[m]].balloon, 6, plus); tune([1300, 1700], .06); }
      }
    });
    if (mine !== run) return;
    thud ||= !frame.walk;
  }

  angle = state.turn * 90; busy = false;
  drawCat(); place(state); showItems(state.got);
  if (state.status === 'home') { win(); burst(state.cat, '#ff7a5c', 10); tune([523, 659, 784, 1047, 784, 1047, 1319], .1); }
  else if (state.status === 'awake') {
    $('stage').classList.add('shake');
    if (state.woke === 'dog') { bark(); say('Woof!', state.dog); } else tune([1200, 900, 1200, 900], .07, 'square');
    voice('meow', .4); say('Meow!', state.cat);
  } else {
    if (thud) tune([110], .08);
    // Barks when it gets close, and now and then the rest of the time.
    if (state.dog >= 0 && typeof dirs.at(-1) === 'number' && (dogNear() || tilts() % 3 === 0)) { bark(.08); say('Woof!', state.dog); }
  }
  $('dog')?.classList.toggle('keen', dogNear());
  refresh();
  if (gained) countUp();
  if (queued) { const d = queued; queued = 0; turn(d); }
}

function win() {
  const moves = tilts(), got = stars(moves, puzzle.best);
  const roomDone = save.at !== 'daily' && !save.best[save.at] && LEVELS.every(l => l.room !== puzzle.room || l.id === save.at || save.best[l.id]);
  if (save.at === 'daily') {
    if (save.lastDaily !== puzzle.date) {
      save.streak = streak() + 1; save.lastDaily = puzzle.date; save.dailyMoves = moves;
      gained = 60 + 10 * Math.min(save.streak, 7);
    } else save.dailyMoves = Math.min(save.dailyMoves, moves);
  } else {
    save.best[save.at] = Math.min(save.best[save.at] ?? Infinity, moves);
    const total = worth(puzzle, save.best[save.at]), had = save.paid[save.at] ?? 0;
    gained = Math.max(0, total - had); // replaying pays only for extra stars
    save.paid[save.at] = Math.max(total, had);
  }
  save.points += gained;
  keep();
  party({ stars: got, grand: roomDone, tune, bark, words: roomDone ? `${puzzle.room.name} complete!` : ['Home safe!', 'Lovely!', 'Purrfect!'][got - 1] });
}

// The points tick up in the message and on the shop button.
function countUp() {
  const total = save.points, plus = gained;
  animate(900, t => {
    const n = Math.round(plus * t);
    if ($('plus')) $('plus').textContent = n;
    $('open-shop').lastChild.textContent = total - plus + n;
  });
}

// ---- Helpers: darts, clears and hints ----
function aim(tool) {
  aiming = tool;
  const list = tool ? targets(level, state, tool) : [];
  $('aim').innerHTML = list.map((t, i) => {
    const at = t.cells.map(xy), x = Math.min(...at.map(p => p[0])) - 47, y = Math.min(...at.map(p => p[1])) - 47;
    const w = Math.max(...at.map(p => p[0])) - x + 47, h = Math.max(...at.map(p => p[1])) - y + 47;
    return `<rect class="target" data-i="${i}" tabindex="0" role="button" aria-label="${t.name}" x="${x}" y="${y}" width="${w}" height="${h}" rx="24"/>`;
  }).join('');
  for (const k of ['dart', 'clear']) $(k).setAttribute('aria-pressed', aiming === k);
  if (tool) $('tip').textContent = !list.length ? 'Nothing here to use that on.' : tool === 'dart' ? 'Tap a balloon to pop it.' : 'Tap something to clear it out of the way.';
}

function pickHelper(tool) {
  if (busy || state.status !== 'play') return;
  if (aiming === tool) { aim(''); refresh(); } else if (!save[tool]) showShop(tool); else aim(tool);
}

async function useHelper(target) {
  const tool = aiming, mine = run, before = state, [cx, cy] = xy(target.cells.at(-1));
  busy = true; aim('');
  state = play(level, before, target.use);
  save[tool]--; history.push(state); dirs.push(target.use); remember(); refresh();
  if (tool === 'dart') {
    // Fly in from below the screen's edge of the room, whichever way up it is.
    const a = -angle * Math.PI / 180, far = level.n * 100, sx = cx - Math.sin(a) * far, sy = cy + Math.cos(a) * far;
    const heading = Math.atan2(cy - sy, cx - sx) * 180 / Math.PI;
    tune([900, 500], .05);
    await animate(260, t => { $('aim').innerHTML = `<g transform="translate(${sx + (cx - sx) * t} ${sy + (cy - sy) * t}) rotate(${heading}) scale(1.5)">${dartArt}</g>`; });
    if (mine !== run) return;
  } else tune([400, 300, 200], .05);
  const shown = state; // draw the room without the cleared thing, but with everything else where it was
  state = { ...before, gone: shown.gone, yarn: target.use.startsWith('clear yarn') ? before.yarn.filter((_, k) => k !== +target.use.split(' ')[2]) : before.yarn,
    dog: target.use === 'clear dog' ? -1 : before.dog, bird: target.use === 'clear bird' ? -1 : before.bird };
  build(); state = shown;
  if (tool === 'dart') {
    showItems(state.got);
    const last = state.got.length === level.items.length;
    burst(last ? level.basket : target.cells[0], last ? '#f4c542' : ITEMS[level.kinds[state.got.at(-1)]].balloon, 8); tune(last ? [784, 988, 1319] : [1300, 1700], .08);
  } else target.cells.forEach(i => burst(i, '#ffffff', 10));
  await playOut({ ...before, got: state.got }, mine);
}

function hint() {
  if (busy || state.status !== 'play') return;
  const path = solve(level, state), spot = JSON.stringify([save.at, dirs]);
  if (!path) { $('tip').textContent = 'No way through from here. Undo a tilt or two, or clear something.'; return; }
  if (hinted !== spot) { // asking again in the same spot is free, and so is being told you're stuck
    if (!save.hint) return showShop('hint');
    save.hint--; hinted = spot; keep(); refresh();
  }
  $('tip').textContent = `Tilt ${path[0] > 0 ? 'right' : 'left'} next. ${count(path.length)} to go.`;
  $('left').classList.toggle('nudge', path[0] < 0); $('right').classList.toggle('nudge', path[0] > 0);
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

// Animal voices are made from scratch: a buzzy note sliding in pitch, shaped by a moving filter.
// Each step is [seconds, pitch, filter, loudness].
const VOICES = {
  bark: [[0, 260, 500, 0], [.015, 520, 1100, 1], [.06, 330, 900, .8], [.13, 150, 450, 0]],
  meow: [[0, 430, 700, 0], [.08, 560, 1000, .6], [.25, 780, 2100, 1], [.45, 640, 1500, .8], [.75, 380, 650, 0]],
};
function voice(kind, delay = 0) {
  if (!save.sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime + delay, steps = VOICES[kind];
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = kind === 'bark' ? 1.2 : 3;
    steps.forEach(([at, pitch, tone, loud], i) => {
      const put = i ? 'linearRampToValueAtTime' : 'setValueAtTime';
      o.frequency[put](pitch, t + at); f.frequency[put](tone, t + at); g.gain[put](loud * .45, t + at);
    });
    o.connect(f).connect(g).connect(audio.destination); o.start(t); o.stop(t + steps.at(-1)[0]);
  } catch { /* silent is fine */ }
}
const bark = (delay = 0) => { voice('bark', delay); voice('bark', delay + .19); };

// A word that pops up over an animal, the right way up and leaning in from the walls.
function say(word, i) {
  const [x, y] = xy(i), a = angle * Math.PI / 180, mid = level.n * 50, size = 22 + level.n * 4;
  const side = (x - mid) * Math.cos(a) - (y - mid) * Math.sin(a), up = (x - mid) * Math.sin(a) + (y - mid) * Math.cos(a);
  const lean = Math.abs(side) > mid - 100 ? -Math.sign(side) * size * .9 : 0;
  $('words').insertAdjacentHTML('beforeend', `<g transform="translate(${x} ${y}) rotate(${-angle}) translate(${lean} ${up < 100 - mid ? 60 + size : -50})"><text class="say" text-anchor="middle" font-size="${size}">${word}</text></g>`);
}

// ---- Text and buttons ----
const count = n => `${n} tilt${n === 1 ? '' : 's'}`;
const starRow = n => `<svg class="stars" viewBox="0 0 66 22" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i =>
  `<path class="${i < n ? 'on' : ''}" transform="translate(${i * 22})" d="M11 1l3 6.6 7 .8-5.2 4.9 1.4 7.1L11 16.9 4.8 20.4l1.4-7.1L1 8.4l7-.8Z"/>`).join('')}</svg>`;

function goal() {
  const left = [...'SKM'].filter(k => level.kinds.some((x, i) => x === k && !state.got.includes(i))).map(k => ITEMS[k].name);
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
  $('sub').textContent = `${count(tilts())}, best possible ${puzzle.best}` + (isDaily ? `. Streak: ${streak()}` : '');
  if (home) $('tip').innerHTML = `<span>${starRow(stars(tilts(), puzzle.best))} Asleep in ${count(tilts())}${gained ? `. +<span id="plus">${gained}</span> points` : ''}</span>`;
  else $('tip').textContent = status === 'awake' ? (state.woke === 'dog' ? 'The dog got the cat! Take back that tilt and try something else.' : 'The alarm went off! Take back that tilt and try something else.')
    : dogNear() ? 'Careful, the dog is close!'
    : !dirs.length && isDaily ? 'One new puzzle a day, the same for everyone.' : !dirs.length && TIPS[save.at] ? TIPS[save.at] : goal();
  const awake = status === 'awake', last = save.at === LEVELS.at(-1).id || save.at === LAST;
  $('play').hidden = home || awake; $('done').hidden = !home; $('woken').hidden = !awake;
  $('share').hidden = !isDaily; $('share').textContent = 'Copy result';
  $('next').textContent = isDaily ? 'Back to levels' : last ? 'See all levels' : 'Next level';
  $('undo').disabled = $('restart').disabled = !dirs.length;
  $('left').disabled = $('right').disabled = status !== 'play';
  for (const k of ['dart', 'clear', 'hint']) $(k).innerHTML = `${HELPERS[k].icon}<span>${HELPERS[k].name} ${save[k]}</span>`;
  $('open-shop').innerHTML = `${COIN}${save.points}`; $('open-shop').setAttribute('aria-label', `Shop. You have ${save.points} points`);
  $('sound').innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18v12h8l11 9V9L16 18Z" fill="currentColor"/><path d="${save.sound ? 'M33 17q6 7 0 14M38 11q11 13 0 26' : 'M33 18l11 12M44 18L33 30'}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;
  $('sound').setAttribute('aria-pressed', save.sound);
}

function undo() { if (dirs.length) open(save.at, dirs.slice(0, -1)); }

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

function showShop(short = '') {
  const gives = o => Object.entries(o.gives).map(([k, n]) => `${n} ${HELPERS[k].plural}`).join(', ');
  $('shop-note').textContent = short ? `You're out of ${HELPERS[short].plural}. Swap points for more, or pick a pack.` : 'Earn points by collecting things and finishing levels. More stars, more points.';
  $('shop-list').innerHTML = `<p class="purse">${COIN}<b>${save.points}</b> points</p>` + Object.entries(HELPERS).map(([k, h]) =>
    `<div class="ware">${h.icon}<div><b>${h.name}</b> (you have ${save[k]})<br><small>${h.about}</small></div><button data-buy="${k}" ${save.points < h.price ? 'disabled' : ''} aria-label="Buy one ${h.name} for ${h.price} points">${COIN}${h.price}</button></div>`).join('') +
    '<h3>Packs</h3>' + OFFERS.map(o => `<div class="ware pack">${HELPERS[Object.keys(o.gives)[0]].icon}<div><b>${o.name}</b><br><small>${gives(o)}</small></div><button data-offer="${o.id}" aria-label="Get ${o.name}, ${o.price}">${o.price}</button></div>`).join('');
  if (!$('shop').open) $('shop').showModal();
}

$('left').onclick = () => turn(-1);
$('right').onclick = () => turn(1);
$('undo').onclick = $('back').onclick = undo;
$('restart').onclick = $('again').onclick = $('over').onclick = () => open(save.at);
$('hint').onclick = hint;
$('dart').onclick = () => pickHelper('dart');
$('clear').onclick = () => pickHelper('clear');
$('open-shop').onclick = () => showShop();
$('shop-list').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { buy, offer } = b.dataset;
  if (buy) { if (save.points < HELPERS[buy].price) return; save.points -= HELPERS[buy].price; save[buy]++; }
  else for (const [k, n] of Object.entries(OFFERS.find(o => o.id === offer).gives)) save[k] += n; // payment goes here
  keep(); refresh(); tune([784, 1047], .08); showShop();
  $('shop-note').textContent = 'Added to your bag.';
  $('shop-list').querySelector(buy ? `[data-buy=${buy}]` : `[data-offer=${offer}]`).focus();
};
$('open-levels').onclick = showLevels;
$('open-daily').onclick = () => open('daily');
$('open-cats').onclick = showCats;
$('sound').onclick = () => { save.sound = !save.sound; keep(); refresh(); tune([660], .1); };
$('next').onclick = () => {
  const next = LEVELS[LEVELS.findIndex(l => l.id === save.at) + 1];
  if (save.at === 'daily' || save.at === LAST || !next) showLevels(); else open(next.id);
};
$('share').onclick = async () => {
  const text = `Sleepy cat daily, ${new Date().toLocaleDateString()}: asleep in ${count(tilts())} (best possible ${puzzle.best}). Streak: ${streak()}`;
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
$('stage').addEventListener('keydown', e => {
  const t = e.target.closest?.('.target');
  if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); useHelper(targets(level, state, aiming)[+t.dataset.i]); }
});
// The nearest thing to the finger, so small rooms on small phones are still easy to hit.
function tapTarget(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('cells').getScreenCTM().inverse());
  let best = null, near = 110;
  for (const t of targets(level, state, aiming)) for (const c of t.cells) {
    const [x, y] = xy(c), d = Math.hypot(p.x - x, p.y - y);
    if (d < near) { near = d; best = t; }
  }
  if (best) useHelper(best);
}
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  const act = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), Escape: () => { aim(''); refresh(); }, z: undo, r: () => open(save.at) }[e.key];
  if (act && !e.ctrlKey && !e.metaKey) { e.preventDefault(); act(); }
});
let startX = null;
$('stage').onpointerdown = e => { startX = e.clientX; $('stage').setPointerCapture(e.pointerId); };
$('stage').onpointerup = e => {
  const d = e.clientX - startX;
  if (startX !== null && Math.abs(d) > 30) turn(Math.sign(d));
  else if (startX !== null && aiming && !busy) tapTarget(e);
  startX = null;
};
$('stage').onpointercancel = () => { startX = null; };

const stale = save.at === 'daily' && save.movesDay !== day();
if (stale) refund(save.moves);
open(save.at, stale ? [] : save.moves);
