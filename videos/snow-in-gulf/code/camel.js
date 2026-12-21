// Cartoon dromedary sliding on snow, facing right, eye on the viewer. Origin at the ground center.
const { C, S, line, g, sleeve } = require('./lib');
const BELLY = '#F0D29A';

function camel(x, y, s = 1) {
  const leg = (d) => sleeve(d, C.SAND, 30);
  const knee = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="19" fill="${C.SAND}" ${S} stroke-width="6"/>`;
  const pad = (cx) => `<ellipse cx="${cx}" cy="-8" rx="38" ry="15" fill="${C.SAND_DARK}" ${S} stroke-width="6"/>`;
  return g(`translate(${x} ${y}) scale(${s})`,
    // speed lines and skid marks
    line('M-420 -330 L-300 -330 M-450 -260 L-310 -260 M-410 -190 L-300 -190', 9, '#9FB0C2') +
    line('M-330 4 L-150 4 M100 4 L330 4', 7, C.SNOW_EDGE) +
    // far legs (splayed: back legs trail, front legs brace forward)
    leg('M-70 -250 Q-130 -150 -190 -24') + knee(-128, -144) + pad(-196) +
    leg('M110 -250 Q150 -140 200 -24') + knee(152, -138) + pad(206) +
    // tail
    `<path d="M-182 -330 Q-226 -290 -214 -220" fill="none" ${S} stroke-width="12"/><path d="M-226 -236 Q-214 -196 -198 -222 Q-208 -250 -226 -236 Z" fill="${C.SAND_DARK}" ${S} stroke-width="5"/>` +
    // neck
    `<path d="M150 -400 C210 -420 236 -500 248 -580 L322 -586 C320 -470 282 -350 186 -300 Z" fill="${C.SAND}" ${S} stroke-width="8"/>` +
    line('M246 -540 L266 -536 M240 -500 L258 -494 M226 -460 L244 -452', 5, C.SAND_DARK) +
    // body with one hump
    `<path d="M-184 -300 C-198 -380 -140 -418 -80 -414 C-56 -520 76 -528 104 -418 C164 -414 206 -368 198 -306 C192 -246 140 -226 0 -228 C-136 -228 -176 -250 -184 -300 Z" fill="${C.SAND}" ${S} stroke-width="8"/>` +
    `<path d="M-120 -250 Q0 -226 140 -252" fill="none" stroke="${BELLY}" stroke-width="16" stroke-linecap="round"/>` +
    // saddle cloth over the hump, red with orange stripes and tassels
    `<path d="M-74 -430 C-40 -500 70 -506 100 -430 L114 -352 Q20 -336 -84 -352 Z" fill="${C.RED}" ${S} stroke-width="7"/>` +
    line('M-80 -392 Q16 -380 108 -394', 9, C.SUN) + line('M-62 -352 L-62 -330 M-20 -346 L-20 -324 M22 -344 L22 -322 M64 -346 L64 -324 M104 -352 L104 -330', 6, C.ORANGE) +
    // near legs
    leg('M-100 -246 Q-170 -140 -260 -26') + knee(-178, -134) + pad(-268) +
    leg('M140 -246 Q200 -130 270 -26') + knee(198, -126) + pad(278) +
    // head in profile
    `<ellipse cx="274" cy="-652" rx="16" ry="26" fill="${C.SAND}" ${S} stroke-width="6" transform="rotate(-30 274 -652)"/>` +
    `<path d="M248 -618 C246 -668 312 -684 360 -664 C404 -646 428 -610 420 -582 C412 -554 372 -548 340 -556 C304 -564 250 -574 248 -618 Z" fill="${C.SAND}" ${S} stroke-width="8"/>` +
    `<path d="M360 -640 C396 -640 424 -612 420 -584 C414 -560 378 -556 350 -562 Z" fill="${BELLY}" ${S} stroke-width="6"/>` +
    line('M404 -618 Q412 -610 408 -600', 6) +
    `<ellipse cx="394" cy="-570" rx="12" ry="9" fill="${C.INK}"/>` +
    // big eye looking at the viewer, raised brow and lashes
    `<ellipse cx="312" cy="-630" rx="22" ry="26" fill="#fff" ${S} stroke-width="6"/><ellipse cx="308" cy="-626" rx="10" ry="14" fill="${C.INK}"/><circle cx="312" cy="-632" r="4" fill="#fff"/>` +
    line('M290 -668 Q312 -684 336 -664', 7) + line('M292 -650 L284 -660 M302 -656 L298 -668 M314 -656 L316 -668', 4) +
    // snow puffs kicked up at the feet
    [[320, -40, 9], [340, -70, 7], [304, -84, 6], [256, -56, 7], [360, -30, 6]].map(([px, py, r]) => `<circle cx="${px}" cy="${py}" r="${r}" fill="#fff" ${S} stroke-width="3.5"/>`).join(''));
}
module.exports = { camel };
