export const STEP = 1 / 60;
export const LAPS = 3;
export const ROAD = 79;
export const WALL = 76;

// Clockwise from the timing line, across the quarry rim and down to the basin.
export const CONTROL_POINTS = [
  [270, 544], [505, 544], [770, 544], [933, 529], [1013, 473],
  [1025, 391], [957, 336], [830, 330], [720, 350], [649, 322],
  [652, 246], [741, 212], [855, 224], [906, 166], [874, 99],
  [730, 80], [541, 88], [425, 125], [380, 209], [294, 239],
  [190, 184], [111, 209], [104, 332], [147, 463], [199, 528],
];

export const GARAGE = [
  { number: '07', name: 'APEX', type: 'Balanced', color: '#ffc769', top: 294, acceleration: 145, grip: 5.8, body: 0 },
  { number: '12', name: 'KESTREL', type: 'High grip', color: '#75e8cb', top: 268, acceleration: 157, grip: 7.6, body: 1 },
  { number: '24', name: 'VOLT', type: 'High speed', color: '#f88678', top: 330, acceleration: 132, grip: 4.7, body: 2 },
];

export const RIVALS = [
  { number: '16', name: 'MARA', color: '#f37378', top: 281, acceleration: 137, grip: 5.8, body: 2 },
  { number: '38', name: 'ION', color: '#70daca', top: 278, acceleration: 151, grip: 6.6, body: 1 },
  { number: '02', name: 'SABLE', color: '#b8a5fa', top: 304, acceleration: 130, grip: 5.2, body: 0 },
  { number: '51', name: 'RIO', color: '#7dbfff', top: 290, acceleration: 144, grip: 5.9, body: 2 },
  { number: '93', name: 'NOVA', color: '#f3efe4', top: 286, acceleration: 143, grip: 6.4, body: 1 },
];

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const angleDelta = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
