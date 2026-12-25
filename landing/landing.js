(function(){
const ACC={mlb:['#cf5418','#ff8a4c'],nhl:['#0a7fc2','#5cc8ff'],nba:['#d4382c','#ff6b57'],nfl:['#1c8a4e','#4fd18b']};
const dark=()=>document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const art={
 mlb:'<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M120 66 L30 30 A110 110 0 0 1 210 30 Z" opacity=".5"/><path d="M120 66 L120 46 L100 36 L120 26 L140 36 L120 46" opacity=".9"/><circle cx="150" cy="22" r="3" fill="currentColor"/><circle cx="82" cy="30" r="3" fill="currentColor"/><circle cx="170" cy="40" r="3" fill="currentColor"/></svg>',
 nhl:'<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="6" width="228" height="60" rx="26" opacity=".5"/><path d="M120 6V66" opacity=".5"/><circle cx="120" cy="36" r="10" opacity=".5"/><path d="M206 28h14v16h-14z"/><circle cx="168" cy="24" r="3" fill="currentColor"/><circle cx="184" cy="46" r="3" fill="currentColor"/><circle cx="196" cy="34" r="3" fill="currentColor"/></svg>',
 nba:'<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 66V6h228v60" opacity=".5"/><path d="M96 6v30h48V6" opacity=".5"/><path d="M60 6v24a60 60 0 0 0 120 0V6" opacity=".5"/><circle cx="120" cy="14" r="5"/><circle cx="84" cy="44" r="3" fill="currentColor"/><circle cx="150" cy="52" r="3" fill="currentColor"/><circle cx="176" cy="30" r="3" fill="currentColor"/></svg>',
 nfl:'<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="6" width="228" height="60" rx="3" opacity=".5"/><path d="M42 6v60M78 6v60M114 6v60M126 6v60M162 6v60M198 6v60" opacity=".35"/><path d="M30 50 C80 50 90 22 150 24 S200 20 214 14" stroke-dasharray="4 4"/><circle cx="214" cy="14" r="3.5" fill="currentColor"/></svg>'};
art.wnba=art.nba;
art.cbb='<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 8h34M8 24h34M42 8v16M42 16h30M8 48h34M8 64h34M42 48v16M42 56h30M72 16v40M72 36h38" opacity=".5"/><path d="M232 8h-34M232 24h-34M198 8v16M198 16h-30M232 48h-34M232 64h-34M198 48v16M198 56h-30M168 16v40M168 36h-38" opacity=".5"/><circle cx="120" cy="36" r="10"/><path d="M110 36h20M120 26v20" opacity=".7"/></svg>';
art.cfb='<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="10" y="14" width="220" height="44" rx="3"/><path d="M40 14v44M70 14v44M100 14v44M130 14v44M160 14v44M190 14v44M120 14v44" opacity=".5"/><path d="M10 36H2M230 36h8M2 28v16M238 28v16"/><path d="M52 46c20-22 50-22 76-8s46 4 60-8" stroke-dasharray="4 4"/><ellipse cx="188" cy="30" rx="7" ry="4.5" transform="rotate(-25 188 30)"/></svg>';
art.epl=art.mls=art.ucl='<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="8" y="8" width="224" height="56" rx="3"/><path d="M120 8v56"/><circle cx="120" cy="36" r="11"/><rect x="8" y="20" width="28" height="32"/><rect x="204" y="20" width="28" height="32"/><path d="M52 48c24-30 54-30 80-10s44 4 52-4" stroke-dasharray="4 4"/><circle cx="188" cy="34" r="4" fill="currentColor"/></svg>';
art.podium='<svg viewBox="0 0 240 72" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 64h56V34h56V18h56v46h52" opacity=".55"/><path d="M20 58c36-6 54-26 90-24s58 14 110 6" stroke-dasharray="4 4"/><circle cx="188" cy="12" r="5"/><path d="M188 17v8" opacity=".6"/></svg>';
for(const k in SPORTS_META)if(!ACC[k])ACC[k]=[SPORTS_META[k].light||SPORTS_META[k].accent,SPORTS_META[k].accent];
function paint(){const d=dark()?1:0;for(const k in ACC)document.documentElement.style.setProperty('--c-'+k,ACC[k][d]);}
function el(h){const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild}
/* sports that are playing come first. Each window is [month, day, month, day] and may wrap over New Year; a sport with none is always on. */
const SEASONS={nfl:[9,1,2,15],nba:[10,15,6,25],nhl:[9,20,6,30],cfb:[8,20,1,25],cbb:[11,1,4,10],epl:[8,10,5,31],ucl:[9,10,6,5],mls:[2,20,12,10],wnba:[5,1,10,20],mlb:[3,20,11,5]};
const inSeason=k=>{const w=SEASONS[k];if(!w)return true;const d=new Date(),v=(d.getMonth()+1)*100+d.getDate(),a=w[0]*100+w[1],b=w[2]*100+w[3];return a<=b?v>=a&&v<=b:v>=a||v<=b};
const rank=k=>{const i=Object.keys(SEASONS).indexOf(k);return(inSeason(k)?0:100)+(i<0?50:i)};
const cards=Object.entries(SPORTS_META).sort((a,b)=>rank(a[0])-rank(b[0])).map(([k,m])=>`<a class="lp-card" href="${k}/" style="--c:var(--c-${k})"><span class="row1"><span class="lg">${m.short}</span><span class="badge" data-b="${k}">${inSeason(k)?'':'Off season'}</span></span><h2>${m.name}</h2><p>${m.desc}</p>${art[k]||''}<span class="go">Open ${m.short} →</span></a>`).join('');
document.body.appendChild(el(`<div class="lp">
<div class="lp-top"><div class="lp-brand">Sports<b>Index</b></div><button class="lp-theme" id="lpt" aria-label="Toggle theme">Theme</button></div>
<section class="lp-hero"><div class="eyebrow">${Object.keys(SPORTS_META).length} sites · one set of tools</div><h1>Every stat, <em>ranked</em> against the field.</h1><p>Pick a sport. Each site has the same toolkit: sortable leaderboards with percentile shading, a stat lab for building your own metrics, side-by-side compare, and charts drawn from public tracking data.</p></section>
<section class="lp-mine" id="lpmine" hidden><div class="lp-th"><span class="eyebrow">Your teams</span><span class="cap" id="lpminehint"></span></div><div class="lp-teams" id="lpteams"></div></section>
<section class="lp-live" id="lplive" hidden><div class="lp-th"><span class="eyebrow">Today across the board</span><span class="cap" id="lpcount"></span></div><div class="lp-rail" id="lprail"></div></section>
<div class="lp-grid">${cards}</div>
<div class="lp-feat"><div><h3>Percentiles everywhere</h3><p>Every number is shaded against qualified players, flipped where lower is better.</p></div><div><h3>Build your own stat</h3><p>Combine columns into a formula, filter the field, and plot anything against anything.</p></div><div><h3>Compare</h3><p>Two players or two teams on a tale of the tape and a percentile radar.</p></div><div><h3>Runs in your browser</h3><p>No account and no server. Data loads live from public stats feeds and is cached locally.</p></div></div>
<p class="lp-foot">Not affiliated with or endorsed by any league, conference or club. Statistics come from public feeds (MLB Stats API, Baseball Savant, ESPN). <a href="https://github.com/ian-ressler2/sports-index" rel="noopener">Open source on GitHub</a>.</p></div>`));
/* today's games across every league, straight from the same public feeds the sites read. A feed that fails just leaves its sport out. */
const LG={mlb:null,nhl:'hockey/nhl',nba:'basketball/nba',wnba:'basketball/wnba',nfl:'football/nfl',cbb:'basketball/mens-college-basketball',cfb:'football/college-football',epl:'soccer/eng.1',mls:'soccer/usa.1',ucl:'soccer/uefa.champions'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=new Date(),p2=n=>String(n).padStart(2,'0'),ymd=`${now.getFullYear()}${p2(now.getMonth()+1)}${p2(now.getDate())}`;
const clock=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const json=u=>fetch(u).then(r=>r.ok?r.json():Promise.reject(r.status));
async function scores(k){
  if(k==='mlb'){const j=await json(`https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=${ymd.slice(0,4)}-${ymd.slice(4,6)}-${ymd.slice(6)}&hydrate=team,linescore`);
    return (j.dates||[]).flatMap(d=>d.games).map(g=>{const s=g.status.abstractGameCode==='F'?'post':g.status.abstractGameCode==='L'?'in':'pre';const tm=w=>{const t=g.teams[w];return{name:t.team.teamName||t.team.name,logo:`https://www.mlbstatic.com/team-logos/${t.team.id}.svg`,score:t.score}};return{k,id:g.gamePk,state:s,t:g.gameDate,status:g.status.detailedState,away:tm('away'),home:tm('home')}});}
  if(!LG[k])return[];
  const j=await json(`https://site.web.api.espn.com/apis/site/v2/sports/${LG[k]}/scoreboard?dates=${ymd}&limit=100`);
  return (j.events||[]).map(e=>{const c=e.competitions?.[0];if(!c)return null;const tm=w=>{const x=c.competitors.find(z=>z.homeAway===w);return x&&{name:x.team.shortDisplayName||x.team.displayName,logo:x.team.logo||'',score:+x.score}};const away=tm('away'),home=tm('home');return away&&home&&{k,id:e.id,state:c.status.type.state,t:e.date,status:c.status.type.shortDetail,away,home}}).filter(Boolean);
}
/* ESPN and MLB both draw a second logo for dark backgrounds; the ordinary one is the fallback and what the light theme shows */
const darkLogo=u=>/espncdn\.com\/i\/teamlogos\/\w+\/500\//.test(u)?u.replace('/500/','/500-dark/'):/mlbstatic\.com\/team-logos\/\d+\.svg$/.test(u)?u.replace('team-logos/','team-logos/team-cap-on-dark/'):u;
const logo=u=>`<img src="${esc(dark()?darkLogo(u):u)}" data-l="${esc(u)}" alt="" onerror="if(this.getAttribute('src')!==this.dataset.l)this.src=this.dataset.l;else this.style.visibility='hidden'">`;
const relogo=()=>document.querySelectorAll('img[data-l]').forEach(i=>{i.style.visibility='';i.src=dark()?darkLogo(i.dataset.l):i.dataset.l});
function gameHTML(g){
  const m=SPORTS_META[g.k],live=g.state==='in';
  const row=(t,o)=>`<div class="r${g.state==='post'&&t.score<o.score?' l':''}">${t.logo?logo(t.logo):'<i></i>'}<span>${esc(t.name)}</span><b>${g.state==='pre'?'':esc(t.score)}</b></div>`;
  return `<a class="lp-game${live?' live':''}" style="--c:var(--c-${g.k})" href="${g.k}/#/${g.state==='pre'?'today':'game/'+encodeURIComponent(g.id)}"><div class="st"><em>${m.short}</em>${live?'<span class="dot"></span>':''}<span>${esc(g.state==='pre'?clock(g.t):g.status)}</span></div>${row(g.away,g.home)}${row(g.home,g.away)}</a>`;
}
const found={};
function drawScores(){
  const lists=Object.values(found),all=lists.flat();if(!all.length)return;
  const order={in:0,pre:1,post:2};
  /* take turns between the leagues so one busy slate does not crowd out the rest */
  const queues=lists.map(l=>l.slice().sort((a,b)=>order[a.state]-order[b.state]||String(a.t).localeCompare(String(b.t))));
  const picked=[];for(let i=0;picked.length<18&&queues.some(q=>q[i]);i++)for(const q of queues)if(q[i]&&picked.length<18)picked.push(q[i]);
  picked.sort((a,b)=>order[a.state]-order[b.state]||String(a.t).localeCompare(String(b.t)));
  const live=all.filter(g=>g.state==='in').length;
  document.getElementById('lplive').hidden=false;
  document.getElementById('lpcount').textContent=`${all.length} games${live?` · ${live} live now`:''}`;
  document.getElementById('lprail').innerHTML=picked.map(gameHTML).join('');
}
Object.keys(SPORTS_META).forEach(k=>scores(k).then(gs=>{
  if(!gs.length)return;found[k]=gs;const live=gs.filter(g=>g.state==='in').length,b=document.querySelector(`[data-b="${k}"]`);
  if(b){b.textContent=live?`${live} live`:`${gs.length} today`;b.classList.toggle('live',!!live)}
  drawScores();
}).catch(()=>{}));
/* your teams: everything watched on any of the sites (the same browser list the Watch button writes), with record, next game and the site's own odds */
const read=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const favs=Object.keys(SPORTS_META).sort((a,b)=>rank(a)-rank(b)).flatMap(k=>{const a=read('dm:watch:'+k,[]);return Array.isArray(a)?a.filter(w=>w&&w.t==='t'&&/^\d+$/.test(w.id)).map(w=>({k,id:w.id})):[]}).slice(0,12);
const when=t=>new Date(t).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})+', '+clock(t);
async function teamInfo(k,id){
  if(k==='mlb'){const day=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,end=new Date(now);end.setDate(end.getDate()+200);
    const [tj,sj]=await Promise.all([json(`https://statsapi.mlb.com/api/v1/teams/${id}`),json(`https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=${id}&startDate=${day(now)}&endDate=${day(end)}&hydrate=team`)]);
    const g=(sj.dates||[]).flatMap(d=>d.games).find(x=>x.status.abstractGameCode!=='F'),me=g&&(g.teams.home.team.id==id?'home':'away'),op=g&&g.teams[me==='home'?'away':'home'].team,r=g&&g.gameType==='R'&&g.teams[me].leagueRecord;
    return{name:tj.teams[0].name,logo:`https://www.mlbstatic.com/team-logos/${id}.svg`,line:r?`${r.wins}-${r.losses}`:'',next:g?`${me==='home'?'vs':'@'} ${op.abbreviation||op.name} · ${when(g.gameDate)}`:''};}
  /* the schedule feed carries the record and standing too; the plain team feed cannot be read from another site */
  const base=`https://site.web.api.espn.com/apis/site/v2/sports/${LG[k]}/teams/${id}/schedule`,soccer=LG[k].startsWith('soccer');
  const sj=await json(base),t=sj.team;let ev=sj.events||[];
  if(soccer){try{ev=ev.concat((await json(base+'?fixture=true')).events||[])}catch(e){}}
  ev=ev.filter(e=>e.competitions?.[0]).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const st=e=>e.competitions[0].status?.type?.state,e=ev.find(x=>st(x)==='in')||ev.find(x=>st(x)==='pre')||ev.filter(x=>st(x)==='post').pop();let next='';
  if(e){const c=e.competitions[0],me=c.competitors.find(x=>String(x.team.id)===String(id)),op=c.competitors.find(x=>x!==me),at=me?.homeAway==='home'?'vs':'@',nm=op?.team.abbreviation||'',sc=x=>x?.score?.displayValue??x?.score??'';
    next=st(e)==='pre'?`${at} ${nm} · ${when(e.date)}`:`${st(e)==='in'?'Live':'Last'} ${sc(me)}-${sc(op)} ${at} ${nm}`;}
  return{name:t.displayName,logo:t.logo||'',line:[t.recordSummary,t.standingSummary].filter(Boolean).join(' · '),next};
}
/* odds come from the daily file where the site has one, otherwise from the run this browser last saved on the Odds page */
const PLAYOFF={epl:'Top 4',ucl:'Knockouts',cfb:'Playoff',cbb:'NCAA field'};
async function teamOdds(k,id){
  let days=[];try{days=(await json(`${k}/odds_history.json`)).days||[]}catch(e){}
  if(!days.length){try{const key=Object.keys(localStorage).filter(x=>x.startsWith(`oddsHist:${k}:`)).sort().pop();if(key)days=read(key,{}).days||[]}catch(e){}}
  const d=days[days.length-1],v=d?.t?.[id];if(!v||!v.length)return null;
  const pc=x=>x<=0?'0%':x<10?'<1%':Math.round(x/10)+'%';
  return `${PLAYOFF[k]||'Playoffs'} ${pc(v[0])} · Title ${pc(v[v.length-1])} <span>as of ${esc(d.d.slice(5).replace('-','/'))}</span>`;
}
if(!favs.length){document.getElementById('lpmine').hidden=false;document.getElementById('lpteams').innerHTML='<p class="lp-hint">Press <b>Watch</b> on any team page and it shows up here with its next game, record and chances.</p>';}
if(favs.length){
  document.getElementById('lpmine').hidden=false;document.getElementById('lpminehint').textContent='Press Watch on a team page to add or remove';
  document.getElementById('lpteams').innerHTML=favs.map((f,i)=>`<a class="lp-team" id="fav${i}" style="--c:var(--c-${f.k})" href="${f.k}/#/team/${f.id}"><span class="lg">${SPORTS_META[f.k].short}</span><b class="nm">Loading…</b></a>`).join('');
  favs.forEach(async(f,i)=>{const box=document.getElementById('fav'+i);let t;try{t=await teamInfo(f.k,f.id)}catch(e){box.querySelector('.nm').textContent='Could not load this team';return}
    box.innerHTML=`<span class="lg">${SPORTS_META[f.k].short}</span><span class="hd">${t.logo?logo(t.logo):''}<b class="nm">${esc(t.name)}</b></span><span class="rec">${esc(t.line)}</span><span class="nx">${esc(t.next||'No game scheduled')}</span><span class="od"></span>`;
    /* out of season, the last saved run describes a finished season: show nothing rather than stale chances */
    if(!inSeason(f.k))return;const o=await teamOdds(f.k,f.id);box.querySelector('.od').innerHTML=o||'Open the Odds page once to see chances here';});
}
paint();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{paint();relogo()});
document.getElementById('lpt').onclick=()=>{const r=document.documentElement;r.dataset.theme=dark()?'light':'dark';try{localStorage.setItem('dm:theme',JSON.stringify(r.dataset.theme))}catch(e){}paint();relogo()};
try{const t=JSON.parse(localStorage.getItem('dm:theme')||'null');if(t)document.documentElement.dataset.theme=t;paint();relogo()}catch(e){}
})();
