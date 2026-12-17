UP.boot('home', U => {
  const { C, $, esc, D, REGIONS, RDESC } = U;
  if (C.heroTitle) $('#h1').innerHTML = U.esc(C.heroTitle) + (C.heroEm ? ' <em>' + U.esc(C.heroEm) + '</em>' : ''); if (C.heroLead) $('#hl').textContent = C.heroLead;
  U.fill(['level', 'subject', 'region', 'country']);
  const fc = () => { const rg = $('#region').value, cur = $('#country').value, cs = Array.from(new Set(D.opps.filter(o => !rg || o.regions.includes(rg)).flatMap(o => o.countries))).filter(c => !rg || U.regionOf(c) === rg).sort(); $('#country').innerHTML = '<option value="">any country</option>' + cs.map(c => `<option>${esc(c)}</option>`).join(''); if (cs.includes(cur)) $('#country').value = cur; };
  $('#region').onchange = fc; fc();
  $('#fform').onsubmit = e => { e.preventDefault(); const p = new URLSearchParams(); ['level', 'subject', 'region', 'country'].forEach(k => $('#' + k).value && p.set(k, $('#' + k).value)); if ($('#hq').value.trim()) p.set('q', $('#hq').value.trim()); location.href = 'scholarships.html' + (p.toString() ? '?' + p : ''); };
  // Numbers on this page are real: they come from the database or from the lists you publish (see GUIDE-10).
  const L = U.liveStats(), sf = U.students(), st = [], stat = (n, label, plus) => `<div class="stat"><b data-n="${n}"${plus ? ' data-p="+"' : ''}>${U.fmtN(n)}${plus ? '+' : ''}</b><span>${label}</span></div>`;
  if (sf.n) st.push(stat(sf.n, 'students guided', sf.plus)); else if (L.students) st.push(stat(L.students, 'students registered'));
  const nSch = D.opps.filter(o => (o.type === 'Scholarship' || o.type === 'Internship') && !o.closed).length; if (nSch > 0) st.push(stat(nSch, 'scholarships &amp; internships listed'));
  const nReg = REGIONS.filter(r => D.opps.some(o => o.regions.includes(r[0]))).length; if (nReg > 0) st.push(stat(nReg, 'world regions covered'));
  if (L.sessions) st.push(stat(L.sessions, 'sessions completed'));
  if (L.pilots) st.push(stat(L.pilots, 'pilots ready to guide you'));
  if (U.seminarsHeld() > 0) st.push(stat(U.seminarsHeld(), 'seminars held'));
  if (L.reviews) st.push(stat(L.reviews, 'reviews from students'));
  if (C.yearsExperience) st.push(`<div class="stat"><b>${C.yearsExperience}+</b><span>years of experience</span></div>`);
  $('#stats').innerHTML = st.slice(0, 5).join('');
  $('#tiles').innerHTML = REGIONS.map(r => { const ex = D.opps.filter(o => o.regions.includes(r[0])).slice(0, 3).map(o => o.name.replace(/\s*\(.*?\)/g, '').split(' ').slice(0, 3).join(' ')).join(', '); return `<a class="tile" style="--c:${r[1]}" href="scholarships.html?region=${encodeURIComponent(r[0])}"><h3>${esc(r[0])}</h3><p>${esc(RDESC[r[0]] || '')}${ex ? (RDESC[r[0]] ? '. ' : '') + 'Including ' + esc(ex) : ''}</p><span class="go">Explore &rarr;</span></a>`; }).join('');
  const t0 = new Date().toISOString().slice(0, 10), dl = o => Math.round((Date.parse(o.closes) - Date.parse(t0)) / 864e5), open = D.opps.filter(o => !o.closed);
  let soon = open.filter(o => o.closes && dl(o) >= 0 && dl(o) <= 45).sort((a, b) => dl(a) - dl(b)), ttl = 'Closing soon';
  if (soon.length < 3) { const mo = new Date().getMonth(), more = open.filter(o => o.months.includes(mo) && !soon.includes(o)).sort((a, b) => b.featured - a.featured); soon = soon.concat(more); ttl = soon.some(o => o.closes) ? 'Closing soon' : 'Deadlines this month'; }
  if (!soon.length) { soon = open.slice().sort((a, b) => b.featured - a.featured); ttl = 'Start exploring'; }
  $('#rtitle').textContent = ttl; $('#recent').innerHTML = soon.slice(0, 3).map(o => { const c = U.card(o), n = o.closes ? dl(o) : -1; return n >= 0 && n <= 45 ? c.replace('<div>', '<div><span class="pill bad">' + (n === 0 ? 'Closes today' : n === 1 ? '1 day left' : n + ' days left') + '</span>') : c; }).join('');
  const ft = D.news.filter(n => n.feat).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3); $('#featS').hidden = !ft.length; $('#featL').innerHTML = ft.map(U.newsCard).join('');
  $('#svcs').innerHTML = C.services.slice(0, 4).map(v => `<div class="box svc">${U.icon(v.icon)}<h3>${esc(v.name)}</h3><p class="mute" style="margin:0;font-size:.92rem">${esc(v.desc)}</p></div>`).join('');
  const up = D.seminars.filter(x => x.up)[0], past = D.seminars.filter(x => !x.up && x.rec)[0];
  // The seminar block sits lower on the home page and only appears when a seminar is announced (or there is a recording to watch).
  $('#semS').hidden = !(up || past);
  if (up) { $('#semE').textContent = 'Upcoming seminar'; $('#semT').textContent = 'Join our next seminar'; $('#semP').textContent = 'Reserve your seat for our next seminar on scholarships, applications and studying abroad.'; }
  $('#semh').innerHTML = up ? U.semCard(up) : past ? U.semCard(past) : '';
  $('#revL').innerHTML = D.reviews.length ? D.reviews.slice(0, 12).map(U.reviewCard).join('') : '<div class="box c" style="grid-column:1/-1"><h3>Studied with us? Tell the next student how it went.</h3><p class="mute">Reviews are checked by our team before they are published.</p><a class="btn" href="reviews.html#rf">Write a review</a></div>'; U.car($('#revL'));
  const nw = D.news.slice().sort((a, b) => b.pin - a.pin || b.date.localeCompare(a.date)).slice(0, 3); $('#newsS').hidden = !nw.length; $('#newsL').innerHTML = nw.map(U.newsCard).join('');
});

/* UNIPILOT GLOBAL: "New today" section on the home page.
 * The UniPilot bot finds new scholarships, PhD, RA/TA and postdoc positions every day (official sites, academic job boards,
 * professors' own posts). The workflow .github/workflows/daily-opportunities.yml copies its list to data/daily-opportunities.json
 * every few hours; this code shows it here, newest day first. If the file is missing the section simply stays hidden. */
(function () {
  const TYPES = { scholarship: ['🎓', 'Scholarship'], masters: ['📗', "Funded master's"], phd: ['🔬', 'PhD'], ra_ta: ['🧑‍🔬', 'RA / TA / GA'],
    postdoc: ['👩‍🏫', 'Postdoc / researcher'], fellowship: ['🏅', 'Fellowship'], other: ['📌', 'Other'] };
  const CONT = [['europe', 'Europe'], ['north_america', 'North America'], ['asia', 'Asia'], ['middle_east', 'Middle East'],
    ['oceania', 'Oceania'], ['africa', 'Africa'], ['latin_america', 'Latin America'], ['global', 'Several countries / online']];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const flag = cc => cc === 'EU' ? '🇪🇺' : (/^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '📍');
  const fmt = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const css = `
#dailyS .dfil{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 6px}
#dailyS .dday{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:.9rem;color:var(--mute)}
#dailyS .dday select{padding:7px 10px;border:1.5px solid var(--line);border-radius:10px;font:inherit;background:#fff}
#dailyS .dsum{color:var(--mute);margin:6px 0 0}
#dailyS details{margin-top:16px;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
#dailyS summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;padding:14px 18px;font:700 1.05rem 'DM Sans';color:var(--navy)}
#dailyS summary::-webkit-details-marker{display:none}
#dailyS summary b{background:var(--navy);color:#fff;border-radius:99px;padding:2px 11px;font-size:.82rem}
#dailyS .dlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px;padding:0 18px 18px}
#dailyS .ditem{display:flex;flex-direction:column;gap:6px;border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:12px;padding:12px 14px;text-decoration:none;color:var(--ink);background:#fcfdff}
#dailyS .ditem:hover{border-color:var(--navy);border-left-color:var(--gold)}
#dailyS .ditem .dt{font-weight:700;line-height:1.35}
#dailyS .ditem .dm{font-size:.84rem;color:var(--mute)}
#dailyS .ditem .dtags{display:flex;flex-wrap:wrap;gap:4px}
#dailyS .dmore{display:block;margin:12px auto 0}
#dailyS .dnote{font-size:.82rem;color:var(--mute);margin-top:14px}
#dailyS .ditem .dm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@media (max-width:700px){#dailyS .dfil{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-16px;padding-right:16px}#dailyS .dfil .chip{flex:none}#dailyS .dday{margin-left:0;flex:none}#dailyS .dlist{grid-template-columns:1fr;padding:0 12px 12px}#dailyS summary{padding:12px 14px}}`;

  function card(o) {
    const t = TYPES[o.ty] || TYPES.other, tags = [`<span class="pill">${t[0]} ${esc(t[1])}</span>`];
    if (o.ff) tags.push('<span class="pill" style="background:#fff3d6;color:#7a5200">Fully funded</span>');
    if (o.dl) tags.push(`<span class="pill" style="background:#ffe9e6;color:#9b2c1f">Deadline ${esc(fmt(o.dl))}</span>`);
    if (o.li) tags.push('<span class="pill">Professor\'s LinkedIn post</span>');
    return `<a class="ditem" href="${esc(o.u)}" target="_blank" rel="noopener nofollow"><span class="dt">${esc(o.t)}</span>`
      + `<span class="dm">${flag(o.cc)} ${esc(o.c || '')}${o.o ? ' · ' + esc(o.o) : ''} · ${esc(host(o.u))}</span><span class="dtags">${tags.join('')}</span></a>`;
  }

  function build(data) {
    const days = (data && data.days || []).filter(d => d.items && d.items.length);
    if (!days.length) return;
    const anchor = document.getElementById('recent'), before = anchor && anchor.closest('section');
    if (!before || document.getElementById('dailyS')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const sec = document.createElement('section'); sec.className = 'sec'; sec.id = 'dailyS';
    sec.innerHTML = `<div class="w"><div class="bar"><div><span class="eyebrow">Updated every day</span><h2 id="dtitle">New opportunities today</h2>
      <p class="dsum" id="dsum"></p></div><a class="btn out" href="scholarships.html">Search all scholarships</a></div>
      <div class="dfil" id="dfil"></div><div id="dbody"></div>
      <p class="dnote">Links go to official university, funder and job-board pages, or to a professor's own post. Always check eligibility, funding and the deadline there before you apply. UniPilot Global is not an agency.</p></div>`;
    before.parentNode.insertBefore(sec, before);
    let dayIdx = 0, type = '';
    const fil = sec.querySelector('#dfil'), body = sec.querySelector('#dbody');
    function draw() {
      const day = days[dayIdx], all = day.items, items = type ? all.filter(o => o.ty === type) : all;
      sec.querySelector('#dtitle').textContent = dayIdx === 0 ? 'New opportunities today' : 'New opportunities on ' + fmt(day.date);
      sec.querySelector('#dsum').textContent = `${all.length} new on ${fmt(day.date)}: scholarships, PhD, RA/TA and postdoc positions, sorted by continent.`;
      const counts = {}; all.forEach(o => { counts[o.ty] = (counts[o.ty] || 0) + 1; });
      fil.innerHTML = `<button class="chip${type ? '' : ' on'}" data-t="">All (${all.length})</button>`
        + Object.keys(TYPES).filter(k => counts[k]).map(k => `<button class="chip${type === k ? ' on' : ''}" data-t="${k}">${TYPES[k][0]} ${esc(TYPES[k][1])} (${counts[k]})</button>`).join('')
        + (days.length > 1 ? `<label class="dday">Day <select id="dsel">${days.map((d, i) => `<option value="${i}"${i === dayIdx ? ' selected' : ''}>${esc(fmt(d.date))}</option>`).join('')}</select></label>` : '');
      let first = true;
      body.innerHTML = CONT.map(([k, name]) => {
        const g = items.filter(o => (o.ct || 'global') === k); if (!g.length) return '';
        const shown = g.slice(0, 12), rest = g.length - shown.length;
        const html = `<details${first ? ' open' : ''}><summary>${esc(name)} <b>${g.length}</b></summary><div class="dlist">${shown.map(card).join('')}</div>`
          + (rest > 0 ? `<button class="btn out sm dmore" data-k="${k}">Show ${rest} more</button>` : '') + '</details>';
        first = false; return html;
      }).join('') || '<p class="mute">Nothing of this type on this day.</p>';
      body.querySelectorAll('.dmore').forEach(b => b.onclick = () => {
        const g = items.filter(o => (o.ct || 'global') === b.dataset.k); b.previousElementSibling.innerHTML = g.map(card).join(''); b.remove();
      });
      fil.querySelectorAll('.chip').forEach(b => b.onclick = () => { type = b.dataset.t; draw(); });
      const sel = fil.querySelector('#dsel'); if (sel) sel.onchange = () => { dayIdx = +sel.value; type = ''; draw(); };
    }
    draw();
  }

  const go = () => fetch('data/daily-opportunities.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(build).catch(() => {});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
