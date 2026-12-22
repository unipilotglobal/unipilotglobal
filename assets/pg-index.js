/* Home page. Every number, deadline, pilot and country here comes from your own lists (content.xlsx, the database, the daily list). */
let G3 = null, gBusy = false, gSel = '', gStop = null;      // the globe (see below)
UP.boot('home', U => {
  const { C, $, $$, esc, D, REGIONS } = U;
  if (C.heroTitle) $('#h1').textContent = C.heroTitle + (C.heroEm ? ' ' + C.heroEm : ''); if (C.heroLead) $('#hl').textContent = C.heroLead;
  document.body.classList.add('home');

  // ---------- search bar ----------
  U.fill(['level', 'subject', 'region', 'country']);
  const fc = () => { const rg = $('#region').value, cur = $('#country').value, cs = Array.from(new Set(D.opps.filter(o => !rg || o.regions.includes(rg)).flatMap(o => o.countries))).filter(c => !rg || U.regionOf(c) === rg).sort(); $('#country').innerHTML = '<option value="">any country</option>' + cs.map(c => `<option>${esc(c)}</option>`).join(''); if (cs.includes(cur)) $('#country').value = cur; };
  $$('.fcard option[value=""]').forEach(o => { o.textContent = o.textContent.replace(/^any/, 'Any'); });
  $('#region').onchange = fc; fc(); $('#country').options[0].textContent = 'Any country';
  $('#fform').onsubmit = e => { e.preventDefault(); const p = new URLSearchParams(); ['level', 'subject', 'region', 'country'].forEach(k => $('#' + k).value && p.set(k, $('#' + k).value)); if ($('#hq').value.trim()) p.set('q', $('#hq').value.trim()); location.href = 'scholarships.html' + (p.toString() ? '?' + p : ''); };

  $('#svcs').innerHTML = C.services.slice(0, 4).map(v => `<div>${U.icon(v.icon)}<h3>${esc(v.name)}</h3><p>${esc(v.desc)}</p></div>`).join('');
  // the 'Find my match' button waits until the search bar (which does the same job) has scrolled away
  if (!UP._hero) { UP._hero = new IntersectionObserver(es => document.body.classList.toggle('athero', es[0].isIntersecting || es[0].boundingClientRect.top > 0)); UP._hero.observe($('#fform')); }
  if (U.fresh === false) {      // first visit, content still on its way: calm placeholders instead of old numbers
    $('#gd').innerHTML = '<li class="sk1"></li>'.repeat(6); $('#depS').hidden = false; $('#recent').innerHTML = '<li class="sk1"></li>'.repeat(innerWidth < 700 ? 5 : 7); return;
  }

  // ---------- numbers: only real ones ----------
  const L = U.liveStats(), sf = U.students(), st = [], stat = (n, label, plus) => `<div class="stat"><b>${U.fmtN(n)}${plus ? '+' : ''}</b><span>${label}</span></div>`, open = D.opps.filter(o => !o.closed);
  if (sf.n) st.push(stat(sf.n, 'students guided', sf.plus)); else if (L.students) st.push(stat(L.students, 'students registered'));
  const nSch = open.filter(o => o.type === 'Scholarship' || o.type === 'Internship').length; if (nSch) st.push(stat(nSch, 'scholarships and internships'));
  const nFull = open.filter(o => o.funding === 'full').length; if (nFull) st.push(stat(nFull, 'fully funded'));
  const nCty = new Set(open.flatMap(o => o.countries)).size; if (nCty) st.push(stat(nCty, 'host countries'));
  if (L.sessions) st.push(stat(L.sessions, 'sessions completed'));
  if (U.seminarsHeld() > 0) st.push(stat(U.seminarsHeld(), 'free seminars held'));
  if (C.yearsExperience) st.push(`<div class="stat"><b>${esc(C.yearsExperience)}+</b><span>years of experience</span></div>`);
  $('#stats').innerHTML = st.slice(0, 5).join('');

  globe(U, open);

  // ---------- departures board: what closes next ----------
  const t0 = new Date().toISOString().slice(0, 10), dl = o => Math.round((Date.parse(o.closes) - Date.parse(t0)) / 864e5), mon = new Date().getMonth(), monN = new Date().toLocaleDateString('en-GB', { month: 'short' });
  let soon = open.filter(o => o.closes && dl(o) >= 0 && dl(o) <= 60).sort((a, b) => dl(a) - dl(b));
  if (soon.length < 7) soon = soon.concat(open.filter(o => !soon.includes(o) && o.months.includes(mon) && !o.closes).sort((a, b) => (b.funding === 'full') - (a.funding === 'full') || b.featured - a.featured)).slice(0, 7);
  $('#depS').hidden = !soon.length;
  $('#recent').innerHTML = soon.slice(0, 7).map(o => { const n = o.closes ? dl(o) : -1, one = o.countries.length === 1;
    return `<li><a class="dg" href="${U.oppUrl(o.id)}"><span class="dd${n < 2 ? ' now' : ''}">${n > 1 ? `<b>${n}</b> days` : `<b>${n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + monN}</b>`}</span><span class="dn"><b>${esc(o.name)}</b><small>${esc(o.sponsor.split(' — ')[0])}</small></span><span class="dw">${o.countries.slice(0, one ? 1 : 3).map(U.flag).join('')}<span>${esc(one ? o.countries[0] : o.countries.length ? o.countries.length + ' countries' : 'Several countries')}</span></span><span class="dv">${esc(o.levels.map(l => U.LV[l] || l).join(', '))}</span><span class="df tag ${U.fund(o)[1] === 'ok' ? 'ok' : ''}">${U.fund(o)[0]}</span></a></li>`; }).join('');

  // ---------- continents ----------
  $('#tiles').innerHTML = REGIONS.map(r => { const l = open.filter(o => o.regions.includes(r[0])), n = {}; l.forEach(o => o.countries.forEach(c => { if (U.regionOf(c) === r[0]) n[c] = (n[c] || 0) + 1; }));
    const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 4);
    return `<a class="tile" href="scholarships.html?region=${encodeURIComponent(r[0])}"><h3>${esc(r[0])}</h3><p>${l.length} to explore</p><span class="fls">${top.map(U.flag).join('')}</span><svg viewBox="0 0 200 160" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><use href="assets/continents.svg#${r[0].toLowerCase().replace(/[^a-z]+/g, '-')}"/></svg></a>`; }).join('');

  // ---------- pilots: real people, real faces ----------
  const ps = D.experts.slice().sort((a, b) => (b.fromDb ? 1 : 0) - (a.fromDb ? 1 : 0) || (b.ver ? 1 : 0) - (a.ver ? 1 : 0) || (b.feat ? 1 : 0) - (a.feat ? 1 : 0) || (/\.png$/i.test(a.photo) ? 1 : 0) - (/\.png$/i.test(b.photo) ? 1 : 0)).slice(0, 4);
  $('#pilS').hidden = !ps.length;
  $('#pil').innerHTML = ps.map(e => `<a class="hpc" href="pilots.html?pilot=${esc(e.id)}"><span class="ph">${U.photoHTML(e)}</span><b>${esc(e.name)}</b><span>${esc(e.tagline && e.tagline.length < 80 ? e.tagline : e.role)}</span>${e.studied.length ? `<span class="rt2" role="img" aria-label="Studied in ${esc(e.studied.join(', '))}">${e.studied.slice(0, 5).map(U.flag).join('<i></i>')}</span>` : ''}</a>`).join('');

  const up = D.seminars.filter(x => x.up)[0], past = D.seminars.filter(x => !x.up && x.rec)[0];
  // The seminar block only appears when a seminar is announced (or there is a recording to watch).
  $('#semS').hidden = !(up || past);
  if (up) { $('#semT').textContent = 'Join our next seminar'; $('#semP').textContent = 'Reserve your seat for our next seminar on scholarships, applications and studying abroad.'; }
  $('#semh').innerHTML = up ? U.semCard(up) : past ? U.semCard(past) : '';
  $('#revL').innerHTML = D.reviews.length ? D.reviews.slice(0, 12).map(U.reviewCard).join('') : '<div class="box c" style="grid-column:1/-1"><h3>Studied with us? Tell the next student how it went.</h3><p class="mute">Reviews are checked by our team before they are published.</p><a class="btn" href="reviews.html#rf">Write a review</a></div>'; U.car($('#revL'));
  // deadlines already have the board above, so this row is for stories, tips and announcements
  const nw = D.news.filter(n => !n.auto).sort((a, b) => (b.feat ? 1 : 0) - (a.feat ? 1 : 0) || b.pin - a.pin || String(b.date).localeCompare(String(a.date))).slice(0, 3); $('#newsS').hidden = !nw.length; $('#newsL').innerHTML = nw.map(U.newsCard).join('');
});

/* ---------- the globe ----------
 * The country buttons and the card work for everybody. The moving 3D globe is added on top only when the device can run it easily:
 * after the page is ready, not in data-saving mode, not on very weak phones. Otherwise the still picture stays. */
function globe(U, open) {
  const { $, $$, esc } = U, n = {}, full = {}; open.forEach(o => o.countries.forEach(c => { n[c] = (n[c] || 0) + 1; if (o.funding === 'full') full[c] = (full[c] || 0) + 1; }));
  const top = Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)).slice(0, 8), still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!top.length) return;
  const TZ = { 'Asia/Karachi': 'Pakistan', 'Asia/Kolkata': 'India', 'Asia/Calcutta': 'India', 'Asia/Kathmandu': 'Nepal', 'Asia/Katmandu': 'Nepal', 'Asia/Colombo': 'Sri Lanka', 'Asia/Jakarta': 'Indonesia', 'Asia/Manila': 'Philippines', 'Asia/Ho_Chi_Minh': 'Vietnam', 'Asia/Saigon': 'Vietnam', 'Africa/Lagos': 'Nigeria', 'Africa/Accra': 'Ghana', 'Africa/Nairobi': 'Kenya', 'Africa/Cairo': 'Egypt', 'Africa/Addis_Ababa': 'Ethiopia', 'Africa/Kampala': 'Uganda', 'Africa/Johannesburg': 'South Africa', 'Africa/Casablanca': 'Morocco' };
  let home = 'Bangladesh'; try { home = TZ[Intl.DateTimeFormat().resolvedOptions().timeZone] || home; } catch (e) { }
  $('#gd').innerHTML = top.map(c => `<li><button type="button" data-c="${esc(c)}" aria-pressed="false">${U.flag(c)}${esc(c)} <i>${n[c]}</i></button></li>`).join('');
  const show = (c, byUser) => {
    gSel = c; $$('#gd button').forEach(b => { const on = b.dataset.c === c; b.setAttribute('aria-pressed', on); if (on && b.parentNode.parentNode.scrollWidth > b.parentNode.parentNode.clientWidth) b.parentNode.parentNode.scrollTo({ left: b.parentNode.offsetLeft - 60, behavior: still ? 'auto' : 'smooth' }); });
    const k = n[c] || 0, f = full[c] || 0; $('#gct').innerHTML = `${U.flag(c)}<span>${esc(c)}</span>`;
    $('#gcp').innerHTML = k ? `<b>${k}</b> ${k === 1 ? 'opportunity' : 'opportunities'}${f ? `, <b>${f}</b> fully funded` : ''}` : 'Nothing listed here yet. Our pilots can still help you apply.';
    const a = $('#gcl'); a.href = k ? 'scholarships.html?country=' + encodeURIComponent(c) : 'pilots.html'; a.textContent = k ? (k === 1 ? 'See it' : 'See all ' + k) : 'Ask a pilot';
    $('#gcard').setAttribute('aria-live', byUser ? 'polite' : 'off'); if (G3) G3.select(c, home);
  };
  let i = Math.max(0, top.indexOf(gSel)), timer = 0, seen = false, off = still; const pl = $('#gpl');
  const next = () => { i = (i + 1) % top.length; show(top[i]); }, tick = () => { clearInterval(timer); timer = 0; if (!off && seen && G3 && !document.hidden) timer = setInterval(next, 5600); };
  const halt = v => { off = v; pl.setAttribute('aria-pressed', v); pl.setAttribute('aria-label', v ? 'Play the tour' : 'Pause the tour'); tick(); };
  if (gStop) gStop(); gStop = () => clearInterval(timer);
  $('#gd').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { halt(true); i = top.indexOf(b.dataset.c); show(b.dataset.c, true); } };
  pl.onclick = () => { halt(!off); if (!off) next(); };
  show(top[i]); globe.pick = c => { halt(true); show(c, true); }; globe.halt = () => halt(true); globe.seen = v => { seen = v; if (G3) G3.play(v && !document.hidden); tick(); };
  if (G3) { G3.counts(n); globe.seen(true); pl.hidden = still; return; }
  if (gBusy) { globe.n = n; return; } gBusy = true; globe.n = n;
  const box = $('#globe'), nc = navigator.connection || {}, force = /[?&]globe=1/.test(location.search); if (!force && (nc.saveData || /2g/.test(nc.effectiveType || '') || (navigator.deviceMemory || 4) < 2)) return;
  const start = () => {
    const v = /\?v=[0-9a-f]+/.exec(($('script[src*="pg-index"]') || {}).src || ''), sc = document.createElement('script'); sc.src = 'assets/globe.js' + (v ? v[0] : '');
    const world = fetch('assets/world.json').then(r => r.json()); const earth = new Image(); earth.src = 'images/earth.webp'; sc.onload = async () => {
      try {
        const w = await world; await earth.decode(); const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); box.appendChild(cv);
        G3 = UPGlobe.mount(cv, { world: w, earth, counts: globe.n, small: innerWidth < 760, still, force, start: [55, 26], pick: c => globe.pick(c), touched: () => globe.halt(), lost: () => { G3 = null; box.classList.remove('on'); cv.remove(); } });
        if (!G3) { cv.remove(); return; }
        pl.hidden = still; G3.select(gSel, home); G3.play(true); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('on')));
        new IntersectionObserver(es => globe.seen(es[0].isIntersecting), { rootMargin: '80px' }).observe(box); document.addEventListener('visibilitychange', () => globe.seen(!document.hidden));
      } catch (e) { G3 = null; box.classList.remove('on'); const c = box.querySelector('canvas'); if (c) c.remove(); }
    }; document.head.appendChild(sc);
  };
  const io = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; io.disconnect(); const go = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 600)); if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); }); io.observe(box);
}

/* "New today": the UniPilot bot finds new scholarships, PhD, RA/TA and postdoc positions every day. The workflow daily-opportunities.yml
 * copies its list to data/daily-opportunities.json; this shows it, newest day first. If the file is missing the section stays hidden. */
(function () {
  const TYPES = { scholarship: 'Scholarship', masters: "Funded master's", phd: 'PhD', ra_ta: 'RA, TA or GA', postdoc: 'Postdoc or researcher', fellowship: 'Fellowship', other: 'Other' };
  const CONT = { europe: 'Europe', north_america: 'North America', asia: 'Asia', middle_east: 'Middle East', oceania: 'Oceania', africa: 'Africa', latin_america: 'Latin America', global: 'Several countries or online' };
  const esc = UP.esc, HAVE = new Set(Object.values(UP.FLAGS || {}));
  const flag = o => { const c = String(o.cc || '').toLowerCase(); return HAVE.has(c) ? `<img class="fl" src="images/flags/${c}.svg" alt="" width="28" height="21" loading="lazy" data-err="rm">` : '<span class="nofl"></span>'; };
  const fmt = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const row = o => `<a href="${esc(o.u)}" target="_blank" rel="noopener nofollow">${flag(o)}<span><b>${esc(o.t)}</b><small>${esc([TYPES[o.ty] || TYPES.other, o.o, o.c || (o.cc === 'EU' ? 'Europe' : '')].filter(Boolean).join(', '))}${o.dl ? `. Deadline ${esc(fmt(o.dl))}` : ''}${o.li ? ". From a professor's LinkedIn post" : `. Source: ${esc(host(o.u))}`}</small></span><span class="tags">${o.ff ? '<span class="tag ok">Fully funded</span>' : ''}</span></a>`;
  function build(data) {
    const days = (data && data.days || []).filter(d => d.items && d.items.length), sec = document.getElementById('dailyS'); if (!days.length || !sec) return; sec.hidden = false;
    let di = 0, ty = '', ct = '', all = false; const q = s => sec.querySelector(s);
    function draw() {
      const day = days[di], list = day.items.filter(o => (!ty || o.ty === ty) && (!ct || (o.ct || 'global') === ct)), n = {}, m = {}; day.items.forEach(o => { n[o.ty] = (n[o.ty] || 0) + 1; const k = o.ct || 'global'; m[k] = (m[k] || 0) + 1; });
      q('#dtitle').textContent = di === 0 ? 'New today' : 'New on ' + fmt(day.date); q('#dsum').textContent = `${day.items.length} positions and scholarships found on ${fmt(day.date)}.`;
      q('#dfil').innerHTML = `<button type="button" class="chip${ty ? '' : ' on'}" data-t="" aria-pressed="${!ty}">All <i>${day.items.length}</i></button>` + Object.keys(TYPES).filter(k => n[k]).map(k => `<button type="button" class="chip${ty === k ? ' on' : ''}" data-t="${k}" aria-pressed="${ty === k}">${TYPES[k]} <i>${n[k]}</i></button>`).join('')
        + `<label class="dday"><select id="dct" aria-label="Continent"><option value="">All continents</option>${Object.keys(CONT).filter(k => m[k]).map(k => `<option value="${k}"${ct === k ? ' selected' : ''}>${CONT[k]} (${m[k]})</option>`).join('')}</select>${days.length > 1 ? `<select id="dsel" aria-label="Day">${days.map((d, i) => `<option value="${i}"${i === di ? ' selected' : ''}>${esc(fmt(d.date))}</option>`).join('')}</select>` : ''}</label>`;
      const max = innerWidth < 700 ? 5 : 8; q('#dbody').innerHTML = list.length ? list.slice(0, all ? 200 : max).map(row).join('') : '<p class="mute" style="padding:18px 0">Nothing of this kind on this day. Try another day or continent.</p>';
      const mo = q('#dmore'); mo.hidden = all || list.length <= max; mo.textContent = 'Show ' + (list.length - max) + ' more'; mo.onclick = () => { all = true; draw(); };
      sec.querySelectorAll('.chip').forEach(b => { b.onclick = () => { ty = b.dataset.t; all = false; draw(); }; }); q('#dct').onchange = e => { ct = e.target.value; all = false; draw(); };
      const s = q('#dsel'); if (s) s.onchange = () => { di = +s.value; ty = ct = ''; all = false; draw(); };
    }
    draw();
  }
  fetch('data/daily-opportunities.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(build).catch(() => { });
})();
