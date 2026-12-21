// Backgrounds: skies, Gulf skyline, ground and interiors.
// mode: 'hot' (sunny midday), 'snow' (snowy midday), 'night' (snowy night), 'melt' (sun is back).
// The frame is 1080x1920 (Shorts) unless setSize() picks another, e.g. 1920x1080 for the
// horizontal video: the skyline then repeats across the width.
const { C, S, line, g } = require('./lib');
let W = 1080, H = 1920, TOWER_K = 1;
// towerK shrinks the far towers so their tops stay inside a wide frame.
function setSize(w, h, towerK = 1) { W = w; H = h; TOWER_K = towerK; }

const SKY = {
  hot: ['#8FD3F5', '#E6F6FD'],
  snow: ['#B8CBDD', '#E8EEF4'],
  night: ['#0F1535', '#2C3768'],
  melt: ['#FFD98A', '#FFF3D1'],
};
const sky = (mode) => `<defs><linearGradient id="sky-${mode}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[mode][0]}"/><stop offset="1" stop-color="${SKY[mode][1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky-${mode})"/>`;

const STARS = [[80, 120], [210, 260], [340, 90], [470, 210], [620, 70], [760, 180], [900, 100], [1010, 260], [150, 420], [560, 380], [860, 430], [300, 560], [700, 520], [980, 600]];
const stars = () => { let s = ''; for (let ox = 0; ox < W; ox += 1080) s += STARS.map(([x, y], i) => `<circle cx="${x + ox}" cy="${y}" r="${i % 3 ? 3 : 5}" fill="#FFF6C9"/>`).join(''); return s; };
const moon = (x, y) => `<circle cx="${x}" cy="${y}" r="70" fill="#FFF1B8" ${S} stroke-width="6"/><circle cx="${x + 34}" cy="${y - 20}" r="62" fill="#18204A"/>`;

const TOWERS = [[30, 120, 560], [170, 90, 420], [280, 150, 680], [450, 100, 480], [570, 170, 760], [760, 110, 540], [890, 160, 640]];
const HOUSES = [[-30, 320, 270], [290, 270, 330], [560, 280, 250], [840, 270, 310]];
const PALMS = [270, 830];

function towers(baseY, mode) {
  const body = { hot: '#C2D6E8', snow: '#C6D1DC', night: '#232C57', melt: '#E7C9A0' }[mode];
  const win = { hot: '#DDEAF5', snow: '#DCE4EC', night: '#FFD66B', melt: '#F3DDBC' }[mode];
  let s = '';
  for (let ox = 0; ox < W; ox += 1080) TOWERS.forEach(([x0, w, h0], t0) => {
    const x = x0 + ox, h = h0 * TOWER_K, t = t0 + ox / 1080 * 7;
    s += `<rect x="${x}" y="${baseY - h}" width="${w}" height="${h}" fill="${body}" stroke="${mode === 'night' ? '#151B3B' : '#9FB0C2'}" stroke-width="4"/>`;
    for (let r = baseY - h + 30; r < baseY - 40; r += 56) for (let c = x + 18; c < x + w - 26; c += 34) {
      const lit = mode !== 'night' || ((r + c + t * 7) % 3 !== 0);
      if (lit) s += `<rect x="${c}" y="${r}" width="16" height="26" fill="${win}"/>`;
    }
    if (mode === 'snow' || mode === 'night') s += `<rect x="${x - 4}" y="${baseY - h - 12}" width="${w + 8}" height="16" rx="8" fill="#fff" stroke="#9FB0C2" stroke-width="3"/>`;
  });
  return s;
}

function palm(x, baseY, mode) {
  const trunk = mode === 'night' ? '#5A4636' : '#A9774B', leaf = mode === 'night' ? '#2F6B4E' : '#4FA36B';
  const frond = (rot) => g(`translate(${x} ${baseY - 330}) rotate(${rot})`, `<path d="M0 0 Q70 -40 150 10 Q80 -6 0 0 Z" fill="${leaf}" ${S} stroke-width="5"/>`);
  let s = `<path d="M${x - 14} ${baseY} Q${x - 30} ${baseY - 170} ${x - 8} ${baseY - 330} L${x + 10} ${baseY - 330} Q${x - 8} ${baseY - 170} ${x + 14} ${baseY} Z" fill="${trunk}" ${S} stroke-width="5"/>`;
  s += [-160, -120, -70, -20, 20].map(frond).join('');
  if (mode === 'snow' || mode === 'night') s += `<ellipse cx="${x}" cy="${baseY - 346}" rx="46" ry="16" fill="#fff" ${S} stroke-width="4"/>`;
  return s;
}

function houses(baseY, mode) {
  const wall = { hot: '#EBD3AE', snow: '#E3D2B6', night: '#4C507A', melt: '#EBD3AE' }[mode];
  const win = mode === 'night' ? '#FFD66B' : '#7A5232';
  let s = '';
  for (let ox = 0; ox < W + 30; ox += 1140) HOUSES.forEach(([x0, w, h]) => {
    const x = x0 + ox;
    const top = baseY - h;
    let cren = '';
    for (let c = x + 8; c < x + w - 20; c += 44) cren += `<path d="M${c} ${top} L${c} ${top - 22} L${c + 10} ${top - 30} L${c + 20} ${top - 22} L${c + 20} ${top} Z" fill="${wall}" ${S} stroke-width="4"/>`;
    s += cren + `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${wall}" ${S} stroke-width="5"/>`;
    for (let c = x + 40; c < x + w - 60; c += 100) s += `<path d="M${c} ${top + 120} L${c} ${top + 70} Q${c + 22} ${top + 44} ${c + 44} ${top + 70} L${c + 44} ${top + 120} Z" fill="${win}" ${S} stroke-width="4"/>`;
    if (mode === 'snow' || mode === 'night') s += `<path d="M${x - 6} ${top - 4} Q${x + w / 2} ${top - 34} ${x + w + 6} ${top - 4} L${x + w + 6} ${top + 10} Q${x + w / 2} ${top - 8} ${x - 6} ${top + 10} Z" fill="#fff" ${S} stroke-width="4"/>`;
    if (mode === 'melt') s += line(`M${x + 30} ${top} L${x + 30} ${top + 40} M${x + w - 50} ${top} L${x + w - 50} ${top + 30}`, 6, '#5BB8FF');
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
const street = (y, mode = 'hot') => {
  const side = mode === 'melt' ? '#D9C7A6' : '#E8D9BF', road = mode === 'melt' ? '#7E8A96' : '#9A9DA3';
  return `<rect x="0" y="${y}" width="${W}" height="70" fill="${side}" ${S} stroke-width="5"/><rect x="0" y="${y + 70}" width="${W}" height="${H - y - 70}" fill="${road}"/>` +
    line(Array.from({ length: Math.ceil((W - 220) / 320) }, (_, i) => `M${60 + i * 320} ${y + 190} L${220 + i * 320} ${y + 190}`).join(' '), 14, '#F4F1EA');
};

// Snowy desert dunes for the camel scene.
const dunes = (y) => { const k = W / 1080, X = (x) => Math.round(x * k);
  return `<path d="M-20 ${y} Q${X(200)} ${y - 140} ${X(420)} ${y - 40} Q${X(640)} ${y - 170} ${W + 20} ${y - 60} L${W + 20} ${H} L-20 ${H} Z" fill="#DCE8F3" ${S} stroke-width="6"/>` +
  `<path d="M-20 ${y + 120} Q${X(300)} ${y} ${X(620)} ${y + 90} Q${X(860)} ${y + 150} ${W + 20} ${y + 60} L${W + 20} ${H} L-20 ${H} Z" fill="${C.SNOW}" ${S} stroke-width="6"/>`; };

// Room: wall, skirting and floor. Optional rug.
const room = (wall, floorY, rug = false) => {
  let s = `<rect width="${W}" height="${floorY}" fill="${wall}"/><rect x="0" y="${floorY}" width="${W}" height="${H - floorY}" fill="#C99566"/>`;
  for (let x = 0; x < W; x += 180) s += line(`M${x} ${floorY} L${x - 60} ${H}`, 4, '#B07D50');
  s += `<rect x="0" y="${floorY - 24}" width="${W}" height="24" fill="#fff" ${S} stroke-width="5"/>`;
  if (rug) s += `<ellipse cx="${W / 2}" cy="${floorY + 120}" rx="440" ry="90" fill="#B8343A" ${S} stroke-width="6"/><ellipse cx="${W / 2}" cy="${floorY + 120}" rx="370" ry="64" fill="none" stroke="#F2C14E" stroke-width="10" stroke-dasharray="26 16"/>`;
  return s;
};

module.exports = { sky, outdoor, street, dunes, room, palm, setSize };
