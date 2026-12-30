// The celebration when a level is finished. It plays on top of the game and never blocks a tap.
// One star brings balloons, two add fireworks, three bring out the piñata.
import { dogArt, birdArt, heartArt, ITEMS } from './art.js';

const COLOURS = ['#ff7a5c', '#ffd25e', '#38a9dc', '#e8506a', '#7fd6a5', '#fff3d9'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);
const any = list => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);
let bits = [], timers = [], frame = 0, last = 0;

const SWEET = c => `<svg viewBox="-30 -16 60 32"><path d="M-12 0L-28-11V11ZM12 0L28-11V11Z" fill="${c}"/><circle r="14" fill="${c}"/><path d="M-9-7Q0 0-9 9M4-12Q12 0 4 12" stroke="#fff" stroke-width="4" fill="none"/></svg>`;

// A five-pointed star with frilly paper bands and tassels, hung on a string.
function pinata() {
  const points = [...Array(10)].map((_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 40 : 88; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const arms = [0, 2, 4, 6, 8].map((i, n) => {
    const tip = points[i], l = points[(i + 9) % 10], r = points[(i + 1) % 10], c = COLOURS[n];
    const mid = f => `M${l[0] + (tip[0] - l[0]) * f} ${l[1] + (tip[1] - l[1]) * f}L${r[0] + (tip[0] - r[0]) * f} ${r[1] + (tip[1] - r[1]) * f}`;
    const out = f => `L${tip[0] * f} ${tip[1] * f}`;
    return `<path d="M${l}L${tip}L${r}Z" fill="${c}"/><path d="${mid(.25)}${mid(.5)}${mid(.75)}" stroke="#fff" stroke-width="4" opacity=".55"/>
      ${i ? `<path d="M${tip}${out(1.3)}M${tip}L${tip[0] * 1.25 - 8} ${tip[1] * 1.25 + 10}M${tip}L${tip[0] * 1.25 + 8} ${tip[1] * 1.25 + 10}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` : ''}`;
  }).join('');
  return `<svg viewBox="-130 -420 260 550"><path d="M0-420V-86" stroke="#fff3d9" stroke-width="4"/>${arms}<circle r="43" fill="#e8506a"/><circle r="31" fill="#ffd25e"/><circle r="18" fill="#38a9dc"/></svg>`;
}

function draw(now) {
  const c = $('confetti'), g = c.getContext('2d'), dt = Math.min(.04, (now - last) / 1000);
  last = now;
  g.clearRect(0, 0, c.width, c.height);
  bits = bits.filter(b => (b.life -= dt) > 0 && b.y < c.height + 40);
  for (const b of bits) {
    b.vy += b.fall * dt; b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
    g.save();
    g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.colour;
    g.translate(b.x, b.y); g.rotate(b.turn);
    if (b.round) { g.beginPath(); g.arc(0, 0, b.size / 2, 0, 7); g.fill(); }
    else { g.scale(1, Math.cos(b.turn * 2.3)); g.fillRect(-b.size / 2, -b.size / 3, b.size, b.size / 1.5); }
    g.restore();
  }
  frame = bits.length ? requestAnimationFrame(draw) : 0;
}

function spray(n, make) {
  const c = $('confetti'), k = c.width / innerWidth;
  for (let i = 0; i < n; i++) {
    const b = { fall: 900, drag: 1.4, size: between(8, 15), life: between(1.6, 2.8), spin: between(-9, 9), turn: between(0, 6), colour: any(COLOURS), ...make(i) };
    for (const p of ['x', 'y', 'vx', 'vy', 'fall', 'size']) b[p] *= k;
    bits.push(b);
  }
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
}
const ring = (x, y, n, speed, extra) => spray(n, i => { const a = i / n * 6.283, v = speed * between(.55, 1); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ...extra }; });

function add(className, html, style = {}) {
  const el = document.createElement('div');
  el.className = className; el.innerHTML = html;
  for (const [k, v] of Object.entries(style)) el.style.setProperty(k, v);
  $('party').append(el);
  return el;
}

export function stopParty() {
  timers.forEach(clearTimeout); timers = []; bits = [];
  $('party').querySelectorAll('div').forEach(el => el.remove());
  $('room').classList.remove('cheer');
}

/** stars: 1 to 3. words: the banner. grand: everything at once. tune(notes, gap, type) plays a sound, bark() the dog. */
export function party({ stars, words, grand, tune, bark }) {
  stopParty();
  if (calm.matches) return;
  const w = innerWidth, h = innerHeight, c = $('confetti'), k = Math.min(2, devicePixelRatio || 1);
  c.width = w * k; c.height = h * k;
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  const room = $('stage').getBoundingClientRect(), middle = room.left + room.width / 2;

  $('room').classList.add('cheer');
  let n = 0;
  add('banner', words.split(' ').map(word => `<span>${[...word].map(ch => `<i style="animation-delay:${n++ * 35}ms">${ch}</i>`).join('')}</span>`).join(' '), { top: `${room.top + room.height * .3}px` });
  // Confetti cannons from both bottom corners.
  for (const side of [0, 1]) spray(30 + stars * 15, () => ({ x: side ? w : 0, y: h * .8, vx: (side ? -1 : 1) * between(150, w * .9 + 250), vy: -between(500, h * 1.35) }));

  // The dog chases the mouse along the floor while the bird flies over.
  add('parade', `<svg viewBox="-60 -110 420 165"><g transform="translate(40 -20)" class="hop">${ITEMS.M.icon}</g><g transform="translate(230 0)"><g class="hop late">${dogArt}</g></g><g transform="translate(140 -70)">${birdArt}</g></svg>`,
    { top: `${room.bottom - 62}px` });

  later(1700, () => bark());

  if (stars === 1 || grand) for (let i = 0; i < 9; i++) add('lift', `<svg viewBox="-20 -52 40 110"><path d="M0-6C8 14-8 30 0 56" stroke="#fff3d9" stroke-width="2" fill="none"/><ellipse cy="-28" rx="18" ry="22" fill="${COLOURS[i % 5]}"/><path d="M-5-4h10L0-11Z" fill="${COLOURS[i % 5]}"/><ellipse cx="-6" cy="-36" rx="4" ry="6" fill="#fff" opacity=".6"/></svg>`,
    { left: `${4 + i * 10.5}%`, 'animation-delay': `${i * 5 % 9 * 90}ms` });

  if (stars === 2 || grand) for (let i = 0; i < (grand ? 6 : 4); i++) later(250 + i * 330, () => {
    const colour = COLOURS[i % 5];
    ring(between(w * .15, w * .85), between(h * .12, h * .45), 34, 420, { colour, round: true, size: 7, fall: 260, drag: 2.2, life: 1.2 });
    tune([170, 90], .06, 'triangle');
  });

  if (stars === 3 || grand) {
    const p = add('pinata', pinata());
    for (const ms of [620, 900]) later(ms, () => { tune([240], .05, 'square'); ring(middle, room.top + room.height * .42, 10, 300); });
    later(1180, () => {
      p.remove();
      const y = room.top + room.height * .42;
      ring(middle, y, 90, 900, {});
      for (let i = 0; i < 14; i++) add('sweet', i % 4 ? SWEET(COLOURS[i % 5]) : `<svg viewBox="-20 -20 40 40" fill="#e8506a">${heartArt}</svg>`,
        { left: `${middle}px`, top: `${y}px`, '--x': `${between(-.48, .48) * Math.min(w, 760)}px`, '--up': `${-between(60, 190)}px`, '--down': `${h - y + 60}px`, '--r': `${between(-700, 700)}deg` });
      tune([160, 1047, 1319, 1568, 2093], .07, 'triangle');
    });
  }
  later(4200, stopParty);
}
