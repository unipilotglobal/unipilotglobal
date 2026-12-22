/* Home page. Every number, deadline, pilot and country here comes from your own lists (content.xlsx, the database, the daily list). */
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

  $('#svcs').innerHTML = C.services.slice(0, 4).map((v, i) => `<div><img class="p3d" src="images/3d/${['letter', 'books', 'diploma', 'cap'][i]}.webp" alt="" loading="lazy"><h3>${esc(v.name)}</h3><p>${esc(v.desc)}</p></div>`).join('');
  // the 'Find my match' button waits until the search bar (which does the same job) has scrolled away
  if (!UP._hero) { UP._hero = new IntersectionObserver(es => document.body.classList.toggle('athero', es[0].isIntersecting || es[0].boundingClientRect.top > 0)); UP._hero.observe($('#fform')); }
  if (U.fresh === false) {      // first visit, content still on its way: calm placeholders instead of old numbers
    $('#gd').innerHTML = '<li class="sk1"></li>'.repeat(6); $('#depS').hidden = false; $('#recent').innerHTML = '<li class="sk1"></li>'.repeat(innerWidth < 700 ? 5 : 7); return;
  }

  // ---------- numbers: only real ones ----------
  const L = U.liveStats(), sf = U.students(), st = [], open = D.opps.filter(o => !o.closed), stat = (n, label, href, plus) => `<li><${href ? `a href="${href}"` : 'div'} class="num"><b>${U.fmtN(n)}${plus ? '+' : ''}</b><span>${label}</span></${href ? 'a' : 'div'}></li>`;
  const nSch = open.filter(o => o.type === 'Scholarship' || o.type === 'Internship').length; if (nSch) st.push(stat(nSch, 'scholarships and internships to explore', 'scholarships.html'));
  const nFull = open.filter(o => o.funding === 'full').length; if (nFull) st.push(stat(nFull, 'fully funded', 'scholarships.html?funding=full'));
  const nCty = new Set(open.flatMap(o => o.countries)).size; if (nCty) st.push(stat(nCty, 'host countries', '#contS'));
  if (sf.n) st.push(stat(sf.n, 'students guided', '', sf.plus)); else if (L.students) st.push(stat(L.students, 'students joined'));
  if (L.sessions) st.push(stat(L.sessions, 'sessions completed'));
  if (U.seminarsHeld() > 0) st.push(stat(U.seminarsHeld(), 'free seminars held', 'materials.html#seminars'));
  if (C.yearsExperience) st.push(`<li><div class="num"><b>${esc(C.yearsExperience)}+</b><span>years of experience</span></div></li>`);
  $('#stats').innerHTML = st.slice(0, 5).join(''); $('#stats').dataset.cells = Math.min(5, st.length);

  // ---------- the countries with the most listings ----------
  const cn = {}; open.forEach(o => o.countries.forEach(c => { cn[c] = (cn[c] || 0) + 1; }));
  $('#gd').innerHTML = Object.keys(cn).sort((a, b) => cn[b] - cn[a] || a.localeCompare(b)).slice(0, 8).map(c => `<li><a href="scholarships.html?country=${encodeURIComponent(c)}">${U.flag(c)}${esc(c)} <i>${cn[c]}</i></a></li>`).join('');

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

  // ---------- pilots: a smart slider. Choose what you need, and only the pilots who can help stay in it. ----------
  UP._pil && UP._pil.stop();
  UP._pil = (function () {
    const NEED = [['Scholarships', /search|shortlist/i], ['SOP or letter', /sop|statement|motivation/i], ['CV review', /\bcv\b/i], ['PhD proposal', /proposal|supervisor/i], ['Interview', /interview/i], ['Visa', /visa/i], ['IELTS or TOEFL', /ielts|toefl/i], ['Life abroad', /abroad|housing/i]];
    // A pilot you approve appears here by itself. New ones lead for 30 days, then verified pilots, then real photos, then drawn portraits.
    const isNew = e => e.vat && Date.now() - Date.parse(e.vat) < 30 * 864e5;
    const ALL = D.experts.slice().sort((a, b) => (isNew(b) ? 1 : 0) - (isNew(a) ? 1 : 0) || (b.ver ? 1 : 0) - (a.ver ? 1 : 0) || (b.feat ? 1 : 0) - (a.feat ? 1 : 0) || (/\.png$/i.test(a.photo) || !a.photo ? 1 : 0) - (/\.png$/i.test(b.photo) || !b.photo ? 1 : 0));
    const sec = $('#pilS'), tr = $('#pil'), fc = $('#pface'), ch = $('#pneed'), pz = $('#ppz'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, T = 6000;
    sec.hidden = !ALL.length; if (!ALL.length) return { stop() { } };
    const ac = new AbortController(), sg = { signal: ac.signal }; let list = ALL, cur = 0, need = UP._need || 0, on = !calm && !UP._pilOff, seen = false, hold = false, tm = 0, raf = 0, io = null;
    const cards = () => Array.from(tr.children), first = n => { const w = String(n).split(' '); return /^(md\.?|muhammad|mohammad)$/i.test(w[0]) && w[1] ? w[1] : w[0]; }, short = h => String(h).replace(/ and shortlist$/i, '').replace(/^Research proposal and supervisor emails$/i, 'Research proposal');
    const slide = (e, i) => { const re = need ? NEED[need - 1][1] : null, hs = e.helps.slice().sort((a, b) => re ? (re.test(b) ? 1 : 0) - (re.test(a) ? 1 : 0) : 0).slice(0, 3);
      return `<li class="sl-s" aria-label="${i + 1} of ${list.length}: ${esc(e.name)}"><article class="sl-c"><span class="sl-p">${U.photoHTML(e)}</span><div class="sl-t"><h3${e.name.length > 19 ? ' class="sl-long"' : ''}>${esc(e.name)}${U.vfHTML(e)}${isNew(e) ? ' <i class="sl-new">New</i>' : ''}</h3><p class="sl-r"><b title="${esc(e.role)}">${esc(e.role)}</b>${e.loc ? ` <span>Lives in ${esc(e.loc.replace(/\.$/, ''))}</span>` : ''}${e.langs.length ? ` <span>Speaks ${esc(U.langs(e).slice(0, 3).join(', '))}</span>` : ''}</p>${e.fromDb && (e.nrev > 0 || e.from || e.free) ? U.metaHTML(e).replace('<span class="nw">New</span>', '') : ''}
        <dl>${e.tags.length ? `<div><dt class="vh">Scholarships</dt><dd class="sl-w">${e.tags.slice(0, 2).map(t => `<b>${esc(t.replace(/Marie Sk[lł]odowska-Curie Actions \(MSCA\)/i, 'Marie Curie (MSCA)').replace(/^(Erasmus Mundus)( Joint Masters?( Degree)?| Scholarship)$/i, '$1'))}</b>`).join('')}</dd></div>` : ''}${e.studied.length ? `<div><dt class="vh">Studied in</dt><dd class="sl-f">${e.studied.slice(0, 4).map(c => `<span>${U.flag(c)}${esc(c)}</span>`).join('')}</dd></div>` : ''}${hs.length ? `<div class="sl-h0"><dt>Helps with</dt><dd class="sl-h">${hs.map(h => `<span${re && re.test(h) ? ' class="hit"' : ''}>${esc(short(h))}</span>`).join('')}</dd></div>` : ''}</dl>
        <a class="btn" href="pilots.html?pilot=${esc(e.id)}">Meet ${esc(first(e.name))}</a></div></article></li>`; };
    // the turn and the size of every card follow the scroll position, so it reacts to a finger as well as to the buttons
    const paint = () => { raf = 0; const c = tr.scrollLeft + tr.clientWidth / 2; let best = 0, bd = 1e9; cards().forEach((li, i) => { const d = (li.offsetLeft + li.offsetWidth / 2 - c) / li.offsetWidth, a = Math.abs(d); if (a < bd) { bd = a; best = i; } if (a < 3) { li.style.setProperty('--d', Math.max(-1, Math.min(1, d)).toFixed(3)); li.style.setProperty('--a', Math.min(1, a).toFixed(3)); } });
      if (best !== cur) { cur = best; mark(); arm(); } };
    const mark = () => { cards().forEach((li, i) => li.classList.toggle('on', i === cur)); Array.from(fc.children).forEach((b, i) => { b.classList.toggle('on', i === cur); if (i === cur) { b.setAttribute('aria-current', 'true'); const l = b.offsetLeft - fc.clientWidth / 2 + 30; fc.scrollTo({ left: l, behavior: calm ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); }); };
    const go = (i, jump) => { const li = cards()[(i + list.length) % list.length]; if (li) tr.scrollTo({ left: li.offsetLeft - (tr.clientWidth - li.offsetWidth) / 2, behavior: jump || calm ? 'auto' : 'smooth' }); };
    const arm = () => { clearTimeout(tm); const run = on && seen && !hold && !document.hidden && list.length > 1; fc.classList.toggle('run', run); if (run) tm = setTimeout(() => go(cur + 1), T); };
    const auto = v => { on = v; UP._pilOff = !v; pz.setAttribute('aria-label', v ? 'Pause the slider' : 'Play the slider'); pz.classList.toggle('off', !v); arm(); };
    const draw = () => { list = need ? ALL.filter(e => e.helps.some(h => NEED[need - 1][1].test(h))) : ALL; cur = 0; tr.innerHTML = list.map(slide).join('');
      fc.innerHTML = list.map((e, i) => `<button type="button" data-i="${i}" aria-label="Show ${esc(e.name)}">${U.photoHTML(e).replace(/alt="[^"]*"/, 'alt=""')}<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/></svg></button>`).join('');
      ch.innerHTML = `<button type="button" class="chip${need ? '' : ' on'}" data-need="0" aria-pressed="${!need}">All pilots <i>${ALL.length}</i></button>` + NEED.map((n, k) => [n, k, ALL.filter(e => e.helps.some(h => n[1].test(h))).length]).filter(x => x[2]).map(([n, k, c]) => `<button type="button" class="chip${need === k + 1 ? ' on' : ''}" data-need="${k + 1}" aria-pressed="${need === k + 1}">${n[0]} <i>${c}</i></button>`).join('');
      go(0, true); paint(); mark(); arm(); };
    ch.onclick = e => { const b = e.target.closest('[data-need]'); if (!b) return; need = UP._need = +b.dataset.need; draw(); const f = ch.querySelector(`[data-need="${need}"]`); f && f.focus({ preventScroll: true }); $('#plive').textContent = list.length + (list.length === 1 ? ' pilot' : ' pilots') + ' can help with this.'; };
    fc.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { auto(false); go(+b.dataset.i); } };
    $('#pprev').onclick = () => { auto(false); go(cur - 1); }; $('#pnext').onclick = () => { auto(false); go(cur + 1); }; pz.onclick = () => auto(!on);
    tr.onscroll = () => { if (!raf) raf = requestAnimationFrame(paint); }; tr.addEventListener('touchstart', () => on && auto(false), { passive: true, signal: ac.signal });
    tr.onclick = e => { const li = e.target.closest('.sl-s'), i = cards().indexOf(li); if (i >= 0 && i !== cur) { e.preventDefault(); auto(false); go(i); } };      // a card at the side comes to the middle first
    tr.onkeydown = e => { if (e.target === tr && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); auto(false); go(cur + (e.key === 'ArrowRight' ? 1 : -1)); } };
    sec.onmouseenter = () => { hold = true; arm(); }; sec.onmouseleave = () => { hold = false; arm(); }; sec.addEventListener('focusin', () => { hold = true; arm(); }, sg); sec.addEventListener('focusout', () => { hold = false; arm(); }, sg);
    io = new IntersectionObserver(es => { seen = es[0].isIntersecting; arm(); }, { threshold: .35 }); io.observe(tr);
    const rs = () => { go(cur, true); paint(); }, vis = () => arm(); addEventListener('resize', rs, sg); document.addEventListener('visibilitychange', vis, sg);
    draw(); auto(on); return { stop() { clearTimeout(tm); io.disconnect(); ac.abort(); } };
  })();

  const up = D.seminars.filter(x => x.up)[0], past = D.seminars.filter(x => !x.up && x.rec)[0];
  // The seminar block only appears when a seminar is announced (or there is a recording to watch).
  $('#semS').hidden = !(up || past);
  if (up) { $('#semT').textContent = 'Join our next seminar'; $('#semP').textContent = 'Reserve your seat for our next seminar on scholarships, applications and studying abroad.'; }
  $('#semh').innerHTML = up ? U.semCard(up) : past ? U.semCard(past) : '';
  $('#revL').innerHTML = D.reviews.length ? D.reviews.slice(0, 12).map(U.reviewCard).join('') : '<div class="box c" style="grid-column:1/-1"><h3>Studied with us? Tell the next student how it went.</h3><p class="mute">Reviews are checked by our team before they are published.</p><a class="btn" href="reviews.html#rf">Write a review</a></div>'; U.car($('#revL'));
  // deadlines already have the board above, so this row is for stories, tips and announcements
  const nw = D.news.filter(n => !n.auto).sort((a, b) => (b.feat ? 1 : 0) - (a.feat ? 1 : 0) || b.pin - a.pin || String(b.date).localeCompare(String(a.date))).slice(0, 3); $('#newsS').hidden = !nw.length; $('#newsL').innerHTML = nw.map(U.newsCard).join('');
});

/* "New today": the UniPilot bot finds new scholarships, PhD, RA/TA and postdoc positions every day. The workflow daily-opportunities.yml
 * copies its list to data/daily-opportunities.json; this shows it, newest day first. If the file is missing the section stays hidden. */
(function () {
  const TYPES = { scholarship: 'Scholarship', masters: "Funded master's", phd: 'PhD', ra_ta: 'RA, TA or GA', postdoc: 'Postdoc or researcher', fellowship: 'Fellowship', other: 'Other' };
  const CONT = { europe: 'Europe', north_america: 'North America', asia: 'Asia', middle_east: 'Middle East', oceania: 'Oceania', africa: 'Africa', latin_america: 'Latin America', global: 'Several countries or online' };
  const esc = UP.esc, HAVE = new Set(Object.values(UP.FLAGS || {}));
  const flag = o => { const c = String(o.cc || '').toLowerCase(); return HAVE.has(c) ? `<img class="fl" src="images/flags/${c}.svg" alt="" width="28" height="21" loading="lazy" data-err="rm">` : ''; };
  const fmt = (d, f) => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', f); } catch (e) { return d; } };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const cap = o => o.o || (o.li ? "Professor's LinkedIn post" : host(o.u)), place = o => o.c || (o.cc === 'EU' ? 'Europe' : '');
  const row = o => `<li><a href="${esc(o.u)}" target="_blank" rel="noopener nofollow"><span class="dy-top"><i>${TYPES[o.ty] || TYPES.other}</i>${o.ff ? '<span class="tag ok">Fully funded</span>' : ''}${o.dl ? `<span class="tag hot">Closes ${esc(fmt(o.dl, { day: 'numeric', month: 'short' }))}</span>` : ''}</span><b>${esc(o.t)}</b><small>${place(o) ? flag(o) : ''}<span>${esc([cap(o), place(o)].filter(Boolean).join(', '))}</span></small></a></li>`;
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function build(data) {
    const days = (data && data.days || []).filter(d => d.items && d.items.length).slice(0, 7), sec = document.getElementById('dailyS'); if (!days.length || !sec) return; sec.hidden = false;
    let di = 0, ty = '', ct = '', all = false; const q = s => sec.querySelector(s), today = iso(new Date()), yest = iso(new Date(Date.now() - 864e5)), nm = (d, full) => d === today ? 'Today' : d === yest ? 'Yesterday' : fmt(d, { weekday: full ? 'long' : 'short' });
    // the link at the top of the page
    const pill = document.getElementById('dpill'); if (pill) pill.innerHTML = `<b>${days[0].items.length} new</b> ${days[0].date === today ? 'opportunities today' : days[0].date === yest ? 'opportunities yesterday' : 'opportunities on ' + esc(fmt(days[0].date, { day: 'numeric', month: 'short' }))}`;
    function draw() {
      const day = days[di], hit = (o, t) => !t || (t === 'ff' ? o.ff : o.ty === t), inC = day.items.filter(o => !ct || (o.ct || 'global') === ct), list = inC.filter(o => hit(o, ty)).sort((a, b) => (b.ff ? 1 : 0) - (a.ff ? 1 : 0) || (b.dl ? 1 : 0) - (a.dl ? 1 : 0) || (b.o ? 1 : 0) - (a.o ? 1 : 0)), n = { ff: inC.filter(o => o.ff).length }, m = {};
      inC.forEach(o => { n[o.ty] = (n[o.ty] || 0) + 1; }); day.items.forEach(o => { const k = o.ct || 'global'; m[k] = (m[k] || 0) + 1; });
      q('#dtitle').textContent = day.date === today ? "Today's new opportunities" : di === 0 ? 'Newest opportunities' : 'New on ' + fmt(day.date, { weekday: 'long', day: 'numeric', month: 'long' });
      q('#dleaf').innerHTML = `<span>${esc(fmt(day.date, { month: 'long' }))}</span><b>${+day.date.slice(8)}</b><span>${esc(fmt(day.date, { weekday: 'long' }))}</span>`;
      q('#dcount').innerHTML = `<b>${day.items.length}</b> new${day.items.some(o => o.ff) ? `, <b>${day.items.filter(o => o.ff).length}</b> fully funded` : ''}`;
      q('#ddays').innerHTML = days.map((d, i) => `<button type="button" data-d="${i}" class="${i === di ? 'on' : ''}" aria-pressed="${i === di}"><span>${esc(nm(d.date))}</span><b>${esc(fmt(d.date, { day: 'numeric', month: 'short' }))}</b><i>${d.items.length} new</i></button>`).join('');
      const chip = (k, l, c) => `<button type="button" class="chip${ty === k ? ' on' : ''}" data-t="${k}" aria-pressed="${ty === k}">${l} <i>${c}</i></button>`;
      q('#dfil').innerHTML = chip('', 'All', inC.length) + (n.ff ? chip('ff', 'Fully funded', n.ff) : '') + Object.keys(TYPES).filter(k => n[k]).map(k => chip(k, TYPES[k], n[k])).join('') + `<select id="dct" aria-label="Continent"><option value="">All continents</option>${Object.keys(CONT).filter(k => m[k]).map(k => `<option value="${k}"${ct === k ? ' selected' : ''}>${CONT[k]} (${m[k]})</option>`).join('')}</select>`;
      const max = innerWidth < 700 ? 4 : 6; q('#dbody').innerHTML = list.length ? list.slice(0, all ? 200 : max).map(row).join('') : '<li class="mute">Nothing of this kind on this day. Try another day or continent.</li>';
      const mo = q('#dmore'); mo.hidden = all || list.length <= max; mo.textContent = `Show all ${list.length}`; mo.onclick = () => { all = true; draw(); const f = q('#dbody').children[max]; f && f.querySelector('a') && f.querySelector('a').focus({ preventScroll: true }); };
      q('#ddays').querySelectorAll('button').forEach(b => { b.onclick = () => { di = +b.dataset.d; ty = ct = ''; all = false; draw(); q(`#ddays [data-d="${di}"]`).focus({ preventScroll: true }); }; });
      q('#dfil').querySelectorAll('.chip').forEach(b => { b.onclick = () => { const x = q('#dfil').scrollLeft; ty = b.dataset.t; all = false; draw(); q('#dfil').scrollLeft = x; q(`#dfil [data-t="${ty}"]`).focus({ preventScroll: true }); }; }); q('#dct').onchange = e => { ct = e.target.value; ty = ''; all = false; draw(); };
    }
    draw();
    const sh = q('#dshare'), url = 'https://unipilotglobal.com/index.html#dailyS'; sh.onclick = async () => { const text = `${days[0].items.length} new scholarships, PhD and research positions on UniPilot Global`; try { if (navigator.share) return await navigator.share({ title: 'New opportunities', text, url }); await navigator.clipboard.writeText(text + ': ' + url); sh.textContent = 'Link copied'; } catch (e) { } };
    // opened from a shared link: stay on the list while the rest of the page is still filling in, until the visitor moves
    if (location.hash === '#dailyS') { let mine = true; ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(k => addEventListener(k, () => { mine = false; }, { once: true, passive: true })); [60, 500, 1200, 2200, 3200].forEach(t => setTimeout(() => mine && sec.scrollIntoView({ behavior: 'instant' }), t)); }
  }
  fetch('data/daily-opportunities.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(build).catch(() => { });
})();
