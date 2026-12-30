// All artwork is SVG, drawn in a 100-unit cell centred on 0,0 with the floor at y=50.
// `price: null` means free. The rest are planned paid extras; no payments exist yet.
export const CATS = [
  { id: 'ginger', name: 'Ginger', price: null, fur: '#ee8a35', dark: '#c45f1c', chest: '#fde3bf' },
  { id: 'grey', name: 'Pebble', price: null, fur: '#8f9aa3', dark: '#64707a', chest: '#e6ebee' },
  { id: 'black', name: 'Midnight', price: 'Extra', fur: '#38333d', dark: '#1f1b24', chest: '#f7f2ea' },
  { id: 'siamese', name: 'Biscuit', price: 'Extra', fur: '#ecd9bb', dark: '#5d4336', chest: '#fbf3e4' },
];
export const BASKETS = [
  { id: 'wicker', name: 'Wicker', price: null, side: '#b9793f', dark: '#8a5426', soft: '#f3efe2' },
  { id: 'berry', name: 'Berry felt', price: 'Extra', side: '#b93a5b', dark: '#8a2440', soft: '#ffd9df' },
  { id: 'sea', name: 'Sea wool', price: 'Extra', side: '#2f8f96', dark: '#1d676d', soft: '#ddf5ee' },
];

export function catArt(c, awake = false) {
  const eye = x => awake
    ? `<circle cx="${x}" cy="17" r="6.5" fill="#fff"/><circle cx="${x}" cy="17" r="3.4" fill="#1d1820"/>`
    : `<path d="M${x - 6} 16q6 6 12 0" fill="none" stroke="${c.id === 'black' ? c.chest : '#2b1a16'}" stroke-width="3" stroke-linecap="round"/>`;
  return `<path d="M-42 50C-48 14-20-12 10-10C40-8 50 20 46 50Z" fill="${c.fur}"/>
    <path d="M4-10l5 17M18-9l3 16M31-3l0 14" stroke="${c.dark}" stroke-width="6" stroke-linecap="round"/>
    <path d="M14 48C12 28 26 18 40 25" fill="none" stroke="${c.dark}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <path d="M42 38C40 46 14 45-4 44" fill="none" stroke="${c.dark}" stroke-width="12" stroke-linecap="round"/>
    <path d="M-42 8L-40-18L-21-4ZM-13-4L4-18L6 8Z" fill="${c.dark}" stroke="${c.dark}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="-18" cy="18" rx="27" ry="23" fill="${c.fur}"/>
    <ellipse cx="-18" cy="28" rx="13" ry="10" fill="${c.chest}"/>
    ${eye(-30)}${eye(-6)}
    <path d="M-22 23h8l-4 5Z" fill="#d9596a"/>`;
}

export const basketBack = b => `<path d="M-40 14L0-47L40 14" fill="none" stroke="${b.dark}" stroke-width="4"/>
  <circle cy="-47" r="5" fill="${b.dark}"/><ellipse cy="14" rx="43" ry="13" fill="${b.dark}"/><ellipse cy="15" rx="36" ry="9" fill="${b.soft}"/>`;
export const basketFront = b => `<path d="M-43 14C-41 42-30 49 0 49S41 42 43 14C30 30-30 30-43 14Z" fill="${b.side}"/>
  <path d="M-38 31C-20 41 20 41 38 31M-26 26l4 20M-9 28l1 20M9 28l-1 20M26 26l-4 20" fill="none" stroke="${b.dark}" stroke-width="3" opacity=".55"/>`;

export const lidArt = b => `<path d="M-45 16C-42-16-22-25 0-25S42-16 45 16Z" fill="${b.side}"/><path d="M-40 3C-20 11 20 11 40 3M-20-20L-26 14M0-24V16M20-20L26 14" fill="none" stroke="${b.dark}" stroke-width="3" opacity=".55"/><rect x="-47" y="11" width="94" height="10" rx="5" fill="${b.dark}"/><circle cy="-27" r="8" fill="#f4c542"/>`;

export const clockArt = `<path d="M-24 36l-9 13M24 36l9 13" stroke="#4a2530" stroke-width="7" stroke-linecap="round"/>
  <path d="M-36-13a16 16 0 0 1 24-18ZM36-13a16 16 0 0 0-24-18Z" fill="#f4c542"/><path d="M0-30v-9" stroke="#4a2530" stroke-width="6"/>
  <circle cy="10" r="33" fill="#d8344a"/><circle cy="10" r="24" fill="#fff8ea"/>
  <path d="M0 10V-5M0 10l11 6" stroke="#4a2530" stroke-width="5" stroke-linecap="round"/>`;

export const yarnArt = `<circle cy="8" r="42" fill="#3d7fc4"/><path d="M-36-12C-10-22 22-8 34 32M-41 6C-14-6 12 10 20 45M-36 28C-22 18-6 28-2 49M4-33C24-24 38-8 41 12M-12-31C10-28 32-10 40 22" fill="none" stroke="#24568f" stroke-width="4" stroke-linecap="round"/>`;

// Faces left; the game flips it to face the cat.
export const dogArt = `<path class="tail" d="M34 14C48 4 50-12 44-22" fill="none" stroke="#7a4a2a" stroke-width="9" stroke-linecap="round"/>
  <path d="M-14 26V48M0 28V48M22 26V48M35 24V48" stroke="#8d5832" stroke-width="10" stroke-linecap="round"/>
  <path d="M-18 4C0-4 26-4 38 6C44 18 40 34 32 36H-12C-24 30-26 14-18 4Z" fill="#a96c3f"/>
  <path d="M10-1C24-3 36 2 39 12C32 20 14 16 10-1Z" fill="#7a4a2a"/>
  <path d="M-46-10C-46-22-34-36-18-35C-2-34 4-20 2-8C0 8-10 14-22 13H-38C-48 12-50 2-46-10Z" fill="#a96c3f"/>
  <path d="M-49-4C-44-10-30-10-25-3C-22 8-30 13-38 13C-48 12-52 4-49-4Z" fill="#fbeedd"/>
  <path d="M-10-33C6-36 14-22 10-4C8 6-4 6-6-6Z" fill="#7a4a2a"/>
  <ellipse cx="-46" cy="-5" rx="6" ry="5" fill="#2b1a16"/><circle cx="-26" cy="-17" r="5.500" fill="#fff"/><circle cx="-28" cy="-17" r="3.500" fill="#2b1a16"/>
  <path d="M-42 6q6 5 12 0" fill="none" stroke="#2b1a16" stroke-width="3" stroke-linecap="round"/><path d="M-37 8v7a4 4 0 0 0 8 0V7Z" fill="#e8677a"/>
  <path d="M-20 14C-10 14-4 10 0 4" fill="none" stroke="#2f8f96" stroke-width="7" stroke-linecap="round"/>`;

export const birdArt = `<path d="M26-6L48-16L44 6Z" fill="#1f7fae"/><ellipse cx="2" cy="2" rx="32" ry="25" fill="#38a9dc"/><ellipse cx="-6" cy="12" rx="20" ry="13" fill="#e9f7fb"/>
  <circle cx="-20" cy="-14" r="19" fill="#38a9dc"/><path d="M-37-16L-51-9L-36-5Z" fill="#f4b02a"/><circle cx="-25" cy="-17" r="4" fill="#1d1820"/>
  <g class="wing"><path d="M-6-2C4-34 30-40 40-30C36-12 22 6-6-2Z" fill="#1f7fae"/></g><path d="M-4 27v9M8 27v9" stroke="#f4b02a" stroke-width="4" stroke-linecap="round"/>`;

// Things to collect. `icon` alone goes in the tray; in the room each hangs from a balloon.
export const ITEMS = {
  S: { name: 'fish', balloon: '#f4b02a', shine: '#ffe09a', icon: '<path d="M14 28L36 14V42Z" fill="#1f7f86"/><ellipse cx="-6" cy="28" rx="26" ry="14" fill="#35aab0"/><path d="M-10 17C-4 24-4 32-10 39" fill="none" stroke="#1f7f86" stroke-width="3"/><circle cx="-20" cy="25" r="3.5" fill="#1d1820"/><path d="M2 20V36M9 21V35" stroke="#8fdcdc" stroke-width="3" stroke-linecap="round"/>' },
  K: { name: 'milk', balloon: '#38a9dc', shine: '#b5e4f8', icon: '<path d="M-8 9H8V17Q17 21 17 29V41Q17 46 12 46H-12Q-17 46-17 41V29Q-17 21-8 17Z" fill="#fff" stroke="#6f94a8" stroke-width="3"/><rect x="-11" y="4" width="22" height="8" rx="3" fill="#d8344a"/><path d="M-15 29H15V38H-15Z" fill="#8cc9ea"/>' },
  M: { name: 'mouse', balloon: '#e8506a', shine: '#ffb3bf', icon: '<path d="M20 34C40 40 40 22 30 20" fill="none" stroke="#d99aa2" stroke-width="4" stroke-linecap="round"/><path d="M-30 32C-24 14 14 8 24 32C24 42-20 42-30 32Z" fill="#9b949c"/><circle cx="-9" cy="16" r="9" fill="#9b949c"/><circle cx="-9" cy="16" r="5.5" fill="#f2b9c1"/><circle cx="-19" cy="27" r="3" fill="#1d1820"/><circle cx="-31" cy="32" r="3.5" fill="#d9596a"/>' },
};
export const itemArt = ({ balloon, shine, icon }) => `<path d="M0 14C6 0-4-6 0-14" fill="none" stroke="#6b5a55" stroke-width="2.5"/><ellipse cy="-28" rx="17" ry="20" fill="${balloon}"/><path d="M-5-6h10L0-13Z" fill="${balloon}"/><ellipse cx="-6" cy="-35" rx="4" ry="6" fill="${shine}"/>${icon}`;

export const holeArt = `<circle r="47" fill="#8a5426"/><circle r="41" fill="#c98f56"/><circle r="34" fill="#22131d"/><path d="M-30-12A33 33 0 0 1 30-12A40 40 0 0 0-30-12Z" fill="#0d060b"/>`;

export const heartArt = '<path d="M0 12C-20-2-14-16-5-14Q-1-13 0-8Q1-13 5-14C14-16 20-2 0 12Z"/>';

// Furniture fills whole cells, so what you see is what stops the cat.
// Drawn from the top left corner: singles are 100x100, wide 200x100, tall 100x200.
const legs = xs => `<path d="${xs.map(x => `M${x} 80V97`).join('')}" stroke="#5a3420" stroke-width="10" stroke-linecap="round"/>`;
export const FURNITURE = {
  single: [
    c => `${legs([18, 82])}<path d="M14 52V20Q14 3 32 3H68Q86 3 86 20V52Z" fill="${c}"/><path d="M27 48V26Q27 15 38 15H62Q73 15 73 26V48Z" fill="#fff" opacity=".18"/><rect x="18" y="50" width="64" height="24" rx="8" fill="#fff3d9"/><rect x="3" y="38" width="22" height="48" rx="10" fill="${c}"/><rect x="75" y="38" width="22" height="48" rx="10" fill="${c}"/><rect x="10" y="68" width="80" height="20" rx="6" fill="${c}"/>`,
    () => `${legs([14, 86])}<rect x="3" y="3" width="94" height="86" rx="8" fill="#9a6236"/><rect x="3" y="3" width="94" height="12" rx="6" fill="#bd8250"/><path d="M12 22H88V40H12ZM12 45H88V62H12ZM12 67H88V83H12Z" fill="#b57643"/><path d="M43 31H57M43 54H57M43 75H57" stroke="#f4c542" stroke-width="6" stroke-linecap="round"/>`,
    c => `<path d="M24 14L18 97M76 14L82 97M24 66H76" stroke="#7a4a2a" stroke-width="9" stroke-linecap="round"/><path d="M36 20V56M50 20V56M64 20V56" stroke="#9a6236" stroke-width="6"/><rect x="16" y="3" width="68" height="18" rx="9" fill="#9a6236"/><rect x="5" y="48" width="90" height="17" rx="8" fill="${c}"/>`,
  ],
  wide: [
    c => `${legs([22, 178])}<path d="M18 60V22Q18 3 38 3H162Q182 3 182 22V60Z" fill="${c}"/><path d="M100 8V50" stroke="#000" stroke-width="3" opacity=".25"/><rect x="24" y="48" width="75" height="25" rx="8" fill="#fff3d9"/><rect x="101" y="48" width="75" height="25" rx="8" fill="#fff3d9"/><rect x="3" y="34" width="28" height="54" rx="12" fill="${c}"/><rect x="169" y="34" width="28" height="54" rx="12" fill="${c}"/><rect x="14" y="68" width="172" height="21" rx="6" fill="${c}"/>`,
    c => `<path d="M24 20V97M176 20V97" stroke="#7a4a2a" stroke-width="12" stroke-linecap="round"/><rect x="3" y="3" width="194" height="18" rx="8" fill="#9a6236"/><path d="M12 8H188V52L166 66L144 52L122 66L100 52L78 66L56 52L34 66L12 52Z" fill="${c}"/><path d="M12 8H188V20H12Z" fill="#fff" opacity=".3"/>`,
  ],
  tall: [
    c => `<rect x="3" y="3" width="94" height="194" rx="8" fill="#7a4a2a"/><path d="M13 13H87V66H13ZM13 75H87V128H13ZM13 137H87V188H13Z" fill="#4e2d1b"/><path d="M20 66V26M44 66V30M20 128V84M66 128V92M32 188V148M78 188V152" stroke="${c}" stroke-width="10"/><path d="M32 66V20M80 66V34M32 128V90M44 188V156" stroke="#f4c542" stroke-width="10"/><path d="M56 66V24M44 128V82M78 128V84M20 188V154M62 188V146" stroke="#38a9dc" stroke-width="10"/>`,
    () => `${legs([16, 84]).replaceAll('80V97', '180V197')}<rect x="3" y="3" width="94" height="186" rx="10" fill="#9a6236"/><rect x="3" y="3" width="94" height="14" rx="7" fill="#bd8250"/><path d="M11 24H47V180H11ZM53 24H89V180H53Z" fill="#b57643"/><path d="M41 92V112M59 92V112" stroke="#f4c542" stroke-width="6" stroke-linecap="round"/>`,
  ],
};

const icon = body => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
export const COIN = icon('<circle cx="24" cy="24" r="20" fill="#f4b02a"/><circle cx="24" cy="24" r="15" fill="#ffd25e"/><path d="M24 34c-5 0-8-3-6-6 1-2 3-5 6-5s5 3 6 5c2 3-1 6-6 6Z" fill="#c47a12"/><circle cx="16" cy="21" r="3" fill="#c47a12"/><circle cx="21" cy="16" r="3" fill="#c47a12"/><circle cx="27" cy="16" r="3" fill="#c47a12"/><circle cx="32" cy="21" r="3" fill="#c47a12"/>');
export const dartArt = '<path d="M-22 0H8" stroke="#8d9aa3" stroke-width="5"/><path d="M8-5L30 0L8 5Z" fill="#dfe7ea"/><path d="M-40-14L-20-3V3L-40 14L-33 0Z" fill="#ff7a5c"/>';
// The three helpers: price is in points.
export const HELPERS = {
  dart: { name: 'Dart', plural: 'darts', price: 60, about: 'Pop a balloon from anywhere to collect what it holds.', icon: icon(`<g transform="translate(26 24) rotate(-45) scale(.62)">${dartArt}</g>`) },
  clear: { name: 'Clear', plural: 'clears', price: 90, about: 'Take away furniture, a clock, yarn, the bird or the dog.', icon: icon('<path d="M40 6L25 25" stroke="#c98f56" stroke-width="5" stroke-linecap="round"/><path d="M17 21L29 31L18 45C12 42 6 37 4 32Z" fill="#f4c542"/><path d="M17 21L29 31" stroke="#d8344a" stroke-width="5"/><path d="M12 34L18 39M9 29" stroke="#c47a12" stroke-width="3"/>') },
  hint: { name: 'Hint', plural: 'hints', price: 30, about: 'Shows the best next tilt from where you are.', icon: icon('<path d="M24 4C14 4 8 11 8 19C8 27 16 29 17 35H31C32 29 40 27 40 19C40 11 34 4 24 4Z" fill="#ffe27a"/><path d="M17 38H31M20 43H28" stroke="#dfe7ea" stroke-width="4" stroke-linecap="round"/>') },
};
// Paid offers. Prices are suggestions until payments are connected; the test version gives them away.
export const OFFERS = [
  { id: 'darts', name: 'Quiver', price: '£0.99', gives: { dart: 10 } },
  { id: 'helpers', name: 'Helping paw', price: '£1.99', gives: { dart: 8, clear: 5, hint: 10 } },
  { id: 'big', name: 'Nine lives', price: '£4.99', gives: { dart: 30, clear: 20, hint: 40 } },
];
