import * as d3 from 'd3';

export const fmtPct = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + d3.format('.2~f')(Math.abs(v)) + '%';
/** Signed number with a real minus; no sign when it rounds to zero. */
export const fmtNum = (v, d) => { const n = Number(v.toFixed(d)); return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d); };
export const toDate = (s) => new Date(String(s).slice(0, 10) + 'T00:00:00Z');
export const fmtDate = (s) => d3.utcFormat('%b %-d, %Y')(toDate(s));
export const fmtShort = (s) => d3.utcFormat("%b %-d '%y")(toDate(s));

export const tagColor = {
  // Colour is kept for outcomes only: three hues for promises, one neutral for the rest. Market moves are ink, with a sign.
  'Followed through': '#0e7048',
  'Walked back': '#6547bd',
  "Didn't check out": '#c02f2f',
};
const NEUTRAL = '#5d6066';
export const tagOrder = ['Followed through', 'Walked back', "Didn't check out", 'Rhetoric', 'False report', 'Overruled'];
export const tagLabel = {
  'Followed through': 'Did it',
  'Walked back': 'Walked back',
  'Rhetoric': 'Just talk',
  "Didn't check out": 'False claim',
  'False report': 'Fake news / rumor',
  'Report / rumor': 'Fake news / rumor',
  'Overruled': 'Court',
};
export const colorFor = (tag) => tagColor[tag] || NEUTRAL;
export const normTag = (t) => (t === 'Report / rumor' ? 'False report' : t);

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** Each outcome also has its own shape, so colour is never the only cue. Returns [path, rotation]. */
export function markShape(tag, area) {
  const [type, rot] = {
    'Followed through': [d3.symbolCircle, 0],
    'Walked back': [d3.symbolDiamond, 0],
    "Didn't check out": [d3.symbolCross, 45],
  }[tag] || [d3.symbolSquare, 0];
  return [d3.symbol(type, area)(), rot];
}

export function mark(tag, px = 12) {
  const [d, rot] = markShape(tag, px * px * 0.55);
  const s = d3.create('svg').attr('class', 'mark').attr('width', px).attr('height', px).attr('viewBox', `${-px / 2} ${-px / 2} ${px} ${px}`).attr('aria-hidden', 'true');
  s.append('path').attr('d', d).attr('transform', `rotate(${rot})`).attr('fill', colorFor(tag));
  return s.node();
}

export function pill(tag) {
  const p = el('span', 'pill');
  p.style.color = colorFor(tag);
  p.append(mark(tag), tagLabel[tag] || tag);
  return p;
}
