import * as d3 from 'd3';
import { fmtDate, fmtPct, normTag, toDate } from '../format.js';
import { svgFor, leftAxis, styleAxis, makeTip, drawMarks } from './common.js';

/** S&P 500 daily close line with a mark per event, sized by that day's move. */
export function drawTimeline(box, spx, events, selected, filter, onSelect) {
  const narrow = box.clientWidth < 520;
  const H = narrow ? 270 : 360, mb = 24, mt = 14, mr = narrow ? 22 : 30;
  const { svg, W } = svgFor(box, H, 'S&P 500 daily close since January 2025, with a mark for each event');
  const pts = spx.map((r) => ({ t: toDate(r.date), v: r['^GSPC'] }));
  const evs = events.map((r) => ({ ...r, t: toDate(r.date) }));

  const y = d3.scaleLinear(d3.extent(pts, (p) => p.v), [H - mb, mt]).nice();
  const ml = leftAxis(svg, y, W, mr, 5, d3.format(','));
  const x = d3.scaleUtc([pts[0].t, pts[pts.length - 1].t], [ml, W - mr]);
  const gx = svg.append('g').attr('transform', `translate(0,${H - mb})`)
    .call(d3.axisBottom(x).ticks(narrow ? d3.utcMonth.every(6) : Math.max(3, Math.floor(W / 110))).tickFormat(d3.utcFormat("%b '%y")).tickSize(0).tickPadding(8));
  styleAxis(gx);

  const yAt = (t) => {
    const i = d3.bisector((p) => p.t).left(pts, t);
    if (i <= 0) return pts[0].v;
    if (i >= pts.length) return pts[pts.length - 1].v;
    const a = pts[i - 1], b = pts[i];
    return a.v + ((t - a.t) / (b.t - a.t)) * (b.v - a.v);
  };

  svg.append('path').datum(pts).attr('d', d3.line().x((p) => x(p.t)).y((p) => y(p.v)))
    .attr('fill', 'none').attr('stroke', 'var(--fg)').attr('stroke-width', 1.5).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');

  const sel = evs.find((d) => d.id === selected);
  if (sel) {
    svg.append('line').attr('x1', x(sel.t)).attr('x2', x(sel.t)).attr('y1', mt).attr('y2', H - mb).attr('stroke', 'var(--fg)').attr('stroke-dasharray', '2 3');
  }

  const area = d3.scaleLinear([0, d3.max(evs, (d) => Math.abs(d.pct)) || 1], [60, 560]);
  const off = (d) => filter && normTag(d.tag) !== filter;
  const tip = makeTip(box);
  const marks = svg.append('g').selectAll('path')
    .data(evs.sort((a, b) => (a.id === selected) - (b.id === selected) || Math.abs(b.pct) - Math.abs(a.pct)))
    .join('path');
  drawMarks(marks, (d) => x(d.t), (d) => y(yAt(d.t)), (d) => area(Math.abs(d.pct)))
    .attr('opacity', (d) => (off(d) ? 0.15 : 1))
    .attr('stroke', (d) => (d.id === selected || d.auto ? 'var(--fg)' : 'var(--side)')).attr('stroke-width', (d) => (d.id === selected ? 2.5 : 1.5))
    .attr('stroke-dasharray', (d) => (d.auto ? '2 2' : null))
    .on('mousemove', (ev, d) => tip.show(ev, [['d', fmtDate(d.date) + (d.auto ? ' · auto' : '')], ['', `${fmtPct(d.pct)}  ${d.headline}`]]))
    .on('mouseleave', tip.hide)
    .on('click', (ev, d) => onSelect(d.id));

  if (sel) {
    const right = x(sel.t) > W - 150;
    svg.append('text').attr('pointer-events', 'none').attr('class', 'pick').attr('x', x(sel.t) + (right ? -8 : 8)).attr('y', mt + 10).attr('text-anchor', right ? 'end' : 'start')
      .text(`${fmtPct(sel.pct)}, ${fmtDate(sel.date)}`);
  }
}
