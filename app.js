'use strict';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const uid = p => p + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36) + (b >> 4).toString(16)).join('');
const P = { home: 'M4 20V10m5 10V4m6 16v-8m5 8V7', check: 'm4 12 5 5L20 6', plus: 'M12 5v14M5 12h14', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', more: 'M4 7h16M4 12h16M4 17h16', back: 'm14 6-6 6 6 6', next: 'm10 6 6 6-6 6', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', x: 'M6 6l12 12M18 6 6 18', re: 'M20 11a8 8 0 1 0-2 6m2-11v5h-5', ask: 'M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2.2M12 17.5v.01' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

// ---------- money and dates ----------
const rs = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const rk = n => n >= 1e7 ? '₹' + +(n / 1e7).toFixed(1) + 'Cr' : n >= 1e5 ? '₹' + +(n / 1e5).toFixed(1) + 'L' : n >= 1e4 ? '₹' + +(n / 1e3).toFixed(1) + 'K' : '₹' + n.toLocaleString('en-IN');
const D = s => new Date(s + 'T00:00:00Z'), iso = d => d.toISOString().slice(0, 10), plus = (s, n) => iso(new Date(+D(s) + n * 864e5));
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const fm = (s, o) => D(s).toLocaleDateString('en-IN', { timeZone: 'UTC', ...o });
const dd = s => s === today() ? 'Today' : s === plus(today(), -1) ? 'Yesterday' : fm(s, { weekday: 'short', day: 'numeric', month: 'short', ...(s.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }) });
const at = t => t ? new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const mEnd = s => iso(new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0)));
const mAdd = (s, n) => iso(new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1 + n, 1)));
const S = { t: mem('kharcha-t'), d: null, per: { k: 'month', from: '', to: '' }, sel: {}, store: mem('kharcha-s') || '', f: {}, open: {}, tab: {}, q: '', form: null, busy: 0, thumbs: {}, qk: 'Uploaded' };
const me = () => S.d?.me || {}, boss = () => ['manager', 'owner'].includes(me().role), sees = () => me().role !== 'staff';

function setPer(k, n = 0) { // n moves the period back or forward
  const t = today(), p = S.per;
  if (k === 'custom') { S.per = { k, from: p.from, to: p.to }; return; }
  let f = p.k === k && n ? p.from : t;
  if (k === 'day') f = plus(f, n), S.per = { k, from: f, to: f };
  if (k === 'week') { f = plus(f, -((D(f).getUTCDay() + 6) % 7) + 7 * n); S.per = { k, from: f, to: plus(f, 6) }; }
  if (k === 'month') { f = mAdd(f, n); S.per = { k, from: f, to: mEnd(f) }; }
  if (k === 'year') { const y = +f.slice(0, 4) - (+f.slice(5, 7) < 4 ? 1 : 0) + n; S.per = { k, from: y + '-04-01', to: y + 1 + '-03-31' }; }
  S.sel = {};
}
setPer('month');
function perName(p = S.per) {
  if (p.k === 'day') return dd(p.from); if (p.k === 'month') return fm(p.from, { month: 'long', year: 'numeric' });
  if (p.k === 'year') return 'April ' + p.from.slice(0, 4) + ' to March ' + p.to.slice(0, 4);
  return fm(p.from, { day: 'numeric', month: 'short' }) + ' to ' + fm(p.to, { day: 'numeric', month: 'short', year: 'numeric' });
}
function prevPer() { // same number of days just before, so a half-finished month is compared fairly
  const p = S.per, end = p.to > today() ? (p.from > today() ? p.from : today()) : p.to, whole = end === p.to, n = (D(end) - D(p.from)) / 864e5;
  let f = p.k === 'month' ? mAdd(p.from, -1) : p.k === 'year' ? (+p.from.slice(0, 4) - 1) + p.from.slice(4) : p.k === 'week' ? plus(p.from, -7) : plus(p.from, -n - 1);
  let t = plus(f, n); if (p.k === 'month') { const e = mEnd(f); if (whole || t > e) t = e; } if (p.k === 'year' && whole) t = plus(p.from, -1);
  return { pf: f, pt: t, whole };
}

// ---------- talking to the server ----------
async function call(fn, a = {}, quiet) {
  if (!quiet) { S.busy++; bar(); }
  const c = new AbortController(), to = setTimeout(() => c.abort(), 90000);
  try {
    const body = JSON.stringify({ fn, a, t: S.t });
    const r = window.DEMO ? JSON.parse(await window.DEMO(body)) : await (await fetch(window.API, { method: 'POST', body, signal: c.signal })).json();
    if (r.ok) return r.v;
    if (r.code === 'signin') { out(); throw { say: 'Please sign in again.' }; }
    if (r.code === 'pin') { S.must = true; render(); }
    if (r.code === 'changed') refresh();
    throw r;
  } catch (e) { throw e.say !== undefined || e.code === 'pin' ? e : { say: navigator.onLine ? 'The app could not reach the server. Please try again.' : 'There is no internet on this phone. Please try again when it is back.' }; }
  finally { clearTimeout(to); if (!quiet) { S.busy--; bar(); } }
}
function bar() { let b = $('.load'); if (S.busy && !b) document.body.insertAdjacentHTML('beforeend', '<div class="load"></div>'); if (!S.busy) b?.remove(); }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3800); }
function out() { S.t = null; S.d = null; S.thumbs = {}; S.form = null; S.must = false; S.store = ''; mem('kharcha-s', null); mem('kharcha-t', null); closeD(); render(); }
function entered(v) { S.t = v.t; mem('kharcha-t', v.t); S.must = v.mustChange; S.d = null; if (S.must) return render(); location.hash = '#home'; refresh(); }
let seq = 0;
async function refresh(quiet) {
  const n = ++seq, { pf, pt } = prevPer();
  try { const d = await call('data', { from: S.per.from, to: S.per.to, pf, pt, id: location.hash.startsWith('#e/') ? location.hash.slice(3) : '' }, quiet); if (n !== seq) return; S.d = d; S.err = ''; if (S.store && (d.me.role === 'staff' || (S.store !== '-' && !d.stores.some(s => s.name === S.store)))) S.store = ''; if (!quiet || !typing()) render(); badge(); }
  catch (e) { if (n !== seq) return; if (!S.d) { S.err = e.say; render(); } else if (!quiet && e.say) toast(e.say); }
}
const typing = () => $('dialog[open]') || route().v === 'add' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
function put(x) { const i = S.d.list.findIndex(y => y.id === x.id); i < 0 ? S.d.list.unshift(x) : S.d.list[i] = x; }
function badge() { try { const n = todo().length; n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.(); } catch { } }
async function thumbs() {
  const ids = [...new Set($$('[data-th]').map(e => e.dataset.th))].filter(i => !(i in S.thumbs)).slice(0, 40);
  paintT(); if (!ids.length) return;
  ids.forEach(i => { S.thumbs[i] = ''; });
  try { Object.assign(S.thumbs, await call('thumbs', { ids }, true)); paintT(); if ($$('[data-th]').some(e => !(e.dataset.th in S.thumbs))) thumbs(); } catch { ids.forEach(i => { delete S.thumbs[i]; }); }
}
function paintT() { $$('[data-th]').forEach(e => { const u = S.thumbs[e.dataset.th]; if (u) { e.style.backgroundImage = `url(${u})`; const s = $('svg', e); if (s) s.style.display = 'none'; } }); }

// ---------- stores ----------
const inS = s => !S.store || (S.store === '-' ? !s : s === S.store), sName = s => s || 'No store';
const shops = () => S.d.stores.filter(s => s.active || S.d.list.some(x => x.store === s.name));
function storeBar() { // '-' stands for older entries that have no store yet
  const l = shops().map(s => [s.name, s.name]); if (S.store === '-' || S.d.list.some(x => !x.store)) l.push(['-', 'No store']);
  return l.length < 2 ? '' : `<div class="seg shops" role="group" aria-label="Store">${[['', 'All stores'], ...l].map(([k, n]) => `<button class="chip" data-do="store" data-k="${esc(k)}" aria-pressed="${k === S.store}">${esc(n)}</button>`).join('')}</div>`;
}
const storeSel = (v, all) => `<select name="store" ${all ? '' : 'required'}><option value="">${all || 'Choose'}</option>${S.d.stores.filter(s => s.active || s.name === v).map(s => `<option ${s.name === v ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>`;

// ---------- lists ----------
const inPer = x => x.date >= S.per.from && x.date <= S.per.to, live = x => x.status !== 'Rejected' && x.status !== 'Cancelled';
const sum = l => l.reduce((a, x) => a + x.amount, 0);
const canCheck = x => boss() && (me().role === 'owner' || x.byId !== me().id);
const todo = () => !S.d ? [] : boss() ? S.d.list.filter(x => canCheck(x) && ['Uploaded', 'Verified'].includes(x.status)) : S.d.list.filter(x => x.byId === me().id && x.status === 'Question');
const stI = { Uploaded: '', Question: '? ', Verified: '✓ ', Approved: '✓✓ ', Rejected: '' };
const st = s => `<span class="st ${s}">${stI[s] || ''}${s}</span>`;
function row(x) {
  const p = x.photos.find(p => p.kind === 'item') || x.photos[0];
  return `<li><button class="ex" data-go="e/${x.id}"><span class="im" ${p ? `data-th="${p.id}"` : ''}>${ic('cam')}</span><b>${esc(x.item)}</b><span class="a num">${rs(x.amount)}</span><span class="d">${esc(sName(x.store))}<br>${esc(x.sub || x.head)}${sees() ? ', ' + esc(x.by) : ''}</span><span class="s">${st(x.status)}</span></button></li>`;
}
function byDay(l) {
  const g = {}; l.forEach(x => (g[x.date] = g[x.date] || []).push(x));
  return Object.keys(g).sort().reverse().map(d => `<section><p class="day"><span>${dd(d)}</span><span class="num">${rs(sum(g[d].filter(live)))}</span></p><ul class="list">${g[d].sort((a, b) => a.at < b.at ? 1 : -1).map(row).join('')}</ul></section>`).join('');
}
const empty = (t, b = '') => `<div class="card empty"><p class="mut">${t}</p>${b}</div>`;
const addB = '<button class="btn main" data-go="add">' + ic('plus') + 'Add expense</button>';
function period() {
  return `<div class="period"><button class="btn" data-do="per" data-n="-1" aria-label="Earlier" ${S.per.k === 'custom' ? 'disabled' : ''}>${ic('back')}</button><select class="in" id="per" aria-label="Period">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Financial year'], ['custom', 'Choose dates']].map(([k, n]) => `<option value="${k}" ${k === S.per.k ? 'selected' : ''}>${k === S.per.k ? perName() : n}</option>`).join('')}</select><button class="btn" data-do="per" data-n="1" aria-label="Later" ${S.per.k === 'custom' || S.per.to >= today() ? 'disabled' : ''}>${ic('next')}</button></div>`;
}

// ---------- charts ----------
function nice(m) { const p = 10 ** Math.floor(Math.log10(m || 1)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(k => k * p).find(v => v >= m); }
function columns(id, pts, what) { // pts: [key, value, short label, full label, count]
  const top = nice(Math.max(...pts.map(p => p[1]), 1)), best = pts.reduce((a, p) => p[1] > a[1] ? p : a, pts[0]), cur = pts.find(p => p[0] === S.sel[id]), s = cur || best;
  const step = Math.ceil(pts.length / 7);
  if (S.tab[id]) return `<table><tr><th>${what}</th><th>Spent</th></tr>${pts.filter(p => p[1]).map(p => `<tr><td>${p[3]}</td><td>${rs(p[1])}</td></tr>`).join('')}</table>`;
  return `<div class="bars"><div class="ax">${[0, .5, 1].map(f => `<span style="bottom:${f * 100}%">${rk(top * f)}</span>`).join('')}</div><div class="plot ${cur ? 'sel' : ''}"><i class="g" style="top:0"></i><i class="g" style="top:50%"></i>${pts.map(p => `<button data-do="bar" data-c="${id}" data-k="${p[0]}" aria-pressed="${p[0] === S.sel[id]}" aria-label="${p[3]}: ${rs(p[1])}"><span style="height:${p[1] / top * 100}%"></span></button>`).join('')}</div><div class="xl">${pts.map((p, i) => `<span>${i % step ? '' : p[2]}</span>`).join('')}</div></div>
  <div class="read" id="read-${id}"><span>${cur ? '' : 'Highest: '}${s[3]}, <b>${rs(s[1])}</b></span><button class="btn txt" data-do="see" data-c="${id}" data-k="${s[0]}">See expenses</button></div>`;
}
const tabB = id => `<button class="btn txt sm" data-do="tab" data-c="${id}">${S.tab[id] ? 'Show chart' : 'Show table'}</button>`;
function groups(l, key) { const g = {}; l.forEach(x => { const k = key(x) || 'Not given'; (g[k] = g[k] || { k, v: 0, n: 0, l: [] }).v += x.amount; g[k].n++; g[k].l.push(x); }); return Object.values(g).sort((a, b) => b.v - a.v); }
function hbars(l, key, f, max = 6) { const g = groups(l, key), m = g[0]?.v || 1; return `<ul class="hb">${g.slice(0, S.open[f] ? 99 : max).map(x => `<li><button data-do="filt" data-f="${f}" data-k="${esc(x.k)}"><b>${esc(x.k)}</b><span class="num">${rs(x.v)}</span><span class="t"><i style="width:${x.v / m * 100}%"></i></span></button></li>`).join('')}</ul>${g.length > max ? `<button class="btn txt" data-do="open" data-k="${f}">${S.open[f] ? 'Show fewer' : 'Show all ' + g.length}</button>` : ''}`; }

// ---------- screens ----------
const V = {};
V.home = () => sees() ? dash() : staffHome();
function inst() {
  const alone = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  return alone || window.DEMO || mem('kharcha-ni') || !(S.ev || /iPhone|iPad/.test(navigator.userAgent)) ? '' : `<div class="inst"><span>Keep Kharcha on your phone</span><button class="btn" data-do="install">Install</button><button class="btn txt" data-do="noinst">Not now</button></div>`;
}
function staffHome() {
  const l = S.d.list.filter(x => x.byId === me().id), q = l.filter(x => x.status === 'Question'), p = S.d.people[0] || {}, m = l.filter(inPer), w = m.filter(x => ['Uploaded', 'Verified'].includes(x.status));
  return inst() + `<section class="cover hero"><p>Your expenses, ${perName()}</p><p class="big">${rs(sum(m.filter(live)))}</p><div class="stat3"><div><b>${rs(sum(m.filter(x => x.status === 'Approved')))}</b><span>Approved</span></div><div><b>${rs(sum(w))}</b><span>Waiting for manager</span></div>${p.given ? `<div><b>${rs(Math.abs(p.given - p.spent))}</b><span>${p.given >= p.spent ? 'Cash in hand' : 'To be paid to you'}</span></div>` : ''}</div></section>
  <button class="btn main wide" style="min-height:58px;font-size:20px" data-go="add">${ic('plus')}Add expense</button>` +
    (q.length ? `<section><p class="day">Please answer</p><ul class="list">${q.map(row).join('')}</ul></section>` : '') + period() + (byDay(m.filter(x => x.status !== 'Question')) || (q.length ? '' : empty('Nothing added for ' + perName() + ' yet.')));
}
function dash() {
  const l = S.d.list.filter(x => inPer(x) && live(x) && inS(x.store)), tot = sum(l), ap = l.filter(x => x.status === 'Approved'), wait = l.filter(x => x.status === 'Uploaded' || x.status === 'Verified'), q = l.filter(x => x.status === 'Question');
  const prev = {}; S.d.prevS.forEach(([s, h, v]) => { if (inS(s)) prev[h] = (prev[h] || 0) + v; });
  const pv = prevPer(), ptot = Object.values(prev).reduce((a, b) => a + b, 0), df = tot - ptot, pc = ptot ? Math.round(Math.abs(df) / ptot * 100) : 0;
  const pn = S.per.k === 'month' && pv.whole ? fm(pv.pf, { month: 'long' }) : pv.pf === pv.pt ? dd(pv.pf) : fm(pv.pf, { day: 'numeric', month: 'short' }) + ' to ' + fm(pv.pt, { day: 'numeric', month: 'short' });
  const cmp = !ptot ? '' : !pc ? `About the same as ${pn}` : `<span class="${df > 0 ? 'up' : 'dn'}">${pc}% ${df > 0 ? 'more' : 'less'}</span> than ${pn} (${rs(ptot)})`;
  const td = S.d.list.filter(x => live(x) && inS(x.store) && x.date === S.d.today), showT = S.per.k !== 'day' && S.per.to >= S.d.today && S.per.from <= S.d.today;
  const days = (D(S.per.to) - D(S.per.from)) / 864e5 + 1, pts = [];
  if (days > 62) for (let m = S.per.from.slice(0, 7) + '-01'; m <= S.per.to; m = mAdd(m, 1)) pts.push([m, sum(l.filter(x => x.date.slice(0, 7) === m.slice(0, 7))), fm(m, { month: 'short' }), fm(m, { month: 'long', year: 'numeric' })]);
  else if (days > 1) for (let d = S.per.from; d <= S.per.to; d = plus(d, 1)) pts.push([d, sum(l.filter(x => x.date === d)), days > 7 ? String(+d.slice(8)) : fm(d, { weekday: 'short' }), fm(d, { weekday: 'short', day: 'numeric', month: 'short' })]);
  const hs = groups(l, x => x.head), mx = hs[0]?.v || 1;
  const heads = hs.map(h => { const lim = S.per.k === 'month' ? limitOf(h.k) : 0, was = prev[h.k] || 0, ch = was ? Math.round((h.v - was) / was * 100) : 0, o = S.open['h:' + h.k], ss = groups(h.l, x => x.sub || 'No sub-head');
    return `<li><button data-do="open" data-k="${esc('h:' + h.k)}" aria-expanded="${!!o}"><b>${esc(h.k)}</b><span class="num">${rs(h.v)}</span><span class="t"><i style="width:${h.v / mx * 100}%"></i></span><span class="mut sm">${Math.round(h.v / tot * 100)}% of total${lim ? (h.v > lim ? `, <b style="color:var(--q)">over the ${rs(lim)} limit by ${rs(h.v - lim)}</b>` : `, ${rs(lim - h.v)} left of ${rs(lim)}`) : ''}</span><span class="mut sm">${ch ? `<span class="${ch > 0 ? 'up' : 'dn'}">${Math.abs(ch)}%</span>` : ''}</span></button>${o ? `<div class="subs"><ul class="hb">${ss.map(s => `<li><button data-do="filt" data-f="sub" data-k="${esc(s.k === 'No sub-head' ? '' : s.k)}" data-h="${esc(h.k)}"><span>${esc(s.k)}</span><span class="num">${rs(s.v)}</span><span class="t"><i style="width:${s.v / h.v * 100}%"></i></span></button></li>`).join('')}</ul><button class="btn txt" data-do="filt" data-f="head" data-k="${esc(h.k)}">See all ${h.n} expense${h.n > 1 ? 's' : ''}</button></div>` : ''}</li>`; }).join('');
  const tr = S.d.trend.map(([m]) => [m, S.d.trendS.reduce((a, r) => r[1] === m && inS(r[0]) ? a + r[2] : a, 0)]).map(([m, v]) => [m + '-01', v, fm(m + '-01', { month: 'short' }), fm(m + '-01', { month: 'long', year: 'numeric' })]);
  return inst() + storeBar() + period() + `<section class="cover hero"><p>${S.store && S.store !== '-' ? esc(S.store) + ', spent' : 'Spent'} in ${S.per.k === 'day' ? 'the day, ' : ''}${perName()}</p><p class="big">${rs(tot)}</p><p>${cmp || l.length + ' expense' + (l.length === 1 ? '' : 's')}</p><div class="stat3"><button data-do="filt" data-f="st" data-k="Approved"><b>${rs(sum(ap))}</b><span>${ap.length} approved</span></button><button data-do="filt" data-f="st" data-k="wait"><b>${rs(sum(wait))}</b><span>${wait.length} waiting</span></button><button data-do="filt" data-f="st" data-k="Question"><b>${rs(sum(q))}</b><span>${q.length} with a question</span></button></div></section>` +
    (showT ? `<button class="card head" data-do="seeday" data-k="${S.d.today}"><span><b>Today</b><br><span class="mut">${td.length ? td.length + ' expense' + (td.length > 1 ? 's' : '') : 'Nothing added yet'}</span></span><b style="font-size:26px">${rs(sum(td))}</b></button>` : '') +
    (!l.length ? empty('No expenses in this period.', me().role === 'viewer' ? '' : addB) : `<div class="cols">${S.store ? '' : byStore(l, hs)}${pts.length ? `<section class="card span"><div class="head"><h2>${days > 62 ? 'Month by month' : 'Day by day'}</h2>${tabB('d')}</div>${columns('d', pts, days > 62 ? 'Month' : 'Day')}</section>` : ''}
    <div class="stack"><section class="card"><h2>By head</h2><ul class="hb">${heads}</ul></section></div>
    <div class="stack"><section class="card"><h2>Who spent it</h2>${hbars(l, x => x.by, 'by')}</section>
    <section class="card"><h2>Who asked for it</h2>${hbars(l, x => x.askedBy, 'asked')}</section>
    <section class="card"><h2>Largest expenses</h2><ul class="list" style="margin-inline:-14px">${[...l].sort((a, b) => b.amount - a.amount).slice(0, 5).map(row).join('')}</ul></section></div></div>`) +
    `<section class="card"><div class="head"><h2>Last 12 months</h2>${tabB('m')}</div>${columns('m', tr, 'Month')}</section><div class="btns"><button class="btn" data-do="share">Share summary</button><button class="btn" data-do="csv">Download for Excel</button></div>`;
}
const limitOf = n => { const h = S.d.heads.find(z => z.name === n); return !h || S.store === '-' ? 0 : S.store ? h.limits[S.d.stores.find(s => s.name === S.store)?.id] || 0 : h.limit; };
function byStore(l, hs) {
  const g = groups(l, x => x.store || '-'), tot = sum(l), on = [...new Set([...shops().map(s => s.name), ...g.map(x => x.k)])]; if (on.length < 2) return '';
  const v = (s, h) => sum(l.filter(x => (x.store || '-') === s && (!h || x.head === h))), m = Math.max(...on.map(s => v(s)), 1);
  return `<section class="card span"><h2>By store</h2><ul class="hb">${on.map(s => `<li><button data-do="store" data-k="${esc(s)}"><b>${s === '-' ? 'No store' : esc(s)}</b><span class="num">${rs(v(s))}</span><span class="t"><i style="width:${v(s) / m * 100}%"></i></span><span class="mut sm">${Math.round(v(s) / tot * 100)}% of total</span><span></span></button></li>`).join('')}</ul><div class="wide"><table class="cmp"><tr><th>Head</th>${on.map(s => `<th>${s === '-' ? 'No store' : esc(s)}</th>`).join('')}</tr>${hs.map(h => `<tr><td>${esc(h.k)}</td>${on.map(s => `<td>${v(s, h.k) ? rs(v(s, h.k)) : '<span class="mut">₹0</span>'}</td>`).join('')}</tr>`).join('')}</table></div></section>`;
}
V.check = () => {
  const c = { Uploaded: [], Verified: [], Question: [] }; S.d.list.forEach(x => { if (c[x.status] && inS(x.store) && (canCheck(x) || !boss())) c[x.status].push(x); });
  const own = me().role === 'manager' ? S.d.list.filter(x => x.byId === me().id && x.status === 'Uploaded').length : 0;
  const l = c[S.qk].sort((a, b) => a.at > b.at ? 1 : -1), T = { Uploaded: 'To verify', Verified: 'To approve', Question: 'Waiting for reply' };
  return storeBar() + `<div class="seg" role="group" aria-label="Stage">${Object.keys(T).map(k => `<button class="chip" data-do="qk" data-k="${k}" aria-pressed="${k === S.qk}">${T[k]} (${c[k].length})</button>`).join('')}</div>` +
    (own ? `<p class="mut">${own} that you added yourself ${own > 1 ? 'are' : 'is'} waiting for the owner.</p>` : '') +
    (S.qk === 'Verified' && l.length > 1 && boss() ? `<button class="btn ok" data-do="many">Approve all ${l.length} (${rs(sum(l))})</button>` : '') +
    (l.length ? `<ul class="list">${l.map(row).join('')}</ul>` : empty({ Uploaded: 'Nothing to verify. New expenses from staff will appear here.', Verified: 'Nothing waiting for approval.', Question: 'No open questions.' }[S.qk]));
};
function filtered() {
  const f = S.f, q = S.q.toLowerCase();
  return S.d.list.filter(x => inPer(x) && inS(x.store) && (!f.st || (f.st === 'wait' ? ['Uploaded', 'Verified'].includes(x.status) : x.status === f.st)) && (!f.head || x.head === f.head) && (f.sub === undefined || x.sub === f.sub) && (!f.by || x.by === f.by) && (!f.asked || x.askedBy === f.asked) && (!f.from || (x.date >= f.from && x.date <= f.to)) && (!q || [x.item, x.shop, x.billNo, x.note, x.by, x.askedBy, x.head, x.sub, x.store, x.amount].join(' ').toLowerCase().includes(q)));
}
V.list = () => {
  const f = S.f, l = S.d.list.filter(x => inPer(x) && inS(x.store)), opt = (k, n, a) => `<select class="in" data-filt="${k}" aria-label="${n}"><option value="">${n}</option>${a.map(([v, t]) => `<option value="${esc(v)}" ${f[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`, u = k => [...new Set(l.map(x => x[k]))].filter(Boolean).sort().map(x => [x, x]);
  const extra = [f.from && (f.from === f.to ? dd(f.from) : 'Chosen month'), f.sub !== undefined && (f.sub || 'No sub-head'), f.asked && 'Asked by ' + f.asked].filter(Boolean);
  return storeBar() + period() + `<input class="in" type="search" id="q" placeholder="Search item, shop, bill no. or person" aria-label="Search" value="${esc(S.q)}"><div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">${opt('head', 'All heads', u('head'))}${opt('st', 'Any status', [['wait', 'Waiting'], ...['Uploaded', 'Question', 'Verified', 'Approved', 'Rejected'].map(x => [x, x])])}${sees() ? opt('by', 'All staff', u('by')) : ''}</div>${extra.length || Object.values(f).some(Boolean) ? `<div class="chips">${extra.map(e => `<span class="chip">${esc(e)}</span>`).join('')}<button class="btn txt" data-do="clear">Clear filters</button></div>` : ''}<div id="res" style="display:grid;gap:16px">${results()}</div>`;
};
function results() { const l = filtered(); return l.length ? `<p class="head"><b>${l.length} expense${l.length > 1 ? 's' : ''}, ${rs(sum(l.filter(live)))}</b><button class="btn txt" data-do="csv">Download for Excel</button></p>` + byDay(l) : empty('No expenses match.'); }
V.e = id => {
  const x = S.d.list.find(y => y.id === id); if (!x) return empty('This expense is not in the period you are viewing.', '<button class="btn" data-go="list">Go to expenses</button>');
  const c = canCheck(x), own = x.byId === me().id, ed = ['Uploaded', 'Question'].includes(x.status) && (own || boss());
  const fl = x.flags.map(f => f.k === 'nobill' ? '' : `<div class="flag"><span>${{ photo: 'The same photo is on another expense', same: 'Looks the same as another expense', late: 'Added ' + f.n + ' days after the purchase' }[f.k]}</span>${f.id ? `<button class="btn txt" style="color:inherit;text-decoration:underline" data-go="e/${f.id}">Compare</button>` : ''}</div>`).join('');
  const F = [['Store', sName(x.store)], ['Head', x.head + (x.sub ? '\n' + x.sub : '')], ['Date', dd(x.date)], ['Asked by', x.askedBy], ['Bought by', x.by], ['Shop', x.shop], ['Bill no.', x.billNo], ['No bill', x.noBill], ['Details', x.note], ['Verified', x.vBy && x.vBy + ', ' + at(x.vAt)], ['Approved', x.aBy && x.aBy + ', ' + at(x.aAt)]].filter(f => f[1]);
  const K = { Uploaded: 'uploaded this', Question: 'asked', Reply: 'replied', Verified: 'verified it', Approved: 'approved it', Rejected: 'rejected it', Changed: 'made a change', Reopened: 'reopened it', Cancelled: 'removed it' };
  let a = '';
  if (c && ['Uploaded', 'Verified', 'Question'].includes(x.status)) a = `<div class="dock"><div class="btns">${x.status === 'Uploaded' ? '<button class="btn main" data-do="act" data-k="verify">' + ic('check') + 'Verify</button><button class="btn ok" data-do="act" data-k="approve">Verify and approve</button>' : x.status === 'Verified' ? '<button class="btn ok" data-do="act" data-k="approve">' + ic('check') + 'Approve</button>' : ''}</div><div class="btns"><button class="btn" data-do="say" data-k="ask">Ask a question</button><button class="btn" data-do="say" data-k="reject">Reject</button></div></div>`;
  else if (own && x.status === 'Question') a = `<div class="dock"><div class="btns"><button class="btn main" data-do="say" data-k="reply">Reply</button><button class="btn" data-go="edit/${x.id}">Change details</button></div></div>`;
  else if (me().role === 'owner' && ['Approved', 'Rejected'].includes(x.status)) a = '<div class="btns"><button class="btn" data-do="say" data-k="reopen">Reopen</button></div>';
  return `<div class="det"><div style="display:grid;gap:16px"><div class="pics">${x.photos.map(p => `<button class="pic" data-do="pic" data-k="${p.id}" ${p.mime === 'application/pdf' ? '' : `data-th="${p.id}"`}>${p.mime === 'application/pdf' ? 'PDF' : ic('cam')}<span>${p.kind === 'bill' ? 'Bill' : 'Product'}</span></button>`).join('')}${x.noBill ? '<div class="pic">No bill</div>' : ''}</div></div>
  <div style="display:grid;gap:16px"><section class="card" style="display:grid;gap:14px"><div class="head"><p class="amt">${rs(x.amount)}</p>${st(x.status)}</div><h2>${esc(x.item)}</h2>${fl}<dl class="fx">${F.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${!x.store && boss() && !ed ? '<div class="btns"><button class="btn" data-do="setstore">Choose the store</button></div>' : ''}${ed ? `<div class="btns"><button class="btn" data-go="edit/${x.id}">Change details</button>${own ? '<button class="btn" data-do="rm">Remove</button>' : ''}</div>` : ''}</section>
  <section class="card"><h2>History</h2><ul class="log">${x.log.map(l => `<li><p><b>${esc(l.name)}</b> ${K[l.kind] || l.kind} <span class="mut sm">${at(l.at)}</span></p>${l.text ? `<p class="say">${esc(l.text)}</p>` : ''}</li>`).join('')}</ul></section>${a}</div></div>`;
};
function formFor(id) {
  if (S.form && S.form.key === (id || 'new')) return;
  const x = id && S.d.list.find(y => y.id === id);
  S.form = { key: id || 'new', id: id || uid('e'), upd: x?.upd, v: x ? { ...x, amount: String(x.amount), no: !!x.noBill } : { store: S.d.stores.find(s => s.active && s.name === S.d.people.find(p => p.id === me().id)?.store)?.name || '', date: today(), head: '', sub: '', no: false }, files: [], kept: x ? x.photos.slice() : [], remove: [] };
}
V.add = id => {
  formFor(id); const F = S.form, v = F.v, hs = S.d.heads.filter(h => h.active || h.name === v.head), h = hs.find(h => h.name === v.head);
  if (me().role === 'viewer') return empty('You can view expenses but not add them.');
  const got = k => [...F.kept.filter(p => p.kind === k).map(p => `<div ${p.mime === 'application/pdf' ? '' : `data-th="${p.id}"`}>${p.mime === 'application/pdf' ? 'PDF' : ''}<button type="button" data-do="unkeep" data-k="${p.id}" aria-label="Remove photo">${ic('x')}</button></div>`), ...F.files.map((p, i) => p.kind !== k ? '' : `<div ${p.thumb ? `style="background-image:url(${p.thumb})"` : ''}>${p.thumb ? '' : 'PDF'}<button type="button" data-do="unfile" data-k="${i}" aria-label="Remove photo">${ic('x')}</button></div>`)].join('');
  const gi = got('item'), gb = got('bill');
  return `<form class="form" id="add" novalidate>
  <div class="f" role="group" aria-label="Store">Which store is it for?<div class="stores">${S.d.stores.filter(s => s.active || s.name === v.store).map(s => `<button type="button" class="chip" data-do="pick" data-k="${esc(s.name)}" aria-pressed="${s.name === v.store}">${esc(s.name)}</button>`).join('')}</div></div>
  <div class="shots"><div><label class="shot">${ic('cam')}Product photo<small>${gi ? 'Add another' : 'Take or choose'}</small><input type="file" accept="image/*" multiple data-kind="item"></label></div><div><label class="shot">${ic('bill')}Bill photo<small>${gb ? 'Add another' : 'Photo or PDF'}</small><input type="file" accept="image/*,application/pdf" multiple data-kind="bill"></label></div></div>
  ${gi || gb ? `<div class="grid2"><div class="got">${gi}</div><div class="got">${gb}</div></div>` : ''}
  ${gb ? '' : `<div><label class="tick"><input type="checkbox" name="no" ${v.no ? 'checked' : ''}>There is no bill</label>${v.no ? `<label class="f">Why is there no bill?<input name="noBill" maxlength="200" value="${esc(v.noBill)}" placeholder="For example, auto fare"></label>` : ''}</div>`}
  <label class="f">Amount paid<span class="rupee"><input name="amount" inputmode="decimal" autocomplete="off" value="${esc(v.amount)}" placeholder="0"></span></label>
  <label class="f">What was bought?<input name="item" maxlength="120" value="${esc(v.item)}" placeholder="For example, 2 LED bulbs" autocomplete="off"></label>
  <div class="f" role="group" aria-label="Head">Which head?<div class="chips">${hs.map(x => `<button type="button" class="chip" data-do="head" data-k="${esc(x.name)}" aria-pressed="${x.name === v.head}">${esc(x.name)}</button>`).join('')}</div></div>
  ${h?.subs.length ? `<div class="f" role="group" aria-label="Sub-head">What type in ${esc(h.name)}?<div class="chips">${h.subs.map(s => `<button type="button" class="chip" data-do="sub" data-k="${esc(s)}" aria-pressed="${s === v.sub}">${esc(s)}</button>`).join('')}</div></div>` : ''}
  <label class="f">Who asked you to buy it?<input name="askedBy" list="names" maxlength="60" value="${esc(v.askedBy)}" autocomplete="off" placeholder="Name"></label><datalist id="names">${S.d.names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <div class="grid2"><label class="f">Date<input type="date" name="date" max="${today()}" value="${esc(v.date)}"></label><label class="f">Bill number<input name="billNo" maxlength="40" value="${esc(v.billNo)}" placeholder="If any" autocomplete="off"></label></div>
  <label class="f">Shop name<input name="shop" maxlength="100" value="${esc(v.shop)}" placeholder="If any" autocomplete="off"></label>
  <label class="f">Other details<textarea name="note" maxlength="600" placeholder="Where it will be used, or anything the manager should know">${esc(v.note)}</textarea></label>
  <p class="err" role="alert" ${F.err ? '' : 'hidden'}>${esc(F.err)}</p>
  <button class="btn main wide" style="min-height:58px;font-size:20px" ${F.sending ? 'disabled' : ''}>${F.sending ? 'Uploading…' : id ? 'Save changes' : 'Upload expense'}</button></form>`;
};
V.edit = id => V.add(id);
V.more = () => `<section class="card"><ul class="ppl">${[sees() && ['cash', 'Cash given to staff', 'Who holds how much'], boss() && ['heads', 'Heads and sub-heads', 'Add, rename or set a monthly limit'], me().role === 'owner' && ['stores', 'Stores', 'Add or rename a store'], me().role === 'owner' && ['people', 'People', 'Add staff, choose the manager, reset PINs']].filter(Boolean).map(([h, t, s]) => `<li><button data-go="${h}"><span><b>${t}</b><br><span class="mut sm">${s}</span></span>${ic('next')}</button></li>`).join('')}<li><button data-do="pin"><span><b>Change my PIN</b></span>${ic('next')}</button></li></ul></section><p class="mut">Signed in as ${esc(me().name)} (${RN[me().role]})</p><button class="btn" data-do="signout">Sign out</button>`;
const RN = { staff: 'Staff', manager: 'Manager', viewer: 'View only', owner: 'Owner' };
V.cash = () => {
  const pur = p => { let g = 0, s = 0; Object.entries(p.bal).forEach(([k, b]) => { if (inS(k)) { g += b[0]; s += b[1]; } }); return { ...p, given: g, spent: s }; }, cs = S.d.cash.filter(c => inS(c.store));
  const l = S.d.people.map(pur).filter(p => p.given || (p.spent && p.role === 'staff')).sort((a, b) => (b.given - b.spent) - (a.given - a.spent)), hand = l.reduce((a, p) => a + Math.max(0, p.given - p.spent), 0);
  return storeBar() + `<section class="cover hero"><p>${S.store && S.store !== '-' ? esc(S.store) + ', cash' : 'Cash'} with staff now</p><p class="big">${rs(hand)}</p><p>Cash given, less the expenses they uploaded</p></section>${boss() ? `<button class="btn main" data-do="give">${ic('plus')}Record cash given</button>` : ''}` +
    (l.length ? `<section class="card"><h2>By person</h2><ul class="ppl">${l.map(p => `<li><div class="r"><span><b>${esc(p.name)}</b><br><span class="mut sm">Given ${rs(p.given)}, spent ${rs(p.spent)}</span></span><span><b>${rs(Math.abs(p.given - p.spent))}</b><br><span class="sm mut">${p.given >= p.spent ? 'in hand' : 'to be paid to them'}</span></span></div></li>`).join('')}</ul></section>` : empty('No cash recorded yet. Record what you hand to staff and the app keeps their balance.')) +
    (cs.length ? `<section class="card"><h2>Cash given</h2><ul class="ppl">${cs.map(c => `<li><div class="r"><span><b>${esc(c.to)}</b><br><span class="mut sm">${esc(sName(c.store))}<br>${dd(c.date)}, entered by ${esc(c.by)}${c.note ? '<br>' + esc(c.note) : ''}</span></span><span><b>${rs(c.amount)}</b>${me().role === 'owner' ? `<br><button style="display:inline;width:auto;min-height:32px;padding:4px 0;color:var(--pent)" class="sm" data-do="uncash" data-k="${c.id}">Remove</button>` : ''}</span></div></li>`).join('')}</ul></section>` : '');
};
V.people = () => `<button class="btn main" data-do="person">${ic('plus')}Add person</button><section class="card"><ul class="ppl">${[...S.d.people].sort((a, b) => b.active - a.active || a.name.localeCompare(b.name)).map(p => `<li><button data-do="person" data-k="${p.id}"><span><b>${esc(p.name)}</b><br><span class="mut sm">${p.active ? RN[p.role] + (p.store ? ', ' + esc(p.store) : '') : 'Access removed'}, ${p.lastSeen ? 'last signed in ' + at(p.lastSeen) : 'not signed in yet'}</span></span>${ic('next')}</button></li>`).join('')}</ul></section>`;
V.stores = () => `<button class="btn main" data-do="shop">${ic('plus')}Add store</button><section class="card"><ul class="ppl">${S.d.stores.map(s => `<li><button data-do="shop" data-k="${s.id}"><span><b>${esc(s.name)}</b>${s.active ? '' : ' (hidden)'}</span>${ic('next')}</button></li>`).join('')}</ul></section>`;
V.heads = () => `<button class="btn main" data-do="hd">${ic('plus')}Add head</button><section class="card"><ul class="ppl">${[...S.d.heads].sort((a, b) => b.active - a.active).map(h => `<li><button data-do="hd" data-k="${h.id}"><span style="flex:1"><b>${esc(h.name)}</b>${h.active ? '' : ' (hidden)'}${h.limit ? `<span class="mut sm">, ${rs(h.limit)} a month</span>` : ''}<br><span class="mut sm">${esc(h.subs.join(', ') || 'No sub-heads')}</span></span>${ic('next')}</button></li>`).join('')}</ul></section>`;

// ---------- frame ----------
const route = () => { const [v, id] = location.hash.slice(1).split('/'); return { v: V[v] ? v : 'home', id }; };
const TT = { home: () => sees() ? 'Kharcha' : 'Namaste, ' + me().name.split(' ')[0], check: () => 'To check', list: () => 'Expenses', e: () => 'Expense', add: () => 'Add expense', edit: () => 'Change details', more: () => 'More', cash: () => 'Cash given', people: () => 'People', heads: () => 'Heads', stores: () => 'Stores' };
function render() {
  const A = $('#app'), y = scrollY, r = route(), same = render.at === location.hash; render.at = location.hash;
  if (!S.t) { A.className = ''; A.innerHTML = doorV(); return; }
  if (S.must) { A.className = ''; A.innerHTML = pinV(); return; }
  if (!S.d) { A.className = ''; A.innerHTML = `<div class="cover door"><form><h1>Kharcha</h1>${S.err ? `<p>${esc(S.err)}</p><button class="btn main" type="button" data-do="re">Try again</button>` : '<p>Opening your expenses…</p>'}</form></div>`; return; }
  A.className = 'on'; if (r.v !== 'add' && r.v !== 'edit' && S.form && !S.form.sending && S.form.key !== 'new') S.form = null;
  const n = todo().length, sub = ['e', 'edit', 'cash', 'people', 'heads', 'stores'].includes(r.v), t = (h, i, l, c) => `<a href="#${h}" class="${h === 'add' ? 'plus' : ''}" ${r.v === h ? 'aria-current="page"' : ''}>${ic(i)}${l}${c ? `<span class="n" aria-label="${c} waiting">${c}</span>` : ''}</a>`;
  const nav = me().role === 'staff' ? t('home', 'home', 'Home', n) + t('add', 'plus', 'Add') + t('more', 'more', 'More') : t('home', 'home', 'Dashboard') + (boss() ? t('check', 'check', 'To check', n) + t('add', 'plus', 'Add') : '') + t('list', 'list', 'Expenses') + t('more', 'more', 'More');
  A.innerHTML = `<header class="top"><div class="row">${sub ? `<button data-do="back" aria-label="Back">${ic('back')}</button>` : ''}<h1>${esc(TT[r.v]())}</h1><button data-do="re" aria-label="Refresh">${ic('re')}</button></div></header><nav aria-label="Main">${nav}</nav><main>${V[r.v](r.id)}</main>`;
  scrollTo(0, same ? y : 0); thumbs();
}
const doorV = () => S.setup ? `<div class="cover door"><form id="setup"><h1>Kharcha</h1><p>Owner set up. The one-time code is in the "Start here" tab of your Kharcha data sheet.</p><label class="f">One-time code<input name="code" required autocomplete="off" autocapitalize="characters"></label><label class="f">Your name<input name="name" required autocomplete="name"></label><label class="f">Mobile number<input name="mobile" inputmode="numeric" required autocomplete="tel"></label><label class="f">Choose a PIN<input class="pin" name="pin" type="password" inputmode="numeric" maxlength="6" required autocomplete="new-password"><small>4 to 6 digits</small></label><p class="err" role="alert" hidden></p><button class="btn main">Finish set up</button><button class="btn txt" type="button" data-do="setup">Back to sign in</button></form></div>`
  : `<div class="cover door"><form id="signin"><div><h1>Kharcha</h1><p>Cash expenses, with bills</p></div><label class="f">Mobile number<input name="mobile" inputmode="numeric" required autocomplete="username" value="${esc(mem('kharcha-m') || '')}"></label><label class="f">PIN<input class="pin" name="pin" type="password" inputmode="numeric" maxlength="6" required autocomplete="current-password"></label><p class="err" role="alert" hidden></p><button class="btn main">Sign in</button><p><small>New here, or forgot your PIN? Ask the owner to give you one.</small></p><button class="btn txt" type="button" data-do="setup">Owner set up</button></form></div>`;
const pinF = '<label class="f">Present PIN<input class="pin" name="old" type="password" inputmode="numeric" maxlength="6" required autocomplete="current-password"></label><label class="f">New PIN<input class="pin" name="pin" type="password" inputmode="numeric" maxlength="6" required autocomplete="new-password"><small>4 to 6 digits that only you know</small></label><label class="f">New PIN again<input class="pin" name="pin2" type="password" inputmode="numeric" maxlength="6" required autocomplete="new-password"></label><p class="err" role="alert" hidden></p>';
const pinV = () => `<div class="cover door"><form id="newpin"><h1 style="font-size:36px">Choose your own PIN</h1><p>The PIN you were given works only once.</p>${pinF}<button class="btn main">Save PIN</button></form></div>`;

// ---------- dialogs ----------
function dlg(h, cls = '') { closeD(); $('#over').innerHTML = `<dialog class="${cls}">${h}</dialog>`; const d = $('#over dialog'); d.showModal(); d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d && !cls) d.close(); }; return d; }
function closeD() { $('#over dialog')?.close(); $('#over').innerHTML = ''; }
const foot = (b, c = 'main') => `<p class="err" role="alert" hidden></p><div class="btns"><button type="button" class="btn" data-do="x">Cancel</button><button class="btn ${c}">${b}</button></div>`;
const fd = f => Object.fromEntries(new FormData(f));
async function send(form, go) { const b = $('button:not([type=button])', form), e = $('.err', form); if (b.disabled) return; b.disabled = true; e.hidden = true; try { await go(); } catch (x) { if (e.isConnected) { e.textContent = x.say || 'Please try again.'; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); } } finally { b.disabled = false; } }
function ask(title, body, btn, go, c) { const d = dlg(`<form><h2>${title}</h2>${body}${foot(btn, c)}</form>`); $('form', d).onsubmit = e => { e.preventDefault(); send(e.target, () => go(fd(e.target), e.target)); }; return d; }
async function act(k, text) {
  const id = route().id, x = S.d.list.find(y => y.id === id), q = todo().filter(y => y.status === S.qk && inS(y.store)), i = q.findIndex(y => y.id === id), nx = q[i + 1] || q[i - 1];
  const r = await call('act', { id, do: k, text, upd: x.upd }); put(r); badge(); closeD();
  toast({ verify: 'Verified', approve: 'Approved', ask: 'Question sent to ' + x.by, reject: 'Rejected', reply: 'Reply sent', reopen: 'Reopened' }[k]);
  if (boss() && i >= 0 && k !== 'reopen') { if (nx && nx.id !== id) location.replace('#e/' + nx.id); else location.replace('#check'); } else render();
}

// ---------- photos ----------
async function shrink(file, kind) {
  const b64 = b => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(b); });
  if (file.type === 'application/pdf') { if (file.size > 8e6) throw { say: 'This PDF is larger than 8 MB. Take a photo of the bill instead.' }; return { kind, mime: file.type, data: (await b64(file)).split(',')[1], thumb: '' }; }
  const u = URL.createObjectURL(file), im = new Image();
  try { im.src = u; await im.decode(); } catch { URL.revokeObjectURL(u); throw { say: 'This photo could not be opened. Please take it again with the camera.' }; }
  const draw = (m, q) => { const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k); c.height = Math.max(1, im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
  const big = draw(1600, .74), th = draw(320, .6); URL.revokeObjectURL(u);
  return { kind, mime: 'image/jpeg', data: big.split(',')[1], thumb: th.length < 44000 ? th : draw(200, .5) };
}
async function pic(id) {
  const d = dlg('<p style="margin:auto">Opening…</p><button class="btn" data-do="x">Close</button>', 'view');
  try { const r = await call('photo', { id }), b = Uint8Array.from(atob(r.data), c => c.charCodeAt(0)), u = URL.createObjectURL(new Blob([b], { type: r.mime })); if (!d.isConnected) return;
    $('p', d).outerHTML = r.mime === 'application/pdf' ? `<a class="btn" style="position:static;margin:auto" href="${u}" target="_blank" download="bill.pdf">Open the PDF bill</a>` : `<img src="${u}" alt="Photo of the ${S.d.list.flatMap(x => x.photos).find(p => p.id === id)?.kind === 'bill' ? 'bill' : 'product'}">`;
    const i = $('img', d); if (i) i.onclick = () => d.classList.toggle('z'); d.addEventListener('close', () => URL.revokeObjectURL(u)); }
  catch (e) { if (d.isConnected) $('p', d).textContent = e.say; }
}
function keep() { const f = $('#add'); if (f) Object.assign(S.form.v, fd(f), { no: f.no ? f.no.checked : S.form.v.no }); }

// ---------- share and download ----------
function csv() {
  const l = (route().v === 'list' ? filtered() : S.d.list.filter(x => inPer(x) && inS(x.store))).sort((a, b) => a.date < b.date ? -1 : 1), q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [['Date', 'Store', 'Item', 'Amount', 'Head', 'Sub-head', 'Status', 'Bought by', 'Asked by', 'Shop', 'Bill no.', 'No-bill reason', 'Details', 'Verified by', 'Approved by', 'Uploaded at'], ...l.map(x => [x.date, x.store, x.item, x.amount, x.head, x.sub, x.status, x.by, x.askedBy, x.shop, x.billNo, x.noBill, x.note, x.vBy, x.aBy, at(x.at)])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `kharcha-${S.per.from}-to-${S.per.to}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function share() {
  const l = S.d.list.filter(x => inPer(x) && live(x) && inS(x.store)), w = l.filter(x => x.status !== 'Approved');
  const t = `*Cash expenses, ${perName()}*${S.store && S.store !== '-' ? '\n' + S.store : ''}\nTotal: ${rs(sum(l))} (${l.length})\nApproved: ${rs(sum(l) - sum(w))}\nNot yet approved: ${rs(sum(w))}\n\n` + (S.store ? '' : groups(l, x => sName(x.store)).map(g => `${g.k}: ${rs(g.v)}`).join('\n') + '\n\n') + groups(l, x => x.head).map(g => `${g.k}: ${rs(g.v)}`).join('\n');
  try { if (navigator.share) return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; } open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
}

// ---------- taps ----------
const DO = {
  re: () => refresh(), back: () => history.length > 1 ? history.back() : location.hash = '#home', x: closeD, setup: () => { S.setup = !S.setup; render(); },
  per: d => { setPer(S.per.k, +d.n); S.f = { ...S.f, from: undefined, to: undefined }; refresh(); },
  bar: d => { S.sel[d.c] = S.sel[d.c] === d.k ? '' : d.k; render(); }, tab: d => { S.tab[d.c] = !S.tab[d.c]; render(); }, open: d => { S.open[d.k] = !S.open[d.k]; render(); },
  see: d => { S.q = ''; if (d.c === 'm') { S.per = { k: 'month', from: d.k, to: mEnd(d.k) }; S.f = {}; location.hash = '#list'; return refresh(); } const long = (D(S.per.to) - D(S.per.from)) / 864e5 > 61; S.f = { from: d.k, to: long ? mEnd(d.k) : d.k }; location.hash = '#list'; },
  seeday: d => { S.q = ''; S.f = { from: d.k, to: d.k }; location.hash = '#list'; },
  filt: d => { S.q = ''; S.f = { [d.f]: d.k === 'Not given' ? '' : d.k }; if (d.h) S.f.head = d.h; location.hash = '#list'; },
  clear: () => { S.f = {}; S.q = ''; render(); }, qk: d => { S.qk = d.k; render(); }, csv, share, pic: d => pic(d.k),
  act: async (d, b) => { $$('.dock button').forEach(x => { x.disabled = true; }); try { await act(d.k); } catch (e) { toast(e.say); render(); } },
  say: d => { const T = { ask: ['Ask a question', 'Your question', 'Send question'], reject: ['Reject this expense?', 'Why?', 'Reject'], reply: ['Reply to the manager', 'Your reply', 'Send reply'], reopen: ['Reopen this expense?', 'Why?', 'Reopen'] }[d.k]; ask(T[0], `<label class="f">${T[1]}<textarea name="t" maxlength="600" required></textarea></label>`, T[2], v => act(d.k, v.t)); },
  rm: () => ask('Remove this expense?', '<p>It will no longer count anywhere. A record stays in the sheet.</p>', 'Remove', async () => { const id = route().id; await call('act', { id, do: 'cancel' }); S.d.list = S.d.list.filter(x => x.id !== id); closeD(); toast('Removed'); location.replace('#home'); }),
  many: () => { const l = S.d.list.filter(x => x.status === 'Verified' && inS(x.store) && canCheck(x)); ask('Approve all verified expenses?', `<p>${S.store ? esc(S.store === '-' ? 'No store' : S.store) + ': ' : ''}${l.length} expenses, ${rs(sum(l))} in total.</p>`, 'Approve all', async () => { const n = await call('approveMany', { items: l.map(x => ({ id: x.id, upd: x.upd })) }); closeD(); toast(n + ' approved'); refresh(); }, 'ok'); },
  pick: d => { keep(); S.form.v.store = d.k; render(); }, store: d => { S.store = d.k; mem('kharcha-s', d.k || null); S.sel = {}; render(); },
  setstore: () => ask('Which store was this for?', `<label class="f">Store${storeSel('')}</label>`, 'Save', async v => { const r = await call('act', { id: route().id, do: 'store', text: v.store }); put(r); closeD(); toast('Store saved'); render(); refresh(true); }),
  shop: d => { const s = S.d.stores.find(x => x.id === d.k) || { name: '', active: true }; ask(s.id ? esc(s.name) : 'Add store', `<label class="f">Store name<input name="name" required maxlength="60" value="${esc(s.name)}" autocomplete="off"></label>${s.id ? `<label class="tick"><input type="checkbox" name="active" ${s.active ? 'checked' : ''}>Show when adding expenses</label>` : ''}`, 'Save', async v => { await call('saveStore', { id: s.id, name: v.name, active: s.id ? !!v.active : true }); closeD(); toast('Saved'); refresh(); }); },
  head: d => { keep(); const v = S.form.v; if (v.head !== d.k) { v.head = d.k; v.sub = ''; } render(); }, sub: d => { keep(); S.form.v.sub = S.form.v.sub === d.k ? '' : d.k; render(); },
  unkeep: d => { keep(); S.form.remove.push(d.k); S.form.kept = S.form.kept.filter(p => p.id !== d.k); render(); }, unfile: d => { keep(); S.form.files.splice(+d.k, 1); render(); },
  pin: () => ask('Change my PIN', pinF.replace(/<p class="err".*/, ''), 'Save PIN', async v => { if (v.pin !== v.pin2) throw { say: 'The two new PINs are not the same.' }; const r = await call('setPin', v); closeD(); S.t = r.t; mem('kharcha-t', r.t); toast('PIN changed'); }),
  signout: async () => { const t = S.t; call('signOut', { t }, true).catch(() => { }); out(); },
  give: () => { const id = uid('c'); ask('Record cash given', `<label class="f">For which store?${storeSel(S.store)}</label><label class="f">Given to<select name="to" required><option value="">Choose</option>${S.d.people.filter(p => p.active && p.role !== 'viewer' && (me().role === 'owner' || p.id !== me().id)).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label><label class="f">Amount<span class="rupee"><input name="amount" inputmode="decimal" required autocomplete="off"></span></label><label class="f">Date<input type="date" name="date" max="${today()}" value="${today()}" required></label><label class="f">Note<input name="note" maxlength="200" placeholder="If any" autocomplete="off"></label>`, 'Save', async v => { await call('giveCash', { ...v, id, amount: v.amount.replace(/[,\s₹]/g, '') }); closeD(); toast('Cash recorded'); refresh(); }); },
  uncash: d => ask('Remove this cash entry?', '<p>The staff member\'s balance will change.</p>', 'Remove', async () => { await call('cancelCash', { id: d.k }); closeD(); refresh(); }),
  person: d => { const p = S.d.people.find(x => x.id === d.k) || { name: '', role: 'staff', active: true }, self = p.id === me().id;
    ask(p.id ? esc(p.name) : 'Add person', `<label class="f">Name<input name="name" required maxlength="60" value="${esc(p.name)}" autocomplete="off"></label><label class="f">Mobile number<input name="mobile" inputmode="numeric" required value="${esc(p.mobile)}" autocomplete="off"></label><label class="f">What can they do?<select name="role">${[['staff', 'Staff: add and see their own'], ['manager', 'Manager: verify, question and approve'], ['viewer', 'View only: see everything'], ['owner', 'Owner: everything']].map(([k, n]) => `<option value="${k}" ${k === p.role ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Usual store${storeSel(p.store, 'Both stores')}<small>Chosen for them when they add an expense. They can change it.</small></label>${p.id && !self ? `<label class="tick"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}>Can use the app</label><label class="tick"><input type="checkbox" name="resetPin">Give a new PIN</label>` : ''}`, p.id ? 'Save' : 'Add person', async v => {
      const r = await call('savePerson', { id: p.id, name: v.name, mobile: v.mobile, role: v.role, store: v.store, active: p.id && !self ? !!v.active : true, resetPin: !!v.resetPin }); refresh(true).then(render); if (!r.pin) { closeD(); return toast('Saved'); }
      const t = `Namaste ${r.name}, please add your cash expenses in the Kharcha app.\n${location.origin + location.pathname}\nSign in with your mobile number ${r.mobile} and PIN ${r.pin}. You will then choose your own PIN.`;
      dlg(`<form><h2>${esc(r.name)} can now sign in</h2><p>First PIN: <b style="font-size:30px;letter-spacing:.12em">${r.pin}</b></p><p class="mut">It is shown only once. They choose their own PIN after signing in.</p><div class="btns"><button type="button" class="btn" data-do="x">Done</button><a class="btn main" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/91${r.mobile}?text=${encodeURIComponent(t)}">Send on WhatsApp</a></div></form>`); }); },
  hd: d => { const h = S.d.heads.find(x => x.id === d.k) || { name: '', subs: [], limit: 0, active: true }; ask(h.id ? esc(h.name) : 'Add head', `<label class="f">Head<input name="name" required maxlength="60" value="${esc(h.name)}" autocomplete="off"></label><label class="f">Sub-heads<textarea name="subs" style="min-height:130px">${esc(h.subs.join('\n'))}</textarea><small>One on each line</small></label><div class="f">Monthly limits<small>The dashboard shows when a head goes over</small></div>${[['limit', 'All stores together', h.limit], ...S.d.stores.filter(s => s.active).map(s => ['l:' + s.id, s.name, h.limits?.[s.id]])].map(([k, n, x]) => `<label class="f" style="font-weight:500">${esc(n)}<input name="${k}" inputmode="numeric" value="${x || ''}" placeholder="No limit" autocomplete="off"></label>`).join('')}${h.id ? `<label class="tick"><input type="checkbox" name="active" ${h.active ? 'checked' : ''}>Show when adding expenses</label>` : ''}`, 'Save', async v => { await call('saveHead', { id: h.id, name: v.name, subs: v.subs.split('\n'), limit: v.limit.replace(/[,\s₹]/g, ''), limits: { ...h.limits, ...Object.fromEntries(Object.entries(v).filter(([k]) => k.startsWith('l:')).map(([k, x]) => [k.slice(2), x.replace(/[,\s₹]/g, '')])) }, active: h.id ? !!v.active : true }); closeD(); toast('Saved'); refresh(); }); },
  install: async () => { if (S.ev) { S.ev.prompt(); S.ev = null; render(); } else dlg('<form><h2>Add to your iPhone</h2><p>Open this page in Safari, tap the Share button, then tap Add to Home Screen.</p><button type="button" class="btn main" data-do="x">OK</button></form>'); }, noinst: () => { mem('kharcha-ni', '1'); render(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-go]'); if (!b || b.disabled) return; if (b.dataset.go) location.hash = '#' + b.dataset.go; else DO[b.dataset.do](b.dataset, b); });
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault(); const v = fd(f);
  if (f.id === 'signin') send(f, async () => { const r = await call('signIn', v); mem('kharcha-m', v.mobile); entered(r); });
  if (f.id === 'setup') send(f, async () => { const r = await call('ownerSetup', v); S.setup = false; mem('kharcha-m', v.mobile); entered(r); });
  if (f.id === 'newpin') send(f, async () => { if (v.pin !== v.pin2) throw { say: 'The two new PINs are not the same.' }; entered(await call('setPin', v)); });
  if (f.id === 'add') upload();
});
async function upload() {
  keep(); const F = S.form, v = F.v, ed = F.key !== 'new', has = k => F.kept.concat(F.files).some(p => p.kind === k); if (F.sending) return;
  const amount = String(v.amount || '').replace(/[,\s₹]/g, ''), a = { ...v, amount, noBill: v.no ? v.noBill || '' : '' };
  F.err = !v.store ? 'Choose which store this is for.' : !has('item') ? 'Add a photo of the product.' : !has('bill') && !v.no ? 'Add a photo of the bill, or tick "There is no bill".' : !has('bill') && !a.noBill.trim() ? 'Write why there is no bill.' : !(amount > 0) ? 'Enter the amount paid.' : !(v.item || '').trim() ? 'Write what was bought.' : !v.head ? 'Choose a head.' : !(v.askedBy || '').trim() ? 'Write who asked you to buy it.' : F.reading ? 'The photo is still loading. Please wait a moment.' : '';
  const fail = () => { render(); $('#add .err')?.scrollIntoView({ block: 'center' }); }; if (F.err) return fail();
  F.sending = true; render(); scrollTo(0, 1e6);
  const o = {}; ['store', 'date', 'item', 'head', 'sub', 'shop', 'billNo', 'askedBy', 'note'].forEach(k => { o[k] = a[k]; });
  try { const r = await call(ed ? 'editExpense' : 'addExpense', { ...o, amount, noBill: a.noBill, id: F.id, upd: F.upd, photos: F.files, remove: F.remove }); S.form = null; put(r); toast(ed ? 'Changes saved' : rs(r.amount) + ' uploaded'); location.replace('#e/' + r.id); refresh(true); }
  catch (e) { F.sending = false; F.err = e.say + ' Nothing you typed is lost.'; if (route().v === 'add' || route().v === 'edit') fail(); else toast('The expense was not uploaded. Open Add to try again.'); }
}
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'per') { if (t.value !== 'custom') { setPer(t.value); refresh(); } else ask('Choose dates', `<div class="grid2"><label class="f">From<input type="date" name="from" required max="${today()}" value="${S.per.from}"></label><label class="f">To<input type="date" name="to" required value="${S.per.to > today() ? today() : S.per.to}"></label></div>`, 'Show', async v => { if (v.from > v.to) throw { say: 'The first date must come before the last.' }; S.per = { k: 'custom', from: v.from, to: v.to }; S.sel = {}; closeD(); refresh(); }).addEventListener('close', () => render()); }
  else if (t.dataset.filt) { S.f[t.dataset.filt] = t.value || undefined; if (t.dataset.filt === 'head') delete S.f.sub; render(); }
  else if (t.name === 'no') { keep(); render(); }
  else if (t.type === 'file') { keep(); const F = S.form, l = [...t.files]; F.reading = true; F.err = ''; for (const f of l) { if (F.files.length + F.kept.length >= 8) { F.err = 'You can add up to 8 photos.'; break; } try { F.files.push(await shrink(f, t.dataset.kind)); } catch (x) { F.err = x.say; } } F.reading = false; if (S.form === F) { keep(); render(); } }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; $('#res').innerHTML = results(); thumbs(); } });
document.addEventListener('pointerover', e => { const b = e.target.closest?.('.plot button'); if (b && e.pointerType === 'mouse') { const r = $('#read-' + b.dataset.c + ' span'); if (r) { r.textContent = b.getAttribute('aria-label'); $('#read-' + b.dataset.c + ' button').dataset.k = b.dataset.k; } } });
addEventListener('hashchange', () => { closeD(); render(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.ev = e; if (S.d && !typing()) render(); });
addEventListener('beforeunload', e => { if (S.form?.files.length) e.preventDefault(); });
const again = () => { if (S.t && S.d && !S.must && !document.hidden) refresh(true); };
document.addEventListener('visibilitychange', again); setInterval(again, 90000);
if ('serviceWorker' in navigator && !window.DEMO && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
render(); if (S.t) refresh();
