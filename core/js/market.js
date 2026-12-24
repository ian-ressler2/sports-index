/* market.js: championship prices from Polymarket, a prediction market, shown beside the simulator's own title odds.
   A sport opts in with SPORT.season.market = { q: search words, re: event title with the year captured, year: season => that year }.
   Public read-only data, fetched from the visitor's browser; any failure just leaves the column out. */

const MKT_SPREAD = .03; /* widest gap between best buy and best sell still treated as a real price */
const MKT_MIN = 4;      /* fewer matched teams than this and the column is not worth showing */

const mktNorm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(afc|fc|cf)\b/g, ' ').replace(/\s+/g, ' ').trim();

/* search results -> {slug, t, prices: [[market's team name, probability]]} for the one open event of this season */
function mktParse(json, m, year) {
  const ev = (json.events || []).find(e => { const x = m.re.exec(e.title || ''); return x && +x[1] === year && e.active && !e.closed; });
  if (!ev) return null;
  const prices = [];
  for (const k of ev.markets || []) {
    const b = +k.bestBid || 0, a = +k.bestAsk;
    if (k.closed || !k.active || !k.groupItemTitle || !(a > 0) || a - b > MKT_SPREAD) continue;
    prices.push([k.groupItemTitle, (a + b) / 2]);
  }
  return { slug: ev.slug, t: Date.now(), prices };
}

/* names the market writes differently from ESPN (both already normalised) */
const MKT_ALIAS = { 'los angeles clippers': 'la clippers', 'inter milan': 'internazionale', 'roma': 'as roma' };

/* match market names to team ids: full name, then place name; prefix:true also accepts "Brighton" for "Brighton and Hove Albion" when only one team fits */
function mktMatch(prices, list, prefix) {
  const teams = [...list]; /* callers pass D.teams.values(), which can only be walked once */
  const names = new Map();
  for (const t of teams) {
    const full = mktNorm(t.name), nick = mktNorm(t.short), place = nick && full.endsWith(' ' + nick) ? full.slice(0, -nick.length - 1) : '';
    for (const n of new Set([full, mktNorm(t.loc), place])) if (n) names.set(n, names.has(n) && names.get(n) !== t.id ? null : t.id);
  }
  const out = new Map();
  for (const [name, p] of prices) {
    let n = mktNorm(name); if (!names.has(n) && MKT_ALIAS[n]) n = MKT_ALIAS[n];
    let id = names.get(n);
    if (id === undefined && prefix) { const hit = teams.filter(t => mktNorm(t.name).startsWith(n + ' ')); if (hit.length === 1) id = hit[0].id; }
    if (id != null) out.set(id, p);
  }
  return out;
}

/* resolves {prices: Map(team id -> probability), slug, t} or null */
async function marketOdds(D, S) {
  const m = S.market; /* no D.final check: college football is marked final once the regular season ends, while its playoff and the market are still going. A decided market is closed, and closed ones are skipped. */
  if (!m || D.season !== SPORT.seasons.current) return null;
  const year = m.year(D.season);
  try {
    const got = await cached(`market:${year}`, 30 * 60e3, async () => {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch('https://gamma-api.polymarket.com/public-search?limit_per_type=10&events_status=active&q=' + encodeURIComponent(m.q), { signal: ctl.signal }).finally(() => clearTimeout(timer));
      if (!r.ok) throw new Error('market ' + r.status);
      const v = mktParse(await r.json(), m, year); if (!v) throw new Error('no open market');
      return v;
    });
    const prices = mktMatch(got.prices, D.teams.values(), !!m.prefix);
    return prices.size >= MKT_MIN ? { prices, slug: got.slug, t: got.t } : null;
  } catch (e) { return null; }
}
