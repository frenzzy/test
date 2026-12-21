'use strict';
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'hk-plan-v1', TODO_KEY = 'hk-todo-v1';
const W_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const W_RU = {Monday:'пн',Tuesday:'вт',Wednesday:'ср',Thursday:'чт',Friday:'пт',Saturday:'сб',Sunday:'вс'};
let P = {}, BASE = null, INFO = null, plan = null, cur = 'all', editing = false, hl = null;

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
const slim = p => p.days.map(d => [d.id, d.items.map(i => [i.t, i.pid || '', i.txt || ''])]);
function unslim(arr){
  const out = structuredClone(BASE);
  for (const [id, items] of arr){
    const d = out.days.find(x => x.id === id); if (!d) continue;
    d.items = items.map(([t,pid,txt]) => ({t, pid: P[pid] ? pid : '', txt}));
  }
  return out;
}
const same = (a,b) => JSON.stringify(slim(a)) === JSON.stringify(slim(b));
function save(){
  if (same(plan, BASE)) store.del(KEY); else store.set(KEY, {base: BASE.version, days: slim(plan)});
  banner();
}

// ---------- helpers ----------
const col = c => c === 'sz' ? 'var(--sz)' : 'var(--hk)';
const day = id => plan.days.find(d => d.id === id);
const short = p => p.short || p.n;
function photo(p, i = 0, big = false){ const ph = p.photos?.[i]; return ph ? (big ? ph.f : ph.t) : ''; }
function dayOfPlace(pid){ return plan.days.find(d => d.items.some(i => i.pid === pid) || d.food.includes(pid)); }
const c24 = (h, m, a) => String(+h % 12 + (a === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + (m || '00');
const to24 = s => s.replace(/(\d{1,2})(?::(\d\d))?(?:\s*(AM|PM))?\s*–\s*(\d{1,2})(?::(\d\d))?\s*(AM|PM)/g, (_, h1, m1, a1, h2, m2, a2) => c24(h1, m1, a1 || a2) + '–' + c24(h2, m2, a2))
  .replace(/(\d{1,2})(?::(\d\d))?\s*(AM|PM)/g, (_, h, m, a) => c24(h, m, a)).replace('Open 24 hours', 'круглосуточно').replace('Closed', 'выходной');
function hoursFor(p, d){
  if (!p.hours?.length) return '';
  if (!d) return '';
  const wd = W_EN[new Date(d.iso + 'T12:00:00').getDay()];
  const line = p.hours.find(h => h.startsWith(wd));
  if (!line) return '';
  return to24(line.slice(wd.length).replace(/^\(([^)]*)\)/, '').replace('Hours might differ', '').trim());
}
function gmLink(p){ return p.gmaps || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.q || short(p))}`; }
function mapLinks(p){
  let h = `<a class="btn sm" href="${esc(gmLink(p))}" target="_blank" rel="noopener">Google Maps</a>`;
  h += `<a class="btn sm" href="https://maps.apple.com/?ll=${p.lat},${p.lon}&q=${encodeURIComponent(p.zh || p.en || p.n)}" target="_blank" rel="noopener">Apple Maps</a>`;
  if (p.city === 'sz') h += `<a class="btn sm" href="https://uri.amap.com/marker?position=${p.lon},${p.lat}&name=${encodeURIComponent(p.zh || p.n)}&coordinate=wgs84&callnative=1" target="_blank" rel="noopener">Amap</a>`;
  if (p.zh) h += `<button class="btn sm" type="button" data-copy="${esc(p.zh)}">Копировать 中文</button>`;
  return h;
}
let tt; function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

// ---------- map ----------
const svg = $('#map');
const X = lon => (lon - 113.83) * 3698.4, Y = lat => (22.60 - lat) * 4000;
const FULL = [0, 0, 1775, 1760];
let vb = FULL.slice(), anim = 0;
function dayPts(d){ const ids = []; d.items.forEach(i => { const p = P[i.pid]; if (p && !p.off && ids.at(-1) !== i.pid) ids.push(i.pid); }); return ids; }
function fit(ids){
  const pts = ids.map(i => P[i]).filter(p => p && !p.off);
  if (!pts.length) return FULL.slice();
  const xs = pts.map(p => X(p.lon)), ys = pts.map(p => Y(p.lat));
  let x0 = Math.min(...xs), x1 = Math.max(...xs) + 150, y0 = Math.min(...ys), y1 = Math.max(...ys);
  const r = (svg.clientWidth / svg.clientHeight) || 1;
  let w = Math.max(x1 - x0, 160) * 1.3 + 80, h = Math.max(y1 - y0, 160) * 1.3 + 80;
  if (w / h < r) w = h * r; else h = w / r;
  return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
}
function target(){
  if (cur === 'all') { const r = (svg.clientWidth / svg.clientHeight) || 1; let [x,y,w,h] = FULL; if (w / h < r) { const nw = h * r; x -= (nw - w) / 2; w = nw; } else { const nh = w / r; y -= (nh - h) / 2; h = nh; } return [x,y,w,h]; }
  const d = day(cur); return fit([...dayPts(d), ...d.food]);
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function zoomTo(t){
  const from = vb.slice(), t0 = performance.now(), dur = reduce.matches ? 0 : 500;
  cancelAnimationFrame(anim);
  const step = n => { const k = dur ? Math.min(1, (n - t0) / dur) : 1, e = k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2) / 2; vb = from.map((v,i) => v + (t[i] - v) * e); draw(); if (k < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}
function draw(){
  svg.setAttribute('viewBox', vb.join(' '));
  const s = vb[2] / (svg.clientWidth || 600);
  $('#land').style.strokeWidth = s;
  const C = [['Шэньчжэнь',113.99,22.585],['Гонконг',114.13,22.42],['Лантау',113.95,22.245],['Остров Гонконг',114.19,22.255]];
  $('#cities').innerHTML = C.map(c => `<text class="city" x="${X(c[1])}" y="${Y(c[2])}" font-size="${15*s}">${c[0]}</text>`).join('');
  let marks = '', labels = '', routes = '';
  const placed = [];
  const L = (x0, y0, t) => { const w = t.length * 7.2 * s, h = 15 * s; const hit = (x,y) => placed.some(b => x < b[0] + b[2] && b[0] < x + w && y - h < b[1] && b[1] - h < y); let x = x0, y = y0; for (const [dx,dy] of [[0,0],[-w-30*s,0],[0,-h],[-w-30*s,-h],[0,h],[-w-30*s,h],[0,2*h],[0,-2*h]]) { if (!hit(x0+dx, y0+dy)) { x = x0+dx; y = y0+dy; break; } } placed.push([x,y,w]); return `<text class="lbl" x="${x}" y="${y}" font-size="${13*s}" stroke-width="${4*s}">${esc(t)}</text>`; };
  const line = (ids, c, wdt) => ids.length > 1 ? `<polyline class="route" stroke="${c}" stroke-width="${wdt*s}" stroke-dasharray="${6*s} ${6*s}" points="${ids.map(i => X(P[i].lon) + ',' + Y(P[i].lat)).join(' ')}"/>` : '';
  if (cur === 'all') {
    plan.days.forEach(d => routes += line(dayPts(d), col(d.city), 2));
    Object.values(P).filter(p => !p.off && p.kind !== 'food').forEach(p => {
      const r = (p.kind === 'hotel' ? 9 : 6) * s * (hl === p.id ? 1.6 : 1);
      const fill = p.kind === 'hotel' ? 'var(--ink)' : p.kind === 'extra' ? 'var(--bg)' : col(p.city);
      marks += `<g class="mk" data-place="${p.id}"><circle cx="${X(p.lon)}" cy="${Y(p.lat)}" r="${r}" fill="${fill}" stroke="${p.kind === 'extra' ? col(p.city) : 'var(--bg)'}" stroke-width="${(p.kind === 'extra' ? 2.5 : 1.5)*s}"/></g>`;
      if (p.kind === 'hotel' || hl === p.id) labels += L(X(p.lon) + 12*s, Y(p.lat) + 4*s, short(p));
    });
  } else {
    const d = day(cur), ids = dayPts(d), c = col(d.city);
    routes = line(ids, c, 2.5);
    d.food.forEach(id => { const p = P[id]; if (!p) return; const w = (hl === id ? 13 : 9) * s; marks += `<g class="mk" data-place="${id}"><rect x="${X(p.lon)-w/2}" y="${Y(p.lat)-w/2}" width="${w}" height="${w}" rx="${2*s}" fill="var(--food)" stroke="var(--bg)" stroke-width="${1.2*s}"/></g>`; if (hl === id) labels += L(X(p.lon) + 10*s, Y(p.lat) - 8*s, short(p)); });
    const seen = new Set(); let n = 0;
    ids.forEach(id => { if (seen.has(id)) return; seen.add(id); const p = P[id], hotel = p.kind === 'hotel', i = hotel ? 0 : ++n, r = (hl === id ? 15 : 12) * s;
      marks += `<g class="mk" data-place="${id}"><circle cx="${X(p.lon)}" cy="${Y(p.lat)}" r="${r}" fill="${hotel ? 'var(--ink)' : c}" stroke="var(--bg)" stroke-width="${2*s}"/><text x="${X(p.lon)}" y="${Y(p.lat)}" font-size="${12*s}" ${hotel ? 'style="fill:var(--bg)"' : ''}>${hotel ? 'H' : i}</text></g>`;
      labels += L(X(p.lon) + 16*s, Y(p.lat) + 5*s, short(p)); });
  }
  $('#routes').innerHTML = routes; $('#marks').innerHTML = marks; $('#labels').innerHTML = labels;
}
// pan & zoom
const pts = new Map(); let pan = null, moved = false;
function toSvg(cx, cy){ const r = svg.getBoundingClientRect(); return [vb[0] + (cx - r.left) / r.width * vb[2], vb[1] + (cy - r.top) / r.height * vb[3]]; }
function zoomAt(f, cx, cy){ const [px, py] = toSvg(cx, cy); const w = Math.min(Math.max(vb[2] * f, 120), 3000), h = w * vb[3] / vb[2]; vb = [px - (px - vb[0]) * w / vb[2], py - (py - vb[1]) * h / vb[3], w, h]; draw(); }
svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false; if (pts.size === 1) pan = {x: e.clientX, y: e.clientY, vb: vb.slice()}; });
svg.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; const pa = prev, other = [...pts.entries()].find(([k]) => k !== e.pointerId)[1]; const d0 = Math.hypot(pa[0]-other[0], pa[1]-other[1]), d1 = Math.hypot(a[0]-b[0], a[1]-b[1]); if (d0 > 0) zoomAt(d0 / d1, (a[0]+b[0])/2, (a[1]+b[1])/2); moved = true; return; }
  if (!pan) return; const r = svg.getBoundingClientRect(), dx = e.clientX - pan.x, dy = e.clientY - pan.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; svg.classList.add('drag'); }
  vb = [pan.vb[0] - dx / r.width * vb[2], pan.vb[1] - dy / r.height * vb[3], vb[2], vb[3]]; draw();
});
const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pan = pts.size ? {x: [...pts.values()][0][0], y: [...pts.values()][0][1], vb: vb.slice()} : null; svg.classList.remove('drag'); };
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, {passive: false});
svg.addEventListener('click', e => { if (moved) return; const g = e.target.closest('[data-place]'); if (g) openPlace(g.dataset.place); });
$('#zin').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1/1.4, r.left + r.width/2, r.top + r.height/2); };
$('#zout').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1.4, r.left + r.width/2, r.top + r.height/2); };
$('#zfit').onclick = () => zoomTo(target());

// ---------- day list ----------
function chips(){
  $('#chips').innerHTML = `<button class="chip" role="tab" data-day="all" aria-selected="${cur === 'all'}">Обзор<small>все дни</small></button>` +
    plan.days.map(d => `<button class="chip" role="tab" data-day="${d.id}" aria-selected="${cur === d.id}" style="--c:${col(d.city)}">${esc(d.d)}<small>${esc(d.w)}, ${d.city === 'sz' ? 'Шэньчжэнь' : 'Гонконг'}</small></button>`).join('');
  $(`.chip[aria-selected=true]`)?.scrollIntoView({block: 'nearest', inline: 'nearest'});
}
function stepHtml(it, idx, d){
  const p = P[it.pid];
  const hrs = p ? hoursFor(p, d) : '';
  const place = p ? `<button class="pl" type="button" data-place="${p.id}">${photo(p) ? `<img class="thumb" src="${esc(photo(p))}" alt="" width="72" height="54" loading="lazy">` : ''}<span><b>${esc(p.n)}</b>${hrs ? `<span class="hrs">В этот день: ${esc(hrs)}</span>` : ''}</span></button>` : '';
  let edit = '';
  if (editing) {
    const opts = plan.days.map(x => `<option value="${x.id}" ${x.id === d.id ? 'selected' : ''}>${esc(x.d)} ${esc(x.w)}</option>`).join('');
    edit = `<div class="edit" data-idx="${idx}">
      <label class="vh" for="t-${idx}">Время</label><input id="t-${idx}" class="time" type="text" value="${esc(it.t)}" data-f="t" aria-label="Время" autocomplete="off">
      <button class="btn sm" type="button" data-act="up" aria-label="Выше" ${idx === 0 ? 'disabled' : ''}>↑</button>
      <button class="btn sm" type="button" data-act="down" aria-label="Ниже" ${idx === d.items.length - 1 ? 'disabled' : ''}>↓</button>
      <select data-f="move" aria-label="Перенести в день">${opts}</select>
      <button class="btn sm" type="button" data-act="del">Удалить</button>
      <textarea data-f="txt" aria-label="Описание">${esc(it.txt)}</textarea></div>`;
  }
  return `<li class="step" style="--c:${col(d.city)}"><div class="tm">${esc(it.t)}</div><div>${place}${it.txt ? `<div class="txt">${esc(it.txt)}</div>` : ''}${edit}</div></li>`;
}
function foodHtml(id){
  const f = P[id]; if (!f) return '';
  return `<div class="fc"><button class="open" type="button" data-place="${id}">${photo(f) ? `<img src="${esc(photo(f))}" alt="" width="240" height="130" loading="lazy">` : ''}<div class="bd"><b>${esc(f.n)}</b>${f.zh ? `<div class="zh">${esc(f.zh)}</div>` : ''}<div class="m">${esc(f.c)} · ${esc(f.p)}${f.rating ? ' · ★ ' + esc(f.rating) : ''}</div><div class="k">Ребёнку: ${esc(f.k)}</div>${f.b ? `<div class="m">${esc(f.b)}</div>` : ''}</div></button></div>`;
}
function render(){
  chips();
  const el = $('#plan');
  if (cur === 'all') {
    el.innerHTML = `<div class="dayhead"><h2>Весь маршрут</h2><p class="sum">Гонконг 24–30 декабря, Шэньчжэнь 30 декабря – 2 января. Нажмите на день, чтобы увидеть план, кафе и точки на карте.</p></div>
    <ol class="steps">${plan.days.map(d => `<li class="step" style="--c:${col(d.city)}"><div class="tm">${esc(d.d)}<br><small>${esc(d.w)}</small></div><div><button class="pl" type="button" data-day="${d.id}">${photo(P[d.cover] || {}) ? `<img class="thumb" src="${esc(photo(P[d.cover]))}" alt="" width="72" height="54" loading="lazy">` : ''}<span><b>${esc(d.t)}</b><span class="hrs">${esc(d.sum)}</span></span></button></div></li>`).join('')}</ol>`;
  } else {
    const d = day(cur), ids = dayPts(d);
    const route = ids.length > 1 ? `https://www.google.com/maps/dir/?api=1&origin=${P[ids[0]].lat},${P[ids[0]].lon}&destination=${P[ids.at(-1)].lat},${P[ids.at(-1)].lon}${ids.length > 2 ? '&waypoints=' + ids.slice(1, -1).map(i => P[i].lat + ',' + P[i].lon).join('|') : ''}` : '';
    el.innerHTML = `<div class="dayhead"><h2 style="color:${col(d.city)}">${esc(d.d)}, ${esc(d.w)} — ${esc(d.t)}</h2><p class="sum">${esc(d.sum)}</p></div>
    <div class="toolbar">${route ? `<a class="btn" href="${esc(route)}" target="_blank" rel="noopener">Маршрут дня в Google Maps</a>` : ''}<button class="btn ${editing ? 'primary' : ''}" type="button" data-act="edit" aria-pressed="${editing}">${editing ? 'Готово' : 'Изменить план'}</button>${editing ? `<button class="btn" type="button" data-act="add">+ Место</button><button class="btn" type="button" data-act="note">+ Заметка</button>` : ''}</div>
    <ol class="steps">${d.items.map((it, i) => stepHtml(it, i, d)).join('')}</ol>
    ${d.food.length ? `<h3 style="margin-top:20px">Где поесть рядом</h3><div class="food">${d.food.map(foodHtml).join('')}</div>` : ''}
    ${d.tip ? `<div class="tip">${esc(d.tip)}</div>` : ''}`;
  }
  draw();
}
function setDay(id, focus){
  cur = id; editing = false; hl = null;
  try { history.replaceState(null, '', id === 'all' ? location.pathname : '#' + id); } catch {}
  render(); zoomTo(target());
  if (focus) $('#plan').focus({preventScroll: true});
}

// ---------- edits ----------
function mutate(fn, msg){ const before = structuredClone(plan.days); fn(); save(); render(); draw();
  if (msg) { const t = $('#toast'); t.innerHTML = `${esc(msg)} <button class="linkish" type="button" id="undo">Вернуть</button>`; t.classList.add('on'); t.style.pointerEvents = 'auto'; clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('on'); t.style.pointerEvents = 'none'; }, 5000);
    $('#undo').onclick = () => { plan.days = before; save(); render(); t.classList.remove('on'); }; } }
$('#plan').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const d = day(cur), act = b.dataset.act, idx = +b.closest('[data-idx]')?.dataset.idx;
  if (act === 'edit') { editing = !editing; render(); return; }
  if (act === 'add') { openPicker(); return; }
  if (act === 'note') { mutate(() => d.items.push({t: '', pid: '', txt: 'Новая заметка'})); return; }
  if (act === 'up' && idx > 0) mutate(() => d.items.splice(idx - 1, 0, d.items.splice(idx, 1)[0]));
  if (act === 'down' && idx < d.items.length - 1) mutate(() => d.items.splice(idx + 1, 0, d.items.splice(idx, 1)[0]));
  if (act === 'del') mutate(() => d.items.splice(idx, 1), 'Пункт удалён');
});
$('#plan').addEventListener('change', e => {
  const f = e.target.dataset.f; if (!f) return;
  const d = day(cur), idx = +e.target.closest('[data-idx]').dataset.idx, it = d.items[idx];
  if (f === 'move') { const to = day(e.target.value); mutate(() => { d.items.splice(idx, 1); to.items.push(it); }, `Перенесено на ${to.d}`); return; }
  it[f] = e.target.value; save(); if (f === 't') render();
});
function openPicker(){
  const list = Object.values(P).filter(p => p.kind !== 'move').sort((a, b) => (a.kind === 'extra' ? 0 : 1) - (b.kind === 'extra' ? 0 : 1));
  const d = day(cur);
  const row = p => `<button type="button" data-pick="${p.id}">${photo(p) ? `<img src="${esc(photo(p))}" alt="" width="64" height="48" loading="lazy">` : '<span class="thumb"></span>'}<span><b>${esc(p.n)}</b><br><span class="m">${p.kind === 'food' ? 'Кафе' : p.kind === 'extra' ? 'В запасе' : 'Место'} · ${p.city === 'sz' ? 'Шэньчжэнь' : 'Гонконг'}</span></span></button>`;
  $('#picker-in').innerHTML = `<div class="sh-top"><h2 id="picker-title">Добавить в ${esc(d.d)}</h2><button class="x" type="button" data-close aria-label="Закрыть">×</button></div><div class="sh-body"><input class="search" type="search" id="pq" placeholder="Поиск: музей, пицца, OCT…" aria-label="Поиск места" autocomplete="off"><div class="pick-list" id="plist">${list.map(row).join('')}</div></div>`;
  $('#picker').showModal();
  $('#pq').addEventListener('input', e => { const q = e.target.value.toLowerCase(); $('#plist').innerHTML = list.filter(p => [p.n, p.short, p.en, p.zh, p.q, p.c].join(' ').toLowerCase().includes(q)).map(row).join(''); });
}
$('#picker').addEventListener('click', e => {
  if (e.target === $('#picker') || e.target.closest('[data-close]')) { $('#picker').close(); return; }
  const b = e.target.closest('[data-pick]'); if (!b) return;
  const d = day(cur), p = P[b.dataset.pick];
  mutate(() => d.items.push({t: '', pid: p.id, txt: ''}), `Добавлено: ${short(p)}`);
  $('#picker').close();
});
function showLink(url){
  $('#picker-in').innerHTML = `<div class="sh-top"><h2 id="picker-title">Ссылка на изменённый план</h2><button class="x" type="button" data-close aria-label="Закрыть">×</button></div><div class="sh-body"><p>Скопируйте и отправьте в чат. По ссылке откроется этот план, и он сохранится в браузере получателя.</p><input class="search" id="linkbox" readonly aria-label="Ссылка" value="${esc(url)}"></div>`;
  $('#picker').showModal(); $('#linkbox').select();
}
function banner(){
  const el = $('#edited'), changed = !same(plan, BASE);
  el.hidden = !changed;
  if (changed) el.innerHTML = `<span>План изменён в этом браузере.</span><button class="btn sm" type="button" id="share">Поделиться изменённым планом</button><button class="btn sm" type="button" id="reset">Вернуть исходный план</button>`;
}
document.addEventListener('click', async e => {
  if (e.target.id === 'share') {
    const url = location.origin + location.pathname + '#p=' + await pack(slim(plan));
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({title: 'План поездки: Гонконг и Шэньчжэнь', url}); return; } catch (err) { if (err.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована — отправьте её в чат'); }
    catch { showLink(url); }
  }
  if (e.target.id === 'reset') { if (confirm('Вернуть исходный план? Ваши изменения в этом браузере пропадут.')) { plan = structuredClone(BASE); save(); render(); draw(); toast('Исходный план восстановлен'); } }
});

// ---------- place sheet & gallery ----------
function openPlace(id){
  const p = P[id]; if (!p) return;
  hl = id; draw();
  const d = dayOfPlace(id);
  const gal = (p.photos || []).map((ph, i) => `<button type="button" data-lb="${id}:${i}" aria-label="Фото ${i + 1}"><img src="${esc(ph.t)}" alt="" height="180" loading="${i < 3 ? 'eager' : 'lazy'}"></button>`).join('');
  const hrs = p.hours?.length ? `<div class="sec"><h3>Часы работы (Google Maps)</h3><table>${p.hours.map(h => { const m = h.match(/^(\w+day)(\([^)]*\))?(.*)$/); if (!m) return ''; const wd = W_EN[new Date((d?.iso || '2026-12-25') + 'T12:00:00').getDay()]; return `<tr class="${d && m[1] === wd ? 'today' : ''}"><td>${W_RU[m[1]] || m[1]}${m[2] ? ' ' + esc(m[2].replace('Christmas','Рождество').replace('Boxing Day','Boxing Day').replace("New Year's Day",'Новый год').replace("New Year's Eve",'канун НГ')) : ''}</td><td>${esc(to24(m[3]).replace('Hours might differ','· часы могут отличаться'))}</td></tr>`; }).join('')}</table></div>` : '';
  const food = p.kind === 'food' ? `<div class="sec"><h3>Что там есть</h3><p>${esc(p.c)}. Ребёнку: ${esc(p.k)}.</p><p>Цена: ${esc(p.p)}. Часы: ${esc(p.h)}.${p.b ? ' ' + esc(p.b) + '.' : ''}</p></div>` : '';
  const sec = (t, v) => v ? `<div class="sec"><h3>${t}</h3>${Array.isArray(v) ? `<ul>${v.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(v)}</p>`}</div>` : '';
  $('#sheet-in').innerHTML = `<div class="sh-top"><h2 id="sheet-title">${esc(p.n)}</h2><button class="x" type="button" data-close aria-label="Закрыть">×</button></div>
  ${gal ? `<div class="gal">${gal}</div>` : ''}
  <div class="sh-body">
   ${p.zh || p.en ? `<div class="zh" translate="no">${esc([p.en, p.zh].filter(Boolean).join(' · '))}</div>` : ''}
   <div class="meta">${p.rating ? `<span>★ ${esc(p.rating)}${p.reviews ? ` (${esc(p.reviews)} отзывов)` : ''}</span>` : ''}${d ? `<span>В плане: ${esc(d.d)} ${esc(d.w)}</span>` : ''}${p.status ? `<span style="color:var(--hk)">${esc(p.status)}</span>` : ''}</div>
   ${p.note ? `<p>${esc(p.note)}</p>` : ''}
   ${food}
   ${sec('Билеты и цены', p.price)}
   ${sec('Советы', p.tips)}
   ${hrs}
   ${sec('Адрес', p.address)}
   <div class="links">${mapLinks(p)}${p.website ? `<a class="btn sm" href="${esc(p.website)}" target="_blank" rel="noopener">Сайт</a>` : ''}${p.social ? `<a class="btn sm" href="${esc(p.social)}" target="_blank" rel="noopener">Соцсети</a>` : ''}${p.phone ? `<a class="btn sm" href="tel:${esc(p.phone.replace(/\s/g, ''))}">${esc(p.phone)}</a>` : ''}</div>
   ${p.photos?.length ? `<p class="m" style="margin-top:12px">Фото: ${esc([...new Set(p.photos.map(x => x.src))].join(', '))}</p>` : ''}
  </div>`;
  if (!$('#sheet').open) $('#sheet').showModal();
  $('#sheet .x').focus();
}
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet') || e.target.closest('[data-close]')) $('#sheet').close(); });
$('#sheet').addEventListener('close', () => { hl = null; draw(); });
function openLb(id, i){
  const p = P[id], n = p.photos.length;
  $('#lb-in').innerHTML = `<div class="lb-bar"><span>${esc(p.n)} · <span id="lbn">${i + 1}</span> / ${n}</span><span><button type="button" data-lbm="-1" aria-label="Предыдущее">‹</button> <button type="button" data-lbm="1" aria-label="Следующее">›</button> <button type="button" data-close aria-label="Закрыть">×</button></span></div>
  <div class="lb-track" id="lbt">${p.photos.map((ph, k) => `<figure><img src="${esc(ph.f)}" alt="${esc(p.n)}, фото ${k + 1}" loading="${Math.abs(k - i) < 2 ? 'eager' : 'lazy'}"><figcaption>${esc(ph.src)}</figcaption></figure>`).join('')}</div>`;
  $('#lightbox').showModal();
  const t = $('#lbt'); t.scrollLeft = t.clientWidth * i;
  t.addEventListener('scroll', () => { $('#lbn').textContent = Math.round(t.scrollLeft / t.clientWidth) + 1; }, {passive: true});
}
const lbMove = dir => { const t = $('#lbt'); if (!t) return; const n = t.children.length, i = Math.max(0, Math.min(n - 1, Math.round(t.scrollLeft / t.clientWidth) + dir)); t.scrollTo({left: i * t.clientWidth, behavior: reduce.matches || document.hidden ? 'auto' : 'smooth'}); $('#lbn').textContent = i + 1; };
$('#lightbox').addEventListener('click', e => { if (e.target.closest('[data-close]')) $('#lightbox').close(); const m = e.target.closest('[data-lbm]'); if (m) lbMove(+m.dataset.lbm); });
$('#lightbox').addEventListener('keydown', e => { if (e.key === 'ArrowRight') lbMove(1); if (e.key === 'ArrowLeft') lbMove(-1); });

// ---------- global clicks ----------
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (c) { navigator.clipboard?.writeText(c.dataset.copy).then(() => toast('Скопировано: ' + c.dataset.copy), () => toast('Не удалось скопировать')); return; }
  const lb = e.target.closest('[data-lb]'); if (lb) { const [id, i] = lb.dataset.lb.split(':'); openLb(id, +i); return; }
  const dd = e.target.closest('[data-day]'); if (dd) { setDay(dd.dataset.day, dd.classList.contains('pl')); return; }
  const pl = e.target.closest('[data-place]'); if (pl && !pl.closest('svg')) openPlace(pl.dataset.place);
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
  $('#land').setAttribute('d', window.LAND || '');
  const [places, base, info] = await Promise.all(['data/places.json', 'data/plan.json', 'data/info.json'].map(u => fetch(u).then(r => r.json())));
  places.forEach(p => P[p.id] = p); BASE = base; INFO = info;
  plan = structuredClone(BASE);
  const h = location.hash.slice(1);
  if (h.startsWith('p=')) {
    try { plan = unslim(await unpack(h.slice(2))); save(); toast('Открыт план из ссылки — он сохранён в этом браузере'); } catch { toast('Не удалось прочитать план из ссылки'); }
    history.replaceState(null, '', location.pathname);
  } else {
    const s = store.get(KEY);
    if (s?.days) plan = unslim(s.days);
    if (plan.days.some(d => d.id === h)) cur = h;
  }
  banner(); statics(); render(); vb = target(); draw();
  new ResizeObserver(() => { vb = target(); draw(); }).observe(svg);
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (plan.days.some(d => d.id === id) && id !== cur) setDay(id); });
}
boot().catch(err => { $('#plan').innerHTML = `<p>Не удалось загрузить данные: ${esc(err.message)}. Обновите страницу.</p>`; });
}
