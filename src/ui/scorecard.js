import * as d3 from 'd3';
import { el, fmtDate, fmtPct, mark, normTag, tagOrder } from '../format.js';
import { extremes, summary } from '../stats.js';

const set = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };

/** The two headline figures, one mark per event, and the worst and best days. */
export function renderScorecard(events, onSelect) {
  const s = summary(events);
  set('n-followed', s.followed);
  set('n-events', s.events);
  set('n-events2', s.events);
  set('n-broke', s.broke);
  set('avg', d3.format('.1f')(s.avgAbs) + '%');
  const month = (d) => d3.utcFormat('%b %Y')(new Date(d));
  set('span', `Event study of ${s.events} market-moving days, ${month(events[0].date)} to ${month(events[events.length - 1].date)}`);

  for (const [id, r] of Object.entries(extremes(events))) {
    const b = document.getElementById(id);
    b.replaceChildren(`${id === 'worst' ? 'Worst' : 'Best'} day `, el('b', null, fmtPct(r.pct)), el('span', null, ` ${fmtDate(r.date)}`));
    b.addEventListener('click', () => onSelect(r.id));
  }

  // Mouse shortcut only; the bars below are the keyboard and screen-reader path to the same events.
  const rank = (t) => tagOrder.indexOf(normTag(t));
  document.getElementById('blocks').replaceChildren(...[...events]
    .sort((a, b) => rank(a.tag) - rank(b.tag) || (a.date < b.date ? -1 : 1))
    .map((r) => {
      const b = el('i');
      b.append(mark(r.tag, 17));
      b.title = `${fmtDate(r.date)}: ${r.headline}`;
      b.addEventListener('click', () => onSelect(r.id));
      return b;
    }));

  document.querySelectorAll('.legend [data-tag]').forEach((n) => n.prepend(mark(n.dataset.tag, 13)));
}
