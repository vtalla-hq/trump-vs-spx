import { el, fmtNum, fmtPct, fmtShort, normTag, pill } from '../format.js';

const pct = (v) => (v == null ? '—' : fmtPct(v));

/** A cell that carries its own label, shown when tables stack on phones. */
export function cell(label, content, cls) {
  const td = el('td', cls);
  if (label) td.dataset.l = label;
  td.append(content ?? '—');
  return td;
}

/** Row that opens an event. The name is a real button, so it works from the keyboard too. */
function eventRow(id, name, onSelect) {
  const tr = el('tr', 'go');
  tr.dataset.id = id;
  const b = el('button', 'name', name);
  b.type = 'button';
  tr.addEventListener('click', (ev) => { if (!ev.target.closest('a')) onSelect(id, true); });
  return [tr, b];
}

export function renderEvents(tbody, events, onSelect) {
  tbody.replaceChildren(...events.map((r) => {
    const [tr, b] = eventRow(r.id, r.headline, onSelect);
    tr.dataset.tag = normTag(r.tag);
    const said = cell(null, b, 'main'); said.append(el('p', null, r.said));
    const out = cell(null, pill(r.tag)); if (r.auto) out.append(el('span', 'auto-tag', 'Auto'));
    tr.append(cell(null, fmtShort(r.date), 'n'), said, cell('Reality', r.did, 'long'), out, cell('S&P 500', fmtPct(r.pct), 'n big'));
    return tr;
  }));
}

export function renderKobeissi(tbody, posts, onSelect) {
  tbody.replaceChildren(...posts.map((r) => {
    const [tr, b] = eventRow(r.event_id, r.post, onSelect);
    delete tr.dataset.id;
    const a = el('a', 'out', '↗'); a.href = r.url; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', `Kobeissi Letter post, ${fmtShort(r.date)}`);
    tr.append(cell(null, fmtShort(r.date), 'n'), cell(null, b), cell(null, a));
    return tr;
  }));
}

/** One row per event: SPX AR, standardized AR, CARs, VIX and 10Y moves. */
export function renderAR(tbody, rows, events, onSelect) {
  const byId = Object.fromEntries(events.map((e) => [e.id, e]));
  tbody.replaceChildren(...rows.map((r) => {
    const [tr, b] = eventRow(r.id, byId[r.id]?.headline ?? r.id, onSelect);
    const s = r.spx;
    tr.append(cell(null, fmtShort(r.date), 'n'), cell(null, b, 'main'), cell('AR', pct(s.ar), 'n'), cell('σ', fmtNum(s.sar, 1), 'n'),
      cell('CAR 0,+1', pct(s.car['0,1']), 'n'), cell('CAR 0,+5', pct(s.car['0,5']), 'n'), cell('ΔVIX', fmtNum(r.vix_chg, 1), 'n'), cell('Δ10Y bp', fmtNum(r.tnx_bps, 0), 'n'));
    return tr;
  }));
}

/** TACO trades plus a summary row. */
export function renderBacktest(tbody, bt, events, onSelect) {
  const byId = Object.fromEntries(events.map((e) => [e.id, e]));
  const rows = bt.trades.map((t) => {
    const [tr, b] = eventRow(t.id, byId[t.id]?.headline ?? t.id, onSelect);
    tr.append(cell(null, fmtShort(t.entry), 'n'), cell(null, b, 'main'), cell('Hold', `${t.hold_days}d${t.walkback ? '' : '*'}`, 'n'),
      cell('Return', pct(t.ret), 'n'), cell('Avg SPX, same hold', pct(t.baseline), 'n'), cell('Excess', pct(t.excess), 'n'));
    return tr;
  });
  const sum = el('tr', 'sum');
  sum.append(cell(null, `n=${bt.n}`, 'n'), cell(null, `Hit rate ${Math.round(bt.hit_rate * 100)}%`, 'main'), cell('Hold', `${bt.avg_hold_days.toFixed(1)}d`, 'n'),
    cell('Return', pct(bt.avg_ret), 'n'), cell('Avg SPX, same hold', pct(bt.avg_baseline), 'n'), cell('Excess', pct(bt.avg_ret - bt.avg_baseline), 'n'));
  tbody.replaceChildren(...rows, sum);
}
