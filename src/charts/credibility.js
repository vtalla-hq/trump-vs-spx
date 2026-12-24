import * as d3 from 'd3';
import { fmtDate, toDate } from '../format.js';
import { svgFor, leftAxis, styleAxis, makeTip, drawMarks } from './common.js';

/** Running "kept his word" % with a dashed 50% line. */
export function drawCredibility(box, rows, onSelect) {
  const H = 220, mt = 14, mb = 26, mr = 46;
  const { svg, W } = svgFor(box, H, `Running share of promises kept, ending at ${d3.format('.0%')(rows[rows.length - 1]?.rate ?? 0)}`);
  const data = rows.map((r) => ({ ...r, t: toDate(r.date) }));
  const y = d3.scaleLinear([0, 1], [H - mb, mt]);
  const ml = leftAxis(svg, y, W, mr, 4, d3.format('.0%'));
  const x = d3.scaleUtc(d3.extent(data, (r) => r.t), [ml + 6, W - mr]);
  const gx = svg.append('g').attr('transform', `translate(0,${H - mb})`)
    .call(d3.axisBottom(x).ticks(W < 620 ? d3.utcMonth.every(6) : Math.max(2, Math.floor(W / 120))).tickFormat(d3.utcFormat("%b '%y")).tickSize(0).tickPadding(8));
  styleAxis(gx);

  svg.append('line').attr('x1', ml).attr('x2', W - mr).attr('y1', y(0.5)).attr('y2', y(0.5))
    .attr('stroke', 'var(--axis)').attr('stroke-dasharray', '4 4');
  svg.append('path').datum(data).attr('d', d3.line().x((r) => x(r.t)).y((r) => y(r.rate)))
    .attr('fill', 'none').attr('stroke', 'var(--fg)').attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');

  const tip = makeTip(box);
  drawMarks(svg.selectAll('path.ev').data(data).join('path').attr('class', 'ev'), (r) => x(r.t), (r) => y(r.rate), () => 90)
    .on('mousemove', (ev, r) => tip.show(ev, [['d', fmtDate(r.date)], ['', r.headline], ['', `${r.kept} of ${r.total} kept · ${d3.format('.0%')(r.rate)}`]]))
    .on('mouseleave', tip.hide)
    .on('click', (ev, r) => onSelect(r.id));

  const last = data[data.length - 1];
  svg.append('text').attr('x', x(last.t) + 8).attr('y', y(last.rate) + 4)
    .style('fill', 'var(--fg)').style('font-weight', 600).text(d3.format('.0%')(last.rate));
}
