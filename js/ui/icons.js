// Inline SVG icons and stickman drawings. All markup here is fixed, never user data.

const NS = 'http://www.w3.org/2000/svg';
const INK = '#17171C';
const ACCENT = '#FF6A2B';

const ICONS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  character: '<circle cx="12" cy="5" r="3"/><path d="M12 8v7M12 15l-4 6M12 15l4 6M6 11h12"/>',
  story:
    '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  scenes: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>',
  timeline: '<path d="M3 12h18"/><rect x="5" y="5" width="6" height="4" rx="1"/><rect x="12" y="15" width="7" height="4" rx="1"/>',
  audio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  subtitles: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 11h10M7 15h4M13 15h4"/>',
  preview: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  export: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5"/><path d="M5 4h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  construction: '<path d="M3 20h18M5 20l3-12h8l3 12"/><path d="M6.5 14h11M7.5 10h9"/>',
};

function svgElement(viewBox, inner, attrs = {}) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [key, value] of Object.entries(attrs)) svg.setAttribute(key, String(value));
  svg.innerHTML = inner;
  return svg;
}

export function icon(name, size = 24) {
  return svgElement('0 0 24 24', ICONS[name] ?? '', {
    class: 'icon',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });
}

// A standing stickman, used inside project thumbnails.
export function stickmanFigure(height = 40) {
  const inner = `
    <g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 20v20M20 26l-10 8M20 26l10 8M20 40l-8 18M20 40l8 18"/>
    </g>
    <circle cx="20" cy="12" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="17.3" cy="11.5" rx="1.2" ry="1.8" fill="${INK}"/>
    <ellipse cx="22.7" cy="11.5" rx="1.2" ry="1.8" fill="${INK}"/>
    <path d="M17 15.2q3 2.4 6 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  return svgElement('0 0 40 62', inner, { class: 'figure', height, width: Math.round((height * 40) / 62) });
}

// Empty state drawing: a stickman pointing at an empty video frame.
export function emptyIllustration() {
  const inner = `
    <path d="M10 128h180" stroke="#CFCBC0" stroke-width="3" stroke-linecap="round"/>
    <rect x="16" y="30" width="88" height="58" rx="8" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <path d="M52 46v26l22-13z" fill="${ACCENT}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M150 53v39M150 64l-32-8M150 64l16 16M150 92l-14 34M150 92l14 34"/>
    </g>
    <circle cx="150" cy="40" r="13" fill="#fff" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="145.5" cy="39" rx="1.8" ry="2.7" fill="${INK}"/>
    <ellipse cx="154.5" cy="39" rx="1.8" ry="2.7" fill="${INK}"/>
    <path d="M145 45q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  return svgElement('0 0 200 140', inner, { class: 'illustration', width: 200, height: 140 });
}
