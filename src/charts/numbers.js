import * as d3 from 'd3';
import { fmtDate, fmtShort } from '../format.js';
import { svgFor, leftAxis, styleAxis, makeTip } from './common.js';

/** Null distribution of mean |AR| over random non-event days, with the event-day mean marked. */
export function drawPermutation(box, p) {
  const H = 220, mt = 26, mb = 26, mr = 12;
  const { svg, W } = svgFor(box, H, `Histogram of random-day averages. Event days sit at ${p.event_mean_abs_ar.toFixed(2)}%`);
  const { edges, counts } = p.hist;
  const bins = counts.map((c, i) => ({ x0: edges[i], x1: edges[i + 1], c }));
  const y = d3.scaleLinear([0, d3.max(counts)], [H - mb, mt]);
  const ml = leftAxis(svg, y, W, mr, 3, d3.format('~s'));
  const x = d3.scaleLinear([edges[0], Math.max(edges[edges.length - 1], p.event_mean_abs_ar) * 1.05], [ml, W - mr]);
  const gx = svg.append('g').attr('transform', `translate(0,${H - mb})`)
    .call(d3.axisBottom(x).ticks(Math.max(3, Math.floor(W / 90))).tickFormat((v) => v + '%').tickSize(0).tickPadding(8));
  styleAxis(gx);
  svg.selectAll('rect').data(bins).join('rect')
    .attr('x', (b) => x(b.x0)).attr('width', (b) => Math.max(0, x(b.x1) - x(b.x0) - 1))
    .attr('y', (b) => y(b.c)).attr('height', (b) => y(0) - y(b.c)).attr('fill', 'var(--bar)');
  const xe = x(p.event_mean_abs_ar);
  svg.append('line').attr('x1', xe).attr('x2', xe).attr('y1', mt - 6).attr('y2', H - mb).attr('stroke', 'var(--fg)').attr('stroke-width', 2);
  svg.append('text').attr('x', xe - 4).attr('y', mt - 10).attr('text-anchor', 'end').style('fill', 'var(--fg)').style('font-weight', 600)
    .text(`event days ${p.event_mean_abs_ar.toFixed(2)}%`);
}

/** Day-0 market-model AR per sector ETF (rows) for every event (columns). */
export function drawSectorStrip(box, rows, sectors, onSelect) {
  const cell = 32, ml = 50, mt = 4, mb = 22;
  const H = mt + sectors.length * cell + mb;
  const { svg, W } = svgFor(box, H, 'Sector abnormal returns for each event, one row per ETF');
  const x = d3.scaleBand(rows.map((r) => r.id), [ml, W - 4]).padding(0.08);
  const lim = d3.max(rows, (r) => d3.max(sectors, (s) => Math.abs(r.sectors[s].ar))) || 1;
  const color = d3.scaleDiverging([-lim, 0, lim], d3.interpolateRgbBasis(['#d9695f', '#ecebe5', '#5b93d6'])); // lagged / neutral / beat
  const tip = makeTip(box);
  sectors.forEach((s, k) => {
    svg.append('text').attr('x', ml - 6).attr('y', mt + k * cell + cell / 2 + 4).attr('text-anchor', 'end').text(s);
    svg.append('g').selectAll('rect').data(rows).join('rect')
      .attr('x', (r) => x(r.id)).attr('width', x.bandwidth()).attr('y', mt + k * cell + 1).attr('height', cell - 2)
      .attr('fill', (r) => color(r.sectors[s].ar)).style('cursor', 'pointer')
      .on('mousemove', (ev, r) => tip.show(ev, [['d', fmtDate(r.date)], ['', `${s} AR ${r.sectors[s].ar.toFixed(2)}% · β ${r.sectors[s].beta.toFixed(2)}`]]))
      .on('mouseleave', tip.hide)
      .on('click', (ev, r) => onSelect(r.id));
    // The sign repeats what the colour says.
    svg.append('g').attr('pointer-events', 'none').selectAll('text').data(rows).join('text')
      .attr('x', (r) => x(r.id) + x.bandwidth() / 2).attr('y', mt + k * cell + cell / 2 + 4).attr('text-anchor', 'middle').style('fill', 'var(--fg)')
      .text((r) => (r.sectors[s].ar > 0 ? '+' : r.sectors[s].ar < 0 ? '−' : ''));
  });
  const every = Math.ceil(rows.length / Math.max(2, Math.floor((W - ml) / 84)));
  svg.selectAll('text.d').data(rows.filter((r, i) => i % every === 0)).join('text').attr('class', 'd')
    .attr('x', (r) => x(r.id)).attr('y', H - 6).text((r) => fmtShort(r.date));
}

/** Reliability diagram: predicted p vs observed walk-back rate per bin, dot area ∝ n. */
export function drawCalibration(box, bins) {
  const H = 240, mt = 14, mb = 50, mr = 22; // room for the centered "100%" tick
  const { svg, W } = svgFor(box, H, `Calibration: ${bins.map((b) => `predicted ${d3.format('.0%')(b.mean_p)}, happened ${d3.format('.0%')(b.observed)}, n=${b.n}`).join('; ')}`);
  const y = d3.scaleLinear([0, 1], [H - mb, mt]);
  const ml = leftAxis(svg, y, W, mr, 4, d3.format('.0%'));
  const x = d3.scaleLinear([0, 1], [ml, W - mr]);
  const gx = svg.append('g').attr('transform', `translate(0,${H - mb})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format('.0%')).tickSize(0).tickPadding(12));
  styleAxis(gx);
  svg.append('text').attr('x', W - mr).attr('y', H - 2).attr('text-anchor', 'end').text('predicted p(walk-back)');
  svg.append('line').attr('x1', x(0)).attr('y1', y(0)).attr('x2', x(1)).attr('y2', y(1)).attr('stroke', 'var(--axis)').attr('stroke-dasharray', '4 4');
  const r = d3.scaleSqrt([0, d3.max(bins, (b) => b.n) || 1], [0, 12]);
  const tip = makeTip(box);
  svg.selectAll('circle').data(bins).join('circle')
    .attr('cx', (b) => x(b.mean_p)).attr('cy', (b) => y(b.observed)).attr('r', (b) => Math.max(4, r(b.n)))
    .attr('fill', 'var(--fg)').attr('fill-opacity', 0.85)
    .on('mousemove', (ev, b) => tip.show(ev, [['d', `n=${b.n}`], ['', `predicted ${d3.format('.0%')(b.mean_p)}, happened ${d3.format('.0%')(b.observed)}`]]))
    .on('mouseleave', tip.hide);
  svg.selectAll('text.n').data(bins).join('text').attr('class', 'n')
    .attr('x', (b) => x(b.mean_p) + (b.mean_p > 0.8 ? -1 : 1) * (Math.max(4, r(b.n)) + 4)).attr('y', (b) => y(b.observed) + 4)
    .attr('text-anchor', (b) => (b.mean_p > 0.8 ? 'end' : 'start')).text((b) => `n=${b.n}`);
}
