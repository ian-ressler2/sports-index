/* home.js: sport home page (hero, entry cards, leaders) driven by SPORT.home */
App.pages.home = async function ({ D, el }) {
  const H = SPORT.home, cv = h('canvas', { 'aria-hidden': 'true' });
  const hero = h('section', { class: 'hero' }, cv,
    h('h1', {}, SPORT.first, h('em', {}, SPORT.word)),
    h('div', { class: 'tag' }, H.tag),
    h('p', {}, H.blurb),
    h('button', { class: 'hsearch', type: 'button', onclick: openSearch, html: `${ICON.search.replace('<svg', '<svg width="18" height="18"')}<span>Search every player and team, ${esc(SPORT.seasons.label(D.season))}</span><kbd>⌘</kbd><kbd>K</kbd>` }));
  const icon = k => `<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.nav[k] || ICON.nav.dot}</svg></i>`;
  const cards = h('div', { class: 'cards4' }, H.cards.map(c => h('a', { class: 'nc', href: href(c.href), html: `${icon(c.href.split('/')[1])}<b>${esc(c.title)}</b><span>${esc(c.desc)}</span>` })));
  const top = (g, k, n = 5, qual = true, asc = false) => { const rows = listOf(D, g).filter(r => !qual || isQual(D, g, r)).filter(r => isFinite(r[k])); rows.sort((a, b) => asc ? a[k] - b[k] : b[k] - a[k]); return rows.slice(0, n); };
  const list = ({ title, g, k, f, qual = true, asc = false }) => {
    const rows = top(g, k, 5, qual, asc), isT = isTeamG(g), [first, ...rest] = rows;
    if (!first) return null; /* a feed that leaves the stat blank gets no card, not an empty one */
    const name = r => isT ? D.teams.get(r.id).name : r.name, abbr = r => isT ? '' : D.teams.get(r.tid)?.abbr || '';
    const face = (r, n) => isT ? tbadge(D, r.id, n) : avatar(r.id, r.name, n);
    const open = r => () => navTo((isT ? '/team/' : '/player/') + r.id);
    return h('div', { class: 'panel lead' }, h('h3', {}, title, h('a', { href: href('/stats/' + g, { sort: k, dir: asc ? 'asc' : '' }) }, 'All →')),
      first ? h('a', { class: 'star', href: href((isT ? '/team/' : '/player/') + first.id), style: { '--tm': teamHue(D, isT ? first.id : first.tid) }, html: `${face(first, 68)}<span class="who"><b>${esc(name(first))}</b><small>${esc(abbr(first))}</small></span><strong>${fmt(first[k], f)}</strong>` }) : null,
      h('ol', {}, rest.map((r, i) => h('li', { onclick: open(r), html: `<i>${i + 2}</i>${face(r, 28)}<span class="ln">${esc(name(r))}${isT ? '' : `<small>${esc(abbr(r))}</small>`}</span><b>${fmt(r[k], f)}</b>` }))));
  };
  /* today's scores, live games first */
  const ticker = h('div', { class: 'ticker', style: { display: 'none' } });
  mount(el, hero, ticker, cards, h('div', { class: 'sect' }, h('h2', {}, 'League leaders'), h('span', { class: 'eyebrow' }, `${SPORT.seasons.label(D.season)} · ${D.final ? 'FINAL ' + (D.stage || 'REGULAR SEASON') : 'THROUGH ' + (SPORT.unit || 'GAME') + ' ' + D.maxG}`)), h('div', { class: 'leaders', style: { marginTop: '14px' } }, H.leaders.map(list)));
  (SPORT.heroCanvas || heroGeneric)(cv);
  if (SPORT.today && App.season === SPORT.seasons.current) SPORT.today(ymd(new Date())).then(gs => {
    if (!gs.length) return; const order = { in: 0, pre: 1, post: 2 }, live = gs.filter(g => g.state === 'in').length, fin = gs.filter(g => g.state === 'post').length;
    const sorted = gs.slice().sort((a, b) => order[a.state] - order[b.state] || a.t.localeCompare(b.t));
    ticker.style.display = ''; mount(ticker, h('div', { class: 'th' }, h('span', { class: 'eyebrow' }, `TODAY · ${gs.length} ${gs.length === 1 ? 'GAME' : 'GAMES'}${live ? ` · ${live} LIVE` : ''}${fin ? ` · ${fin} FINAL` : ''}`), h('a', { href: href('/today') }, 'Full scoreboard →')),
      h('div', { class: 'rail', html: sorted.slice(0, 16).map(todayCard).join('') }));
  }).catch(() => { });
};
/* fallback hero: drifting dots */
function heroGeneric(cv) {
  const ctx = cv.getContext('2d'); let W, H, raf; const dots = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), v: .0002 + Math.random() * .0004 }));
  const size = () => { const r = cv.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }; size(); addEventListener('resize', size);
  const col = () => getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#f80';
  const f = () => { if (!document.body.contains(cv)) return; ctx.clearRect(0, 0, W, H); ctx.fillStyle = col(); ctx.globalAlpha = .5; dots.forEach(d => { d.x = (d.x + d.v) % 1; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, 2.2, 0, 7); ctx.fill(); }); raf = requestAnimationFrame(f); }; f();
}

/* a search handed over from another sport's palette: open the palette with the words already typed */
App.pages.search = async function ({ q }) { const words = q.q || ''; navTo('/'); const go = n => { if (App.D || n > 60) openSearch(words); else setTimeout(() => go(n + 1), 250); }; setTimeout(() => go(0), 300); };
