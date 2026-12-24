import * as d3 from 'd3';
import { colorFor, el, fmtDate, fmtPct, mark, normTag, tagLabel, tagOrder } from '../format.js';

/** The event index: one button per event, bar up or down by that day's move, outcome mark underneath. */
export function renderBars(box, events, onSelect) {
  const hi = Math.max(0, d3.max(events, (r) => r.pct)), lo = Math.min(0, d3.min(events, (r) => r.pct));
  const span = hi - lo || 1;
  box.style.setProperty('--zero', `${(hi / span) * 100}%`);
  box.replaceChildren(...events.map((r, i) => {
    const b = el('button', 'bar' + (r.auto ? ' auto' : ''));
    b.type = 'button'; b.dataset.id = r.id; b.dataset.tag = normTag(r.tag);
    b.setAttribute('aria-label', `${fmtDate(r.date)}: ${r.headline}. S&P 500 ${fmtPct(r.pct)}. ${tagLabel[r.tag] || r.tag}.`);
    b.title = `${fmtDate(r.date)}: ${r.headline} (${fmtPct(r.pct)})`;
    const plot = el('span', 'plot'), fill = el('span', 'fill');
    fill.style.cssText = `background:${colorFor(r.tag)};color:${colorFor(r.tag)};height:${(Math.abs(r.pct) / span) * 100}%;`
      + (r.pct >= 0 ? `bottom:${(-lo / span) * 100}%` : `top:${(hi / span) * 100}%`);
    plot.append(fill);
    const y = r.date.slice(0, 4), newYear = !i || events[i - 1].date.slice(0, 4) !== y;
    b.append(plot, mark(r.tag, 11), el('span', 'when', d3.utcFormat('%b %-d')(new Date(r.date))), el('span', 'year', newYear ? y : ''));
    b.addEventListener('click', () => onSelect(r.id));
    return b;
  }));
  box.onkeydown = (ev) => {
    const list = [...box.querySelectorAll('.bar:not(.off)')], i = list.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[ev.key];
    if (j == null || !list[j]) return;
    ev.preventDefault();
    list[j].focus();
    onSelect(list[j].dataset.id);
  };
}

/** Date labels only when each bar has room for one. */
export const fitBars = (box) => box.classList.toggle('tight', box.clientWidth / box.children.length < 47);

/** Selection and filter state for anything already on the page with a data-id. */
export function syncRecord(box, selected, filter) {
  let shown = null;
  for (const b of box.children) {
    const on = b.dataset.id === selected;
    b.disabled = Boolean(filter && b.dataset.tag !== filter);
    b.classList.toggle('off', b.disabled);
    b.setAttribute('aria-pressed', on);
    b.tabIndex = on ? 0 : -1;
    if (on) shown = b;
  }
  if (shown && box.scrollWidth > box.clientWidth) box.scrollLeft = shown.offsetLeft - box.clientWidth / 2;
  document.querySelectorAll('tr[data-id]').forEach((tr) => tr.classList.toggle('sel', tr.dataset.id === selected));
}

/** Outcome counts that double as filters. */
export function renderFilters(box, events, onFilter) {
  const n = d3.rollup(events, (v) => v.length, (r) => normTag(r.tag));
  const btn = (tag, label, count) => {
    const b = el('button'); b.type = 'button'; b.dataset.tag = tag;
    if (tag) b.append(mark(tag, 13));
    b.append(`${label} `, el('b', null, count));
    b.addEventListener('click', () => onFilter(tag || null));
    return b;
  };
  box.replaceChildren(btn('', 'All', events.length),
    ...[...n].sort((a, b) => tagOrder.indexOf(a[0]) - tagOrder.indexOf(b[0])).map(([t, c]) => btn(t, tagLabel[t] || t, c)));
}

