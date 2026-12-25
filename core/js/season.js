/* season.js: season simulator ("Playoff odds").
   Estimates each team's strength from the scores so far, plays out the rest of the schedule thousands of times, then plays the
   postseason bracket, and reports every team's odds. Each sport supplies SPORT.season = { sigma, hfa, k, prior, unit, metric,
   key, games(D, prog), bracket(X), ... }. Everything here is sport-neutral. */

/* team strength: average margin per game against an average team, adjusted for opponent and home edge, shrunk toward 0.
   games: [{h, a, hs, as, w}] with w the weight of the game. */
function seasonRatings(ids, games, S) {
  const cap = 2.5 * S.sigma, r = new Map(ids.map(i => [i, 0])), n = new Map(ids.map(i => [i, 0]));
  for (const g of games) { n.set(g.h, n.get(g.h) + g.w); n.set(g.a, n.get(g.a) + g.w); }
  for (let it = 0; it < 16; it++) {
    const acc = new Map(ids.map(i => [i, 0]));
    for (const g of games) { const m = clamp(g.hs - g.as, -cap, cap) - S.hfa; acc.set(g.h, acc.get(g.h) + g.w * (m + r.get(g.a))); acc.set(g.a, acc.get(g.a) + g.w * (-m + r.get(g.h))); }
    for (const i of ids) r.set(i, acc.get(i) / (n.get(i) + S.k));
  }
  const mu = mean([...r.values()]); for (const i of ids) r.set(i, r.get(i) - (isFinite(mu) ? mu : 0));
  return { r, n };
}

/* play the season out N times. Resolves {rows: Map(id -> odds), rem, N} */
async function seasonSimulate(D, S, data, N, seed, prog, alive) {
  const ids = [...D.stand.keys()].filter(i => D.teams.has(i)), M = ids.length, ix = new Map(ids.map((i, k) => [i, k]));
  const games = [...data.cur.map(g => ({ ...g, w: 1 })), ...(data.prev || []).map(g => ({ ...g, w: S.prior }))].filter(g => ix.has(g.h) && ix.has(g.a) && isFinite(g.hs) && isFinite(g.as));
  const { r, n } = seasonRatings(ids, games, S);
  const R = ids.map(i => r.get(i)), SD = ids.map(i => S.sigma / Math.sqrt(n.get(i) + S.k));
  const rem = data.rem.filter(g => ix.has(g.h) && ix.has(g.a)), RH = Int16Array.from(rem, g => ix.get(g.h)), RA = Int16Array.from(rem, g => ix.get(g.a));
  const base = ids.map(i => { const s = D.stand.get(i); return { w: s.w || 0, t: s.t || 0, pts: s.pts || 0, rw: s.rw || 0 }; });
  const team = ids.map(i => D.teams.get(i));
  const rng = rngFrom('season:' + seed), W = new Float64Array(M), T = new Float64Array(M), P = new Float64Array(M), rr = new Float64Array(M), key = new Float64Array(M);
  const tally = ids.map(() => ({ made: 0, div: 0, top: 0, conf: 0, champ: 0, sum: 0, hist: new Int32Array(200) }));
  const jit = 1e-6; /* last-resort coin flip; the real tiebreakers below decide almost everything */
  /* tiebreaker state: head-to-head wins between every pair, conference and division records, regulation wins (NHL) */
  const HH0 = new Int16Array(M * M), CW0 = new Int16Array(M), CG0 = new Int16Array(M), VW0 = new Int16Array(M), VG0 = new Int16Array(M);
  const lgOf = team.map(t => t.lg), dvOf = team.map(t => t.div), pts = S.metric === 'pts';
  const tally1 = (HH, CW, CG, VW, VG, w, l) => { HH[w * M + l]++; if (lgOf[w] === lgOf[l]) { CW[w]++; CG[w]++; CG[l]++; if (dvOf[w] === dvOf[l]) { VW[w]++; VG[w]++; VG[l]++; } } };
  for (const g of games) if (g.w === 1 && g.hs !== g.as) { const h = ix.get(g.h), a = ix.get(g.a); if (g.hs > g.as) tally1(HH0, CW0, CG0, VW0, VG0, h, a); else tally1(HH0, CW0, CG0, VW0, VG0, a, h); }
  const PD0 = new Float64Array(M), PD = new Float64Array(M), G0 = new Int16Array(M), GP = new Int16Array(M), WP = new Float64Array(M);
  for (const g of games) if (g.w === 1) { const h = ix.get(g.h), a = ix.get(g.a); PD0[h] += g.hs - g.as; PD0[a] += g.as - g.hs; G0[h]++; G0[a]++; }
  const HH = new Int16Array(M * M), CW = new Int16Array(M), CG = new Int16Array(M), VW = new Int16Array(M), VG = new Int16Array(M), RW = new Int16Array(M), ord = new Int32Array(M);
  const tieKeys = b => {
    /* order by the main metric, then settle each tied group: (NHL) regulation wins, head-to-head among the tied teams, conference record, division record */
    for (let k = 0; k < M; k++) ord[k] = k;
    const idx = Array.from(ord).sort((x, y) => b[y] - b[x]);
    for (let s0 = 0; s0 < M;) {
      let e = s0 + 1; while (e < M && b[idx[e]] === b[idx[s0]]) e++;
      if (e - s0 === 1) key[idx[s0]] = b[idx[s0]];
      else {
        const grp = idx.slice(s0, e); let rmin = Infinity, rmax = -Infinity;
        if (pts) for (const k of grp) { rmin = Math.min(rmin, RW[k]); rmax = Math.max(rmax, RW[k]); }
        for (const k of grp) {
          let hw = 0, hg = 0; for (const j of grp) if (j !== k) { hw += HH[k * M + j]; hg += HH[k * M + j] + HH[j * M + k]; }
          let sv = 0, sw = 0, ss = 0, sg = 0; for (let j = 0; j < M; j++) { const w = HH[k * M + j], gm = w + HH[j * M + k]; sv += w * WP[j]; sw += w; ss += gm * WP[j]; sg += gm; }
          const sov = sw ? sv / sw : .5, sos = sg ? ss / sg : .5, x = PD[k] / Math.max(1, GP[k] * S.sigma), pdn = 1 / (1 + Math.exp(-3 * x));
          const s1 = hg ? hw / hg : .5, s2 = CG[k] ? CW[k] / CG[k] : .5, s3 = VG[k] ? VW[k] / VG[k] : .5, s0r = pts && rmax > rmin ? (RW[k] - rmin) / (rmax - rmin) : 0;
          key[k] = b[k] + (S.tb === 'gd' ? .4 / (1 + Math.exp(-PD[k] / 60)) + .08 * s1 + .002 * s2 : pts ? .3 * s0r + .12 * s1 + .03 * s2 + .006 * s3 + .0012 * pdn : .3 * s1 + .06 * s2 + .012 * s3 + .0024 * sov + .0005 * sos + .0001 * pdn) + rng() * jit;
        }
      }
      s0 = e;
    }
  };
  const bv = new Float64Array(M);
  const lgs = [...new Set(team.map(t => t.lg))].sort(), divsOf = new Map(), allDivs = [...new Set(team.map(t => t.div))];
  for (const lg of lgs) divsOf.set(lg, [...new Set(team.filter(t => t.lg === lg).map(t => t.div))]);
  /* postseason games already played, grouped by pair (data.post, oldest first) */
  const postOf = new Map(); for (const g of data.post || []) { const k = g.h < g.a ? g.h + '|' + g.a : g.a + '|' + g.h; if (!postOf.has(k)) postOf.set(k, []); postOf.get(k).push(g); }
  const X = {
    lgs, key: i => key[ix.get(i)], cw: i => CW[ix.get(i)], team: i => team[ix.get(i)],
    all: () => ids.slice().sort((a, b) => key[ix.get(b)] - key[ix.get(a)]),
    sortLg: lg => ids.filter(i => D.teams.get(i).lg === lg).sort((a, b) => key[ix.get(b)] - key[ix.get(a)]),
    sortDiv: dv => ids.filter(i => D.teams.get(i).div === dv).sort((a, b) => key[ix.get(b)] - key[ix.get(a)]),
    divs: lg => divsOf.get(lg).map(dv => X.sortDiv(dv)).sort((a, b) => key[ix.get(b[0])] - key[ix.get(a[0])]),
    /* the better record (the first argument is the home team) wins one game; neutral drops the home edge */
    game: (a, b, neutral) => S.postGames && postOf.has(a < b ? a + '|' + b : b + '|' + a) ? (g => (g.hs > g.as ? g.h : g.a))(postOf.get(a < b ? a + '|' + b : b + '|' + a)[0]) : rng() < normCdf((rr[ix.get(a)] - rr[ix.get(b)] + (neutral ? 0 : S.hfa)) / S.sigma) ? a : b,
    /* a is the better seed. pat marks who hosts each game ('H' = a at home); first to ceil(len/2) wins */
    series: (a, b, pat) => {
      const d = rr[ix.get(a)] - rr[ix.get(b)], ph = normCdf((d + S.hfa) / S.sigma), pa = normCdf((d - S.hfa) / S.sigma), need = Math.ceil(pat.length / 2); let x = 0, y = 0, k0 = 0;
      /* games of this series already played for real count first; only the rest is simulated */
      for (const g of postOf.get(a < b ? a + '|' + b : b + '|' + a) || []) { if (x >= need || y >= need) break; const aw = g.h === a ? g.hs > g.as : g.as > g.hs; if (aw) x++; else y++; k0++; }
      for (let k = k0; k < pat.length && x < need && y < need; k++) { if (rng() < (pat[k] === 'H' ? ph : pa)) x++; else y++; }
      return x > y ? a : b;
    },
    /* two-legged tie on aggregate margin (a is the seed that hosts the second leg); level aggregate goes to a coin flip */
    agg: (a, b) => { const d = rr[ix.get(a)] - rr[ix.get(b)], m = (d - S.hfa + S.sigma * rng.norm()) + (d + S.hfa + S.sigma * rng.norm()); return m > 0 || (m === 0 && rng() < .5) ? a : b; },
    divsAll: allDivs, ptsOf: i => P[ix.get(i)],
    hl: (a, b) => key[ix.get(a)] >= key[ix.get(b)] ? [a, b] : [b, a],
  };
  const step = Math.max(20, Math.round(N / 40));
  for (let sim = 0; sim < N; sim++) {
    for (let k = 0; k < M; k++) { rr[k] = R[k] + rng.norm() * SD[k]; W[k] = base[k].w; T[k] = base[k].t; P[k] = base[k].pts; PD[k] = PD0[k]; GP[k] = G0[k]; RW[k] = base[k].rw; CW[k] = CW0[k]; CG[k] = CG0[k]; VW[k] = VW0[k]; VG[k] = VG0[k]; }
    HH.set(HH0);
    for (let g = 0; g < RH.length; g++) {
      const h = RH[g], a = RA[g], mg = rr[h] - rr[a] + S.hfa + S.sigma * rng.norm(), hw = mg > 0, wn = hw ? h : a, ls = hw ? a : h; PD[h] += mg; PD[a] -= mg; GP[h]++; GP[a]++;
      if (S.draw && Math.abs(mg) <= S.draw) { P[h]++; P[a]++; T[h]++; T[a]++; continue; } /* a draw: one point each (soccer) */
      W[wn]++; P[wn] += S.ptsWin || 2; const ot = S.otl && rng() < S.otl; if (ot) P[ls]++; if (pts && !ot) RW[wn]++; tally1(HH, CW, CG, VW, VG, wn, ls);
    }
    for (let k = 0; k < M; k++) bv[k] = S.metric === 'pts' ? P[k] : W[k] + T[k] / 2;
    for (let k = 0; k < M; k++) WP[k] = bv[k] / Math.max(1, GP[k] * (pts ? 2 : 1));
    tieKeys(bv);
    const out = S.bracket(X);
    for (const i of out.made) tally[ix.get(i)].made++;
    for (const i of out.top) tally[ix.get(i)].top++;
    for (const i of out.conf) tally[ix.get(i)].conf++;
    tally[ix.get(out.champ)].champ++;
    for (const dv of allDivs) { const w = X.sortDiv(dv)[0]; tally[ix.get(w)].div++; }
    for (let k = 0; k < M; k++) { const v = S.metric === 'pts' ? P[k] : W[k]; tally[k].sum += v; tally[k].hist[Math.min(199, Math.round(v))]++; }
    if ((sim + 1) % step === 0) { prog && prog((sim + 1) / N); await new Promise(res => setTimeout(res)); if (alive && !alive()) return null; }
  }
  const q = (hist, f) => { let c = 0; for (let v = 0; v < hist.length; v++) { c += hist[v]; if (c >= f * N) return v; } return 0; };
  const rows = new Map(ids.map((i, k) => { const t = tally[k]; return [i, { id: i, made: t.made / N, div: t.div / N, top: t.top / N, conf: t.conf / N, champ: t.champ / N, exp: t.sum / N, lo: q(t.hist, .1), hi: q(t.hist, .9), rating: R[k], n: n.get(i) }]; }));
  return { rows, rem: rem.length, N, games: games.length };
}

const oddsPct = p => !isFinite(p) || p <= 0 ? '–' : p >= .9995 ? '100%' : p < .001 ? '<0.1%' : p < .1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%';

/* the chances a sport reports: [key, short label, what it means] */
const seasonCols = S => S.cols || [['made', 'Playoffs', 'Chance to make the playoffs' + (S.madeNote || '')], ['div', 'Division', 'Chance to finish first in the division'], ['top', S.topLabel, S.topDesc], ['conf', S.finalLabel, 'Chance to reach the championship round'], ['champ', 'Title', 'Chance to win the championship']].filter(c => !(S.noDiv && c[0] === 'div'));

/* one team's chances, for its own page: the same seed and size as the Odds page, so the two agree. Returns the panel at once and fills it in; it stays hidden when there is nothing current to say. */
function teamOddsPanel(D, id) {
  const S = SPORT.season; if (!S || D.season !== SPORT.seasons.current) return null;
  const body = h('div', {}), box = h('div', { class: 'panel pad todds', style: { marginTop: '14px' } }, h('div', { class: 'row sb' }, h('h2', {}, 'Season chances'), h('a', { class: 'cap', href: href('/odds') }, 'Every team →')), body);
  const alive = () => box.isConnected;
  const run = async () => {
    mount(body, h('div', { class: 'cap' }, 'Simulating the rest of the season…'));
    try {
      const market = marketOdds(D, S), data = await S.games(D, () => { });
      if (D.final) data.rem = [];
      const res = await seasonSimulate(D, S, data, 2000, 'v1', null, alive), mkt = await market; if (!res || !alive()) return;
      const r = res.rows.get(id), price = mkt?.prices.get(id);
      /* nothing played or scheduled in the last month or ahead, and no market price: the season is history, so say nothing */
      const since = Date.now() - 30 * 86400e3, current = [...data.cur, ...data.rem, ...(data.post || [])].some(g => Date.parse(g.t) > since);
      if (!r || (price == null && !current)) { box.remove(); return; }
      const tile = (k, v, tip) => `<div class="tile" title="${esc(tip || '')}"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;
      mount(body, h('div', { class: 'tiles', style: { marginTop: '10px' }, html: seasonCols(S).map(([k, l, d]) => tile(l, oddsPct(r[k]), d)).join('') + (price == null ? '' : tile('Market title price', oddsPct(price), 'What traders are paying on Polymarket. Not this site’s model and not betting advice.')) }));
    } catch (e) { if (alive()) mount(body, h('div', { class: 'cap' }, 'The chances could not be worked out just now.')); }
  };
  /* college sports have hundreds of schedules to read, so there it waits to be asked */
  if (D.teams.size > 60) mount(body, h('button', { class: 'btn sm', type: 'button', style: { marginTop: '10px' }, onclick: run }, 'Work out this team’s chances'));
  else setTimeout(run);
  return box;
}

App.pages.odds = async function ({ q, D, el }) {
  const S = SPORT.season; if (!S) return pageNotFound({ el });
  let N = [1000, 2000, 5000].includes(+q.n) ? +q.n : 2000, seed = q.x || 'v1'; let token = 0;
  const sizeSel = h('select', { class: 'sel sm', 'aria-label': 'Number of simulated seasons', onchange: e => { navTo('/odds', { n: e.target.value === '2000' ? undefined : e.target.value, x: q.x }); } }, [1000, 2000, 5000].map(n => h('option', { value: n, selected: n === N }, `${n.toLocaleString()} seasons`)));
  const again = h('button', { class: 'btn sm pri', type: 'button', onclick: () => navTo('/odds', { n: q.n, x: randSeed() }) }, 'Run again');
  const out = h('div', { class: 'stack' }, loadingEl('Loading the schedule'));
  mount(el, pageHead('SEASON SIMULATOR', 'Playoff odds', `${seasonLabel(D)}. ${S.blurb}`, h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, sizeSel, again)), out);
  const my = ++token, alive = () => my === token && out.isConnected;
  let data; try { data = await S.games(D, f => { const m = $('#lmsg'); if (m && alive()) m.textContent = `Loading the schedule (${Math.round(f * 100)}%)`; }); } catch (e) { mount(out, errorEl(e, () => render(true))); return; }
  if (!alive()) return;
  if (D.final) data.rem = [];
  const market = marketOdds(D, S);
  const bar = h('div', { class: 'meter' }, h('i', { style: { width: '0%' } })), info = h('div', { class: 'cap' }, 'Simulating');
  mount(out, h('div', { class: 'panel pad' }, info, bar));
  let res; try { res = await seasonSimulate(D, S, data, N, seed, f => { bar.firstChild.style.width = Math.round(f * 100) + '%'; info.textContent = `Simulating ${N.toLocaleString()} seasons… ${Math.round(f * 100)}%`; }, alive); } catch (e) { mount(out, errorEl(e, () => render(true))); return; }
  if (!res) return;
  const mkt = await market; if (!alive()) return;
  /* odds saved by the daily job: one point per day for this season, shown as a small trend line */
  let hist = null; if (App.season === SPORT.seasons.current && location.protocol !== 'file:') { try { const r = await fetch('odds_history.json', { cache: 'no-cache' }); if (r.ok) { const j = await r.json(), days = (j.days || []).filter(d => String(d.s) === String(App.season)); if (days.length >= 2) hist = { days: days.slice(-60), col: Math.max(0, j.cols.findIndex(c => /^(Playoffs?|NCAA|Playoff)$/i.test(c))) }; } } catch (e) { hist = null; } }
  const trend = id => {
    if (!hist) return ''; const pts = hist.days.map(d => d.t[id]?.[hist.col]).map(v => v == null ? null : v / 1000); const real = pts.filter(v => v != null); if (real.length < 2) return '<td class="opt"></td>';
    const W = 74, H = 22, X = i => 2 + i * (W - 4) / (pts.length - 1), Y = v => H - 3 - v * (H - 6); let d = '', pen = false; pts.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; pen = true; });
    const a = real[0], b = real[real.length - 1], ch = Math.round((b - a) * 100), col = ch > 0 ? 'var(--ok, #2fa36b)' : ch < 0 ? 'var(--bad, #d6455d)' : 'var(--fg3)', tip = `Playoff chance, ${hist.days[0].d} to ${hist.days[hist.days.length - 1].d}: ${Math.round(a * 100)}% to ${Math.round(b * 100)}%`;
    return `<td class="opt" title="${esc(tip)}"><span style="display:inline-flex;align-items:center;gap:6px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${d}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg><small style="color:${col};min-width:30px;text-align:right">${ch > 0 ? '▲' : ch < 0 ? '▼' : ''}${ch ? Math.abs(ch) : '–'}</small></span></td>`;
  };
  const gk = t => S.groupBy ? S.groupBy(t) : t.lg, lgs = [...new Set([...D.teams.values()].filter(t => res.rows.has(t.id)).map(gk))].sort();
  const cols = seasonCols(S);
  /* sports the daily job could not save: this browser keeps its own day-by-day copy and draws the trend from it */
  if (App.season === SPORT.seasons.current && !hist) { try {
    const key = `oddsHist:${SPORT.id || location.pathname}:${App.season}`, d0 = new Date(), day = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
    let days = []; try { const j = JSON.parse(localStorage.getItem(key) || '{}'); if (Array.isArray(j.days)) days = j.days; } catch (e) {}
    const t = {}; res.rows.forEach((r, id) => { t[id] = cols.map(c => Math.round((r[c[0]] || 0) * 1000)); });
    days = days.filter(d => d.d !== day); days.push({ d: day, s: App.season, t }); days = days.slice(-120);
    try { localStorage.setItem(key, JSON.stringify({ days })); } catch (e) {}
    if (days.length >= 2) hist = { days: days.slice(-60), col: Math.max(0, cols.findIndex(c => /^(Playoffs?|NCAA|Playoff)$/i.test(c[1]))) };
  } catch (e) {} }
  const cell = (p, k) => `<td${k === 'div' || k === 'top' ? ' class="opt"' : ''}><span class="odd${k === 'champ' ? ' ch' : ''}"><i style="width:${(p * 100).toFixed(1)}%"></i><b>${oddsPct(p)}</b></span></td>`;
  const mktCell = id => !mkt ? '' : mkt.prices.has(id) ? `<td class="mk">${oddsPct(mkt.prices.get(id))}</td>` : '<td class="mk" title="No reliable price">–</td>';
  const table = lg => {
    const rows = [...res.rows.values()].filter(r => gk(D.teams.get(r.id)) === lg).sort((a, b) => S.sortBy ? S.sortBy(b) - S.sortBy(a) : b.made - a.made || b.champ - a.champ || b.exp - a.exp);
    const body = rows.map(r => { const t = D.teams.get(r.id), s = D.stand.get(r.id);
      return `<tr class="clk" onclick="location.hash='${tLink(r.id)}'"><td style="text-align:left"><span class="row" style="gap:8px;flex-wrap:nowrap">${tbadge(D, r.id, 22)}<b class="tn">${esc(t.name)}</b><span class="tab"><b>${esc(t.abbr || t.name)}</b><small>${esc(S.rec(s))}</small></span></span></td><td class="rec">${esc(S.rec(s))}</td><td class="opt" title="${esc(`Rating ${r.rating >= 0 ? '+' : ''}${r.rating.toFixed(2)} ${S.unit} against an average team`)}">${r.rating >= 0 ? '+' : ''}${r.rating.toFixed(S.dec ?? 1)}</td><td class="opt" title="${esc(`Middle 80% of simulated seasons: ${r.lo} to ${r.hi}`)}">${r.exp.toFixed(S.metric === 'pts' ? 0 : 1)}</td>${cols.map(([k]) => cell(r[k], k)).join('')}${mktCell(r.id)}${trend(r.id)}</tr>`; }).join('');
    const pn = h('div', { class: 'panel' }, h('div', { class: 'hd' }, h('h2', {}, lg), imageBtn(() => pn, `${SPORT.id || 'odds'}-odds-${lg.toLowerCase().replace(/\W+/g, '-')}`)), h('div', { class: 'sc', style: { padding: '4px 4px 6px' }, html: `<table class="dt odds"><thead><tr><th style="text-align:left">Team</th><th class="rec" title="Record so far">Record</th><th class="opt" title="Estimated strength: average ${esc(S.unit)} against an average team, after adjusting for opponents and home edge">Rating</th><th class="opt" title="Projected final ${S.metric === 'pts' ? 'points' : 'wins'}">${S.metric === 'pts' ? 'Proj. pts' : 'Proj. wins'}</th>${cols.map(([k, l, d]) => `<th${k === 'div' || k === 'top' ? ' class="opt"' : ''} title="${esc(d)}">${esc(l)}</th>`).join('')}${mkt ? '<th class="mk" title="Price to win the championship on Polymarket, a prediction market. Not this site’s model.">Market</th>' : ''}${hist ? '<th class="opt" title="How the playoff chance has moved over the days the odds were saved">Trend</th>' : ''}</tr></thead><tbody>${body}</tbody></table>` }));
    return pn;
  };
  const done = D.final || !res.rem;
  mount(out,
    h('div', { class: 'cap', style: { lineHeight: 1.6 } }, done ? (S.doneNote || `The regular season is complete, so these odds replay the postseason from the real seeds ${N.toLocaleString()} times.`) : `${res.rem.toLocaleString()} regular-season games left, played out ${N.toLocaleString()} times from today’s standings.`),
    ...lgs.map(table),
    mkt ? h('div', { class: 'cap', style: { lineHeight: 1.6 } }, 'The Market column is the price to win the title on ', h('a', { href: `https://polymarket.com/event/${encodeURIComponent(mkt.slug)}`, target: '_blank', rel: 'noopener' }, 'Polymarket'), `, read ${new Date(mkt.t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. It is what traders are paying, not this site’s model and not betting advice. A dash means no reliable price.`) : null,
    h('details', { class: 'panel pad' }, h('summary', {}, 'How the odds are made'), h('div', { class: 'cap', style: { marginTop: '8px', lineHeight: 1.6 }, html: S.note })));
};
