import * as d3 from 'd3';
import { fmtPct, fmtDate, toDate } from '../format.js';
import { svgFor, makeTip } from './common.js';

/** S&P 500 move on the first trading day after each new tariff threat. */
export function drawThreats(box, rows, onSelect) {
  const H = 220, mt = 26, mb = 34;
  const narrow = box.clientWidth < 520;
  const { svg, W } = svgFor(box, H, `S&P 500 move after each new tariff threat: ${rows.map((r) => `${fmtDate(r.date)} ${fmtPct(r.pct)}`).join(', ')}`);
  const x = d3.scalePoint(rows.map((r) => r.id), [narrow ? 28 : 48, W - (narrow ? 28 : 48)]);
  const y = d3.scaleLinear([d3.min(rows, (r) => r.pct) * 1.1, 0], [H - mb, mt]);
  const ink = 'var(--fg)';

  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', 'var(--axis)');
  svg.append('path').datum(rows).attr('d', d3.line().x((r) => x(r.id)).y((r) => y(r.pct)))
    .attr('fill', 'none').attr('stroke', ink).attr('stroke-width', 2).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');

  const tip = makeTip(box);
  svg.selectAll('circle').data(rows).join('circle')
    .attr('cx', (r) => x(r.id)).attr('cy', (r) => y(r.pct)).attr('r', 5).attr('fill', ink).style('cursor', 'pointer')
    .on('mousemove', (ev, r) => tip.show(ev, [['d', fmtDate(r.date)], ['', r.headline]]))
    .on('mouseleave', tip.hide)
    .on('click', (ev, r) => onSelect(r.id));
  // Labels sit clear of the line: above the zero line for small moves, below the point for local lows.
  const labelY = (r, i) => {
    if (y(r.pct) - y(0) < 28) return y(0) - 6;
    const near = [rows[i - 1], rows[i + 1]].filter(Boolean);
    return y(r.pct) + (near.every((o) => o.pct > r.pct) ? 18 : -10);
  };
  svg.selectAll('text.v').data(rows).join('text').attr('class', 'v')
    .attr('x', (r) => x(r.id)).attr('y', labelY).attr('text-anchor', 'middle').style('fill', 'var(--fg)').text((r) => fmtPct(r.pct));
  svg.selectAll('text.l').data(rows).join('text').attr('class', 'l')
    .attr('x', (r) => x(r.id)).attr('y', H - 6).attr('text-anchor', 'middle').text((r) => d3.utcFormat(narrow ? '%-m/%y' : "%b '%y")(toDate(r.date)));
}
