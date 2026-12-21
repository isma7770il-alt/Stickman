// Backgrounds: skies, Gulf skyline, ground and interiors (adapted from videos/snow-in-gulf).
// mode: 'day' (sunny), 'morning' (soft early light), 'dust' (yellow haboob sky),
// 'night', 'rain' (gray rain clouds). The skyline repeats across the frame width.
const { C, S, line, g } = require('./lib');
let W = 1920, H = 1080, TOWER_K = 0.62;
// towerK shrinks the far towers so their tops stay inside a wide frame.
function setSize(w, h, towerK = 1) { W = w; H = h; TOWER_K = towerK; }

const SKY = {
  day: ['#8FD3F5', '#E6F6FD'],
  morning: ['#FFD9A0', '#FFF4DE'],
  dust: ['#F4CB76', '#FCEBC2'],
  night: ['#0F1535', '#2C3768'],
  rain: ['#7F8CA3', '#C9D3E0'],
};
const sky = (mode) => `<defs><linearGradient id="sky-${mode}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[mode][0]}"/><stop offset="1" stop-color="${SKY[mode][1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky-${mode})"/>`;

const STARS = [[80, 120], [210, 260], [340, 90], [470, 210], [620, 70], [760, 180], [900, 100], [1010, 260], [150, 420], [560, 380], [860, 430], [300, 560], [700, 520], [980, 600]];
const stars = () => { let s = ''; for (let ox = 0; ox < W; ox += 1080) s += STARS.map(([x, y], i) => `<circle cx="${x + ox}" cy="${y}" r="${i % 3 ? 3 : 5}" fill="#FFF6C9"/>`).join(''); return s; };
const moon = (x, y) => `<circle cx="${x}" cy="${y}" r="70" fill="#FFF1B8" ${S} stroke-width="6"/><circle cx="${x + 34}" cy="${y - 20}" r="62" fill="#18204A"/>`;

const TOWERS = [[30, 120, 560], [170, 90, 420], [280, 150, 680], [450, 100, 480], [570, 170, 760], [760, 110, 540], [890, 160, 640]];
const HOUSES = [[-30, 320, 270], [290, 270, 330], [560, 280, 250], [840, 270, 310]];
const PALMS = [270, 830];

function towers(baseY, mode) {
  const body = { day: '#C2D6E8', morning: '#E9D2B4', dust: '#D9A867', night: '#232C57', rain: '#9AA6B8' }[mode];
  const win = { day: '#DDEAF5', morning: '#F6E5CC', dust: '#E8C48A', night: '#FFD66B', rain: '#B8C3D2' }[mode];
  let s = '';
  for (let ox = 0; ox < W; ox += 1080) TOWERS.forEach(([x0, w, h0], t0) => {
    const x = x0 + ox, h = h0 * TOWER_K, t = t0 + ox / 1080 * 7;
    s += `<rect x="${x}" y="${baseY - h}" width="${w}" height="${h}" fill="${body}" stroke="${mode === 'night' ? '#151B3B' : '#9FB0C2'}" stroke-width="4"/>`;
    for (let r = baseY - h + 30; r < baseY - 40; r += 56) for (let c = x + 18; c < x + w - 26; c += 34) {
      const lit = mode !== 'night' || ((r + c + t * 7) % 3 !== 0);
      if (lit) s += `<rect x="${c}" y="${r}" width="16" height="26" fill="${win}"/>`;
    }
  });
  return s;
}

function palm(x, baseY, mode) {
  const trunk = mode === 'night' ? '#5A4636' : '#A9774B', leaf = mode === 'night' ? '#2F6B4E' : '#4FA36B';
  const frond = (rot) => g(`translate(${x} ${baseY - 330}) rotate(${rot})`, `<path d="M0 0 Q70 -40 150 10 Q80 -6 0 0 Z" fill="${leaf}" ${S} stroke-width="5"/>`);
  let s = `<path d="M${x - 14} ${baseY} Q${x - 30} ${baseY - 170} ${x - 8} ${baseY - 330} L${x + 10} ${baseY - 330} Q${x - 8} ${baseY - 170} ${x + 14} ${baseY} Z" fill="${trunk}" ${S} stroke-width="5"/>`;
  s += [-160, -120, -70, -20, 20].map(frond).join('');
  return s;
}

function houses(baseY, mode) {
  const wall = { day: '#EBD3AE', morning: '#F0D9B5', dust: '#E2B77E', night: '#4C507A', rain: '#C9BBA3' }[mode];
  const win = mode === 'night' ? '#FFD66B' : '#7A5232';
  let s = '';
  for (let ox = 0; ox < W + 30; ox += 1140) HOUSES.forEach(([x0, w, h]) => {
    const x = x0 + ox;
    const top = baseY - h;
    let cren = '';
    for (let c = x + 8; c < x + w - 20; c += 44) cren += `<path d="M${c} ${top} L${c} ${top - 22} L${c + 10} ${top - 30} L${c + 20} ${top - 22} L${c + 20} ${top} Z" fill="${wall}" ${S} stroke-width="4"/>`;
    s += cren + `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${wall}" ${S} stroke-width="5"/>`;
    for (let c = x + 40; c < x + w - 60; c += 100) s += `<path d="M${c} ${top + 120} L${c} ${top + 70} Q${c + 22} ${top + 44} ${c + 44} ${top + 70} L${c + 44} ${top + 120} Z" fill="${win}" ${S} stroke-width="4"/>`;
  });
  return s;
}

// Full outdoor backdrop with the street level at baseY.
function outdoor(mode, baseY, palms = PALMS) {
  let s = sky(mode);
  if (mode === 'night') s += stars() + moon(W - 220, 220);
  s += towers(baseY - 120, mode) + palms.map((x) => palm(x, baseY - 40, mode)).join('') + houses(baseY, mode);
  return s;
}

// Hot sidewalk and asphalt from y down.
const street = (y, mode = 'day') => {
  const side = { night: '#6B6A7E', rain: '#B9AE98', dust: '#D9B98A' }[mode] || '#E8D9BF';
  const road = { night: '#3D4050', rain: '#6E7682', dust: '#A08A6C' }[mode] || '#9A9DA3';
  return `<rect x="0" y="${y}" width="${W}" height="70" fill="${side}" ${S} stroke-width="5"/><rect x="0" y="${y + 70}" width="${W}" height="${H - y - 70}" fill="${road}"/>` +
    line(Array.from({ length: Math.ceil((W - 220) / 320) }, (_, i) => `M${60 + i * 320} ${y + 190} L${220 + i * 320} ${y + 190}`).join(' '), 14, '#F4F1EA');
};

// Sand beside the road, for the stuck car (scene 13).
const sand = (y) => `<path d="M-20 ${y} Q${W * 0.2} ${y - 60} ${W * 0.42} ${y - 10} Q${W * 0.7} ${y - 70} ${W + 20} ${y - 20} L${W + 20} ${H} L-20 ${H} Z" fill="${C.SAND}" ${S} stroke-width="6"/>`;

// Room: wall, skirting and floor. Optional rug.
const room = (wall, floorY, rug = false) => {
  let s = `<rect width="${W}" height="${floorY}" fill="${wall}"/><rect x="0" y="${floorY}" width="${W}" height="${H - floorY}" fill="#C99566"/>`;
  for (let x = 0; x < W; x += 180) s += line(`M${x} ${floorY} L${x - 60} ${H}`, 4, '#B07D50');
  s += `<rect x="0" y="${floorY - 24}" width="${W}" height="24" fill="#fff" ${S} stroke-width="5"/>`;
  if (rug) s += `<ellipse cx="${W / 2}" cy="${floorY + 120}" rx="440" ry="90" fill="#B8343A" ${S} stroke-width="6"/><ellipse cx="${W / 2}" cy="${floorY + 120}" rx="370" ry="64" fill="none" stroke="#F2C14E" stroke-width="10" stroke-dasharray="26 16"/>`;
  return s;
};

// Kitchen: tiled wall, counter along the bottom.
const kitchen = (wall = '#F3EDE2', counterY = 820) => {
  let s = `<rect width="${W}" height="${H}" fill="${wall}"/>`;
  for (let y = 80; y < counterY; y += 90) s += line(`M0 ${y} L${W} ${y}`, 3, '#E2D8C6');
  for (let x = 0; x < W; x += 120) s += line(`M${x} 0 L${x} ${counterY}`, 3, '#E2D8C6');
  s += `<rect x="0" y="${counterY}" width="${W}" height="40" fill="#8A5A33" ${S} stroke-width="6"/><rect x="0" y="${counterY + 40}" width="${W}" height="${H - counterY - 40}" fill="#C98B55" ${S} stroke-width="6"/>`;
  for (let x = 120; x < W; x += 320) s += `<rect x="${x}" y="${counterY + 70}" width="260" height="${H - counterY - 100}" rx="10" fill="#D9A06A" ${S} stroke-width="5"/>` + `<circle cx="${x + 130}" cy="${counterY + 110}" r="9" fill="${C.INK}"/>`;
  return s;
};
// Window with a sky behind it, origin at the center.
const windowView = (x, y, s, skyMode = 'day') => g(`translate(${x} ${y}) scale(${s})`,
  `<rect x="-200" y="-160" width="400" height="320" rx="10" fill="${SKY[skyMode][0]}" ${S} stroke-width="9"/>` + line('M0 -160 L0 160 M-200 0 L200 0', 9));
// Rooftop: the parapet (low wall with crenellations) at y, the roof floor below it.
const roof = (y, mode = 'dust') => {
  const wall = { dust: '#E2B77E', rain: '#C9BBA3', day: '#EBD3AE' }[mode] || '#EBD3AE';
  let cren = '';
  for (let x = -10; x < W; x += 90) cren += `<path d="M${x} ${y} L${x} ${y - 40} L${x + 22} ${y - 56} L${x + 44} ${y - 40} L${x + 44} ${y} Z" fill="${wall}" ${S} stroke-width="5"/>`;
  return cren + `<rect x="-10" y="${y}" width="${W + 20}" height="70" fill="${wall}" ${S} stroke-width="6"/>` +
    `<rect x="-10" y="${y + 70}" width="${W + 20}" height="${H - y - 70}" fill="${mode === 'rain' ? '#A99C86' : '#D7BE95'}" ${S} stroke-width="6"/>`;
};

module.exports = { SKY, sky, outdoor, street, sand, room, kitchen, windowView, roof, palm, towers, houses, setSize };
