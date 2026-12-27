'use strict';
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LANG = window.pickLang(), T = window.I18N[LANG], SFX = LANG === 'ru' ? '' : '.' + LANG;
const KEY = LANG === 'ru' ? 'hk-plan-v1' : 'hk-plan-v1-' + LANG, TODO_KEY = 'hk-todo-v1';
const W_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const W_LOC = T.wd;
// ---------- static text & language switcher ----------
window.applyStatic();
document.querySelectorAll('[data-lang]').forEach(b => {
  b.addEventListener('click', () => {
    if (b.dataset.lang === LANG) return;
    try { localStorage.setItem('hk-lang', b.dataset.lang); } catch {}
    const u = new URL(location.href); u.searchParams.set('lang', b.dataset.lang); location.href = u.toString();
  });
});
let P = Object.create(null), BASE = null, INFO = null, plan = null, cur = 'all', editing = false, hl = null;

// ---------- storage & sharing ----------
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k){ try { localStorage.removeItem(k); } catch {} }
};
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
async function pack(obj){
  const data = new TextEncoder().encode(JSON.stringify(obj));
  if (!('CompressionStream' in window)) return 'j' + b64u(data);
  const buf = await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  return 'z' + b64u(buf);
}
async function unpack(s){
  const kind = s[0], bytes = unb64u(s.slice(1));
  if (kind === 'j') return JSON.parse(new TextDecoder().decode(bytes));
  const txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  return JSON.parse(txt);
}
const slimDay = d => d.items.map(i => [i.t, i.pid || '', i.txt || '']);
// only the days that differ from the published plan, so untouched days always show current data
const slim = p => p.days.map(d => [d.id, slimDay(d)]).filter(([id, it]) => { const b = BASE.days.find(x => x.id === id); return !b || JSON.stringify(slimDay(b)) !== JSON.stringify(it); });
const str = v => typeof v === 'string' ? v.slice(0, 2000) : '';
function unslim(arr){
  const out = structuredClone(BASE);
  if (!Array.isArray(arr)) throw new Error('bad plan');
  for (const row of arr){
    if (!Array.isArray(row) || !Array.isArray(row[1])) continue;
    const d = out.days.find(x => x.id === row[0]); if (!d) continue;
    d.items = row[1].map(r => Array.isArray(r) ? {t: str(r[0]), pid: Object.hasOwn(P, r[1]) ? r[1] : '', txt: str(r[2])} : null).filter(i => i && (i.pid || i.txt));
  }
  return out;
}
const same = (a,b) => slim(a).length === 0 && slim(b).length === 0;
function save(){
  if (!slim(plan).length) store.del(KEY); else store.set(KEY, {base: BASE.version, days: slim(plan)});
  banner();
}

// ---------- helpers ----------
const col = c => c === 'sz' ? 'var(--sz)' : 'var(--hk)';
const ink = c => c === 'sz' ? 'var(--sz-ink)' : 'var(--hk-ink)';
const day = id => plan.days.find(d => d.id === id);
const short = p => p.short || p.n;
function photo(p, i = 0, big = false){ const ph = p.photos?.[i]; return ph ? (big ? ph.f : ph.t) : ''; }
function dayOfPlace(pid){ return plan.days.find(d => d.items.some(i => i.pid === pid) || d.food.includes(pid)); }
const c24 = (h, m, a) => String(+h % 12 + (a === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + (m || '00');
const to24 = s => s.replace(/(\d{1,2})(?::(\d\d))?(?:\s*(AM|PM))?\s*–\s*(\d{1,2})(?::(\d\d))?\s*(AM|PM)/g, (_, h1, m1, a1, h2, m2, a2) => c24(h1, m1, a1 || a2) + '–' + c24(h2, m2, a2))
  .replace(/(\d{1,2})(?::(\d\d))?\s*(AM|PM)/g, (_, h, m, a) => c24(h, m, a)).replace('Open 24 hours', T.h24).replace('Closed', T.closed);
function hoursFor(p, d){
  if (!p.hours?.length) return '';
  if (!d) return '';
  const wd = W_EN[new Date(d.iso + 'T12:00:00').getDay()];
  const line = p.hours.find(h => h.startsWith(wd));
  if (!line) return '';
  return to24(line.slice(wd.length).replace(/^\(([^)]*)\)/, '').replace('Hours might differ', '').trim());
}
// ---------- tickets: where to buy or book; places missing here are free, need no ticket or are paid on the spot ----------
const BUY = {
  space: [['URBTIX', 'https://www.urbtix.hk/event-detail/15993/']],
  science: [['URBTIX', 'https://www.urbtix.hk/venue-detail/14/']],
  k11: [['LEGOLAND', 'https://me-ldchk-lg.as.tickets.legolanddiscoverycentre.com/packageList/keyword/LDCHK_SingleTickets_EN?l=en-hk']],
  peaktram: [['Klook', 'https://www.klook.com/activity/765-peak-tram-sky-terrace-hongkong/']],
  peak: [['Klook', 'https://www.klook.com/activity/765-peak-tram-sky-terrace-hongkong/']],
  ocean: [['Klook', 'https://www.klook.com/activity/23-ocean-park-hong-kong-hong-kong/']],
  carnival: [['aiacarnival.com', 'https://www.aiacarnival.com/carnival-tickets'], ['Klook', 'https://www.klook.com/en-HK/activity/101018-aiacarnival/']],
  disney: [['Disneyland', 'https://www.hongkongdisneyland.com/book/general-tickets/']],
  splendid: [['Trip.com', 'https://www.trip.com/travel-guide/attraction/shenzhen/splendid-china-and-folk-culture-villages-75867'], ['Klook', 'https://www.klook.com/activity/9338-splendid-china-folk-village-ticket-guangdong/']],
  octharbour: [['Nickelodeon, Klook', 'https://www.klook.com/activity/230966-shen-zhen-nick-playtime/']],
  wow: [['Klook', 'https://www.klook.com/activity/9352-window-of-the-world-ticket-guangdong/']],
  luigi: [['Bistrochat', 'https://book.bistrochat.com/luigis', 'table']]
};
const buyLinks = id => (BUY[id] || []).map(([s, u, k]) => `<a class="btn sm buy" href="${esc(u)}" target="_blank" rel="noopener">${k === 'table' ? T.book_table : T.buy} · ${esc(s)}</a>`).join('');
function gmLink(p){ return p.gmaps || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.q || short(p))}`; }
function mapLinks(p){
  let h = `<a class="btn sm" href="${esc(gmLink(p))}" target="_blank" rel="noopener">Google Maps</a>`;
  h += `<a class="btn sm" href="https://maps.apple.com/?ll=${p.lat},${p.lon}&q=${encodeURIComponent(p.zh || p.en || p.n)}" target="_blank" rel="noopener">Apple Maps</a>`;
  if (p.city === 'sz') h += `<a class="btn sm" href="https://uri.amap.com/marker?position=${p.lon},${p.lat}&name=${encodeURIComponent(p.zh || p.n)}&coordinate=wgs84&callnative=1" target="_blank" rel="noopener">Amap</a>`;
  if (p.zh) h += `<button class="btn sm" type="button" data-copy="${esc(p.zh)}">${T.copy_zh}</button>`;
  return h;
}
let tt; function toast(m, ms = 2200){ const t = $('#toast'); t.style.pointerEvents = 'none'; t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }

// ---------- map (Leaflet + OpenStreetMap) ----------
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const darkQ = matchMedia('(prefers-color-scheme: dark)');
const map = L.map('map', {zoomSnap: 0.5, zoomControl: true, attributionControl: true});
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">' + T.osm + '</a>';
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: ATTR, className: 'osm'}).addTo(map);

const layer = L.layerGroup().addTo(map);
const FORK = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M7 2v7a2 2 0 0 0 1.5 1.94V22h2V10.94A2 2 0 0 0 12 9V2h-1.5v6h-1V2h-1v6h-1V2zm9.5 0C14.6 2 13.5 4.4 13.5 7v5h2v10h2V2z"/></svg>';
const markers = {};
function dayPts(d){ const ids = []; d.items.forEach(i => { const p = P[i.pid]; if (p && !p.off && ids.at(-1) !== i.pid) ids.push(i.pid); }); return ids; }
function bounds(){
  const ids = cur === 'all' ? Object.values(P).filter(p => p.kind !== 'food' && p.kind !== 'extra').map(p => p.id) : [...dayPts(day(cur)), ...day(cur).food];
  const ll = ids.map(i => P[i]).filter(p => p && !p.off).map(p => [p.lat, p.lon]);
  return ll.length ? L.latLngBounds(ll) : L.latLngBounds([[22.2, 113.9], [22.6, 114.25]]);
}
function zoomTo(){ fitNow(true); }
const pin = (cls, txt, c, size) => L.divIcon({className: 'pinwrap', html: `<span class="pin ${cls}" style="--c:${c}">${txt}</span>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2], tooltipAnchor: [size / 2, 0]});
function addMark(p, icon, label, perm, z = 0){
  const m = L.marker([p.lat, p.lon], {icon, keyboard: true, title: p.n, riseOnHover: true, zIndexOffset: z}).addTo(layer);
  m.on('click', () => openPlace(p.id));
  if (label) m.bindTooltip(esc(label), {permanent: perm, direction: 'right', className: 'lbl', offset: [2, 0]});
  markers[p.id] = m;
}
function draw(){
  layer.clearLayers(); for (const k in markers) delete markers[k];
  if (cur === 'all') {
    plan.days.forEach(d => { const ll = dayPts(d).map(i => [P[i].lat, P[i].lon]); if (ll.length > 1) L.polyline(ll, {color: d.city === 'sz' ? '#3d55d6' : '#e0302a', weight: 2, opacity: .6, dashArray: '5 6', interactive: false}).addTo(layer); });
    Object.values(P).filter(p => !p.off && p.kind !== 'food').forEach(p => {
      const c = p.city === 'sz' ? 'var(--sz)' : 'var(--hk)';
      if (p.kind === 'hotel') addMark(p, pin('hotel', 'H', c, 26), short(p), true, 500);
      else addMark(p, pin(p.kind === 'extra' ? 'extra' : 'dot', '', c, 20), short(p), false);
    });
  } else {
    const d = day(cur), ids = dayPts(d), c = d.city === 'sz' ? 'var(--sz)' : 'var(--hk)';
    const ll = ids.map(i => [P[i].lat, P[i].lon]);
    if (ll.length > 1) L.polyline(ll, {color: d.city === 'sz' ? '#3d55d6' : '#e0302a', weight: 3, opacity: .75, dashArray: '6 7', interactive: false}).addTo(layer);
    d.food.forEach(id => { const p = P[id]; if (p) addMark(p, pin('food', FORK, c, 26), short(p), false); });
    const seen = new Set(); let n = 0;
    ids.forEach(id => { if (seen.has(id)) return; seen.add(id); const p = P[id], hotel = p.kind === 'hotel'; addMark(p, pin(hotel ? 'hotel' : 'num', hotel ? 'H' : ++n, c, 28), short(p), true, 500); });
  }
  if (hl && markers[hl]) { markers[hl].setZIndexOffset(1000); markers[hl].getElement()?.classList.add('hl'); markers[hl].openTooltip(); }
}
$('#zfit').onclick = () => zoomTo();
// ---------- my location ----------
let watchId = null, meDot = null, meAcc = null, meFirst = true;
const locBtn = $('#locme');
function locStop(){
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null; meDot?.remove(); meAcc?.remove(); meDot = meAcc = null;
  locBtn.setAttribute('aria-pressed', 'false'); locBtn.querySelector('span').textContent = T.loc_show; centerBtn.hidden = true;
}
function locFix(pos){
  const ll = [pos.coords.latitude, pos.coords.longitude], acc = Math.min(pos.coords.accuracy || 0, 2000);
  if (!meDot) {
    meAcc = L.circle(ll, {radius: acc, color: '#1a73e8', weight: 1, opacity: .5, fillColor: '#1a73e8', fillOpacity: .12, interactive: false}).addTo(map);
    meDot = L.marker(ll, {icon: L.divIcon({className: 'pinwrap', html: '<span class="me"></span>', iconSize: [18, 18], iconAnchor: [9, 9]}), zIndexOffset: 2000, keyboard: false, interactive: false}).addTo(map);
    centerBtn.hidden = false;
  } else { meDot.setLatLng(ll); meAcc.setLatLng(ll).setRadius(acc); }
  if (meFirst) {
    meFirst = false; userMoved = true; map._fitting = true;
    map.flyTo(ll, Math.max(map.getZoom() || 0, 16), {animate: !reduce.matches, duration: 0.6});
    setTimeout(() => { map._fitting = false; }, 800);
  }
}
function locErr(e){
  if (meDot && e && e.code !== 1) return; // keep the last fix on a brief GPS timeout
  locStop();
  toast(e && e.code === 1 ? T.loc_denied : T.loc_err, 6000);
}
const centerBtn = $('#loccenter');
centerBtn.onclick = () => { if (meDot) { userMoved = true; map.flyTo(meDot.getLatLng(), Math.max(map.getZoom() || 0, 16), {animate: !reduce.matches, duration: 0.6}); } };
locBtn.onclick = () => {
  if (watchId !== null) { locStop(); return; }
  if (!('geolocation' in navigator)) { toast(T.loc_err, 6000); return; }
  meFirst = true;
  locBtn.setAttribute('aria-pressed', 'true'); locBtn.querySelector('span').textContent = T.loc_hide;
  watchId = navigator.geolocation.watchPosition(locFix, locErr, {enableHighAccuracy: true, maximumAge: 10000, timeout: 20000});
};
let userMoved = false, rt;
map.on('dragstart zoomstart', e => { if (!map._fitting) userMoved = true; });
function fitNow(anim){ map._fitting = true; const o = {paddingTopLeft: [36, 60], paddingBottomRight: [100, 36], maxZoom: 15}; anim ? map.flyToBounds(bounds(), {...o, animate: !reduce.matches, duration: 0.6}) : map.fitBounds(bounds(), o); setTimeout(() => { map._fitting = false; }, 800); userMoved = false; }
new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { map.invalidateSize(); if (plan && !userMoved) fitNow(false); }, 120); }).observe($('#map'));

// ---------- day list ----------
function chips(){
  $('#chips').innerHTML = `<button class="chip" type="button" data-day="all" aria-current="${cur === 'all'}">${T.overview}<small>${T.all_days}</small></button>` +
    plan.days.map(d => `<button class="chip" type="button" data-day="${d.id}" aria-current="${cur === d.id}" style="--c:${col(d.city)}">${esc(d.d)}<small>${esc(d.w)}, ${d.city === 'sz' ? T.sz : T.hk}</small></button>`).join('');
  requestAnimationFrame(() => { const a = $('.chip[aria-current=true]'), box = $('#chips'); if (a && box) box.scrollTo({left: a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2, behavior: 'auto'}); });
}
function stepHtml(it, idx, d){
  const p = P[it.pid];
  const hrs = p ? hoursFor(p, d) : '';
  const place = p ? `<button class="pl" type="button" data-place="${p.id}">${photo(p) ? `<img class="thumb" src="${esc(photo(p))}" alt="" width="72" height="54" loading="lazy">` : ''}<span><b>${esc(p.n)}</b>${hrs ? `<span class="hrs">${T.open_today}${esc(hrs)}</span>` : ''}${p.dur ? `<span class="hrs">⏱ ${esc(p.dur)}</span>` : ''}</span></button>` : '';
  let edit = '';
  if (editing) {
    const opts = plan.days.map(x => `<option value="${x.id}" ${x.id === d.id ? 'selected' : ''}>${esc(x.d)} ${esc(x.w)}</option>`).join('');
    edit = `<div class="edit" data-idx="${idx}">
      <label class="vh" for="t-${idx}">${T.time}</label><input id="t-${idx}" class="time" type="text" value="${esc(it.t)}" data-f="t" aria-label="${T.time}" autocomplete="off">
      <button class="btn sm" type="button" data-act="up" aria-label="${T.up}" ${idx === 0 ? 'disabled' : ''}>↑</button>
      <button class="btn sm" type="button" data-act="down" aria-label="${T.down}" ${idx === d.items.length - 1 ? 'disabled' : ''}>↓</button>
      <select data-f="move" aria-label="${T.move}">${opts}</select>
      <button class="btn sm" type="button" data-act="del">${T.del}</button>
      <textarea data-f="txt" aria-label="${T.descr}">${esc(it.txt)}</textarea></div>`;
  }
  return `<li class="step" style="--c:${col(d.city)};--ci:${ink(d.city)}"><div class="tm">${esc(it.t)}</div><div>${place}${p && BUY[p.id] ? `<div class="links buys">${buyLinks(p.id)}</div>` : ''}${it.txt ? `<div class="txt">${esc(it.txt)}</div>` : ''}${edit}</div></li>`;
}
function foodHtml(id){
  const f = P[id]; if (!f) return '';
  return `<div class="fc"><button class="open" type="button" data-place="${id}">${photo(f) ? `<img src="${esc(photo(f))}" alt="" width="240" height="130" loading="lazy">` : ''}<div class="bd"><b>${esc(f.n)}</b>${f.zh ? `<div class="zh" lang="zh">${esc(f.zh)}</div>` : ''}<div class="m">${f.rating ? `<span class="nw"><b>★ ${esc(f.rating)}</b>${f.reviews ? ` (${esc(f.reviews)})` : ''}</span> · ` : ''}${esc(f.p)} ${T.per_person}</div><div class="m">${esc(f.c)}</div><div class="k">${T.child}${esc(f.k)}</div>${f.b ? `<div class="m">${esc(f.b)}</div>` : ''}</div></button></div>`;
}
// ---------- weather: a snapshot ships with the page, then live numbers replace it ----------
let WX = {};
const wxTemp = w => `${w.lo}–${w.hi}`;
const wxLine = w => `${T.wx}: ${wxTemp(w)} °C · ${T[['wx_low', 'wx_mid', 'wx_high'][w.r]]} · ${w.lo <= 12 || w.hi <= 17 ? T.wx_cold : T.wx_mild}`;
function wxPaint(){
  document.querySelectorAll('[data-wx]').forEach(el => { const w = WX[el.dataset.wx]; if (w) el.textContent = el.classList.contains('wxs') ? wxTemp(w) + '°' : wxLine(w); });
}
async function wxLive(){
  const get = u => fetch(u, {signal: AbortSignal.timeout(8000)}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const put = (iso, city, lo, hi, r) => { const d = plan.days.find(x => x.iso === iso && x.city === city); if (d && Number.isFinite(lo) && Number.isFinite(hi)) WX[iso] = {lo: Math.round(lo), hi: Math.round(hi), r}; };
  await Promise.allSettled([
    get('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=en').then(j => j.weatherForecast.forEach(f => put(f.forecastDate.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), 'hk', f.forecastMintemp.value, f.forecastMaxtemp.value, {Low: 0, 'Medium Low': 0, Medium: 1}[f.PSR] ?? 2))),
    get('https://api.open-meteo.com/v1/forecast?latitude=22.54&longitude=114.05&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&forecast_days=16').then(({daily: y}) => y.time.forEach((iso, i) => put(iso, 'sz', y.temperature_2m_min[i], y.temperature_2m_max[i], y.precipitation_probability_max[i] >= 60 ? 2 : y.precipitation_probability_max[i] >= 30 ? 1 : 0)))
  ]);
  wxPaint();
}
function render(){
  chips(); banner();
  const el = $('#plan');
  if (cur === 'all') {
    el.innerHTML = `<div class="dayhead"><h2>${T.all_title}</h2><p class="sum">${T.all_sum}</p></div>
    <ol class="steps">${plan.days.map(d => `<li class="step" style="--c:${col(d.city)};--ci:${ink(d.city)}"><div class="tm">${esc(d.d)}<br><small>${esc(d.w)}</small>${WX[d.iso] ? `<span class="wxs" data-wx="${d.iso}"></span>` : ''}</div><div><button class="pl" type="button" data-day="${d.id}">${photo(P[d.cover] || {}) ? `<img class="thumb" src="${esc(photo(P[d.cover]))}" alt="" width="72" height="54" loading="lazy">` : ''}<span><b>${esc(d.t)}</b><span class="hrs">${esc(d.sum)}</span></span></button></div></li>`).join('')}</ol>`;
  } else {
    const d = day(cur), ids = dayPts(d);
    const route = ids.length > 1 ? `https://www.google.com/maps/dir/?api=1&origin=${P[ids[0]].lat},${P[ids[0]].lon}&destination=${P[ids.at(-1)].lat},${P[ids.at(-1)].lon}${ids.length > 2 ? '&waypoints=' + ids.slice(1, -1).map(i => P[i].lat + ',' + P[i].lon).join('|') : ''}` : '';
    el.innerHTML = `<div class="dayhead"><h2 style="color:${ink(d.city)}">${esc(d.d)}, ${esc(d.w)} — ${esc(d.t)}</h2><p class="sum">${esc(d.sum)}</p>${WX[d.iso] ? `<p class="wx" data-wx="${d.iso}"></p>` : ''}</div>
    <div class="toolbar">${route ? `<a class="btn" href="${esc(route)}" target="_blank" rel="noopener">${T.route}</a>` : ''}<button class="btn ${editing ? 'primary' : ''}" type="button" data-act="edit" aria-pressed="${editing}">${editing ? T.done : T.edit}</button>${editing ? `<button class="btn" type="button" data-act="add">${T.add_place}</button><button class="btn" type="button" data-act="note">${T.add_note}</button>` : ''}</div>
    <ol class="steps">${d.items.map((it, i) => stepHtml(it, i, d)).join('')}</ol>
    ${d.food.length ? `<h3 style="margin-top:20px">${T.eat}</h3><div class="food">${d.food.map(foodHtml).join('')}</div>` : ''}
    ${d.tip ? `<div class="tip">${esc(d.tip)}</div>` : ''}
    ${d.rain ? `<div class="tip rain"><b>${T.rain}</b> ${esc(d.rain)}</div>` : ''}`;
  }
  wxPaint(); draw();
}
function setDay(id, focus){
  cur = id; editing = false; hl = null;
  try { history.replaceState(null, '', id === 'all' ? location.pathname + location.search : '#' + id); } catch {}
  render(); zoomTo();
  // the new day starts at its map and title, not in the middle of the old scroll position
  const top = $('.app').getBoundingClientRect().top - $('.daybar').offsetHeight;
  if (top < 0) scrollTo({top: scrollY + top, behavior: 'instant'});
  if (focus) $('#plan').focus({preventScroll: true});
}

// ---------- edits ----------
function mutate(fn, msg){ const before = structuredClone(plan.days); fn(); save(); render();
  if (msg) { const t = $('#toast'); t.innerHTML = `${esc(msg)} <button class="linkish" type="button" id="undo">${T.undo}</button>`; t.classList.add('on'); t.style.pointerEvents = 'auto'; clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('on'); t.style.pointerEvents = 'none'; }, 5000);
    $('#undo').onclick = () => { plan.days = before; save(); render(); t.classList.remove('on'); }; } }
$('#plan').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const d = day(cur), act = b.dataset.act, idx = +b.closest('[data-idx]')?.dataset.idx;
  if (act === 'edit') { editing = !editing; render(); return; }
  if (act === 'add') { openPicker(); return; }
  if (act === 'note') { mutate(() => d.items.push({t: '', pid: '', txt: T.new_note})); return; }
  if (act === 'up' && idx > 0) mutate(() => d.items.splice(idx - 1, 0, d.items.splice(idx, 1)[0]));
  if (act === 'down' && idx < d.items.length - 1) mutate(() => d.items.splice(idx + 1, 0, d.items.splice(idx, 1)[0]));
  if (act === 'del') mutate(() => d.items.splice(idx, 1), T.removed);
});
$('#plan').addEventListener('change', e => {
  const f = e.target.dataset.f; if (!f) return;
  const d = day(cur), idx = +e.target.closest('[data-idx]').dataset.idx, it = d.items[idx];
  if (f === 'move') { const to = day(e.target.value); mutate(() => { d.items.splice(idx, 1); to.items.push(it); }, T.moved + to.d); return; }
  it[f] = e.target.value; save(); if (f === 't') { const tm = e.target.closest('.step').querySelector('.tm'); if (tm) tm.textContent = it.t; }
});
function openPicker(){
  const list = Object.values(P).filter(p => p.kind !== 'move').sort((a, b) => (a.kind === 'extra' ? 0 : 1) - (b.kind === 'extra' ? 0 : 1));
  const d = day(cur);
  const row = p => `<button type="button" data-pick="${p.id}">${photo(p) ? `<img src="${esc(photo(p))}" alt="" width="64" height="48" loading="lazy">` : '<span class="thumb"></span>'}<span><b>${esc(p.n)}</b><br><span class="m">${p.kind === 'food' ? T.k_cafe : p.kind === 'extra' ? T.k_extra : T.k_place} · ${p.city === 'sz' ? T.sz : T.hk}</span></span></button>`;
  $('#picker-in').innerHTML = `<div class="sh-top"><h2 id="picker-title">${T.add_to}${esc(d.d)}</h2><button class="x" type="button" data-close aria-label="${T.close}">×</button></div><div class="sh-body"><input class="search" type="search" id="pq" placeholder="${T.search_ph}" aria-label="${T.search}" autocomplete="off"><div class="pick-list" id="plist">${list.map(row).join('')}</div></div>`;
  $('#picker').showModal();
  $('#pq').addEventListener('input', e => { const q = e.target.value.toLowerCase(); $('#plist').innerHTML = list.filter(p => [p.n, p.short, p.en, p.zh, p.q, p.c].join(' ').toLowerCase().includes(q)).map(row).join(''); });
}
$('#picker').addEventListener('click', e => {
  if (e.target === $('#picker') || e.target.closest('[data-close]')) { $('#picker').close(); return; }
  const b = e.target.closest('[data-pick]'); if (!b) return;
  const d = day(cur), p = P[b.dataset.pick];
  mutate(() => d.items.push({t: '', pid: p.id, txt: ''}), T.added + short(p));
  $('#picker').close();
});
function showLink(url){
  $('#picker-in').innerHTML = `<div class="sh-top"><h2 id="picker-title">${T.link_h}</h2><button class="x" type="button" data-close aria-label="${T.close}">×</button></div><div class="sh-body"><p>${T.link_p}</p><input class="search" id="linkbox" readonly aria-label="${T.link}" value="${esc(url)}"></div>`;
  $('#picker').showModal(); $('#linkbox').select();
}
function banner(){
  const el = $('#edited'), changed = !same(plan, BASE);
  el.hidden = !changed && !editing;
  if (!changed) el.textContent = editing ? T.edit_hint : '';
  else el.innerHTML = `<span>${T.edited}</span><button class="btn sm" type="button" id="share">${T.share}</button><button class="btn sm" type="button" id="reset">${T.reset}</button>`;
}
document.addEventListener('click', async e => {
  if (e.target.id === 'share') {
    const url = location.origin + location.pathname + '?lang=' + LANG + '#p=' + await pack(slim(plan));
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({title: T.share_title, url}); return; } catch (err) { if (err.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast(T.copied_link); }
    catch { showLink(url); }
  }
  if (e.target.id === 'reset') { if (confirm(T.reset_q)) { plan = structuredClone(BASE); save(); render(); draw(); toast(T.reset_done); } }
});

// ---------- place sheet & gallery ----------
function openPlace(id){
  const p = P[id]; if (!p) return;
  hl = id; draw();
  const d = dayOfPlace(id);
  const gal = (p.photos || []).map((ph, i) => `<button type="button" data-lb="${id}:${i}" aria-label="${T.photo} ${i + 1}"><img src="${esc(ph.t)}" alt="" height="180" loading="${i < 3 ? 'eager' : 'lazy'}"></button>`).join('');
  const hrs = p.hours?.length ? `<div class="sec"><h3>${T.hours_h}</h3><table>${p.hours.map(h => { const m = h.match(/^(\w+day)(\([^)]*\))?(.*)$/); if (!m) return ''; const wd = W_EN[new Date((d?.iso || '2026-12-25') + 'T12:00:00').getDay()]; return `<tr class="${d && m[1] === wd ? 'today' : ''}"><td>${W_LOC[m[1]] || m[1]}${m[2] ? ' ' + esc(m[2].replace('Christmas', T.christmas).replace('Boxing Day', T.boxing).replace("New Year's Day", T.newyear).replace("New Year's Eve", T.nye)) : ''}</td><td>${esc(to24(m[3]).replace('Hours might differ', T.differ))}</td></tr>`; }).join('')}</table></div>` : '';
  const food = p.kind === 'food' ? `<div class="sec"><h3>${T.there}</h3><p>${esc(p.c)}. ${T.child}${esc(p.k)}.</p><p>${T.price}${esc(p.p)} ${T.per_person}. ${T.hours}${esc(p.h)}.${p.b ? ' ' + esc(p.b) + '.' : ''}</p></div>` : '';
  const sec = (t, v) => v ? `<div class="sec"><h3>${t}</h3>${Array.isArray(v) ? `<ul>${v.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(v)}</p>`}</div>` : '';
  $('#sheet-in').innerHTML = `<div class="sh-top"><h2 id="sheet-title">${esc(p.n)}</h2><button class="x" type="button" data-close aria-label="${T.close}">×</button></div>
  ${gal ? `<div class="gal">${gal}</div>` : ''}
  <div class="sh-body">
   ${p.zh || p.en ? `<div class="zh" translate="no">${esc([p.en, p.zh].filter(Boolean).join(' · '))}</div>` : ''}
   <div class="meta">${p.rating ? `<span>★ ${esc(p.rating)}${p.reviews ? ` (${esc(p.reviews)} ${T.reviews})` : ''}</span>` : ''}${d ? `<span>${T.in_plan}${esc(d.d)} ${esc(d.w)}</span>` : ''}${p.dur ? `<span>⏱ ${esc(p.dur)}</span>` : ''}${p.status ? `<span style="color:var(--hk-ink)">${esc(p.status)}</span>` : ''}</div>
   ${p.note ? `<p>${esc(p.note)}</p>` : ''}
   ${p.kids ? `<div class="sec"><h3>${T.kids_h}</h3><p>${esc(p.kids)}</p></div>` : ''}
   ${food}
   ${sec(T.tickets_h, p.price)}
   ${sec(T.tips_h, p.tips)}
   ${hrs}
   ${sec(T.address_h, p.address)}
   ${p.city === 'sz' ? `<p class="m" style="margin:0 0 8px">${T.china_note}</p>` : ''}
   <div class="links">${buyLinks(p.id)}${mapLinks(p)}${p.website ? `<a class="btn sm" href="${esc(p.website)}" target="_blank" rel="noopener">${T.site}</a>` : ''}${p.social ? `<a class="btn sm" href="${esc(p.social)}" target="_blank" rel="noopener">${T.social}</a>` : ''}${p.phone ? `<a class="btn sm" href="tel:${esc(p.phone.replace(/\s/g, ''))}">${esc(p.phone)}</a>` : ''}</div>
   ${p.photos?.length ? `<p class="m" style="margin-top:12px">${T.photos_src}${esc([...new Set(p.photos.map(x => x.src))].join(', '))}</p>` : ''}
  </div>`;
  if (!$('#sheet').open) $('#sheet').showModal();
  $('#sheet .x').focus();
}
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet') || e.target.closest('[data-close]')) $('#sheet').close(); });
$('#sheet').addEventListener('close', () => { hl = null; draw(); });
function openLb(id, i){
  const p = P[id], n = p.photos.length;
  $('#lb-in').innerHTML = `<div class="lb-bar"><span>${esc(p.n)} · <span id="lbn">${i + 1}</span> / ${n}</span><span><button type="button" data-lbm="-1" aria-label="${T.prev}">‹</button> <button type="button" data-lbm="1" aria-label="${T.next}">›</button> <button type="button" data-close aria-label="${T.close}">×</button></span></div>
  <div class="lb-track" id="lbt">${p.photos.map((ph, k) => `<figure><img src="${esc(ph.f)}" alt="${esc(p.n)}, ${T.photo} ${k + 1}" loading="${Math.abs(k - i) < 2 ? 'eager' : 'lazy'}"><figcaption>${esc(ph.src)}</figcaption></figure>`).join('')}</div>`;
  $('#lightbox').showModal();
  const t = $('#lbt'); t.scrollLeft = t.clientWidth * i;
  t.addEventListener('scroll', () => { $('#lbn').textContent = Math.round(t.scrollLeft / t.clientWidth) + 1; }, {passive: true});
}
const lbMove = dir => { const t = $('#lbt'); if (!t) return; const n = t.children.length, i = Math.max(0, Math.min(n - 1, Math.round(t.scrollLeft / t.clientWidth) + dir)); t.scrollTo({left: i * t.clientWidth, behavior: reduce.matches || document.hidden ? 'auto' : 'smooth'}); $('#lbn').textContent = i + 1; };
$('#lightbox').addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === $('#lightbox')) $('#lightbox').close(); const m = e.target.closest('[data-lbm]'); if (m) lbMove(+m.dataset.lbm); });
$('#lightbox').addEventListener('keydown', e => { if (e.key === 'ArrowRight') lbMove(1); if (e.key === 'ArrowLeft') lbMove(-1); });

// ---------- global clicks ----------
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (c) { navigator.clipboard?.writeText(c.dataset.copy).then(() => toast(T.copied + c.dataset.copy), () => toast(T.copy_fail)); return; }
  const lb = e.target.closest('[data-lb]'); if (lb) { const [id, i] = lb.dataset.lb.split(':'); openLb(id, +i); return; }
  const dd = e.target.closest('[data-day]'); if (dd) { const kb = dd.classList.contains('chip') && document.activeElement === dd; setDay(dd.dataset.day, dd.classList.contains('pl')); if (kb) $(`.chip[data-day="${dd.dataset.day}"]`)?.focus({preventScroll: true}); return; }
  const pl = e.target.closest('[data-place]'); if (pl && !pl.closest('#map')) openPlace(pl.dataset.place);
});
$('#chips').addEventListener('keydown', e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const ids = ['all', ...plan.days.map(d => d.id)], i = ids.indexOf(cur), n = ids[Math.max(0, Math.min(ids.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))]; setDay(n); $(`.chip[data-day="${n}"]`).focus(); });

// ---------- static sections ----------
function statics(){
  const done = store.get(TODO_KEY) || {};
  $('#todolist').innerHTML = INFO.todo.map((t, i) => `<li><label><input type="checkbox" data-todo="${esc(t.id)}" ${done[t.id] ? 'checked' : ''}><span class="when">${esc(t.when)}</span><span>${esc(t.txt)}</span></label></li>`).join('');
  $('#todolist').addEventListener('change', e => { const id = e.target.dataset.todo; if (!id) return; const s = store.get(TODO_KEY) || {}; s[id] = e.target.checked; store.set(TODO_KEY, s); });
  $('#appcols').innerHTML = INFO.apps.map(a => `<div><h3>${esc(a.h)}</h3><ul>${a.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
  $('#train').innerHTML = `<div class="train">${INFO.train.map(a => `<div><h3>${esc(a.h)}</h3>${a.p ? `<p>${esc(a.p)}</p>` : ''}${a.ol ? `<ol>${a.ol.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${a.li ? `<ul>${a.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>`;
  $('#extras').innerHTML = Object.values(P).filter(p => p.kind === 'extra').map(p => `<button class="card" type="button" data-place="${p.id}">${photo(p) ? `<img src="${esc(photo(p))}" alt="" width="250" height="150" loading="lazy">` : ''}<div class="bd"><b>${esc(p.n)}</b><span class="m">${esc(p.note)}</span></div></button>`).join('');
}

// ---------- boot ----------
async function boot(){
  const [places, base, info, wx] = await window.HK_DATA;
  places.forEach(p => P[p.id] = p); BASE = base; INFO = info; WX = wx.days;
  plan = structuredClone(BASE);
  const h = location.hash.slice(1);
  if (h.startsWith('p=')) {
    try {
      const incoming = unslim(await unpack(h.slice(2))), old = store.get(KEY);
      if (!old?.days?.length || JSON.stringify(old.days) === JSON.stringify(slim(incoming)) || confirm(T.link_replace)) { plan = incoming; save(); toast(T.opened); }
      else { try { plan = unslim(old.days); } catch {} }
    } catch { toast(T.link_fail); }
    history.replaceState(null, '', location.pathname + location.search);
  } else {
    const s = store.get(KEY);
    if (s?.days) { try { plan = unslim(s.days); } catch { store.del(KEY); } }
    if (plan.days.some(d => d.id === h)) cur = h;
  }
  fitNow(false); statics(); render(); $('main').classList.add('ready'); wxLive();
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (plan.days.some(d => d.id === id) && id !== cur) setDay(id); });
}
boot().catch(err => { $('#plan').innerHTML = `<p>${esc(T.load_fail.replace('{e}', err.message))}</p>`; });
}
