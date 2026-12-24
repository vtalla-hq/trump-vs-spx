import { el, fmtDate, fmtNum, fmtPct, pill, tagLabel } from '../format.js';

/** The selected event as a pair: his words on the left, the market's reaction on the right. */
export function renderDetail(words, market, r, st, { pos, total, label, onStep }) {
  if (!r) return;
  const step = (d, text) => { const b = el('button', 'step', text); b.type = 'button'; b.dataset.step = d; b.addEventListener('click', () => onStep(d)); return b; };
  const ctl = el('div', 'ctl');
  ctl.append(step(-1, '← Earlier'), el('span', null, `${pos} of ${total}${label}`), step(1, 'Later →'));

  const kick = el('p', 'kick');
  kick.append(el('b', null, r.headline), el('span', null, `${fmtDate(r.date)} · ${r.topic}`));
  const said = el('p', 'said' + (r.said.length > 360 ? ' longest' : r.said.length > 170 ? ' long' : ''), r.said);
  const out = el('div', 'outcome');
  out.append(pill(r.tag));
  if (r.auto) out.append(el('span', 'auto-tag', `Auto-tagged, ${Math.round(r.confidence * 100)}% confidence`));
  const link = el('a', null, `${r.source} ↗`);
  link.href = r.url; link.target = '_blank'; link.rel = 'noopener';
  const src = el('p', 'src', 'Source: '); src.append(link);
  words.replaceChildren(ctl, kick, el('h3', 'side', 'Said'), said, el('h3', 'side', 'Reality'), out, el('p', 'did', r.did), src);

  const mv = el('p', 'mv', fmtPct(r.pct));
  const parts = [el('p', 'mvh', 'S&P 500 that day'), mv];
  if (r.context) parts.push(el('h3', 'side', 'Also that day'), el('p', 'ctx', r.context));
  if (st) {
    const c = st.spx.car, f = (v) => (v == null ? '—' : fmtPct(v));
    const dl = el('dl', 'ab');
    for (const [k, v] of [['Abnormal return', `${f(st.spx.ar)} (${fmtNum(st.spx.sar, 1)}σ)`], ['CAR, day 0 to +1', f(c['0,1'])], ['CAR, day 0 to +5', f(c['0,5'])],
      ['VIX, points', fmtNum(st.vix_chg, 1)], ['10-year yield', `${fmtNum(st.tnx_bps, 0)} bp`]]) {
      const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); dl.append(d);
    }
    parts.push(dl);
  }
  market.replaceChildren(...parts);
}

/** "How reliable is the auto-tagger": blind LLM labels vs the hand-labeled events. */
export function renderCalibration(box, c) {
  box.replaceChildren();
  if (!c || !c.tag) { box.append(el('p', 'note', 'No calibration run yet.')); return; }
  const f = (m) => `${Math.round(m.accuracy * 100)}% agree, κ ${m.kappa.toFixed(2)}`;
  const sd = el('div', 'sd');
  sd.append(el('div', 'l', 'Model'), el('div', null, c.model),
    el('div', 'l', 'Outcome'), el('div', null, `${f(c.tag)} (n=${c.tag.n})`),
    el('div', 'l', 'Topic'), el('div', null, `${f(c.topic)} (n=${c.topic.n})`),
    el('div', 'l', 'Coverage'), el('div', null, `${c.n_valid} of ${c.n_gold} hand-labeled days scraped and tagged (${Object.entries(c.text_sources || {}).map(([k, v]) => `${v} ${k}`).join(', ')}); ${c.n_rejected} rejected by the schema.`));
  const t = el('table', 'cm'), head = el('tr');
  head.append(el('th', null, 'Hand ↓ LLM →'), ...c.tag.labels.map((l) => el('th', null, tagLabel[l] || l)));
  t.append(head, ...c.tag.labels.map((l, i) => {
    const tr = el('tr'); tr.append(el('td', null, tagLabel[l] || l), ...c.tag.confusion[i].map((v, j) => el('td', i === j ? 'n diag' : 'n', v || '')));
    return tr;
  }));
  const wrap = el('div', 'list'); wrap.append(t);
  box.append(sd, wrap, el('p', 'note', 'Outcome tags need hindsight (was it walked back later?) that a same-day story lacks, so expect more misses there than on topic.'));
}
