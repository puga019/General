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

export const clockArt = `<path d="M-24 36l-9 13M24 36l9 13" stroke="#4a2530" stroke-width="7" stroke-linecap="round"/>
  <path d="M-36-13a16 16 0 0 1 24-18ZM36-13a16 16 0 0 0-24-18Z" fill="#f4c542"/><path d="M0-30v-9" stroke="#4a2530" stroke-width="6"/>
  <circle cy="10" r="33" fill="#d8344a"/><circle cy="10" r="24" fill="#fff8ea"/>
  <path d="M0 10V-5M0 10l11 6" stroke="#4a2530" stroke-width="5" stroke-linecap="round"/>`;

export const yarnArt = `<circle cy="8" r="42" fill="#3d7fc4"/><path d="M-36-12C-10-22 22-8 34 32M-41 6C-14-6 12 10 20 45M-36 28C-22 18-6 28-2 49M4-33C24-24 38-8 41 12M-12-31C10-28 32-10 40 22" fill="none" stroke="#24568f" stroke-width="4" stroke-linecap="round"/>`;
