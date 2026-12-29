(function () {
'use strict';
const G = Engine.make(PLANTS), P = G.P, STR = G.COLS, MONTHS = G.MONTHS;
// Plantes retirées du jeu : aussi masquées de l'herbier (entrées conservées dans les données).
const HRET = new Set(); HERB.forEach((h, k) => { if (h.p != null && P[h.p] && P[h.p].retired) HRET.add(k); });
let COLS = 8, ROWS = 6;
function syncDims() { const d = G.dims(S); COLS = d[0]; ROWS = d[1]; }
const KEY = 'jardin-vivant-proto-v2';
// Jusqu'à 3 jardins par compte. Emplacement 0 = clé historique (aucune perte), 1 et 2 = clés suffixées.
const MAXG = 3, MKEY = KEY + '-meta';
function slotKey(i) { return i ? KEY + '-g' + i : KEY; }
function gMeta() { try { const m = JSON.parse(localStorage.getItem(MKEY) || 'null'); if (m && typeof m.active === 'number') return m; } catch (e) {} return { active: 0 }; }
function gActive() { const a = gMeta().active; return a >= 0 && a < MAXG ? a : 0; }
function gSetActive(i) { try { localStorage.setItem(MKEY, JSON.stringify({ active: i })); } catch (e) {} }
function gRaw(i) { try { const t = localStorage.getItem(slotKey(i)); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
let VIS = null;
let S = load() || G.newGame(), ui = { sel: -1, mode: null, confirmDel: false, tool: 'select', delPending: -1 };
S.w = G.climate(S, S.day); syncDims();
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n, d) => Number(n).toFixed(d == null ? 1 : d).replace('.', ',');
function withFamily(o) { if (!o.family) o.family = G.defaultFamily(); return G.fixSave(o); }
const LIVE = !window.__JV_INSTANT && !/[?&]dev\b/.test(location.search);
G.setRhythm(LIVE);
if (LIVE) document.body.classList.add('live');
function realDay() { const d = new Date(); return G.dayOfDate(d.getFullYear(), d.getMonth(), d.getDate()); }
function claimDaily() { if (!LIVE || VIS || S.demo) return; const g = G.dailySeeds(S); if (g && g.length) { S.seedGot = { day: S.day, ids: g }; save(); } }
function briefHtml() {
  const pl = S.grid.filter(c => c && !c.treille && P[c.pid]); if (!pl.length && !(S.seedGot && S.seedGot.day === S.day)) return '';
  const ready = pl.filter(c => c.ready).length, dry = pl.filter(c => c.water < 30).length, sick = pl.filter(c => c.sick).length;
  S.briefFauna = S.briefFauna || {}; const nf = G.FAUNA.filter(a => (S.fauna || {})[a.id] && !S.briefFauna[a.id]); nf.forEach(a => { S.briefFauna[a.id] = 1; });
  const li = [];
  if (S.seedGot && S.seedGot.day === S.day) li.unshift('graine du jour : <b>' + S.seedGot.ids.map(id => P[id].name.toLowerCase()).join(' et ') + '</b> offerte');
  if (ready) li.push('<b>' + ready + '</b> plante' + (ready > 1 ? 's sont prêtes' : ' est prête') + ' à récolter');
  if (dry) li.push('<b>' + dry + '</b> ' + (dry > 1 ? 'ont soif' : 'a soif'));
  if (sick) li.push('<b>' + sick + '</b> ' + (sick > 1 ? 'sont malades' : 'est malade'));
  if (nf.length) li.push('nouveau' + (nf.length > 1 ? 'x' : '') + ' visiteur' + (nf.length > 1 ? 's' : '') + ' : <b>' + nf.map(a => a.n.toLowerCase()).join(', ') + '</b>');
  const st = S.streak || 0;
  return (li.length ? '<ul class="amlist">' + li.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '<p class="note-p">Tout est calme au jardin.</p>') + (st >= 2 ? '<p class="note-p">🌱 <b>' + st + ' jours</b> passés au jardin' + (7 - st % 7 <= 3 ? ' : plus que ' + (7 - st % 7) + (isY() ? ' pour un sac de compost offert.' : ' pour 6 ginkgos offerts.') : '.') + '</p>' : '');
}
/* ---------- météo de chez toi (Open-Meteo, sans compte) : seulement si le joueur l'accepte ; position arrondie (~10 km), gardée sur l'appareil ---------- */
const METEO_K = 'seedkeepers-meteo';
function meteoCfg() { try { const v = localStorage.getItem(METEO_K); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function meteoSet(v) { try { localStorage.setItem(METEO_K, JSON.stringify(v)); } catch (e) {} }
function meteoAsk() {
  modal('La météo de chez toi', '<p class="note-p">Veux-tu que le jeu suive la météo de chez toi ? <b>S’il pleut chez toi, il pleuvra aussi au jardin</b> (et pareil pour l’orage, ou la neige en hiver).</p><p class="note-p">Ton navigateur va te demander ta position. Elle est arrondie à une dizaine de kilomètres et reste sur ton appareil : elle sert seulement à demander la météo du jour au service gratuit Open-Meteo.</p><div class="acts"><button type="button" class="btn primary" data-act="meteo-oui">Oui, suivre ma météo</button><button type="button" class="btn" data-act="meteo-non">Non merci</button></div>');
}
function meteoOn() {
  if (!navigator.geolocation) { toast('Ton navigateur ne donne pas la position : la météo reste celle du jeu.'); meteoSet({ off: 1 }); return; }
  navigator.geolocation.getCurrentPosition(p => { meteoSet({ lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10 }); toast('C’est noté : le jardin suivra la météo de chez toi.'); meteoFetch(true); },
    () => { meteoSet({ off: 1 }); toast('Position refusée : la météo reste celle du jeu. Tu peux changer d’avis dans ta fiche de personnage.'); }, { maximumAge: 864e5, timeout: 15000, enableHighAccuracy: false });
}
let meteoBusy = false;
async function meteoFetch(force) {
  const c = meteoCfg(); if (!c || c.off || c.lat == null || !S || !S.yali || S.demo || meteoBusy) return;
  if (!force && S.realWx && S.realWx.day === S.day) return; meteoBusy = true;
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon + '&daily=precipitation_sum,weather_code&forecast_days=1&timezone=auto'); if (!r.ok) return;
    const j = await r.json(), mm = +((j.daily && j.daily.precipitation_sum || [])[0] || 0), code = +((j.daily && j.daily.weather_code || [])[0] || 0);
    const R = { mm, storm: code >= 95, snow: (code >= 71 && code <= 77) || code === 85 || code === 86 }, sunny = code <= 1, out = G.setRealWx(S, R); if (!out) return;
    const msg = R.snow && out.w.ev === 'neige' ? 'Il neige chez toi aujourd’hui : la neige tombe aussi sur le jardin.' : R.storm ? 'Orage chez toi aujourd’hui : il gronde aussi au-dessus du jardin.' : mm >= .5 ? 'Il pleut chez toi aujourd’hui (' + String(Math.round(mm * 10) / 10).replace('.', ',') + ' mm) : il pleut aussi au jardin' + (out.extra > 0 ? ', la cuve se remplit et les plantes boivent.' : '.') : (sunny ? 'Grand soleil chez toi aujourd’hui : le soleil brille aussi sur le jardin.' : 'Pas de pluie chez toi aujourd’hui : pas de pluie au jardin non plus.');
    S.log = S.log || []; if (!S.log[0] || S.log[0].text !== msg) S.log.unshift({ day: S.day, type: 'good', text: msg }); toast(msg); save(); render();
  } catch (e) { /* pas de réseau : la météo du jeu continue */ } finally { meteoBusy = false; }
}
setInterval(() => { if (!S || !S.yali || !S.chosen || S.demo || !(S.boosters > 0) || ftueOn()) return; const c = meteoCfg(); if (!c) { const l = $('layer'); if (l && !l.innerHTML.trim() && !ui.meteoAsked && (S.day || 0) > (S.born || 0) + 1) { ui.meteoAsked = true; meteoAsk(); } return; } meteoFetch(false); }, 6000);
function catchUp() {
  if (!LIVE || S.demo) return false;
  const rd = realDay(); if (S.day >= rd) return false;
  if (S.day === 0 && !S.grid.some(c => c) && !(S.spots || []).length) { S.day = rd - 1; S.born = rd - 1; if (S.yali) { const d = new Date(); S.calAnchor = { day: rd, ms: Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) }; G.useCalendar(S); } G.nextDay(S, false); return true; } /* le jeu commence à la date du jour */
  let n = rd - S.day; const away = n; if (n > 60) { S.day = rd - 60; n = 60; }
  const before = S.grid.filter(c => c && !c.treille).length;
  S.grace = true; try { for (let k = 1; k <= n; k++) G.nextDay(S, false); } finally { S.grace = false; }
  const left = S.grid.filter(c => c && !c.treille), lost = before - left.length, weak = left.filter(c => c.health < 60).length;
  if (away >= 2) setTimeout(() => { try { modal('Bon retour au jardin', '<p class="note-p">Tu n’es pas venu depuis <b>' + away + ' jours</b>. ' + (S.succV === 2 && weak ? 'Ton jardin t’a attendu et tes plantes ont continué à pousser, mais les intempéries sont passées : <b>' + weak + ' plante' + (weak > 1 ? 's sont affaiblies' : ' est affaiblie') + '</b>. Arrose, paille et soigne-les vite : la prochaine tempête ou sécheresse pourrait les emporter.' : 'Pas d’inquiétude : ton jardin t’a attendu, rien n’est perdu et tes plantes ont continué à pousser.') + '</p>' + briefHtml()); } catch (e) {} }, 900);
  else if (S.briefDay !== S.day) { S.briefDay = S.day; setTimeout(() => { try { const h = briefHtml(); if (h && !$('layer').innerHTML) modal('Bonjour au jardin', h); } catch (e) {} }, 900); }
  return true;
}
function calNote() { if (!LIVE || VIS || S.demo || S.calV3 || !S.grid.some(c => c)) { if (S && !S.demo && !VIS) S.calV3 = 1; return; } S.calV3 = 1; save(); setTimeout(() => { try { if (!$('layer').innerHTML) modal('Les saisons passent encore plus vite', '<p class="note-p">Désormais, <b>une saison dure 14 jours</b> : une année complète se joue en 8 semaines. Tes plantes fleurissent, fructifient, perdent leurs feuilles (sauf les persistantes) et repartent au fil des saisons.</p><p class="note-p">Rien n’est perdu : ton jardin, tes cartes, ta progression et la date du jeu sont conservés. L’herbe repousse plus vite et le paillage dure une année de jeu. Le rythme de pousse des plantes, lui, ne change pas : engrais, compost et mycorhizes accélèrent toujours certaines plantes.</p>'); } catch (e) {} }, 1500); }
function load() { try { const r = load0(); return r ? withFamily(r) : r; } catch (e) { return null; } }
function load0() { try { const t = localStorage.getItem(slotKey(gActive())); if (!t) return null; const o = JSON.parse(t); if (o && o.v === 1 && o.grid && (o.grid.length === G.NCELL || o.grid.length === 120)) { o.mats = Object.assign({ paillage: 0, compost: 0, treille: 0, chemin: 0, pergola: 0, serre: 0, mare: 0, ruche: 0 }, o.mats); o.size = o.size || 0; o.rewarded = o.rewarded || {}; return o; } if (o && o.v === 1 && o.grid && o.grid.length === 48) { const g = Array(G.NCELL).fill(null); o.grid.forEach((c, i) => { g[((i / 8) | 0) * STR + (i % 8)] = c; }); o.grid = g; o.mats = Object.assign({ paillage: 0, compost: 0, treille: 0, chemin: 0, pergola: 0, serre: 0, mare: 0, ruche: 0 }, o.mats); o.size = 0; o.rewarded = {}; return o; } } catch (e) {} return null; }
function save() { if (VIS) return; try { localStorage.setItem(slotKey(gActive()), JSON.stringify(S)); } catch (e) {} cloudDirty(); }
// ----- compte en ligne (projet Supabase de JF Lab, tables jv_*) -----
const CLOUD = { url: 'https://itqvpmdxmzxubhmtezub.supabase.co', key: 'sb_publishable_aUvfqIfrNpQNkDtRIrn5Mg_k6rQDaFM', AK: 'jardin-vivant-auth-carnet', sess: null, timer: null, status: '', last: 0 };
try { CLOUD.sess = JSON.parse(localStorage.getItem(CLOUD.AK) || 'null'); } catch (e) {}
function cloudStore(s) { CLOUD.sess = s; try { if (s) localStorage.setItem(CLOUD.AK, JSON.stringify(s)); else localStorage.removeItem(CLOUD.AK); } catch (e) {} }
async function cloudFetch(path, o) {
  o = o || {}; const h = Object.assign({ apikey: CLOUD.key, 'Content-Type': 'application/json' }, o.headers || {});
  if (o.auth !== false && CLOUD.sess) h.Authorization = 'Bearer ' + CLOUD.sess.access_token;
  const r = await fetch(CLOUD.url + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) { const er = new Error((j && (j.msg || j.message || j.error_description || j.error)) || ('Erreur ' + r.status)); er.status = r.status; throw er; }
  return j;
}
async function cloudRefresh() {
  if (!CLOUD.sess || !CLOUD.sess.refresh_token) return false;
  if (CLOUD.sess.expires_at && Date.now() / 1000 < CLOUD.sess.expires_at - 60) return true;
  try { const j = await cloudFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: CLOUD.sess.refresh_token } }); cloudStore({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || (Date.now() / 1000 + j.expires_in), email: (j.user && j.user.email) || CLOUD.sess.email, uid: (j.user && j.user.id) || CLOUD.sess.uid }); return true; }
  catch (e) { if (e.status === 400 || e.status === 401) cloudStore(null); return false; }
}
function cloudMap(j, email) { return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || (Date.now() / 1000 + j.expires_in), email: (j.user && j.user.email) || email, uid: j.user && j.user.id }; }
async function cloudSignIn(email, pw) { const j = await cloudFetch('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password: pw } }); cloudStore(cloudMap(j, email)); }
async function cloudSignUp(email, pw) { const j = await cloudFetch('/auth/v1/signup', { method: 'POST', auth: false, body: { email, password: pw } }); if (j && j.access_token) { cloudStore(cloudMap(j, email)); return 'ok'; } return 'confirm'; }
// Connexion avec Google (flux « implicite » de Supabase : retour sur la page avec la session dans l'adresse)
function cloudGoogle() { location.href = CLOUD.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(location.origin + location.pathname); }
async function cloudHandleReturn() {
  const h = location.hash || ''; if (!/access_token=|error_description=/.test(h)) return false;
  const q = new URLSearchParams(h.replace(/^#/, '')); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (q.get('error_description')) { toast('Connexion Google impossible : ' + q.get('error_description').replace(/\+/g, ' ')); return true; }
  try {
    const at = q.get('access_token'); const u = await cloudFetch('/auth/v1/user', { auth: false, headers: { Authorization: 'Bearer ' + at } });
    cloudStore({ access_token: at, refresh_token: q.get('refresh_token'), expires_at: +q.get('expires_at') || (Date.now() / 1000 + (+q.get('expires_in') || 3600)), email: u.email, uid: u.id });
    await accountAfterLogin();
  } catch (e) { toast('Connexion Google impossible pour le moment.'); }
  return true;
}
async function cloudSignOut() { try { if (CLOUD.sess) await cloudFetch('/auth/v1/logout', { method: 'POST' }); } catch (e) {} cloudStore(null); clearTimeout(CLOUD.timer); CLOUD.status = ''; }
// Le jardin actif reste à la racine de `data` (compatible avec l'ancienne version) ; les autres jardins sont rangés dans `_jv`.
function cloudPayload() {
  const act = gActive(), others = {};
  for (let i = 0; i < MAXG; i++) if (i !== act) { const g = gRaw(i); if (g) others[i] = g; }
  return Object.assign({}, S, { _jv: { active: act, gardens: others } });
}
// Remet à l'identique les jardins reçus du compte (le jardin racine va dans l'emplacement actif du compte).
function cloudApply(d) {
  const jv = d && d._jv, act = jv && typeof jv.active === 'number' && jv.active < MAXG ? jv.active : 0;
  const root = Object.assign({}, d); delete root._jv;
  try {
    for (let i = 0; i < MAXG; i++) { const k = slotKey(i); if (i === act) localStorage.setItem(k, JSON.stringify(root)); else if (jv && jv.gardens && jv.gardens[i]) localStorage.setItem(k, JSON.stringify(jv.gardens[i])); else if (jv) localStorage.removeItem(k); }
    gSetActive(act);
  } catch (e) {}
  return root;
}
async function cloudPush() {
  if (VIS) return false;
  if (!CLOUD.sess || !(await cloudRefresh()) || !CLOUD.sess) return false;
  try { await cloudFetch('/rest/v1/jv_saves?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: { user_id: CLOUD.sess.uid, data: cloudPayload(), day: S.day || 0, level: 1, version: 1, updated_at: new Date().toISOString() } }); CLOUD.last = Date.now(); CLOUD.status = 'ok'; if (S.pub && S.pub.on && (!S.pub.last || Date.now() - S.pub.last > 300000)) gardenPush(); return true; }
  catch (e) { CLOUD.status = 'err'; return false; }
}
async function cloudPull() {
  if (!CLOUD.sess || !(await cloudRefresh()) || !CLOUD.sess) return null;
  const j = await cloudFetch('/rest/v1/jv_saves?select=data,day,updated_at&user_id=eq.' + encodeURIComponent(CLOUD.sess.uid)); return j && j[0] ? j[0] : null;
}
async function gardenPush() {
  if (VIS) return false;
  if (!S.pub || !S.pub.pseudo || !CLOUD.sess || !(await cloudRefresh()) || !CLOUD.sess) return false;
  const sc = G.scores(S), pl = S.grid.filter(c => c && !c.treille && P[c.pid]).length;
  const snap = { day: S.day, size: S.size || 0, spots: (S.spots || []).map(o => ({ id: o.id, t: o.t, n: o.n, x: o.x, z: o.z, a: o.a, cells: o.cells, f: o.f, r: o.r, b: o.b })), grid: S.grid.map(c => c ? (c.treille ? { treille: 1, furn: c.furn } : { pid: c.pid, g: Math.round(c.g), mulch: c.mulch ? 1 : 0, nichoir: c.nichoir ? 1 : 0, health: Math.round(c.health) }) : null), fauna: Object.keys(S.fauna || {}) };
  try { await cloudFetch('/rest/v1/jv_gardens?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: { user_id: CLOUD.sess.uid, pseudo: S.pub.pseudo, is_public: !!S.pub.on, bio: sc.bio, rec: sc.rec, esth: sc.esth, game_day: S.day || 0, plants: pl, snapshot: snap } }); S.pub.last = Date.now(); return true; }
  catch (e) { S.pub.err = e.message || 'erreur'; return false; }
}
function cloudDirty() { cloudChip(); if (!CLOUD.sess || CLOUD.timer) return; CLOUD.timer = setTimeout(async () => { CLOUD.timer = null; const ok = await cloudPush(); if (!ok && CLOUD.sess) { CLOUD.status = 'err'; cloudChip(); CLOUD.timer = setTimeout(() => { CLOUD.timer = null; cloudDirty(); }, 30000); } else cloudChip(); }, 20000); }
/* témoin de sauvegarde : toujours visible, touche pour ouvrir le compte */
function cloudChip() {
  let el = document.getElementById('cloudchip');
  if (!el) { el = document.createElement('button'); el.id = 'cloudchip'; el.type = 'button'; el.setAttribute('data-act', 'compte'); document.body.appendChild(el); }
  const t = CLOUD.last ? new Date(CLOUD.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  let txt, cl;
  if (!CLOUD.sess) { txt = '⚠ Non sauvegardé en ligne'; cl = 'warn'; }
  else if (CLOUD.status === 'err') { txt = '⚠ Échec de sauvegarde · nouvel essai'; cl = 'warn'; }
  else if (CLOUD.last) { txt = '☁ Sauvegardé à ' + t; cl = 'ok'; }
  else { txt = '☁ Connecté'; cl = 'ok'; }
  if (el.textContent !== txt) el.textContent = txt; el.className = cl;
}
/* jauge « Mabu » : part du chemin parcouru par les halos de vie vers la forêt de Mabu */
function mabuChip() {
  let el = document.getElementById('mabuchip'); const on = !!(S && S.yali && S.chosen && !S.demo);
  if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'mabuchip'; document.body.appendChild(el); }
  if (!on) { el.style.display = 'none'; return; }
  el.style.display = 'none'; /* plus de pourcentage à l’écran : Mabu est la grande quête du corridor, suivie chez Guildéon */
  if (G.mabuProgress(S) >= 1 && !S.mabuOk) { S.mabuOk = S.day; G.bump && G.bump(S); modal('Le corridor est relié', '<p class="note-p"><b>Tes guildes et tes haies forment maintenant un chemin vivant jusqu’à la forêt de Mabu.</b> Les oiseaux, les insectes et les graines circulent entre ton jardin et la dernière forêt vivante : c’est un corridor écologique.</p><p class="note-p">Le halo bleu de Mabu s’ouvre pour toi. Garde tes guildes en bonne santé : si elles dépérissent, le corridor se rompt.</p><p class="note-p"><i>D’autres aventures t’attendent au-delà : elles arrivent bientôt.</i></p>'); }
}
/* la grande quête : relier le jardin à la forêt de Mabu par un corridor écologique (chaque guilde vivante est un pas) */
function mabuBlock() {
  if (!(S && S.yali && S.chosen && G.mabuProgress)) return '';
  const p = G.mabuProgress(S), pas = Math.min(24, Math.floor(p * 24 + 1e-6)), net = G.corridorNet(S), n = net.g, nh = net.h, done = p >= 1 || S.mabuOk;
  return '<div class="gobj mabuq"><div class="chap">La grande quête · Le corridor vers Mabu</div><p class="gqs">' + (done ? 'Le corridor est relié : ton jardin et la forêt de Mabu ne font plus qu’un seul grand espace vivant. Garde tes guildes en bonne santé pour qu’il tienne.' : 'Loin au-delà du désert, survit Mabu, la dernière forêt vivante. Relie ton jardin à elle par un corridor écologique : plante des haies le long de tes guildes pour les relier entre elles. Chaque guilde complète reliée par une haie fait avancer le chemin (petite guilde 1 pas, moyenne 2, grande 3), et chaque haie plantée ajoute 1 pas.') + '</p><div class="gqb"><i style="width:' + Math.round(Math.min(1, p) * 100) + '%"></i></div><p class="gqs" style="margin-top:4px"><b>' + pas + ' pas sur 24</b>' + (nh ? ' · ' + n + (n > 1 ? ' guildes reliées' : ' guilde reliée') + ' par ' + nh + (nh > 1 ? ' haies' : ' haie') : ' · pas encore de haie plantée le long d’une guilde') + ((S.mabuKeep || 0) * 24 > net.w + .01 ? ' · tes pas déjà gagnés sont gardés' : '') + '</p></div>';
}
setInterval(mabuChip, 4000);
window.addEventListener('pagehide', () => { try { flushTasks(); save(); } catch (e) {} if (CLOUD.sess && CLOUD.timer) cloudPush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && CLOUD.sess && !VIS) { try { flushTasks(); save(); } catch (e) {} clearTimeout(CLOUD.timer); CLOUD.timer = null; cloudPush().then(cloudChip); } });
setInterval(cloudChip, 30000); setTimeout(cloudChip, 1500);

/* ---------- icônes ---------- */
const IC = {
  check: '<path d="M4 10.5l4 4 8-9"/>',
  snail: '<path d="M3 16h13M5 16c-1.5-4 .5-6 3-6M8 10c0-3 3-5 6-3s2 7-2 9M5 10V6M7.5 10V7"/>',
  fungus: '<path d="M3 11a7 6 0 0 1 14 0zM8 11v5h4v-5"/><path d="M6 8.5h.01M11 6.5h.01M13.5 8.5h.01"/>',
  jar: '<rect x="5" y="7" width="10" height="9.5" rx="2"/><path d="M6 7V5h8v2M8 11.5h4"/>',
  compost: '<path d="M4 8h12l-1.5 8h-9z"/><path d="M3 8h14M8 5.5c0-2 4-2 4 0"/>',
  mower: '<path d="M3 16h14M5 16v-6h9v6M12 10V4h3"/><circle cx="6" cy="16.5" r="1.4"/><circle cx="14" cy="16.5" r="1.4"/>',
  saw: '<path d="M3 14L14 5l3 3-9 9zM6 12.5l1.2 1.6M8.2 10.7l1.2 1.6M10.4 8.9l1.2 1.6"/>',
  prune: '<path d="M4 16l7-9M9 16l6-11"/><circle cx="4" cy="16" r="1.8"/><circle cx="9" cy="16.4" r="1.8"/><path d="M13 3l3 1"/>',
  straw: '<path d="M3 16h14M4 12h12M7 3l1.5 5M10 3v5M13 3l-1.5 5"/>',
  drop: '<path d="M10 2.5c3 4 5 6.4 5 9a5 5 0 0 1-10 0c0-2.6 2-5 5-9z"/>',
  coin: '<circle cx="10" cy="10" r="7"/><path d="M10 6.5v7M8 8.2c0-.8.9-1.3 2-1.3s2 .5 2 1.3-.9 1.1-2 1.3-2 .5-2 1.3.9 1.3 2 1.3 2-.5 2-1.3"/>',
  basket: '<path d="M3 8h14l-1.5 8h-11z"/><path d="M6.5 8 9 3M13.5 8 11 3"/>',
  pack: '<rect x="4" y="3" width="12" height="15" rx="2"/><path d="M4 7h12M8 3v4"/>',
  serre: '<path d="M3 16.5V9L10 3.3 17 9v7.5z"/><path d="M3 9h14M10 3.3v13.2M6.5 9v7.5M13.5 9v7.5M1.5 16.5h17"/><path d="M8.2 14.2c0-1.2.7-1.9 1.8-1.9 0 1.2-.6 1.9-1.8 1.9z"/>',
  pelle: '<path d="M10 2.5v8.5M7.3 2.5h5.4"/><path d="M6.4 11h7.2l-1.3 5.4a2.4 2.4 0 0 1-4.6 0z"/>',
  pot: '<path d="M3.5 9h13v3a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z"/><path d="M7 5c0-1.5 1.5-1.5 1.5-3M11.5 5c0-1.5 1.5-1.5 1.5-3"/>',
  seed: '<path d="M10 17V9"/><path d="M10 11c-4 0-6-2-6-5 4 0 6 2 6 5zM10 9c0-3 2-5 6-5 0 3-2 5-6 5z"/>',
  leaf: '<path d="M4 16C4 8 9 4 16 4c0 7-4 12-12 12zM4 16l7-7"/>',
  book: '<path d="M3.5 4.5H9a2 2 0 0 1 2 2V17a2 2 0 0 0-2-2H3.5zM16.5 4.5H11v12a2 2 0 0 1 2-2h3.5z"/>',
  sun: '<circle cx="10" cy="10" r="3.2"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4"/>',
  cloud: '<path d="M6 15a3.5 3.5 0 0 1-.4-7A4.5 4.5 0 0 1 14 7.5a3.8 3.8 0 0 1 0 7.5z"/>',
  rain: '<path d="M6 11a3.5 3.5 0 0 1-.4-7A4.5 4.5 0 0 1 14 3.500a3.8 3.8 0 0 1 0 7.500zM7 14l-1 3M11 14l-1 3M15 14l-1 3"/>',
  frost: '<path d="M10 2v16M3 6l14 8M3 14l14-8"/>',
  clock: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/>'
};
const ico = n => '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true">' + IC[n] + '</svg>';

/* ---------- couleurs et dessin des plantes ---------- */
const EVERGREEN = new Set(['Romarin', 'Arbousier', 'Feijoa', 'Thym', 'Sauge', 'Trèfle blanc', 'Chou kale', 'Persil', 'Ciboulette', 'Menthe']);
function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); const f = v => clamp(v + amt, 0, 255); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const ch = s => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t); return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join(''); }
function rnd(seed) { let x = Math.sin(seed * 12.9898) * 43758.5453; return () => { x = Math.sin(x * 78.233) * 43758.5453; return x - Math.floor(x); }; }
function leafColor(p, m, dry) {
  if (dry) return '#98a050';
  const woody = p.strate === 'Arbre' || p.strate === 'Arbuste' || p.strate === 'Grimpante';
  if (EVERGREEN.has(p.name)) return (m >= 11 || m <= 1) ? '#4a7d52' : '#3e8449';
  if (woody) { if (m >= 2 && m <= 4) return '#7dbb5c'; if (m >= 5 && m <= 7) return '#3d8c44'; if (m === 8) return '#6f9a3a'; if (m === 9) return '#d08a2a'; if (m === 10) return '#a8612a'; return null; }
  if (m >= 2 && m <= 4) return '#7dbb5c'; if (m >= 5 && m <= 8) return '#459646'; if (m === 9) return '#6f9a3a'; if (m === 10) return '#6c8f47'; return '#6f9a64';
}
const STRC = { 'Arbre': '#a0522d', 'Arbuste': '#7b5aa6', 'Herbacée': '#4f9a4a', 'Racine': '#e08a1e', 'Grimpante': '#2f8f8a', 'Couvre-sol': '#a3c23f' };
const STRS = { 'Arbre': 1.3, 'Arbuste': .95, 'Herbacée': .92, 'Racine': .82, 'Grimpante': 1, 'Couvre-sol': 1.05 };
const strIco = st => '<i class="sw" style="background:' + (STRC[st] || '#888') + '"></i>';
// dessine dans un repère 80x80, pied de la plante en (40,66)
function sprite(p, o) {
  const R = rnd(o.seed + p.id * 7), lc = leafColor(p, o.m, o.dry), dk = lc ? shade(lc, -26) : '#5b4630', lt = lc ? shade(lc, 22) : '#8a6b4a';
  let s = '';
  const dots = (pts, r) => pts.map(([x, y]) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + p.col + '" stroke="' + shade(p.col, -45) + '" stroke-width=".7"/><circle cx="' + (x - r * .3).toFixed(1) + '" cy="' + (y - r * .3).toFixed(1) + '" r="' + (r * .3).toFixed(1) + '" fill="#fff" opacity=".45"/>').join('');
  if (o.stage === 'graine') return '<ellipse cx="40" cy="65" rx="13" ry="6" fill="#4f3a2a" opacity=".6"/><circle cx="36" cy="64" r="1.7" fill="#e0d2aa"/><circle cx="44" cy="66" r="1.7" fill="#e0d2aa"/>';
  if (o.stage === 'pousse') { const c = lc || '#7dbb5c'; return '<path d="M40 66V56" stroke="' + shade(c, -30) + '" stroke-width="2.4" stroke-linecap="round"/><path d="M40 58C36 50 29 49 26 50c2 6 8 9 14 8z" fill="' + c + '"/><path d="M40 58c4-8 11-9 14-8-2 6-8 9-14 8z" fill="' + shade(c, 18) + '"/>'; }
  const mature = o.stage === 'mature';
  if (p.strate === 'Herbacée' || p.strate === 'Racine') {
    const sf = clamp(.35 + .65 * o.prog, .35, 1), n = 4 + Math.round(sf * 5), h = 10 + 24 * sf, tips = [];
    if (p.strate === 'Racine' && o.stage !== 'pousse') s += '<ellipse cx="40" cy="67" rx="' + (4 + 3.5 * sf).toFixed(1) + '" ry="' + (2.6 + 2.4 * sf).toFixed(1) + '" fill="' + p.col + '" stroke="' + shade(p.col, -45) + '" stroke-width=".8"/>';
    for (let k = 0; k < n; k++) {
      const a = (k / (n - 1) - .5) * 1.7, len = h * (.75 + R() * .4), x2 = 40 + Math.sin(a) * len * .9, y2 = 66 - Math.cos(a) * len;
      tips.push([x2, y2]);
      s += '<path d="M40 66Q' + (40 + Math.sin(a) * len * .25).toFixed(1) + ' ' + (66 - len * .65).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="' + (k % 2 ? lc : dk) + '" stroke-width="' + (2.2 + sf * 1.6).toFixed(1) + '" stroke-linecap="round" fill="none"/>';
    }
    if (mature && p.tags.includes('mellifere') && o.m >= 3 && o.m <= 8) s += tips.filter((_, k) => k % 2 === 0).map(([x, y]) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3" fill="' + p.col + '"/>').join('');
    if (mature && o.ready && p.strate === 'Herbacée') s += dots([[33, 60], [46, 62], [40, 54], [49, 55]], 3.6);
    return s;
  }
  if (p.strate === 'Couvre-sol') {
    const sf = clamp(.4 + .6 * o.prog, .4, 1), pts = [];
    for (let k = 0; k < 8; k++) { const cx = 40 + (R() - .5) * 38 * sf, cy = 62 + (R() - .5) * 9, r = (7 + R() * 4) * sf; pts.push([cx, cy]); s += '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="' + (r * 1.15).toFixed(1) + '" ry="' + (r * .5).toFixed(1) + '" fill="' + (k % 2 ? lc : lt) + '"/>'; }
    if (mature && (o.ready || (p.tags.includes('mellifere') && o.m >= 3 && o.m <= 8))) s += pts.slice(0, 6).map(([x, y]) => '<circle cx="' + x.toFixed(1) + '" cy="' + (y - 3).toFixed(1) + '" r="2.6" fill="' + p.col + '"/>').join('');
    return s;
  }
  if (p.strate === 'Arbuste') {
    const sf = clamp(.3 + .9 * o.prog, .3, 1);
    s += '<path d="M40 67V54" stroke="#5b4630" stroke-width="3" stroke-linecap="round"/>';
    if (!lc) { for (let k = 0; k < 7; k++) { const a = (k / 6 - .5) * 2, L = 22 * sf; s += '<path d="M40 60L' + (40 + Math.sin(a) * L).toFixed(1) + ' ' + (60 - Math.cos(a) * L).toFixed(1) + '" stroke="#5b4630" stroke-width="2" stroke-linecap="round"/>'; } return s; }
    const cs = [[40, 48, 13], [29, 55, 10], [51, 55, 10], [35, 42, 9], [46, 41, 9]], pts = [];
    cs.forEach(([x, y, r], k) => { const cx = 40 + (x - 40) * sf, cy = 62 + (y - 62) * sf; pts.push([cx, cy]); s += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r * sf).toFixed(1) + '" fill="' + (k % 2 ? lc : lt) + '"/>'; });
    if (mature && o.ready) s += dots(pts.map(([x, y], k) => [x + (k % 2 ? 5 : -5), y + 3]).concat(pts.map(([x, y]) => [x + 2, y - 4])), 3.1);
    else if (mature && p.tags.includes('mellifere') && o.m >= 3 && o.m <= 6) s += pts.map(([x, y]) => '<circle cx="' + (x + 3).toFixed(1) + '" cy="' + (y - 3).toFixed(1) + '" r="2.4" fill="#fff" opacity=".9"/>').join('');
    return s;
  }
  if (p.strate === 'Grimpante') {
    const sf = clamp(.3 + .9 * o.prog, .3, 1), top = 66 - 52 * sf;
    s += '<path d="M27 68V' + (top - 4).toFixed(1) + 'M53 68V' + (top - 4).toFixed(1) + '" stroke="#8a6b4a" stroke-width="2.6" stroke-linecap="round"/>';
    [.25, .55, .85].forEach(f => { const y = 68 - (68 - top) * f; s += '<path d="M27 ' + y.toFixed(1) + 'H53" stroke="#8a6b4a" stroke-width="1.8"/>'; });
    const pts = [], n = 4 + Math.round(sf * 4); let d = 'M40 68';
    for (let k = 1; k <= n; k++) { const y = 68 - (68 - top) * k / n, x = k % 2 ? 31 : 49; d += 'L' + x + ' ' + y.toFixed(1); pts.push([x, y]); }
    s += '<path d="' + d + '" stroke="' + (lc ? dk : '#5b4630') + '" stroke-width="2.4" fill="none" stroke-linejoin="round"/>';
    if (lc) pts.forEach(([x, y], k) => { s += '<circle cx="' + (x + (k % 2 ? -2 : 2)) + '" cy="' + y.toFixed(1) + '" r="' + (6 * sf + 2).toFixed(1) + '" fill="' + (k % 2 ? lc : lt) + '"/>'; });
    if (mature && o.ready) s += dots(pts.map(([x, y]) => [x + (x < 40 ? 7 : -7), y + 6]), 3.2);
    return s;
  }
  // Arbre
  const sf = clamp(.22 + .9 * o.prog, .22, 1), th = 18 + 38 * sf, ty = 66 - th, cy = ty - 4;
  s += '<ellipse cx="40" cy="67" rx="' + (16 + 9 * sf).toFixed(1) + '" ry="5.5" fill="#000" opacity=".16"/>';
  s += '<rect x="' + (40 - (2 + 3.5 * sf)).toFixed(1) + '" y="' + ty.toFixed(1) + '" width="' + (4 + 7 * sf).toFixed(1) + '" height="' + th.toFixed(1) + '" rx="2.2" fill="#6b4a30"/>';
  if (!lc) { for (let k = 0; k < 6; k++) { const a = (k / 5 - .5) * 2.3, L = 14 * sf + 8; s += '<path d="M40 ' + (ty + 6).toFixed(1) + 'L' + (40 + Math.sin(a) * L).toFixed(1) + ' ' + (ty + 6 - Math.cos(a) * L).toFixed(1) + '" stroke="#6b4a30" stroke-width="' + (2.2 * sf + 1).toFixed(1) + '" stroke-linecap="round"/>'; } return s; }
  const cs = [[40, cy, 14 * sf + 6], [40 - 12 * sf - 3, cy + 6 * sf, 10 * sf + 4], [40 + 12 * sf + 3, cy + 5 * sf, 10 * sf + 4], [40, cy - 7 * sf, 9 * sf + 4]];
  cs.forEach(([x, y, r], k) => { s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + (k % 2 ? lc : lt) + '"/>'; });
  if (mature && o.ready) s += dots(cs.flatMap(([x, y, r], k) => [[x - r * .35, y + r * .3], [x + r * .4, y - r * .1]]), 3.3);
  else if (mature && o.m >= 2 && o.m <= 3) s += cs.map(([x, y, r]) => '<circle cx="' + (x + 2).toFixed(1) + '" cy="' + (y - 2).toFixed(1) + '" r="3" fill="#fff" opacity=".85"/>').join('');
  return s;
}
function treille() { return '<path d="M24 68V16M56 68V16" stroke="#8a6b4a" stroke-width="3.4" stroke-linecap="round"/><path d="M24 24H56M24 40H56M24 56H56" stroke="#a5835a" stroke-width="2.4"/><path d="M24 24L56 40M56 24L24 40" stroke="#a5835a" stroke-width="1.2" opacity=".7"/>'; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* Photos : iNaturalist retiré. Les images viendront de la base JF Lab (champ p.photo, p.credit) quand la connexion sera faite. */
function phInfo(p) { return p.photo ? { u: p.photo, c: p.credit, l: p.plink } : null; }
function phImg(p) { const i = phInfo(p); return i ? '<img class="phimg" src="' + esc(i.u) + '" alt="" loading="lazy" referrerpolicy="no-referrer" title="' + esc(i.c || 'JF Lab') + '" onerror="this.remove()">' : ''; }
function wantPhotos() {}
function cardArt(p) {
  const tone = 'var(--tone)';
  return '<svg viewBox="-4 -34 88 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
    '<defs><radialGradient id="ca-glow" cx="50%" cy="46%" r="62%"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".55" stop-color="#fff3c4" stop-opacity=".35"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="ca-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--tone) 55%,#bfe3ff)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--tone) 18%,#fff6dc)"/></linearGradient>' +
    '<linearGradient id="ca-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--tone) 50%,#7fb25a)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--tone) 30%,#3f7a34)"/></linearGradient>' +
    '<linearGradient id="ca-hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--tone) 28%,#5f9a45)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--tone) 22%,#2f5f2a)"/></linearGradient></defs>' +
    '<rect x="-60" y="-60" width="200" height="160" fill="url(#ca-sky)"/>' +
    '<circle cx="62" cy="-14" r="30" fill="#fff6c8" opacity=".55"/><circle cx="62" cy="-14" r="12" fill="#fffbe6"/>' +
    '<path d="M-60 36C-30 16 -6 20 18 30S58 24 140 22V100H-60z" fill="url(#ca-hill)" opacity=".7"/>' +
    '<path d="M-60 50C-20 36 6 44 32 50S70 42 140 46V100H-60z" fill="url(#ca-hill2)"/>' +
    '<ellipse cx="40" cy="38" rx="52" ry="48" fill="url(#ca-glow)"/>' +
    '<ellipse cx="40" cy="63" rx="30" ry="8" fill="#2f2415" opacity=".38"/>' +
    '<g fill="none" stroke="#3f7a34" stroke-width="1.4" stroke-linecap="round" opacity=".8"><path d="M4 66l-2-7M7 67l1-8M72 66l2-7M76 67l-1-8M14 70l-3-6M66 70l3-6"/></g>' +
    '<g transform="translate(40 63) scale(' + (p.strate === 'Arbre' ? 1 : p.strate === 'Arbuste' || p.strate === 'Grimpante' ? 1.15 : 1.35) + ') translate(-40 -63)">' + sprite(p, { stage: 'mature', prog: 1, ready: true, m: 6, seed: p.id + 3 }) + '</g>' +
    '<g fill="#fff" opacity=".85"><path d="M10 -6l1.2 3.4 3.4 1.2-3.4 1.2L10 3.2 8.8-.2 5.4-1.4l3.4-1.2z"/><path d="M70 14l.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9z"/><circle cx="20" cy="22" r="1"/><circle cx="64" cy="-24" r="1.1"/></g></svg>';
}

const MAC_ICO = {
  p: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 18C3 17 3 12 6.5 9s8-4.5 11-2.5 1.5 7-2.5 10.5-7 2.5-9 1z" fill="#f08a6c" stroke="#fff3df" stroke-width="1.2"/><circle cx="10" cy="11.5" r="1.4" fill="#fff3df"/><circle cx="14.2" cy="13.5" r="1.4" fill="#fff3df"/></svg>',
  l: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.5c4.2 5 6.3 8.2 6.3 11.4a6.3 6.3 0 0 1-12.6 0c0-3.2 2.1-6.4 6.3-11.4z" fill="#f2c14e" stroke="#fff3df" stroke-width="1.2"/><path d="M9.2 15a3 3 0 0 0 2.8 2.7" stroke="#fff3df" fill="none" stroke-width="1.6" stroke-linecap="round"/></svg>',
  g: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 22V9" stroke="#f3d27a" stroke-width="1.8" stroke-linecap="round"/><g fill="#e3a93b" stroke="#fff3df" stroke-width=".9"><ellipse cx="9" cy="9.5" rx="2" ry="3.4" transform="rotate(-28 9 9.5)"/><ellipse cx="15" cy="9.5" rx="2" ry="3.4" transform="rotate(28 15 9.5)"/><ellipse cx="9" cy="14.5" rx="2" ry="3.4" transform="rotate(-28 9 14.5)"/><ellipse cx="15" cy="14.5" rx="2" ry="3.4" transform="rotate(28 15 14.5)"/><ellipse cx="12" cy="5.4" rx="1.8" ry="3.2"/></g></svg>'
};
const MAC_TIP = { p: 'légumineuses (haricots, fèves, pois), œufs, quinoa', l: 'noix, noisettes, amandes et autres fruits à coque', g: 'fruits, légumes, racines, céréales et miel' };
let macSig = null, macUntil = 0, macTm = 0;
function macHud() { const M = G.macroStats(S), sg = M.p.g + '|' + M.l.g + '|' + M.g.g; if (macSig !== null && sg !== macSig) { macUntil = Date.now() + 14000; clearTimeout(macTm); macTm = setTimeout(() => { try { render(); } catch (e) {} }, 14200); } macSig = sg; return Date.now() < macUntil ? macRow() : ''; }
function macRow() { const M = G.macroStats(S); return '<div class="macrow">' + ['p', 'l', 'g'].map(k => '<button type="button" class="pill mac mac-' + k + '" data-act="macros" title="' + M[k].n + ' récoltées cette semaine : ' + M[k].g + ' g sur ' + M[k].target + ' g visés. Touche pour le détail.">' + MAC_ICO[k] + '<b>' + M[k].pct + '<small>%</small></b><span class="mbar"><i style="width:' + M[k].pct + '%"></i></span></button>').join('') + '</div>'; }
function openMacros() {
  const M = G.macroStats(S);
  let h = '<p class="note-p">Chaque récolte remplit la jauge de ce qu’elle apporte. Elles couvrent la <b>semaine écoulée</b> et visent le quart des besoins de la famille (' + S.family.length + ' personne' + (S.family.length > 1 ? 's' : '') + '), comme l’autonomie du jardin.</p><div class="macs">' + ['p', 'l', 'g'].map(k => '<div class="macb mac-' + k + '"><div class="mh">' + MAC_ICO[k] + '<b>' + M[k].n + '</b><span>' + M[k].g + ' / ' + M[k].target + ' g</span></div><div class="mbar big"><i style="width:' + M[k].pct + '%"></i></div><small>Pour en récolter : ' + MAC_TIP[k] + '.</small></div>').join('') + '</div><p class="note-p">Dans la cuisine, les ingrédients sont rangés par famille : un plat qui mélange protéines, lipides et glucides est bien plus équilibré, et la famille s’en réjouit davantage.</p><div class="acts" style="justify-content:flex-end"><button type="button" class="btn primary" data-act="kitchen">Aller en cuisine</button></div>';
  modal('Équilibre nutritif', h);
}
/* ---------- compteur de saisons ---------- */
function seasonInfo() {
  const nm = d => SEASON(G.dateOf(d).m), cur = nm(S.day); let a = S.day, b = S.day;
  while (a > 0 && S.day - a < 140 && nm(a - 1) === cur) a--; while (b - S.day < 140 && nm(b + 1) === cur) b++;
  const next = nm(b + 1), left = b + 1 - S.day, len = b - a + 1, pct = Math.min(1, Math.max(0, (S.day - a + 1) / len));
  return { cur, next, left, pct, start: a, end: b, nextTxt: next + ' dans ' + left + ' j' };
}
function openSeasons() {
  const si = seasonInfo(), order = ['Printemps', 'Été', 'Automne', 'Hiver'], key = { 'Printemps': 'spring', 'Été': 'summer', 'Automne': 'autumn', 'Hiver': 'winter' };
  let h = '<p class="note-p">Un jour de jeu passe par jour réel. <b>' + si.cur + '</b> : jour ' + (S.day - si.start + 1) + ' sur ' + (si.end - si.start + 1) + '.</p><div class="seabar big"><b style="width:' + Math.round(si.pct * 100) + '%;background:' + SEASON_COL[si.cur] + '"></b></div>';
  let day = si.end + 1, nx = si.next, rows = [];
  for (let k = 0; k < 4; k++) { let e = day; while (e - day < 140 && SEASON(G.dateOf(e + 1).m) === nx) e++; rows.push([nx, day - S.day, e - day + 1]); day = e + 1; nx = SEASON(G.dateOf(day).m); }
  h += '<div class="seasons">' + [[si.cur, 0, si.end - si.start + 1]].concat(rows.slice(0, 3)).map(([n, d, len]) => '<div class="seas" style="border-left:6px solid ' + SEASON_COL[n] + '"><b>' + n + '</b><span>' + (d === 0 ? 'en cours · encore ' + si.left + ' jour' + (si.left > 1 ? 's' : '') : 'dans ' + d + ' jour' + (d > 1 ? 's' : '') + ' (' + len + ' jours)') + '</span><small>' + GJ_SEASON[key[n]][1] + '</small></div>').join('') + '</div>';
  modal('Les saisons', h);
}
/* ---------- calendrier de saisons ---------- */
const sw = p => ['Arbre', 'Arbuste', 'Grimpante'].includes(p.strate) ? 'Plantation' : 'Semis';
function cal(p, m) {
  let h = '<div class="cal" role="img" aria-label="' + sw(p) + ' : ' + G.monthRange(p.semis) + (S && S.yali && (p.strate === 'Arbre' || p.strate === 'Arbuste') ? ' (livré en pot : plantable toute l’année)' : '') + '. Récolte : ' + G.monthRange(p.recolte) + '">';
  for (let k = 0; k < 12; k++) { const s = p.semis.includes(k + 1), r = p.recolte.includes(k + 1); h += '<i class="' + (s && r ? 'sh' : s ? 's' : r ? 'h' : '') + (k === m ? ' cur' : '') + '"></i>'; }
  return h + '</div>';
}
const legend = '<div class="legend"><span><b style="background:var(--leaf-2)"></b>semis ou plantation</span><span><b style="background:var(--fruit)"></b>récolte</span><span><b style="outline:1.5px solid var(--ink);outline-offset:1px;background:var(--surface-2)"></b>mois en cours</span></div>';

/* ---------- cartes ---------- */
function cardHtml(p, o) {
  o = o || {}; const m = G.dateOf(S.day).m, now = G.plantSeason(S, p, m), rar = p.rarete === 'Commune' ? '' : p.rarete === 'Rare' ? 'rar-Rare' : 'rar-Peu';
  const verb = p.propagation === 'Plant' ? 'plant' : p.propagation.toLowerCase();
  return '<' + (o.btn ? 'button type="button" data-act="mode-plant" data-pid="' + p.id + '"' : 'article') + ' class="card t-' + p.strate + ' ' + rar + (o.on ? ' on' : '') + '">' +
    '<div class="art" data-pid="' + p.id + '">' + cardArt(p) + phImg(p) + (o.btn ? (now ? '<span class="now">De saison</span>' : '<span class="now no">Hors saison</span>') : '') + (o.count > 1 ? '<span class="cnt">×' + o.count + '</span>' : '') + (p.rarete === 'Rare' ? '<span class="rbadge" title="Plante rare ou oubliée">★ Rare</span>' : '') + '</div>' +
    '<h4' + (p.name.length > 12 ? ' style="font-size:11.5px"' : p.name.length > 9 ? ' style="font-size:12.5px"' : '') + '>' + p.name + '</h4><p class="lat">' + p.latin + '</p>' +
    '<div class="tags"><span class="tag">' + strIco(p.strate) + p.strate + '</span><span class="tag">' + verb + '</span>' + (p.gel >= -3 ? '<span class="tag frail">Craint le gel</span>' : '') + '</div>' + '<div class="cal-wrap">' + cal(p, m) + '</div>' +
    '<div class="cfoot"><span>N° ' + String(p.id).padStart(3, '0') + '</span><span class="gems" title="' + p.rarete + '">' + (p.rarete === 'Rare' ? '◆◆◆' : p.rarete === 'Commune' ? '◆' : '◆◆') + '</span></div>' +
    '</' + (o.btn ? 'button' : 'article') + '>';
}
const GK = (z) => '<svg class="gk" width="' + (z || 16) + '" height="' + (z || 16) + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 23.2V19.5" stroke="#a8730d" stroke-width="1.6" stroke-linecap="round"/><path d="M12 19.5L1.7 15.7A11 11 0 0 1 11.4 8.5L12 10.7L12.6 8.5A11 11 0 0 1 22.3 15.7Z" fill="#f0b92e" stroke="#a8730d" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 19.5L3.6 12.4M12 19.5L7.0 9.7M12 19.5L17.0 9.7M12 19.5L20.4 12.4" stroke="#fff3b8" stroke-width=".9" stroke-linecap="round" opacity=".9"/></svg>';
const MATS = {
  chevres: { n: 'Chèvres', d: 'Trois chèvres broutent la prairie et donnent du lait pour le fromage.', svg: '<ellipse cx="40" cy="70" rx="28" ry="5" fill="#000" opacity=".15"/><g stroke="#8a7a62" stroke-width="1.6"><ellipse cx="38" cy="46" rx="20" ry="11" fill="#f3ecdc"/><path d="M24 54v14M32 56v13M46 56v13M54 54v14" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M54 40l8-12" stroke-width="5" stroke-linecap="round" stroke="#f3ecdc"/><ellipse cx="64" cy="26" rx="8" ry="6" fill="#f3ecdc" transform="rotate(-20 64 26)"/><path d="M62 21l-2-9M67 21l4-8" stroke="#8a6b4a" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M69 30l2 6" stroke="#f3ecdc" stroke-width="2.6"/></g>' },
  vaches: { n: 'Vaches', d: 'Deux vaches broutent la prairie et donnent beaucoup de lait pour le fromage.', svg: '<ellipse cx="40" cy="70" rx="30" ry="5" fill="#000" opacity=".15"/><g stroke="#6a5a48" stroke-width="1.6"><rect x="14" y="30" width="42" height="24" rx="10" fill="#fbf7ee"/><path d="M20 54v14M30 54v14M44 54v14M52 54v14" stroke-width="4" stroke-linecap="round" fill="none"/><rect x="52" y="28" width="16" height="16" rx="6" fill="#fbf7ee"/><ellipse cx="62" cy="41" rx="6" ry="4" fill="#f0b9a8"/><path d="M54 28l-3-6M66 28l3-6" stroke-width="2.4" fill="none"/><ellipse cx="26" cy="38" rx="6" ry="5" fill="#3a312c"/><ellipse cx="42" cy="46" rx="5" ry="4" fill="#3a312c"/></g>' },
  godet: { n: 'Godets (lot de 6)', d: 'Un godet rempli de terreau pour chaque semis : il part en terre avec le jeune plant.', svg: '<path d="M22 28h36l-5 38H27z" fill="#b5651d"/><path d="M18 28h44" stroke="#8a4a14" stroke-width="6" stroke-linecap="round"/><path d="M40 28c0-8 2-13 8-16-1 7-3 12-8 16zM40 28c0-6-3-10-9-12 0 6 3 10 9 12z" fill="#5a9a3a"/>' },
  terreau: { n: 'Terreau à semis', d: 'Fin et léger : indispensable pour bouturer et semer (1 par godet).', svg: '<path d="M18 30h44l-4 38H22z" fill="#5b4129"/><path d="M14 30h52" stroke="#8a6b4a" stroke-width="5" stroke-linecap="round"/><path d="M34 22c2-8 10-8 12 0" stroke="#6f9a52" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="48" r="3" fill="#3d2b1a"/><circle cx="46" cy="56" r="3" fill="#3d2b1a"/>' },
  nursery: { n: 'Agrandir la nursery (+3 godets)', d: 'Les Gardiens ajoutent une tablette de semis dans la serre : 3 places de plus pour faire germer (deux agrandissements au maximum, 12 places).', svg: '<rect x="8" y="44" width="64" height="8" rx="2" fill="#8a6a44"/><path d="M14 52v14M66 52v14" stroke="#6b4f30" stroke-width="4"/><g fill="#b5651d"><path d="M16 32h12l-2 12h-8z"/><path d="M34 32h12l-2 12h-8z"/><path d="M52 32h12l-2 12h-8z"/></g><path d="M22 32c0-6 3-8 5-10M40 32c0-6 3-8 5-10M58 32c0-6 3-8 5-10" stroke="#6f9a52" stroke-width="2.5" fill="none" stroke-linecap="round"/>' },
  alveoles: { n: 'Plaque alvéolée', d: 'Sert à bouturer et à semer : à acheter une seule fois.', svg: '<rect x="10" y="28" width="60" height="36" rx="4" fill="#4a3a2a"/><g fill="#2b2118"><rect x="15" y="33" width="10" height="11" rx="2"/><rect x="29" y="33" width="10" height="11" rx="2"/><rect x="43" y="33" width="10" height="11" rx="2"/><rect x="57" y="33" width="9" height="11" rx="2"/><rect x="15" y="48" width="10" height="11" rx="2"/><rect x="29" y="48" width="10" height="11" rx="2"/><rect x="43" y="48" width="10" height="11" rx="2"/><rect x="57" y="48" width="9" height="11" rx="2"/></g><path d="M32 30c0-6 4-6 4-10M48 30c0-6 4-6 4-10" stroke="#6f9a52" stroke-width="2.5" fill="none" stroke-linecap="round"/>' },
  paillage: { n: 'Paillage', d: 'Couvre le sol : garde l’eau.', svg: '<path d="M10 62c10-8 14-8 24 0s14 8 24 0M6 48c10-8 14-8 24 0s14 8 24 0M14 34c10-8 14-8 24 0s14 8 24 0" stroke="#b08a4a" stroke-width="5" fill="none" stroke-linecap="round"/>' },
  compost: { n: 'Compost', d: 'Nourrit une plante 30 jours.', svg: '<path d="M16 28h48l-5 40H21z" fill="#6a4e39"/><path d="M12 28h56" stroke="#8a6b4a" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="44" r="4" fill="#4a3526"/><circle cx="46" cy="52" r="3.5" fill="#4a3526"/><circle cx="40" cy="38" r="3" fill="#7dbb5c"/>' },
  treille: { n: 'Treille', d: 'Support pour une grimpante.', svg: treille() },
  chemin: { n: 'Chemin', d: 'Un sentier de gravier : tu soignes sans piétiner le sol.', svg: '<path d="M8 66L40 50l32 16-32 16z" fill="#d9c9a2" transform="translate(0 -14)"/><ellipse cx="26" cy="54" rx="7" ry="3" fill="#bfae88"/><ellipse cx="42" cy="46" rx="8" ry="3.2" fill="#efe5c6"/><ellipse cx="55" cy="55" rx="6" ry="2.6" fill="#bfae88"/><ellipse cx="38" cy="60" rx="5" ry="2.2" fill="#efe5c6"/><ellipse cx="22" cy="46" rx="4" ry="1.8" fill="#efe5c6"/>' },
  pergola: { n: 'Pergola', d: 'Support et ombre fraîche.', svg: '<path d="M14 70V24M66 70V24" stroke="#8a6240" stroke-width="5" stroke-linecap="round"/><path d="M8 24h64M12 32h56" stroke="#7a5636" stroke-width="4.5" stroke-linecap="round"/><path d="M20 22v-6M30 22v-6M40 22v-6M50 22v-6M60 22v-6" stroke="#7a5636" stroke-width="3.4" stroke-linecap="round"/><circle cx="22" cy="30" r="5" fill="#5aa04c"/><circle cx="38" cy="34" r="5.5" fill="#6bb35a"/><circle cx="54" cy="30" r="5" fill="#5aa04c"/><circle cx="46" cy="39" r="3" fill="#6a3d8f"/><circle cx="30" cy="40" r="3" fill="#6a3d8f"/>' },
  serre: { n: 'Serre froide', d: 'Protège du gel.', svg: '<path d="M10 66V38l30-16 30 16v28z" fill="#dff0f6" opacity=".75" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M10 38h60M40 22v44M25 30v36M55 30v36" stroke="#fff" stroke-width="2.2"/><path d="M10 66h60" stroke="#6a4e39" stroke-width="5"/><circle cx="26" cy="58" r="3.4" fill="#7dbb5c"/><circle cx="40" cy="56" r="3.4" fill="#7dbb5c"/><circle cx="54" cy="58" r="3.4" fill="#7dbb5c"/>' },
  ruche: { n: 'Ruche', d: 'Abeilles : plus de fruits.', svg: '<ellipse cx="40" cy="68" rx="24" ry="6" fill="#000" opacity=".15"/><path d="M22 66V50h36v16" fill="#e8c36a" stroke="#a77d2a" stroke-width="2"/><path d="M20 50V36h40v14" fill="#f0d283" stroke="#a77d2a" stroke-width="2"/><path d="M18 36h44l-4-10H22z" fill="#c8553a"/><rect x="34" y="56" width="12" height="4" rx="2" fill="#4a3526"/><circle cx="58" cy="26" r="3" fill="#f2b13a"/><circle cx="66" cy="34" r="2.6" fill="#f2b13a"/>' },
  trogne: { n: 'Trogne', d: 'Arbre têtard : paillage et pousse.', svg: '<ellipse cx="40" cy="70" rx="20" ry="5" fill="#000" opacity=".15"/><path d="M33 70l2-30h10l2 30z" fill="#6b4a30"/><ellipse cx="40" cy="38" rx="12" ry="7" fill="#5a3d26"/><g stroke="#7a5636" stroke-width="3" stroke-linecap="round"><path d="M32 36L20 14M36 33L32 10M40 32V8M44 33L48 10M48 36L60 14"/></g><g fill="#5aa04c"><circle cx="20" cy="14" r="5"/><circle cx="32" cy="10" r="5"/><circle cx="40" cy="8" r="5.5"/><circle cx="48" cy="10" r="5"/><circle cx="60" cy="14" r="5"/></g>' },
  poulailler: { n: 'Poulailler', d: 'Trois poules : des œufs, de la fiente pour le compost et moins de limaces.', svg: '<ellipse cx="40" cy="70" rx="30" ry="6" fill="#000" opacity=".15"/><path d="M16 68V42l24-12 24 12v26z" fill="#c9915a"/><path d="M40 30l24 12v26H40z" fill="#a8703f"/><path d="M10 44L40 24l30 20" stroke="#8a3a2a" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="30" y="52" width="12" height="16" rx="6" fill="#4a2f1b"/><g><ellipse cx="54" cy="64" rx="8" ry="6" fill="#f6efe0" stroke="#bfae8c" stroke-width="1.2"/><circle cx="60" cy="58" r="3.6" fill="#f6efe0" stroke="#bfae8c" stroke-width="1.2"/><path d="M63 58l4 1.4-4 1z" fill="#e8892b"/><path d="M58 54c1-3 3-3 4-1" stroke="#d2402c" stroke-width="2" fill="none"/></g>' },
  canard: { n: 'Canards', d: 'Coureurs indiens : mangent les limaces.', svg: '<ellipse cx="40" cy="70" rx="26" ry="6" fill="#000" opacity=".15"/><g><path d="M28 68c-4-14 0-30 7-36 4-4 10-2 9 3-1 4-4 5-5 8 3 11 0 20-4 25z" fill="#f3e7cf" stroke="#b8a67e" stroke-width="1.4"/><path d="M43 33l9 2-8 3z" fill="#e8892b"/><circle cx="40" cy="32" r="1.5" fill="#2b2018"/></g><g transform="translate(18 6)"><path d="M28 68c-4-14 0-30 7-36 4-4 10-2 9 3-1 4-4 5-5 8 3 11 0 20-4 25z" fill="#c8a46a" stroke="#8f7440" stroke-width="1.4"/><path d="M43 33l9 2-8 3z" fill="#e8892b"/><circle cx="40" cy="32" r="1.5" fill="#2b2018"/></g>' },
  mare: { n: 'Mare', d: 'Biodiversité et humidité.', svg: '<ellipse cx="40" cy="56" rx="32" ry="14" fill="#8f8b7d"/><ellipse cx="40" cy="55" rx="27" ry="11" fill="#4f9bd0"/><ellipse cx="36" cy="54" rx="9" ry="3" fill="none" stroke="#d8f0fb" stroke-width="1.4" opacity=".7"/><ellipse cx="50" cy="52" rx="6" ry="2.4" fill="#4d9a4c"/><path d="M16 56c-1-12 2-18 4-24M22 58c0-10 4-16 6-20M62 56c1-12-2-18-4-24" stroke="#4f7d3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>' },
  atelier: { n: 'Atelier', d: 'Près de la maison : conserve et sèche la récolte.', svg: '<ellipse cx="40" cy="70" rx="30" ry="6" fill="#000" opacity=".15"/><path d="M14 68V38l26-12 26 12v30z" fill="#c9a574"/><path d="M40 26l26 12v30H40z" fill="#a8825a"/><path d="M8 40L40 20l32 20" stroke="#a3402c" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="22" y="48" width="12" height="20" fill="#6b4a2e"/><rect x="46" y="44" width="14" height="12" fill="#8fc1d6" stroke="#6b4a2e" stroke-width="2"/>' },
  bocaux: { n: 'Bocaux', d: 'Six bocaux : la récolte se garde plus d’un an.', svg: '<g stroke="#8aa67a" stroke-width="1.6"><rect x="10" y="38" width="20" height="28" rx="4" fill="#f2f6e6"/><rect x="30" y="30" width="20" height="36" rx="4" fill="#f2f6e6"/><rect x="50" y="40" width="20" height="26" rx="4" fill="#f2f6e6"/></g><g fill="#a3402c"><rect x="12" y="33" width="16" height="6" rx="2"/><rect x="32" y="25" width="16" height="6" rx="2"/><rect x="52" y="35" width="16" height="6" rx="2"/></g><rect x="13" y="48" width="14" height="14" rx="3" fill="#e0603a"/><rect x="33" y="42" width="14" height="20" rx="3" fill="#f0b23a"/><rect x="53" y="50" width="14" height="12" rx="3" fill="#7dbb5c"/>' },
  oies: { n: 'Oies', d: 'Elles broutent la pelouse à ta place : chaque zone prête donne 1 paillage.', svg: '<ellipse cx="40" cy="70" rx="28" ry="6" fill="#000" opacity=".15"/><g><path d="M26 68c-6-16 0-30 10-34 4-2 6-6 5-10 0-5 6-7 9-3 3 4 1 9-2 11-2 2-2 5 2 8 8 6 8 20 0 28z" fill="#f7f3ea" stroke="#b9ae92" stroke-width="1.6"/><path d="M50 22l10 2-9 4z" fill="#e8892b"/><circle cx="47" cy="21" r="1.5" fill="#222"/></g><path d="M34 70v6M44 70v6" stroke="#e8892b" stroke-width="3" stroke-linecap="round"/>' },
  moutons: { n: 'Moutons', d: 'Un petit troupeau qui broute la pelouse : chaque zone prête donne 2 paillage.', svg: '<ellipse cx="40" cy="70" rx="28" ry="6" fill="#000" opacity=".15"/><g fill="#f5f1e8" stroke="#bdb39a" stroke-width="1.6"><circle cx="30" cy="48" r="11"/><circle cx="42" cy="44" r="12"/><circle cx="52" cy="50" r="10"/><circle cx="38" cy="54" r="10"/></g><ellipse cx="60" cy="48" rx="7" ry="8" fill="#4a3f38"/><circle cx="62" cy="46" r="1.4" fill="#fff"/><path d="M28 62v10M40 64v8M52 62v10" stroke="#4a3f38" stroke-width="3.5" stroke-linecap="round"/>' },
  sechoir: { n: 'Séchoir', d: 'Sèche herbes et fruits : se garde très longtemps.', svg: '<path d="M12 70V22M68 70V22" stroke="#8a6240" stroke-width="5" stroke-linecap="round"/><path d="M8 24h64" stroke="#7a5636" stroke-width="5" stroke-linecap="round"/><g stroke-linecap="round"><path d="M24 26v18M40 26v24M56 26v16" stroke="#6b4a2e" stroke-width="2"/></g><path d="M18 44c4-4 10-4 12 0l-6 10z" fill="#7dbb5c"/><path d="M34 50c4-4 10-4 12 0l-6 12z" fill="#b9a24a"/><path d="M50 42c4-4 10-4 12 0l-6 10z" fill="#cc7a2b"/>' },
  grandeserre: { n: 'Grande serre', d: 'Cultive les plantes exotiques fragiles au froid.', svg: '<path d="M8 68V34l32-18 32 18v34z" fill="#dff0f6" opacity=".8" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M8 34h64M40 16v52M24 26v42M56 26v42" stroke="#fff" stroke-width="2.2"/><path d="M8 68h64" stroke="#6a4e39" stroke-width="5"/><path d="M40 66q2-14 0-26" stroke="#7a5636" stroke-width="3.5" fill="none" stroke-linecap="round"/><g stroke="#4f9a4a" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M40 40q-10-2-14 8M40 40q10-2 14 8M40 40q-6-10-14-8M40 40q6-10 14-8"/></g><circle cx="52" cy="60" r="3" fill="#f0b23a"/><circle cx="28" cy="62" r="3" fill="#e0603a"/>' },
  ortie: { n: 'Purin d’ortie', d: 'Stimule la croissance, éloigne les limaces.', svg: '<ellipse cx="40" cy="70" rx="24" ry="5" fill="#000" opacity=".15"/><path d="M24 36h32l-3 32H27z" fill="#5f8a3a"/><path d="M22 36h36" stroke="#3f6a28" stroke-width="5" stroke-linecap="round"/><g fill="#4f9a4a" stroke="#2f6a2c" stroke-width="1.2"><path d="M40 34c-4-10-12-14-18-12 2 8 8 14 18 12z"/><path d="M40 34c4-12 12-16 18-14-2 8-8 16-18 14z"/><path d="M40 34c-1-8 1-14 0-20 4 6 4 14 0 20z"/></g><path d="M30 52q10 5 20 0" stroke="#cfe8a0" stroke-width="2.5" fill="none" stroke-linecap="round"/>' },
  prele: { n: 'Prêle', d: 'Décoction : protège des maladies fongiques.', svg: '<ellipse cx="40" cy="70" rx="24" ry="5" fill="#000" opacity=".15"/><g stroke="#6f9a52" stroke-width="3.4" stroke-linecap="round"><path d="M26 70V22M40 70V12M54 70V26"/></g><g stroke="#3f6a28" stroke-width="1.6" stroke-linecap="round"><path d="M21 56h10M21 42h10M21 30h10M35 58h10M35 44h10M35 30h10M35 18h10M49 58h10M49 44h10M49 32h10"/></g>' },
  nichoir: { n: 'Nichoir à mésanges', d: 'Les mésanges mangent chenilles et pucerons.', svg: '<path d="M40 4v14" stroke="#6b4a2e" stroke-width="2.4"/><path d="M20 66V34l20-14 20 14v32z" fill="#c9a574" stroke="#8a6240" stroke-width="2"/><path d="M12 36L40 14l28 22" stroke="#a3402c" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="44" r="7" fill="#3a2a1c"/><path d="M34 62h12" stroke="#6b4a2e" stroke-width="3" stroke-linecap="round"/><g transform="translate(60 56)"><ellipse rx="6" ry="4.4" fill="#f0c43a"/><circle cx="-4" cy="-3" r="3" fill="#2f4a6a"/><path d="M6 0l5 -1-4 3z" fill="#e8892b"/></g>' },
  cuve: { n: 'Cuve', d: 'Récupère la pluie : +150 L de réserve.', svg: '<ellipse cx="40" cy="70" rx="26" ry="6" fill="#000" opacity=".16"/><path d="M16 22v44a24 8 0 0 0 48 0V22z" fill="#7b5a3d"/><path d="M16 38a24 8 0 0 0 48 0M16 54a24 8 0 0 0 48 0" stroke="#4d3826" stroke-width="2.4" fill="none"/><ellipse cx="40" cy="22" rx="24" ry="8" fill="#4d3826"/><ellipse cx="40" cy="23" rx="20" ry="6" fill="#4f9bd0"/><path d="M62 52h10" stroke="#8a8a8a" stroke-width="4" stroke-linecap="round"/>' },
  oya: { n: 'Oya', d: 'Jarre enterrée : arrose seule pendant 45 jours.', svg: '<ellipse cx="40" cy="72" rx="26" ry="5" fill="#6a4e39"/><path d="M26 66c-8-10-6-28 14-28s22 18 14 28z" fill="#c8764a" stroke="#a85a34" stroke-width="2"/><rect x="34" y="30" width="12" height="9" rx="3" fill="#a85a34"/><path d="M40 8c-4 6-6 9-6 12a6 6 0 0 0 12 0c0-3-2-6-6-12z" fill="#4f9bd0"/>' },
  plan: { n: 'Plan de guilde', d: 'Te dit quoi planter autour d’un arbre.', svg: '<path d="M14 18h48v52H14z" fill="#f1e6c8" stroke="#b8a67e" stroke-width="2.4"/><path d="M62 18l6 6v52l-6-6z" fill="#d9c9a2"/><circle cx="38" cy="44" r="8" fill="#4f9a4a"/><g fill="none" stroke="#6f9a52" stroke-width="2.4" stroke-dasharray="3 3"><circle cx="38" cy="44" r="17"/></g><g fill="#e0603a"><circle cx="38" cy="25" r="3"/><circle cx="55" cy="44" r="3"/></g><g fill="#f0b23a"><circle cx="21" cy="44" r="3"/><circle cx="38" cy="63" r="3"/></g>' },
  mycor: { n: 'Inoculum de mycorhizes', d: 'Un arbre ou arbuste pousse plus vite 2 mois.', svg: '<ellipse cx="40" cy="70" rx="28" ry="5" fill="#6a4e39"/><g stroke="#f4efe0" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M14 70q10-10 20-4t22-6 14-4M26 66q-4-8 0-14M50 62q6-8 2-16"/></g><path d="M40 62V44" stroke="#efe5c6" stroke-width="6" stroke-linecap="round"/><path d="M26 44a14 11 0 0 1 28 0z" fill="#c8553a"/><circle cx="34" cy="38" r="2.2" fill="#fff"/><circle cx="44" cy="35" r="2.6" fill="#fff"/><circle cx="48" cy="41" r="1.8" fill="#fff"/>' },
  savoir: { n: 'Savoir', d: 'Apprends une plante de saison.', svg: '<path d="M10 22c10-4 22-4 30 2v44c-8-6-20-6-30-2z" fill="#f1e6c8" stroke="#b8a67e" stroke-width="2"/><path d="M70 22c-10-4-22-4-30 2v44c8-6 20-6 30-2z" fill="#f7efd6" stroke="#b8a67e" stroke-width="2"/><g stroke="#b8a67e" stroke-width="1.8" stroke-linecap="round"><path d="M16 32c6-1 12-1 18 2M16 42c6-1 12-1 18 2M46 34c6-3 12-3 18-2M46 44c6-3 12-3 18-2"/></g><path d="M40 20c-6-6-4-12 2-14 2 6 0 10-2 14z" fill="#4f9a4a"/>' },
  piege: { n: 'Piège photo', d: 'Un appareil à détecteur de mouvement : pose-le le soir, relève-le le lendemain pour découvrir qui est passé.', svg: '<ellipse cx="40" cy="72" rx="24" ry="5" fill="#000" opacity=".14"/><rect x="34" y="40" width="12" height="30" rx="3" fill="#7a5a3a"/><rect x="18" y="22" width="44" height="30" rx="6" fill="#4a5a3a" stroke="#2f3a24" stroke-width="2"/><circle cx="40" cy="37" r="9" fill="#1c2420" stroke="#9fb08a" stroke-width="2"/><circle cx="40" cy="37" r="4" fill="#3d6a8a"/><circle cx="37.5" cy="34.5" r="1.4" fill="#fff" opacity=".8"/><rect x="22" y="26" width="8" height="4" rx="1.5" fill="#d8503a"/>' },
  cabane: { n: 'Cabane dans les arbres', d: 'Une habitation nichée dans la forêt, à poser entre les guildes.', svg: '<ellipse cx="40" cy="72" rx="28" ry="5" fill="#000" opacity=".14"/><path d="M40 72V34" stroke="#6b4a2e" stroke-width="7" stroke-linecap="round"/><circle cx="40" cy="22" r="17" fill="#5f9c45"/><rect x="26" y="40" width="28" height="4" fill="#8a6240"/><rect x="30" y="28" width="20" height="13" fill="#b98a4c"/><path d="M27 29L40 17L53 29Z" fill="#4d8a3a"/><rect x="37" y="33" width="6" height="8" fill="#5a3d26"/>' },
  banc: { n: 'Banc', d: 'Un coin pour s’asseoir et observer le jardin.', svg: '<ellipse cx="40" cy="70" rx="30" ry="5" fill="#000" opacity=".14"/><path d="M16 70V44M64 70V44" stroke="#8a6240" stroke-width="5" stroke-linecap="round"/><rect x="12" y="40" width="56" height="7" rx="2" fill="#b98a4c"/><rect x="12" y="26" width="56" height="5" rx="2" fill="#b98a4c"/><rect x="12" y="33" width="56" height="5" rx="2" fill="#b98a4c"/>' },
  mangeoire: { n: 'Mangeoire à oiseaux', d: 'Remplis-la de graines : mésanges et rouges-gorges viennent.', svg: '<ellipse cx="40" cy="72" rx="22" ry="5" fill="#000" opacity=".14"/><path d="M40 72V40" stroke="#8a6240" stroke-width="5" stroke-linecap="round"/><rect x="18" y="36" width="44" height="6" rx="2" fill="#b98a4c"/><path d="M20 36V22h40v14" fill="#d9b88a" stroke="#8a6240" stroke-width="2.4"/><path d="M14 24l26-16 26 16z" fill="#b5503c" stroke="#7a3322" stroke-width="2.4" stroke-linejoin="round"/><circle cx="32" cy="33" r="2.2" fill="#d8b24a"/><circle cx="40" cy="34" r="2.2" fill="#8a6a3a"/><circle cx="48" cy="33" r="2.2" fill="#d8b24a"/>' },
  boismort: { n: 'Tas de bois mort', d: 'Abri pour hérissons, insectes et champignons.', svg: '<ellipse cx="40" cy="68" rx="30" ry="6" fill="#000" opacity=".15"/><g stroke="#4a3322" stroke-width="2"><rect x="10" y="52" width="60" height="12" rx="6" fill="#8a6240"/><rect x="14" y="40" width="50" height="12" rx="6" fill="#9a7048"/><rect x="22" y="28" width="38" height="12" rx="6" fill="#7a5636"/></g><circle cx="14" cy="58" r="3.5" fill="#d9b88a"/><circle cx="19" cy="46" r="3.5" fill="#d9b88a"/><circle cx="26" cy="34" r="3.5" fill="#d9b88a"/>' },
  pierres: { n: 'Tas de pierres', d: 'Refuge pour lézards, orvets et insectes.', svg: '<ellipse cx="40" cy="68" rx="30" ry="6" fill="#000" opacity=".15"/><path d="M10 64l8-16 14-4 8-10 14 6 10 8 8 16z" fill="#9aa09a" stroke="#6f756f" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 64l6-12 10-2 8 14z" fill="#b4b9b2" stroke="#6f756f" stroke-width="2"/>' },
  prairie: { n: 'Prairie fleurie', d: 'Un coin de fleurs sauvages : abeilles et papillons.', svg: '<ellipse cx="40" cy="68" rx="30" ry="7" fill="#7aa857"/><g stroke="#4f7a3c" stroke-width="2.4" stroke-linecap="round"><path d="M18 66V42M30 68V34M42 66V40M54 68V30M64 66V46"/></g><circle cx="18" cy="40" r="5" fill="#e8745a"/><circle cx="30" cy="32" r="5" fill="#f6c24b"/><circle cx="42" cy="38" r="5" fill="#9b6fd0"/><circle cx="54" cy="28" r="5" fill="#f4f0e4"/><circle cx="64" cy="44" r="5" fill="#e8745a"/>' },
  hotel: { n: 'Hôtel à insectes', d: 'Abeilles solitaires, coccinelles et perce-oreilles : moins de pucerons.', svg: '<ellipse cx="40" cy="72" rx="26" ry="5" fill="#000" opacity=".15"/><path d="M22 72V58M58 72V58" stroke="#6b4a2e" stroke-width="4"/><rect x="14" y="14" width="52" height="46" rx="3" fill="#a77d4e" stroke="#6b4a2e" stroke-width="3"/><g><rect x="18" y="18" width="14" height="12" fill="#e8c36a"/><rect x="34" y="18" width="14" height="12" fill="#6b4a2e"/><rect x="50" y="18" width="12" height="12" fill="#c98a5a"/><rect x="18" y="32" width="20" height="12" fill="#d9b88a"/><rect x="40" y="32" width="22" height="12" fill="#8a9a4a"/><rect x="18" y="46" width="12" height="10" fill="#c98a5a"/><rect x="32" y="46" width="14" height="10" fill="#e8c36a"/><rect x="48" y="46" width="14" height="10" fill="#6b4a2e"/></g><path d="M10 14l30-10 30 10z" fill="#b5503c" stroke="#7a3322" stroke-width="2.4" stroke-linejoin="round"/>' },
  hamac: { n: 'Hamac', d: 'Un coin de repos : la famille est plus heureuse.', svg: '<ellipse cx="40" cy="72" rx="32" ry="5" fill="#000" opacity=".14"/><path d="M12 70V20M68 70V20" stroke="#8a6240" stroke-width="5" stroke-linecap="round"/><path d="M12 24Q40 62 68 24Q40 44 12 24z" fill="#e8745a" stroke="#b9503a" stroke-width="1.6" stroke-linejoin="round"/><path d="M20 30Q40 52 60 30" stroke="#f6c24b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M12 22l-6-3M68 22l6-3" stroke="#6b4a2e" stroke-width="2" stroke-linecap="round"/><path d="M14 22c1 4 3 6 6 8M66 22c-1 4-3 6-6 8" stroke="#d9c9a2" stroke-width="1.4" fill="none"/>' }
};
function matCard(k, q) { const mt = MATS[k]; return '<article class="card t-mat"><div class="art"><svg viewBox="0 0 80 80" aria-hidden="true">' + mt.svg + '</svg>' + (q > 1 ? '<span class="cnt">×' + q + '</span>' : '') + '</div><h4>' + mt.n + '</h4><p class="lat" style="font-style:normal">' + mt.d + '</p><div class="tags"><span class="tag">' + (k === 'paillage' || k === 'compost' ? 'matériel' : k === 'trogne' ? 'technique' : k === 'canard' || k === 'nichoir' || k === 'poulailler' ? 'animal' : ['atelier', 'bocaux', 'sechoir'].includes(k) ? 'transformation' : ['ortie', 'prele', 'mycor'].includes(k) ? 'soin' : ['cuve', 'oya'].includes(k) ? 'eau' : ['plan', 'savoir'].includes(k) ? 'savoir' : 'mobilier') + '</span></div></article>'; }

/* ---------- haut de page ---------- */
const SEASON = m => (m >= 2 && m <= 4) ? 'Printemps' : (m >= 5 && m <= 7) ? 'Été' : (m >= 8 && m <= 10) ? 'Automne' : 'Hiver';
const SEASON_COL = { 'Printemps': '#7dbb5c', 'Été': '#e3b13b', 'Automne': '#cc7a2b', 'Hiver': '#7aa3c4' };
function dateStr(day, short) { const d = G.dateOf(day); return d.d + ' ' + (short ? MONTHS[d.m].slice(0, 4) + (MONTHS[d.m].length > 4 ? '.' : '') : MONTHS[d.m] + ' ' + d.y); }
function renderTop() {
  const d = G.dateOf(S.day), w = S.w, st = G.stats(S), se = SEASON(d.m);
  const wi = w.tmin < 0 ? 'frost' : w.rain >= 1 ? 'rain' : w.tmax > 22 ? 'sun' : 'cloud';
  $('when').innerHTML = '<b>' + dateStr(S.day) + '</b><span class="chip" id="clk">' + clockTxt() + '</span><button type="button" class="chip seachip" data-act="seasons" aria-label="Calendrier des saisons"><i style="background:' + SEASON_COL[se] + '"></i>' + se + ' <small>· ' + seasonInfo().nextTxt + '</small><span class="seabar"><b style="width:' + Math.round(seasonInfo().pct * 100) + '%;background:' + SEASON_COL[se] + '"></b></span></button>' +
    '<span style="display:inline-flex;align-items:center;gap:6px">' + ico(wi) + fmt(w.tmin, 0) + ' à ' + fmt(w.tmax, 0) + ' °C' + (w.ev ? ' · ' + ({ gel: 'gel', canicule: 'canicule', secheresse: 'sécheresse', tempete: 'tempête', orage: w.hail ? 'orage de grêle' : 'orage', neige: 'neige', vent: 'coup de vent', froid: 'vague de froid' })[w.ev] : w.rain >= 1 ? ' · pluie ' + fmt(w.rain, 0) + ' mm' : w.tmin < 0 ? ' · gelée' : '') + '</span>';
  const wr = document.querySelector('.garden-wrap'); if (wr) wr.dataset.wx = w.ev || '';
  const fc = G.forecastInfo(S), wa = $('wxalert'); if (wa) { wa.hidden = !fc; wa.className = 'wxalert' + (fc ? ' k-' + fc.kind : '') + (ui.wxOpen === (fc && fc.title) ? ' open' : ''); wa.setAttribute('data-act', 'wx-toggle'); const wk = fc ? fc.title + '|' + S.day : ''; if (fc && ui.wxOff === wk) wa.hidden = true; wa.innerHTML = fc ? '<b>' + fc.title + '</b><span>' + fc.tip + '</span><button type="button" class="wxx" data-act="wx-close" aria-label="Fermer l’alerte" data-k="' + wk + '">×</button>' : ''; }
  const g = (n, v, t, cls) => '<div class="gauge" title="' + t + '"><div class="row"><span>' + n + '</span><strong>' + v + '</strong></div><div class="bar ' + (cls || '') + '"><i style="width:' + clamp(parseFloat(String(v).replace(',', '.')), 0, 100) + '%"></i></div></div>';
  $('gauges').innerHTML = g('Autonomie', fmt(st.autonomy) + ' %', 'Part de ce qu’une forêt comestible peut couvrir (le quart des besoins : fruits, légumes, aromatiques). Base ' + st.aParts.base + ' % (récolte réelle sur 90 jours ' + st.aParts.prod + ' %, potentiel de la forêt ' + st.aParts.pot + ' %), multipliée par le bonus de tes guildes : +' + st.aParts.boost + ' % (' + st.guildsAuto + ' autonome(s) sur ' + st.guildsN + ' guilde(s)).') +
    '<div role="button" tabindex="0" data-act="fauna" class="gclick">' + g('Biodiversité', st.biodiv + ' %', 'Espèces différentes, strates présentes, plantes qui nourrissent les pollinisateurs. Touche pour voir la faune de ton jardin.') + '</div>' +
    '<div role="button" tabindex="0" data-act="scores" class="gclick">' + g('Jardin ★', G.scores(S).total + ' / 100', 'Moyenne de tes trois scores : biodiversité, récolte, esthétique. Touche pour le détail.') + '</div>' +
    g('Sol vivant', st.soil + ' %', 'Couvre-sols, légumineuses, paillage et compost améliorent le sol, et donc la croissance.');
}
const HAIR = ['#6b3f22', '#2b2018', '#d9a441', '#8a4b22'], SKIN = ['#f1c9a0', '#e3b184', '#f6d3b0', '#f1c9a0'];
function face(k, joy, sz) {
  if (isY() && S.family && S.family[k] && S.family[k].trad) { const g = { gardiens: 'mei', semeurs: 'zuri', myceliens: 'indira', veilleurs: 'yuna' }[S.family[k].trad], im = g && portraitImg(g, sz || 44); if (im) return '<span class="face face-p" style="display:inline-block;width:' + (sz || 44) + 'px;height:' + (sz || 44) + 'px;border-radius:50%;overflow:hidden;background:#f3ead2;flex:none">' + im.replace('class="portrait"', 'class="portrait" style="width:100%;height:auto;margin-top:-2px"') + '</span>'; } /* mode peuples : le portrait du guide de chaque peuple */
  const m = joy >= 66 ? 'M-6 4q6 7 12 0' : joy >= 40 ? 'M-5 6h10' : joy >= 22 ? 'M-5 8q5 -4 10 0' : 'M-6 9q6 -7 12 0';
  return '<svg class="face" width="' + (sz || 44) + '" height="' + (sz || 44) + '" viewBox="-18 -18 36 36" aria-hidden="true"><circle r="15" fill="' + SKIN[k % 4] + '"/><path d="M-15 -3a15 15 0 0 1 30 0q-8 -9 -15 -8t-15 8z" fill="' + HAIR[k % 4] + '"/>' + (k === 2 ? '<circle cx="-14" cy="-2" r="4" fill="' + HAIR[k % 4] + '"/><circle cx="14" cy="-2" r="4" fill="' + HAIR[k % 4] + '"/>' : '') + '<circle cx="-5" cy="0" r="1.8" fill="#2b2018"/><circle cx="5" cy="0" r="1.8" fill="#2b2018"/><path d="' + m + '" stroke="#7a3b2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>' + (joy < 22 ? '<path d="M-8 -5l4 1M8 -5l-4 1" stroke="#2b2018" stroke-width="1.4"/>' : '') + '</svg>';
}
const mood = j => j >= 80 ? 'Radieux' : j >= 60 ? 'Content' : j >= 40 ? 'Tranquille' : j >= 22 ? 'Grognon' : 'A faim';
function familyHtml() {
  const f = S.family, avg = Math.round(f.reduce((a, b) => a + b.joy, 0) / f.length);
  return '<p class="note-p">' + (isY() ? 'Les quatre peuples vivent autour du jardin. Plus elles mangent de ta récolte, avec des repas variés, plus elles sont heureuses.' : 'Plus ils mangent de ton jardin, des repas variés, plus ils sont heureux.') + ' Bonheur moyen : <b>' + avg + ' %</b>.</p><div class="fam">' + f.map((m, k) => {
    const t = m.hist.filter(x => S.day - x.day < 1).reduce((a, b) => a + b.kcal, 0);
    return '<div class="fm' + (m.joy < 25 ? ' sad' : '') + '">' + face(k, m.joy, 46) + '<div><b>' + m.n + '</b> <span class="k">' + (isY() && m.trad && G.TRADS[m.trad] ? G.TRADS[m.trad].m.join(', ') : m.members ? m.members.join(', ') : m.role) + '</span><div class="bar"><i style="width:' + Math.round(m.joy) + '%"></i></div><span class="k">' + mood(m.joy) + ' · ' + t + ' / ' + m.need + ' kcal aujourd’hui</span></div></div>'; }).join('') + '</div><div class="acts"><button type="button" class="btn sm primary" data-act="kitchen">' + ico('pot') + (isY() ? 'Cuisiner pour les peuples' : 'Cuisiner pour la famille') + '</button></div>';
}
function openSource() {
  const sc = G.succession(S), pct = Math.round(sc * 100), flow = Math.round(10 + 50 * sc);
  modal('La source', '<p class="note-p">Au bord du terrain, un filet d’eau subsiste. Il remplit <b>le puits</b> chaque jour : c’est au puits que tu puises l’eau pour arroser. À mesure que la vie revient (plantes, racines, humus, ombre), le sol garde mieux l’eau et la source coule plus fort.</p><p class="note-p">Débit actuel : <b>environ ' + flow + ' L par jour</b>, en plus de la pluie.</p><p class="note-p">Retour de la vie sur le terrain : <b>' + pct + ' %</b>.</p>');
}
function openGinkgo() {
  const n = G.ginkgoStock(S);
  if (n > 0) { const r = G.harvestGinkgo(S); toast(r + ' noyau' + (r > 1 ? 'x' : '') + ' de ginkgo récolté' + (r > 1 ? 's' : '') + ' : la monnaie du Comptoir.'); save(); render(); return; }
  const st = G.ginkgoStage(S), NM = ['Une pousse fragile', 'Un jeune ginkgo', 'Un grand ginkgo', 'Le ginkgo doré'], nx = G.ginkgoNext(S), rate = G.ginkgoRate(S);
  modal('Le ginkgo fondateur', '<p class="note-p"><b>' + NM[st] + '</b>. Le ginkgo est l’arbre survivant dont les noyaux servaient de monnaie : c’est lui qui nourrit les échanges de la Communauté du Noyau.</p><p class="note-p">' + (st === 0 ? 'Il est encore trop jeune pour donner des noyaux.' : 'Il produit environ <b>' + (Math.round(rate * 10) / 10).toString().replace('.', ',') + ' noyau' + (rate >= 2 ? 'x' : '') + ' par jour</b>, jusqu’à trois jours de réserve : reviens régulièrement. Plus la vie revient sur le terrain, plus il donne.') + '</p>' + (nx > 0 ? '<p class="note-p">Prochain stade dans environ <b>' + nx + ' jour' + (nx > 1 ? 's' : '') + '</b>.</p>' : '<p class="note-p">C’est son plein éclat.</p>'));
}
function takeLitter(i) { if (G.takeLitter(S, i)) { toast('Déchet ramassé (' + (S.dechets || 0) + ' en réserve) : 2 déchets = 1 pot.'); render(); } }
function openPuits() {
  const ps = G.puitsCheck(S);
  if (ps !== 'ok') { modal('Le vieux puits', '<p class="note-p">' + (ps === 'ruine' ? 'Un puits abandonné, envahi par les ronces : les pierres sont descellées et la margelle s’effondre. Il y a sûrement de l’eau au fond, mais tant qu’on ne l’a pas remis en état, tu dois te contenter de ta réserve et de la pluie.</p><p class="note-p">Lance la tâche <b>« Réhabiliter le puits »</b> (une journée de travail).' : 'Les travaux sont en cours : le puits sera prêt demain.') + '</p>'); return; }
  const sc = G.succession(S), tk = Math.round(S.tank), tm = Math.round(S.tankMax), flow = Math.round(10 + 50 * sc);
  modal('Le puits', '<p class="note-p">C’est ici que tu puises l’eau pour arroser tes plantes.</p><p class="note-p">Réserve : <b>' + tk + ' / ' + tm + ' L</b>.</p><p class="note-p">Chaque jour, le puits se remplit de la source (environ <b>' + flow + ' L</b>) et de la pluie. Plus la vie revient sur le terrain, plus il se remplit.</p>');
}
/* La Tanière du Savoir : habitation neutre, mémoire commune des quatre peuples */
const TAN_BACK = '<div class="acts" style="justify-content:center"><button type="button" class="btn sm" data-act="taniere">Retour à la Tanière</button></div>';
function openTaniere() {
  G.livreUpdate(S); save();
  const nl = Object.keys(S.livre || {}).length, al = G.albumInfo(S), ng = G.guilds(S).n;
  modal('La Tanière du Savoir', '<p class="note-p" style="text-align:center"><i>« Pour régénérer le monde de demain, il faut comprendre le vivant d’aujourd’hui. »</i></p>'
    + '<p class="note-p">Cette habitation n’appartient à aucun peuple : elle garde leur intelligence collective. Ce que tu observes dans ton jardin s’y inscrit, et devient un savoir de la communauté.</p>'
    + '<p class="note-p" style="text-align:center"><b>' + nl + '</b> association' + (nl > 1 ? 's' : '') + ' dans le grand livre · <b>' + al.n + ' / ' + al.total + '</b> espèces animales · <b>' + ng + '</b> guilde' + (ng > 1 ? 's' : '') + '</p>'
    + '<div class="acts" style="justify-content:center;flex-wrap:wrap"><button type="button" class="btn sm primary" data-act="taniere-livre">Grand livre du vivant</button><button type="button" class="btn sm" data-act="album">Encyclopédie du vivant</button><button type="button" class="btn sm" data-act="skills">Arbre des connaissances</button><button type="button" class="btn sm" data-act="taniere-plantes">Plantothèque</button><button type="button" class="btn sm" data-act="taniere-guildes">Bibliothèque des guildes</button><button type="button" class="btn sm" data-act="taniere-labo">Laboratoire</button><button type="button" class="btn sm" data-act="taniere-archives">Archives du Noyau</button><button type="button" class="btn sm" data-act="taniere-transmission">Transmission</button></div>'
    + '<p class="note-p" style="text-align:center;margin-top:12px"><b>Rejoindre la vraie vie</b><br>Des jardiniers documentent leurs plantes pour de vrai. Rejoins-les : ce que tu apprends ici te sert dans ton propre jardin.</p>'
    + '<div class="acts" style="justify-content:center;flex-wrap:wrap"><a class="btn sm primary" href="https://www.jflab.earth" target="_blank" rel="noopener">Rejoindre le JF Lab</a><a class="btn sm" href="https://board.jflab.earth/community" target="_blank" rel="noopener">Communauté du Noyau</a><a class="btn sm" href="https://www.jflab.earth/catalogue-plantes/" target="_blank" rel="noopener">Catalogue de plantes</a></div>');
}
/* Plantothèque : toutes les cartes de plantes du jeu, avec recherche et filtre par strate */
const PTQ = { q: '', st: '', n: 24 };
function openPlantotheque() {
  const STS = ['Arbre', 'Arbuste', 'Herbacée', 'Racine', 'Grimpante', 'Couvre-sol'], q = PTQ.q.trim().toLowerCase();
  const all = P.filter(p => !p.retired), list = all.filter(p => (!PTQ.st || p.strate === PTQ.st) && (!q || (p.name + ' ' + p.latin).toLowerCase().includes(q))), shown = list.slice(0, PTQ.n), own = new Set(Object.keys(S.cards || {}).map(Number)), kn = new Set(S.knowledge || []);
  modal('Plantothèque', '<p class="note-p">Toutes les plantes du jeu : <b>' + all.length + '</b> cartes. Cherche par nom, ou filtre par strate.</p>'
    + '<div class="acts" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><input id="ptq" value="' + esc(PTQ.q) + '" placeholder="Nom ou nom latin" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px;flex:1 1 140px"><button type="button" class="btn sm primary" data-act="pt-search">Chercher</button></div>'
    + '<div class="acts" style="justify-content:flex-start;flex-wrap:wrap;gap:6px;margin:8px 0">' + ['', ...STS].map(x => '<button type="button" class="pill ' + (PTQ.st === x ? 'on' : '') + '" data-act="pt-st" data-k="' + x + '">' + (x || 'Toutes') + '</button>').join('') + '</div>'
    + '<p class="note-p">Retrouve les fiches complètes, avec les retours de jardiniers, sur le <a href="https://www.jflab.earth/catalogue-plantes/" target="_blank" rel="noopener">catalogue du JF Lab</a>.</p>'
    + '<p class="note-p"><small>' + list.length + ' résultat' + (list.length > 1 ? 's' : '') + '</small></p>'
    + '<div class="gcards">' + shown.map(p => '<div>' + cardHtml(p, {}) + (own.has(p.id) ? '<p class="note-p" style="text-align:center"><small>Dans ta réserve</small></p>' : kn.has(p.id) ? '<p class="note-p" style="text-align:center"><small>Apprise</small></p>' : '') + '</div>').join('') + '</div>'
    + (list.length > shown.length ? '<div class="acts" style="justify-content:center"><button type="button" class="btn sm" data-act="pt-more">Voir plus</button></div>' : '') + TAN_BACK, true);
}
const LABO = { a: '', b: '' };
function openTaniereLabo(res) {
  const all = P.filter(p => !p.retired).slice().sort((x, y) => x.name.localeCompare(y.name, 'fr')), opt = v => '<option value="">Choisis une plante</option>' + all.map(p => '<option value="' + p.id + '"' + (String(v) === String(p.id) ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  let out = '';
  if (res) out = '<div style="margin:10px 0">' + (res.notes.length ? '<ul style="margin:6px 0 10px 18px;padding:0;line-height:1.5">' + res.notes.map(n => '<li>' + (n.t === 'good' ? '✔ ' : '✖ ') + esc(n.text) + '</li>').join('') + '</ul>' : '<p class="note-p">Ces deux plantes se côtoient sans s’aider ni se gêner, d’après ce que la communauté sait.</p>')
    + (res.nouveaux ? '<p class="note-p" style="text-align:center"><b>' + res.nouveaux + ' nouvelle' + (res.nouveaux > 1 ? 's' : '') + ' association' + (res.nouveaux > 1 ? 's' : '') + ' inscrite' + (res.nouveaux > 1 ? 's' : '') + ' dans le grand livre du vivant.</b></p>' : '') + '</div>';
  modal('Laboratoire d’expérimentation', '<p class="note-p">Rapproche deux plantes et regarde ce qu’elles se font. Ce que tu découvres ici s’inscrit dans le grand livre du vivant.</p>'
    + '<div style="display:grid;gap:8px"><select id="laboa" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px">' + opt(LABO.a) + '</select><select id="labob" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px">' + opt(LABO.b) + '</select></div>'
    + '<div class="acts" style="justify-content:center"><button type="button" class="btn sm primary" data-act="labo-go">Expérimenter</button></div>' + out + TAN_BACK, true);
}
function openTaniereLivre() {
  G.livreUpdate(S); save(); const L = S.livre || {}, ks = Object.keys(L).sort((a, b) => L[b] - L[a]);
  const nn = ks.length, rw = S.livreRw || {}, nxt = G.LIVRE_PALIERS.find(([k]) => !rw[k]), due = G.LIVRE_PALIERS.some(([k]) => nn >= k && !rw[k]);
  modal('Grand livre du vivant', '<p class="note-p">Chaque association bénéfique que tu observes dans ton jardin, ou que tu étudies au laboratoire, est inscrite ici une fois pour toutes. C’est le savoir que ta communauté a acquis par l’expérience.</p>'
    + (due ? '<div class="acts" style="justify-content:center"><button type="button" class="btn sm primary" data-act="livre-claim">Récupérer la récompense du savoir</button></div>' : nxt ? '<p class="note-p" style="text-align:center"><small>Prochain palier : ' + nxt[0] + ' associations' + (isY() ? '' : ' (+' + nxt[1] + ' ginkgos)') + '</small></p>' : '')
    + (ks.length ? '<ul class="log">' + ks.map(k => '<li><span class="d">' + dateStr(L[k], true) + '</span> ' + esc(k) + '</li>').join('') + '</ul>' : '<p class="note-p">Le livre est encore vierge. Plante un arbre entouré d’arbustes, de plantes basses, de racines et de grimpantes : les premières associations viendront s’y écrire.</p>') + TAN_BACK, true);
}
function openTaniereGuildes() {
  const ng = G.guilds(S).n;
  modal('Bibliothèque des guildes', '<p class="note-p">Une <b>guilde</b> est un arbre entouré de plantes qui s’entraident. Pour qu’elle compte, il lui faut au moins <b>quatre strates différentes</b> autour de l’arbre (arbuste, herbacée, racine, grimpante, couvre-sol) et <b>cinq espèces</b>.</p>'
    + '<ul style="margin:6px 0 10px 18px;padding:0;line-height:1.5"><li>Une plante qui <b>fixe l’azote</b> nourrit ses voisines gourmandes.</li><li>Une plante <b>mellifère</b> attire les pollinisateurs : plus de fruits.</li><li>Une plante à <b>odeur forte</b> éloigne une partie des ravageurs.</li><li>Un <b>couvre-sol</b> garde l’humidité : tu arroses moins.</li><li>Une plante à <b>faucher</b> nourrit le sol en paillage.</li><li>Deux arbres côte à côte <b>se disputent</b> la lumière et l’eau : laisse-leur de la place.</li></ul>'
    + '<p class="note-p">Tu as <b>' + ng + '</b> guilde' + (ng > 1 ? 's' : '') + ' dans ton jardin. Une guilde avec de l’azote et des pollinisateurs ou des plantes répulsives devient autonome.</p>' + TAN_BACK, true);
}
function openTaniereArchives() {
  const T = G.TRIBE_INTRO, d = G.TRADS;
  modal('Archives du Noyau', G.TRAD_KEYS.map(k => '<div style="margin:0 0 12px"><b>' + T[k].ico + ' ' + esc(T[k].h) + '</b><br><i>' + esc(T[k].lead) + '</i>' + T[k].p.map(x => '<p class="note-p">' + esc(x) + '</p>').join('') + '<p class="note-p"><small>Refuge : ' + esc(d[k].refuge.toLowerCase()) + ' · ' + esc(d[k].m.join(', ')) + '</small></p></div>').join('') + TAN_BACK, true);
}
function openTaniereTransmission() {
  modal('Transmission', '<p class="note-p">Les anciens transmettent ce qu’ils savent : des missions pour avancer au fil des peuples, et un défi de connaissance chaque jour.</p><div class="acts" style="justify-content:center;flex-wrap:wrap"><button type="button" class="btn sm primary" data-act="gj-open">Missions des peuples</button><button type="button" class="btn sm" data-act="taniere-learn">Savoir du jour</button></div>' + (S.yali ? sendBlock() : '') + TAN_BACK);
}
/* Transmettre (parties peuples) : renvoyer ses graines en surplus aux autres communautés par l'oiseau messager */
function sendBlock() {
  const f = G.sendInfo(S), names = f.pick.map(it => P[it.pid].name.toLowerCase());
  return '<h3 style="margin:12px 0 4px">Transmettre un colis de graines</h3><p class="note-p">Une graine gardée ne sert qu’une fois ; une graine transmise fait naître une autre forêt. Prépare un colis avec tes sachets en surplus (tu gardes toujours les 8 meilleurs pour ton jardin) : l’oiseau messager le porte à une autre communauté, qui te répondra par une plante rare dans ton prochain colis.</p>'
    + (f.pick.length ? '<p class="note-p"><small>Dans le colis (' + f.pick.length + ' sachet' + (f.pick.length > 1 ? 's' : '') + ') : ' + names.join(', ') + '.</small></p>' : '')
    + '<p class="note-p" style="text-align:center"><small>' + (f.sent ? f.sent + ' colis déjà envoyé' + (f.sent > 1 ? 's' : '') : 'Aucun colis envoyé pour l’instant') + '</small></p>'
    + '<div class="acts" style="justify-content:center">' + (f.can ? '<button type="button" class="btn sm primary" data-act="send-parcel">Confier le colis à l’oiseau messager</button>' : '<p class="note-p"><small>' + f.why + '</small></p>') + '</div>';
}
function sendParcelUI() {
  const r = G.sendParcel(S); if (!r.ok) { toast(r.msg); return; } save();
  modal(r.first ? 'Ton premier colis s’envole' : 'Colis envoyé', '<p class="note-p">L’oiseau messager emporte <b>' + r.n + ' sachets</b> vers une autre communauté : ' + r.names.map(n => n.toLowerCase()).join(', ') + '.</p>' + (r.first ? '<p class="note-p"><i>« Ce que tu donnes aujourd’hui reviendra en forêt demain. »</i> La révolution du Noyau dépasse maintenant les limites de ton jardin.</p>' : '') + '<p class="note-p">' + (r.fv ? '+' + r.fv + ' ginkgos. ' : '') + 'La communauté répondra par une plante rare dans ton prochain colis.</p>');
  render();
}
/* La Table d’Abondance (La Taverne des Quatre Peuples) : lieu commun, neutre, où l’on cuisine et où l’on se retrouve */
function openTable() {
  const rd = G.jobsReady(S).length, nj = (S.jobs || []).length, cel = (S.cellar || []).reduce((a, x) => a + x.n, 0);
  modal('La Table d’Abondance', '<p class="note-p" style="text-align:center"><b>La Taverne des Quatre Peuples</b><br><i>« Quatre peuples, une terre, une même table. »</i></p>'
    + '<p class="note-p">Une grande salle commune, une terrasse couverte de vigne, des lanternes et des tables garnies des récoltes de la forêt comestible. Ici, on <b>cuisine</b> les fruits, légumes et champignons, et on <b>transforme</b> la récolte pour la garder : confitures, sirops, pickles, desserts, tisanes séchées.</p>'
    + '<p class="note-p" style="text-align:center"><small>' + nj + ' préparation' + (nj > 1 ? 's' : '') + ' en cours' + (rd ? ' · <b>' + rd + ' prête' + (rd > 1 ? 's' : '') + '</b>' : '') + ' · ' + cel + ' au cellier</small></p>'
    + '<div class="acts" style="justify-content:center;flex-wrap:wrap"><button type="button" class="btn sm primary" data-act="kitchen">Cuisiner un repas</button><button type="button" class="btn sm primary" data-act="atelier">Transformer la récolte</button><button type="button" class="btn sm" data-act="house-tab" data-t="cellier">Le cellier</button>' + (rd ? '<button type="button" class="btn sm" data-act="table-collect">Récupérer les préparations prêtes</button>' : '') + '</div>'
    + '<div class="acts" style="justify-content:center;flex-wrap:wrap"><button type="button" class="btn sm" data-act="gj-open">Missions des peuples</button><button type="button" class="btn sm" data-act="taniere">La Tanière du Savoir</button></div>');
}
/* écran commun aux quatre habitations des peuples (même mise en page que la Tanière et la Table) */
function openHab(r) {
  const d = G.TRADS[r], T0 = G.TRIBE_INTRO[r]; if (!d) return;
  const k = G.TRAD_KEYS.indexOf(r), m = (S.family || [])[k], on = ((S.trad || {})[r] || 0) > 0, met = ((S.met || {})[r] || 0) > 0, pn = pName();
  const RES = { gardiens: ['mei', G.MEI], semeurs: ['zuri', G.ZURI], myceliens: ['indira', G.INDIRA], veilleurs: ['yuna', G.YUNA] }[r];
  const st = on ? pn + ' connaît cette tradition.' : met ? pn + ' a rencontré ce peuple et va apprendre auprès d’eux.' : pn + ' ne connaît pas encore ce peuple : on le rencontrera en jouant.';
  const btn = (act, label, pri, extra) => '<button type="button" class="btn sm' + (pri ? ' primary' : '') + '" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>';
  const rdy = G.semsReady ? G.semsReady(S) : 0, mt = S.mats || {};
  const ACTS = {
    gardiens: [btn('serre-open', 'Entrer dans la serre', 1)],
    semeurs: [btn('gj-spade', 'Poser une guilde', 1), btn('fab-open', 'Atelier de fabrication')],
    myceliens: [btn(isY() ? 'table-open' : 'house-open', isY() ? 'La Table d’Abondance' : 'Le cellier et les peuples', 1)].concat((mt.paillage > 0 ? [btn('mode-mat', 'Pailler', 0, ' data-k="paillage"')] : []), (mt.compost > 0 ? [btn('mode-mat', 'Composter', 0, ' data-k="compost"')] : [])),
    veilleurs: [btn('fauna', 'Les visiteurs du jardin', 1), btn('photos', 'Mes photos')]
  }[r] || [];
  const who = RES ? '<div class="fy-card">' + (portraitImg(RES[0], 96) || '') + '<div class="fy-id"><b>' + esc(RES[1].n) + '</b><span>' + esc(RES[1].t) + '</span><strong>' + esc(d.n) + '</strong></div></div>' + habQ(RES[1].n) + '<p class="fy-role">' + esc(RES[1].d) + '</p>' : '';
  const sub = r === 'gardiens' ? (rdy ? rdy + ' semis prêt' + (rdy > 1 ? 's' : '') + ' à la nursery.' : 'Graines et noyaux germent ici, avant de partir au jardin.') : '';
  const fN = S.feuilles || 0, give = r === 'myceliens' && fN > 0 ? '<div class="acts" style="justify-content:center;margin:4px 0 10px">' + btn('leaf-give', '🍂 Donner ' + (fN > 1 ? 'tes ' + fN + ' brassées' : 'ta brassée') + ' de feuilles', 1) + '</div>' : '';
  modal(d.refuge, '<p class="note-p" style="text-align:center"><b>' + esc(d.g) + '</b>' + (T0 ? '<br><i>' + esc(T0.lead) + '</i>' : '') + '</p>' + give + who
    + '<p class="note-p">' + esc(d.d) + (sub ? ' ' + esc(sub) : '') + '</p>'
    + habList(r, RES && RES[1].n) + (isY() ? habWith(r) : '')
    + '<p class="note-p" style="text-align:center"><small>' + esc(st) + '</small></p>'
    + '<div class="acts" style="justify-content:center;flex-wrap:wrap">' + ACTS.join('') + '</div>'
    + '<div class="acts" style="justify-content:center;flex-wrap:wrap">' + btn('tribe-info', 'À propos de ce peuple', 0, ' data-p="' + r + '"') + btn('famille', 'Les quatre peuples') + btn('gj-open', actLabel()) + '</div>');
}
/* les membres d'un peuple qui travaillent avec le joueur (Conseil), même bloc dans les quatre habitations et la nursery */
const LEAD_OF0 = { gardiens: 'Mei', semeurs: 'Zuri', myceliens: 'Indira', veilleurs: 'Yuna' };
const leadOf = r => G.leadName(S, LEAD_OF0[r]);
function habWith(r) {
  const d = G.TRADS[r], mine = (S.conseil || []).filter(c => c.k === r), J = G.CJOBS || {};
  let h = '<h3 style="margin:12px 0 6px">' + esc(d.g) + ' à tes côtés</h3>';
  if (mine.length) h += '<ul class="gl">' + mine.map(c => '<li><b>' + esc(c.n) + '</b> · ' + (c.job && J[c.job] ? 'chantier : ' + esc(J[c.job].t.toLowerCase()) + ' (' + esc(J[c.job].d) + ')' : 'sans chantier pour l’instant') + '</li>').join('') + '</ul><div class="acts" style="justify-content:center"><button type="button" class="btn sm" data-act="conseil-open">Donner un chantier</button></div>';
  else h += '<p class="note-p">Personne de ce peuple ne travaille encore avec toi. Quand Guildéon te proposera la leçon ' + (/^[AEIOU]/.test(leadOf(r)) ? 'd’' : 'de ') + esc(leadOf(r)) + ', réponds-y : ce peuple te confiera alors des membres pour t’aider au jardin.</p>';
  return h;
}
const yFirst = () => (S && S.gardener && S.gardener.first) || '';
const actLabel = () => !isY() ? 'Actions du jardinier' : yFirst() ? 'Actions de ' + yFirst() : 'Mes actions';
/* les habitants d'un peuple, avec leur rôle et leur réplique */
function habList(k, skip) { const H = G.HABITANTS, m = G.TRADS[k].m, he = G.HEROES[k]; return '<div class="habl">' + m.concat(m.includes(he) ? [] : [he]).filter(n => n !== skip && !(isY() && S.chosen && n === G.heroOf(S))).map(n => { const h = H[n] || {}; return '<div class="habi"><b>' + esc(n) + '</b>' + (h.r ? '<span>' + esc(h.r) + '</span>' : '') + (h.q ? '<i>« ' + esc(h.q) + ' »</i>' : '') + '</div>'; }).join('') + '</div>'; }
const habQ = n => { const h = G.HABITANTS[n]; return h ? '<p class="tr-tip">« ' + esc(h.q) + ' »</p>' : ''; };
function openRefuge(r) {
  if (r === 'savoir') { openTaniere(); return; }
  if (r === 'table') { openTable(); return; }
  openHab(r);
}
function openTribe(k) {
  const T0 = G.TRIBE_INTRO[k], d = G.TRADS[k]; if (!T0) return; S.tribeSeen = S.tribeSeen || {}; S.tribeSeen[k] = true;
  modal(T0.h, '<div class="tr-card"><div class="tr-ico">' + T0.ico + '</div><p class="tr-lead">' + esc(T0.lead) + '</p></div>' + T0.p.map(x => '<p class="note-p">' + esc(x) + '</p>').join('')
    + habList(k) + '<p class="note-p"><b>Refuge :</b> ' + esc(d.refuge) + '</p><p class="tr-tip">💡 ' + esc(T0.tip) + '</p><button type="button" class="btn pri" data-act="close">Compris</button>');
}
function tribeCheck(qs) {
  if (!S.yali || S.arcV) return; S.tribeSeen = S.tribeSeen || {};
  if ($('layer').innerHTML || ui.gOpen || (S.tuto && !S.tuto.done) || ui.tribeT > Date.now()) return;
  const q = qs.find(x => !x.done && !x.daily && G.questPeuple(x.id) && !S.tribeSeen[G.questPeuple(x.id)]); if (!q) return;
  ui.tribeT = Date.now() + 4000; openTribe(G.questPeuple(q.id));
}
function openIndira() {
  const I = G.INDIRA, d = G.TRADS.myceliens, on = ((S.trad || {}).myceliens || 0) > 0;
  const img = portraitImg('indira', 118);
  modal('Indira', habQ('Indira') + '<div class="fy-card">' + (img || '') + '<div class="fy-id"><b>' + esc(I.n) + '</b><span>' + esc(I.t) + '</span><strong>' + esc(d.n) + '</strong><small class="sk-xp">Refuge : ' + esc(d.refuge.toLowerCase()) + '</small></div></div>'
    + '<p class="fy-role">' + esc(I.d) + '</p><p class="note-p"><b>Son conseil :</b> ' + esc(I.tip) + '</p>'
    + '<p class="note-p">' + (on ? esc(pName()) + ' connaît déjà la tradition des Mycéliens.' : 'Tu la connaîtras mieux en nourrissant le sol : paillage, compost, champignons.') + '</p>');
}
function openZuri() {
  const alt = G.leadAlt(S, 'Zuri'), I = alt || G.ZURI, nN = I.n, d = G.TRADS.semeurs, on = ((S.trad || {}).semeurs || 0) > 0;
  const img = portraitImg('zuri', 118);
  modal(nN, habQ(nN) + '<div class="fy-card">' + (img || '') + '<div class="fy-id"><b>' + esc(I.n) + '</b><span>' + esc(I.t) + '</span><strong>' + esc(d.n) + '</strong><small class="sk-xp">Refuge : ' + esc(d.refuge.toLowerCase()) + '</small></div></div>'
    + '<p class="fy-role">' + esc(I.d) + '</p><p class="note-p"><b>Son conseil :</b> ' + esc(I.tip) + '</p>'
    + '<p class="note-p">' + (on ? esc(pName()) + ' connaît déjà la tradition des Semeurs.' : (alt ? 'Tu le connaîtras mieux en plantant et en semant avec lui.' : 'Tu la connaîtras mieux en plantant et en semant avec elle.')) + '</p>');
}
function openMei() {
  const I = G.MEI, d = G.TRADS.gardiens, on = ((S.trad || {}).gardiens || 0) > 0;
  const img = portraitImg('mei', 118);
  modal('Mei', habQ('Mei') + '<div class="fy-card">' + (img || '') + '<div class="fy-id"><b>' + esc(I.n) + '</b><span>' + esc(I.t) + '</span><strong>' + esc(d.n) + '</strong><small class="sk-xp">Refuge : ' + esc(d.refuge.toLowerCase()) + '</small></div></div>'
    + '<p class="fy-role">' + esc(I.d) + '</p><p class="note-p"><b>Son conseil :</b> ' + esc(I.tip) + '</p>'
    + '<p class="note-p">' + (on ? esc(pName()) + ' connaît déjà la tradition des Gardiens.' : 'Tu la connaîtras mieux en semant et en gardant les graines avec elle.') + '</p>');
}
/* fiche d'un habitant (hors guides) : portrait, rôle, peuple et réplique */
function openHabitant(n) {
  const h = G.HABITANTS[n]; if (!h) return; const d = G.TRADS[h.k], img = portraitImg(n.toLowerCase(), 118);
  modal(n, habQ(n) + '<div class="fy-card">' + (img || '<div class="tr-ico">' + ((G.TRIBE_INTRO[h.k] || {}).ico || '') + '</div>') + '<div class="fy-id"><b>' + esc(n) + '</b><span>' + esc(h.r) + '</span><strong>' + esc(d.n) + '</strong><small class="sk-xp">Refuge : ' + esc(d.refuge.toLowerCase()) + '</small></div></div>');
}
function openYuna() {
  const alt = G.leadAlt(S, 'Yuna'), I = alt || G.YUNA, nN = I.n, d = G.TRADS.veilleurs, on = ((S.trad || {}).veilleurs || 0) > 0;
  const img = portraitImg('yuna', 118);
  modal(nN, habQ(nN) + '<div class="fy-card">' + (img || '') + '<div class="fy-id"><b>' + esc(I.n) + '</b><span>' + esc(I.t) + '</span><strong>' + esc(d.n) + '</strong><small class="sk-xp">Refuge : ' + esc(d.refuge.toLowerCase()) + '</small></div></div>'
    + '<p class="fy-role">' + esc(I.d) + '</p><p class="note-p"><b>Son conseil :</b> ' + esc(I.tip) + '</p>'
    + '<p class="note-p">' + (on ? esc(pName()) + ' connaît déjà la tradition des Veilleurs.' : (alt ? 'Tu le connaîtras mieux en observant le vivant avec lui.' : 'Tu la connaîtras mieux en observant le vivant avec elle.')) + '</p>');
}
function openFamily() { if (isY()) { modal('Les peuples', harmonyHtml() + familyHtml() + (S.arcV ? '<h3 class="gh">Le Conseil</h3>' + conseilHtml() : '') + tradHtml()); return; } modal('La famille', harmonyHtml() + familyHtml() + '<p class="note-p" style="margin-top:10px">Camille et Léa vivent dans la maison. Ils sortent dans la cour de 10 h à 11 h et de 16 h à 17 h (heure de ton appareil), soit 2 h par jour.</p>'); }
function EXTRA() { const m = S.mats, mode = ui.mode && ui.mode.type === 'mat' ? ui.mode.k : null; const mat = k => (m[k] > 0) ? '<button type="button" class="pill mat ' + (mode === k ? 'on' : '') + '" data-act="mode-mat" data-k="' + k + '">' + MATS[k].n + ' ' + (m[k] || 0) + '</button>' : ''; const h = ''  + mat('treille') + mat('pergola') + mat('serre') + mat('mare') + mat('ruche') + mat('hamac') + mat('prairie') + mat('hotel') + mat('banc') + mat('mangeoire') + mat('boismort') + mat('pierres') + mat('grandeserre') + mat('ortie') + mat('prele') + mat('nichoir') + mat('oya') + mat('cuve') + mat('mycor') + mat('plan') + mat('savoir') + mat('atelier') + mat('poulailler') + mat('sechoir') + mat('bocaux') + (S.atelier ? '<button type="button" class="pill mat" data-act="atelier">Atelier</button>' : '') + mat('trogne') + mat('canard') ; return { h, n: (h.match(/class="pill mat/g) || []).length }; }

/* ---------- découverte progressive (nouvelles parties seulement) : les boutons apparaissent au fil de la progression ---------- */
const PROG_LABEL = { kitchen: 'le garde-manger', shop: 'la boutique', skills: 'les compétences' };
function progReveal(k) {
  if (!S.prog || !PROG_LABEL[k]) return true;
  const st = S.tuto && !S.tuto.done && S.tuto.step != null ? S.tuto.step : 99, lvl = G.xpInfo(S).lvl;
  const ok = k === 'kitchen' ? ((S.meals || 0) > 0 || (S.stock || []).length > 0 || S.maxPlantings >= 3) : k === 'shop' ? (st >= 8 || S.maxPlantings >= 3 || lvl >= 2) : k === 'skills' ? (st >= 7 || lvl >= 2) : (S.maxPlantings >= 3 || st >= 99);
  if (ok && !S.prog.seen[k]) { S.prog.seen[k] = 1; if (st >= 99) setTimeout(() => toast('Nouveau : ' + PROG_LABEL[k] + ' (disponible).'), 600); }
  return ok;
}
function renderRes() {
  const st = G.stats(S), m = S.mats, mode = ui.mode && ui.mode.type === 'mat' ? ui.mode.k : null;
  const mat = k => (m[k] > 0 || ['paillage', 'compost', 'chemin'].includes(k)) ? '<button type="button" class="pill mat ' + (mode === k ? 'on' : '') + '" data-act="mode-mat" data-k="' + k + '"' + (m[k] > 0 ? '' : ' disabled') + '>' + MATS[k].n + ' ' + (m[k] || 0) + '</button>' : '';
  const kg = S.stock.reduce((a, b) => a + b.kg, 0), X = G.xpInfo(S);
  const PLUS = a => '<button type="button" class="plus" data-act="' + a + '" aria-label="Ajouter" title="Ajouter">+</button>', xpp = Math.round(X.into / X.need * 100);
  $('res').innerHTML = '<div class="items"><div class="idrow"><button type="button" class="xpcard" data-act="profil" title="Ton profil de jardinier"><span class="star"><b>' + X.lvl + '</b></span><span class="xpt"><small>' + (isY() ? ((G.TRIBE_INTRO[S.chosenTrad] || {}).ico || '') + ' ' + pName() + ' · niv. ' : 'Jardinier niv. ') + X.lvl + '</small><span class="xpbar"><i style="width:' + xpp + '%"></i></span><em>' + Math.round(X.into) + ' / ' + Math.round(X.need) + ' XP</em></span></button><span role="button" tabindex="0" class="pill" data-act="shop" title="Tes ginkgos : ouvre la boutique" style="cursor:pointer">' + GK(16) + (S.feves || 0) + '<span class="lb"> ginkgos</span>' + PLUS('shop') + '</span><button type="button" class="pill' + (S.pts > 0 ? ' on' : '') + '" data-act="skills" title="Points de compétence à dépenser : ouvre les compétences">' + ico('leaf') + (S.pts || 0) + '<span class="lb"> point' + ((S.pts || 0) > 1 ? 's' : '') + ' de compétence</span><span class="sh"> pt</span></button></div>' + (EXTRA().n ? '<button type="button" class="pill" data-act="stock">Matériel · ' + EXTRA().n + '</button>' : '') + macHud() + '</div>';
  const rb = (act, icon, label, bdg, cl) => '<button type="button" class="rb' + (cl || '') + '" data-act="' + act + '" title="' + label + '" aria-label="' + label + '"><span class="rc">' + icon + (bdg ? '<em class="bdg">' + bdg + '</em>' : '') + '</span><small>' + label + '</small></button>';
  const SV = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const rv = progReveal, RB = (k, ...a) => rv(k) ? rb(k, ...a) : '';
  $('rail').innerHTML = RB('kitchen', ico('pot'), 'Garde-manger', kg >= .05 ? fmt(kg, kg < 10 ? 1 : 0) + ' kg' : '') + rb('menu', SV('M4 7h16M4 12h16M4 17h16'), 'Menu');
  const gd = G.guildeon(S);
  const tile = (act, icon, label) => '<button type="button" class="tile" data-act="' + act + '" title="' + label + '"><span class="ti">' + icon + '</span><small>' + label + '</small></button>';
  const lt = $('lefttiles'); if (lt) lt.innerHTML = tile('journal', ico('book'), 'Carnet') + tile('herbier', ico('leaf'), 'Herbier');
  { const vf = $('vilfab'); if (vf) { const on = !!(isY() && window.V3D && V3D.on && V3D.goVillage && !V3D.inForest), atV = on && V3D.atVillage(); vf.hidden = !on; const t = atV ? 'Revenir au jardin' : 'Aller au village'; if (vf.dataset.s !== t) { vf.dataset.s = t; vf.title = t; vf.setAttribute('aria-label', t); vf.innerHTML = atV ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l5-4 5 4v9H3zM11 9l5-4 5 4v11h-8M6.5 20v-4h3v4"/></svg>'; } } }
  const bt = $('brtiles'); if (bt) bt.innerHTML = tile('shop', ico('basket'), isY() ? 'Comptoir' : 'Boutique') + tile('serre-open', ico('serre'), 'Serre') + tile('tool-faux', ico('leaf'), ui.tool === 'faux' ? 'Tondre ✓' : 'Tondre') + tile('tool-spade', ico('pelle'), 'Pelle') + (S.atelier ? tile('atelier', ico('pot'), 'Atelier') : '');
  const gt = $('gtools'); if (gt) gt.innerHTML = S.yali ? '' : '<button type="button" class="round" data-act="gt-harvest" title="Tout récolter" aria-label="Tout récolter">' + ico('basket') + '</button><button type="button" class="round" data-act="gt-mulch" title="Tout pailler" aria-label="Tout pailler">' + ico('leaf') + '</button><button type="button" class="round" data-act="gt-water" title="Tout arroser" aria-label="Tout arroser">' + ico('drop') + '</button>';
}

/* ---------- jardin isométrique ---------- */
const GROUND = { 'Printemps': ['#a9d37e', '#8fc069'], 'Été': ['#b9cc68', '#a2b956'], 'Automne': ['#b9bc6a', '#a5a85a'], 'Hiver': ['#c3d0bc', '#aebfa4'] };
const TW = 46, TH = 23, OX = 334, OY = 150, BH = 8, PT = 14, INS = .06;
const PHONE = () => window.innerWidth <= 560, defView = () => ({ z: PHONE() ? 1.0 : 1, cx: 380, cy: PHONE() ? 300 : 286 });
['gesturestart','gesturechange','gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
let VROT = 0, view = defView();
function rot(c, r) { switch (VROT) { case 0: return [c, r]; case 1: return [ROWS - r, c]; case 2: return [COLS - c, ROWS - r]; default: return [r, COLS - c]; } }
function irot(a, b) { switch (VROT) { case 0: return [a, b]; case 1: return [b, ROWS - a]; case 2: return [COLS - a, ROWS - b]; default: return [COLS - b, a]; } }
const dispDims = () => VROT % 2 ? [ROWS, COLS] : [COLS, ROWS];
const isoX = (c, r) => { const q = rot(c, r); return OX + (q[0] - q[1]) * TW; }, isoY = (c, r) => { const q = rot(c, r); return OY + (q[0] + q[1]) * TH; };
function kview(dw, dh) { return { KS: Math.min(1, 14 / (dw + dh)), CGx: OX + (dw - dh) / 2 * TW, CGy: OY + (dw + dh) / 2 * TH }; }
function wpos(X, Y) {
  if (!VROT) return [X, Y]; const b = kview(COLS, ROWS), xl = (X - 380) / b.KS + b.CGx, yl = (Y - 311) / b.KS + b.CGy, s1 = (xl - OX) / TW, s2 = (yl - OY) / TH, c = (s1 + s2) / 2, r = (s2 - s1) / 2, q = rot(c, r), d = dispDims(), k = kview(d[0], d[1]);
  return [380 + (OX + (q[0] - q[1]) * TW - k.CGx) * k.KS, 311 + (OY + (q[0] + q[1]) * TH - k.CGy) * k.KS];
}
function mv(X, Y, svg) { const p = wpos(X, Y), dx = p[0] - X, dy = p[1] - Y; return VROT ? '<g transform="translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ')">' + svg + '</g>' : svg; }
const pt = (c, r, lift) => (isoX(c, r)).toFixed(1) + ',' + (isoY(c, r) - (lift || 0)).toFixed(1);
const poly = (pts, fill, extra) => '<polygon points="' + pts.join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
function shade2(hex, f) { return shade(hex, f); }


function decorExtras(m) {
  let s = '';
  const cols = ['#f2b13a', '#e9654f', '#f4f1ea', '#b86fd0', '#6ea8e0', '#f08ab0'];
  const fl = [[60, 400], [120, 436], [200, 462], [40, 340], [88, 372], [320, 500], [660, 440], [712, 392], [610, 478], [690, 300], [736, 440], [250, 512]];
  fl.forEach(([x, y], k) => { const r = rnd(k * 17 + 2); let f = ''; f += '<ellipse cx="' + x + '" cy="' + (y + 4) + '" rx="16" ry="5" fill="#000" opacity=".08"/>';
    for (let n = 0; n < 6; n++) { const px = x + (r() - .5) * 26, py = y + (r() - .5) * 8, h = 7 + r() * 8; f += '<path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + 'v-' + h.toFixed(1) + '" stroke="#4f7d3a" stroke-width="1.6"/><circle cx="' + px.toFixed(1) + '" cy="' + (py - h).toFixed(1) + '" r="' + (2.6 + r() * 1.6).toFixed(1) + '" fill="' + (m >= 2 && m <= 9 ? cols[(k + n) % 6] : '#b9a77a') + '"/>'; } s += mv(x, y, f); });
  [[40, 470], [560, 508], [716, 500], [20, 250]].forEach(([x, y], k) => { s += mv(x, y, '<ellipse cx="' + x + '" cy="' + y + '" rx="12" ry="6.5" fill="#9a968a"/><ellipse cx="' + (x - 2) + '" cy="' + (y - 2) + '" rx="8" ry="4" fill="#b4b0a3"/>'); });
  // brouette
  s += mv(66, 258, '<g transform="translate(66 258)"><ellipse cx="2" cy="6" rx="22" ry="6" fill="#000" opacity=".15"/><path d="M-16 -2l26-8 8 8-26 10z" fill="#a8623a"/><path d="M-16 -2l26-8" stroke="#7a431f" stroke-width="2"/><circle cx="-14" cy="6" r="5" fill="#3a2b20"/><path d="M12 -8l16-6M14 0l16-6" stroke="#8a6240" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="-2" cy="-7" rx="9" ry="3" fill="#6a4e39"/></g>');
  return s;
}

function decorHouse(x, y, m) {
  const a = 36, b = 18, H = 40, A = 4, wl = '#efe3c9', wr = '#d5c3a0', r1 = '#c8553a', r2 = '#a3402c';
  const L = [x - a, y], R = [x + a, y], B = [x, y + b], T = [x, y - b];
  const up = (p, h) => [p[0], p[1] - h], ap = [x, y - H - 30];
  const f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  const ov = 1.14, Lo = [x - a * ov, y - H + 3], Ro = [x + a * ov, y - H + 3], Bo = [x, y + b * ov - H + 3];
  let s = '<ellipse cx="' + x + '" cy="' + (y + 8) + '" rx="' + (a + 16) + '" ry="' + (b + 7) + '" fill="#000" opacity=".16"/>';
  s += poly([f(L), f(B), f(up(B, H)), f(up(L, H))], wl) + poly([f(B), f(R), f(up(R, H)), f(up(B, H))], wr);
  // porte (face gauche) et fenêtre (face droite)
  s += poly([(x - 22) + ',' + (y + 5.5), (x - 12) + ',' + (y + 10.5), (x - 12) + ',' + (y - 14), (x - 22) + ',' + (y - 19)], '#7a5236');
  s += '<circle cx="' + (x - 14) + '" cy="' + (y - 3) + '" r="1.1" fill="#f1d28a"/>';
  s += poly([(x + 10) + ',' + (y + 4), (x + 25) + ',' + (y - 3.5), (x + 25) + ',' + (y - 20), (x + 10) + ',' + (y - 12.5)], '#8fc1d6', ' stroke="#7a5236" stroke-width="1.6"');
  s += '<path d="M' + (x + 17.5) + ' ' + (y + .2) + 'V' + (y - 16.5) + 'M' + (x + 10) + ' ' + (y - 4) + 'L' + (x + 25) + ' ' + (y - 11.8) + '" stroke="#7a5236" stroke-width="1.2"/>';
  // toit en pavillon
  s += poly([f(ap), f(Lo), f(Bo)], r1) + poly([f(ap), f(Bo), f(Ro)], r2);
  s += '<path d="M' + f(Lo) + 'L' + f(Bo) + 'L' + f(Ro) + '" fill="none" stroke="#7d3322" stroke-width="1.2"/>';
  // cheminée + fumée
  s += poly([(x + 14) + ',' + (y - H - 22), (x + 22) + ',' + (y - H - 18), (x + 22) + ',' + (y - H - 36), (x + 14) + ',' + (y - H - 40)], '#8b6a56');
  s += '<ellipse cx="' + (x + 18) + '" cy="' + (y - H - 38) + '" rx="4.6" ry="2.4" fill="#5e463a"/>';
  if (m <= 3 || m >= 9) s += '<g class="smoke" fill="#fff" opacity=".7"><circle cx="' + (x + 18) + '" cy="' + (y - H - 46) + '" r="3.4"/><circle cx="' + (x + 21) + '" cy="' + (y - H - 55) + '" r="4.6"/><circle cx="' + (x + 17) + '" cy="' + (y - H - 66) + '" r="5.6" opacity=".6"/></g>';
  return s;
}
const ATX = 122, ATY = 240, PLX = 250, PLY = 100;
function decorBarrel(x, y, ratio) {
  const w = 15, h = 24, lvl = clamp(ratio, 0, 1);
  return '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + (w + 5) + '" ry="7" fill="#000" opacity=".18"/>' +
    '<path d="M' + (x - w) + ' ' + (y - h) + 'v' + h + 'a' + w + ' 6.5 0 0 0 ' + (2 * w) + ' 0v-' + h + 'z" fill="#7b5a3d"/>' +
    '<path d="M' + (x - w) + ' ' + (y - h * .62) + 'a' + w + ' 6.5 0 0 0 ' + (2 * w) + ' 0M' + (x - w) + ' ' + (y - h * .22) + 'a' + w + ' 6.5 0 0 0 ' + (2 * w) + ' 0" stroke="#4d3826" stroke-width="2" fill="none"/>' +
    '<ellipse cx="' + x + '" cy="' + (y - h) + '" rx="' + w + '" ry="6.5" fill="#4d3826"/><ellipse cx="' + x + '" cy="' + (y - h + (1 - lvl) * 2.4) + '" rx="' + (w - 2.2) + '" ry="4.6" fill="#4f9bd0" opacity="' + (.35 + lvl * .6).toFixed(2) + '"/>';
}
function decorTree(x, y, sc, m, seed, col) {
  const q = { id: 900 + seed, name: 'décor', strate: 'Arbre', col: col || '#d9383a', tags: [] };
  return '<g transform="translate(' + (x - 40 * sc).toFixed(1) + ' ' + (y - 66 * sc).toFixed(1) + ') scale(' + sc + ')">' + sprite(q, { stage: 'mature', prog: 1, ready: false, m, seed }) + '</g>';
}
function decorBush(x, y, sc, m, seed) {
  const q = { id: 950 + seed, name: 'décor', strate: 'Arbuste', col: '#d9383a', tags: [] };
  return '<g transform="translate(' + (x - 40 * sc).toFixed(1) + ' ' + (y - 66 * sc).toFixed(1) + ') scale(' + sc + ')">' + sprite(q, { stage: 'mature', prog: 1, ready: false, m, seed }) + '</g>';
}
function butterflies(n, m) {
  if (m < 3 || m > 9 || n <= 0) return '';
  const cols = ['#f2b13a', '#6ea8e0', '#f08a6b', '#fff3c4'];
  let s = '<g style="pointer-events:none">';
  for (let k = 0; k < n; k++) { const r = rnd(k * 31 + 7), x = 120 + r() * 520, y = 120 + r() * 260, c = cols[k % 4];
    s += '<g transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"><g class="bfly" style="animation-delay:' + (-r() * 6).toFixed(1) + 's"><ellipse cx="-4" cy="0" rx="4.4" ry="3" fill="' + c + '" stroke="#5b4630" stroke-width=".6"/><ellipse cx="4" cy="0" rx="4.4" ry="3" fill="' + c + '" stroke="#5b4630" stroke-width=".6"/><path d="M0-2V3" stroke="#3a2b20" stroke-width="1.2"/></g></g>'; }
  return s + '</g>';
}

/* ---------- mobilier ---------- */
const FURN_INFO = {
  chemin: { n: 'Sentier', d: 'Un sentier de gravier entre les parcelles : il ne prend aucune place de plante. Il part du bord du jardin et se trace en glissant ; les plantes qu’il longe se soignent sans piétiner le sol, et un beau sentier rend la famille plus heureuse.', unit: 'un tronçon' },
  treille: { n: 'Treille', d: 'Un support pour les grimpantes voisines (haricot, pois, vigne, kiwi).' },
  pergola: { n: 'Pergola', d: 'Support pour les grimpantes voisines, et ombre fraîche l’été pour les plantes qui la préfèrent.' },
  serre: { n: 'Serre froide', d: 'Abrite ses voisines du gel (jusqu’à 4 °C de plus) et réchauffe le sol en hiver.' },
  mare: { n: 'Mare', d: 'Garde l’air humide, attire grenouilles et libellules (moins de limaces) et augmente la biodiversité.' },
  canard: { n: 'Canards coureurs indiens', d: 'Ces canards se tiennent debout comme des bouteilles et patrouillent toute la journée : ils mangent les limaces. Installe-les à la mare : les plantes dans un rayon de 3 parcelles sont presque à l’abri des attaques de limaces.' },
  trogne: { n: 'Trogne (arbre têtard)', d: 'Une technique de taille ancestrale : on coupe un arbre à hauteur d’homme, il repart en dizaines de rejets. Tous les 3 mois, tu récoltes les branches : +4 paillage et les plantes poussent 60 % plus vite pendant 20 jours (cumulable jusqu’à 60 jours). Touche un arbre au bord du jardin pour le former.' },
  grandeserre: { n: 'Grande serre', d: 'Une vraie serre : les plantes exotiques fragiles au froid (bananier, agrumes, curcuma…) y survivent, et ses voisines sont protégées du gel (jusqu’à 9 °C de plus). Elle donne aussi un coup de pouce de croissance l’hiver. Les plantes exotiques n’apparaissent dans les boosters qu’une fois la serre posée.' },
  boismort: { n: 'Tas de bois mort', d: 'Branches et souches empilées : abri pour hérissons, insectes et champignons. Augmente la biodiversité.' },
  pierres: { n: 'Tas de pierres', d: 'Un refuge pour lézards, orvets et insectes du sol. Augmente la biodiversité.' },
  prairie: { n: 'Prairie fleurie', d: 'Un coin laissé aux fleurs sauvages : abeilles et papillons y viennent. Augmente la biodiversité.' },
  hotel: { n: 'Hôtel à insectes', d: 'Abeilles solitaires, coccinelles et perce-oreilles y nichent. Augmente la biodiversité.' },
  cabane: { n: 'Cabane dans les arbres', d: 'Une habitation dans la forêt : les humains vivent au cœur de la nature. À poser entre les guildes, là où il y a de la place.' },
  banc: { n: 'Banc', d: 'Un banc pour souffler et regarder les animaux passer. Prendre un moment au jardin y est plus reposant, et ça compte pour l’esthétique.' },
  poulailler: { n: 'Poulailler', d: 'Les poules se promènent dans toute la forêt et grimpent aux arbres si un renard rôde. Touche-le pour voir les œufs.' },
  mangeoire: { n: 'Mangeoire à oiseaux', d: 'Remplis-la tous les trois jours : les oiseaux viennent et se laissent observer.' },
  hamac: { n: 'Hamac', d: 'Un coin de repos entre deux poteaux. Tant qu’il est posé à côté d’au moins 3 plantes en bonne santé, la famille est plus heureuse (+10 de bonheur visé). Un jardin qu’on a envie d’habiter.' },
  ruche: { n: 'Ruche', d: 'Les abeilles pollinisent les fleurs voisines : plus de fruits pour les vivaces et les plantes gourmandes proches. Compte aussi dans la biodiversité.' }
};
const FURNK = ['poulailler', 'treille', 'pergola', 'serre', 'grandeserre', 'mare', 'ruche', 'hamac', 'boismort', 'pierres', 'prairie', 'hotel', 'banc', 'mangeoire', 'cabane'];
const TARGET = { poulailler: '<b>Poulailler :</b> touche l’endroit du jardin où tu veux l’installer. Les poules se baladeront ensuite partout dans la forêt.', chemin: '<b>Sentier :</b> glisse depuis le bord du jardin (ou depuis un sentier) pour le tracer. Touche un tronçon pour le retirer. Les cercles orange marquent les plantes encore sans sentier.', ortie: 'Touche une plante : le purin agit sur elle et ses voisines.', prele: 'Touche une plante : la décoction protège elle et ses voisines.', oya: 'Touche la plante à arroser en continu.', mycor: 'Touche un arbre ou un arbuste.', nichoir: 'Touche un arbre pour y fixer le nichoir.' };
const INSTANT = ['atelier', 'oies', 'moutons', 'chevres', 'vaches', 'sechoir', 'cuve', 'savoir', 'plan', 'bocaux'];
const dia = (cx, cy, k) => [(cx).toFixed(1) + ',' + (cy - TH * k).toFixed(1), (cx + TW * k).toFixed(1) + ',' + cy.toFixed(1), (cx).toFixed(1) + ',' + (cy + TH * k).toFixed(1), (cx - TW * k).toFixed(1) + ',' + cy.toFixed(1)];
function furnTile(k, cx, cy, m, seed, cell) {
  const R = rnd(seed * 11 + 3); let s = '';
  if (k === 'chemin') {
    s += poly(dia(cx, cy + 5, .98), '#9c8a66') + poly(dia(cx, cy + 3, .96), '#d9c9a2');
    for (let n = 0; n < 11; n++) { const a = R() * 6.28, d = R() * .62, x = cx + Math.cos(a) * d * TW * .9, y = cy + 3 + Math.sin(a) * d * TH * .9; s += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (3 + R() * 3).toFixed(1) + '" ry="' + (1.6 + R() * 1.6).toFixed(1) + '" fill="' + (n % 3 ? '#bfae88' : '#efe5c6') + '" opacity=".9"/>'; }
    return s;
  }
  if (k === 'ruche') {
    s += poly(dia(cx, cy + 4, .9), '#7d9a52') + poly(dia(cx, cy + 3, .84), '#8fae5f');
    s += '<g stroke="#4f7d3a" stroke-width="2" fill="none" stroke-linecap="round"><path d="M' + (cx - 28) + ' ' + (cy + 8) + 'q-2 -10 1 -16M' + (cx + 26) + ' ' + (cy + 9) + 'q2 -10 -1 -17"/></g><circle cx="' + (cx - 27) + '" cy="' + (cy - 9) + '" r="3.2" fill="#f2b13a"/><circle cx="' + (cx + 25) + '" cy="' + (cy - 10) + '" r="3.2" fill="#f4f1ea"/>';
    s += '<rect x="' + (cx - 15) + '" y="' + (cy - 2) + '" width="4" height="9" fill="#6b4a2e"/><rect x="' + (cx + 11) + '" y="' + (cy - 2) + '" width="4" height="9" fill="#6b4a2e"/>';
    s += '<path d="M' + (cx - 17) + ' ' + (cy - 2) + 'v-12h34v12z" fill="#e8c36a" stroke="#a77d2a" stroke-width="1.6"/><path d="M' + (cx - 18) + ' ' + (cy - 14) + 'v-12h36v12z" fill="#f0d283" stroke="#a77d2a" stroke-width="1.6"/><path d="M' + (cx - 21) + ' ' + (cy - 26) + 'h42l-5 -10h-32z" fill="#c8553a" stroke="#8f3a28" stroke-width="1.4"/><rect x="' + (cx - 6) + '" y="' + (cy - 9) + '" width="12" height="3.6" rx="1.8" fill="#4a3526"/>';
    for (let n = 0; n < 4; n++) s += '<g class="bee b' + n + '"><ellipse cx="' + (cx - 14 + n * 9) + '" cy="' + (cy - 30 - (n % 2) * 8) + '" rx="3.2" ry="2.2" fill="#f2b13a"/><path d="M' + (cx - 14 + n * 9) + ' ' + (cy - 32 - (n % 2) * 8) + 'v4" stroke="#2b2018" stroke-width="1.2"/><ellipse cx="' + (cx - 14 + n * 9) + '" cy="' + (cy - 33.5 - (n % 2) * 8) + '" rx="2.4" ry="1.2" fill="#dff0f6" opacity=".8"/></g>';
    return s;
  }
  if (k === 'mare') {
    s += poly(dia(cx, cy + 6, .98), '#6d6a60') + poly(dia(cx, cy + 4, .94), '#a9a597');
    s += poly(dia(cx, cy + 4, .76), '#3f86b4') + poly(dia(cx, cy + 4, .62), '#5aa9d6');
    s += '<ellipse class="ripple" cx="' + (cx - 8) + '" cy="' + (cy + 3) + '" rx="12" ry="4.6" fill="none" stroke="#d8f0fb" stroke-width="1.4" opacity=".6"/><ellipse class="ripple r2" cx="' + (cx + 10) + '" cy="' + (cy + 7) + '" rx="9" ry="3.4" fill="none" stroke="#d8f0fb" stroke-width="1.2" opacity=".5"/>';
    s += '<ellipse cx="' + (cx + 12) + '" cy="' + (cy + 2) + '" rx="7" ry="2.8" fill="#4d9a4c"/><ellipse cx="' + (cx - 14) + '" cy="' + (cy + 9) + '" rx="5.4" ry="2.2" fill="#5fae58"/><circle cx="' + (cx + 14) + '" cy="' + (cy + 1) + '" r="2.3" fill="#f6b8cf"/>';
    for (let n = 0; n < 6; n++) { const x = cx - 38 + n * 3 + (n > 2 ? 52 : 0), y = cy + 6 - Math.abs(n - 2.5) * 2.6; s += '<path d="M' + x + ' ' + (y + 5) + 'q' + (n % 2 ? 2 : -2) + ' -14 ' + (n % 2 ? 4 : -3) + ' -22" stroke="#4f7d3a" stroke-width="2" fill="none" stroke-linecap="round"/>'; }
    if (cell && cell.ducks) [[-12, 6, '#f3e7cf', '#b8a67e'], [10, 2, '#c8a46a', '#8f7440']].forEach(([dx, dy, f, st], n) => { s += '<g class="duck d' + n + '" transform="translate(' + (cx + dx) + ' ' + (cy + dy) + ')"><ellipse cx="0" cy="2" rx="6" ry="2" fill="#000" opacity=".18"/><path d="M-4 0c-3-9 0-19 5-23 3-2 7-1 6 2-1 3-3 4-4 6 2 8 0 13-3 15z" fill="' + f + '" stroke="' + st + '" stroke-width=".9"/><path d="M7 -20l6 1.4-5.6 2z" fill="#e8892b"/><circle cx="5.4" cy="-21" r="1" fill="#2b2018"/></g>'; });
    s += '<ellipse cx="' + (cx - 26) + '" cy="' + (cy + 8) + '" rx="5" ry="3" fill="#8f8b7d"/><ellipse cx="' + (cx + 27) + '" cy="' + (cy + 6) + '" rx="4.2" ry="2.5" fill="#7f7b6e"/>';
    return s;
  }
  if (k === 'pergola') {
    const H = 58, left = [cx - TW * .86, cy + 1], right = [cx + TW * .86, cy + 1], top = [cx, cy - TH * .86 + 1], bot = [cx, cy + TH * .86 + 1];
    const post = (p, a) => '<rect x="' + (p[0] - 2.8) + '" y="' + (p[1] - H) + '" width="5.6" height="' + (H + 2) + '" rx="1.5" fill="' + (a ? '#7a5636' : '#966b45') + '"/>';
    s += poly(dia(cx, cy + 3, .98), '#8a6a4a') + poly(dia(cx, cy + 2, .93), '#b08a5a');
    s += '<g stroke="#8d6a45" stroke-width="1.2" opacity=".8"><path d="M' + (cx - 26) + ' ' + (cy - 3) + 'l26 13M' + (cx - 12) + ' ' + (cy - 10) + 'l26 13M' + (cx + 2) + ' ' + (cy - 17) + 'l26 13"/></g>';
    s += post(top, 1) + post(left, 1) + post(right, 0) + post(bot, 0);
    const ty = -H, A = [top[0], top[1] + ty], Bq = [right[0], right[1] + ty], C = [bot[0], bot[1] + ty], D = [left[0], left[1] + ty];
    s += poly([A, Bq, C, D].map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)), '#a07848', ' opacity=".28"');
    for (let n = 0; n <= 6; n++) { const t = n / 6, x1 = A[0] + (D[0] - A[0]) * t, y1 = A[1] + (D[1] - A[1]) * t, x2 = Bq[0] + (C[0] - Bq[0]) * t, y2 = Bq[1] + (C[1] - Bq[1]) * t; s += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="#7a5636" stroke-width="3.2" stroke-linecap="round"/>'; }
    s += '<path d="M' + A.join(' ') + 'L' + Bq.join(' ') + 'L' + C.join(' ') + 'L' + D.join(' ') + 'Z" fill="none" stroke="#6b4a2e" stroke-width="3.4" stroke-linejoin="round"/>';
    if (m >= 3 && m <= 10) for (let n = 0; n < 9; n++) { const x = A[0] - 40 + R() * 80, y = A[1] + 6 + R() * 24; s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (3 + R() * 2.6).toFixed(1) + '" fill="' + (m >= 9 ? '#c7a24a' : '#5aa04c') + '" opacity=".9"/>'; }
    return s;
  }
  if (k === 'boismort') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    [[-14, 2, 0], [8, 4, 0], [-4, -8, 0], [-16, -10, 0], [12, -9, 0]].forEach(a => { s += '<rect x="' + (cx + a[0] - 17) + '" y="' + (cy + a[1] - 6) + '" width="34" height="9" rx="4.5" fill="#8a6240" stroke="#4a3322" stroke-width="1.6"/><circle cx="' + (cx + a[0] - 14) + '" cy="' + (cy + a[1] - 1.5) + '" r="2.6" fill="#d9b88a"/>'; });
    return s;
  }
  if (k === 'pierres') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    s += '<path d="M' + (cx - 30) + ' ' + (cy + 6) + 'l9-20 17-5 10-12 17 8 12 10 9 19z" fill="#9aa09a" stroke="#6f756f" stroke-width="2.4" stroke-linejoin="round"/><path d="M' + (cx - 10) + ' ' + (cy + 6) + 'l7-14 12-3 9 17z" fill="#b4b9b2" stroke="#6f756f" stroke-width="2"/>';
    return s;
  }
  if (k === 'prairie') {
    s += poly(dia(cx, cy + 4, .98), '#7aa857') + poly(dia(cx, cy + 3, .9), '#8fbb62');
    const R2 = rnd(cx * 7 + cy * 13); for (let n = 0; n < 16; n++) { const x = cx - 36 + R2() * 72, y = cy - 6 + R2() * 20, h = 14 + R2() * 18, col = ['#e8745a', '#f6c24b', '#9b6fd0', '#f4f0e4', '#e86fa0'][n % 5]; s += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'v-' + h.toFixed(1) + '" stroke="#4f7a3c" stroke-width="2" stroke-linecap="round"/><circle cx="' + x.toFixed(1) + '" cy="' + (y - h).toFixed(1) + '" r="4.2" fill="' + col + '"/>'; }
    return s;
  }
  if (k === 'cabane') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    s += '<path d="M' + cx + ' ' + (cy + 6) + 'V' + (cy - 14) + '" stroke="#6b4a2e" stroke-width="6" stroke-linecap="round"/><circle cx="' + cx + '" cy="' + (cy - 26) + '" r="15" fill="#5f9c45"/><rect x="' + (cx - 12) + '" y="' + (cy - 14) + '" width="24" height="4" fill="#8a6240"/><rect x="' + (cx - 9) + '" y="' + (cy - 25) + '" width="18" height="12" fill="#b98a4c"/><path d="M' + (cx - 12) + ' ' + (cy - 24) + 'L' + cx + ' ' + (cy - 35) + 'L' + (cx + 12) + ' ' + (cy - 24) + 'Z" fill="#4d8a3a"/>';
    return s;
  }
  if (k === 'banc') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    s += '<path d="M' + (cx - 24) + ' ' + (cy + 6) + 'V' + (cy - 8) + 'M' + (cx + 24) + ' ' + (cy + 6) + 'V' + (cy - 8) + '" stroke="#8a6240" stroke-width="4.5" stroke-linecap="round"/><rect x="' + (cx - 32) + '" y="' + (cy - 12) + '" width="64" height="7" rx="2" fill="#b98a4c"/><rect x="' + (cx - 32) + '" y="' + (cy - 30) + '" width="64" height="5" rx="2" fill="#b98a4c"/><rect x="' + (cx - 32) + '" y="' + (cy - 22) + '" width="64" height="5" rx="2" fill="#b98a4c"/>';
    return s;
  }
  if (k === 'poulailler') return decorPoulailler(cx, cy + 6);
  if (k === 'mangeoire') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    s += '<path d="M' + cx + ' ' + (cy + 6) + 'V' + (cy - 30) + '" stroke="#8a6240" stroke-width="5" stroke-linecap="round"/><rect x="' + (cx - 22) + '" y="' + (cy - 34) + '" width="44" height="6" rx="2" fill="#b98a4c"/><path d="M' + (cx - 20) + ' ' + (cy - 34) + 'V' + (cy - 48) + 'h40v14" fill="#d9b88a" stroke="#8a6240" stroke-width="2.4"/><path d="M' + (cx - 26) + ' ' + (cy - 46) + 'l26-16 26 16z" fill="#b5503c" stroke="#7a3322" stroke-width="2.4" stroke-linejoin="round"/>';
    return s;
  }
  if (k === 'hotel') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    s += '<path d="M' + (cx - 18) + ' ' + (cy + 4) + 'V' + (cy - 12) + 'M' + (cx + 18) + ' ' + (cy + 4) + 'V' + (cy - 12) + '" stroke="#6b4a2e" stroke-width="4"/><rect x="' + (cx - 28) + '" y="' + (cy - 54) + '" width="56" height="46" rx="3" fill="#a77d4e" stroke="#6b4a2e" stroke-width="3"/>';
    [['#e8c36a', 0, 0], ['#6b4a2e', 1, 0], ['#c98a5a', 2, 0], ['#d9b88a', 0, 1], ['#8a9a4a', 2, 1], ['#c98a5a', 0, 2], ['#e8c36a', 1, 2], ['#6b4a2e', 2, 2]].forEach(a => { s += '<rect x="' + (cx - 24 + a[1] * 16) + '" y="' + (cy - 50 + a[2] * 14) + '" width="14" height="12" fill="' + a[0] + '"/>'; });
    s += '<path d="M' + (cx - 32) + ' ' + (cy - 54) + 'l32-12 32 12z" fill="#b5503c" stroke="#7a3322" stroke-width="2.4" stroke-linejoin="round"/>';
    return s;
  }
  if (k === 'hamac') {
    s += poly(dia(cx, cy + 4, .98), '#7d9a52') + poly(dia(cx, cy + 3, .9), '#8fae5f');
    const x1 = cx - 30, x2 = cx + 30, yb = cy + 4, yt = cy - 36;
    s += '<path d="M' + x1 + ' ' + yb + 'V' + yt + 'M' + x2 + ' ' + yb + 'V' + yt + '" stroke="#8a6240" stroke-width="4.5" stroke-linecap="round"/>';
    s += '<path d="M' + x1 + ' ' + (yt + 4) + 'Q' + cx + ' ' + (cy + 8) + ' ' + x2 + ' ' + (yt + 4) + 'Q' + cx + ' ' + (cy - 10) + ' ' + x1 + ' ' + (yt + 4) + 'z" fill="#e8745a" stroke="#b9503a" stroke-width="1.4" stroke-linejoin="round"/>';
    s += '<path d="M' + (x1 + 8) + ' ' + (yt + 12) + 'Q' + cx + ' ' + (cy + 1) + ' ' + (x2 - 8) + ' ' + (yt + 12) + '" stroke="#f6c24b" stroke-width="3" fill="none" stroke-linecap="round"/>';
    s += '<ellipse cx="' + (cx - 14) + '" cy="' + (cy - 12) + '" rx="7" ry="3.4" fill="#f7efd6" stroke="#d9c9a2" stroke-width="1"/>';
    s += '<path d="M' + (x1 - 2) + ' ' + (yt + 1) + 'l6 3M' + (x2 + 2) + ' ' + (yt + 1) + 'l-6 3" stroke="#6b4a2e" stroke-width="1.8" stroke-linecap="round"/>';
    return s;
  }
  if (k === 'grandeserre') {
    const H = 40, a = .94, L = [cx - TW * a, cy + 2], Rr = [cx + TW * a, cy + 2], T = [cx, cy - TH * a + 2], B = [cx, cy + TH * a + 2];
    const up = (p, h) => [p[0], p[1] - h], f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
    const ridgeA = [(T[0] + Rr[0]) / 2, (T[1] + Rr[1]) / 2 - H - 18], ridgeB = [(L[0] + B[0]) / 2, (L[1] + B[1]) / 2 - H - 18];
    s += poly(dia(cx, cy + 3, .99), '#7f6a4b') + poly(dia(cx, cy + 2, .92), '#5f4630');
    s += poly([f(up(T, H)), f(up(Rr, H)), f(Rr), f(T)], '#cfe6ee', ' opacity=".3"') + poly([f(up(T, H)), f(up(L, H)), f(L), f(T)], '#cfe6ee', ' opacity=".26"');
    const px = cx - 6, py = cy + 4;
    s += '<path d="M' + px + ' ' + py + 'q4-18 0-34" stroke="#7a5636" stroke-width="4" fill="none" stroke-linecap="round"/>';
    [[-18, -2], [18, -2], [-12, 9], [12, 9], [0, -13]].forEach(([dx, dy]) => { s += '<path d="M' + px + ' ' + (py - 34) + 'q' + dx + ' ' + (dy - 10) + ' ' + (dx * 1.5) + ' ' + (dy + 7) + '" stroke="#4f9a4a" stroke-width="4.5" fill="none" stroke-linecap="round"/>'; });
    s += '<ellipse cx="' + (cx + 20) + '" cy="' + (cy + 4) + '" rx="9" ry="4" fill="#6fae58"/><ellipse cx="' + (cx + 14) + '" cy="' + (cy - 6) + '" rx="8" ry="3.4" fill="#5fae58" transform="rotate(-24 ' + (cx + 14) + ' ' + (cy - 6) + ')"/><ellipse cx="' + (cx + 27) + '" cy="' + (cy - 5) + '" rx="8" ry="3.4" fill="#7dbb5c" transform="rotate(22 ' + (cx + 27) + ' ' + (cy - 5) + ')"/><circle cx="' + (cx + 20) + '" cy="' + (cy + 8) + '" r="2.6" fill="#f0b23a"/><circle cx="' + (cx - 20) + '" cy="' + (cy + 8) + '" r="2.8" fill="#e0603a"/><circle cx="' + (cx - 28) + '" cy="' + (cy + 5) + '" r="2.6" fill="#f0b23a"/>';
    s += poly([f(up(L, H)), f(up(B, H)), f(B), f(L)], '#dff0f6', ' opacity=".42"') + poly([f(up(B, H)), f(up(Rr, H)), f(Rr), f(B)], '#c3e0ea', ' opacity=".4"');
    s += poly([f(up(L, H)), f(up(B, H)), f(ridgeB)], '#e8f6fa', ' opacity=".5"') + poly([f(up(B, H)), f(up(Rr, H)), f(ridgeA), f(ridgeB)], '#dcf0f6', ' opacity=".45"');
    s += '<path d="M' + f(up(L, H)) + 'L' + f(up(B, H)) + 'L' + f(up(Rr, H)) + 'M' + f(L) + 'L' + f(B) + 'L' + f(Rr) + 'M' + f(up(B, H)) + 'V' + B[1].toFixed(1) + 'M' + f(up(L, H)) + 'V' + L[1].toFixed(1) + 'M' + f(up(Rr, H)) + 'V' + Rr[1].toFixed(1) + 'M' + f(up(L, H)) + 'L' + f(ridgeB) + 'L' + f(up(B, H)) + 'M' + f(ridgeB) + 'L' + f(ridgeA) + 'L' + f(up(Rr, H)) + '" stroke="#fff" stroke-width="2" fill="none" opacity=".9" stroke-linejoin="round"/>';
    return s;
  }
  if (k === 'serre') {
    const H = 26, a = .86, L = [cx - TW * a, cy + 2], Rr = [cx + TW * a, cy + 2], T = [cx, cy - TH * a + 2], B = [cx, cy + TH * a + 2];
    const up = (p, h) => [p[0], p[1] - h], f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
    const ridgeA = [(T[0] + Rr[0]) / 2, (T[1] + Rr[1]) / 2 - H - 14], ridgeB = [(L[0] + B[0]) / 2, (L[1] + B[1]) / 2 - H - 14];
    s += poly(dia(cx, cy + 3, .98), '#7f6a4b') + poly(dia(cx, cy + 2, .9), '#6a4e39');
    s += poly([f(up(T, H)), f(up(Rr, H)), f(Rr), f(T)], '#cfe6ee', ' opacity=".28"') + poly([f(up(T, H)), f(up(L, H)), f(L), f(T)], '#cfe6ee', ' opacity=".25"');
    for (let n = 0; n < 4; n++) { const x = cx - 18 + n * 12, y = cy - 2 + (n % 2) * 6; s += '<path d="M' + x + ' ' + y + 'v-6" stroke="#4f9a4a" stroke-width="2" stroke-linecap="round"/><circle cx="' + x + '" cy="' + (y - 8) + '" r="3.4" fill="#7dbb5c"/>'; }
    s += poly([f(up(L, H)), f(up(B, H)), f(B), f(L)], '#dff0f6', ' opacity=".42"') + poly([f(up(B, H)), f(up(Rr, H)), f(Rr), f(B)], '#c3e0ea', ' opacity=".5"');
    s += poly([f(up(L, H)), f(up(B, H)), f(ridgeB)], '#e8f6fa', ' opacity=".5"') + poly([f(up(B, H)), f(up(Rr, H)), f(ridgeA), f(ridgeB)], '#dcf0f6', ' opacity=".55"');
    s += '<path d="M' + f(up(L, H)) + 'L' + f(up(B, H)) + 'L' + f(up(Rr, H)) + 'M' + f(L) + 'L' + f(B) + 'L' + f(Rr) + 'M' + f(up(B, H)) + 'V' + B[1].toFixed(1) + 'M' + f(up(L, H)) + 'L' + f(ridgeB) + 'L' + f(up(B, H)) + 'M' + f(ridgeB) + 'L' + f(ridgeA) + 'L' + f(up(Rr, H)) + 'M' + f(up(L, H)) + 'V' + L[1].toFixed(1) + 'M' + f(up(Rr, H)) + 'V' + Rr[1].toFixed(1) + '" stroke="#fff" stroke-width="2.2" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".95"/>';
    return s;
  }
  // treille
  return '<g transform="translate(' + (cx - 40).toFixed(1) + ' ' + (cy - 62).toFixed(1) + ')">' + treille() + '</g>';
}

/* ---------- le jardinier et le chien ---------- */
const RING = .26;
const walk = { N: {}, ring: [] };
function rebuildWalk() {
  const N = {}, ring = [], add = (k, c, r) => { N[k] = { k, c, r, adj: [] }; return k; };
  const link = (a, b) => { if (!N[a] || !N[b] || a === b) return; if (!N[a].adj.includes(b)) N[a].adj.push(b); if (!N[b].adj.includes(a)) N[b].adj.push(a); };
  const seq = [[-RING, -RING]]; for (let c = 0; c < COLS; c++) seq.push([c + .5, -RING]); seq.push([COLS + RING, -RING]);
  for (let r = 0; r < ROWS; r++) seq.push([COLS + RING, r + .5]); seq.push([COLS + RING, ROWS + RING]);
  for (let c = COLS - 1; c >= 0; c--) seq.push([c + .5, ROWS + RING]); seq.push([-RING, ROWS + RING]);
  for (let r = ROWS - 1; r >= 0; r--) seq.push([-RING, r + .5]);
  const key = (c, r) => 'b' + c.toFixed(2) + '_' + r.toFixed(2);
  seq.forEach(([c, r]) => ring.push(add(key(c, r), c, r)));
  ring.forEach((k, n) => link(k, ring[(n + 1) % ring.length]));
  { const vk = (x, y) => 'v' + x + '_' + y; (S.paths || []).forEach(pk0 => { const [x1, y1, x2, y2] = G.pparse(pk0); add(vk(x1, y1), x1, y1); add(vk(x2, y2), x2, y2); });
    (S.paths || []).forEach(pk0 => { const [x1, y1, x2, y2] = G.pparse(pk0); link(vk(x1, y1), vk(x2, y2)); });
    const dm = G.dims(S); Object.keys(N).filter(k => k[0] === 'v').forEach(k => { const n = N[k]; if (n.c === 0 || n.r === 0 || n.c === dm[0] || n.r === dm[1]) { let best = null, bd = 1e9; ring.forEach(q => { const d = (N[q].c - n.c) ** 2 + (N[q].r - n.r) ** 2; if (d < bd) { bd = d; best = q; } }); link(k, best); } }); }
  { const KS = Math.min(1, 14 / (COLS + ROWS)), CGx = OX + (COLS - ROWS) / 2 * TW, CGy = OY + (COLS + ROWS) / 2 * TH;
    const ys = YARD.map(([X, Y], n) => { const xl = (X - 380) / KS + CGx, yl = (Y - 311) / KS + CGy, s1 = (xl - OX) / TW, s2 = (yl - OY) / TH; return add('y' + n, (s1 + s2) / 2, (s2 - s1) / 2); });
    ys.forEach((a, n) => ys.forEach((b, m) => { if (n < m && Math.hypot(N[a].c - N[b].c, N[a].r - N[b].r) < 2.6 / KS * .6 + 1.2) link(a, b); }));
    [ys[5], ys[3], ys[4]].forEach(a => { let best = null, bd = 1e9; ring.forEach(k => { const d = (N[k].c - N[a].c) ** 2 + (N[k].r - N[a].r) ** 2; if (d < bd) { bd = d; best = k; } }); link(a, best); }); }
  walk.N = N; walk.ring = ring;
}
function bfs(a, b) {
  const N = walk.N; if (!N[a] || !N[b]) return [];
  const prev = { [a]: null }, q = [a];
  while (q.length) { const u = q.shift(); if (u === b) break; for (const v of N[u].adj) if (!(v in prev)) { prev[v] = u; q.push(v); } }
  if (!(b in prev)) return []; const out = []; for (let u = b; u !== a; u = prev[u]) out.push(u); return out.reverse();
}
function nearestNode(c, r) { let best = null, bd = 1e9; for (const k in walk.N) { const n = walk.N[k], d = (n.c - c) ** 2 + (n.r - r) ** 2; if (d < bd) { bd = d; best = k; } } return best; }
const agents = {
  g: { who: 'g', c: -RING, r: 1.5, node: null, path: [], speed: .95, pause: 1.2, face: 1, act: null, actT: 0, el: null, fl: null },
  d: { who: 'd', c: -RING, r: 2.5, node: null, path: [], speed: 2.2, pause: .5, face: 1, act: null, actT: 0, el: null, fl: null }
};
[[0, .8], [2, 1.05]].forEach(([k, sp]) => { agents['f' + k] = { who: 'f', k, c: 0, r: 0, node: null, path: [], speed: sp, pause: 1 + k * 1.3, face: 1, act: null, actT: 0, el: null, fl: null }; });
const YARD = [[96, 204], [132, 218], [70, 220], [116, 236], [158, 218], [52, 238]];
const GARD = '<g class="flip"><g class="legs"><rect class="leg l1" x="-4.2" y="-13" width="3.8" height="13" rx="1.7" fill="#6b4a30"/><rect class="leg l2" x=".4" y="-13" width="3.8" height="13" rx="1.7" fill="#7a5636"/></g>' +
  '<rect x="-4.6" y="-1.8" width="4.6" height="2.6" rx="1.2" fill="#3a2b20"/><rect x=".2" y="-1.8" width="4.6" height="2.6" rx="1.2" fill="#3a2b20"/>' +
  '<rect x="-6.6" y="-27" width="13.2" height="16" rx="4.4" fill="#4f8f4c"/><rect x="-6.6" y="-15.5" width="13.2" height="4.4" rx="2" fill="#6a8f3a"/><rect x="-6.6" y="-20" width="13.2" height="2.2" fill="#3e7a3c" opacity=".6"/>' +
  '<rect class="arm a1" x="-9.8" y="-26" width="3.8" height="12" rx="1.9" fill="#4f8f4c"/><circle cx="-7.9" cy="-13.4" r="2.1" fill="#e8bf98"/>' +
  '<g class="carry"><path d="M8.4 -14.5h10.4l-1.6 8.6h-7.2z" fill="#b98a4c" stroke="#8a6234" stroke-width=".8"/><circle cx="11.6" cy="-15.4" r="2.4" fill="#d9483a"/><circle cx="15.6" cy="-15.2" r="2.2" fill="#e8892b"/><circle cx="13.6" cy="-16.8" r="2" fill="#7dbb5c"/></g>' +
  '<rect class="arm a2" x="6" y="-26" width="3.8" height="12" rx="1.9" fill="#4f8f4c"/><circle cx="8" cy="-13.4" r="2.1" fill="#e8bf98"/>' +
  '<circle cx="0" cy="-32" r="5.7" fill="#e8bf98"/><circle cx="2.3" cy="-32.4" r="1" fill="#3a2b20"/><path d="M-7 -34.6h14" stroke="#c8a24c" stroke-width="1"/>' +
  '<ellipse cx="0" cy="-35" rx="11.5" ry="3.6" fill="#e3c36a" stroke="#b8943c" stroke-width=".8"/><path d="M-5.8 -35.4c0-6.2 11.6-6.2 11.6 0z" fill="#ecd07e" stroke="#b8943c" stroke-width=".8"/><path d="M-5.8 -36.2h11.6" stroke="#c8553a" stroke-width="2.2"/></g>' +
  '<g class="pop"><circle cx="0" cy="-54" r="9.4" fill="var(--surface)" stroke="var(--line)" stroke-width="1.5"/><g class="pi" transform="translate(-6.5 -60.5) scale(.65)" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></g></g>';
const DOG = '<g class="flip"><path class="tail" d="M-9 -12c-5 -2 -7 -7 -5 -11" stroke="#c98e52" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
  '<rect class="leg l1" x="-7.4" y="-8" width="3" height="8" rx="1.4" fill="#b87a42"/><rect class="leg l2" x="-3.6" y="-8" width="3" height="8" rx="1.4" fill="#d9a064"/>' +
  '<ellipse cx="0" cy="-11" rx="10" ry="5.6" fill="#dca468"/><ellipse cx="-1" cy="-8.4" rx="6.4" ry="3" fill="#f3e2c4"/>' +
  '<rect class="leg l3" x="3.4" y="-8" width="3" height="8" rx="1.4" fill="#b87a42"/><rect class="leg l4" x="7" y="-8" width="3" height="8" rx="1.4" fill="#d9a064"/>' +
  '<g class="head"><circle cx="9" cy="-16.5" r="5.2" fill="#dca468"/><ellipse cx="13" cy="-14.8" rx="3.4" ry="2.5" fill="#f3e2c4"/><circle cx="15.6" cy="-15.4" r="1.2" fill="#2b2018"/><circle cx="10.6" cy="-17.6" r="1" fill="#2b2018"/><path d="M5.4 -21l-1.4 -4.4 4.4 2.2zM11.6 -21.6l2 -4.2 1.4 4.6z" fill="#a8672f"/></g></g>';
const SHIRT = ['#c8553a', '#3f7fb5', '#e0a23a', '#8a5aa6'], PANTS = ['#4a5a7a', '#6b4a30', '#5a7a5a', '#3a4a6a'];
function personSvg(k) {
  const sk = SKIN[k % 4], hr = HAIR[k % 4], sh = SHIRT[k % 4], pa = PANTS[k % 4], kid = k >= 2;
  return '<g transform="scale(' + (kid ? (k === 3 ? .72 : .84) : 1) + ')"><g class="flip"><rect class="leg l1" x="-4" y="-13" width="3.6" height="13" rx="1.7" fill="' + pa + '"/><rect class="leg l2" x=".4" y="-13" width="3.6" height="13" rx="1.7" fill="' + pa + '" opacity=".9"/>' +
    '<rect x="-4.6" y="-1.8" width="4.6" height="2.6" rx="1.2" fill="#3a2b20"/><rect x=".2" y="-1.8" width="4.6" height="2.6" rx="1.2" fill="#3a2b20"/>' +
    '<rect x="-6.4" y="-27" width="12.8" height="15.6" rx="4.4" fill="' + sh + '"/><rect class="arm a1" x="-9.6" y="-26" width="3.6" height="12" rx="1.8" fill="' + sh + '"/><circle cx="-7.8" cy="-13.4" r="2" fill="' + sk + '"/>' +
    '<rect class="arm a2" x="6" y="-26" width="3.6" height="12" rx="1.8" fill="' + sh + '"/><circle cx="7.8" cy="-13.4" r="2" fill="' + sk + '"/>' +
    '<circle cx="0" cy="-32" r="5.8" fill="' + sk + '"/><circle cx="2.3" cy="-32.4" r="1" fill="#3a2b20"/><path d="M-6 -33.5c0-6 12-6 12 0c-2-2.2-4-2.8-6-2.8s-4 .6-6 2.8z" fill="' + hr + '"/>' + (k === 0 ? '<path d="M-5.6 -33l-1 7" stroke="' + hr + '" stroke-width="2.6" stroke-linecap="round"/>' : '') + (k === 2 ? '<path d="M-5.6 -32l-2 8" stroke="' + hr + '" stroke-width="2.6" stroke-linecap="round"/>' : '') + '</g></g>';
}
function clockTxt() { const d = new Date(), h = d.getHours() + d.getMinutes() / 60, ic = h < 6.2 || h >= 20 ? '☾ nuit' : h < 8 ? '☀ matin' : h >= 18 ? '☀ soir' : '☀ jour'; return ic + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
setInterval(() => { const c = document.getElementById('clk'); if (c) c.textContent = clockTxt(); }, 30000);
function famOut() { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return (h >= 10 && h < 11) || (h >= 16 && h < 17); }
function famStep(a) {
  if (isY()) { a.inside = true; a.path = []; return; }
  const out = famOut();
  if (!out) { if (!a.inside) { if (a.node === 'y0' && !a.path.length) a.inside = true; else { if (!(a.path.length && a.path[a.path.length - 1] === 'y0')) a.path = bfs(a.node, 'y0'); a.pause = 0; a.act = null; } } }
  else if (a.inside && walk.N.y0) { a.inside = false; a.node = 'y0'; a.c = walk.N.y0.c; a.r = walk.N.y0.r; a.path = []; a.pause = .4 + a.k * 1.6; }
}
function agentSvg(a) { if (a.who === 'f') return '<g class="chr person" data-who="f' + a.k + '"><ellipse cx="0" cy="1" rx="8" ry="3" fill="#000" opacity=".22"/>' + personSvg(a.k) + '</g>'; return '<g class="chr ' + (a.who === 'g' ? 'gardener' : 'doggy') + '" data-who="' + a.who + '"><ellipse cx="0" cy="1" rx="' + (a.who === 'g' ? 9 : 10) + '" ry="3.2" fill="#000" opacity=".22"/>' + (a.who === 'g' ? GARD : DOG) + '</g>'; }
function agentPos(a) { const k = a.node && walk.N[a.node]; const onPath = k && k.k[0] === 'v'; return [isoX(a.c, a.r), isoY(a.c, a.r) - (onPath ? 3 : 0)]; }
function placeAgent(a) {
  const gr = $('garden'); if (!gr) return;
  if (!a.el || !a.el.isConnected) { const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'g'); tmp.innerHTML = agentSvg(a); a.el = tmp.firstChild; a.fl = null; }
  const back = $('gBack'), front = $('gFront'); if (!back || !front) return;
  const c = a.c, r = a.r; let target;
  const [dc, dr] = rot(c, r), [DW0, DH0] = dispDims();
  if (dr < 0 || dc < 0) target = back;
  else if (dr > DH0 || dc > DW0) target = front;
  else { const ci = Math.min(ROWS - 1, Math.floor(r)) * STR + Math.min(COLS - 1, Math.floor(c)), cellEl = gr.querySelector('.cell[data-i="' + ci + '"]'); if (cellEl) { if (cellEl.nextSibling !== a.el) cellEl.after(a.el); a.layerKey = 'i' + ci; return; } target = front; }
  const key = target === back ? 'back' : 'front';
  if (a.layerKey !== key || a.el.parentNode !== target) { target.appendChild(a.el); a.layerKey = key; }
}
function drawAgent(a) {
  if (!a.el) return; a.el.style.display = a.inside ? 'none' : ''; const [x, y] = agentPos(a), moving = !!a.path.length && a.pause <= 0;
  a.el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
  const fl = a.fl || (a.fl = a.el.querySelector('.flip')); if (fl) fl.setAttribute('transform', a.face < 0 ? 'scale(-1 1)' : '');
  a.el.classList.toggle('walk', moving); a.el.classList.toggle('work', !!a.act && a.actT > 0); a.el.classList.toggle('rest', !moving && !a.act);
}
function mountChars() {
  rebuildWalk();
  for (const k in agents) { const a = agents[k]; if (a.who === 'f' && !a.node) { a.inside = isY() || !famOut(); a.node = 'y0'; a.c = walk.N[a.node].c; a.r = walk.N[a.node].r; } if (a.node && walk.N[a.node] && !a.path.length) { a.c = walk.N[a.node].c; a.r = walk.N[a.node].r; } if (!a.node || !walk.N[a.node]) { const n = nearestNode(a.c, a.r); a.node = n; a.c = walk.N[n].c; a.r = walk.N[n].r; a.path = []; a.act = null; }
    if (a.who === 'g' && a.act) setPop(a, a.act); a.el = null; placeAgent(a); drawAgent(a); }
}
const POPS = { heal: IC.leaf, slug: IC.snail, prune: IC.prune, water: IC.drop, harvest: IC.basket, plant: IC.seed, mulch: IC.leaf, compost: IC.leaf };
function setPop(a, kind) { if (!a.el) return; const pi = a.el.querySelector('.pi'); if (pi) pi.innerHTML = POPS[kind] || ''; }
function waterSpot(id) {
  const sp = (S.spots || []).find(o => o.id === id); if (!sp) return;
  const list = sp.cells.filter(i => S.grid[i] && !S.grid[i].treille && S.grid[i].water < 95 && !pendI(i));
  if (!list.length) { toast('Rien à arroser ici pour le moment.'); return; }
  let n = 0; list.forEach(i => { if (cellAct('water', i)) n++; });
  toast(charsLive ? 'Le jardinier va arroser ' + n + ' plante' + (n > 1 ? 's' : '') + '.' : n + ' plante' + (n > 1 ? 's' : '') + ' arrosée' + (n > 1 ? 's' : '') + '.'); render();
}
/* ---- file de tâches du jardinier : une à la fois, avec délai ---- */
const TQ = []; let charsLive = false;
/* ordres du jardinier : un seul à la fois, chrono, vitesse par compétences, coups de main */
const GJ = { cur: null, pending: null, until: 0, helpers: {} };
function gSpeed() { let sp = 1; try { const L = G.skillList(S); const pl = L.find(x => x.k === 'plantation'); sp += .12 * Math.max(0, (pl ? pl.lv : 1) - 1); sp += Math.min(.5, .05 * L.filter(x => x.k !== 'plantation').reduce((n, x) => n + Math.max(0, x.lv - 1), 0)); } catch (e) {} const nh = Object.keys(GJ.helpers).length; return Math.min(3, sp * (1 + .45 * nh)); }
function gBusyNow() { return !!(window.__gBusy && window.__gBusy()); }
function orderOk() {
  const n = performance.now(); if (n < GJ.until) return true;
  if (gBusyNow()) return true;
  GJ.until = n + 700; GJ.helpers = {}; const pd = GJ.pending; GJ.pending = null; GJ.cur = Object.assign({ t0: Date.now(), id: null, label: 'Tâche du jardinier' }, pd || {}); GJ.cur.t0 = Date.now(); return true;
}
function gjRemain() { const g = agents.g; let n = TQ.length + (g && g.task ? 1 : 0), r = n * 5.2 + (g && g.away > 0 ? g.away : 0); if (window.V3D && V3D.fieldBusy && V3D.fieldBusy()) r = Math.max(r, 10); return Math.max(1, r / gSpeed()); }
const TLAB = { water: 'arroser', harvest: 'récolter', prune: 'tailler', heal: 'soigner', compost: 'composter', mulch: 'pailler' };
const DT = []; /* tâches confiées à un peuple (mode peuples) : paillage et compost par les Mycéliens */
const delegable = t => !!(S.yali && window.V3D && V3D.on && V3D.errand && t.i >= 0 && (t.kind === 'mulch' || t.kind === 'compost'));
setInterval(() => { for (let k = DT.length - 1; k >= 0; k--) { const d = DT[k]; d.left -= .25; if (d.left <= 0) { DT.splice(k, 1); d.items.forEach(t => { try { t.fn(); } catch (e) {} }); try { save(); render(); } catch (e) {} } } }, 250);
function pendI(i) { return DT.some(d => d.items.some(t => t.i === i)) || TQ.some(t => t.i === i) || (agents.g && agents.g.task && agents.g.task.i === i); }
const DONE = {}; let lastQueued = false;
const doneGet = i => DONE[i] || (S.pdone && S.pdone[i]) || null, doneDel = i => { delete DONE[i]; if (S.pdone) delete S.pdone[i]; };
const FAILMSG = /^(Réserve|Plus de|Rien à)/;
function queueTask(i, kind, fn) {
  lastQueued = false;
  const live = charsLive && walk.N && $('garden');
  if (!live) { const f0 = fn; fn = () => { TLAST = ''; f0(); if (!FAILMSG.test(TLAST)) SON.play(kind); try { if (window.V3D && V3D.burst) V3D.burst(kind, i); } catch (e) {} }; fn(); return true; }
  /* en direct : l'effet s'applique à la fin du sablier, puis une icône « terminé » attend un clic (emojis + message) */
  { const f0 = fn; fn = () => { const cap = TCAP = []; try { f0(); } finally { TCAP = null; } const c = S.grid[i]; if (cap.length && FAILMSG.test(cap[0])) { toast(cap[0]); return; } SON.play(kind); DONE[i] = { kind, msg: cap.join(' '), pid: c ? c.pid : -1 }; (S.pdone = S.pdone || {})[i] = DONE[i]; try { save(); } catch (e) {} render(); }; }
  if (pendI(i)) return false;
  if (!orderOk()) return false;
  lastQueued = true;
  TQ.push({ i, kind, fn, label: (GJ.pending && GJ.pending.label) || TLAB[kind] || kind, id: GJ.pending && GJ.pending.id }); GJ.pending = null; const g = agents.g; if (g && !g.task && !g.act) { g.path = []; g.pause = 0; } return true;
}
const TRIP = { sauvages: { dur: 7, msg: 'part cueillir des plantes sauvages en forêt' }, champignons: { dur: 8, msg: 'part chercher des champignons en forêt' }, bois: { dur: 6, msg: 'part ramasser du bois mort en forêt' }, glanage: { dur: 6, msg: 'part glaner dans le verger' } };
function pendTrip(id) { return TQ.some(t => t.trip === id) || !!(agents.g && agents.g.task && agents.g.task.trip === id); }
function queueTrip(id, fn, local, dur) {
  if (!charsLive || !walk.N || !$('garden') || !walk.N.y0) { fn(); return true; }
  if (pendTrip(id)) { toast('C’est déjà prévu : le jardinier s’en occupe.'); return false; }
  if (!orderOk()) return false;
  TQ.push({ i: -1, kind: local ? 'local' : 'trip', trip: id, fn, dur, label: (GJ.pending && GJ.pending.label) || id, id: GJ.pending && GJ.pending.id }); GJ.pending = null; const g = agents.g; if (g && !g.task && !g.act) { g.path = []; g.pause = 0; } return true;
}
const FQ = [];
const gBusyCore = () => !!(agents.g && (agents.g.task || agents.g.away > 0 || TQ.length || DT.length)) || !!(window.V3D && V3D.fieldBusy && V3D.fieldBusy());
window.__gBusy = () => gBusyCore() || FQ.length > 0;
function flushTasks() { try { mushFlush(); } catch (e) {} const g = agents.g; if (g && g.task) { const t = g.task; g.task = null; g.act = null; try { t.fn(); } catch (e) {} } while (DT.length) { try { DT.shift().items.forEach(t => t.fn()); } catch (e) {} } while (TQ.length) { try { TQ.shift().fn(); } catch (e) {} } }
const TDUR = { water: 1.5, harvest: 1.4, prune: 3.2, heal: 2.2, compost: .8, mulch: .8 };
function taskDur(t) { return t.kind === 'trip' ? ((TRIP[t.trip] || { dur: 6 }).dur + 1.5) : t.kind === 'local' ? (t.dur || 2.4) : (TDUR[t.kind] || 2); }
function startTask(a) {
  const t0 = TQ[0]; if (t0 && delegable(t0)) {
    if (DT.length) return false;
    const items = [TQ.shift()]; while (TQ[0] && TQ[0].kind === t0.kind && delegable(TQ[0]) && items.length < 6) items.push(TQ.shift());
    const eta = V3D.errand('myceliens', items.map(x => x.i), 'dig'); if (eta) { DT.push({ items, left: eta }); return true; } TQ.unshift(...items);
  }
  const t = TQ.shift(); if (!t) return false;
  if (t.trip) { const goal = t.kind === 'trip' ? 'y0' : walk.ring[Math.floor(Math.random() * walk.ring.length)]; a.task = t; a.actK = null; a.path = goal && goal !== a.node ? bfs(a.node, goal) : []; a.act = t.kind === 'trip' ? 'harvest' : 'water'; a.actT = t.kind === 'trip' ? .7 : (t.dur || 2.4); a.pause = .2; setPop(a, t.kind === 'trip' ? 'harvest' : 'plant'); return true; } const goal = nearestNode(t.i % STR + .5, ((t.i / STR) | 0) + .5);
  a.task = t; a.path = goal && goal !== a.node ? bfs(a.node, goal) : []; a.act = t.kind === 'heal' ? 'heal' : t.kind === 'prune' ? 'mulch' : t.kind; a.actK = (S.grid[t.i] && S.grid[t.i].sick && S.grid[t.i].sick.k) || null; a.actT = TDUR[t.kind] || 2; a.pause = .25; setPop(a, a.act === 'heal' && a.actK === 'limaces' ? 'slug' : a.act); return true;
}
function cellAct(kind, i, msg) {
  const run = {
    water: () => { const r = G.waterCells(S, [i]); if (!r.n) toast('Réserve d’eau insuffisante.'); },
    harvest: () => { const h = G.harvest(S, i); if (h.ok) toast('+' + fmt(h.kg, 2) + ' kg de ' + h.name.toLowerCase() + '.'); else { const c = S.grid[i]; if (c) c.ready = false; toast('Rien à récolter ici pour l’instant.'); } },
    prune: () => { if (G.prune(S, i)) toast('Taillée : +10 % de fruits cette saison.'); },
    heal: () => { if (G.heal(S, i)) toast(msg || 'Soignée.'); },
    compost: () => { if (G.compost(S, i)) toast('Compost étalé : la plante pousse mieux pendant 30 jours.'); },
    mulch: () => { if (!G.mulch(S, i)) toast('Plus de paillage.'); }
  }[kind];
  if (kind === 'mulch' && !(S.mats.paillage > 0)) { toast('Plus de paillage.'); return false; }
  return queueTask(i, kind, () => { run(); render(); });
}
function sendGardener(i, kind) {
  const a = agents.g; if (!walk.N || !$('garden') || a.task) return;
  const c = i % STR, r = (i / STR) | 0, goal = nearestNode(c + .5, r + .5); if (!goal) return;
  a.path = bfs(a.node, goal); a.act = kind; a.actT = 1.8; a.pause = 0; setPop(a, kind);
}
function pickRoam(a) {
  const N = walk.N, keys = Object.keys(N);
  if (a.who === 'd') { const g = agents.g; if ((a.c - g.c) ** 2 + (a.r - g.r) ** 2 > 7 || Math.random() < .35) return g.node; return keys[Math.floor(Math.random() * keys.length)]; }
  if (a.who === 'f') { const L = keys.filter(k => k[0] === 'y'); return L[Math.floor(Math.random() * L.length)]; }
  // le jardinier va vers une plante qui a besoin de soin, sinon flâne
  const need = []; S.grid.forEach((c, i) => { if (c && !c.treille && (c.ready || c.water < 35)) need.push(i); });
  if (need.length && Math.random() < .7) { const i = need[Math.floor(Math.random() * need.length)]; a.act = S.grid[i].ready ? 'harvest' : 'water'; a.actT = 2.2; setPop(a, a.act); return nearestNode(i % STR + .5, ((i / STR) | 0) + .5); }
  if (window.V3D && V3D.on && (S.spots || []).length) { const sp = (S.spots || []).filter(o => !o.f && o.cells && o.cells.length); if (sp.length) { const o = sp[Math.floor(Math.random() * sp.length)], i = o.cells[Math.floor(Math.random() * o.cells.length)]; return nearestNode(i % STR + .5, ((i / STR) | 0) + .5); } }
  return walk.ring[Math.floor(Math.random() * walk.ring.length)];
}
function stepAgent(a, dt) {
  const drive = !!(window.V3D && V3D.on);
  if (drive && a.who === 'd') return;
  if (a.pause > 0) { a.pause -= dt; return; }
  if (a.act && !a.path.length && a.actT > 0) { a.actT -= dt; if (a.actT <= 0) { if (a.task && a.task.kind === 'trip' && !a.task.gone) { a.task.gone = true; a.act = null; a.inside = true; a.away = (TRIP[a.task.trip] || { dur: 6 }).dur; return; } a.act = null; a.pause = .3; if (a.task) { const t = a.task; a.task = null; try { t.fn(); } catch (e) {} } } return; }
  if (a.who === 'g' && !a.path.length && !a.act && !PQ.job && TQ.length && startTask(a)) return;
  if (!a.path.length) { const goal = pickRoam(a); a.path = goal && goal !== a.node ? bfs(a.node, goal) : []; if (!a.path.length) { a.pause = a.who === 'd' ? .4 + Math.random() * 1.2 : a.who === 'f' ? 1.5 + Math.random() * 3.5 : S.yali ? 5 + Math.random() * 8 : 1 + Math.random() * 2.2; return; } }
  if (drive) { const last = a.path[a.path.length - 1], tn = walk.N[last]; if (!tn) { a.path = []; return; } if (a.arr === last) { a.arr = null; a.c = tn.c; a.r = tn.r; a.node = last; a.path = []; a.pause = a.act ? 0 : a.who === 'f' ? 3 + Math.random() * 5 : 9 + Math.random() * 14; } return; }
  const t = walk.N[a.path[0]]; if (!t) { a.path = []; return; }
  const dx = t.c - a.c, dy = t.r - a.r, d = Math.hypot(dx, dy), step = a.speed * dt;
  const sdx = dx - dy; if (Math.abs(sdx) > .01) a.face = sdx > 0 ? 1 : -1;
  if (d <= step) { a.c = t.c; a.r = t.r; a.node = a.path.shift(); if (!a.path.length) a.pause = a.who === 'd' ? .5 + Math.random() * 2 : (a.act ? 0 : S.yali && a.who === 'g' ? 4 + Math.random() * 7 : .8 + Math.random() * 2); }
  else { a.c += dx / d * step; a.r += dy / d * step; }
}
let lastT = 0, animOn = false;
function tick(ts) {
  if (!lastT) lastT = ts; const dt = Math.min(.06, (ts - lastT) / 1000); lastT = ts; window.__gspd = gSpeed();
  if (FQ.length && !gBusyCore() && !(PQ && PQ.job)) { const j = FQ.shift(); GJ.pending = { id: j.id, label: j.label }; if (orderOk()) runField(j); }
  if (!document.hidden && $('garden') && walk.ring.length) { for (const k in agents) { const a = agents[k]; if (!a.el || !a.el.isConnected) continue; if (a.who === 'f') famStep(a); if (a.who === 'g' && a.away > 0) { a.away -= dt * gSpeed(); if (a.away <= 0 && walk.N.y0) { a.away = 0; a.inside = false; a.node = 'y0'; a.c = walk.N.y0.c; a.r = walk.N.y0.r; a.path = []; a.pause = .6; const tk = a.task; a.task = null; if (tk) { try { tk.fn(); } catch (e) {} } } } if (!a.inside) stepAgent(a, a.who === 'g' ? dt * gSpeed() : dt); placeAgent(a); drawAgent(a); } }
  requestAnimationFrame(tick);
}
function startChars() { if (animOn) return; animOn = true; try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {} charsLive = !window.__JV_INSTANT; requestAnimationFrame(tick); }

const BD = { done: ['#4f9a4a', 'check', 'Tâche terminée : touche pour voir le résultat'], fbuy: ['#c9a13a', 'coin', 'Racheter ce champ'], fsow: ['#8a6a3a', 'straw', 'Semer ce champ'], fready: ['#d9a521', 'basket', 'Récolter ce champ'], limaces: ['#7a8a3a', 'snail', 'Soigner : limaces'], fongique: ['#a0527a', 'fungus', 'Soigner : maladie'], honey: ['#e0a21a', 'jar', 'Récolter le miel'], fleurs: ['#d9529e', 'basket', 'Cueillir les fleurs'], compost: ['#6a4e39', 'compost', 'Compost'], lawn: ['#6aa84f', 'mower', 'Tondre'], mfleurs: ['#d9529e', 'basket', 'Cueillir les fleurs de la prairie'], tform: ['#8a5a34', 'saw', 'Former une trogne'], cutok: ['#4f9a4a', 'prune', 'Bouture prête : à récupérer dans la serre'], fsauv: ['#6a9a3a', 'basket', 'Cueillir des plantes sauvages'], fchamp: ['#a0623a', 'basket', 'Cueillir des champignons'], trogne: ['#8a5a34', 'saw', 'Couper la trogne'], water: ['var(--water)', 'drop', 'Arroser'], harvest: ['var(--sun)', 'basket', 'Récolter'], prune: ['#7a5aa6', 'prune', 'Tailler'], mulch: ['#b08a4a', 'straw', 'Pailler'] };
const TREES = [[470, 120, .62, 1], [530, 142, .78, 2], [600, 172, .9, 3], [676, 214, 1, 4], [716, 262, .8, 5], [420, 104, .5, 6], [740, 310, .7, 7], [650, 150, .66, 8]];
const LAWNS = [[80, 384], [152, 428], [232, 466], [326, 492], [524, 500], [612, 472], [690, 432], [728, 398]];
function fieldJob(kind, ks) {
  if (!ks.length) return;
  const job = { kind, ks, label: (GJ.pending && GJ.pending.label) || (kind === 'mow' ? 'Tondre l’herbe' : 'Cueillir les fleurs'), id: GJ.pending && GJ.pending.id };
  if (FQ.some(f => f.kind === kind && f.ks[0] === ks[0])) return;
  if (gBusyNow() && window.V3D && V3D.on && V3D.fieldRun) { GJ.pending = null; FQ.push(job); toast('Ajouté à la file du jardinier.'); return; }
  if (!orderOk()) return; runField(job);
}
const bkey = k => (k % 100) + ',' + Math.floor(k / 100);
function gmowJob(ks) { ks = ks.filter(k => G.blockTall(S, bkey(k))); if (!ks.length) return; fieldJob('gmow', ks); }
function runField(job) {
  const { kind, ks } = job; let n = 0, kg = 0;
  if (kind === 'gmow') { const at = G.activeMowTool(S, ks.length / 3); S.mowRun = at === 'rotofil' ? 'rotofil' : 'faux'; }
  if (kind === 'mow') { const at = G.activeMowTool(S, ks.length); if ((S.mowTool || 'faux') !== 'faux' && at === 'faux') toast('Batterie trop faible : le jardinier prend la faux.'); S.mowRun = at; }
  const step = k => { if (kind === 'gmow') { if (G.mowBlock(S, bkey(k))) n++; render(); return; } if (kind === 'mow') { if (G.mowLawn(S, k)) n++; } else { const h = G.harvestMeadow(S, k); if (h.ok) { n++; kg += h.kg; } } render(); };
  const done = () => { if (kind === 'gmow') { toast(n ? n + (n > 1 ? ' zones fauchées' : ' zone fauchée') + ' : +' + n + ' paillage. Tu peux planter ici.' : 'Rien à faucher ici.'); render(); save(); return; } if (kind === 'mow') toast(n ? 'Herbe tondue : +' + 2 * n + ' paillage.' : 'L’herbe n’est pas encore prête.'); else toast(n ? '+' + Math.round(kg * 1000) + ' g de fleurs comestibles au garde-manger.' : 'Les fleurs repoussent.'); render(); save(); };
  if (window.V3D && V3D.on && V3D.fieldRun) { toast(kind === 'gmow' ? 'Le jardinier prend la faux.' : kind === 'mow' ? 'Le jardinier prend ' + ({ faux: 'la faux', rotofil: 'le rotofil', tondeuse: 'la tondeuse' }[S.mowRun || 'faux']) + '.' : 'Le jardinier va cueillir les fleurs.'); V3D.fieldRun(kind, ks, step, done); }
  else { ks.forEach(step); done(); }
}
/* délais estimés (en secondes) de tout ce qui est en file : sert aux sabliers des icônes */
function gEtas() {
  const sp = gSpeed(), g = agents.g, out = []; let acc = 0;
  if (g && g.task) { const r = g.away > 0 ? g.away : ((g.path ? g.path.length * .35 : 0) + (g.act ? Math.max(0, g.actT) : 0) + .3); acc += r / sp; out.push(Object.assign({ cur: 1 }, g.task, { eta: acc })); }
  else if (g && g.away > 0) acc += g.away / sp;
  if (PQ && PQ.job) acc += Math.max(0, PQ.job.left);
  if (window.V3D && V3D.fieldBusy && V3D.fieldBusy()) acc += 6 / sp;
  TQ.forEach(q => { acc += (2.2 + taskDur(q)) / sp; out.push(Object.assign({}, q, { eta: acc })); });
  FQ.forEach(f => { acc += (3 + 2.2 * Math.min(4, f.ks.length)) / sp; out.push({ field: f, label: f.label, id: f.id, eta: acc }); });
  return out;
}
window.__tq = () => {
  const o = { cells: {}, lawn: {}, mfleurs: {}, tree: {}, plant: {} }, E = gEtas();
  E.forEach(e => { if (e.field && e.field.kind === 'gmow') return; if (e.field) e.field.ks.forEach(k => { (e.field.kind === 'mow' ? o.lawn : o.mfleurs)[k] = e.eta; }); else if (e.kind !== 'trip' && e.kind !== 'local' && e.i >= 0) o.cells[e.i] = e.eta; else if (e.trip && String(e.trip).startsWith('trogne-')) o.tree[String(e.trip).slice(7)] = e.eta; });
  if (S.pq && S.pq.length) { let acc = E.length ? E[E.length - 1].eta : 0; const jobSet = PQ.job ? PQ.job.items : []; let left = PQ.job ? PQ.job.left : 0; if (PQ.job) acc = Math.max(acc, left); S.pq.forEach((q, n) => { if (jobSet.includes(q.i)) { o.plant[q.i] = left; return; } const sp2 = G.plantSpeed(S, q.pid); acc += sp2.sec / sp2.batch; o.plant[q.i] = acc; }); }
  return o;
};
function lawnClick(k, el) {
  const pos = el && badgePos(el), mm = S.meadow && S.meadow[k];
  if (ui.mode && ui.mode.type === 'mat' && ui.mode.k === 'prairie') { const r = G.sowMeadow(S, k); if (!r.ok) { toast(r.msg); return; } toast('Prairie fleurie semée sur cette zone : les fleurs arrivent dans quelques semaines.'); if (!(S.mats.prairie > 0)) ui.mode = null; save(); render(); return; }
  if (mm) { if (G.mReady(S, k)) fieldJob('pick', [k]); else toast(mm.flDay === S.day ? 'Tu as déjà cueilli ici aujourd’hui.' : 'La prairie fleurie reprend des forces : reviens dans quelques jours.'); return; }
  if (G.lawnReady(S, k)) fieldJob('mow', [k]); else toast('L’herbe est encore trop basse (' + Math.round(G.grassOf(S, k) * 100) + ' %) : elle repousse, lentement en été et en hiver. Laisse-la pousser pour la biodiversité, ou pour une prairie fleurie, sème-la ici avec une carte Prairie.');
}
function trogneJob(k, form, pos) {
  const t = S.trees[k], lv = G.skillLevel(S, 'trogne'), run = () => {
    if (form) { if (G.formTrogne(S, k)) { toast('Trogne formée : +' + (4 + 2 * Math.max(0, lv - 1)) + ' paillage, la forêt pousse plus vite.'); if (!(S.mats.trogne > 0) && ui.mode && ui.mode.k === 'trogne') ui.mode = null; render(); flyIcon('trogne', pos); } else toast('Il faut la compétence Trognes ou une carte Trogne.'); }
    else if (G.cutTrogne(S, k)) { toast('Trogne coupée : +' + (4 + 2 * Math.max(0, lv - 1)) + ' paillage et ' + (8 + 3 * Math.max(0, lv - 1)) + ' bûches pour la cheminée.'); render(); flyIcon('trogne', pos); }
  };
  if (!form) { const wait = G.TREE_DAYS - (lv >= 3 ? 6 : 0) - (S.day - t.last); if (wait > 0) { toast('La trogne repousse : prête dans ' + Math.max(1, wait) + ' jours.'); return; } }
  if (!charsLive || !walk.N || !$('garden') || !walk.N.y0) { run(); return; }
  if (queueTrip('trogne-' + k, run, true, form ? Math.max(2.5, 4.5 - .5 * lv) : Math.max(3, 6 - .6 * lv))) toast('Le jardinier s’en occupe.');
}
function treeClick(k, el) {
  const t = S.trees[k], pos = el && badgePos(el);
  if (ui.mode && ui.mode.k === 'trogne' && !t.formed) { trogneJob(k, true, pos); return; }
  if (S.yali && !G.treeSown(S, k)) { toast(G.seedNoyau(S) != null && G.succession(S) >= .3 ? 'Ici, tu peux semer un noyau d’arbre : Guildéon te le propose dans les tâches du jour.' : 'Ici poussera un arbre trogne. Il faut d’abord un noyau d’arbre et un sol un peu revivant (paillage, compost, plantes).'); return; }
  if (S.yali && !G.treeGrown(S, k)) { toast('Le jeune arbre pousse : encore ' + Math.max(1, 10 - (S.day - t.sown)) + ' jours avant la taille.'); return; }
  if (t.formed) { trogneJob(k, false, pos); return; }
  if (G.canFormTrogne(S)) { trogneJob(k, true, pos); return; }
  toast('Un arbre ordinaire. Ouvre les Compétences et choisis Trognes pour le tailler en têtard.');
}
function lawnPatch(k, x, y, ready, gc) {
  const R = rnd(k * 13 + 5), dark = shade(gc[1], -34), mid = shade(gc[1], -16);
  let s = '<g class="lawn" data-k="' + k + '" role="button" tabindex="0" aria-label="Zone d’herbe' + (ready ? ', à tondre' : '') + '"><ellipse cx="' + x + '" cy="' + y + '" rx="38" ry="13" fill="' + shade(gc[1], ready ? -10 : 8) + '" opacity=".85"/>';
  const n = ready ? 26 : 10;
  for (let i = 0; i < n; i++) { const bx = x + (R() - .5) * 62, by = y + (R() - .5) * 16, h = ready ? 13 + R() * 11 : 3 + R() * 3, lean = (R() - .5) * 6; s += '<path d="M' + bx.toFixed(1) + ' ' + by.toFixed(1) + 'q' + (lean / 2).toFixed(1) + ' ' + (-h / 2).toFixed(1) + ' ' + lean.toFixed(1) + ' ' + (-h).toFixed(1) + '" stroke="' + (i % 3 ? dark : mid) + '" stroke-width="' + (ready ? 1.9 : 1.5) + '" fill="none" stroke-linecap="round"/>'; if (ready && i % 5 === 0) s += '<circle cx="' + (bx + lean).toFixed(1) + '" cy="' + (by - h).toFixed(1) + '" r="1.7" fill="#d9c97a"/>'; }
  return s + '<rect x="' + (x - 40) + '" y="' + (y - 28) + '" width="80" height="40" fill="transparent"/></g>';
}
function trogneArt(x, y, sc, m, k, t) {
  const p = Math.max(0, Math.min(1, (S.day - t.last) / 90)), leafy = m >= 3 && m <= 9, R = rnd(k * 29 + 3), lc = m >= 8 ? ['#c98a2f', '#d9a23e'] : ['#5aa04c', '#6bb35a'];
  let s = '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + (22 * sc) + '" ry="' + (7 * sc) + '" fill="#000" opacity=".18"/><path d="M' + (x - 8 * sc) + ' ' + y + 'l' + (2 * sc) + ' ' + (-40 * sc) + 'h' + (12 * sc) + 'l' + (2 * sc) + ' ' + (40 * sc) + 'z" fill="#6b4a30"/><path d="M' + (x - 3 * sc) + ' ' + y + 'v' + (-38 * sc) + 'M' + (x + 3 * sc) + ' ' + y + 'v' + (-34 * sc) + '" stroke="#4f3622" stroke-width="' + (1.2 * sc) + '" fill="none"/><ellipse cx="' + x + '" cy="' + (y - 41 * sc) + '" rx="' + (11 * sc) + '" ry="' + (7 * sc) + '" fill="#5a3d26"/>';
  const L = (7 + 36 * p) * sc, n = 9;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .27 + (R() - .5) * .08, l = L * (.8 + R() * .3), x1 = x + Math.cos(a) * 6 * sc, y1 = y - 43 * sc, x2 = x1 + Math.cos(a) * l, y2 = y1 + Math.sin(a) * l; s += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="#7a5636" stroke-width="' + (2.6 * sc).toFixed(1) + '" stroke-linecap="round"/>'; if (leafy) s += '<circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="' + ((3 + 6 * p) * sc).toFixed(1) + '" fill="' + lc[i % 2] + '"/><circle cx="' + ((x1 + x2) / 2 + 2).toFixed(1) + '" cy="' + ((y1 + y2) / 2).toFixed(1) + '" r="' + ((2 + 4 * p) * sc).toFixed(1) + '" fill="' + lc[(i + 1) % 2] + '" opacity=".9"/>'; }
  return s;
}
function worldBadge(kind, x, y, k) { return '<g class="badge" data-badge="' + kind + '" data-k="' + k + '" transform="translate(' + x + ' ' + y + ')" role="button" aria-label="' + BD[kind][2] + '"><g class="bb"><circle class="bg" r="12" fill="' + BD[kind][0] + '" stroke="#fff" stroke-width="2.2"/><g transform="translate(-8 -8) scale(.8)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[BD[kind][1]] + '</g></g></g>'; }
let combo = { n: 0, t: 0 };

function badgePos(b) { try { const svg = $('garden'), r = b.getBoundingClientRect(), pt = svg.createSVGPoint(); pt.x = r.left + r.width / 2; pt.y = r.top + r.height / 2; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; } catch (e) { return null; } }
const PB = { water: ['💧', 'Arrosé', 1], mulch: ['🌾', 'Paillé', 0], compost: ['🟤', 'Compost étalé', 0], harvest: ['🍎🥕🍅🫐🥬', 'Récolté', 0], prune: ['✂️🍃', 'Taillé', 0], limaces: ['🐌', 'Limaces ramassées', 0], fongique: ['🍂', 'Parties malades retirées', 0], fleurs: ['🌼🌸', 'Fleurs cueillies', 0], honey: ['🍯', 'Miel récolté', 0] };
function popBurst(kd, el) {
  const d = PB[kd]; if (!d || !el) return; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, em = Array.from(d[0].replace(/️/g, '').match(/\p{Extended_Pictographic}/gu) || [d[0]]);
  const box = document.createElement('div'); box.className = 'pb-wrap'; for (let k = 0; k < 9; k++) { const s = document.createElement('span'); s.className = 'pb'; s.textContent = em[k % em.length]; const a = (k / 9) * 6.28 + Math.random() * .5, sp = 26 + Math.random() * 34; s.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--dx:' + (Math.cos(a) * sp).toFixed(0) + 'px;--dy:' + (d[2] ? 30 + Math.random() * 40 : Math.sin(a) * sp - 26).toFixed(0) + 'px;--rot:' + ((Math.random() - .5) * 120).toFixed(0) + 'deg;animation-delay:' + (k * 30) + 'ms'; box.appendChild(s); }
  const lb = document.createElement('div'); lb.className = 'pb-lb'; lb.textContent = d[1]; lb.style.cssText = 'left:' + x + 'px;top:' + (y - 34) + 'px'; box.appendChild(lb); document.body.appendChild(box); setTimeout(() => box.remove(), 1500);
}
function flyIcon(kind, pos) {
  if (!pos) return; const svg = $('garden'); if (!svg) return; const now = Date.now(); combo.n = now - combo.t < 2600 ? combo.n + 1 : 1; combo.t = now;
  const col = BD[kind][0], ic = BD[kind][1];
  let s = '<g class="fly" transform="translate(' + pos[0].toFixed(1) + ' ' + pos[1].toFixed(1) + ')"><g class="flyin"><circle r="12" fill="' + col + '" stroke="#fff" stroke-width="2.4"/><g transform="translate(-9 -9) scale(.9)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[ic] + '</g></g>';
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; s += '<circle class="spk" r="2.4" fill="' + col + '" style="--dx:' + (Math.cos(a) * 26).toFixed(0) + 'px;--dy:' + (Math.sin(a) * 20 - 10).toFixed(0) + 'px"/>'; }
  if (combo.n >= 3) s += '<text class="combo" y="-24" text-anchor="middle">×' + combo.n + '</text>';
  s += '</g>'; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = s; const el = g.firstChild; svg.appendChild(el); setTimeout(() => el.remove(), 1100);
}
const PHW = .17, PLIFT = BH;
function pathsSvg() {
  const dm = G.dims(S), linked = new Set(G.pathLinkedEdges(S)), cm = ui.mode && ui.mode.type === 'mat' && ui.mode.k === 'chemin'; let h = '<g id="gPaths" style="pointer-events:none">';
  const P3 = (c, r) => pt(c, r, PLIFT), bord = (x, y) => x === 0 || y === 0 || x === dm[0] || y === dm[1];
  (S.paths || []).forEach((k, n) => {
    const [x1, y1, x2, y2] = G.pparse(k), hor = y1 === y2, ok = linked.has(k);
    const ext = (x, y) => bord(x, y) ? .4 : PHW;
    const e1 = ext(x1, y1), e2 = ext(x2, y2);
    let q; if (hor) q = [[x1 - e1, y1 - PHW], [x2 + e2, y1 - PHW], [x2 + e2, y1 + PHW], [x1 - e1, y1 + PHW]]; else q = [[x1 - PHW, y1 - e1], [x1 + PHW, y1 - e1], [x1 + PHW, y2 + e2], [x1 - PHW, y2 + e2]];
    h += '<polygon points="' + q.map(p => P3(p[0], p[1])).join(' ') + '" fill="' + (ok ? '#ebdcb2' : '#d9d0bd') + '" stroke="' + (ok ? '#b39d6c' : '#a79f8c') + '" stroke-width="1.3" stroke-linejoin="round"' + (ok ? '' : ' stroke-dasharray="4 3" opacity=".85"') + '/>';
    const R = rnd(n * 13 + x1 * 7 + y1 * 5 + 1);
    for (let t = 0; t < 4; t++) { const u = (t + .5 + (R() - .5) * .5) / 4, c = hor ? x1 + u * (x2 - x1) : x1 + (R() - .5) * PHW, r = hor ? y1 + (R() - .5) * PHW : y1 + u * (y2 - y1);
      h += '<ellipse cx="' + isoX(c, r).toFixed(1) + '" cy="' + (isoY(c, r) - PLIFT).toFixed(1) + '" rx="' + (2.2 + R() * 2).toFixed(1) + '" ry="' + (1 + R()).toFixed(1) + '" fill="' + (t % 2 ? '#c6b283' : '#f6edcf') + '"/>'; }
  });
  if (cm) {
    const L = G.pathLinked(S), starts = []; for (let x = 1; x < dm[0]; x++) { starts.push([x, 0], [x, dm[1]]); } for (let y = 1; y < dm[1]; y++) { starts.push([0, y], [dm[0], y]); }
    L.forEach(v => { const [x, y] = v.split(',').map(Number); if (!bord(x, y)) starts.push([x, y]); });
    starts.forEach(([x, y]) => { h += '<circle class="pdot" cx="' + isoX(x, y).toFixed(1) + '" cy="' + (isoY(x, y) - PLIFT).toFixed(1) + '" r="4.6" fill="#fff" stroke="var(--leaf)" stroke-width="2.2" opacity=".92"/>'; });
    if (ui.trace && ui.trace.v) h += '<circle cx="' + isoX(ui.trace.v[0], ui.trace.v[1]).toFixed(1) + '" cy="' + (isoY(ui.trace.v[0], ui.trace.v[1]) - PLIFT).toFixed(1) + '" r="8" fill="var(--leaf)" stroke="#fff" stroke-width="2.6"/>';
  }
  return h + '</g>';
}
function enclavedSvg() {
  if (!(ui.mode && ui.mode.type === 'mat' && ui.mode.k === 'chemin')) return ''; let h = '<g id="gEncl" style="pointer-events:none">';
  { const dm2 = G.dims(S); S.grid.forEach((c, i) => { if (!c || c.treille) return; const cc = i % STR, rr = (i / STR) | 0; if (cc >= dm2[0] || rr >= dm2[1]) return; if (Math.min(rr, dm2[1] - 1 - rr, cc, dm2[0] - 1 - cc) >= 2 && !G.pathAccess(S, i)) h += '<ellipse cx="' + isoX(cc + .5, rr + .5).toFixed(1) + '" cy="' + (isoY(cc + .5, rr + .5) - BH + 2).toFixed(1) + '" rx="30" ry="12" fill="none" stroke="#e0832e" stroke-width="3" stroke-dasharray="5 4" opacity=".9"/>'; }); }
  return h + '</g>';
}
function renderGarden() {
  syncDims(); const [DW, DH] = dispDims(), { KS, CGx, CGy } = kview(DW, DH);
  const m = G.dateOf(S.day).m, se = SEASON(m), gc = GROUND[se], w = S.w, st = G.stats(S);
  let h = '<defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + gc[0] + '"/><stop offset="1" stop-color="' + gc[1] + '"/></linearGradient></defs>';
  h += '<rect x="-1500" y="-1500" width="3800" height="3600" fill="url(#gg)"/>';
  for (let k = 0; k < 90; k++) { const r = rnd(k + 5), x = r() * 760, y = r() * 540; h += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'l-2-5M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'l2-6" stroke="' + shade(gc[1], -24) + '" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>'; }
  // fond : arbres et haies
  LAWNS.forEach(([x, y], k) => { h += mv(x, y, lawnPatch(k, x, y, G.lawnReady(S, k), gc)); });
  TREES.forEach(([x, y, sc, sd], k) => { if (S.yali && !G.treeSown(S, k)) return; const t = S.trees[k], pick = ui.mode && ui.mode.k === 'trogne' && !t.formed; h += '<g class="tree' + (pick ? ' pick' : '') + '" data-tree="' + k + '" role="button" tabindex="0" aria-label="' + (t.formed ? 'Trogne' : 'Arbre') + '"' + (VROT ? ' transform="translate(' + (wpos(x, y)[0] - x).toFixed(1) + ' ' + (wpos(x, y)[1] - y).toFixed(1) + ')"' : '') + '>' + (t.formed ? trogneArt(x, y, sc, m, k, t) : decorTree(x, y, sc, m, sd, sd % 2 ? '#d9383a' : '#e8a43a')) + (pick ? '<circle cx="' + x + '" cy="' + (y - 60 * sc) + '" r="13" fill="var(--leaf)" opacity=".92"/><path d="M' + x + ' ' + (y - 60 * sc - 7) + 'v14M' + (x - 7) + ' ' + (y - 60 * sc) + 'h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' : '') + '</g>'; });
  [[250, 118], [292, 128], [210, 132], [610, 108], [650, 130]].forEach(([x, y], k) => { h += mv(x, y, decorBush(x, y, .56, m, k)); });
  h += decorExtras(m) + mv(104, 176, decorHouse(104, 176, m)) + mv(170, 192, decorBarrel(170, 192, S.tank / S.tankMax)) + [[198, 202], [152, 206], [218, 214]].slice(0, Math.max(0, S.cuves || 0)).map(([bx, by]) => mv(bx, by, decorBarrel(bx, by, S.tank / S.tankMax))).join('') + mv(236, 178, decorCompost(236, 178, Math.min(1, (S.waste || 0) / 6))) + (S.poulailler && !S.grid.some(c => c && c.furn === 'poulailler') ? mv(PLX, PLY, decorPoulailler(PLX, PLY)) : '') + (S.atelier ? mv(ATX, ATY, decorAtelier(ATX, ATY, S.sechoir, (S.mats.bocaux || 0) > 0 || S.stock.some(it => it.keep === 'bocal'))) : '');
  // plateforme graviers
  const cs = [[-.4, -.4], [COLS + .4, -.4], [COLS + .4, ROWS + .4], [-.4, ROWS + .4]];
  h += '<g id="gGrid" transform="translate(380 311) scale(' + KS.toFixed(4) + ') translate(' + (-CGx).toFixed(1) + ' ' + (-CGy).toFixed(1) + ')">';
  const P0 = cs.map(([c, r]) => [isoX(c, r), isoY(c, r)]);
  { const Lp = P0.reduce((p, q) => q[0] < p[0] ? q : p), Rp = P0.reduce((p, q) => q[0] > p[0] ? q : p), Bp = P0.reduce((p, q) => q[1] > p[1] ? q : p);
    h += poly([Lp.join(','), Bp.join(','), Bp[0] + ',' + (Bp[1] + PT), Lp[0] + ',' + (Lp[1] + PT)], '#8a6b4a') + poly([Bp.join(','), Rp.join(','), Rp[0] + ',' + (Rp[1] + PT), Bp[0] + ',' + (Bp[1] + PT)], '#6e5338'); }
  h += poly(P0.map(p => p.join(',')), '#d8c79f') + poly(P0.map(p => p.join(',')), 'none', ' stroke="#b8a37a" stroke-width="2"');
  h += pathsSvg();
  h += '<g id="gBack"></g>';
  const picking = ui.mode && ui.mode.type === 'plant', tre = ui.mode && ui.mode.type === 'mat' && FURNK.includes(ui.mode.k);
  const dry = c => c.water < 25;
  const PE = new Set(S.paths || []);
  const order = []; for (let s = 0; s < DW + DH - 1; s++) for (let rr = 0; rr < DH; rr++) { const cc = s - rr; if (cc >= 0 && cc < DW) { const q = irot(cc + .5, rr + .5); order.push([Math.floor(q[0]), Math.floor(q[1])]); } }
  const centers = {}, pqSet = {}; (S.pq || []).forEach(q => { pqSet[q.i] = q; });
  for (const [c, r] of order) {
    const i = r * STR + c, cell = S.grid[i], free = !cell, lift = BH;
    const a = c + (PE.has(G.pk(c, r, c, r + 1)) ? PHW : INS), b2 = c + 1 - (PE.has(G.pk(c + 1, r, c + 1, r + 1)) ? PHW : INS), rr0 = r + (PE.has(G.pk(c, r, c + 1, r)) ? PHW : INS), rr1 = r + 1 - (PE.has(G.pk(c, r + 1, c + 1, r + 1)) ? PHW : INS);
    const cor = [[a, rr0], [b2, rr0], [b2, rr1], [a, rr1]].map(([x, y]) => [isoX(x, y), isoY(x, y) - lift]), T = cor.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1));
    const Lc = cor.reduce((p, q) => q[0] < p[0] ? q : p), Rc = cor.reduce((p, q) => q[0] > p[0] ? q : p), Bc = cor.reduce((p, q) => q[1] > p[1] ? q : p), up = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), dn = p => p[0].toFixed(1) + ',' + (p[1] + lift).toFixed(1);
    const cx = isoX(c + .5, r + .5), cyTop = isoY(c + .5, r + .5) - lift; centers[i] = [cx, cyTop];
    const fk = cell && cell.treille ? (cell.furn || 'treille') : null, flat = fk && fk !== 'treille';
    const soilTop = free ? '#8a6a4a' : fk ? '#8a6a4a' : (() => { const base = mix('#5c4433', '#b09a74', 1 - cell.water / 100), sc = STRC[P[cell.pid].strate]; if (!sc) return base; const t = ui.strF ? (ui.strF === P[cell.pid].strate ? .78 : 0) : .5; return mix(base, sc, t); })();
    const pOK = picking && free && G.plantCheck(S, i, ui.mode.pid).ok, climbPick = picking && P[ui.mode.pid].strate === 'Grimpante' && fk && (fk === 'treille' || fk === 'pergola'), duckPick = ui.mode && ui.mode.k === 'canard' && fk === 'mare' && !cell.ducks;
    const relT = ui.tool === 'reloc' && ui.mvFrom >= 0 && ui.mvFrom !== i && G.moveCheck(S, ui.mvFrom, i).ok, cls = 'cell ' + (free ? 'free ' : '') + ((picking ? pOK : tre && free) || climbPick || duckPick || relT || (free && ui.planHl && ui.planHl.includes(i)) ? 'pick ' : '') + (ui.sel === i ? 'sel' : '') + (ui.delPending === i ? ' delp' : '');
    let lab = free ? 'Parcelle libre' : fk ? FURN_INFO[fk].n : P[cell.pid].name;
    h += '<g class="' + cls + '" data-i="' + i + '" tabindex="0" role="button" aria-label="' + lab + ', colonne ' + (c + 1) + ' rangée ' + (r + 1) + '">';
    // faces latérales du bac
    if (!flat) { h += poly([up(Lc), up(Bc), dn(Bc), dn(Lc)], '#7a5a3c') + poly([up(Bc), up(Rc), dn(Rc), dn(Bc)], '#5f4630'); h += poly(T, soilTop); }
    const qd = pqSet[i];
    if (qd) { const pq = P[qd.pid], sc2 = STRS[pq.strate] || 1; h += '<g class="pqg' + (PQ.job && PQ.job.items.includes(i) ? ' work' : '') + '" opacity=".6"><ellipse cx="' + cx + '" cy="' + (cyTop + 1) + '" rx="26" ry="10" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="5 4"/><g transform="translate(' + (cx - 40 * sc2).toFixed(1) + ' ' + (cyTop + 3 - 66 * sc2).toFixed(1) + ') scale(' + sc2 + ')">' + sprite(pq, { stage: 'jeune', prog: .2, ready: false, m, dry: false, seed: i }) + '</g></g>'; }
    if (free && !qd) h += '<path d="M' + (cx - 20) + ' ' + (cyTop + 1) + 'l9-3M' + (cx + 4) + ' ' + (cyTop - 4) + 'l10 3M' + (cx - 6) + ' ' + (cyTop + 7) + 'l10-3" stroke="#6e5238" stroke-width="2" stroke-linecap="round" opacity=".6"/>';
    if (cell && !cell.treille) {
      const p = P[cell.pid], ph = G.phase(cell);
      if (cell.supp) h += furnTile(cell.supp, cx, cell.supp === 'treille' ? cyTop : isoY(c + .5, r + .5), m, i);
      if (cell.mulch) h += '<ellipse cx="' + cx + '" cy="' + (cyTop + 1) + '" rx="32" ry="13" fill="#b4894f" opacity=".85"/><path d="M' + (cx - 20) + ' ' + cyTop + 'l8-2M' + (cx + 6) + ' ' + (cyTop + 5) + 'l9-1M' + (cx - 4) + ' ' + (cyTop - 4) + 'l6 1" stroke="#7a5a35" stroke-width="2" stroke-linecap="round"/>';
      h += '<ellipse cx="' + (cx + 6) + '" cy="' + (cyTop + 1) + '" rx="' + (ph.stage === 'graine' ? 14 : 24) + '" ry="8" fill="#000" opacity=".2"/>';
      { const sc = STRS[p.strate] || 1, dim = ui.strF && ui.strF !== p.strate;
        h += '<g class="spr' + (dim ? ' dim' : '') + '" transform="translate(' + (cx - 40 * sc).toFixed(1) + ' ' + (cyTop + 3 - 66 * sc).toFixed(1) + ') scale(' + sc + ')"' + (cell.stress > 7 ? ' opacity=".8"' : '') + '>' + sprite(p, { stage: ph.stage, prog: ph.prog, ready: cell.ready, m, dry: dry(cell), seed: i }) + '</g>';
        if (cell.nichoir) h += '<g transform="translate(' + (cx + 11 * sc).toFixed(1) + ' ' + (cyTop - 34 * sc).toFixed(1) + ')"><path d="M0 -14v7" stroke="#6b4a2e" stroke-width="1.2"/><path d="M-4.5 -7v10h9v-10z" fill="#c9a574" stroke="#8a6240" stroke-width=".8"/><path d="M-7 -7l7-6 7 6z" fill="#a3402c"/><circle cx="0" cy="-2" r="1.7" fill="#2b2018"/></g>';
        if (cell.oyaUntil > S.day) h += '<g transform="translate(' + (cx - 17) + ' ' + (cyTop + 5) + ')"><ellipse cx="0" cy="3" rx="6.4" ry="2.2" fill="#000" opacity=".22"/><path d="M-4.4 3c-3.4-5.4 0-9.6 4.4-9.6s7.8 4.2 4.4 9.6z" fill="#c8764a" stroke="#a85a34" stroke-width=".8"/><rect x="-2.4" y="-9.4" width="4.8" height="3.2" rx="1.2" fill="#a85a34"/></g>';
      }
    } else if (fk) {
      h += furnTile(fk, cx, flat ? isoY(c + .5, r + .5) : cyTop, m, i, cell);
      if (climbPick || duckPick) h += '<circle cx="' + cx + '" cy="' + (cyTop - 30) + '" r="11" fill="var(--leaf)" opacity=".92"/><path d="M' + cx + ' ' + (cyTop - 36) + 'v12M' + (cx - 6) + ' ' + (cyTop - 30) + 'h12" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>';
    } else if (!qd && ((picking && (pOK || climbPick)) || tre || relT || (ui.planHl && ui.planHl.includes(i)))) h += '<path d="M' + cx + ' ' + (cyTop - 8) + 'v16M' + (cx - 8) + ' ' + cyTop + 'h16" stroke="var(--leaf)" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>';
    h += '<polygon class="frame" points="' + T.join(' ') + '"/><polygon points="' + [pt(c, r, lift), pt(c + 1, r, lift), pt(c + 1, r + 1, lift), pt(c, r + 1, lift)].join(' ') + '" fill="transparent"/></g>';
  }
  h += enclavedSvg();
  h += '<g id="gFront"></g>';
  if (ui.sel >= 0 && S.grid[ui.sel] && !S.grid[ui.sel].treille) {
    const sy = G.synergy(S, ui.sel), A = centers[ui.sel];
    sy.notes.forEach(n => n.froms.forEach(j => { if (j < 0) return; const good = n.t === 'good', Bq = centers[j];
      h += '<g style="pointer-events:none"><path d="M' + A[0] + ' ' + A[1] + 'L' + Bq[0] + ' ' + Bq[1] + '" stroke="' + (good ? 'var(--leaf)' : 'var(--fruit)') + '" stroke-width="3.5" stroke-dasharray="' + (good ? '1 7' : '7 6') + '" stroke-linecap="round" opacity=".95"/><circle cx="' + Bq[0] + '" cy="' + (Bq[1] - 40) + '" r="9" fill="' + (good ? 'var(--leaf)' : 'var(--fruit)') + '"/><path d="' + (good ? 'M-3.5 0L-1 2.5L4 -2.5' : 'M-3 -3L3 3M3 -3L-3 3') + '" transform="translate(' + Bq[0] + ' ' + (Bq[1] - 40) + ')" stroke="' + (good ? 'var(--on-leaf)' : 'var(--on-fruit)') + '" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'; }));
    const pn = P[S.grid[ui.sel].pid].name, tw = pn.length * 6.6 + 18;
    h += '<g style="pointer-events:none"><rect x="' + (A[0] - tw / 2).toFixed(1) + '" y="' + (A[1] + 10) + '" width="' + tw.toFixed(1) + '" height="20" rx="10" fill="var(--ink)" opacity=".88"/><text x="' + A[0] + '" y="' + (A[1] + 24) + '" text-anchor="middle" font-family="var(--font-b)" font-size="12" font-weight="600" fill="var(--bg)">' + pn + '</text></g>';
  }
  const badge = (kind, bx, by, urgent, i, k) => '<g class="badge" data-badge="' + kind + '" data-i="' + i + '" transform="translate(' + bx + ' ' + by + ') scale(' + (1 / KS).toFixed(3) + ')" role="button" aria-label="' + BD[kind][2] + '"><circle r="19" fill="transparent"/><g class="bb" style="animation-delay:-' + ((i * 7 + k * 3) % 10) / 10 + 's"><circle class="bg" r="11" fill="' + BD[kind][0] + '" stroke="' + (urgent ? 'var(--fruit)' : '#fff') + '" stroke-width="' + (urgent ? 3.2 : 2) + '"/><g transform="translate(-7.5 -7.5) scale(.75)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[BD[kind][1]] + '</g></g></g>';
  const okM = [], okC = []; S.grid.forEach((c, i) => { if (!c || c.treille) return; const p = P[c.pid]; if (p.strate === 'Couvre-sol') return; if (!c.mulch && S.mats.paillage > 0) okM.push(i); if (S.mats.compost > 0 && S.day > (c.compostUntil || -1) && G.phase(c).stage !== 'graine') okC.push(i); });
  const byH = (a, b) => S.grid[a].health - S.grid[b].health, setM = new Set(okM.sort(byH).slice(0, Math.max(3, S.mats.paillage))), setC = new Set(okC.sort(byH).slice(0, Math.max(2, S.mats.compost * 2)));
  S.grid.forEach((cell, i) => { if (!cell || cell.treille || pendI(i)) return; const [cx, cy] = centers[i], p = P[cell.pid], tall = p.strate === 'Arbre' ? 80 : p.strate === 'Grimpante' ? 52 : p.strate === 'Arbuste' ? 42 : p.strate === 'Racine' ? 26 : 30;
    if (ui.strF && ui.strF !== p.strate) return;
    const L = []; if (doneGet(i) && doneGet(i).pid === cell.pid) L.push(['done', 0]); else doneDel(i); if (cell.water < 60) L.push(['water', cell.water < 30 ? 1 : 0]); if (cell.sick) L.push([cell.sick.k, 1]); if (cell.ready) L.push(['harvest', 0]); if (G.needsPrune(S, cell)) L.push(['prune', 0]); if (setM.has(i)) L.push(['mulch', 0]); if (setC.has(i)) L.push(['compost', 0]); L.splice(4);
    L.forEach(([kd, urg], k) => { h += badge(kd, cx + (L.length === 1 ? 0 : (k % 2 ? 15 : -15)), cy - tall - Math.floor(k / 2) * 25, urg, i, k); }); });
  S.grid.forEach((cell, i) => { if (cell && cell.furn === 'ruche' && G.honeyReady(S, i)) { const [cx, cy] = centers[i]; h += badge('honey', cx, cy - 58, 1, i, 0); } if (cell && cell.furn === 'prairie' && centers[i] && G.flReady(S, i)) { const [cx, cy] = centers[i]; h += badge('fleurs', cx, cy - 50, 1, i, 0); } });
  h += '</g>';
  TREES.forEach(([x, y, sc], k) => { if (G.treeReady(S, k)) { const q = wpos(x, y - 92 * sc); h += worldBadge('trogne', q[0].toFixed(1), q[1].toFixed(1), k); } else if (S.trees[k] && !S.trees[k].formed && (S.mats.trogne > 0 || G.skillLevel(S, 'trogne') >= 1)) { const q = wpos(x, y - 92 * sc); h += worldBadge('tform', q[0].toFixed(1), q[1].toFixed(1), k); } });
  LAWNS.forEach(([x, y], k) => { if (G.mReady(S, k)) { const q = wpos(x, y - 50); h += worldBadge('mfleurs', q[0].toFixed(1), q[1].toFixed(1), k); } });
  if (G.cutsReady(S)) { const q = wpos(40, 300); h += worldBadge('cutok', q[0].toFixed(1), q[1].toFixed(1), 0); }
  else if (G.semsReady(S)) { const q = wpos(40, 300); h += worldBadge('cutok', q[0].toFixed(1), q[1].toFixed(1), 0); }
  G.fieldsOf(S).forEach((f, k) => { const q = wpos(40 + k * 30, 300); if (!f.b) { if (k === 0 || G.fieldsOf(S)[k - 1].b) h += worldBadge('fbuy', q[0].toFixed(1), q[1].toFixed(1), k); } else if (!f.crop) h += worldBadge('fsow', q[0].toFixed(1), q[1].toFixed(1), k); else if (G.fieldReady(S, k)) h += worldBadge('fready', q[0].toFixed(1), q[1].toFixed(1), k); });
  { const tk = G.buildTasks(S).all; if (tk.some(x => x.id === 'act-sauvages')) { const q = wpos(300, 40); h += worldBadge('fsauv', q[0].toFixed(1), q[1].toFixed(1), 0); } if (tk.some(x => x.id === 'act-champignons')) { const q = wpos(560, 40); h += worldBadge('fchamp', q[0].toFixed(1), q[1].toFixed(1), 0); } }
  h += butterflies(Math.floor(st.biodiv / 22), m);
  if (w.rain >= 1) { h += '<g class="rain" style="pointer-events:none">'; for (let k = 0; k < 90; k++) { const r = rnd(k + 99), x = r() * 780, y = r() * 550; h += '<line x1="' + x.toFixed(0) + '" y1="' + y.toFixed(0) + '" x2="' + (x - 5).toFixed(0) + '" y2="' + (y + 13).toFixed(0) + '"/>'; } h += '</g><rect x="-400" y="-300" width="1560" height="1140" fill="#35506b" opacity=".12" style="pointer-events:none"/>'; }
  if (w.tmin < 0) h += '<rect x="-400" y="-300" width="1560" height="1140" fill="#dcecff" opacity=".24" style="pointer-events:none"/>';
  h += '<rect x="-400" y="-300" width="1560" height="1140" style="fill:var(--dim);pointer-events:none"/>';
  $('garden').innerHTML = h;
  const hint = $('hint');
  const HR = ui.hedgeSel ? '<button type="button" class="btn sm" data-act="hedge-rot" data-d="-15" aria-label="Tourner à gauche">↺</button><button type="button" class="btn sm" data-act="hedge-rot" data-d="15" aria-label="Tourner à droite">↻</button>' : '';
  if (ui.tool === 'orient') hint.innerHTML = '<span><b>Orienter la haie :</b> tourne-la avec deux doigts, ou avec les flèches.</span>' + HR + '<button type="button" class="btn sm primary" data-act="tool-select">Terminer</button>';
  else if (ui.tool === 'spade') hint.innerHTML = ui.spade ? '<span><b>Pelle :</b> touche le jardin pour poser <b>' + ui.spade.nm.toLowerCase() + '</b>. Tu peux en poser plusieurs.' + (ui.hedgeSel ? ' <b>Haie posée : tourne-la avec deux doigts</b> ou avec les flèches.' : '') + '</span>' + HR + '<button type="button" class="btn sm" data-act="spade-menu">Changer</button><button type="button" class="btn sm" data-act="tool-select">Terminer</button>' : '<span><b>Pelle :</b> choisis ce que tu veux planter.</span><button type="button" class="btn sm primary" data-act="spade-menu">Choisir</button><button type="button" class="btn sm" data-act="tool-select">Terminer</button>';
  else if (ui.tool === 'reloc' && !ui.mode) hint.innerHTML = '<span><b>Déplacer une plante :</b> ' + (ui.mvFrom >= 0 ? 'touche maintenant une parcelle libre (en surbrillance).' : 'touche la plante à déplacer.') + ' Un arbre ou arbuste déplacé a besoin de repos.</span><button type="button" class="btn sm" data-act="tool-select">Terminer</button>';
  else if (ui.tool === 'faux' && !ui.mode) hint.innerHTML = '<span><b>Tondre :</b> glisse le doigt sur l’herbe pour tracer un chemin (ou touche une zone). Deux doigts : tourner / zoomer.</span>' + HR + '<button type="button" class="btn sm" data-act="tool-select">Terminé</button>';
  else if (ui.tool === 'move' && !ui.mode) hint.innerHTML = '<span><b>Déplacer :</b> glisse la carte pour te déplacer. Molette ou boutons + / − pour zoomer, flèches rondes pour tourner autour du jardin.</span><button type="button" class="btn sm" data-act="tool-select">Terminer</button>';
  else if (ui.tool === 'delete' && !ui.mode) hint.innerHTML = '<span><b>Supprimer :</b> touche une plante ou un meuble, puis touche-le encore pour confirmer. Touche un tronçon de sentier pour le retirer.</span><button type="button" class="btn sm" data-act="tool-select">Terminer</button>';
  else if (ui.mode && ui.mode.type === 'plant' && S.spots && !S.spots.some(sp => sp.cells.some(i => !S.grid[i] || (P[ui.mode.pid].strate === 'Grimpante' && S.grid[i].treille && (S.grid[i].furn === 'treille' || S.grid[i].furn === 'pergola'))))) hint.innerHTML = '<span>Pas d’emplacement libre : touche ton <b>jardinier</b>, puis « Prendre la pelle », pour poser une guilde, une haie ou une plante isolée.</span><button type="button" class="btn sm" data-act="cancel">Annuler</button>';
  else if (ui.mode && ui.mode.type === 'plant') { const p = P[ui.mode.pid]; hint.innerHTML = '<span>Choisis une parcelle libre' + (p.strate === 'Grimpante' ? ' à côté d’un <b>arbre</b>, ou sur / contre une <b>treille ou pergola</b>' : '') + ' pour <b>' + p.name.toLowerCase() + '</b>. ' + (G.isWoody(p) ? (ui.mode.noyau ? 'Semis en pleine terre : très long, mais l’arbre devient autonome (ni eau, ni guilde, il résiste à tout).' : 'Jeune plant : plus rapide, il faudra l’arroser et le protéger.') : sw(p)) + ' ' + G.monthRange(p.semis) + '.</span>' + (G.isWoody(p) ? '<button type="button" class="btn sm' + (ui.mode.noyau ? '' : ' primary') + '" data-act="seedmode" data-v="0">Jeune plant</button><button type="button" class="btn sm' + (ui.mode.noyau ? ' primary' : '') + '" data-act="seedmode" data-v="1">Semer le noyau</button>' : '') + '<button type="button" class="btn sm" data-act="cancel">Annuler</button>'; }
  else if (ui.mode && ui.mode.type === 'skill') hint.innerHTML = '<span>' + (ui.mode.k === 'bouture' ? '<b>Bouture :</b> touche une plante vivace déjà grande (ni annuelle, ni arbre) pour prélever une bouture.' : '<b>Greffe :</b> touche un arbre ou un arbuste fruitier. Il faut 1 compost.') + '</span><button type="button" class="btn sm" data-act="cancel">Terminer</button>';
  else if (ui.mode) { const k = ui.mode.k; hint.innerHTML = '<span>' + (k === 'canard' ? 'Touche une <b>mare</b> pour y installer les canards.' : k === 'trogne' ? 'Touche un arbre au bord du jardin pour le tailler en <b>trogne</b>.' : TARGET[k] ? TARGET[k] : k === 'prairie' ? 'Touche une <b>zone d’herbe</b> derrière le jardin pour y semer une prairie fleurie.' : FURNK.includes(k) ? 'Touche une parcelle libre pour poser : <b>' + FURN_INFO[k].n.toLowerCase() + '</b>.' : 'Touche une plante pour lui donner du <b>' + k + '</b>.') + '</span><button type="button" class="btn sm" data-act="cancel">Annuler</button>'; }
  else hint.innerHTML = '';
}

/* ---------- réserve ---------- */
function renderTray() {
  const m = G.dateOf(S.day).m, all = Object.keys(S.cards).map(Number).sort((a, b) => P[a].name.localeCompare(P[b].name, 'fr')), ids = all.filter(id => G.plantSeason(S, P[id], m)), off = all.filter(id => !G.plantSeason(S, P[id], m));
  const un = G.unlocked(S), nextU = Object.keys(G.UNLOCK).filter(k => !un.has(k)).sort((a, b) => G.UNLOCK[a] - G.UNLOCK[b])[0];
  const tot = all.reduce((a, id) => a + S.cards[id], 0), ti = $('trayInfo');
  if (ti) ti.textContent = (ids.length ? ids.reduce((a, id) => a + S.cards[id], 0) + ' à planter' : '') + (off.length ? (ids.length ? ' · ' : '') + off.reduce((a, id) => a + S.cards[id], 0) + ' hors saison' : '') + (nextU ? ' · ' + nextU.toLowerCase() + 's dès ' + G.UNLOCK[nextU] + ' plantations (' + Math.min(S.plantings, G.UNLOCK[nextU]) + '/' + G.UNLOCK[nextU] + ')' : '');
  const st = $('strip'); if (!st) return;
  st.insertAdjacentHTML('afterbegin', ids.map(id => cardHtml(P[id], { btn: true, count: S.cards[id], on: ui.mode && ui.mode.type === 'plant' && ui.mode.pid === id })).join('') + (off.length ? '<button type="button" class="task p2" data-act="reserve-off"><span class="disc">' + ico('pack') + '</span><span><b>Hors saison</b><span class="sub">' + off.length + ' plante' + (off.length > 1 ? 's' : '') + ' en réserve</span></span></button>' : '') + (!tot ? '<p class="empty">Aucune carte en réserve : ' + (G.boosterReady(S) ? 'ouvre ton booster.' : 'prochain booster dans ' + G.boosterIn(S) + ' jour' + (G.boosterIn(S) > 1 ? 's' : '') + '.') + '</p>' : !ids.length ? '<p class="empty">Rien à planter en cette saison.</p>' : ''));
}

/* ---------- tâches ---------- */
function renderToday() {
  $('today').innerHTML = '<div class="dh"><h2>À planter aujourd’hui<small id="trayInfo"></small></h2><button type="button" class="trayx" data-act="tray-toggle" aria-label="Replier ou déplier le bandeau"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div><div class="strip" id="strip"></div>';
}
const REW = { water: 'Plantes en forme et croissance régulière, plus de l’XP', harv: 'Récolte rangée au garde-manger, plus de l’XP', cook: 'Famille contente, XP et progrès en cuisine', sow: 'Une nouvelle plante dans ta forêt et de l’XP', mulch: 'Sol protégé : moins d’arrosage', heal: 'Plantes sauvées et XP', honey: 'Du miel au garde-manger', scare: 'Plantes et œufs protégés', fleurs: 'Fleurs comestibles pour tes plats et tisanes', lawn: 'Du paillage gratuit', trogne: 'Paillage, bûches et croissance accélérée', prune: '+10 % de fruits à la saison', mow: '+2 paillage par pied', booster: 'De nouvelles cartes de plantes et 40 XP', learn: 'Une plante à découvrir (fiche sur le JF Lab), un petit quiz, de l’XP et des ginkgos', 'act-photo': 'Un animal de plus dans ton album et de l’XP', 'act-affut': 'Des animaux de nuit dans ton album et des ginkgos', 'act-trap': 'Les visiteurs de la nuit dans ton album', 'act-trapset': 'Des visiteurs de nuit à découvrir demain', 'act-feeder': 'Les oiseaux reviennent et le jardin s’apaise', 'act-ronde': 'Moins de limaces et des ginkgos', 'act-bouquet': 'Un bouquet pour la maison, calme du jardin', 'act-tisane': 'Calme et bien-être', 'act-champignons': 'Champignons au garde-manger, ginkgos et famille contente', 'act-sauvages': 'Plantes sauvages au garde-manger, ginkgos et famille contente', 'act-bois': '+2 paillage et +3 bûches', 'act-glanage': 'Fruits d’hiver au garde-manger', 'act-detente': 'Le jardin s’apaise et un peu d’XP', mg: 'Jusqu’à 8 ginkgos' };
const taskRew = id => REW[id] || REW[id.replace(/^(harv|water|scare|mg)-.*$/, '$1')] || 'De l’XP';
function tasksHtml() {
  const T = G.buildTasks(S), L = T.all.filter(t => !/^(water|harv|mulch|heal|prune|trogne|mow|lawn|fleurs|honey|scare|cook|sow|mg)(-|$)/.test(t.id) && !/^act-(sauvages|champignons|bois|glanage|feeder|bouquet)$/.test(t.id)).sort((a, b) => ((b.id === 'learn') - (a.id === 'learn')) || ((b.id === 'booster') - (a.id === 'booster')) || a.prio - b.prio).slice(0, 6);
  return { n: T.tasks.filter(t => t.id === 'booster' || t.id === 'learn').length, T, L, h: L.map(t => '<button type="button" class="task p' + t.prio + '" data-act="task" data-id="' + t.id + '"><span class="disc">' + ico(t.icon) + '</span><span><b>Mission : ' + t.label + '</b><span class="sub">' + t.sub + '</span><span class="sub rew">Récompense : ' + taskRew(t.id) + '</span></span></button>').join('') + (!L.length ? '<div class="task p2 done-box"><span class="disc">' + ico('leaf') + '</span><span><b>Toutes les missions du jour sont faites</b><span class="sub">Reviens demain : de nouvelles missions t’attendent</span></span></div>' : '') + '<p class="note-p" style="margin:6px 0 0">Arroser, récolter, cueillir en forêt… : touche ton jardinier sur la carte.</p>' };
}

/* ---------- fiche ---------- */
function dur(days) { return days < 60 ? Math.max(1, Math.round(days)) + ' jours' : days < 730 ? Math.round(days / 30) + ' mois' : fmt(days / 365) + ans(days); }
const ans = () => ' ans';
function renderFiche() {
  if (ui.mushSel) { const o = G.mushSpots(S).find(q => q.id === ui.mushSel); if (o) { renderMushFiche(o); return; } ui.mushSel = null; if (ui.mviewer) { ui.mviewer.dispose(); ui.mviewer = null; } }
  if (ui.sel !== ui.fs) { ui.fs = ui.sel; ui.ficheFull = false; }
  const el = $('fiche'), c = ui.sel >= 0 ? S.grid[ui.sel] : null;
  if (c && !c.treille && !ui.ficheFull) {
    const p = P[c.pid], ph = G.phase(c);
    el.innerHTML = '<div class="fmini"><h2>' + p.name + '</h2><p class="lat">' + p.latin + '</p><p class="note-p"><b>' + (c.ready ? 'Prête à récolter' : ph.stage === 'graine' ? 'Graine en terre' : 'En croissance') + '</b></p><div class="chips"><span class="chip">' + p.strate + '</span><span class="chip">' + p.soleil + ' h de soleil</span></div><div class="meters"><div class="meter"><span>Croissance</span><div class="bar"><i style="width:' + Math.round(ph.prog * 100) + '%"></i></div><b>' + Math.round(ph.prog * 100) + ' %</b></div><div class="meter"><span>Eau du sol</span><div class="bar ' + (c.water < 25 ? 'f' : 'w') + '"><i style="width:' + clamp(c.water, 0, 100) + '%"></i></div><b>' + Math.round(c.water) + ' %</b></div></div><div class="acts"><button type="button" class="btn sm primary" data-act="fiche-open">Ouvrir la fiche</button></div></div>';
  } else renderFiche0();
  el.hidden = ui.sel < 0 || (c === null && ui.sel >= 0); if (!el.hidden) el.insertAdjacentHTML('afterbegin', '<button type="button" class="fclose" data-act="fiche-close" aria-label="Fermer la fiche">×</button>'); }
function renderMushFiche(o) {
  const el = $('fiche'), M = G.MUSH[o.sp], B = G.mushOf(S), kn = !!B.known[o.sp], sick = B.sick > S.day;
  const host = M.h.map(x => ({ pre: 'prairie et lisière', bois: 'bois mort', any: 'sol de la forêt' }[x] || (G.TSP[x] ? G.TSP[x].n.toLowerCase() : x))).join(', ');
  el.innerHTML = '<button type="button" class="fclose" data-act="mush-leave" aria-label="Fermer la fiche">×</button><div class="fiche mfiche"><canvas id="mv" class="mv" aria-label="Champignon en 3D : glisse pour le faire tourner"></canvas><p class="note-p" style="text-align:center;margin:0 0 6px;font-size:.8em;opacity:.7">Glisse pour le faire tourner.</p><h2>' + (kn ? esc(M.n) : 'Champignon inconnu') + '</h2>' + (kn ? '<div class="lat">' + esc(M.lat) + '</div><p class="note-p">' + mushVerdict(M) + '</p>' : '<div class="lat">Pas encore identifié</div>') + '<div class="acts"><button type="button" class="btn primary" data-act="mush-pick" data-id="' + o.id + '"' + (sick ? ' disabled' : '') + '>Cueillir</button><button type="button" class="btn" data-act="mush-leave">Laisser</button>' + (B.obs[o.id] ? '' : '<button type="button" class="btn sm" data-act="mush-look" data-id="' + o.id + '">Noter</button>') + '</div><h3 class="gh">Comment le reconnaître</h3><ul class="note-p" style="margin:.2em 0 .6em 1.1em;padding:0">' + M.t.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p class="note-p"><b>Saison :</b> ' + monthsTxt(M.m) + '<br><b>Vit près de :</b> ' + host + '</p>' + (kn ? '<p class="note-p">' + esc(M.info) + (M.twin.length ? '<br><b>Sosies :</b> ' + M.twin.map(x => G.MUSH[x].n.toLowerCase()).join(', ') + '.' : '') + '</p>' : '<p class="note-p">Cueille-le : il ira dans ton <b>garde-manger</b>, où tu pourras le faire contrôler à la pharmacie avant de le cuisiner.</p>') + (sick ? '<p class="note-p">Tu te remets d’une intoxication : plus de cueillette jusqu’au jour ' + B.sick + '.</p>' : '') + MUSH_WARN + '</div>';
  el.hidden = false;
  if (ui.mviewer) { ui.mviewer.dispose(); ui.mviewer = null; }
  setTimeout(() => { try { const cv = $('mv'); if (cv && window.V3D && V3D.mushViewer) ui.mviewer = V3D.mushViewer(cv, o.sp); } catch (e) {} }, 30);
}
function renderFiche0() {
  const el = $('fiche'), i = ui.sel, c = i >= 0 ? S.grid[i] : null, m = G.dateOf(S.day).m;
  if (i < 0) { el.innerHTML = '<h2>Parcelle</h2><p class="empty-f">Touche une plante pour voir ses besoins, ses voisines et ce qu’elle apporte à la guilde.</p>'; return; }
  if (!c) { el.innerHTML = '<h2>Parcelle libre</h2><p class="empty-f">Choisis une carte dans ta réserve pour semer ou planter ici. Seules les plantes de saison peuvent être mises en terre.</p>'; return; }
  if (c.treille) { const k = c.furn || 'treille', inf = FURN_INFO[k]; el.innerHTML = '<div class="fiche"><h2>' + inf.n + '</h2><p class="note-p">' + inf.d + '</p>' + (k === 'mare' ? '<p class="note-p">' + (c.ducks ? 'Deux canards coureurs indiens y vivent : les plantes à 3 parcelles ou moins craignent beaucoup moins les limaces.' : 'Pas encore de canards. ' + (S.mats.canard > 0 ? 'Choisis la carte Canards dans ton matériel, puis touche la mare.' : 'Une carte Canards arrive dans les boosters.')) + '</p>' : '') + (k === 'prairie' ? '<p class="note-p">' + (G.flReady(S, i) ? 'Les fleurs sont prêtes à cueillir pour les plats et les tisanes. Chaque cueillette éclaircit la prairie.' : 'Laisse la prairie se refaire avant de cueillir à nouveau.') + ' Au printemps et en été, elle est la plus fleurie et repousse vite ; en automne et en hiver, la cueillette est plus maigre et la repousse très lente. Fleurs restantes : ' + Math.round((c.fl == null ? 1 : c.fl) * 100) + ' %.</p>' : '') + (k === 'ruche' ? '<p class="note-p">' + (G.honeyReady(S, i) ? 'Le miel est prêt !' : 'Miel : récolte possible de mai à septembre, toutes les 6 semaines environ.') + '</p>' : '') + '<div class="acts"><button type="button" class="btn sm warn" data-act="remove">' + (ui.confirmDel ? 'Confirmer : reprendre la carte' : 'Reprendre en main') + '</button></div></div>'; return; }
  const p = P[c.pid], ph = G.phase(c), sy = G.synergy(S, i), rdy = c.ready;
  let state;
  if (ph.stage === 'graine') state = 'Graine en terre, elle germe dans ' + dur(Math.max(1, p.germ - c.g));
  else if (ph.stage === 'pousse') state = 'Jeune pousse';
  else if (ph.stage === 'croissance') state = 'En croissance, mature dans ' + dur(Math.max(1, ph.total - c.g));
  else if (ph.stage === 'jeune') state = 'Jeune plant, première récolte dans ' + dur(ph.left);
  else if (rdy) state = 'Prête à récolter';
  else state = p.recolte.length ? 'Mature, récolte en ' + G.monthRange(p.recolte) : 'Installée, elle travaille pour le sol';
  const perYear = p.kg > 0 ? p.kg * (p.kind === 'continue' ? p.recolte.length / 12 * 2.2 : 1) * (1 + sy.yield) : 0;
  const bar = (v, cls) => '<div class="bar ' + cls + '"><i style="width:' + clamp(v, 0, 100) + '%"></i></div>';
  const eauT = ['', 'sobre en eau', 'besoin d’eau modéré', 'gourmande en eau'][p.eau];
  let h = '<div class="fiche"><div class="head"><div class="art phs"><svg viewBox="-8 -30 96 112" aria-hidden="true"><ellipse cx="40" cy="66" rx="30" ry="9" fill="#6a4e39" opacity=".35"/>' + sprite(p, { stage: ph.stage, prog: ph.prog, ready: rdy, m, dry: c.water < 25, seed: i }) + '</svg></div><div class="phslot" data-pid="' + p.id + '">' + phImg(p) + '</div><div><h2>' + p.name + '</h2><div class="lat">' + p.latin + '</div>' + (p.est ? '<span class="est" title="Valeurs de semis, de récolte et de rendement proposées pour le prototype. À vérifier par un jardinier.">Valeurs estimées, à vérifier</span>' : '') + '</div></div>';
  h += '<p class="note-p"><b style="color:var(--ink)">' + state + '.</b></p>';
  h += '<div class="meters"><div class="meter"><span>Croissance</span>' + bar(ph.prog * 100, '') + '<b>' + Math.round(ph.prog * 100) + ' %</b></div><div class="meter"><span>Eau du sol</span>' + bar(c.water, c.water < 25 ? 'f' : 'w') + '<b>' + Math.round(c.water) + ' %</b></div><div class="meter"><span>Santé</span>' + bar(c.health, c.health < 50 ? 'f' : '') + '<b>' + Math.round(c.health) + ' %</b></div></div>';
  { const rs = G.resistance(S, i); h += '<p class="note-p">Résistance aux limaces et maladies : <b>' + rs.pct + ' %</b> (' + rs.links + ' liaison' + (rs.links > 1 ? 's' : '') + ' avec les plantes voisines). Plus elle a d’alliées, mieux elle résiste.</p>'; if (c.sick) h += '<div class="sum"><div class="nm">' + (c.sick.k === 'limaces' ? 'Attaque de limaces' : 'Maladie fongique') + '</div><div class="note-p">Soigne-la vite : elle pousse deux fois moins et s’affaiblit chaque jour.</div></div>'; }
  { const sts = [], dl = d => ' (' + (d - S.day) + ' j)'; if (c.nichoir) sts.push('nichoir à mésanges'); if (c.oyaUntil > S.day) sts.push('oya' + dl(c.oyaUntil)); if (c.ortieUntil > S.day) sts.push('purin d’ortie' + dl(c.ortieUntil)); if (c.mycoUntil > S.day) sts.push('mycorhizes' + dl(c.mycoUntil)); if (c.shieldF > S.day) sts.push('prêle' + dl(c.shieldF));
    if (sts.length) h += '<p class="note-p"><b style="color:var(--ink)">Soins en cours :</b> ' + sts.join(', ') + '.</p>';
    if (G.isExo(p)) h += '<p class="note-p"><b style="color:var(--ink)">Plante exotique :</b> fragile au froid. Place-la à côté d’une grande serre pour qu’elle passe l’hiver.</p>'; }
  h += '<ul class="notes">' + (sy.notes.length ? sy.notes.map(n => '<li class="' + n.t + '"><span class="m">' + (n.t === 'good' ? '✓' : '✕') + '</span><span>' + n.text + (n.n > 1 ? ' (×' + n.n + ')' : '') + '</span></li>').join('') : '<li><span class="m" style="background:var(--surface-2);color:var(--ink-2)">·</span><span>Pas encore d’interaction avec les voisines. Une guilde se construit en associant les strates.</span></li>') + '</ul>';
  h += cal(p, m) + legend;
  { const gd0 = G.guildOf(S, i); if (gd0 && ['jeune', 'mature'].includes(G.phase(S.grid[gd0.c]).stage)) h += '<p class="note-p">' + ico('leaf') + ' Guilde établie : cette plante résiste au gel, à la canicule, à la sécheresse, à la tempête et à la grêle.</p>'; }
  if (c.noyau) h += '<p class="note-p">' + ico('leaf') + ' Arbre de semis : autonome. Il n’a besoin ni d’eau ni de guilde et résiste à toutes les intempéries, mais il pousse lentement.</p>'; else if (c.young) h += '<p class="note-p">Planté en jeune plant : il fructifie plus tôt, mais il faut l’arroser et le protéger.</p>';
  const wsv0 = G.waterSave(S, i);
  if (wsv0 < 1) h += '<p class="note-p">' + ico('drop') + ' Besoin en eau réduit de ' + Math.round((1 - wsv0) * 100) + ' %' + (c.mulch ? ' (paillage' + (G.guildOf && G.guildOf(S, i) ? ' + guilde' : '') + ')' : ' (guilde)') + '.</p>';
  h += '<p class="note-p">' + eauT.charAt(0).toUpperCase() + eauT.slice(1) + ' · ' + p.soleil + ' h de soleil · résiste jusqu’à ' + p.gel + ' °C' + (perYear > 0 ? ' · environ ' + fmt(perYear) + ' kg par an à maturité' : '') + '.</p><p class="note-p">' + p.note + '</p>' + (p.cat ? '<p class="note-p cred">Source : <a href="https://www.jflab.earth/catalogue-plantes/' + p.cat + '" target="_blank" rel="noopener">JF Lab</a></p>' : '') + (phInfo(p) ? '<p class="note-p cred">Photo : ' + esc(phInfo(p).c || 'JF Lab') + '</p>' : '');
  const cost = Math.round(G.waterCost(c, S, i) * 10) / 10, wsv = G.waterSave(S, i), acts = [];
  if (c.sick) acts.push('<button type="button" class="btn sm primary" data-act="heal1">Soigner (' + (c.sick.k === 'limaces' ? 'ramasser les limaces' : 'retirer les parties malades') + ')</button>');
  if (c.water < 95) acts.push('<button type="button" class="btn sm" data-act="water1"' + (S.tank < cost ? ' disabled' : '') + '>' + ico('drop') + 'Arroser (' + cost + ' L)</button>');
  if (!c.mulch && S.mats.paillage > 0) acts.push('<button type="button" class="btn sm" data-act="mulch1">Pailler</button>');
  if (S.mats.compost > 0) acts.push('<button type="button" class="btn sm" data-act="compost1">Compost</button>');
  if (rdy) acts.push('<button type="button" class="btn sm primary" data-act="harvest1">' + ico('basket') + 'Récolter ~' + fmt(G.yieldKg(S, i), 2) + ' kg</button>');
  if (G.mowReady(S, c)) acts.push('<button type="button" class="btn sm primary" data-act="mow1">Faucher (+2 paillage)</button>');
  acts.push('<button type="button" class="btn sm warn" data-act="remove">' + (ui.confirmDel ? 'Confirmer le retrait' : 'Retirer') + '</button>');
  el.innerHTML = h + '<div class="acts">' + acts.join('') + '</div></div>';
}
function renderFoot() {
  const n = P.filter(p => p.id < 22).length, c = P.filter(p => p.id >= 51).length;
  $('foot').innerHTML = '<span>' + P.length + ' plantes jouables : ' + n + ' calibrées dans ton jeu, ' + (P.length - n) + ' aux valeurs estimées (dont ' + c + ' tirées du catalogue JF Lab). ' + (HERB.length - HRET.size) + ' fiches dans l’herbier. Partie sauvegardée sur cet appareil.</span><button type="button" class="btn sm" data-act="tuto-restart">Revoir le tutoriel</button> <button type="button" class="btn sm" data-act="gardens">Mes jardins</button>';
}

/* ---------- fenêtres ---------- */
function openAmenager() {
  syncDims();
  const c = G.canExpand(S), mp = S.maxPlantings, bar = (v, t) => '<div class="bar"><i style="width:' + Math.min(100, Math.round(v / t * 100)) + '%"></i></div>';
  let h = '<h3 style="margin:2px 0 6px">Terrain</h3><p class="note-p">Ton terrain fait <b>' + COLS + ' × ' + ROWS + '</b> parcelles.</p>';
  if (c.done) h += '<p class="note-p">Tu as atteint la taille maximale. La boutique propose tout le mobilier débloqué.</p>';
  else h += '<div class="amen-card"><b>Prochain agrandissement : ' + c.to[0] + ' × ' + c.to[1] + '</b><div class="amen-req"><span>Plantations réussies : ' + c.plant[0] + ' / ' + c.plant[1] + '</span>' + bar(c.plant[0], c.plant[1]) + '</div><div class="amen-req"><span>Espèces différentes dans le jardin : ' + c.species[0] + ' / ' + c.species[1] + '</span>' + bar(c.species[0], c.species[1]) + '</div><div class="acts"><button type="button" class="btn primary" data-act="expand"' + (c.ok ? '' : ' disabled') + '>Agrandir le terrain</button></div></div>';
  h += '<h3 style="margin:14px 0 6px">Embellir la forêt comestible</h3><p class="note-p">Le mobilier s’achète uniquement à la boutique avec des ginkgos (une fois débloqué par tes plantations). Touche « Poser » puis une parcelle libre.</p><div class="amen-grid">';
  G.FURN.concat(['canard']).forEach(k => {
    const q = (S.mats[k] || 0), un = mp >= G.FURN_UNLOCK[k], ms = G.MILESTONES.find(x => x[1][k]);
    const st = !un ? 'Débloqué après ' + G.FURN_UNLOCK[k] + ' plantations (tu en as ' + mp + ')' : q > 0 ? 'En réserve : ' + q : (G.SHOP[k] ? 'À la boutique : ' + G.SHOP[k] + ' ginkgos' : 'Dans les prochains boosters') + '';
    h += '<div class="amen-item' + (un ? '' : ' lock') + '"><svg viewBox="0 0 80 80" aria-hidden="true">' + MATS[k].svg + '</svg><div><b>' + FURN_INFO[k].n + '</b><p>' + FURN_INFO[k].d + '</p><small>' + st + '</small>' + (q > 0 ? '<div class="acts"><button type="button" class="btn sm primary" data-act="use-furn" data-k="' + k + '">Poser</button></div>' : '') + '</div></div>';
  });
  h += '</div><h3 style="margin:14px 0 6px">Atelier, soins et eau</h3><p class="note-p">À la boutique : <b>atelier</b> et <b>séchoir</b> (à côté de la maison, pour garder la récolte), <b>bocaux</b>, <b>purin d’ortie</b> et <b>prêle</b> (soins), <b>nichoir à mésanges</b> (dans un arbre), <b>cuve</b> et <b>oya</b> (eau), <b>inoculum de mycorhizes</b>, <b>plan de guilde</b> et <b>carte Savoir</b>. Purin, prêle, nichoir, oya et cuve se fabriquent aussi avec la compétence Fabrication. Ils apparaissent dans ta barre du haut dès que tu en as. Touche la carte, puis la plante concernée.</p><h3 style="margin:14px 0 6px">Autour du jardin</h3><p class="note-p"><b>Tonte :</b> l’herbe autour du jardin repousse tous les 14 jours. Chaque zone tondue te donne +2 paillage.</p><p class="note-p"><b>Trognes :</b> c’est une compétence (bouton Compétences). Les arbres au bord de la forêt, une fois taillés en têtard, repartent tous les 3 mois : paillage et pousse accélérée à chaque coupe.</p>';
  modal('Aménager le jardin', h, true);
}
function modal(title, body, wide) {
  title = yt(title); body = yt(body);
  setTimeout(wantPhotos, 0);
  const _om = $('layer').querySelector('.modal'), _keep = _om && _om.getAttribute('aria-label') === title ? _om.scrollTop : 0;
  $('layer').innerHTML = '<div class="veil" data-act="veil"><div class="modal" role="dialog" aria-modal="true" aria-label="' + title + '"' + (wide ? ' style="width:min(880px,100%)"' : '') + '><header><h2>' + title + '</h2><button type="button" class="x" data-act="close" aria-label="Fermer">×</button></header>' + body + '</div></div>';
  if (_keep) { const nm = $('layer').querySelector('.modal'); if (nm) nm.scrollTop = _keep; }
  const f = $('layer').querySelector('.x'); if (f) f.focus(); renderFtue(); if (typeof renderTuto === 'function') renderTuto(); if (typeof renderHL === 'function') renderHL();
}
/* ---------- pelle et fiches d'emplacements ---------- */
const SPADE = [
  { t: 'guild', n: 3, nm: 'Petite guilde', d: '3 strates : 1 arbre, 1 arbuste et 3 petites plantes (herbacées, racines ou couvre-sol). 5 plantes sur environ 10 m².' },
  { t: 'guild', n: 5, nm: 'Guilde moyenne', d: '5 strates : 1 arbre, 1 arbuste, 1 liane, 3 herbacées ou racines et 2 couvre-sols. 8 plantes sur environ 16 m². Idéale pour démarrer.' },
  { t: 'guild', n: 7, nm: 'Grande guilde', d: 'La forêt dense : 1 arbre, 2 arbustes, 1 liane, 5 herbacées ou racines et 3 couvre-sols. 12 plantes sur environ 22 m² : la densité d’un jardin-forêt.' },
  { t: 'hedge', n: 6, nm: 'Haie comestible', d: 'Une ligne de 6 arbustes, arbres ou lianes, posée contre le bord de la guilde la plus proche. Coupe-vent et abri : la guilde bordée craint moins le gel, le vent et les lapins. Les haies relient tes guildes en corridor vers la forêt de Mabu. Saison idéale : de novembre à mars.' },
  { t: 'single', n: 1, nm: 'Plante isolée', d: 'Une seule plante sur environ 11 m² : elle prend beaucoup de place, pousse plus lentement, demande plus d’arrosage et résiste moins aux aléas.' }
];
const spadeName = sp => sp.t === 'guild' ? (sp.n === 3 ? 'Petite guilde' : sp.n === 5 ? 'Guilde moyenne' : 'Grande guilde') : sp.b ? 'Butte potager' : sp.t === 'hedge' ? 'Haie comestible' : 'Plante isolée';
function mowSheet() {
  const T = G.mowToolsOf(S), cur = S.mowTool || 'faux';
  const solar = S.solar ? '<p class="note-p">☀ Panneau solaire installé · batterie <b>' + Math.round(S.batt || 0) + ' %</b>. Elle se recharge au soleil (plus lentement l’hiver et sous la pluie). Toutes les machines sont électriques.</p>' : '<button type="button" class="spadeopt" data-act="solar-buy"' + ((S.feves || 0) >= G.SOLAR_COST ? '' : ' style="opacity:.55"') + '><b>Panneau solaire + batterie</b><span>Indispensable pour le rotofil et la tondeuse : tout est électrique, pas d’essence. <i>À acheter : ' + G.SOLAR_COST + ' ginkgos.</i></span></button>';
  return '<h3 style="margin:12px 0 6px">Tondre</h3><p class="note-p">Choisis ton outil, puis glisse le doigt sur l’herbe pour tracer des chemins, ou touche une zone de prairie où l’herbe a poussé : le jardinier se met au travail.</p>' + solar + '<div class="spadelist">' + Object.keys(G.MOWT).map(k => { const o = G.MOWT[k], have = T[k]; return '<button type="button" class="spadeopt' + (cur === k && have ? ' on' : '') + '" data-act="mow-pick" data-k="' + k + '"' + (have || (S.feves || 0) >= o.cost ? '' : ' style="opacity:.55"') + '><b>' + o.nm + (cur === k && have ? ' (en main)' : '') + '</b><span>' + o.d + (have ? '' : ' <i>À acheter : ' + o.cost + ' ginkgos.</i>') + '</span></button>'; }).join('') + '</div>';
}
function openSpade() {
  modal('Aménager : que veux-tu faire ?', '<h3 style="margin:4px 0 6px">Poser</h3><div class="spadelist">' + SPADE.map((o, k) => '<button type="button" class="spadeopt" data-act="spade-pick" data-k="' + k + '"><b>' + o.nm + '</b><span>' + o.d + '</span></button>').join('') + '</div>' );
}
function spadeTap(x, z, a, bounds) {
  if (!ui.spade) { openSpade(); return; }
  const r = G.addSpot(S, ui.spade.t, ui.spade.n, x, z, a, bounds); if (!r.ok) { toast(r.msg); return; }
  ui.hedgeSel = r.spot.t === 'hedge' ? r.spot.id : null; ui.tool = 'select'; ui.spade = null; ui.sel = -1; save(); render(); if (ftueOn()) return; toast(spadeName(r.spot) + ' posée' + (r.spot.t === 'hedge' && !r.spot.b ? (r.spot.g ? ' le long de la guilde' : '') + ' : choisis maintenant ses arbustes.' + (r.spot.hs ? ' Bonne saison pour planter une haie.' : ' Hors saison (une haie se plante de novembre à mars) : elle reprendra plus lentement les premiers mois.') : ' : choisis maintenant ses plantes.' + (r.spot.t === 'hedge' ? ' Tu pourras la tourner ensuite avec deux doigts.' : ''))); const nid = r.spot.id; setTimeout(() => openSpot(nid), 380); /* laisse passer le clic du doigt, sinon il plante la carte placée dessous */
}
function rotSpot(id, da, fin) { const sp = (S.spots || []).find(o => o.id === id); if (!sp) return; sp.a = (sp.a || 0) + da; if (fin) { save(); render(); } else if (window.V3D && V3D.sync) V3D.sync(); }
function furnTap(x, z, bounds) {
  if (!(ui.mode && ui.mode.type === 'mat' && FURNK.includes(ui.mode.k))) return false; const k = ui.mode.k;
  const FR = { poulailler: 1.6, boismort: 1.1, pierres: 1.0, hotel: 1.0, prairie: 1.5, hamac: 1.7, banc: 1.2, mangeoire: .9, cabane: 2.0 }, r = G.addSpot(S, 'single', 1, x, z, 0, { f: 1, b: bounds, r: FR[k] }); if (!r.ok) { toast(r.msg); return true; }
  const ci = r.spot.cells[0]; if (!G.placeFurn(S, ci, k)) { G.removeSpot(S, r.spot.id); toast('Impossible de poser cet aménagement ici.'); return true; }
  if (!(S.mats[k] > 0)) ui.mode = null; ui.sel = ci; save(); render(); return true;
}
function spotPickSlot(sp, p) {
  const free = sp.cells.filter(i => !S.grid[i] && !(S.pq || []).some(q => q.i === i)), sl = G.slotsOf(sp);
  return free.find(i => { const pr = sl[sp.cells.indexOf(i)][2]; return !pr || pr.includes(p.strate); });
}
function amenTags(c) {
  const t = []; if (c.nichoir) t.push('Nichoir à mésanges'); if ((c.oyaUntil || -1) >= S.day) t.push('Oya (' + (c.oyaUntil - S.day + 1) + ' j)'); if (c.mulch) t.push('Paillée'); if ((c.compostUntil || -1) >= S.day) t.push('Compost');if (c.supp) t.push((FURN_INFO[c.supp] || {}).n || 'Support');
  return t;
}
function openSpot(id) {
  if (VIS) return;
  const sp = (S.spots || []).find(o => o.id === id); if (!sp) return;
  const sl = G.slotsOf(sp), m = G.dateOf(S.day).m, nm = spadeName(sp), LB = { 'Arbre': 'Arbre', 'Arbuste': 'Arbuste', 'Grimpante': 'Liane', 'Herbacée': 'Herbacée', 'Racine': 'Racine', 'Couvre-sol': 'Couvre-sol' };
  const prLb = pr => !pr ? (sp.b ? 'Annuelle' : 'Plante') : pr.length >= 3 ? 'Petite plante' : pr.map(x => LB[x]).join(' ou ');
  const filled = sp.cells.filter(i => S.grid[i] && !S.grid[i].treille && P[S.grid[i].pid]), nFree = sp.cells.filter(i => !S.grid[i] && !(S.pq || []).some(q => q.i === i)).length;
  const have = new Set(filled.map(i => P[S.grid[i].pid].strate)), mine = [];
  const hasAny = sp.cells.some(i => S.grid[i]) || (S.pq || []).some(q => sp.cells.includes(q.i));
  const actsH = '<div class="acts" style="margin:8px 0">' + (sp.t === 'hedge' ? '<button type="button" class="btn sm" data-act="hedge-orient" data-sp="' + sp.id + '">' + (sp.b ? 'Tourner la butte' : 'Tourner la haie') + '</button> ' : '') + (ui.spotDel === sp.id ? '<span class="note-p">Tu perds ' + (hasAny ? 'toutes les plantes de ' : '') + 'cet emplacement. Sûr ?</span> <button type="button" class="btn sm danger" data-act="spot-del" data-sp="' + sp.id + '">Oui, supprimer</button> <button type="button" class="btn sm" data-act="spot-del-ask" data-sp="0">Non</button>' : '<button type="button" class="btn sm" data-act="spot-del-ask" data-sp="' + sp.id + '">Supprimer ' + (sp.t === 'hedge' ? 'la haie' : sp.t === 'single' ? 'la plante' : 'la guilde') + (hasAny ? ' et ses plantes' : '') + '</button>') + '</div>';
  // plantothèque de la guilde : les cartes de ses plantes, avec leur état
  let h = '<p class="note-p">' + filled.length + '/' + sp.cells.length + ' plantes' + (sp.t === 'guild' ? ' · ' + have.size + ' strate' + (have.size > 1 ? 's' : '') + ' présente' + (have.size > 1 ? 's' : '') : '') + '.' + (nFree ? '' : ' Tout est planté.') + '</p>' + actsH + '@@ADD@@<h3 class="gh">Plantées dans cet emplacement</h3><div class="gcards">';
  sp.cells.forEach((i, k) => {
    const c = S.grid[i], q = (S.pq || []).find(o => o.i === i);
    if (c && c.treille) { h += '<div class="gslot"><b>' + ((FURN_INFO[c.furn || 'treille'] || {}).n || 'Meuble') + '</b><span>Aménagement</span></div>'; return; }
    if (c && P[c.pid]) { const ph = G.phase(c); h += '<div class="gone">' + cardHtml(P[c.pid], {}) + '<p class="gst">' + (c.ready ? 'Prête à récolter' : ph.stage === 'graine' ? 'Graine en terre' : 'Croissance ' + Math.round(ph.prog * 100) + ' %') + ' · eau ' + Math.round(c.water) + ' %</p>' + (amenTags(c).length ? '<p class="gst gam">' + amenTags(c).map(x => '<span class="amtag">' + x + '</span>').join('') + '</p>' : '') + '</div>'; return; }
    if (q) { h += '<div class="gslot on"><b>' + P[q.pid].name + '</b><span>Plantation en cours…</span></div>'; return; }
    h += '<div class="gslot"><b>Libre</b><span>' + prLb(sl[k][2]) + '</span></div>';
  });
  h += '</div>';
  const fx = G.spotFx(S, sp.cells[0]); h += '<p class="note-p">' + (sp.t === 'single' ? 'Plante isolée : elle occupe environ 11 m² pour une seule plante, croît ' + Math.abs(Math.round((fx.g - 1) * 100)) + ' % moins vite, demande plus d’arrosage et craint davantage le gel, la chaleur et les tempêtes. Une guilde fait mieux sur moins de place.' : (sp.t === 'hedge' ? 'Haie' : 'Guilde') + ' : pousse ×' + fx.g.toFixed(1).replace('.', ',') + ' (' + (fx.g >= 1 ? '+' : '') + Math.round((fx.g - 1) * 100) + ' %), résistance aux aléas ' + (fx.r >= 0 ? '+' : '') + Math.round(fx.r * 100) + ' %' + (sp.t === 'guild' ? ' (plus la guilde est complète et variée, plus c’est fort).' + (fx.hb ? ' Bordée par une haie : protégée du vent et du gel.' : ' Une haie plantée le long de son bord la protégerait du vent et la relierait au corridor.') : sp.t === 'hedge' && !sp.b ? '. Elle relie les guildes qu’elle touche au corridor vers Mabu dès que 4 de ses 6 arbustes sont plantés.' + (sp.hs === 0 ? ' Plantée hors saison : reprise plus lente les premiers mois.' : '') : '.')) + '</p>';
  const need = new Set(), miss = []; sp.cells.forEach((i, k) => { if (!S.grid[i] && !(S.pq || []).some(q => q.i === i) && sl[k][2]) { sl[k][2].forEach(s => need.add(s)); miss.push(prLb(sl[k][2]).toLowerCase()); } });
  const mc = {}; miss.forEach(x => { mc[x] = (mc[x] || 0) + 1; });
  if (sp.t === 'guild' && miss.length) h += '<p class="note-p">Il manque : <b>' + Object.keys(mc).map(x => (mc[x] > 1 ? mc[x] + ' ' : '') + x + (mc[x] > 1 ? 's' : '')).join(', ') + '</b>.</p>';
  const ids = Object.keys(S.cards || {}).map(Number).filter(x => P[x] && S.cards[x] > 0);
  const ck = {}; ids.forEach(id => { const ci = spotPickSlot(sp, P[id]); ck[id] = ci === undefined ? { ok: false, msg: 'Pas d’emplacement libre pour cette strate (' + P[id].strate.toLowerCase() + ').' } : G.plantCheck(S, ci, id); });
  ids.sort((a, b) => (ck[b].ok - ck[a].ok) || (need.has(P[b].strate) - need.has(P[a].strate)) || P[a].name.localeCompare(P[b].name));
  { const am = []; filled.forEach(i => { amenTags(S.grid[i]).forEach(x => am.push(x + ' · ' + P[S.grid[i].pid].name)); }); sp.cells.forEach(i => { const c = S.grid[i]; if (c && c.treille) am.push((FURN_INFO[c.furn || 'treille'] || {}).n || 'Aménagement'); });
    h += '<p class="note-p">Soin du jour : une plante arrosée aujourd’hui pousse 25 % plus vite cette nuit.</p>' + '<h3 class="gh">Aménagements</h3>' + (am.length ? '<ul class="amlist">' + am.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '<p class="note-p">Aucun pour l’instant. Pose un nichoir sur un arbre, une oya près d’une plante, du paillage… depuis ton matériel.</p>'); }
  let addH = ''; if (nFree) addH += '<h3 class="gh">Plantes à planter ici</h3>' + (ids.length ? '<div class="gcards">' + ids.map(id => '<div class="cpick' + (ck[id].ok ? '' : ' off') + (need.has(P[id].strate) ? ' want' : '') + '" title="' + (ck[id].ok ? '' : ck[id].msg.replace(/"/g, '')) + '" role="button" tabindex="0" data-act="spot-plant" data-pid="' + id + '" data-sp="' + sp.id + '">' + cardHtml(P[id], { count: S.cards[id] }) + '</div>').join('') + '</div><p class="note-p">Touche une carte de ta réserve : elle est plantée à l’emplacement de sa strate. Cerclées de vert : elles comblent une strate manquante. Grisées : pas plantables maintenant (touche-les pour savoir pourquoi).</p>' : '<p class="note-p">Tu n’as aucune carte en réserve : ouvre un booster pour en gagner.</p>');
  h = h.replace('@@ADD@@', addH); modal(nm + ' · ' + filled.length + '/' + sp.cells.length, h, true);
}
function pubBlock() {
  const p = S.pub || {}, on = !!(CLOUD.sess);
  let h = '<h3 class="gh">Classement des jardins</h3>';
  if (!on) return h + '<p class="note-p">Connecte-toi (Menu → Compte) pour publier ton jardin et apparaître au classement.</p><button class="btn" data-act="lb" data-k="total">Voir le classement</button>';
  h += '<p class="note-p">' + (p.on ? 'Ton jardin est <b>public</b> sous le pseudo <b>' + esc(p.pseudo) + '</b> : les autres joueurs voient tes scores.' : 'Ton jardin est privé. Publie-le pour apparaître au classement mondial (seuls ton pseudo et tes scores sont visibles).') + '</p>';
  if (p.err) h += '<p class="note-p" style="color:#b3402a">' + esc(p.err.indexOf('duplicate') >= 0 || p.err.indexOf('gardens_pseudo_key') >= 0 ? 'Ce pseudo est déjà pris.' : p.err) + '</p>';
  h += '<p><input id="pubpseudo" maxlength="20" placeholder="Pseudo (3 à 20 lettres)" value="' + esc(p.pseudo || '') + '" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px;width:60%"> ';
  h += p.on ? '<button class="btn" data-act="pub-set" data-on="0">Retirer</button> <button class="btn" data-act="pub-set" data-on="1">Mettre à jour</button>' : '<button class="btn" data-act="pub-set" data-on="1">Publier mon jardin</button>';
  return h + '</p><button class="btn" data-act="lb" data-k="total">Voir le classement</button>';
}
async function openLeaderboard(k) {
  k = k || 'total'; modal('Classement des jardins', '<p class="note-p">Chargement…</p>', true);
  let rows = [], err = '';
  try { rows = await cloudFetch('/rest/v1/rpc/jv_leaderboard', { method: 'POST', auth: false, body: { kind: k, lim: 50 } }) || []; } catch (e) { err = 'Classement indisponible pour le moment.'; }
  const tabs = [['total', 'Général'], ['bio', 'Biodiversité'], ['rec', 'Récolte'], ['esth', 'Esthétique']].map(t => '<button class="btn' + (t[0] === k ? ' on' : '') + '" data-act="lb" data-k="' + t[0] + '">' + t[1] + '</button>').join(' ');
  const me = S.pub && S.pub.on ? S.pub.pseudo : null;
  const body = err ? '<p class="note-p">' + err + '</p>' : rows.length ? '<table class="lbt"><tr><th>#</th><th>Jardinier (touche pour visiter)</th><th>Général</th><th>Bio</th><th>Récolte</th><th>Esth.</th></tr>' + rows.map(r => '<tr data-act="visit" data-p="' + esc(r.pseudo) + '" role="button" tabindex="0" style="cursor:pointer"' + (me && r.pseudo === me ? ' class="me"' : '') + '><td>' + r.rank + '</td><td>' + esc(r.pseudo) + '</td><td><b>' + r.total + '</b></td><td>' + r.bio + '</td><td>' + r.rec + '</td><td>' + r.esth + '</td></tr>').join('') + '</table>' : '<p class="note-p">Personne n’a encore publié son jardin. Sois le premier !</p>';
  modal('Classement des jardins', '<p>' + tabs + '</p>' + body, true);
}
async function visitGarden(pseudo) {
  toast('Chargement du jardin…');
  let row = null;
  try { const j = await cloudFetch('/rest/v1/jv_gardens?select=pseudo,total,bio,rec,esth,snapshot&is_public=eq.true&pseudo=eq.' + encodeURIComponent(pseudo), { auth: false }); row = j && j[0]; } catch (e) {}
  if (!row || !row.snapshot || !row.snapshot.grid) { toast('Ce jardin n’est pas disponible pour la visite.'); return; }
  enterVisit(row);
}
function enterVisit(row) {
  const sn = row.snapshot, V = G.newGame(); V.day = sn.day || 0; V.size = sn.size || 0; V.spots = (sn.spots || []).map(o => Object.assign({}, o)); V.tuto = { done: true }; V.fauna = {}; (sn.fauna || []).forEach(id => { V.fauna[id] = 1; });
  V.grid = sn.grid.map(c => { if (!c) return null; if (c.treille) return { treille: true, furn: c.furn }; if (!P[c.pid]) return null; const k = { pid: c.pid, g: c.g || 0, water: 80, health: c.health || 100, stress: 0, mulch: !!c.mulch, nichoir: !!c.nichoir, compostUntil: -1, lastPick: -9999, born: 0, ready: false, stage: 'graine' }; k.stage = G.phase(k).stage; return k; });
  if (!VIS) VIS = { mine: S, ui };
  S = V; ui = { sel: -1, mode: null, confirmDel: false, tool: 'select', delPending: -1 }; document.body.classList.add('visiting'); $('layer').innerHTML = '';
  let bar = $('visitbar'); if (!bar) { bar = document.createElement('div'); bar.id = 'visitbar'; document.body.appendChild(bar); }
  bar.innerHTML = '<span>Tu visites le jardin de <b>' + esc(row.pseudo) + '</b> · ★ ' + row.total + ' (bio ' + row.bio + ' · récolte ' + row.rec + ' · esth. ' + row.esth + ')</span><button class="btn" data-act="visit-back">Retour à mon jardin</button>';
  render();
}
function endVisit() {
  if (!VIS) return; S = VIS.mine; ui = VIS.ui; VIS = null; document.body.classList.remove('visiting'); const bar = $('visitbar'); if (bar) bar.remove(); $('layer').innerHTML = ''; render();
}
function openScores() {
  const sc = G.scores(S), bar = (n, v, d) => '<div class="scrow"><div class="row"><b>' + n + '</b><strong>' + v + ' / 100</strong></div><div class="bar"><i style="width:' + v + '%"></i></div><p class="note-p">' + d + '</p></div>';
  modal('Mon jardin ★ ' + sc.total + ' / 100',
    bar('Biodiversité', sc.bio, 'Variété des espèces, strates, habitats et animaux découverts (' + Object.keys(S.fauna || {}).length + ' / ' + G.FAUNA.length + ').') +
    bar('Récolte', sc.rec, 'Ce que ton jardin a produit sur les 30 derniers jours (' + (sc.kcal30 >= 1000 ? Math.round(sc.kcal30 / 1000) + ' 000' : sc.kcal30) + ' kcal). Le score suit ton activité récente, pas ton ancienneté.') +
    bar('Esthétique', sc.esth, 'Bonheur de la famille (' + sc.parts.joy + ' %), aménagements, fleurs différentes (' + sc.parts.fleurs + '), couleurs, strates et nombre de parcelles.') +
    pubBlock(), true);
}
function openFauna() {
  const seen = S.fauna || {}, n = Object.keys(seen).length;
  let h = '<p class="note-p"><b>' + n + ' / ' + G.FAUNA.length + '</b> visiteurs découverts. Les pollinisateurs augmentent les récoltes, les prédateurs réduisent limaces et maladies. Chaque habitat (mare, hôtel à insectes, bois mort, tas de pierres, prairie fleurie, nichoir) attire de nouveaux animaux.</p><div class="faunalist">';
  G.FAUNA.forEach(a => { h += seen[a.id] ? '<div class="fa on"><b>' + a.n + '</b><span>' + a.d + '</span><em>Vu le ' + dateStr(seen[a.id]) + '</em></div>' : '<div class="fa off"><b>? ? ?</b><span>Indice : ' + a.h + '</span></div>'; });
  modal('Faune du jardin', h + '</div>', true);
}
function closeModal() { $('layer').innerHTML = ''; render(); }
function openBooster() {
  if (!G.boosterReady(S)) { const n = G.boosterIn(S); toast('Ton prochain ' + (isY() ? 'colis' : 'booster') + ' arrive dans ' + n + ' jour' + (n > 1 ? 's' : '') + '.'); return; }
  const pcl = isY() ? (S.parcel || G.parcelArrive(S)) : null;
  const mdl = (title, html) => { if (pcl) { title = 'Un colis de graines'; html = html.replace(/<p>[0-9]+ sachets[^<]*<\/p>/, '<p class="note-p"><b>Une communauté voisine</b> vous écrit :</p><p><i>« ' + esc(pcl.msg) + ' »</i></p>').replace('Ouvrir le sachet', 'Ouvrir le colis'); } modal(title, html); };
  mdl('Booster de la semaine', '<div class="pack"><svg class="foil" width="168" height="214" viewBox="0 0 168 214" aria-hidden="true"><defs><linearGradient id="pk-f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f8f4a"/><stop offset=".5" stop-color="#2f7a3c"/><stop offset="1" stop-color="#1f5a2e"/></linearGradient><linearGradient id="pk-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6d77a"/><stop offset=".5" stop-color="#fff3b8"/><stop offset="1" stop-color="#d9a52e"/></linearGradient><linearGradient id="pk-s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="pk-c"><path d="M24 14h120l-4 188H28z"/></clipPath></defs><path d="M24 24h120l-4 178H28z" fill="url(#pk-f)" stroke="#173f22" stroke-width="2"/><path d="M20 10l6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8v14H20z" fill="url(#pk-g)" stroke="#a8730d" stroke-width="1.4"/><path d="M26 192l6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8v-6H26z" fill="url(#pk-g)" stroke="#a8730d" stroke-width="1.4" transform="translate(-2 8)"/><rect x="38" y="38" width="92" height="124" rx="12" fill="none" stroke="url(#pk-g)" stroke-width="2.6"/><g transform="translate(84 92)"><circle r="34" fill="#173f22" opacity=".55"/><path d="M0 28V6" stroke="#f6d77a" stroke-width="3" stroke-linecap="round"/><path d="M0 6L-26-4A28 28 0 0 1 -1-24L0-18L1-24A28 28 0 0 1 26-4Z" fill="url(#pk-g)" stroke="#a8730d" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 6L-18-12M0 6L-8-20M0 6L8-20M0 6L18-12" stroke="#fff7c8" stroke-width="1.2" stroke-linecap="round"/></g><text x="84" y="146" text-anchor="middle" font-family="var(--font-d)" font-weight="800" font-size="15" fill="#fff3b8" letter-spacing="1.5">SEED KEEPERS</text><text x="84" y="161" text-anchor="middle" font-family="var(--font-d)" font-weight="700" font-size="9" fill="#e8dca0" letter-spacing="2">GRAINES DE VIE</text><g clip-path="url(#pk-c)"><rect class="sheen" x="-60" y="0" width="60" height="214" fill="url(#pk-s)" transform="skewX(-18)"/></g></svg><p>' + G.BOOSTER_SIZE + ' sachets, surtout de saison : graines, noyaux et plants. Les plantes de la saison en cours sont plus fréquentes.</p><button type="button" class="btn primary" data-act="rip">Ouvrir le sachet</button></div>');
}
function ripBooster() {
  const cards = isY() ? G.parcelOpen(S) : G.openBooster(S); if (!cards) return; save(); SON.play('colis');
  const body = '<p class="note-p" style="margin-bottom:8px">' + (ftueOn() ? 'Touche les cartes pour les retourner : ce sont tes premières plantes.' : 'Touche une carte pour la retourner. Elles sont déjà dans ta réserve. Tu gagnes aussi 1 ginkgo.') + '</p><div class="deal' + (ftueOn() ? ' ftdeal' : '') + '">' + cards.map((c, k) => '<button type="button" class="flipper" data-act="flip" aria-label="Carte ' + (k + 1) + '"><div class="in"><div class="face back"><div class="bk">' + GK(58) + '<b>SEED<br>KEEPERS</b></div></div><div class="face front">' + (c.t === 'plant' ? cardHtml(P[c.pid], {}) : matCard(c.k, c.q)) + '</div></div></button>').join('') + '</div><div class="acts" style="justify-content:flex-end"><button type="button" class="btn" data-act="flipall">Tout retourner</button><button type="button" class="btn primary" data-act="close">' + (ftueOn() ? 'Les planter' : 'Terminé') + '</button></div>';
  modal(ftueOn() ? 'Tes premières plantes' : 'Tes cartes du jour', body, true);
}

function cookAnim(r, pids) {
  let rm = false; try { rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {} if (rm || window.__JV_INSTANT) { openKitchen(r); return; }
  const SC = { Arbre: '#d9533a', Arbuste: '#7a4fc9', Herbacée: '#6aa84f', Racine: '#e8832a', Grimpante: '#b8c93a', 'Couvre-sol': '#d9529e', Champignon: '#c9b28a' }, col = id => id === 'honey' ? '#e0a21a' : id === 'eggs' ? '#f3e7cf' : id === 'fleurs' ? '#e86fa0' : (SC[(P[id] || {}).strate] || '#8bc34a');
  const ing = pids.slice(0, 5).map((id, k) => '<circle class="ck-ing" style="animation-delay:' + (k * .18) + 's" cx="' + (52 + k * 28) + '" cy="104" r="10" fill="' + col(id) + '"/>').join('');
  const sl = pids.slice(0, 5).map((id, k) => '<ellipse class="ck-sl" style="animation-delay:' + (.5 + k * .22) + 's;--dx:' + (k % 2 ? 22 : -18) + 'px" cx="' + (52 + k * 28) + '" cy="110" rx="5" ry="3" fill="' + col(id) + '"/>').join('');
  const food = pids.slice(0, 5).map((id, k) => '<circle cx="' + (150 + (k % 3) * 9 - 9) + '" cy="' + (166 + (k > 2 ? 4 : -2)) + '" r="6" fill="' + col(id) + '"/>').join('');
  const svg = '<svg viewBox="0 0 320 210" class="ck-svg" role="img" aria-label="Le repas se prépare"><rect x="0" y="136" width="320" height="74" rx="10" fill="#d7bf9a"/><rect x="0" y="136" width="320" height="8" fill="#c4a67a"/>'
    + '<rect x="30" y="112" width="150" height="16" rx="4" fill="#b98a4c"/>' + ing + sl
    + '<g class="ck-knife"><rect x="64" y="64" width="9" height="30" rx="2" fill="#6b4a2c"/><path d="M64 92h46l-6 12H64z" fill="#cfd6dc" stroke="#9aa3ab" stroke-width="1.2"/></g>'
    + '<g transform="translate(232 98)"><ellipse cx="0" cy="34" rx="36" ry="9" fill="#00000018"/><rect x="-32" y="0" width="64" height="34" rx="8" fill="#5a6a78"/><rect x="-38" y="6" width="8" height="5" rx="2" fill="#4a5a68"/><rect x="30" y="6" width="8" height="5" rx="2" fill="#4a5a68"/><g class="ck-lid"><ellipse cx="0" cy="0" rx="34" ry="6" fill="#7a8a98"/><circle cx="0" cy="-6" r="4" fill="#4a5a68"/></g>'
    + [-14, 0, 14].map((x, k) => '<path class="ck-steam" style="animation-delay:' + (k * .35) + 's" d="M' + x + ' -10c-6 -8 6 -14 0 -24" fill="none" stroke="#b8c2cc" stroke-width="3" stroke-linecap="round"/>').join('') + '</g>'
    + '<g class="ck-plate"><ellipse cx="150" cy="172" rx="38" ry="11" fill="#fff" stroke="#d8d2c4" stroke-width="2"/><ellipse cx="150" cy="172" rx="26" ry="7" fill="#f4efe6"/>' + food + '<path d="M118 150v26M114 150v10M122 150v10" stroke="#9aa3ab" stroke-width="2.2" stroke-linecap="round" fill="none" transform="translate(-14 0)"/><path d="M186 150v26" stroke="#9aa3ab" stroke-width="3" stroke-linecap="round" transform="translate(16 0)"/></g></svg>';
  window.__ckR = r; modal('En cuisine', '<div class="ck"><div class="ck-in">' + svg + '</div><p class="note-p" style="text-align:center">Le repas se prépare…</p><div class="acts" style="justify-content:center"><button type="button" class="btn sm" data-act="kskip">Passer</button></div></div>');
  const done = () => { if ($('layer') && $('layer').querySelector('.ck')) openKitchen(r); }; window.__ckT = setTimeout(done, window.__ckMs || 2800);
}

/* ---------- activités du jour : observation, détente, esthétique ---------- */
const AN = { chevreuil: '🦌', sanglier: '🐗', renard: '🦊', belette: '🦦', herisson: '🦔', chouette: '🦉', chauve: '🦇', oiseaux: '🐦', mesange: '🐦', grenouille: '🐸', lezard: '🦎', orvet: '🐍', crapaud: '🐸', salamandre: '🦎', abeille: '🐝', bourdon: '🐝', solitaire: '🐝', papillon: '🦋', syrphe: '🪰', coccinelle: '🐞', carabe: '🪲', libellule: '🪰' };
const anEmoji = id => AN[id] || '🐾';
const SPR = /*__SPR__*/{};
const ANS = { oiseaux: 'mesange', solitaire: 'abeille', bourdon: 'bourdon', syrphe: 'syrphe', carabe: 'carabe', libellule: 'libellule', crapaud: 'crapaud', orvet: 'orvet', salamandre: 'salamandre', vers: 'vers' };
const sprKey = id => SPR[ANS[id] || id] ? (ANS[id] || id) : (SPR[id] ? id : null);
const anArt = (id, cls) => { const k = sprKey(id); return k ? '<img class="an-img ' + (cls || '') + '" src="' + SPR[k] + '" alt="' + FNAME(id) + '" draggable="false">' : '<span class="an-em">' + anEmoji(id) + '</span>'; };
const itArt = (k, cls) => SPR['i_' + k] ? '<img class="it-img ' + (cls || '') + '" src="' + SPR['i_' + k] + '" alt="" draggable="false">' : '';
const FNAME = id => { const f = G.FAUNA.find(x => x.id === id); return f ? f.n : id; };
const stars = q => { const n = q > .85 ? 3 : q > .55 ? 2 : 1; return '★'.repeat(n) + '☆'.repeat(3 - n); };
function actDone(id, out, msg) {
  const r = G.finishAct(S, id, out.q, out.data); if (!r.ok) { closeLayer(); return; } save(); render();
  toast((msg || 'Bien joué !') + (r.g ? ' +' + r.g + ' ginkgo.' : ''));
  return r;
}
function closeLayer() { const l = $('layer'); if (l) l.innerHTML = ''; }
function layerAlive(cls) { const l = $('layer'); return !!(l && l.querySelector(cls)); }
function openAct(id) {
  if (TRIP[id] && !openAct.now) { const ok = queueTrip(id, () => { openAct.now = true; try { openAct(id); } finally { openAct.now = false; } }); if (ok && charsLive && walk.N && walk.N.y0) toast('Le jardinier ' + TRIP[id].msg + '.'); return; }
  if (id === 'photo') return actPhoto();
  if (id === 'affut') return actAffut();
  if (id === 'trapset') return trapChoose();
  if (id === 'trap') return actTrap();
  if (id === 'feeder') return actFeeder();
  if (id === 'ronde') return actRonde();
  if (id === 'bouquet') return actBouquet();
  if (id === 'tisane') return actTisane();
  if (id === 'detente') return actDetente();
  if (id === 'bois') { const r = actDone('bois', { q: 1 }, 'Un bon tas de bois mort : +3 paillage.'); try { V3D.fx && V3D.fx('mulch'); } catch (e) {} return r; }
  if (id === 'champignons') { const r = actDone('champignons', { q: .3 + Math.random() * .7 }, 'Tu reviens de la forêt avec un panier de champignons.'); if (r && r.name) toast('Cueillette : ' + r.n + ' poignée' + (r.n > 1 ? 's' : '') + ' de ' + r.name + '.' + (r.g ? ' +' + r.g + ' ginkgo.' : '')); return r; }
  if (id === 'sauvages') { const r = actDone('sauvages', { q: .3 + Math.random() * .7 }, 'Tu reviens de la forêt avec un panier de plantes sauvages.'); if (r && r.names) toast('Cueillette : ' + r.names.join(', ') + '.' + (r.seeds && r.seeds.length ? ' Tu ramasses aussi des graines : ' + r.seeds.join(', ') + '.' : '') + (r.g ? ' +' + r.g + ' ginkgo' + (r.g > 1 ? 's' : '') + '.' : '')); return r; }
  if (id === 'glanage') { const r = actDone('glanage', { q: .5 + Math.random() * .5 }, 'Tu glanes quelques fruits d’hiver.'); if (r && r.seed) toast('Tu gardes un noyau de ' + r.seed.toLowerCase() + ' pour la nursery.'); return r; }
}
function polaroid(id, q, rare, label, night) { return '<div class="pol' + (night ? ' pol-n' : '') + '"><div class="pol-img">' + anArt(id) + (rare ? '<i class="pol-rare">Rare</i>' : '') + '</div><b>' + FNAME(id) + '</b><span>' + stars(q) + (label ? ' · ' + label : '') + '</span></div>'; }
/* 1. appareil photo */
function actPhoto() {
  const v = S.wild; if (!v) { toast('Aucun animal à photographier pour l’instant.'); return; }
  modal('Appareil photo', '<div class="ph"><p class="note-p" style="text-align:center">Un ' + FNAME(v.k).toLowerCase() + ' passe dans le jardin. Déclenche quand il est au centre du viseur.</p><div class="ph-frame" id="phf"><div class="ph-bush"></div><div class="ph-an" id="pha">' + anArt(v.k) + '</div><div class="ph-cross"><i></i><b></b></div><div class="ph-flash" id="phfl"></div></div><div class="acts" style="justify-content:center"><button type="button" class="btn" id="phgo">📷 Déclencher</button></div><div id="phres"></div></div>');
  const an = $('pha'), fr = $('phf'); let t0 = performance.now(), off = 0, live = true, speed = 1.3 + Math.random() * .6;
  const step = ts => { if (!live || !an.isConnected) return; const t = (ts - t0) / 1000; off = Math.sin(t * speed) * .42 + Math.sin(t * speed * 2.3) * .08; an.style.left = (50 + off * 100) + '%'; an.style.transform = 'translate(-50%,' + (Math.sin(t * 6) * 3) + 'px) scaleX(' + (Math.cos(t * speed) > 0 ? 1 : -1) + ')'; requestAnimationFrame(step); };
  requestAnimationFrame(step);
  $('phgo').onclick = () => { if (!live) return; live = false; const q = Math.max(.2, 1 - Math.abs(off) / .38); $('phfl').classList.add('on'); $('phgo').disabled = true;
    setTimeout(() => { const rare = q > .85; $('phres').innerHTML = polaroid(v.k, q, rare, q > .85 ? 'Cliché parfait' : q > .55 ? 'Belle photo' : 'Un peu flou') + '<div class="acts" style="justify-content:center"><button type="button" class="btn" id="phok">Ranger dans l’album</button></div>'; $('phok').onclick = () => { actDone('photo', { q }, 'Photo rangée dans l’album.'); closeLayer(); }; }, 420); };
}
/* 2. affût */
function actAffut() {
  modal('Affût', '<div class="af"><div class="af-sc" id="afs"><div class="af-moon"></div><div class="af-eyes" id="afe">👀</div></div><p class="note-p" id="aft" style="text-align:center">Maintiens le bouton sans bouger pendant 4 secondes. Un animal discret s’approche peut-être.</p><div class="af-bar"><i id="afb"></i></div><div class="acts" style="justify-content:center"><button type="button" class="btn" id="afgo">Rester immobile (maintenir)</button></div></div>');
  let t0 = 0, raf = 0; const go = $('afgo'), bar = $('afb'), tx = $('aft');
  const end = ok => { cancelAnimationFrame(raf); t0 = 0; if (!ok) { bar.style.width = '0'; tx.textContent = 'Trop tôt : l’animal s’est méfié. Réessaie, sans bouger.'; return; } go.disabled = true; $('afe').classList.add('on'); const k = ['chouette', 'herisson', 'belette', 'renard', 'chauve'][Math.floor(Math.random() * 5)]; $('afe').innerHTML = anArt(k); tx.innerHTML = '<b>Observation rare !</b> Tu as vu un animal discret du jardin. Il est noté dans ton album.'; const f = actDone('affut', { q: 1 }, 'Observation rare notée.'); if (f && f.k) { $('afe').innerHTML = anArt(f.k); tx.innerHTML = '<b>' + FNAME(f.k) + ' observé !</b> Noté dans ton album.'; } };
  const loop = ts => { if (!t0 || !go.isConnected) return; const p = Math.min(1, (ts - t0) / 4000); bar.style.width = p * 100 + '%'; if (p >= 1) { end(true); return; } raf = requestAnimationFrame(loop); };
  const down = e => { e.preventDefault(); if (go.disabled) return; t0 = performance.now(); tx.textContent = 'Chut… ne bouge pas.'; raf = requestAnimationFrame(loop); };
  const up = () => { if (t0 && !go.disabled) end(false); };
  go.addEventListener('pointerdown', down); go.addEventListener('pointerup', up); go.addEventListener('pointerleave', up); go.addEventListener('pointercancel', up);
}
/* Veilleurs : en mode peuples, Yuna va elle-même à la mangeoire ou au piège photo ; l’effet s’applique à la fin de sa course. Renvoie true si elle s’en charge. */
/* semer le ginkgo fondateur : en mode peuples, Zuri (Semeurs) marche jusqu’à l’emplacement et le plante elle-même */
function sowGinkgoUI() {
  const fin = () => { if (G.sowGinkgo(S)) { SON.play('planter'); toast('Noyau fondateur planté : le ginkgo commence à pousser.'); save(); } render(); };
  if (sowGinkgoUI.busy) return true;
  const sp = window.V3D && V3D.gkSpot && V3D.gkSpot(), eta = S.yali && sp && V3D.on && V3D.errand ? V3D.errand('semeurs', [sp], 'plant') : 0;
  if (!eta) { fin(); return true; }
  sowGinkgoUI.busy = true; toast(G.leadName(S, 'Zuri') + ' part planter le ginkgo.');
  setTimeout(() => { sowGinkgoUI.busy = false; try { fin(); } catch (e) {} }, Math.round(eta * 1000));
  return true;
}
function yunaGo(i, fn) {
  if (!(S.yali && window.V3D && V3D.on && V3D.errand) || i == null || i < 0 || yunaGo.busy) return false;
  const eta = V3D.errand('veilleurs', [i], 'watch'); if (!eta) return false;
  yunaGo.busy = true; toast(G.leadName(S, 'Yuna') + ' y va.');
  setTimeout(() => { yunaGo.busy = false; try { fn(); } catch (e) {} }, Math.round(eta * 1000));
  return true;
}
/* 3. piège photo */
function sceneModal(title, inner, txt, ms, done) {
  modal(title, '<div class="ck"><div class="ck-in">' + inner + '</div><p class="note-p" style="text-align:center">' + txt + '</p></div>');
  setTimeout(() => { if (layerAlive('.ck')) done(); }, ms);
}
function trapChoose() {
  const sp = G.trapSpots(S); if (!sp.length) { actTrapSet(null); return; }
  const h = '<p class="note-p">Sur quelle guilde veux-tu sangler le piège photo ? Une guilde bien fournie attire plus de monde, mais tu peux guetter un coin précis.</p><div class="kit">' + sp.map(o => '<div class="ing"><span><b>' + (o.guild ? 'Guilde du ' : 'Arbre : ') + esc(o.name.toLowerCase()) + '</b> <span class="k">· ' + (o.guild ? o.species + ' espèces autour' : o.near + ' voisine' + (o.near > 1 ? 's' : '')) + '</span></span><button type="button" class="btn sm primary" data-act="trap-at" data-i="' + o.i + '">Poser ici</button></div>').join('') + '</div><div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm" data-act="trap-at" data-i="">Laisser Guildéon choisir</button></div>';
  modal('Où poser le piège photo ?', h);
}
function actTrapSet(sel) {
  const ti = sel != null && sel !== '' && S.grid[sel] ? +sel : G.trapTree(S), pl = ti != null && S.grid[ti] ? P[S.grid[ti].pid] : null, nm = pl ? pl.name.toLowerCase() : 'un tronc';
  if (yunaGo(ti, () => actDone('trapset', { q: 1, data: { i: ti } }, 'Piège photo posé sur ' + nm + '. Résultat demain !'))) return;
  const html = '<div class="tp-sc"><div class="tp-sky"></div><div class="tp-hills"></div><svg class="tp-trunk" viewBox="0 0 120 220" aria-hidden="true"><path d="M38 220C44 170 42 110 46 40h30c4 70 2 130 8 180z" fill="#6b4a2f"/><path d="M50 220c2-60 0-120 2-180M62 220c1-70 0-130 1-180M72 220c0-60 0-120-1-180" stroke="#4d3320" stroke-width="3" fill="none" opacity=".55"/><path d="M20 220c18-12 28-14 30-20M100 220c-18-12-26-14-28-20" stroke="#6b4a2f" stroke-width="10" fill="none" stroke-linecap="round"/><ellipse cx="60" cy="34" rx="70" ry="26" fill="#4f8a3f"/><ellipse cx="30" cy="44" rx="40" ry="20" fill="#5fa04a"/></svg><div class="tp-cam">' + (SPR.piege ? '<img src="' + SPR.piege + '" alt="Piège photo" draggable="false">' : '📷') + '<i class="tp-led2"></i></div><div class="tp-ray"></div></div>';
  sceneModal('Piège photo', html, 'Tu sanglés l’appareil sur ' + (pl ? 'le tronc de « ' + nm + ' »' : 'un tronc') + ', à hauteur de museau, bien caché. Reviens demain voir qui est passé.', 2800, () => { actDone('trapset', { q: 1, data: { i: ti } }, 'Piège photo posé sur ' + nm + '. Résultat demain !'); closeLayer(); });
}
function actTrap() {
  if (!actTrap.now && yunaGo(S.trap && S.trap.i, () => { actTrap.now = true; try { actTrap(); } finally { actTrap.now = false; } })) return;
  const r = G.finishAct(S, 'trap', 1); if (!r.ok) return; save(); render();
  const items = (r.ks || []).map((k, i) => polaroid(k, .45 + (i * .22) % .5, i === 0 && S.album[k] && S.album[k].rare, 'Vision nocturne', true)).join('');
  modal('Piège photo', '<p class="note-p" style="text-align:center">Voici qui est passé cette nuit :</p><div class="pols">' + items + '</div><div class="acts" style="justify-content:center"><button type="button" class="btn" data-act="close">Ranger dans l’album</button></div>' + (r.g ? '<p class="note-p" style="text-align:center">+' + r.g + ' ginkgo</p>' : ''));
}
/* 4. mangeoire */
function actFeeder() {
  const fi = S.grid.findIndex(c => c && c.furn === 'mangeoire'); if (yunaGo(fi, () => actDone('feeder', { q: 1 }, 'Mangeoire remplie pour 3 jours.'))) return;
  const svg = '<svg viewBox="0 0 320 200" class="ck-svg"><rect width="320" height="200" rx="12" fill="#d6ebf6"/><path d="M0 160Q80 140 160 160T320 150V200H0z" fill="#8fbb62"/><rect x="156" y="90" width="8" height="74" fill="#7a5a3a"/><rect x="120" y="84" width="80" height="9" rx="3" fill="#b98a4c"/><path d="M126 84V58h68v26" fill="#d9b88a" stroke="#8a6240" stroke-width="3"/><path d="M112 60l48-30 48 30z" fill="#b5503c"/><g class="fd-seeds">' + [0, 1, 2, 3, 4, 5].map(i => '<circle cx="' + (140 + i * 8) + '" cy="40" r="3" fill="#d8b24a" style="animation-delay:' + i * .15 + 's"/>').join('') + '</g><text class="fd-b1" x="100" y="150" font-size="28">🐦</text><text class="fd-b2" x="210" y="150" font-size="24">🐤</text></svg>';
  sceneModal('Mangeoire', svg, 'Graines, eau fraîche… les oiseaux ne tardent pas.', 2400, () => { actDone('feeder', { q: 1 }, 'Mangeoire remplie pour 3 jours.'); closeLayer(); });
}
/* 5. ronde du soir */
function actRonde() {
  const N = 9, items = []; const kinds = ['🐌', '🐌', '🐌', '✨', '✨', '🍄', '🦉', '✨', '🪲'];
  for (let i = 0; i < N; i++) items.push({ k: kinds[i], x: 8 + Math.random() * 84, y: 12 + Math.random() * 76, f: false });
  modal('Ronde du soir', '<div class="rd"><p class="note-p" style="text-align:center">Promène la lampe : la lumière est juste au-dessus de ton doigt. Quand un objet est éclairé, touche l’écran pour l’attraper.</p><div class="rd-field" id="rdf" style="--mx:50%;--my:50%">' + items.map((it, i) => '<span class="rd-it" data-i="' + i + '" style="left:' + it.x + '%;top:' + it.y + '%">' + it.k + '</span>').join('') + '<div class="rd-dark"></div></div><div class="rd-sc" id="rds">0 / ' + N + ' trouvés</div><div class="acts" style="justify-content:center"><button type="button" class="btn" id="rdok">Terminer la ronde</button></div></div>');
  const fld = $('rdf'); let found = 0;
  let lp = [0, 0], lr = 90, dn = null;
  const mv = e => { const r = fld.getBoundingClientRect(), off = e.pointerType === 'mouse' ? 0 : 64; lr = Math.max(90, r.width * .22); lp = [e.clientX, e.clientY - off];
    fld.style.setProperty('--mx', ((lp[0] - r.left) / r.width * 100) + '%'); fld.style.setProperty('--my', ((lp[1] - r.top) / r.height * 100) + '%'); fld.style.setProperty('--r', lr + 'px');
    fld.querySelectorAll('.rd-it:not(.got)').forEach(el => { const b = el.getBoundingClientRect(); el.classList.toggle('lit', Math.hypot(b.left + b.width / 2 - lp[0], b.top + b.height / 2 - lp[1]) < lr * .75); }); };
  const catchIt = () => { let best = null, bd = 1e9; fld.querySelectorAll('.rd-it.lit:not(.got)').forEach(el => { const b = el.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - lp[0], b.top + b.height / 2 - lp[1]); if (d < bd) { bd = d; best = el; } }); if (!best) return; best.classList.add('got'); found++; $('rds').textContent = found + ' / ' + N + ' trouvés'; if (found >= N) $('rdok').click(); };
  fld.addEventListener('pointermove', mv); fld.addEventListener('pointerdown', e => { mv(e); dn = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  fld.addEventListener('pointerup', e => { if (dn && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < 14 && Date.now() - dn.t < 700) catchIt(); dn = null; });
  fld.style.setProperty('--r', '70px');
  $('rdok').onclick = () => { const q = Math.min(1, found / (N * .7)); actDone('ronde', { q }, found ? 'Ronde terminée : ' + found + ' trouvailles.' : 'Ronde terminée.'); closeLayer(); };
}
/* 6. bouquet */
function actBouquet() {
  const F = ['🌼', '🌸', '🌺', '🌷', '🌻', '💮', '🌼', '🌸', '🌷', '🌺', '🌻', '💮']; let got = []; 
  modal('Bouquet', '<div class="bq"><p class="note-p" style="text-align:center">Cueille 5 fleurs pour la table de la maison. Varie les couleurs !</p><div class="bq-field" id="bqf">' + F.map((f, i) => '<button type="button" class="bq-fl" data-f="' + f + '" style="left:' + (6 + (i % 6) * 15 + (i % 2) * 3) + '%;top:' + (8 + Math.floor(i / 6) * 44 + (i % 3) * 6) + '%">' + f + '</button>').join('') + '</div><div class="bq-vase" id="bqv"><span id="bqb"></span>🏺</div><div class="acts" style="justify-content:center"><button type="button" class="btn" id="bqok" disabled>Poser sur la table</button></div></div>');
  $('bqf').addEventListener('click', e => { const b = e.target.closest('.bq-fl'); if (!b || b.classList.contains('got') || got.length >= 5) return; b.classList.add('got'); got.push(b.dataset.f); $('bqb').textContent = got.join(''); if (got.length >= 5) $('bqok').disabled = false; });
  $('bqok').onclick = () => { const q = Math.min(1, new Set(got).size / 4); actDone('bouquet', { q }, 'Le bouquet embellit la table.'); closeLayer(); };
}
/* 7. tisane */
function actTisane() {
  const opts = []; if ((S.fleurs || 0) > .015) opts.push({ id: 'fleurs', n: 'Fleurs de la prairie', e: '🌼' }); if ((S.honey || 0) > .02) opts.push({ id: 'honey', n: 'Miel', e: '🍯' });
  G.stockTotals && Object.entries(G.stockTotals(S)).forEach(([id, kg]) => { const p = P[id]; if (p && kg > .02 && (p.strate === 'Couvre-sol' || /menthe|thym|mélisse|sauge|camomille|romarin|verveine|sureau|tilleul/i.test(p.name))) opts.push({ id: +id, n: p.name, e: '🌿' }); });
  if (!opts.length) { toast('Pas encore d’herbes ou de fleurs à infuser.'); return; }
  const sel = new Set();
  modal('Tisane', '<div class="ts"><p class="note-p" style="text-align:center">Compose ta tisane avec jusqu’à 3 ingrédients.</p><div class="ts-ing">' + opts.map(o => '<button type="button" class="pill ts-o" data-id="' + o.id + '">' + o.e + ' ' + o.n + '</button>').join('') + '</div><div class="ts-cup" id="tsc"><svg viewBox="0 0 120 90"><path class="ck-steam" d="M44 24c-6-8 6-14 0-22" fill="none" stroke="#b8c2cc" stroke-width="3" stroke-linecap="round"/><path class="ck-steam" style="animation-delay:.4s" d="M60 24c-6-8 6-14 0-22" fill="none" stroke="#b8c2cc" stroke-width="3" stroke-linecap="round"/><path class="ck-steam" style="animation-delay:.8s" d="M76 24c-6-8 6-14 0-22" fill="none" stroke="#b8c2cc" stroke-width="3" stroke-linecap="round"/><path d="M26 30h68l-6 40q-2 10-14 10H46q-12 0-14-10z" fill="#fff" stroke="#c8c2b4" stroke-width="2.5"/><path d="M30 38h60l-3 22H33z" id="tsl" fill="#e8c36a" opacity=".85"/><path d="M94 40q18 0 14 14t-18 10" fill="none" stroke="#c8c2b4" stroke-width="3"/></svg></div><div class="acts" style="justify-content:center"><button type="button" class="btn" id="tsok" disabled>Infuser</button></div></div>');
  const cols = { fleurs: '#f0a0c0', honey: '#e8a21a' };
  $('layer').querySelector('.ts-ing').addEventListener('click', e => { const b = e.target.closest('.ts-o'); if (!b) return; const id = b.dataset.id; if (sel.has(id)) { sel.delete(id); b.classList.remove('on'); } else if (sel.size < 3) { sel.add(id); b.classList.add('on'); } $('tsok').disabled = !sel.size; const c = [...sel][0]; $('tsl').setAttribute('fill', cols[c] || '#a8c86a'); });
  $('tsok').onclick = () => { $('tsok').disabled = true; const pids = [...sel].map(x => /^\d+$/.test(x) ? +x : x); $('tsc').classList.add('sip'); setTimeout(() => { if (!layerAlive('.ts')) return; actDone('tisane', { q: Math.min(1, pids.length / 3), data: { pids } }, 'Une tisane qui fait du bien.'); closeLayer(); }, 1600); };
}
/* 10. détente */
function actDetente() {
  const bonus = G.hasFurn(S, 'banc') || G.hasFurn(S, 'hamac');
  modal('Un moment au jardin', '<div class="dt"><div class="dt-sc"><div class="dt-sun"></div><div class="dt-ring" id="dtr"></div><div class="dt-txt" id="dtt">Inspire…</div></div><div class="af-bar"><i id="dtb"></i></div><p class="note-p" style="text-align:center">' + (bonus ? 'Assis sur le banc ou dans le hamac, tu observes le jardin. ' : 'Pose-toi un instant. ') + 'Suis la respiration, regarde bouger le jardin.</p><div class="acts" style="justify-content:center"><button type="button" class="btn sm" id="dtok">Terminer</button></div></div>');
  const t0 = performance.now(), D = 24000, tx = $('dtt'), bar = $('dtb'); let last = '';
  const loop = ts => { if (!bar.isConnected) return; const p = Math.min(1, (ts - t0) / D); bar.style.width = p * 100 + '%'; const ph = ((ts - t0) % 8000) / 8000, w = ph < .5 ? 'Inspire…' : 'Expire…'; if (w !== last) { tx.textContent = w; last = w; } if (p >= 1) { $('dtok').click(); return; } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  $('dtok').onclick = () => { const p = Math.min(1, (performance.now() - t0) / D); actDone('detente', { q: Math.max(.3, p) }, p >= 1 ? 'Ton esprit est au calme.' : 'Un petit moment de calme.'); closeLayer(); };
}
/* 9. album */
/* ---------- appareil photo : à tout moment ---------- */
const PHKEY = KEY + '-photos';
function photosLoad() { try { const a = JSON.parse(localStorage.getItem(PHKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function photosSave(a) { try { localStorage.setItem(PHKEY, JSON.stringify(a.slice(-24))); } catch (e) { try { localStorage.setItem(PHKEY, JSON.stringify(a.slice(-8))); } catch (e2) {} } }
let camTimer = 0;
function closeCam() { clearInterval(camTimer); camTimer = 0; const d = $('camOv'); if (d) d.remove(); }
function camRect() { const f = document.querySelector('#camOv .cam-fr'); return f ? f.getBoundingClientRect() : null; }
function camSubject() {
  const r = camRect(); if (!r || !window.V3D || !V3D.screenXZ) return { kind: 'paysage', label: 'Le jardin', q: .5 };
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, hd = Math.hypot(r.width, r.height) / 2;
  const inF = (p, m) => p[0] > r.left + m && p[0] < r.right - m && p[1] > r.top + m && p[1] < r.bottom - m, cent = p => clamp01(1 - Math.hypot(p[0] - cx, p[1] - cy) / hd);
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  const wi = V3D.wildInfo && V3D.wildInfo();
  if (wi && wi.vis && wi.st !== 'gone' && S.wild) { const p = V3D.screenXZ(wi.pos[0], wi.pos[2]); p[1] -= 14; if (inF(p, 10)) { const f = G.FAUNA.find(x => x.id === wi.k); return { kind: 'animal', k: wi.k, label: (f ? f.n : wi.k), q: .45 + .55 * cent(p), emoji: anEmoji(wi.k) }; } }
  let best = null; G.guilds(S).ids.forEach(i => { const p = V3D.screenOf(i); if (inF(p, 24)) { const c = cent(p); if (!best || c > best.c) best = { c }; } });
  if (best) return { kind: 'guilde', label: 'Une guilde', q: .5 + .5 * best.c, emoji: '🌳' };
  if (V3D.gardenerPos) { const g = V3D.gardenerPos(), p = V3D.screenXZ(g[0], g[1]); p[1] -= 18; if (inF(p, 14)) return { kind: 'jardinier', label: 'Le jardinier', q: .5 + .5 * cent(p), emoji: '🧑‍🌾' }; }
  let fl = 0; S.grid.forEach((c, i) => { if (c && c.furn === 'prairie') { const p = V3D.screenOf(i); if (inF(p, 0)) fl++; } });
  if (fl) return { kind: 'fleurs', label: 'Prairie fleurie', q: .55, emoji: '🌼' };
  const m = G.dateOf(S.day).m; return { kind: 'paysage', label: 'Le jardin ' + (m >= 2 && m <= 4 ? 'au printemps' : m >= 5 && m <= 7 ? 'en été' : m >= 8 && m <= 10 ? 'en automne' : 'en hiver'), q: .5, emoji: '🏡' };
}
function camTick() { const h = $('camHint'); if (!h) return; const s = camSubject(); h.className = 'cam-hint' + (s.kind === 'animal' || s.kind === 'guilde' ? ' hit' : ''); h.textContent = s.kind === 'paysage' ? 'Cadre un animal, une guilde, ton jardinier…' : s.emoji + ' ' + s.label + ' dans le cadre'; }
function openCam() {
  if (!(window.V3D && V3D.on && V3D.snap)) { toast('L’appareil photo demande la vue 3D.'); return; }
  if ($('camOv')) { closeCam(); return; }
  const d = document.createElement('div'); d.id = 'camOv';
  d.innerHTML = '<div class="cam-fr"><i></i><i></i><i></i><i></i></div><div class="cam-hint" id="camHint"></div><button type="button" class="cam-x" data-act="cam-close">Fermer</button><button type="button" class="cam-shut" data-act="cam-shot" aria-label="Prendre la photo"></button><button type="button" class="cam-gal" data-act="photos">Photos (' + photosLoad().length + ')</button>';
  document.body.appendChild(d); camTick(); camTimer = setInterval(camTick, 400);
}
function camShot() {
  const r = camRect(), ov = $('camOv'); if (!r || !ov) return; const sub = camSubject(), img = V3D.snap(r.left, r.top, r.width, r.height);
  if (!img) { toast('La photo a échoué, réessaie.'); return; }
  const res = G.shoot(S, sub.kind, sub.k, sub.q), arr = photosLoad(); arr.push({ id: Date.now(), day: S.day, kind: sub.kind, k: sub.k || null, label: sub.label, img, q: Math.round(sub.q * 100) }); photosSave(arr); save(); render();
  ov.classList.remove('flash'); void ov.offsetWidth; ov.classList.add('flash');
  const gain = res.newSp ? 'Nouvelle espèce dans l’album !' : res.first ? 'Première photo de ce genre' : ''; const p = document.createElement('div'); p.className = 'cam-pol'; p.innerHTML = '<img alt="" src="' + img + '"><b>' + esc(sub.label) + '</b>' + (gain || res.g ? '<small>' + gain + (res.g ? ' +' + res.g + ' ginkgo' + (res.g > 1 ? 's' : '') : '') + '</small>' : ''); ov.appendChild(p); setTimeout(() => p.remove(), 2700);
  const b = ov.querySelector('.cam-gal'); if (b) b.textContent = 'Photos (' + arr.length + ')';
}
function openPhotos() {
  closeCam(); const arr = photosLoad().slice().reverse();
  modal('Mes photos', arr.length ? '<p class="note-p">' + arr.length + ' photo' + (arr.length > 1 ? 's' : '') + ' (les 24 dernières sont gardées sur cet appareil). Touche une photo pour l’agrandir ou la télécharger.</p><div class="ph-grid">' + arr.map(p => '<button type="button" class="ph-th" data-act="photo-view" data-id="' + p.id + '"><img alt="" src="' + p.img + '"><b>' + esc(p.label) + '</b><small>' + dateStr(p.day, true) + '</small></button>').join('') + '</div>' : '<p class="note-p">Aucune photo pour l’instant. Touche le petit appareil photo (à droite de la carte) puis cadre un animal, une guilde, ton jardinier ou un joli coin.</p>', true);
}
function openPhoto(id) {
  const p = photosLoad().find(x => String(x.id) === String(id)); if (!p) { openPhotos(); return; }
  modal(p.label, '<div class="ph-big"><img alt="' + esc(p.label) + '" src="' + p.img + '"></div><p class="note-p">' + dateStr(p.day, true) + '</p><div class="acts" style="justify-content:flex-start"><a class="btn sm primary" href="' + p.img + '" download="jardin-vivant-' + p.id + '.jpg">Télécharger</a><button type="button" class="btn sm" data-act="photos">Retour aux photos</button><button type="button" class="btn sm" data-act="photo-del" data-id="' + p.id + '">Supprimer</button></div>');
}
/* ---------- mini-jeux du jour ---------- */
const sImg = (k, cls) => SPR[k] ? '<img class="sp ' + (cls || '') + '" src="' + SPR[k] + '" alt="" draggable="false">' : '';
const sOr = (k, em, cls) => SPR[k] ? sImg(k, cls) : '<span class="em">' + em + '</span>';
const MGI = { memoire: ['i_poire', 'i_pomme', 'i_cerises'], nuisibles: ['i_chenille', 'i_limace', 'i_puceron'], arrosage: ['i_arrosoir', 'i_fraise'], fruits: ['i_cerises', 'i_panier', 'i_pomme'], oiseaux: ['mesange', 'rougegorge', 'chouette'], tri: ['i_trognon', 'i_bouteille', 'i_coquille'] };
const MGC = { memoire: ['#fff3cf', '#f3d98e'], nuisibles: ['#d9efc9', '#9fcf7b'], arrosage: ['#d6eefa', '#a9d8f0'], fruits: ['#e3f3d2', '#b8dc8f'], oiseaux: ['#cfd9ee', '#93a9d3'], tri: ['#e9efd2', '#c4d9a0'] };
const mgIcon = (id, em) => { const ks = MGI[id].filter(k => SPR[k]); if (!ks.length) return '<span class="mg-em">' + em + '</span>'; return '<span class="mg-icn">' + (ks.length >= 3 ? ks.slice(0, 3).map((k, i) => sImg(k, 'i' + i)).join('') : sImg(ks[0], 'i1')) + '</span>'; };
const MGD = {
  memoire: ['🧠', 'Retrouve toutes les paires de plantes en retournant le moins de cartes possible.', '6 ou 7 coups : trois étoiles.'],
  nuisibles: ['🐌', 'Touche limaces, chenilles et pucerons dès qu’ils sortent. Épargne la coccinelle, l’abeille et le papillon !', 'Chaque ami touché te coûte 2 points.'],
  arrosage: ['💧', 'Arrête la jauge dans la zone verte. Cinq plantes à arroser, et la zone rétrécit à chaque fois.', 'Touche « Arroser » au bon moment.'],
  fruits: ['🧺', 'Fais glisser ton doigt pour déplacer le panier et attraper les fruits mûrs. Évite les cailloux et les guêpes.', 'Les fruits tombent de plus en plus vite.'],
  oiseaux: ['🐦', 'Observe l’ordre dans lequel les oiseaux chantent, puis répète-le. La mélodie s’allonge à chaque tour.', 'Jusqu’à 6 chants : trois étoiles.'],
  tri: ['♻️', 'Épluchures, coquilles et feuilles vont au compost. Plastiques, piles et canettes vont à la poubelle. Vite !', 'Douze objets, le temps se raccourcit.']
};
const mgStarsHtml = n => '<span style="color:#8a5200">' + '★★★'.slice(0, n) + '</span><span style="color:#5a4a2a">' + '☆☆☆'.slice(n) + '</span>';
const mgStars = sc => sc >= .9 ? 3 : sc >= .7 ? 2 : sc >= .45 ? 1 : 0;
const shuf = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function planSlots(pid) {
  let n = 0; const why = {};
  for (let i = 0; i < S.grid.length; i++) { const r = G.plantCheck(S, i, pid); if (r.ok) n++; else if (!/occupée|pas encore à toi|prévue ici/.test(r.msg)) why[r.msg] = (why[r.msg] || 0) + 1; }
  const top = Object.keys(why).sort((a, b) => why[b] - why[a])[0];
  return { n, why: top || 'Pas d’emplacement libre : pose une guilde ou une haie avec la pelle.' };
}
function openMgList() {
  const inf = G.mgInfo(S);
  modal('Mini-jeux', '<p class="note-p">Chaque jour, deux mini-jeux changent et rapportent des ginkgos selon tes étoiles. Les autres sont en entraînement libre, pour battre tes records.</p><div class="mg-list">' + inf.all.map(id => { const d = inf.today.includes(id), dn = inf.done[id] != null; return '<button type="button" class="mg-row' + (d && !dn ? ' hot' : '') + '" data-act="mg-open" data-id="' + id + '"><span class="mg-e" style="--h1:' + MGC[id][0] + '">' + mgIcon(id, MGD[id][0]) + '</span><span class="mg-n"><b>' + inf.names[id] + '</b><small>' + (d ? (dn ? 'Du jour · récompense prise' : 'Du jour · ginkgos et graines') : 'Entraînement') + '</small></span><span class="mg-s">' + mgStarsHtml(inf.best[id] || 0) + '</span></button>'; }).join('') + '</div>');
}
function openMg(id) {
  const inf = G.mgInfo(S), today = inf.today.includes(id), done = inf.done[id] != null, d = MGD[id];
  modal(inf.names[id], '<div class="mg"><div class="mg-hero" style="--h1:' + MGC[id][0] + ';--h2:' + MGC[id][1] + '">' + mgIcon(id, d[0]) + '<h3>' + inf.names[id] + '</h3><p class="note-p" style="color:var(--ink);font-size:15px">' + d[1] + '</p><p class="note-p">' + d[2] + '</p><div class="mg-rec">' + mgStarsHtml(inf.best[id] || 0) + '</div><p class="note-p">' + (today ? (done ? 'Récompense du jour déjà prise : rejoue pour battre ton record.' : 'Mini-jeu du jour : quelques ginkgos (jusqu’à 4) et, dès 2 étoiles, des cartes de plantes.') : 'Entraînement libre : pas de récompense, mais tu peux battre ton record.') + '</p><div class="acts" style="justify-content:center"><button type="button" class="btn primary" id="mgp">Jouer</button></div></div></div>');
  $('mgp').onclick = () => mgPlay(id);
}
function mgPlay(id) {
  const inf = G.mgInfo(S); modal(inf.names[id], '<div class="mg"><div class="mg-hd"><span id="mgt"></span><span id="mgs"></span></div><div class="mg-f g-' + id + '" id="mgf"><div class="mg-cd" id="mgc">3</div></div></div>');
  let n = 3, fin = false; const tk = setInterval(() => { if (!layerAlive('#mgf')) { clearInterval(tk); return; } n--; if (n > 0) $('mgc').textContent = n; else { clearInterval(tk); $('mgf').innerHTML = ''; MG[id]($('mgf'), t => { const e = $('mgt'); if (e) e.textContent = t; }, s => { const e = $('mgs'); if (e) e.textContent = s; }, sc => { if (fin || !layerAlive('#mgf')) return; fin = true; mgEnd(id, sc); }); } }, 750);
}
function mgEnd(id, sc) {
  const st = mgStars(sc), r = G.mgFinish(S, id, st), inf = G.mgInfo(S); save(); render();
  modal(inf.names[id], '<div class="mg"><div class="mg-hero" style="--h1:' + MGC[id][0] + ';--h2:' + MGC[id][1] + '">' + mgIcon(id, MGD[id][0]) + '<p class="mg-rec" style="font-size:44px;letter-spacing:8px;margin:4px 0">' + mgStarsHtml(st) + '</p><p class="note-p" style="font-size:19px;color:var(--ink)"><b>' + ['Pas cette fois', 'Bien joué !', 'Très bien !', 'Parfait !'][st] + '</b></p><p class="note-p" style="font-size:18px">' + (r.reward ? '<b>+' + r.g + ' ginkgo' + (r.g > 1 ? 's' : '') + '</b>' + (r.plants && r.plants.length ? '<br>🌱 ' + r.plants.map(pid => '<b>' + esc(P[pid].name) + '</b>').join(' et ') + ' <small>(carte' + (r.plants.length > 1 ? 's' : '') + ' ajoutée' + (r.plants.length > 1 ? 's' : '') + ')</small>' : (st < 2 ? '<br><small>2 étoiles ou plus : des graines en plus</small>' : '')) : 'Entraînement : record ' + (inf.best[id] || 0) + ' étoile' + ((inf.best[id] || 0) > 1 ? 's' : '')) + '</p><div class="acts" style="justify-content:center"><button type="button" class="btn" id="mgr">Rejouer</button><button type="button" class="btn primary" data-act="mglist">Les mini-jeux</button></div></div></div>');
  $('mgr').onclick = () => openMg(id);
}
const MG = {
  memoire(f, hd, sc, end) {
    const N = 6, pool = shuf(['i_pomme', 'i_poire', 'i_cerises', 'i_fraise', 'papillon', 'coccinelle', 'abeille', 'grenouille', 'mesange', 'rougegorge', 'renard', 'herisson', 'i_limace', 'i_chenille', 'chevreuil', 'lezard'].filter(k => SPR[k]));
    const faces = pool.length >= N ? pool.slice(0, N).map(k => sImg(k)) : shuf([...new Set(P.map(p => p.emoji).filter(Boolean))]).slice(0, N).map(e => '<span class="em" style="font-size:38px">' + e + '</span>');
    const ids = shuf(faces.map((_, i) => i).concat(faces.map((_, i) => i))); let first = null, lock = false, moves = 0, found = 0;
    f.innerHTML = '<div class="mg-mem">' + ids.map((v, i) => '<button type="button" class="mg-card" data-i="' + i + '"><span class="face bk">🌿</span><span class="face fr">' + faces[v] + '</span></button>').join('') + '</div>'; hd('Trouve les 6 paires'); sc('Coups : 0');
    f.querySelectorAll('.mg-card').forEach(b => b.onclick = () => {
      if (lock || b === first || b.classList.contains('up') || b.classList.contains('ok')) return; b.classList.add('up'); if (!first) { first = b; return; }
      moves++; sc('Coups : ' + moves); const a = first; first = null;
      if (ids[+a.dataset.i] === ids[+b.dataset.i]) { lock = true; setTimeout(() => { a.classList.add('ok'); b.classList.add('ok'); lock = false; }, 350); found++; if (found === N) setTimeout(() => end(Math.max(0, Math.min(1, 1 - (moves - 6) / 10))), 1100); }
      else { lock = true; setTimeout(() => { a.classList.add('no'); b.classList.add('no'); }, 450); setTimeout(() => { a.classList.remove('up', 'no'); b.classList.remove('up', 'no'); lock = false; }, 950); }
    });
  },
  nuisibles(f, hd, sc, end) {
    const PE = ['i_limace', 'i_chenille', 'i_puceron', 'i_altise'].filter(k => SPR[k]), FR = ['i_coccinelle', 'i_abeille', 'i_papillon'].filter(k => SPR[k]), EP = ['🐌', '🐛', '🐜', '🪲'], EF = ['🐞', '🐝', '🦋'];
    let pts = 0, t0 = Date.now(), T = 22000, done = false, tok = 0;
    f.innerHTML = '<div class="mg-holes">' + Array.from({ length: 9 }, (_, i) => '<button type="button" class="mg-hole" data-i="' + i + '" data-k=""><span class="win"><span class="crit"></span></span><span class="mound"></span><span class="lip"></span><span class="fx"></span></button>').join('') + '</div><div class="mg-prog"><i id="mgpb"></i></div>'; hd('Écrase les nuisibles'); sc('Points : 0');
    const holes = [...f.querySelectorAll('.mg-hole')], clear = h => { h.classList.remove('out', 'hit', 'good', 'bad'); h.dataset.k = ''; h.querySelector('.crit').innerHTML = ''; };
    holes.forEach(h => h.onpointerdown = ev => { ev.preventDefault(); if (!h.dataset.k || h.classList.contains('hit') || done) return; const bad = h.dataset.k === 'p'; pts += bad ? 1 : -2; sc('Points : ' + Math.max(0, pts)); const fx = h.querySelector('.fx'); fx.textContent = bad ? '+1' : '−2'; h.classList.remove('good', 'bad'); void h.offsetWidth; h.classList.add('hit', bad ? 'good' : 'bad'); const my = h._tok; setTimeout(() => { if (h._tok === my) clear(h); }, 320); });
    const tick = () => { if (!layerAlive('#mgf') || done) return; const el = Date.now() - t0; if (el >= T) { done = true; holes.forEach(clear); end(Math.max(0, Math.min(1, pts / 13))); return; } hd('Temps : ' + Math.ceil((T - el) / 1000) + ' s'); const pb = $('mgpb'); if (pb) pb.style.width = (100 - el / T * 100) + '%';
      const free = holes.filter(h => !h.dataset.k); if (free.length) { const h = free[Math.floor(Math.random() * free.length)], bad = Math.random() < .72, L = bad ? PE : FR, E = bad ? EP : EF, j = Math.floor(Math.random() * E.length); h.dataset.k = bad ? 'p' : 'a'; h._tok = ++tok; const my = h._tok; h.querySelector('.crit').innerHTML = (L.length ? sImg(L[j % L.length]) : '<span class="em" style="font-size:44px">' + E[j] + '</span>'); h.classList.add('out'); setTimeout(() => { if (h._tok === my && !h.classList.contains('hit')) clear(h); }, Math.max(800, 1250 - el / 36)); }
      setTimeout(tick, Math.max(420, 700 - el / 70)); };
    tick();
  },
  arrosage(f, hd, sc, end) {
    const R = 5, ST = ['🌱', '🌿', '🌷', '🪴', '🌼']; let r = 0, tot = 0, cen = .5, w = .3, t0 = performance.now(), run = true, busy = false; const res = [];
    f.innerHTML = '<div class="mg-ar"><div class="mg-stage"><div class="mg-can" id="arc">' + sOr('i_arrosoir', '🚿') + '</div><div class="mg-drops" id="ard"><i></i><i></i><i></i><i></i></div><div class="mg-plant" id="arp">🥀</div></div><div class="mg-pots" id="arpots"></div><div class="mg-gauge" id="arg"><i id="arz"></i><b id="arm"></b></div><div id="arr" class="mg-msg">Arrête le curseur dans la zone verte</div><button type="button" class="btn primary" id="arb">Arroser</button></div>';
    const pots = () => { $('arpots').innerHTML = Array.from({ length: R }, (_, k) => '<div class="mg-pot' + (k === r && run ? ' cur' : '') + (res[k] != null ? ' done' : '') + '"><span>' + (res[k] == null ? '' : res[k] > 0 ? ST[k] : '🥀') + '</span></div>').join(''); };
    const sp = () => 1.5 + r * .5, pos = () => .5 + .5 * Math.sin((performance.now() - t0) / 1000 * sp() * Math.PI);
    const setZ = () => { if (!$('arz')) return; cen = .2 + Math.random() * .6; w = .3 - r * .045; const z = $('arz'); z.style.left = (cen - w / 2) * 100 + '%'; z.style.width = w * 100 + '%'; t0 = performance.now() - 250; hd('Plante ' + (r + 1) + ' sur ' + R); sc('Score : ' + tot.toFixed(1)); pots(); }; setZ();
    const loop = () => { if (!run || !layerAlive('#mgf')) return; const m = $('arm'); if (m) m.style.left = pos() * 100 + '%'; requestAnimationFrame(loop); }; loop();
    const go = () => { if (!run || busy || !$('arb')) return; busy = true; const d = Math.abs(pos() - cen), s = d < w / 2 ? 1 : d < w * .8 ? .5 : 0; tot += s; res[r] = s; $('arc').classList.add('pour'); $('ard').classList.add('on'); $('arr').textContent = s === 1 ? 'Parfait ! 💦' : s ? 'Presque…' : 'Raté…'; setTimeout(() => { const p = $('arp'); if (!p) return; p.textContent = s === 1 ? ST[r] : s ? '🌱' : '🥀'; p.classList.add('grow'); }, 350); r++; sc('Score : ' + tot.toFixed(1));
      if (r >= R) { run = false; pots(); setTimeout(() => end(tot / R), 1100); } else setTimeout(() => { if (!$('arp')) return; $('arc').classList.remove('pour'); $('ard').classList.remove('on'); $('arp').classList.remove('grow'); $('arp').textContent = '🥀'; $('arr').textContent = 'Arrête le curseur dans la zone verte'; busy = false; setZ(); }, 950); };
    $('arb').onpointerdown = e => { e.preventDefault(); go(); }; $('arb').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); go(); } };
    const kd = e => { if (!layerAlive('#mgf')) { document.removeEventListener('keydown', kd); return; } if (e.key === ' ') { e.preventDefault(); go(); } }; document.addEventListener('keydown', kd);
  },
  fruits(f, hd, sc, end) {
    const GK = ['i_pomme', 'i_poire', 'i_cerises', 'i_fraise'].filter(k => SPR[k]), GE = ['🍎', '🍐', '🍒', '🍓'], BK = [SPR.i_guepe ? 'i_guepe' : null, SPR.i_rocher ? 'i_rocher' : null].filter(Boolean);
    let bx = .5, pts = 0, goodN = 0, items = [], t0 = 0, last = 0, nextS = 0, T = 22000, done = false;
    f.innerHTML = '<div class="mg-fr" id="frf"><div class="mg-bk" id="frb">' + sOr('i_panier', '🧺') + '</div></div>'; hd('Attrape les fruits'); sc('Fruits : 0');
    const fr = $('frf'), mv = e => { const r = fr.getBoundingClientRect(); bx = Math.max(.07, Math.min(.93, (e.clientX - r.left) / r.width)); }; fr.addEventListener('pointermove', mv); fr.addEventListener('pointerdown', mv);
    const kd = e => { if (!fr.isConnected) { document.removeEventListener('keydown', kd); return; } if (e.key === 'ArrowLeft') bx = Math.max(.07, bx - .07); if (e.key === 'ArrowRight') bx = Math.min(.93, bx + .07); }; document.addEventListener('keydown', kd);
    const pf = (txt, x, c) => { const d = document.createElement('div'); d.className = 'mg-pf'; d.textContent = txt; d.style.left = x * 100 + '%'; d.style.top = '70%'; d.style.color = c; fr.appendChild(d); setTimeout(() => d.remove(), 650); };
    const loop = now => { if (!layerAlive('#frf') || done) return; const el = now - t0, dt = Math.min(.05, (now - last) / 1000); last = now; if (el >= T) { done = true; end(Math.max(0, Math.min(1, pts / Math.max(8, goodN * .85)))); return; } hd('Temps : ' + Math.ceil((T - el) / 1000) + ' s');
      if (el >= nextS) { const bad = Math.random() < .22, d = document.createElement('div'); d.className = 'mg-it'; if (bad) d.innerHTML = BK.length ? sImg(BK[Math.floor(Math.random() * BK.length)]) : '<span class="em">' + ['🪨', '🐝'][Math.floor(Math.random() * 2)] + '</span>'; else { goodN++; const j = Math.floor(Math.random() * GE.length); d.innerHTML = GK.length ? sImg(GK[j % GK.length]) : '<span class="em">' + GE[j] + '</span>'; } fr.appendChild(d); items.push({ d, x: .08 + Math.random() * .84, y: -.05, v: .36 + el / 42000, bad, rot: (Math.random() - .5) * 60 }); nextS = el + Math.max(380, 720 - el / 45); }
      items = items.filter(it => { it.y += it.v * dt; it.d.style.left = it.x * 100 + '%'; it.d.style.top = it.y * 100 + '%'; it.d.style.transform = 'rotate(' + (it.y * it.rot * 3) + 'deg)'; if (it.y > .74 && it.y < .96 && Math.abs(it.x - bx) < .13) { pts += it.bad ? -2 : 1; if (it.bad) { fr.classList.add('shake'); setTimeout(() => fr.classList.remove('shake'), 250); } pf(it.bad ? '−2' : '+1', it.x, it.bad ? '#d33' : '#2e8b2e'); sc('Fruits : ' + Math.max(0, pts)); it.d.remove(); return false; } if (it.y > 1.05) { it.d.remove(); return false; } return true; });
      const b = $('frb'); if (b) b.style.left = bx * 100 + '%'; requestAnimationFrame(loop); };
    requestAnimationFrame(t => { t0 = last = t; loop(t); });
  },
  oiseaux(f, hd, sc, end) {
    const BK = ['mesange', 'rougegorge', 'chouette', SPR.pinson ? 'pinson' : 'chauve'], BE = ['🐦', '🐤', '🦉', '🕊️'], COL = ['#e8a21a', '#e9573f', '#8a6a3f', '#4f86c6'], FQ = [523, 659, 784, 988]; let seq = [], inp = 0, len = 2, busy = true, best = 1, ac = null;
    const beep = i => { try { if (!SON.on()) return; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = FQ[i]; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .38); o.start(t); o.stop(t + .4); } catch (e) {} };
    f.innerHTML = '<div class="mg-pads">' + BK.map((k, i) => '<button type="button" class="mg-pad" data-i="' + i + '" style="--c:' + COL[i] + '">' + sOr(k, BE[i]) + '</button>').join('') + '</div><div class="mg-dots" id="obd">' + Array.from({ length: 5 }, () => '<i></i>').join('') + '</div><div id="obm" class="mg-msg">&nbsp;</div>';
    const pads = [...f.querySelectorAll('.mg-pad')], lit = (i, ms) => { pads[i].classList.add('on'); beep(i); setTimeout(() => pads[i] && pads[i].classList.remove('on'), ms); }, dots = () => { [...f.querySelectorAll('#obd i')].forEach((d, k) => d.classList.toggle('d', k < best - 1)); };
    const play = () => { busy = true; inp = 0; seq.push(Math.floor(Math.random() * 4)); while (seq.length < len) seq.push(Math.floor(Math.random() * 4)); hd('Écoute… (' + seq.length + ' chants)'); sc('Manche : ' + (len - 1)); dots(); const msg = $('obm'); if (msg) msg.textContent = 'Écoute bien'; seq.forEach((s, k) => setTimeout(() => { if (layerAlive('#mgf')) lit(s, 420); }, 700 + k * 650)); setTimeout(() => { if (!layerAlive('#mgf')) return; busy = false; hd('À toi !'); const m = $('obm'); if (m) m.textContent = 'Répète le chant'; }, 700 + seq.length * 650); };
    pads.forEach(p => p.onpointerdown = e => { e.preventDefault(); if (busy) return; const i = +p.dataset.i; lit(i, 250); if (i !== seq[inp]) { busy = true; $('obm').textContent = 'Raté !'; setTimeout(() => end(Math.max(0, (best - 1) / 5)), 900); return; } inp++; if (inp >= seq.length) { best = seq.length; busy = true; dots(); $('obm').textContent = 'Bravo !'; if (seq.length >= 6) { setTimeout(() => end(1), 800); return; } len = seq.length + 1; setTimeout(() => { if (layerAlive('#mgf')) play(); }, 900); } });
    play();
  },
  tri(f, hd, sc, end) {
    const CO = [['i_trognon', '🍎'], ['i_coquille', '🥚'], ['i_banane', '🍌'], ['i_feuilles', '🍂'], [null, '🥕'], [null, '☕'], [null, '🥬']], WA = [['i_bouteille', '🧴'], ['i_cannette', '🥫'], ['i_pile', '🔋'], ['i_sac', '🛍️'], [null, '📦']];
    const pick = L => { const a = L.filter(x => x[0] && SPR[x[0]]), b = a.length >= 2 ? a : L; return b[Math.floor(Math.random() * b.length)]; };
    const N = 12; let i = 0, ok = 0, kind = 'c', answered = false, tok = 0;
    const order = shuf(Array.from({ length: N }, (_, k) => k < 7 ? 'c' : 'w'));
    f.innerHTML = '<div class="mg-tri"><div class="mg-item" id="tri-i"></div><div class="mg-tbar"><i id="tri-b"></i></div><div id="tri-m" class="mg-msg">Glisse l’objet vers son bac, ou touche le bac</div><div class="mg-bins"><button type="button" class="mg-bin c" data-k="c"><span class="ico">🌱</span>Compost</button><button type="button" class="mg-bin w" data-k="w"><span class="ico">🗑️</span>Poubelle</button></div></div>';
    const it = $('tri-i');
    const answer = k => { if (answered || !$('tri-m')) return; answered = true; const good = k === kind; if (good) ok++; $('tri-m').textContent = good ? 'Bien vu !' : (kind === 'c' ? 'Ça va au compost' : 'Ça va à la poubelle'); it.className = 'mg-item ' + (good ? 'yes' : 'no'); it.style.transform = ''; i++; sc('Bien triés : ' + ok); tok++; setTimeout(next, 600); };
    const next = () => { if (!$('tri-m')) return; if (i >= N) { end(ok / N); return; } kind = order[i]; const e = pick(kind === 'c' ? CO : WA); it.innerHTML = e[0] && SPR[e[0]] ? sImg(e[0]) : '<span class="em">' + e[1] + '</span>'; it.className = 'mg-item fresh'; it.style.transform = ''; answered = false; const t = Math.max(1700, 3200 - i * 120); hd('Objet ' + (i + 1) + ' sur ' + N); sc('Bien triés : ' + ok); const b = $('tri-b'); b.style.transition = 'none'; b.style.width = '100%'; void b.offsetWidth; b.style.transition = 'width ' + t + 'ms linear'; b.style.width = '0%'; const my = ++tok; setTimeout(() => { if (my === tok && !answered && $('tri-m')) { answered = true; $('tri-m').textContent = 'Trop lent…'; i++; tok++; setTimeout(next, 600); } }, t); };
    f.querySelectorAll('.mg-bin').forEach(b => b.onpointerdown = e => { e.preventDefault(); answer(b.dataset.k); });
    let sx = null; it.onpointerdown = e => { if (answered) return; sx = e.clientX; it.classList.add('drag'); try { it.setPointerCapture(e.pointerId); } catch (x) {} };
    it.onpointermove = e => { if (sx == null || answered) return; const dx = e.clientX - sx; it.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 12 + 'deg)'; f.querySelectorAll('.mg-bin').forEach(b => b.classList.toggle('hov', (b.dataset.k === 'c' && dx < -40) || (b.dataset.k === 'w' && dx > 40))); };
    const rel = e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; it.classList.remove('drag'); f.querySelectorAll('.mg-bin').forEach(b => b.classList.remove('hov')); if (answered) return; if (dx < -50) answer('c'); else if (dx > 50) answer('w'); else it.style.transform = ''; };
    it.onpointerup = rel; it.onpointercancel = rel;
    const kd = e => { if (!f.isConnected) { document.removeEventListener('keydown', kd); return; } if (e.key === 'ArrowLeft') answer('c'); if (e.key === 'ArrowRight') answer('w'); }; document.addEventListener('keydown', kd);
    next();
  }
};
function openAlbum() {
  const inf = G.albumInfo(S), A = S.album || {};
  const cards = G.FAUNA.map(f => { const a = A[f.id], seen = !!(S.fauna && S.fauna[f.id]); return '<div class="alb-c' + (a && a.n ? ' got' : seen ? ' seen' : ' lock') + '"><div class="alb-e">' + (seen || (a && a.n) ? anArt(f.id) : (sprKey(f.id) ? anArt(f.id) : '<span class="an-em">❓</span>')) + (a && a.rare ? '<i class="pol-rare">Rare</i>' : '') + '</div><b>' + (seen || (a && a.n) ? f.n : '???') + '</b><span>' + (a && a.n ? stars((a.best || 40) / 100) + ' · ' + a.n + ' photo' + (a.n > 1 ? 's' : '') : seen ? 'Vu, à photographier' : f.h) + '</span></div>'; }).join('');
  const ms = inf.ms.map(m => '<span class="alb-m' + (m.done ? ' done' : m.ok ? ' ok' : '') + '">' + m.k + ' espèces' + (isY() ? '' : ' · ' + m.g + ' ginkgos') + '</span>').join('');
  modal('Album de la faune', '<div class="acts" style="justify-content:flex-start;margin:0 0 8px"><button type="button" class="btn sm" data-act="photos">Mes photos (' + photosLoad().length + ')</button><button type="button" class="btn sm" data-act="cam">Appareil photo</button></div><p class="note-p"><b>' + inf.n + ' / ' + inf.total + '</b> espèces photographiées. Photographie les visiteurs du jour, pose un piège photo ou guette à la tombée de la nuit.</p><div class="alb-ms">' + ms + '</div>' + (inf.ms.some(m => m.ok && !m.done) ? '<div class="acts" style="justify-content:flex-start;margin:6px 0"><button type="button" class="btn sm" data-act="album-claim">Récupérer les récompenses</button></div>' : '') + '<div class="alb-g">' + cards + '</div>', true);
}
const GRPN = { p: ['Protéines', 'légumineuses, œufs, graines'], l: ['Lipides', 'fruits à coque, huiles'], g: ['Glucides', 'fruits, légumes, racines, miel'], f: ['Autres', 'fleurs comestibles'] };
function kitGroups(t, ids, hasE, hasF, hasH) {
  const L = { p: [], l: [], g: [], f: [] };
  if (hasE) L.p.push('<label class="ing"><input type="checkbox" data-pid="eggs"><span><b>Œufs</b> <span class="k">· des poules du poulailler</span></span><span class="k">' + Math.floor(S.eggs) + '</span></label>');
  if (hasF) L.f.push('<label class="ing"><input type="checkbox" data-pid="fleurs"><span><b>Fleurs comestibles</b> <span class="k">· salade ou tisane</span></span><span class="k">' + Math.round(S.fleurs * 1000) + ' g</span></label>');
  if (hasH) L.g.push('<label class="ing"><input type="checkbox" data-pid="honey"><span><b>Miel</b> <span class="k">· ne se perd pas</span></span><span class="k">' + fmt(S.honey, 2) + ' kg</span></label>');
  Object.keys(G.CHEESE).forEach(k => { const kg = (S.cheese || {})[k] || 0; if (kg > .02) L.p.push('<label class="ing"><input type="checkbox" data-pid="ch_' + k + '"><span><b>' + G.CHEESE[k].n.replace('fromage', 'Fromage') + '</b> <span class="k">· de l’atelier</span></span><span class="k">' + fmt(kg, 2) + ' kg</span></label>'); });
  ids.forEach(id => { const p = P[id], it = S.stock.filter(x => x.pid === id), kp = it.filter(x => x.keep).reduce((a, b) => a + b.kg, 0), age = S.day - Math.min(...it.map(x => x.day)); L[G.macroGroup(p)].push('<label class="ing"><input type="checkbox" data-pid="' + id + '"><span><b>' + p.name + '</b> <span class="k">· ' + p.strate.toLowerCase() + (p.cons ? ' · se garde ' + p.cons + ' j (récolté il y a ' + age + ' j)' : '') + (kp > .01 ? ' · dont ' + fmt(kp, 2) + ' kg en conserve' : '') + '</span></span><span class="k">' + fmt(t[id], 2) + ' kg</span></label>'); });
  return ['p', 'l', 'g', 'f'].filter(k => L[k].length).map(k => '<div class="kgrp mac-' + k + '"><h4>' + (MAC_ICO[k] || '') + GRPN[k][0] + ' <small>' + GRPN[k][1] + '</small></h4>' + L[k].join('') + '</div>').join('');
}
function openKitchen(res) {
  const t = G.stockTotals(S), ids = Object.keys(t).map(Number).filter(id => t[id] > .03), hasH = (S.honey || 0) > .02, hasE = (S.eggs || 0) >= 1, hasF = (S.fleurs || 0) > .01, hasC = Object.values(S.cheese || {}).some(v => v > .02);
  let h = '';
  if (res) h += '<div class="fam fam-res">' + S.family.map((m, k) => face(k, m.joy, 40)).join('') + '</div><div class="note-p">' + (isY() ? 'Les peuples' : S.family.map(m => m.n).join(', ')) + ' : ' + (res.kcal / res.need >= .6 ? (isY() ? 'elles se régalent.' : 'ils se régalent.') : (isY() ? 'c’est un peu léger pour tous les peuples.' : 'c’est un peu léger pour toute la famille.')) + '</div><div class="sum"><div class="nm">' + res.name + '</div><div>' + res.kcal + ' kcal · ' + fmt(res.prot) + ' g de protéines · ' + res.grams + ' g de récolte</div><div class="bar"><i style="width:' + res.balance + '%"></i></div><div class="note-p">Équilibre du repas : ' + res.balance + ' %. ' + (res.balance < 60 ? 'Mélange des strates (racine, feuille, fruit) pour l’améliorer.' : 'Un repas varié, bien joué.') + '</div></div>';
  { const L = G.basketSummary(S); if (L.length) h += '<h3 class="gh">Champignons cueillis</h3><div class="kit">' + L.map(r => { const M = G.MUSH[r.sp]; return '<div class="ing"><span><b>' + (r.known ? esc(M.n) : 'Champignon inconnu') + '</b> <span class="k">× ' + r.n + '</span>' + (r.known ? ' ' + mushVerdict(M) : '<br><span class="k">' + esc(M.t[0]) + '</span>') + '</span></div>'; }).join('') + '</div><div class="acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="basket-check">Faire contrôler à la pharmacie (gratuit)</button><button type="button" class="btn" data-act="basket-cook">Cuisiner sans contrôle</button></div>'; }
  if (!ids.length && !hasH && !hasE && !hasF && !hasC) h += '<p class="empty-f">Le garde-manger est vide. Récolte d’abord quelques cultures.</p>';
  else h += '<p class="note-p">Choisis les ingrédients du repas de la famille (jusqu’à 180 g par personne et par ingrédient). Les fruits et légumes frais se gardent peu de temps.</p><div class="acts" style="justify-content:flex-start;margin:0 0 6px"><button type="button" class="btn sm" data-act="kall">Tout sélectionner</button><button type="button" class="btn sm" data-act="knone">Tout désélectionner</button></div><div class="kit" id="kit">' + kitGroups(t, ids, hasE, hasF, hasH) + '</div><div class="sum" id="kprev"><div class="nm">Aucun ingrédient choisi</div></div><div class="acts" style="justify-content:flex-end"><button type="button" class="btn" data-act="cookall">' + ico('pot') + 'Tout cuisiner d’un coup</button><button type="button" class="btn primary" id="cookBtn" data-act="cook" disabled>' + ico('pot') + 'Cuisiner la sélection</button></div>';
  modal('Garde-manger et cuisine', h);
  const kit = $('kit'); if (kit) kit.addEventListener('change', kitchenPreview);
}
const pidOf = x => (x.dataset.pid === 'honey' || x.dataset.pid === 'eggs' || x.dataset.pid === 'fleurs' || x.dataset.pid.slice(0, 3) === 'ch_') ? x.dataset.pid : +x.dataset.pid;
function kitchenPreview() {
  const t = G.stockTotals(S), sel = [...document.querySelectorAll('#kit input:checked')].map(pidOf);
  let kcal = 0, prot = 0; const used = [];
  sel.forEach(id => { if (typeof id === 'string' && id.slice(0, 3) === 'ch_') { const ck = id.slice(3), C = G.CHEESE[ck], g = Math.min(40 * S.family.length, Math.round(((S.cheese || {})[ck] || 0) * 1000)); kcal += g * C.kcal / 100; prot += g * C.prot / 100; used.push({ strate: 'Fromage', grp: 'p' }); return; } if (id === 'eggs') { const n = Math.min(2 * S.family.length, Math.floor(S.eggs || 0)); kcal += n * 86; prot += n * 7.5; used.push({ strate: 'Œuf', grp: 'p' }); return; } if (id === 'fleurs') { const g = Math.min(15 * S.family.length, Math.round(S.fleurs * 1000)); kcal += g * .3; used.push({ strate: 'Fleur' }); return; } if (id === 'honey') { const g = Math.min(40 * S.family.length, Math.round(S.honey * 1000)); kcal += g * 3; used.push({ strate: 'Miel', grp: 'g' }); return; } const g = Math.min(180 * S.family.length, Math.round(t[id] * 1000)), p = P[id]; kcal += g * p.kcal / 100; prot += g * p.prot / 100; used.push(p); });
  const bal = G.balanceOf(used, prot), grpset = new Set(used.filter(p => p.strate !== 'Fleur').map(G.macroGroup)), miss = ['p', 'l', 'g'].filter(k => !grpset.has(k)).map(k => G.MACRO[k].n.toLowerCase());
  const fn = G.famNeed(S);
  $('kprev').innerHTML = sel.length ? '<div class="nm">' + Math.round(kcal) + ' kcal · ' + fmt(prot) + ' g de protéines</div><div class="note-p">La famille a besoin d’environ ' + fn + ' kcal par jour (le jardin vise un quart : fruits, légumes, aromatiques) : ce repas en couvre ' + Math.round(kcal / fn * 100) + ' %.</div><div class="bar"><i style="width:' + bal + '%"></i></div><div class="note-p">Équilibre estimé : ' + bal + ' %. ' + (miss.length ? 'Il manque ' + (miss.length === 1 ? 'des ' : 'des ') + miss.join(' et des ') + ' pour un plat complet.' : 'Protéines, lipides et glucides sont réunis : plat équilibré !') + '</div>' : '<div class="nm">Aucun ingrédient choisi</div>';
  $('cookBtn').disabled = !sel.length;
}
function openQuiz(pid) {
  const p = P[pid], qs = G.quiz(S, pid); if (!qs.length) { toast('Pas de quiz pour cette plante.'); return; }
  let i = 0, ok = 0;
  const show = () => {
    const q = qs[i]; modal('Quiz · ' + p.name, '<div class="qz"><div class="qz-bar">' + qs.map((_, k) => '<span class="' + (k < i ? 'd' : k === i ? 'c' : '') + '"></span>').join('') + '</div><p class="qz-q">' + q.q + '</p><div class="qz-o">' + q.o.map((o, k) => '<button type="button" class="qz-b" data-k="' + k + '">' + esc(o) + '</button>').join('') + '</div><p class="note-p" id="qzw" style="min-height:24px"></p><div class="acts" style="justify-content:center"><button type="button" class="btn primary" id="qzn" hidden>' + (i + 1 < qs.length ? 'Question suivante' : 'Voir mon résultat') + '</button></div></div>');
    document.querySelectorAll('.qz-b').forEach(b => b.onclick = () => {
      if (document.querySelector('.qz-b.ok,.qz-b.ko')) return; const k = +b.dataset.k, good = k === q.ok; if (good) ok++;
      document.querySelectorAll('.qz-b').forEach(x => { x.disabled = true; if (+x.dataset.k === q.ok) x.classList.add('ok'); }); if (!good) b.classList.add('ko');
      $('qzw').textContent = (good ? 'Bravo ! ' : 'Pas tout à fait. ') + q.why; $('qzn').hidden = false;
    });
    $('qzn').onclick = () => { i++; if (i < qs.length) show(); else end(); };
  };
  const end = () => {
    const r = G.quizResult(S, pid, ok, qs.length); save(); render();
    modal('Quiz · ' + p.name, '<div class="qz"><p class="qz-q" style="text-align:center">' + ok + ' / ' + qs.length + (ok === qs.length ? ' · parfait !' : ok ? ' · bien joué' : ' · la prochaine fois') + '</p>' + (isY() ? '<p class="note-p" style="text-align:center">Chaque bonne réponse fait progresser ton personnage.</p>' : '<p class="note-p" style="text-align:center;font-size:18px"><b>+' + (r.g || 0) + ' ginkgos</b></p><p class="note-p" style="text-align:center">' + (ok === qs.length ? 'Trois bonnes réponses : bonus inclus.' : 'Chaque bonne réponse rapporte 2 ginkgos, et 3 de plus si tout est juste.') + '</p>') + '<div class="acts" style="justify-content:center"><a class="btn sm" href="https://www.jflab.earth/catalogue-plantes/' + p.cat + '" target="_blank" rel="noopener">Fiche JF Lab ↗</a><button type="button" class="btn primary" data-act="close">Terminer</button></div></div>');
  };
  show();
}
function openLearn(pre) {
  const r = pre || G.learn(S), p = P[r.pid], m = G.dateOf(S.day).m; save();
  modal('Savoir du jour', '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start"><div style="flex:none">' + cardHtml(p, {}) + '</div><div style="flex:1 1 240px;min-width:0;display:grid;gap:10px"><h3 style="font-size:20px">' + p.name + '</h3><p class="note-p" style="color:var(--ink)">' + p.note + '</p>' + (r.tips.length ? r.tips.map(t => '<p class="note-p">' + t + '</p>').join('') : '') + '<p class="note-p">' + sw(p) + ' : ' + G.monthRange(p.semis) + (S && S.yali && (p.strate === 'Arbre' || p.strate === 'Arbuste') ? ' (livré en pot : plantable toute l’année)' : '') + '. Récolte : ' + (G.monthRange(p.recolte) === '—' ? 'aucune, elle sert le jardin' : G.monthRange(p.recolte)) + '.</p>' + (p.cat ? '<p class="note-p"><a class="btn sm primary" href="https://www.jflab.earth/catalogue-plantes/' + p.cat + '" target="_blank" rel="noopener">Voir la fiche sur JF Lab ↗</a></p>' : '') + (p.est ? '<span class="est" style="justify-self:start">Valeurs estimées, à vérifier</span>' : '') + (() => { const qi = G.quizInfo(S, p.id); return '<div class="acts" style="justify-content:flex-start;margin:4px 0 0"><button type="button" class="btn sm primary" data-act="quiz" data-pid="' + p.id + '"' + (qi.done ? ' disabled' : '') + '>' + (qi.done ? 'Quiz déjà fait ✓' : 'Quiz : jusqu’à 9 ginkgos') + '</button></div>'; })() + '<p class="note-p">Notée dans ton carnet (' + S.knowledge.length + ' plante' + (S.knowledge.length > 1 ? 's' : '') + ' apprise' + (S.knowledge.length > 1 ? 's' : '') + ').</p></div></div>');
}
function useInstant(k) {
  let r;
  if (k === 'atelier') { r = G.buildAtelier(S); if (!r.ok) { toast(r.msg); return; } toast('Atelier construit à côté de la maison. Touche-le pour transformer ta récolte.'); }
  else if (k === 'poulailler') { r = G.buildPoulailler(S); if (!r.ok) { toast(r.msg); return; } toast('Poulailler construit : trois poules, des œufs au garde-manger.'); }
  else if (k === 'oies' || k === 'moutons' || k === 'chevres' || k === 'vaches') { r = G.buildGrazer(S, k); if (!r.ok) { toast(r.msg); return; } toast(({ oies: 'Oies installées : elles broutent la pelouse.', moutons: 'Moutons installés : ils broutent la pelouse et donnent du lait de brebis.', chevres: 'Chèvres installées sur la prairie : elles donnent du lait pour le fromage.', vaches: 'Vaches installées sur la prairie : beaucoup de lait pour le fromage.' })[k]); }
  else if (k === 'sechoir') { r = G.installSechoir(S); if (!r.ok) { toast(r.msg); return; } toast('Séchoir installé à l’atelier : 3 kg par jour.'); }
  else if (k === 'cuve') { r = G.useCuve(S); if (!r.ok) { toast(r.msg); return; } toast('Cuve installée : réserve d’eau +150 L.'); }
  else if (k === 'bocaux') { if (!(S.atelier || S.yali)) { toast('Construis d’abord l’atelier : les bocaux se remplissent là-bas.'); return; } save(); render(); openAtelier(); return; }
  else if (k === 'savoir') { r = G.useSavoir(S); if (!r.ok) { toast(r.msg); return; } save(); render(); openLearn(r.r); return; }
  else if (k === 'plan') { r = G.guildPlan(S); if (!r.ok) { toast(r.msg); return; } save(); openPlan(r); return; }
  save(); render();
}
function openPlan(r) {
  let h;
  if (r.noTree) h = '<p class="note-p">Une guilde commence par un arbre, et tu n’en as pas encore planté. Arbres à planter en ce moment : <b>' + (r.trees.length ? r.trees.join(', ') : 'regarde tes cartes') + '</b>. Autour de lui, il faudra 5 espèces différentes couvrant au moins 4 strates.</p>';
  else {
    h = '<p class="note-p">Meilleure candidate : la guilde de <b>' + r.name + '</b>' + (r.done ? ', déjà complète (garde-la !).' : '.') + ' Elle a <b>' + r.have.length + '/5</b> strates (il en faut 4) et <b>' + r.speciesHave + '/5</b> espèces voisines.</p>';
    if (r.missing.length && !r.done) h += '<ul class="notes">' + r.missing.map(st => '<li class="good"><span class="m">+</span><span><b>' + st + '</b> : ' + (r.suggest[st] && r.suggest[st].length ? r.suggest[st].join(', ') : 'tout ce qui te plaît') + '</span></li>').join('') + '</ul>';
    h += '<p class="note-p">' + (r.azote ? 'Un fixateur d’azote est déjà là. ' : 'Ajoute une légumineuse (fixe l’azote). ') + (r.pollin ? 'Une plante mellifère aide aussi. ' : 'Ajoute une plante mellifère ou répulsive pour la guilde autonome. ') + '</p><p class="note-p">' + (r.free.length ? r.free.length + ' parcelle' + (r.free.length > 1 ? 's' : '') + ' libre' + (r.free.length > 1 ? 's' : '') + ' autour de l’arbre (marquée' + (r.free.length > 1 ? 's' : '') + ' en vert sur le plan).' : 'Plus de place autour de l’arbre : déplace une plante ou agrandis le terrain.') + '</p>';
    ui.sel = r.center; ui.planHl = r.free.slice();
  }
  render(); modal('Plan de guilde', h);
}
function collectAtelier() { const r = G.collectJobs(S); if (!r.ok) { toast(r.msg); return; } toast(r.items.map(j => G.jobInfo(j).e).join(' ') + ' Récupéré à l’atelier : cellier ou garde-manger.'); try { V3D.fx && V3D.fx('heal'); } catch (e) {} save(); render(); if ($('layer').innerHTML) openAtelier(); }
function openAtelier() {
  if (!(S.atelier || S.yali)) { toast('Pas encore d’atelier : achète-le à la boutique.'); return; }
  const JKG = [0, .5, .7, 1][Math.max(1, G.skillLevel(S, 'transformation'))], DCAP = [0, 3, 5, 8][Math.max(1, G.skillLevel(S, 'sechage'))];
  const fresh = {}, kept = {}; S.stock.forEach(it => { const o = it.keep ? kept : fresh; o[it.pid] = (o[it.pid] || 0) + it.kg; });
  const dried = S.dryDay === S.day ? S.dryKg : 0, jars = S.mats.bocaux || 0, fid = Object.keys(fresh).map(Number).filter(id => fresh[id] > .03), kid = Object.keys(kept).map(Number).filter(id => kept[id] > .03);
  let h = '<p class="note-p">Ici tu transformes la récolte fraîche pour la garder longtemps. <b>Bocaux</b> : ' + jars + ' en réserve (un bocal = ' + fmt(JKG, 1) + ' kg, se garde plus d’un an). <b>Séchoir</b> : ' + (S.sechoir ? fmt(Math.max(0, DCAP - dried), 1) + ' kg libres aujourd’hui sur ' + DCAP + ' kg.' : 'pas encore installé.') + '</p>';
  h += '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm" data-act="fab-open">Atelier de fabrication : godets, purins, abris ›</button></div>';
  if (!S.sechoir) h += S.mats.sechoir > 0 ? '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="inst-sechoir">Installer le séchoir</button></div>' : '<p class="note-p">Achète un séchoir à la boutique pour sécher herbes et fruits.</p>';
  { const jb = S.jobs || [], rd = G.jobsReady(S).length, opt = G.tfOptions(S);
    h += '<h3 style="margin:10px 0 6px">En préparation <span class="k">· ' + G.tfUsed(S) + ' / ' + G.tfSlots(S) + ' places</span></h3>' + (jb.length ? '<div class="cuts">' + jb.map(j => { const I = G.jobInfo(j), left = j.ready - S.day, rdy = left <= 0, tot = Math.max(1, j.ready - j.day), pc = Math.max(4, Math.min(100, Math.round((S.day - j.day) / tot * 100))); return '<div class="cut' + (rdy ? ' ok' : ' grow') + '"><span class="pa" style="font-size:26px">' + I.e + '</span><b>' + I.n + '</b><small>' + esc(j.name) + (j.kg ? ' · ' + fmt(j.kg, 2) + ' kg' : '') + '</small>' + (rdy ? '<small><b>Prêt !</b></small>' : '<div class="bar"><i style="width:' + pc + '%"></i></div><small>⏱ prêt dans ' + left + ' jour' + (left > 1 ? 's' : '') + '</small>') + '</div>'; }).join('') + '</div>' + (rd ? '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="collect">Ranger au cellier (' + rd + ')</button></div>' : '<p class="note-p">Reviens dans quelques jours : une icône apparaîtra au-dessus de l’atelier quand c’est prêt.</p>') : '<p class="empty-f">Rien en cours. Lance une confiture, un sirop, des pickles, un dessert ou une tisane.</p>');
    h += '<h3 style="margin:12px 0 6px">Lancer une préparation</h3>';
    const byK = {}; opt.forEach(o => (byK[o.k] = byK[o.k] || []).push(o));
    h += Object.keys(G.TF).map(k => { const t = G.TF[k], L = byK[k] || []; return '<div class="tf-row"><div class="tf-h"><b>' + t.e + ' ' + t.n + '</b> <span class="k">· ' + t.d + ' · ' + fmt(t.kg, 2) + ' kg' + (t.jar ? ' + 1 bocal' : '') + '</span></div>' + (L.length ? '<div class="wd-opts">' + L.map(o => '<button type="button" class="btn sm" data-act="tf-start" data-k="' + k + '" data-pid="' + o.pid + '"' + (o.why ? ' disabled title="' + o.why + '"' : '') + '>' + o.name + (o.why ? ' · ' + o.why : '') + '</button>').join('') + '</div>' : '<span class="k">Rien de frais qui convient pour l’instant.</span>') + '</div>'; }).join(''); }
  h += '<h3 style="margin:10px 0 6px">À transformer</h3>' + (fid.length ? '<div class="kit">' + fid.map(id => '<div class="ing"><span><b>' + P[id].name + '</b> <span class="k">· ' + fmt(fresh[id], 2) + ' kg frais</span></span><span class="acts" style="margin:0;gap:6px"><button type="button" class="btn sm" data-act="preserve" data-pid="' + id + '" data-kind="bocal"' + (jars > 0 ? '' : ' disabled') + '>Bocaux</button><button type="button" class="btn sm" data-act="preserve" data-pid="' + id + '" data-kind="sec"' + (S.sechoir && dried < DCAP ? '' : ' disabled') + '>Sécher</button></span></div>').join('') + '</div>' : '<p class="empty-f">Rien de frais pour l’instant. Récolte d’abord.</p>');
  if (kid.length) h += '<h3 style="margin:12px 0 6px">En conserve</h3><p class="note-p">' + kid.map(id => P[id].name + ' ' + fmt(kept[id], 2) + ' kg').join(' · ') + '</p><p class="note-p">La cuisine utilise d’abord le frais, puis la conserve : rien ne se perd pendant l’hiver.</p>';
  { const MI = G.milkInfo(S); h += '<h3 style="margin:12px 0 6px">Fromagerie</h3>'; if (!MI.some(x => x.has) && !MI.some(x => x.milk > 0 || x.cheese > 0)) h += '<p class="note-p">Installe des chèvres, des moutons ou des vaches sur la prairie (boutique, « Faune ») : elles broutent l’herbe et donnent du lait. Ici, 4 L de lait font une tomme de 0,4 kg.</p>'; else h += '<p class="note-p">4 L de lait font une tomme de 0,4 kg, riche en protéines et en lipides. Le troupeau donne du lait chaque jour.</p><div class="kit">' + MI.filter(x => x.has || x.milk > 0 || x.cheese > 0).map(x => '<div class="ing"><span><b>' + x.n.replace('fromage', 'Fromage') + '</b> <span class="k">· lait : ' + fmt(x.milk, 1) + ' L · en réserve : ' + fmt(x.cheese, 1) + ' kg</span></span><button type="button" class="btn sm primary" data-act="cheese-make" data-k="' + x.k + '"' + (x.can ? '' : ' disabled') + '>Faire une tomme</button></div>').join('') + '</div>'; }
  modal(S.yali && !S.atelier ? 'La Table d’Abondance · transformation' : 'Atelier de transformation', roomImg('cellier') + h);
}
function decorAtelier(x, y, sech, jars) {
  const a = 26, b = 13, H = 28, L = [x - a, y], R = [x + a, y], B = [x, y + b];
  const up = (p, h) => [p[0], p[1] - h], f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), ap = [x, y - H - 13], o = 1.14, Lo = [x - a * o, y - H + 3], Ro = [x + a * o, y - H + 3], Bo = [x, y + b * o - H + 3];
  let s = '<g class="atl" data-atelier="1" role="button" tabindex="0" aria-label="Atelier de transformation"><ellipse cx="' + x + '" cy="' + (y + 6) + '" rx="' + (a + 14) + '" ry="' + (b + 6) + '" fill="#000" opacity=".16"/>';
  s += poly([f(L), f(B), f(up(B, H)), f(up(L, H))], '#c9a574') + poly([f(B), f(R), f(up(R, H)), f(up(B, H))], '#a8825a');
  s += poly([(x - 19) + ',' + (y + 3.5), (x - 9) + ',' + (y + 8.5), (x - 9) + ',' + (y - 12), (x - 19) + ',' + (y - 17)], '#6b4a2e');
  s += poly([(x + 7) + ',' + (y + 3), (x + 19) + ',' + (y - 3), (x + 19) + ',' + (y - 17), (x + 7) + ',' + (y - 11)], '#8fc1d6', ' stroke="#6b4a2e" stroke-width="1.6"');
  s += poly([f(ap), f(Lo), f(Bo)], '#b0583a') + poly([f(ap), f(Bo), f(Ro)], '#8f4430');
  s += '<path d="M' + f(Lo) + 'L' + f(Bo) + 'L' + f(Ro) + '" fill="none" stroke="#6d3322" stroke-width="1.2"/>';
  if (jars) for (let n = 0; n < 3; n++) s += '<rect x="' + (x + 24 + n * 8) + '" y="' + (y + 2 - n * 3) + '" width="6" height="8" rx="1.6" fill="#f2f6e6" stroke="#8aa67a"/><rect x="' + (x + 24.5 + n * 8) + '" y="' + (y - 1 - n * 3) + '" width="5" height="3" fill="#a3402c"/><rect x="' + (x + 25.5 + n * 8) + '" y="' + (y + 4 - n * 3) + '" width="3" height="4" fill="' + ['#e0603a', '#f0b23a', '#7dbb5c'][n] + '"/>';
  if (sech) { const rx = x - 46, ry = y + 12; s += '<path d="M' + (rx - 14) + ' ' + (ry + 6) + 'V' + (ry - 24) + 'M' + (rx + 14) + ' ' + (ry + 6) + 'V' + (ry - 24) + '" stroke="#8a6240" stroke-width="3" stroke-linecap="round"/><path d="M' + (rx - 17) + ' ' + (ry - 24) + 'h34" stroke="#7a5636" stroke-width="3.4" stroke-linecap="round"/>' + [[-8, '#7dbb5c'], [0, '#b9a24a'], [8, '#cc7a2b']].map(([dx, col]) => '<path d="M' + (rx + dx) + ' ' + (ry - 23) + 'v6" stroke="#6b4a2e" stroke-width="1.4"/><path d="M' + (rx + dx - 3.4) + ' ' + (ry - 17) + 'h6.8l-3.4 12z" fill="' + col + '"/>').join(''); }
  return s + '<ellipse cx="' + x + '" cy="' + (y - 4) + '" rx="' + (a + 20) + '" ry="' + (b + 24) + '" fill="transparent"/></g>';
}

const BASE = ['paillage', 'compost'];
const SOINS = ['ortie', 'prele', 'nichoir', 'oya', 'cuve', 'bocaux', 'mycor', 'plan', 'savoir'];
function shopCard(k) {
  const f = G.shopInfo(S, k), inf = FURN_INFO[k], nm = inf ? inf.n : MATS[k].n, extra = { atelier: ' Tu pourras y mettre en bocaux et, avec un séchoir, sécher la récolte.', sechoir: ' À installer dans l’atelier : 3 kg par jour (plus avec la compétence Séchage).', bocaux: ' Six bocaux par achat, à remplir à l’atelier.', cuve: ' 4 cuves au maximum.', poulailler: ' Trois poules : œufs, fiente pour le composteur, moins de limaces. Elles mangent les restes du jardin.' }[k] || '', d = inf ? inf.d : MATS[k].d + extra;
  return '<div class="amen-item' + (f.why && S.maxPlantings < f.unlock ? ' lock' : '') + '"><svg viewBox="0 0 80 80" aria-hidden="true">' + MATS[k].svg + '</svg><div><b>' + nm + '</b><p>' + d + '</p><small>' + (f.why ? f.why : 'Prix : ' + f.price + ' ginkgos' + (f.qty > 1 ? ' pour ' + f.qty : '')) + (f.owned > 0 ? ' · en réserve : ' + f.owned : '') + '</small>' + (f.why ? '' : '<div class="acts"><button type="button" class="btn sm primary" data-act="shop-buy" data-k="' + k + '"' + (f.can ? '' : ' disabled') + '>Acheter · ' + f.price + ' ginkgos' + (f.qty > 1 ? ' (×' + f.qty + ')' : '') + '</button></div>') + '</div></div>';
}
const SHOPCAT = [
  { id: 'base', n: 'Matériaux', d: 'Paillage et compost : la base d’un sol vivant. Tu en gagnes aussi en tondant, en taillant des trognes et avec ton composteur.', ks: ['paillage', 'compost', 'terreau'] },
  { id: 'soin', n: 'Soins, eau et savoir', d: 'Purin, prêle, eau et connaissances. Purin, prêle, nichoir, oya et cuve se fabriquent aussi avec la compétence Fabrication.', ks: ['ortie', 'prele', 'mycor', 'oya', 'cuve', 'plan', 'savoir'] },
  { id: 'faune', n: 'Faune et observation', d: 'Attire les animaux, puis observe-les : piège photo, mangeoire, abris et animaux de la ferme.', ks: ['piege', 'mangeoire', 'nichoir', 'hotel', 'boismort', 'pierres', 'mare', 'ruche', 'canard', 'poulailler', 'oies', 'moutons', 'chevres', 'vaches'] },
  { id: 'detente', n: 'Détente et décor', d: 'Aménage des coins agréables : on s’y repose, la famille est plus heureuse et le jardin plus beau.', ks: ['banc', 'cabane', 'treille', 'hamac', 'pergola'] },
  { id: 'atelier', n: 'Atelier et serres', d: 'Transformer et conserver la récolte, cultiver à l’abri.', ks: ['atelier', 'godet', 'nursery', 'bocaux', 'sechoir', 'serre', 'alveoles', 'grandeserre'] },
  { id: 'cartes', n: 'Cartes', d: 'Pochette découverte et recyclage des doubles.', ks: [] }
];
const SHOPCAT_Y = [
  { id: 'base', n: 'Gardiens · Matériaux', d: 'Les Gardiens mettent leurs réserves en commun : paillage et compost, la base d’un sol vivant. Tu en gagnes aussi en tondant et en taillant des trognes.', ks: ['paillage', 'compost'] },
  { id: 'atelier', n: 'Gardiens · Atelier et serres', d: 'Les Gardiens bâtissent : atelier, serres et cuves pour garder l’eau de pluie.', ks: ['atelier', 'serre', 'grandeserre', 'cuve'] },
  { id: 'soin', n: 'Semeurs · Semis et savoir', d: 'Les Semeurs partagent leurs godets, leur terreau et leur savoir-faire pour multiplier les plantes.', ks: ['terreau', 'godet', 'nursery', 'alveoles', 'plan', 'savoir'] },
  { id: 'cartes', n: 'Semeurs · Pochette', d: 'Pochette découverte des Semeurs et recyclage des doubles.', ks: [] },
  { id: 'myc', n: 'Mycéliens · Soins et conserves', d: 'Les Mycéliens soignent la terre et conservent la récolte : purins, mycorhizes, oyas, bocaux et séchoir.', ks: ['ortie', 'prele', 'mycor', 'oya', 'bocaux', 'sechoir'] },
  { id: 'faune', n: 'Veilleurs · Faune et observation', d: 'Les Veilleurs du Vivant attirent et observent les animaux : abris, mare, ruche et bêtes de ferme.', ks: SHOPCAT.find(c => c.id === 'faune').ks },
  { id: 'detente', n: 'Taverne · Détente et décor', d: 'Des coins où tous les peuples se retrouvent pour se reposer et partager un repas.', ks: ['banc', 'cabane', 'treille', 'hamac', 'pergola'] }
];
function openShop() {
  const SC = isY() ? SHOPCAT_Y : SHOPCAT;
  const tab = SC.some(c => c.id === ui.shopTab) ? ui.shopTab : 'base', cat = SC.find(c => c.id === tab);
  const sortK = a => a.filter(k => G.SHOP[k]).sort((a, b) => { const fa = G.shopInfo(S, a), fb = G.shopInfo(S, b), la = S.maxPlantings < fa.unlock ? 1 : 0, lb = S.maxPlantings < fb.unlock ? 1 : 0; return la - lb || fa.unlock - fb.unlock || G.SHOP[a] - G.SHOP[b]; });
  const nav = '<div class="shop-tabs" role="tablist">' + SC.map(c => { const dot = c.ks.some(k => G.SHOP[k] && G.shopInfo(S, k).can) || (c.id === 'cartes' && G.pochetteInfo(S).can); return '<button type="button" role="tab" class="pill' + (c.id === tab ? ' on' : '') + '" data-act="shop-tab" data-k="' + c.id + '">' + c.n + (dot ? ' <span class="shop-dot" aria-label="achat possible"></span>' : '') + '</button>'; }).join('') + '</div>';
  let h = '<p class="note-p">Tu as <b>' + GK(18) + (S.feves || 0) + ' ginkgos</b>. ' + (isY() ? 'Le Comptoir est le marché de la Communauté du Noyau : les quatre peuples y mettent leurs ressources en commun, et on y paie en noyaux de ginkgo. Tu les récoltes sur ton ginkgo, et tu en gagnes en ouvrant les colis, en réussissant les objectifs de Guildéon et en recyclant tes doubles.' : 'Tu en gagnes en ouvrant ton booster, en réussissant les objectifs de Guildéon et en recyclant tes doubles. Pas de vente de récolte : ce que tu cultives nourrit la famille.') + '</p>' + nav + '<p class="note-p">' + cat.d + '</p>';
  if (tab !== 'cartes') h += '<div class="amen-grid">' + sortK(cat.ks).map(shopCard).join('') + '</div>';
  else {
    h += '<h3 style="margin:10px 0 6px">Pochette découverte</h3><p class="note-p">Trois cartes : une plante rare ou oubliée que tu n’as pas encore, et deux autres espèces nouvelles. Une pochette par semaine.</p>' + (() => { const pf = G.pochetteInfo(S); return (pf.why ? '<p class="note-p"><small>' + pf.why + '</small></p>' : '') + '<div class="acts" style="justify-content:flex-start;margin:0 0 6px"><button type="button" class="btn sm primary" data-act="pochette"' + (pf.can ? '' : ' disabled') + '>Ouvrir une pochette · ' + pf.price + ' ginkgos</button></div>'; })() + '<h3 style="margin:14px 0 6px">Recycler les cartes en double</h3>';
    const dup = isY() ? [] : Object.keys(S.cards).map(Number).filter(id => S.cards[id] > 1);
    if (isY()) h += '<h3 style="margin:10px 0 6px">Tes doublons</h3><p class="note-p">Dans la Communauté du Noyau, une graine en trop ne se vend pas : elle se transmet. Envoie tes sachets en surplus à une autre communauté depuis la Tanière, onglet Transmission.</p>';
    else if (!dup.length) h += '<p class="note-p">Aucune carte en double pour l’instant. Les doublons de ta réserve se recyclent ici : commune ' + G.RECYCLE['Commune'] + ' ginkgos, peu commune ' + G.RECYCLE['Peu commune'] + ', rare ' + G.RECYCLE['Rare'] + ' par carte.</p>';
    else {
      const tot = dup.reduce((a, id) => a + G.recycleValue(S, id, S.cards[id] - 1), 0);
      h += '<p class="note-p">Commune ' + G.RECYCLE['Commune'] + ' ginkgos, peu commune ' + G.RECYCLE['Peu commune'] + ', rare ' + G.RECYCLE['Rare'] + ' par carte. On garde toujours un exemplaire.</p><div class="acts" style="justify-content:flex-start;margin:0 0 6px"><button type="button" class="btn sm primary" data-act="recycle-all">Recycler tous les doubles · +' + tot + ' ginkgos</button></div><div class="kit">' + dup.map(id => '<div class="ing"><span><b>' + P[id].name + '</b> <span class="k">· ×' + S.cards[id] + ' · ' + P[id].rarete.toLowerCase() + '</span></span><span class="acts" style="margin:0"><button type="button" class="btn sm" data-act="recycle1" data-pid="' + id + '">Recycler 1 · +' + G.recycleValue(S, id, 1) + '</button></span></div>').join('') + '</div>';
    }
  }
  modal(isY() ? 'Comptoir de la Communauté · ' + (S.feves || 0) + ' ginkgos' : 'Boutique · ' + (S.feves || 0) + ' ginkgos', h, true);
}


function decorPoulailler(x, y) {
  let s = '<g class="cmp" data-poulailler="1" role="button" tabindex="0" aria-label="Poulailler"><ellipse cx="' + x + '" cy="' + (y + 5) + '" rx="34" ry="10" fill="#000" opacity=".16"/>';
  s += '<path d="M' + (x - 22) + ' ' + y + 'v-18l22 -11 22 11v18l-22 11z" fill="#b97f4c"/><path d="M' + x + ' ' + (y + 11) + 'v-29l22 -11v29z" fill="#8f5f33"/>';
  s += '<path d="M' + (x - 26) + ' ' + (y - 20) + 'l26 -14 26 14" stroke="#8a3a2a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '<path d="M' + (x + 5) + ' ' + (y + 3) + 'v-10a5 5 0 0 1 10 -2v10z" fill="#3e2918"/>';
  [[-30, 8, '#f6efe0'], [-20, 14, '#c0652f'], [-36, 16, '#f6efe0']].forEach(([dx, dy, f], n) => { s += '<g transform="translate(' + (x + dx) + ' ' + (y + dy) + ')"><g class="duck d' + n + '"><ellipse cx="0" cy="2" rx="5" ry="1.8" fill="#000" opacity=".18"/><ellipse cx="0" cy="-3" rx="5.5" ry="4.2" fill="' + f + '" stroke="#8f7a54" stroke-width=".7"/><circle cx="4.6" cy="-7" r="2.6" fill="' + f + '" stroke="#8f7a54" stroke-width=".7"/><path d="M7 -7l3 1-3 .9z" fill="#e8892b"/><path d="M3.6 -10c.6-2 2.4-2 3-.4" stroke="#d2402c" stroke-width="1.4" fill="none"/></g></g>'; });
  return s + '<ellipse cx="' + x + '" cy="' + (y - 10) + '" rx="42" ry="30" fill="transparent"/></g>';
}
function openPoulailler() {
  const c = G.henInfo(S), pc = Math.round(c.eggs / c.cap * 100), m = G.dateOf(S.day).m, season = (m >= 3 && m <= 8) ? 'pleine ponte' : (m === 2 || m === 9) ? 'ponte ralentie' : 'ponte au plus bas (l’hiver, les jours courts)';
  modal('Poulailler', '<p class="note-p">' + (S.poulailler ? 'Les poules se baladent dans toute la forêt comestible ; si un renard rôde, elles grimpent aux arbres pour se mettre à l’abri. ' : '') + 'Elles mangent les restes du jardin (déchets en attente au composteur), pondent des œufs qui arrivent au garde-manger et laissent de la fiente qui va au composteur. Leur présence réduit un peu les attaques de limaces.</p><div class="sum"><div class="nm">Œufs au garde-manger : ' + c.eggs + ' / ' + c.cap + '</div><div class="bar"><i style="width:' + pc + '%"></i></div><div class="note-p">Saison : ' + season + ' · œufs pondus depuis le début : ' + Math.round(c.made) + '. Sans assez de restes à picorer, elles pondent deux fois moins.</div></div><p class="note-p">Utilise les œufs dans le garde-manger : ils apportent des protéines au repas (2 par personne et par repas au maximum).</p><div class="acts"><button type="button" class="btn sm" data-act="coop-move">Déplacer le poulailler</button><button type="button" class="btn sm primary" data-act="kitchen">Ouvrir le garde-manger</button></div>');
}
function decorCompost(x, y, level) {
  const w = 22, h = 16, f = Math.min(1, level);
  let s = '<g class="cmp" data-compost="1" role="button" tabindex="0" aria-label="Composteur"><ellipse cx="' + x + '" cy="' + (y + 4) + '" rx="' + (w + 8) + '" ry="9" fill="#000" opacity=".16"/>';
  s += '<path d="M' + (x - w) + ' ' + y + 'v-' + h + 'l' + w + ' -8 ' + w + ' 8v' + h + 'l-' + w + ' 8z" fill="#8a6a46"/><path d="M' + x + ' ' + (y + 8) + 'v-' + (h + 8) + '" stroke="#5f4630" stroke-width="2"/>';
  s += '<path d="M' + (x - w + 2) + ' ' + (y - h - 2) + 'l' + (w - 2) + ' -7 ' + (w - 2) + ' 7-' + (w - 2) + ' 7z" fill="#5a4030"/>';
  s += '<ellipse cx="' + (x - 6) + '" cy="' + (y - h - 4 - f * 3) + '" rx="' + (9 + f * 4) + '" ry="' + (4 + f * 2) + '" fill="#6a8a3a"/><ellipse cx="' + (x + 7) + '" cy="' + (y - h - 6 - f * 2) + '" rx="' + (7 + f * 3) + '" ry="3.6" fill="#8a6a2a"/>';
  s += '<path d="M' + (x - w) + ' ' + (y - 6) + 'l' + w + ' 8 ' + w + ' -8M' + (x - w) + ' ' + (y - 12) + 'l' + w + ' 8 ' + w + ' -8" stroke="#6b4c30" stroke-width="1.6" fill="none"/>';
  return s + '<ellipse cx="' + x + '" cy="' + (y - 8) + '" rx="' + (w + 12) + '" ry="' + (h + 16) + '" fill="transparent"/></g>';
}
function openCompost() {
  const c = G.compostInfo(S), pc = Math.min(100, Math.round(c.pts / c.kg * 100));
  modal('Composteur', '<p class="note-p">Les tiges, les épluchures et les restes de tes récoltes et de tes repas finissent ici, la fiente des canards de la mare et celle des poules du poulailler aussi. Le composteur transforme jusqu’à ' + fmt(c.rate, 1) + ' kg de déchets par jour : ' + fmt(c.kg, 1) + ' kg de déchets font 1 compost. Plus tu récoltes, plus tu en fabriques.</p><div class="sum"><div class="nm">Déchets en attente : ' + fmt(c.waste, 1) + ' kg</div><div class="bar"><i style="width:' + pc + '%"></i></div><div class="note-p">Prochain compost : ' + pc + ' % · fabriqués depuis le début : ' + c.made + ' · canards à la mare : ' + (c.ducks ? c.ducks + ' (+0,25 kg par jour chacun)' : 'aucun') + '</div></div><p class="note-p">Tu peux aussi acheter du compost à la boutique, ou fabriquer du paillage en tondant et en taillant des trognes.</p>');
}

const SKILL_SVG = {
  plantation: '<path d="M14 62h52" stroke="#6a4e39" stroke-width="5" stroke-linecap="round"/><path d="M40 60V34" stroke="#4f9a4a" stroke-width="3.6" stroke-linecap="round"/><path d="M40 40c-10-1-15-8-15-14 9 0 15 5 15 14zM40 34c10-1 15-8 15-14-9 0-15 5-15 14z" fill="#7dbb5c"/><path d="M58 30l10 12-14 6z" fill="#b08a52" stroke="#7a5636" stroke-width="1.4"/><path d="M63 36l8 22" stroke="#7a5636" stroke-width="3" stroke-linecap="round"/>',
  tonte: '<path d="M16 68h48" stroke="#6a4e39" stroke-width="4" stroke-linecap="round"/><g stroke="#4f9a4a" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M20 68q-2-12-6-20M32 68q0-16-2-26M44 68q2-18 6-30M56 68q-1-12 4-22"/></g><path d="M16 24q30-12 48 20" stroke="#9aa6ae" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M16 24L8 14" stroke="#8a6240" stroke-width="4.4" stroke-linecap="round"/>',
  bouture: '<path d="M40 12v36" stroke="#4f9a4a" stroke-width="4" stroke-linecap="round"/><path d="M40 26c-12-2-18-10-18-16 10 0 18 6 18 16zM40 38c12-2 18-10 18-16-10 0-18 6-18 16z" fill="#7dbb5c"/><path d="M40 52q-6 8-12 10M40 52v14M40 52q6 8 12 10" stroke="#b08a4a" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M22 50l36-6" stroke="#aab3ba" stroke-width="3.2" stroke-linecap="round"/>',
  greffe: '<path d="M30 72V42l-8-16M30 42l20-20" stroke="#7a5636" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M25 46l16-9" stroke="#e8d5a8" stroke-width="5"/><circle cx="54" cy="18" r="6" fill="#e0603a"/><circle cx="19" cy="21" r="5" fill="#f0b23a"/>',
  observation: '<path d="M14 28h12l5-8h18l5 8h12v36H14z" fill="#5f6e79"/><circle cx="40" cy="43" r="13" fill="#2a343c" stroke="#c9d4db" stroke-width="3"/><circle cx="40" cy="43" r="6" fill="#3d6a8a"/><circle cx="37" cy="40" r="2" fill="#fff" opacity=".8"/><rect x="58" y="32" width="6" height="4" rx="1.5" fill="#e8832a"/>',
  herboristerie: '<path d="M40 70V40" stroke="#4f9a4a" stroke-width="3.5" stroke-linecap="round"/><path d="M40 56c-10-2-14-8-14-14 8 0 14 6 14 14z" fill="#6aa84f"/><g fill="#f4c542"><circle cx="40" cy="22" r="6"/><circle cx="30" cy="28" r="6"/><circle cx="50" cy="28" r="6"/><circle cx="33" cy="38" r="6"/><circle cx="47" cy="38" r="6"/></g><circle cx="40" cy="31" r="5" fill="#d9733a"/>',
  cuisine: '<path d="M16 38h48l-4 26H20z" fill="#7a8a96"/><path d="M12 38h56" stroke="#5f6e79" stroke-width="5" stroke-linecap="round"/><path d="M30 28q-4-8 0-14M42 28q-4-8 0-14M54 28q-4-8 0-14" stroke="#c9d3d8" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 46h8M64 46h8" stroke="#5f6e79" stroke-width="4" stroke-linecap="round"/>'
};
const SKILL_ART = k => ({ trogne: MATS.trogne.svg, fabrication: MATS.ortie.svg, sechage: MATS.sechoir.svg, transformation: MATS.bocaux.svg })[k] || SKILL_SVG[k];
/* ---------- Atelier de fabrication : recyclage, soins du jardin et aménagements, tout au même endroit ---------- */
const RECIPE_D = { ortie: 'Engrais et fortifiant : remet d’aplomb une plante faible.', prele: 'Prévient les maladies des feuilles (champignons).', nichoir: 'Accueille les mésanges, qui mangent les chenilles.', oya: 'Pot en terre enterré qui arrose doucement les racines.', cuve: 'Récupère l’eau de pluie du toit.' };
function openFabrique() {
  const mt = S.mats || {}, d = S.dechets || 0, nl = G.litterLeft ? G.litterLeft(S) : 0, lv = G.skillLevel(S, 'fabrication'), wood = S.wood || 0;
  const cost = r => [r.paillage ? r.paillage + ' paillage' + (r.paillage > 1 ? 's' : '') : '', r.compost ? r.compost + ' compost' : ''].filter(Boolean).join(' + ');
  let h = '<p class="note-p">Ici, rien ne se jette : les déchets, le bois et les restes du jardin deviennent des outils pour la forêt.</p>';
  h += '<p class="note-p"><b>En réserve :</b> ' + d + ' déchet' + (d > 1 ? 's' : '') + ' · ' + fmt(wood, 1) + ' bûche' + (wood >= 2 ? 's' : '') + ' · ' + (mt.paillage || 0) + ' paillage' + ((mt.paillage || 0) > 1 ? 's' : '') + ' · ' + (mt.compost || 0) + ' compost · ' + (mt.godet || 0) + ' godet' + ((mt.godet || 0) > 1 ? 's' : '') + '</p>';
  const row = (t, sub, btn) => '<div class="tf-row"><div class="tf-h"><b>' + t + '</b> <span class="k">· ' + sub + '</span></div>' + btn + '</div>';
  const bt = (act, k, l, dis) => '<div class="acts" style="justify-content:flex-start;margin:4px 0 8px"><button type="button" class="btn sm' + (dis ? '' : ' primary') + '" data-act="' + act + '"' + (k ? ' data-k="' + k + '"' : '') + (dis ? ' disabled title="' + esc(dis) + '"' : '') + '>' + l + '</button>' + (dis ? ' <small class="k">' + esc(dis) + '</small>' : '') + '</div>';
  h += '<h3 style="margin:12px 0 6px">♻ Recyclage</h3>' + row('Godets de récupération', '2 déchets = 1 godet pour tes semis', bt('fab-pots', '', d >= 2 ? 'Transformer ' + (d - d % 2) + ' déchets en ' + Math.floor(d / 2) + ' godet' + (d >= 4 ? 's' : '') : 'Transformer en godets', d >= 2 ? '' : (nl > 0 ? 'Il faut 2 déchets : ramasse ceux du terrain.' : 'Il faut 2 déchets.')))
    + (nl > 0 ? '<div class="acts" style="justify-content:flex-start;margin:0 0 8px"><button type="button" class="btn sm" data-act="task" data-id="dechets">Ramasser les déchets du terrain (' + nl + ')</button></div>' : '');
  const rc = k => { const r = G.RECIPES[k], why = lv < r.lvl ? (lv < 1 ? 'Apprends d’abord la compétence Fabrication (Compétences, possible après ' + G.SKILLS.fabrication.req + ' plantations).' : 'Il faut le niveau ' + r.lvl + ' en Fabrication.') : (r.paillage || 0) > (mt.paillage || 0) ? 'Il te manque du paillage.' : (r.compost || 0) > (mt.compost || 0) ? 'Il te manque du compost.' : ''; return row(RECIPE_N[k], cost(r) + ' · ' + (RECIPE_D[k] || ''), bt('fab-craft', k, 'Fabriquer', why)); };
  h += '<h3 style="margin:12px 0 6px">🌿 Soins du jardin</h3>' + (lv < 1 ? '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm" data-act="skills">Voir les compétences ›</button></div>' : '') + ['ortie', 'prele'].map(rc).join('');
  h += '<h3 style="margin:12px 0 6px">🪵 Aménagements et abris</h3>' + Object.keys(G.FAB_BOIS).map(k => { const r = G.FAB_BOIS[k]; return row(r.n, r.wood + ' bûches · ' + r.d, bt('fab-wood', k, 'Fabriquer', wood < r.wood ? 'Il te faut ' + r.wood + ' bûches : ramasse du bois mort en forêt ou taille une trogne.' : '')); }).join('') + ['nichoir', 'oya', 'cuve'].map(rc).join('');
  h += '<p class="note-p"><small>Ce que tu fabriques rejoint ta barre de ressources : touche-le ensuite pour le poser au jardin. Les fabrications font progresser la compétence Fabrication (niveau ' + lv + ').</small></p>';
  modal('Atelier de fabrication', h);
}
const RECIPE_N = { ortie: 'Purin d’ortie', prele: 'Prêle', nichoir: 'Nichoir à mésanges', oya: 'Oya', cuve: 'Cuve' };
const SK_CAT = { plantation: 'culture', bouture: 'culture', greffe: 'culture', tonte: 'entretien', trogne: 'entretien', fabrication: 'entretien', cuisine: 'expertise', sechage: 'expertise', transformation: 'expertise', observation: 'expertise', herboristerie: 'expertise' };
const SK_ORDER = ['plantation', 'tonte', 'trogne', 'bouture', 'greffe', 'fabrication', 'sechage', 'transformation', 'cuisine', 'observation', 'herboristerie'];
function gardenerPortrait() {
  return '<svg viewBox="0 0 72 80" width="72" height="80" aria-hidden="true"><rect width="72" height="80" rx="14" fill="#e6efdc"/><path d="M14 80c0-16 10-24 22-24s22 8 22 24z" fill="#5f8f4a"/><path d="M28 56h16v24H28z" fill="#e9d9a8"/><path d="M24 66l4-10M48 66l-4-10" stroke="#3d6a34" stroke-width="3" stroke-linecap="round"/><circle cx="36" cy="38" r="13" fill="#f1c9a0"/><ellipse cx="36" cy="27" rx="25" ry="5.5" fill="#d9ad52"/><path d="M23 27c0-12 6-18 13-18s13 6 13 18z" fill="#e7bf63"/><path d="M23 25h26" stroke="#b9442f" stroke-width="3"/><circle cx="31" cy="38" r="1.6" fill="#2b2018"/><circle cx="41" cy="38" r="1.6" fill="#2b2018"/><path d="M31 44q5 4 10 0" stroke="#8a4b2d" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
}

/* ---------- la maison : profil du jardinier, tenues, famille, cellier ---------- */
const CELLAR_N = { confiture: 'Confiture', sirop: 'Sirop', pickles: 'Pickles', dessert: 'Dessert', tisane: 'Tisane séchée', conserve: 'Bocal', sec: 'Séché', panier: 'Panier frais' };
const CELLAR_E = { confiture: '🍓', sirop: '🍯', pickles: '🥒', dessert: '🥧', tisane: '🍵', conserve: '🫙', sec: '🌿', panier: '🧺' };
function roomImg(k) { let u = ''; try { u = window.V3D && V3D.interior ? V3D.interior(k) : ''; } catch (e) { u = ''; } return u ? '<img class="room" alt="' + (k === 'maison' ? 'L’intérieur de la maison' : 'Le cellier-cuisine') + '" src="' + u + '">' : ''; }
function portraitImg(who, sz) { let u = ''; try { u = window.V3D && V3D.portrait ? V3D.portrait(who) : ''; } catch (e) { u = ''; } return u ? '<img class="portrait" src="' + u + '" width="' + sz + '" height="' + Math.round(sz * 250 / 220) + '" alt="">' : ''; }
function cellarItems() {
  const out = [], seen = {};
  S.stock.forEach(it => { if (it.kg <= .03) return; const k = (it.keep ? it.keep : 'panier') + ':' + it.pid; (seen[k] = seen[k] || { t: it.keep === 'bocal' ? 'conserve' : it.keep === 'sec' ? 'sec' : 'panier', name: P[it.pid].name, kg: 0 }).kg += it.kg; });
  Object.values(seen).forEach(x => out.push(x));
  (S.cellar || []).forEach((x, i) => out.push({ t: x.k, name: x.name, n: x.n, i }));
  return out;
}

/* ---------- identité du jardinier (prénom, nom, jardinier / jardinière) ---------- */
const wAct = () => (S.team && S.team.act) || (S.gardener && S.gardener.g === 'f' ? 'f' : 'm');
const gF = () => wAct() === 'f';
function wName(k) { const T = S.team || {}, g = S.gardener || {}; if (k === 'guil') return (T.guil && T.guil.name) || 'Guildéon'; const e = T[k]; if (e && (e.first || e.last)) return (e.first || '') + (e.last ? ' ' + e.last : ''); if (g.first && k === (g.g === 'f' ? 'f' : 'm')) return g.first + (g.last ? ' ' + g.last : ''); return k === 'f' ? 'Jeanne' : 'Léon'; }
function gTitle(l) { if (isY()) { const n = G.TRAD_KEYS.filter(k => ((S.trad || {})[k] || 0) > 0).length; const V = G.VOIES[S.chosenTrad], b = V ? V.t + ', Relieur' : 'Relieur des peuples'; return n >= 4 ? b + ' · maître des quatre traditions' : n >= 2 ? b + ' · ' + n + ' traditions' : b; } const f = gF(); return l < 2 ? (f ? 'Apprentie jardinière-forêt' : 'Apprenti jardinier-forêt') : l < 5 ? (f ? 'Jardinière-forêt' : 'Jardinier-forêt') : l < 9 ? (f ? 'Jardinière-forêt confirmée' : 'Jardinier-forêt confirmé') : (f ? 'Maîtresse jardinière-forêt' : 'Maître jardinier-forêt'); }
function gName() { return wName(wAct()); }
const isY = () => !!(S && S.yali);
function tradHtml() {
  const T = S.trad || {}, Mt = S.met || {};
  return '<h3 class="gh">Les quatre traditions</h3><div class="trads">' + G.TRAD_KEYS.map(k => { const d = G.TRADS[k], on = (T[k] || 0) > 0; return '<div class="trad' + (on ? ' on' : '') + '"><b>' + d.n + '</b> <span class="k">' + (on ? pName() + ' connaît cette tradition' : (Mt[k] ? 'Rencontrée' : 'À découvrir')) + '</span><div class="k">' + d.refuge + ' · ' + d.d + '</div></div>'; }).join('') + '</div>';
}
function gForm(first) {
  const g = S.gardener || {};
  return '<div class="gform"><label>Prénom<input id="g-first" type="text" maxlength="20" value="' + esc(g.first || '') + '" placeholder="Prénom"></label><label>Nom<input id="g-last" type="text" maxlength="24" value="' + esc(g.last || '') + '" placeholder="Nom"></label>' +
    '<div class="wd-opts" style="margin:8px 0"><button type="button" class="btn sm' + (g.g !== 'f' ? ' primary' : '') + '" data-act="g-gender" data-g="m" data-ctx="' + (first ? 'c' : 'h') + '">Un jardinier</button><button type="button" class="btn sm' + (g.g === 'f' ? ' primary' : '') + '" data-act="g-gender" data-g="f" data-ctx="' + (first ? 'c' : 'h') + '">Une jardinière</button></div>' +
    '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="g-save">' + (first ? 'Commencer' : 'Enregistrer') + '</button></div></div>';
}
function gardenerCreate() { modal('Crée ton jardinier', '<p class="note-p">Qui va cultiver la forêt comestible ? Donne-lui un prénom et un nom. Tu pourras les changer plus tard dans la serre, onglet « Mon équipe ».</p>' + gForm(true)); }
function gardenerMaybeCreate() { if ($('layer').querySelector('.introm')) return; if (!S.gardener && !S.demo && !(S.maxPlantings > 0) && S.tuto && !S.tuto.done) { if (!S.prog) S.prog = { seen: {} }; render(); gardenerCreate(); } }

function harmonyHtml() {
  const H = G.harmony(S), nm = isY() ? 'Les peuples' : ((S.family || []).map(m => m.n).join(' et ') || 'La famille');
  if (!H.started) return '<div class="harm"><b>Harmonie du jardin</b><p class="note-p">Dès que ton jardin commence à être planté, ' + (isY() ? 'les peuples' : esc(nm)) + (isY() ? ' diront' : ' dira') + ' ce qu’il manque pour être pleinement ' + (isY() ? 'contentes' : 'content') + '.</p></div>';
  return '<div class="harm"><b>Harmonie du jardin : ' + H.score + ' %</b><div class="bar"><i style="width:' + H.score + '%"></i></div><p class="note-p">' + (H.happy ? esc(nm) + (isY() ? ' sont pleinement contentes' : ' sont pleinement contents') + ' : le jardin est équilibré et joli.' : esc(nm) + ' aimeraient encore :') + '</p>' + (H.tips.length ? '<ul class="harm-l">' + H.tips.slice(0, 4).map(t => '<li>' + t.text + ' <span class="k">+' + t.gain + ' points</span></li>').join('') + '</ul>' : '') + '</div>';
}
function openHouse(tab) {
  if (isY() && tab !== 'cellier') { openTable(); return; } /* mode peuples : plus de maison, tout se passe à la Table d’Abondance */
  ui.houseTab = tab === 'cellier' ? 'cellier' : 'famille'; const t = ui.houseTab, X = G.xpInfo(S);
  const title = gTitle(X.lvl);
  let h = isY() ? '' : '<div class="sk-tabs" role="tablist">' + [['famille', isY() ? 'Les peuples' : 'La famille'], ['cellier', 'Le cellier']].map(([k, n]) => '<button type="button" role="tab" aria-selected="' + (t === k) + '" class="sk-tab' + (t === k ? ' on' : '') + '" data-act="house-tab" data-t="' + k + '">' + n + '</button>').join('') + '</div>';
  h += roomImg(t === 'cellier' ? 'cellier' : 'maison');
  if (t === 'famille') {
    h += harmonyHtml();
    h += '<p class="note-p">' + (isY() ? 'Les quatre peuples vivent autour du jardin. Plus elles mangent de ta récolte, plus elles sont heureuses.' : 'Plus ils mangent de ton jardin, des repas variés, plus ils sont heureux.') + '</p><div class="fam">' + S.family.map((m, k) => { const img = isY() ? '' : k === 0 ? portraitImg('camille', 64) : k === 1 ? portraitImg('lea', 64) : ''; const tk = m.hist.filter(x => S.day - x.day < 1).reduce((a, b) => a + b.kcal, 0); return '<div class="fm' + (m.joy < 25 ? ' sad' : '') + '">' + (img || face(k, m.joy, 56)) + '<div><b>' + m.n + '</b> <span class="k">' + m.role + '</span><div class="bar"><i style="width:' + Math.round(m.joy) + '%"></i></div><span class="k">' + mood(m.joy) + ' · ' + tk + ' / ' + m.need + ' kcal aujourd’hui</span></div></div>'; }).join('') + '</div><div class="acts"><button type="button" class="btn sm primary" data-act="kitchen">' + ico('pot') + (isY() ? 'Cuisiner pour les peuples' : 'Cuisiner pour la famille') + '</button></div>' + (isY() ? tradHtml() : '');
  } else {
    const it = cellarItems(), groups = {}; it.forEach(x => (groups[x.t] = groups[x.t] || []).push(x));
    h += '<p class="note-p">Le cellier garde tes paniers, conserves et transformations de l’atelier.</p><div class="hearth"><b>🔥 Cheminée</b> · ' + fmt(S.wood || 0, 1) + ' bûches · ' + (S.fire ? 'allumée' : (G.dateOf(S.day).m >= 10 || G.dateOf(S.day).m <= 2 ? 'éteinte : coupe une trogne !' : 'éteinte (pas besoin en cette saison)')) + '<br><span class="k">En hiver, elle brûle une demi-bûche par jour. Chaque trogne coupée donne du bois, le bois mort aussi.</span></div><p class="note-p" hidden></p>';
    if (!it.length) h += '<p class="empty-f">Le cellier est vide. Récolte, puis transforme à l’atelier.</p>';
    else h += Object.keys(CELLAR_N).filter(k => groups[k]).map(k => '<h3 style="margin:10px 0 4px">' + CELLAR_E[k] + ' ' + CELLAR_N[k] + (k === 'panier' ? ' (à cuisiner vite)' : '') + '</h3><div class="cel">' + groups[k].map(x => '<span class="cel-i"><b>' + x.name + '</b> · ' + (x.kg != null ? fmt(x.kg, 2) + ' kg' : '×' + x.n + ' <button type="button" class="btn sm" data-act="cellar-use" data-i="' + x.i + '">Servir</button>') + '</span>').join('') + '</div>').join('');
    h += '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm" data-act="kitchen">Garde-manger et cuisine</button>' + ((S.atelier || S.yali) ? '<button type="button" class="btn sm" data-act="atelier">Atelier</button>' : '') + '</div>';
  }
  if (isY()) h += '<div class="acts" style="justify-content:center"><button type="button" class="btn sm" data-act="table-open">Retour à la Table d’Abondance</button></div>';
  modal(isY() ? 'Le cellier de la Taverne' : 'La maison', h, true);
}
function openSerre(tab) {
  if (S.gq && S.gq.cnt) S.gq.cnt.serre = (S.gq.cnt.serre || 0) + 1;
  ui.serreTab = tab || ui.serreTab || (S.nurs ? 'semis' : 'pots'); const t = ui.serreTab, X = G.xpInfo(S), title = gTitle(X.lvl);
  const nR = G.semsReady(S) ? ' (' + G.semsReady(S) + ' prêt' + (G.semsReady(S) > 1 ? 's' : '') + ')' : '', tabL = S.nurs ? [['semis', 'Nursery' + nR], ['pots', 'Plants prêts' + (Object.keys(S.cards || {}).length ? ' (' + Object.values(S.cards).reduce((a, b) => a + b, 0) + ')' : '')]] : [['pots', 'Planter'], ['semis', 'Semis' + nR]];
  let h = '<div class="sk-tabs" role="tablist">' + [].concat(tabL, [['bouture', 'Bouturage' + (G.cutsReady(S) ? ' (' + G.cutsReady(S) + ' prête' + (G.cutsReady(S) > 1 ? 's' : '') + ')' : '')], ['jardinier', S.yali ? 'Les Gardiens' : 'Mon équipe']]).map(([k, n]) => '<button type="button" role="tab" aria-selected="' + (t === k) + '" class="sk-tab' + (t === k ? ' on' : '') + '" data-act="serre-tab" data-t="' + k + '">' + n + '</button>').join('') + '</div>';
  h += roomImg('serre');
  if (t === 'pots') {
    const m = G.dateOf(S.day).m, ids = Object.keys(S.cards).map(Number).filter(pid => P[pid]), unl = G.unlocked(S);
    if (!ids.length) h += S.nurs ? '<p class="empty-f">Aucun jeune plant prêt pour l’instant. Sème des graines dans la nursery : quand elles ont germé, elles arrivent ici, prêtes à planter.</p><div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="serre-tab" data-t="semis">Aller à la nursery</button></div>' : '<p class="empty-f">Aucune plante en pot pour l’instant. Ouvre un booster (missions de Guildéon) pour en récolter.</p>';
    else {
      h += '<p class="note-p">Ici, tu plantes directement sur ton terrain : touche une plante en pot, puis choisis son emplacement dans le jardin.</p>';
      const rows = ids.map(pid => { const p = P[pid], ps = planSlots(pid), ok = ps.n > 0; return { pid, p, ok, ps }; }).sort((a, b) => (b.ok ? 1 : 0) - (a.ok ? 1 : 0) || a.p.name.localeCompare(b.p.name, 'fr'));
      h += '<div class="pots">' + rows.map(({ pid, p, ok, ps }) => '<button type="button" class="pot t-' + p.strate + (ok ? '' : ' wait') + '" data-act="gj-plant" data-pid="' + pid + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + '</b><span class="ps">× ' + (S.cards[pid] || 1) + ' · ' + (ok ? '<em>' + ps.n + ' place' + (ps.n > 1 ? 's' : '') + '</em>' : 'à planter plus tard') + '</span></button>').join('') + '</div>';
    }
    h += '<div class="acts" style="justify-content:flex-start;margin-top:10px"><button type="button" class="btn sm" data-act="gj-open">' + esc(actLabel()) + '</button></div>';
  } else if (t === 'semis') {
    if (S.nurs) {
      const mx = G.semMax(S), sd = Object.keys(S.seeds || {}).map(Number).filter(pid => P[pid]).sort((a, b) => P[a].name.localeCompare(P[b].name, 'fr')), gd = S.mats.godet || 0;
      ui._nm = { a: h.length };
      h += '<p class="note-p">Ici, tes <b>graines et tes noyaux</b> germent en godet. Touche « Semer » sur une graine : elle germe en <b>' + (S.yali ? 'quelques minutes' : '1 à 3 jours') + '</b>, puis récupère le jeune plant.</p>';
      h += '<p class="note-p" style="color:var(--ink)">' + G.semsOf(S).length + ' / ' + mx + ' places occupées · godets en réserve : <b>' + gd + '</b></p>' + (gd > 0 ? '' : '<div class="acts" style="justify-content:flex-start;margin:4px 0"><button type="button" class="btn sm primary" data-act="shop">Acheter des godets</button></div>');
      ui._nm.b = h.length;
      if (!sd.length) h += '<p class="empty-f">Tu n’as aucune graine pour l’instant. Ouvre un sachet (booster), cueille des plantes sauvages en forêt pour ramasser des graines locales, ou garde les graines de tes récoltes.</p>';
      else h += '<div class="cuts">' + sd.map(pid => { const p = P[pid], n = S.seeds[pid], d = G.germDays(p), kd = G.seedKind(p), cold = G.needsStrat(p) && !G.stratFree(S), fm = G.fridgeOf(S).length < G.fridgeMax(S), can = gd > 0 && G.semsOf(S).length < mx; return '<div class="cut t-' + p.strate + ((cold ? fm : can) ? '' : ' wait') + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + (n > 1 ? ' ×' + n : '') + '</b><small>' + (kd === 'noyau' ? 'noyau' : 'graine') + (cold ? ' · ❄ a besoin de froid' : ' · germe en ' + (S.yali ? G.germMins(S, p) + ' min' : d + ' j')) + '</small>' + (cold ? (fm ? '<button type="button" class="btn sm primary" data-act="nurs-fridge" data-pid="' + pid + '">Mettre au frigo</button>' : '<small>frigo plein</small>') : can ? '<button type="button" class="btn sm primary" data-act="nurs-sow" data-pid="' + pid + '">Semer</button>' : '<small>' + (gd > 0 ? 'nursery pleine' : 'plus de godet') + '</small>') + '</div>'; }).join('') + '</div>';
      ui._nm.c = h.length;
      /* le frigo : stratification */
      { const fr = G.fridgeOf(S), fx = G.fridgeMax(S);
        h += '<p class="note-p">Beaucoup d’arbres et d’arbustes ne germent qu’après un passage au froid (<b>stratification</b>) : mets-les au frigo, puis sème-les.'+'</p><p class="note-p" style="color:var(--ink)">' + fr.length + ' / ' + fx + ' places occupées</p>';
        if (!fr.length) h += '<p class="empty-f">Le frigo est vide. Les graines d’arbres et d’arbustes que tu possèdes ont un bouton « Mettre au frigo ».</p>';
        else h += '<div class="cuts">' + fr.map((c, k) => { const p = P[c.pid], rd = G.fridgeReady(S, c), tot = Math.max(1, c.ready - c.day), pc = c.rt ? Math.max(4, Math.min(100, Math.round(100 - (c.rt - Date.now()) / Math.max(1, c.rt - (c.t0 || c.rt - 600000)) * 100))) : Math.max(4, Math.min(100, Math.round((S.day - c.day) / tot * 100))), rl = c.rt ? Math.max(1, Math.ceil((c.rt - Date.now()) / 1000)) : 0, can = gd > 0 && G.semsOf(S).length < mx; if (c.rt && !rd) { clearTimeout(ui.semT); ui.semT = setTimeout(() => { if ($('layer').querySelector('.cuts')) openSerre(ui.serreTab || 'semis'); render(); }, Math.min(60000, rl * 1000 + 300)); } return '<div class="cut t-' + p.strate + (rd ? ' ok' : ' grow') + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + '</b>' + (rd ? (can ? '<button type="button" class="btn sm primary" data-act="nurs-sow" data-pid="' + c.pid + '">Semer (prête)</button>' : '<small>' + (gd > 0 ? 'nursery pleine' : 'plus de godet') + '</small>') : '<div class="bar"><i style="width:' + pc + '%"></i></div><small>❄ au froid : encore ' + (c.rt ? (rl > 90 ? Math.ceil(rl / 60) + ' minutes' : rl + ' secondes') : Math.max(1, c.ready - S.day) + ' jours') + '</small>') + '</div>'; }).join('') + '</div>'; }
    } else {
    h += '<p class="note-p">Au poste de semis, le jardinier récolte les graines d’une plante adulte de la forêt et les met en godet. Il y a <b>' + G.SEM_MAX + ' godets</b> ; la levée est bien plus longue qu’une bouture (8 jours, 12 pour un arbuste, 16 pour un arbre). Quand c’est levé, récupère la carte : elle est prête à planter.</p>';
    h += '<p class="note-p" style="color:var(--ink)">' + G.semsOf(S).length + ' / ' + G.SEM_MAX + ' godets occupés · terreau à semis : <b>' + (S.mats.terreau || 0) + '</b> · plaque alvéolée : <b>' + ((S.mats.alveoles || 0) > 0 ? 'oui' : 'non') + '</b></p>' + ((S.mats.terreau || 0) > 0 && (S.mats.alveoles || 0) > 0 ? '' : '<div class="acts" style="justify-content:flex-start;margin:4px 0"><button type="button" class="btn sm primary" data-act="shop">Acheter à la boutique</button></div>');
    }
    if (S.nurs) ui._nm.d = h.length;
    const sl = G.semsOf(S); if (sl.length) { h += '<h3 style="margin:8px 0 4px">' + (S.nurs ? 'En train de germer' : 'Dans la serre') + '</h3><div class="cuts">' + sl.map((c, k) => { const p = P[c.pid], rd = G.semReady(S, c), left = c.ready - S.day, tot = Math.max(1, c.ready - c.day), pc = Math.max(4, Math.min(100, Math.round((S.day - c.day) / tot * 100))), rl = c.rt ? Math.max(1, Math.ceil((c.rt - Date.now()) / 1000)) : 0; if (c.rt && !rd) { clearTimeout(ui.semT); ui.semT = setTimeout(() => { if ($('layer').querySelector('.cuts')) openSerre(ui.serreTab || 'semis'); render(); }, Math.min(60000, rl * 1000 + 300)); } return '<div class="cut t-' + p.strate + (rd ? ' ok' : ' grow') + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + '</b>' + (rd ? '<button type="button" class="btn sm primary" data-act="serre-sem-collect" data-k="' + k + '">Récupérer</button>' : '<div class="bar"><i style="width:' + pc + '%"></i></div><small>⏳ lève dans ' + (c.rt ? (rl > 90 ? Math.ceil(rl / 60) + ' minutes' : rl > 1 ? rl + ' secondes' : 'un instant') : left + ' jour' + (left > 1 ? 's' : '')) + '</small>') + '</div>'; }).join('') + '</div>'; if (G.semsReady(S) > 1) h += '<div class="acts" style="justify-content:flex-start;margin-top:8px"><button type="button" class="btn sm primary" data-act="serre-sem-all">Tout récupérer (' + G.semsReady(S) + ')</button></div>'; }
    if (S.nurs) {
      const m = ui._nm, pre = h.slice(0, m.a), intro = h.slice(m.a, m.b), seeds = h.slice(m.b, m.c), fridge = h.slice(m.c, m.d), germ = h.slice(m.d);
      h = pre + (germ || '<p class="empty-f">Rien ne germe pour l’instant : sème une graine ci-dessous.</p>') + '<h3 style="margin:14px 0 4px">Semer</h3>' + intro + seeds + '<details class="nfridge"' + (G.fridgeOf(S).length ? ' open' : '') + '><summary style="cursor:pointer;font-weight:700;margin:12px 0 4px">❄ Le frigo (graines d’arbres et d’arbustes)</summary>' + fridge + '</details>';
      h += '<details><summary style="cursor:pointer;font-weight:700;margin:12px 0 4px">Récolter des graines sur tes plantes</summary>';
    } else h += '<h3 style="margin:12px 0 4px">' + (S.nurs ? 'Récolter des graines sur tes plantes' : 'Plantes à semer') + '</h3>';

    const rs = []; S.grid.forEach((c, i) => { if (!c || c.treille || !P[c.pid]) return; rs.push({ i, p: P[c.pid], ck: G.semisCheck(S, i) }); });
    if (!rs.length) h += '<p class="empty-f">Aucune plante dans ta forêt pour l’instant : plante-en une, puis reviens quand elle aura grandi.</p>';
    else { rs.sort((a, b) => (b.ck.ok ? 1 : 0) - (a.ck.ok ? 1 : 0)); h += '<div class="cuts">' + rs.map(({ i, p, ck }) => '<div class="cut t-' + p.strate + (ck.ok ? '' : ' wait') + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + '</b>' + (ck.ok ? '<button type="button" class="btn sm primary" data-act="serre-sow" data-i="' + i + '">Semer (' + ck.days + ' j)</button>' : '<small>' + esc(ck.msg) + '</small>') + '</div>').join('') + '</div>'; }
    if (S.nurs) h += '</details>';
  } else if (t === 'bouture') {
    const lv = G.skillLevel(S, 'bouture');
    h += '<p class="note-p">Au poste de bouturage, le jardinier prélève un brin sur une vivace adulte de la forêt et le met en pot. Il lui faut quelques jours pour raciner ; quand la bouture est prête, récupère-la : tu gagnes une nouvelle carte de la même plante (deux au niveau 3), à planter dans la forêt.</p>';
    if (lv < 1) h += '<p class="empty-f">Compétence Bouture non acquise : débloque-la avec tes points de compétence.</p><div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="skills">Ouvrir les compétences</button></div>';
    else {
      const rows = []; S.grid.forEach((c, i) => { if (!c || c.treille || !P[c.pid]) return; const p = P[c.pid]; if (!['vivace', 'continue'].includes(p.kind) || p.strate === 'Arbre') return; const ck = G.boutureCheck(S, i); rows.push({ i, p, ck }); });
      h += '<p class="note-p" style="color:var(--ink)">Niveau de bouture : <b>' + lv + '</b> / 3 · une bouture met ' + G.CUT_DAYS[lv] + ' jours à raciner · ' + G.cutsOf(S).length + ' / ' + G.CUT_MAX + ' en pot · terreau à semis : <b>' + (S.mats.terreau || 0) + '</b> · plaque alvéolée : <b>' + ((S.mats.alveoles || 0) > 0 ? 'oui' : 'non') + '</b>.</p>' + ((S.mats.terreau || 0) > 0 && (S.mats.alveoles || 0) > 0 ? '' : '<div class="acts" style="justify-content:flex-start;margin:4px 0"><button type="button" class="btn sm primary" data-act="shop">Acheter à la boutique</button></div>');
      const cl = G.cutsOf(S); if (cl.length) { h += '<h3 style="margin:8px 0 4px">Dans la serre</h3><div class="cuts">' + cl.map((c, k) => { const p = P[c.pid], rd = S.day >= c.ready, left = c.ready - S.day, tot = Math.max(1, c.ready - c.day), pc = Math.max(4, Math.min(100, Math.round((S.day - c.day) / tot * 100))); return '<div class="cut t-' + p.strate + (rd ? ' ok' : ' grow') + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + (c.n > 1 ? ' ×' + c.n : '') + '</b>' + (rd ? '<button type="button" class="btn sm primary" data-act="serre-collect" data-k="' + k + '">Récupérer</button>' : '<div class="bar"><i style="width:' + pc + '%"></i></div><small>⏱ prête dans ' + left + ' jour' + (left > 1 ? 's' : '') + '</small>') + '</div>'; }).join('') + '</div>'; if (G.cutsReady(S) > 1) h += '<div class="acts" style="justify-content:flex-start;margin-top:8px"><button type="button" class="btn sm primary" data-act="serre-collect-all">Tout récupérer (' + G.cutsReady(S) + ')</button></div>'; }
      h += '<h3 style="margin:12px 0 4px">Plantes à bouturer</h3>';
      if (!rows.length) h += '<p class="empty-f">Aucune vivace dans ta forêt pour l’instant : plante-en une, puis reviens quand elle aura grandi.</p>';
      else { rows.sort((a, b) => (b.ck.ok ? 1 : 0) - (a.ck.ok ? 1 : 0)); h += '<div class="cuts">' + rows.map(({ i, p, ck }) => '<div class="cut t-' + p.strate + (ck.ok ? '' : ' wait') + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + '</b>' + (ck.ok ? '<button type="button" class="btn sm primary" data-act="serre-cut" data-i="' + i + '">Bouturer</button>' : '<small>' + esc(ck.msg) + '</small>') + '</div>').join('') + '</div>'; }
    }
  } else if (S.yali) {
    /* mode peuples : la nursery est celle des Gardiens du Noyau ; on y voit Mei et les Gardiens qui t’ont été confiés */
    const M = G.MEI, D = G.TRADS.gardiens, I = G.TRIBE_INTRO && G.TRIBE_INTRO.gardiens;
    h += '<div class="fy-card" style="margin-top:10px">' + (portraitImg('mei', 96) || '') + '<div class="fy-id"><b>' + esc(M.n) + '</b><span>' + esc(M.t) + '</span><strong>' + esc(D.g) + '</strong></div></div>';
    if (I && I.lead) h += '<p class="tr-lead">' + esc(I.lead) + '</p>';
    h += '<p class="note-p">' + esc(M.d) + '</p>' + (M.tip ? '<p class="tr-tip">💡 ' + esc(M.tip) + '</p>' : '');
    h += habWith('gardiens');
  } else {
    const o = S.outfit || {}, main = wAct(), sel = ui.teamSel || main, T = S.team || {};
    const nm = k => wName(k), role = k => k === 'guil' ? (k === main ? 'Compagnon au jardin' : 'Compagnon du jardin') : (k === 'f' ? 'Jardinière' : 'Jardinier') + (k === main ? ' · au jardin' : '');
    h += '<div class="team">' + ['m', 'f', 'guil'].map(k => '<button type="button" class="tm' + (sel === k ? ' on' : '') + '" data-act="team-sel" data-k="' + k + '"><b>' + esc(nm(k)) + '</b><span>' + role(k) + '</span></button>').join('') + '</div>';
    h += '<canvas id="tv" class="tv" aria-label="Personnage en 3D : glisse pour le faire tourner"></canvas><p class="note-p" style="text-align:center;margin:2px 0 8px">Glisse pour le faire tourner.</p>';
    h += '<div class="hs-head" style="margin-top:4px"><div class="sk-id"><b>' + esc(nm(sel)) + '</b><span>' + (sel === main ? title : role(sel)) + '</span>' + (sel === main ? '<strong>Niveau ' + X.lvl + '</strong><div class="bar"><i style="width:' + Math.round(X.into / X.need * 100) + '%"></i></div><small class="sk-xp">' + X.into + ' / ' + X.need + ' XP</small><div class="acts" style="justify-content:flex-start;margin-top:8px"><button type="button" class="btn sm" data-act="skills">Compétences</button></div>' : '<small class="sk-xp">' + (sel === 'guil' ? 'Une petite boule orange qui rebondit dans le jardin. Il fait les mêmes tâches que le jardinier.' : sel === 'f' ? 'Elle fait les mêmes tâches que le jardinier.' : 'Il fait les mêmes tâches que la jardinière.') + ' Ta progression (niveau, compétences) reste commune.</small><div class="acts" style="justify-content:flex-start;margin-top:8px"><button type="button" class="btn sm primary" data-act="team-pick" data-k="' + sel + '">Envoyer ' + esc(nm(sel)) + ' au jardin</button></div>') + '</div></div>';
    h += '<h3 style="margin:12px 0 6px">Identité</h3>';
    if (ui.teamEdit === sel) h += sel === 'guil' ? '<div class="gform"><label>Nom<input id="t-first" type="text" maxlength="20" value="' + esc(nm('guil')) + '"></label><div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="team-save" data-k="guil">Enregistrer</button> <button type="button" class="btn sm" data-act="team-cancel">Annuler</button></div></div>' : '<div class="gform"><label>Prénom<input id="t-first" type="text" maxlength="20" value="' + esc(sel === main ? ((S.gardener || {}).first || '') : ((T[sel] || {}).first || nm(sel))) + '"></label><label>Nom<input id="t-last" type="text" maxlength="24" value="' + esc(sel === main ? ((S.gardener || {}).last || '') : ((T[sel] || {}).last || '')) + '"></label><div class="acts" style="justify-content:flex-start"><button type="button" class="btn sm primary" data-act="team-save" data-k="' + sel + '">Enregistrer</button> <button type="button" class="btn sm" data-act="team-cancel">Annuler</button></div></div>';
    else h += '<p class="note-p" style="color:var(--ink)">Nom actuel : <b>' + esc(nm(sel)) + '</b> <button type="button" class="btn sm" data-act="team-edit" data-k="' + sel + '">Changer le nom</button></p>';
    if (sel === 'm') {
      h += '<h3 style="margin:12px 0 6px">Garde-robe</h3><p class="note-p">' + (season4() === 'winter' ? 'Il fait froid : le bonnet et le manteau tiennent chaud.' : season4() === 'summer' ? 'Plein soleil : le chapeau de paille protège.' : 'Habille ton jardinier comme tu veux.') + ' Le personnage de la visionneuse change tout de suite.</p>';
      Object.keys(G.OUTFIT).forEach(sl => { const d = G.OUTFIT[sl]; h += '<div class="wd-row"><span class="wd-n">' + d.n + '</span><span class="wd-opts">' + d.o.map(([id, nm2]) => '<button type="button" class="btn sm' + ((o[sl] || d.o[0][0]) === id ? ' primary' : '') + '" data-act="outfit" data-slot="' + sl + '" data-id="' + id + '">' + nm2 + '</button>').join('') + '</span></div>'; });
    } else if (sel === 'f') h += '<p class="note-p">Les tenues de la jardinière arrivent bientôt.</p>';
    setTimeout(() => { try { const cv = $('tv'); if (cv && window.V3D && V3D.viewer) { if (ui.viewer) ui.viewer.dispose(); ui.viewer = V3D.viewer(cv, sel, (S.outfit || {}).tenue || 'auto'); } } catch (e) {} }, 30);
  }
  modal(S.nurs ? 'La nursery des Gardiens' : 'La serre du jardinier', h, true);
}
function season4() { const m = G.dateOf(S.day).m; return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter'; }

/* ---------- fenêtre du jardinier : missions de saison, sans icônes ---------- */
const GJ_SEASON = {
  spring: ['Printemps', 'Les semis et les plantations démarrent : on met en terre, on paille, on surveille l’eau.'],
  summer: ['Été', 'Arrosages, récoltes et tontes rythment les journées : arrose tôt le matin ou le soir.'],
  autumn: ['Automne', 'La meilleure saison pour planter les arbres et arbustes : les racines s’installent avant l’hiver. Le bois mort commence à tomber.'],
  winter: ['Hiver', 'Taille des arbres, coupe des trognes et bois mort : c’est la saison du bois de chauffage pour la cheminée.']
};
/* ---------- champs de monoculture ---------- */
function fieldClick(kind, k) {
  const F = G.fieldsOf(S)[k]; if (!F) return;
  if (kind === 'fbuy') {
    const pr = G.FIELD_PRICE[k], ok = (S.feves || 0) >= pr;
    modal('Racheter le champ ' + (k + 1), '<p class="note-p">Une grande parcelle à cultiver en monoculture : une seule espèce sur tout le champ, semée et récoltée d’un coup. Ça rapporte beaucoup de nourriture, mais attention : la monoculture attire les ravageurs et fatigue le sol si tu replantes la même chose. Alterne les cultures.</p><p class="note-p"><b>Prix : ' + pr + ' ginkgos</b> · tu en as ' + (S.feves || 0) + '.</p><div class="acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="field-buy" data-k="' + k + '"' + (ok ? '' : ' disabled') + '>Racheter · ' + pr + ' ginkgos</button><button type="button" class="btn" data-act="close">Plus tard</button></div>');
    return;
  }
  if (kind === 'fsow') {
    const m = G.dateOf(S.day).m, MN = ['', 'jan.', 'fév.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    let h = '<p class="note-p">Quelle culture veux-tu semer sur tout le champ ' + (k + 1) + ' ? ' + (F.last ? 'La dernière récolte était du ' + G.FCROPS[F.last].n.toLowerCase() + ' : change de culture pour ne pas épuiser le sol.' : '') + '</p><div class="kit">';
    h += Object.keys(G.FCROPS).map(c => { const cr = G.FCROPS[c], now = cr.m.includes(m + 1); return '<div class="ing"><span><b>' + cr.e + ' ' + cr.n + '</b> <span class="k">· semis ' + cr.m.map(x => MN[x]).join('-') + ' · ' + cr.days + ' jours · ~' + cr.kg + ' kg</span><br><small>' + cr.d + (F.last === c ? ' <b>(sol fatigué)</b>' : '') + '</small></span><button type="button" class="btn sm' + (now ? ' primary' : '') + '" data-act="field-sow" data-k="' + k + '" data-c="' + c + '"' + (now ? '' : ' disabled') + '>' + (now ? 'Semer' : 'Hors saison') + '</button></div>'; }).join('');
    modal('Semer le champ ' + (k + 1), h + '</div>'); return;
  }
  if (kind === 'fready') { fieldDo('harvest', k); }
}
function fieldDo(what, k, c) {
  const run = () => {
    if (what === 'sow') { const r = G.fieldSow(S, k, c); toast(r.ok ? G.FCROPS[c].n + ' semé sur le champ.' : r.msg); }
    else { const r = G.fieldHarvest(S, k); toast(r.ok ? 'Récolte : ' + fmt(r.kg, 1) + ' kg de ' + r.name.toLowerCase() + ' au garde-manger.' + (r.notes.length ? ' ' + r.notes.join(' ') : '') : r.msg); }
    save(); render();
  };
  if (!charsLive || !walk.N || !$('garden')) { run(); return; }
  if (queueTrip('field-' + what + '-' + k, run, true)) toast('Le jardinier part au champ.');
}

/* ---------- la forêt ---------- */
function forestAct(kind, k) {
  if (kind === 'sauv') { openAct('sauvages'); return; }
  if (kind === 'obs') { openCam(); return; }
  if (kind === 'info') { forestInfo(); return; }
  if (kind === 'tree') { openTree(k); return; }
  if (kind === 'mush') { if (!G.mushSpots(S).find(q => q.id === k)) { toast('Il a disparu : il n’a pas tenu plus de quelques jours.'); forestRefresh(); return; } ui.mushSel = k; ui.sel = -1; render(); return; }
  if (kind === 'basket') { openBasket(); return; }
  if (kind === 'guide') { openGuide(); return; }
  if (kind === 'fauna') { openFauna(); return; }
  if (kind === 'animal') { openAnimal(k); return; }
}
/* cueillette de champignons : le jardinier y va (sablier sur le champignon), puis la récolte part au garde-manger */
const MUSH_PEND = {};
function mushDone(id) { if (!MUSH_PEND[id]) return; const t = MUSH_PEND[id]; delete MUSH_PEND[id]; clearTimeout(t.h); const r = G.mushPick(S, id); toast(r.ok ? 'Champignon cueilli : il est dans ton garde-manger (' + G.mushOf(S).basket.length + '). Fais-le contrôler avant de le cuisiner.' : r.msg); forestRefresh(); }
function mushQueue(id) {
  if (MUSH_PEND[id]) { toast('Le jardinier s’en occupe déjà.'); return; }
  const M = G.mushOf(S); if (M.sick > S.day) { toast('Tu te remets encore de ton intoxication : repos jusqu’au jour ' + M.sick + '.'); return; }
  if (M.basket.length + Object.keys(MUSH_PEND).length >= 12) { toast('Le garde-manger est plein de champignons : fais-les contrôler ou cuisine-les d’abord.'); return; }
  MUSH_PEND[id] = { h: setTimeout(() => mushDone(id), 4500) }; toast('Le jardinier part cueillir le champignon…'); if (window.V3D && V3D.forestRefresh) V3D.forestRefresh();
}
function mushFlush() { Object.keys(MUSH_PEND).forEach(mushDone); }
function forestRefresh() { save(); render(); if (window.V3D && V3D.forestRefresh) V3D.forestRefresh(); }
const TOXL = ['Comestible', 'Immangeable', 'Toxique', 'Mortel'], TOXC = ['#3f8a3a', '#9a7a2a', '#c0602a', '#b02020'], MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
function monthsTxt(ms) { return ms.map(m => MOIS[m - 1]).join(', '); }
function mushVerdict(M) { return '<span class="k" style="display:inline-block;padding:2px 9px;border-radius:9px;background:' + TOXC[M.tox] + ';color:#fff;font-weight:700">' + (M.tox === 0 ? 'Comestible' : M.tox === 1 ? 'Immangeable (amer)' : M.tox === 2 ? 'Toxique' : 'Mortel') + '</span>'; }
const MUSH_WARN = '<p class="note-p" style="font-size:.85em;opacity:.8">Dans la vraie vie, ne mange jamais un champignon sans l’avoir fait contrôler par un pharmacien ou une association de mycologie. Une seule erreur peut être mortelle.</p>';
function forestInfo() {
  const h = G.forestHealth(S), B = G.mushOf(S), kn = Object.keys(B.known).length;
  modal('La forêt', '<p class="note-p">Un coin de forêt à observer, loin du jardin. On y vient surtout pour <b>chercher des champignons</b> : ils poussent selon la saison, la pluie et l’arbre sous lequel ils vivent.</p><div class="sk-stats"><div><b>' + kn + '/' + Object.keys(G.MUSH).length + '</b><span>Espèces identifiées</span></div><div><b>' + h.grand + '/' + h.total + '</b><span>Grands arbres</span></div><div><b>' + Object.keys(G.faunaOf(S)).length + '/' + G.FOREST_MAXFAUNA + '</b><span>Animaux accueillis</span></div><div><b>' + B.basket.length + '</b><span>Dans le panier</span></div></div><p class="note-p"><b>Cueillette :</b> touche un 🍄 pour voir à quoi il ressemble. Tu peux le noter dans ton carnet, ou le cueillir. Au retour, fais contrôler le panier à la pharmacie : les toxiques sont écartés et tu apprends à les reconnaître.<br><b>Replantation :</b> quelques châtaigniers et noyers seulement (' + G.FOREST_MAXPLANT + ' au plus), ' + G.FOREST_PLANT + ' ginkgos le jeune plant.<br><b>Animaux :</b> tu peux en accueillir ' + G.FOREST_MAXFAUNA + ' au plus, quand la forêt leur convient.</p>' + MUSH_WARN);
}
function openMush(id) {
  const o = G.mushSpots(S).find(q => q.id === id); if (!o) { toast('Il a disparu : il n’a pas tenu plus de quelques jours.'); forestRefresh(); return; }
  const M = G.MUSH[o.sp], B = G.mushOf(S), kn = !!B.known[o.sp], sick = B.sick > S.day;
  let h = '<ul class="note-p" style="margin:.2em 0 .6em 1.1em;padding:0">' + M.t.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';
  if (kn) h = '<p class="note-p"><b>' + esc(M.n) + '</b> <i>(' + esc(M.lat) + ')</i> ' + mushVerdict(M) + '</p>' + h + '<p class="note-p">' + esc(M.info) + (M.twin.length ? '<br><b>Sosies :</b> ' + M.twin.map(t => G.MUSH[t].n.toLowerCase()).join(', ') + '.' : '') + '</p>';
  else h = '<p class="note-p">Tu ne l’as jamais fait identifier. Regarde bien :</p>' + h + '<p class="note-p">Tu peux le <b>noter dans ton carnet</b>, ou le <b>cueillir</b> et faire contrôler ton panier à la pharmacie.</p>';
  h += '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="mush-pick" data-id="' + id + '"' + (sick ? ' disabled' : '') + '>Cueillir</button><button type="button" class="btn" data-act="mush-look" data-id="' + id + '">Noter dans le carnet</button></div>' + (sick ? '<p class="note-p">Tu te remets d’une intoxication : plus de cueillette jusqu’au jour ' + B.sick + '.</p>' : '') + MUSH_WARN;
  modal(kn ? M.n : 'Un champignon inconnu', h);
}
function openBasket() {
  const B = G.mushOf(S), L = G.basketSummary(S); let h;
  if (!L.length) h = '<p class="note-p">Ton panier est vide. Cherche des 🍄 en forêt.</p>';
  else h = '<div class="kit">' + L.map(r => { const M = G.MUSH[r.sp]; return '<div class="ing"><span><b>' + (r.known ? esc(M.n) : 'Champignon inconnu') + '</b> <span class="k">× ' + r.n + '</span>' + (r.known ? ' ' + mushVerdict(M) : '<br><span class="k">' + esc(M.t[0]) + '</span>') + '</span></div>'; }).join('') + '</div><div class="acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="basket-check">Faire contrôler à la pharmacie (gratuit)</button><button type="button" class="btn" data-act="basket-cook">Cuisiner sans contrôle</button></div><p class="note-p"><b>Pharmacie :</b> les toxiques sont écartés, les espèces sont identifiées (+1 ginkgo par nouvelle espèce).<br><b>Sans contrôle :</b> si une seule espèce toxique se cache dans le panier, c’est l’intoxication : jusqu’à 5 jours de repos.</p>';
  modal('Panier de champignons', h + MUSH_WARN);
}
function openGuide() {
  const keys = Object.keys(G.MUSH), B = G.mushOf(S), seen = keys.filter(k => B.seen[k] || B.known[k]);
  let h = '<p class="note-p">' + Object.keys(B.known).length + ' espèces identifiées sur ' + keys.length + '. Les fiches s’ouvrent quand tu fais contrôler ta cueillette.</p>';
  h += seen.length ? '<div class="kit">' + seen.map(k => { const M = G.MUSH[k], kn = !!B.known[k]; return '<div class="ing" style="display:block"><b>' + (kn ? esc(M.n) : 'Espèce notée, à identifier') + '</b>' + (kn ? ' <i class="k">' + esc(M.lat) + '</i> ' + mushVerdict(M) : '') + '<br><span class="k">' + M.t.map(esc).join(' ') + '</span>' + (kn ? '<br><span class="k"><b>Saison :</b> ' + monthsTxt(M.m) + ' · <b>Vit près de :</b> ' + M.h.map(x => ({ pre: 'prairie et lisière', bois: 'bois mort', any: 'sol de la forêt' }[x] || (G.TSP[x] ? G.TSP[x].n.toLowerCase() : x))).join(', ') + '<br>' + esc(M.info) + '</span>' : '') + '</div>'; }).join('') + '</div>' : '<p class="note-p">Tu n’as encore rien noté. Touche un 🍄 en forêt.</p>';
  modal('Guide des champignons', h + MUSH_WARN);
}
function openFauna() {
  const f = G.faunaOf(S), n = Object.keys(f).length;
  modal('Accueillir des animaux', '<p class="note-p">' + n + ' sur ' + G.FOREST_MAXFAUNA + ' animaux accueillis. Un refuge coûte quelques ginkgos (tu en as ' + (S.feves || 0) + ').</p><div class="kit">' + Object.keys(G.ANI).map(k => { const a = G.ANI[k], inn = f[k] !== undefined, ok = !a.need || a.need(S); return '<div class="ing"><span><b>' + a.n + '</b> <span class="k">· ' + (inn ? 'installé' : a.cost + ' ginkgos') + '</span><br><span class="k">' + esc(inn ? a.fact : a.why) + '</span></span>' + (inn ? '<button type="button" class="btn sm" data-act="fauna-watch" data-k="' + k + '">Observer</button>' : '<button type="button" class="btn sm primary" data-act="fauna-welcome" data-k="' + k + '"' + (ok && n < G.FOREST_MAXFAUNA && (S.feves || 0) >= a.cost ? '' : ' disabled') + '>Accueillir</button>') + '</div>'; }).join('') + '</div>');
}
function openAnimal(k) {
  const a = G.ANI[k]; if (!a) return; modal(a.n, '<p class="note-p">' + esc(a.fact) + '</p><div class="acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="fauna-watch" data-k="' + k + '">L’observer</button></div>');
}
function openTree(k) {
  const o = G.forestOf(S).slots[k], st = G.slotState(S, k), sp = o.sp && G.TSP[o.sp]; let h = '';
  const hosted = sp ? Object.keys(G.MUSH).filter(m => G.MUSH[m].h.includes(o.sp)) : [], B = G.mushOf(S);
  if (st.st === 'grand') {
    h += '<p class="note-p"><b>' + sp.n + '</b> adulte' + (o.pl ? ' (replanté)' : '') + '. Ses racines vivent en symbiose avec des champignons : <b>' + hosted.length + ' espèces</b> peuvent pousser à son pied' + (hosted.filter(m => B.known[m]).length ? ', dont ' + hosted.filter(m => B.known[m]).map(m => G.MUSH[m].n.toLowerCase()).join(', ') : '') + '.</p><p class="note-p">Un grand arbre se laisse vivre : ici, on observe et on cueille, on ne coupe pas.</p>';
    modal(sp.n, h);
  } else if (st.st === 'jeune') { modal('Jeune ' + sp.n.toLowerCase(), '<p class="note-p">Planté il y a ' + (S.day - o.day) + ' jours : il est à ' + Math.round(st.g * 100) + ' % de sa croissance. Encore ' + Math.max(1, Math.ceil(sp.days * (1 - st.g))) + ' jours avant d’être un grand arbre.</p><div class="bar"><i style="width:' + Math.round(st.g * 100) + '%"></i></div>'); }
  else {
    const used = G.forestOf(S).slots.filter(q => q.pl).length;
    h += '<p class="note-p">' + (st.st === 'souche' ? 'Une souche rejette ici : le bois mort abrite champignons et insectes.' : 'Un emplacement vide.') + ' Tu peux y replanter un <b>châtaignier</b> ou un <b>noyer</b> (' + used + '/' + G.FOREST_MAXPLANT + ' replantés). <b>' + G.FOREST_PLANT + ' ginkgos</b> le jeune plant · tu en as ' + (S.feves || 0) + '.</p><div class="kit">' + G.PLANTABLE.map(s => '<div class="ing"><span><b>' + G.TSP[s].n + '</b> <span class="k">· ' + G.TSP[s].days + ' jours pour devenir grand</span></span><button type="button" class="btn sm primary" data-act="tree-plant" data-k="' + k + '" data-sp="' + s + '"' + ((S.feves || 0) >= G.FOREST_PLANT && used < G.FOREST_MAXPLANT ? '' : ' disabled') + '>Planter</button></div>').join('') + '</div>';
    modal(st.st === 'souche' ? 'Souche à replanter' : 'Replanter un arbre', h);
  }
}

function gjHg() { return '<svg class="gj-hg" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><g><path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" fill="none" stroke="#7a4a1e" stroke-width="1.8" stroke-linecap="round"/><path d="M8.6 5.2h6.8L12 10zM9.4 19.4L12 15.6l2.6 3.8z" fill="#e8c15a"/></g></svg>'; }
function gjClock() { const left = Math.ceil(gjRemain()), el = GJ.cur ? (Date.now() - GJ.cur.t0) / 1000 : 0, pc = Math.max(5, Math.min(96, Math.round(el / (el + left) * 100))); return '<div class="bar gj-bar"><i data-gjbar style="width:' + pc + '%"></i></div><span class="gj-clock">⏱ encore environ <b data-gjt>' + left + '</b> s · vitesse ×' + String(gSpeed().toFixed(1)).replace('.', ',') + '</span>'; }
function gjHelpers() {
  const main = wAct ? wAct() : 'm', names = ['m', 'f', 'guil'].filter(k => k !== main), all = names.map(k => ({ k, n: wName(k) })).concat([{ k: 'fam', n: 'La famille' }]);
  const dayKey = S.day, used = (S.help && S.help.day === dayKey) ? S.help.by : [];
  return '<div class="gj-help"><b>Demander un coup de main</b><div>' + all.map(o => { const on = GJ.helpers[o.k], us = used.includes(o.k) && !on; return '<button type="button" class="btn sm' + (on ? ' primary' : '') + '" data-act="gj-help" data-k="' + o.k + '"' + (on || us ? ' disabled' : '') + '>' + esc(o.n) + (on ? ' aide déjà' : us ? ' · déjà sollicité aujourd’hui' : ' · +45 %') + '</button>'; }).join('') + '</div></div>';
}
function gjQueue() {
  const E = gEtas().filter(e => !e.cur); if (!E.length) return '';
  return '<div class="gj-q">' + E.slice(0, 8).map((e, n) => '<div class="gj-qi">' + gjHg() + '<b>' + esc(e.label || 'Tâche') + '</b><span class="gj-clock">⏱ <b data-gjeta="q' + n + '">' + Math.ceil(e.eta) + '</b> s</span></div>').join('') + (E.length > 8 ? '<div class="note-p">… et ' + (E.length - 8) + ' autres</div>' : '') + '</div>';
}
function gjRunBox(busy) {
  if (!busy) return ''; const lb = GJ.cur ? GJ.cur.label : 'Tâche en cours';
  const inList = GJ.cur && GJ.cur.id && G.buildTasks(S).all.some(x => x.id === GJ.cur.id);
  return '<div class="gj-run">' + (inList ? '' : '<div class="gj-row gj-pend gj-cur">' + gjHg() + '<b>' + esc(lb) + '</b>' + gjClock() + '</div>') + gjHelpers() + '' + gjQueue() + '<p class="note-p">Touche d’autres icônes ou tâches : le jardinier les enchaîne dans l’ordre. Plus de compétences, plus vite.</p></div>';
}
function gjTick() {
  const tk = setInterval(() => {
    if (!layerAlive('.gj')) { clearInterval(tk); return; }
    const b = gBusyNow(), shown = !!document.querySelector('#layer .gj-run');
    if (b !== shown) { clearInterval(tk); openGardener(); return; }
    if (b) { const E = gEtas(); E.forEach(q => { const el = q.id && document.querySelector('#layer [data-gjeta="' + q.id + '"]'); if (el) el.textContent = Math.ceil(q.eta); }); E.filter(q => !q.cur).forEach((q, n) => { const el = document.querySelector('#layer [data-gjeta="q' + n + '"]'); if (el) el.textContent = Math.ceil(q.eta); }); const e = GJ.cur && document.querySelector('#layer [data-gjt]'), br = document.querySelector('#layer [data-gjbar]'); if (e) { const left = Math.ceil(gjRemain()), el = (Date.now() - GJ.cur.t0) / 1000; e.textContent = left; if (br) br.style.width = Math.max(5, Math.min(96, Math.round(el / (el + left) * 100))) + '%'; } }
  }, 700);
}
function ficheY() {
  const X = G.xpInfo(S), k0 = S.chosenTrad, T0 = G.TRADS[k0] || {}, tr = S.trad || {}, sk = G.skillList(S).filter(x => x.lv > 0);
  const img = portraitImg('gardener', 118) || gardenerPortrait();
  let h = '<div class="fy-card">' + img + '<div class="fy-id"><b>' + esc(pName()) + '</b><span>' + esc(gTitle(X.lvl)) + '</span><strong>Niveau ' + X.lvl + '</strong><div class="bar"><i style="width:' + Math.round(X.into / X.need * 100) + '%"></i></div><small class="sk-xp">' + Math.round(X.into) + ' / ' + Math.round(X.need) + ' XP</small></div></div>';
  h += '<p class="fy-role">🌱 Tu rends la vie à une terre dévastée et tu relies les quatre peuples de la Communauté du Noyau.</p><p class="tr-tip">« ' + esc((G.HABITANTS[G.heroOf(S)] || G.HABITANTS.Yali).q) + ' »</p>';
  h += '<div class="fy-row"><i>Peuple d’origine</i><span class="fy-chip on">' + esc(T0.n || 'Gardiens du Noyau') + '</span></div>';
  h += voieHtml();
  h += '<div class="fy-row"><i>Traditions</i>' + G.TRAD_KEYS.map(k => '<span class="fy-chip ' + (tr[k] > 0 ? 'on' : '') + '" title="' + esc(G.TRADS[k].d) + '">' + (tr[k] > 0 ? '✔ ' : '○ ') + esc(G.TRADS[k].n) + '</span>').join('') + '</div>';
  h += '<div class="fy-row"><i>Savoir-faire</i>' + (sk.length ? sk.slice(0, 6).map(x => '<span class="fy-chip on">' + esc(x.n) + ' ' + x.lv + '/' + x.max + '</span>').join('') : '<span class="fy-chip">Chaque geste rapporte de l’expérience</span>') + '</div>';
  h += '<button type="button" class="sk-btn" data-act="skills">Ouvrir l’arbre de compétences</button>';
  return h;
}
function openGardener() {
  const X = G.xpInfo(S), se = season4(), m = G.dateOf(S.day).m, MC = G.missionCatalog(S), allT = G.buildTasks(S).all;
  const sow = Object.keys(S.cards).map(Number).filter(pid => P[pid] && G.plantSeason(S, P[pid], m) && G.unlocked(S).has(P[pid].strate)).slice(0, 8);
  const tr = []; for (let k = 0; k < G.TREE_N; k++) if (G.treeReady(S, k)) tr.push(k);
  const formed = S.trees.filter(t => t.formed).length, wood = S.wood || 0, days = Math.floor(wood / .5), busy = window.__gBusy && window.__gBusy();
  let h = isY() ? '<div class="gj">' + ficheY() + '<details class="fy-more"><summary>' + esc(actLabel()) + '</summary>' : '<div class="gj"><div class="sk-head">' + (portraitImg('gardener', 72) || gardenerPortrait()) + '<div class="sk-id"><b>Ton jardinier</b><span>' + GJ_SEASON[se][0] + ' · niveau ' + X.lvl + '</span></div></div>';
  if (!isY()) h += '<p class="note-p">' + GJ_SEASON[se][1] + '</p>';
  h += '<p class="note-p gj-state">' + (busy ? (isY() ? 'Au travail : la tâche en cours se termine avant la suivante.' : 'Il est à l’ouvrage. Il finit sa tâche avant de passer à la suivante.') : (isY() ? 'Touche une action : ton personnage y va, la fait et revient.' : 'Il attend tes ordres : touche une action, il y va, la fait et revient.')) + '</p>';
  h += '<h3 class="gj-h"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px;margin-right:6px;fill:none;stroke:#1f1a0e;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M14 3l7 7-3 1-5-5zM13 7l4 4-6 6-3-1-1-3zM5 21l4-4"/></svg>Aménager</h3>';
  h += '<button type="button" class="gj-row gj-spade" data-act="gj-spade"><b>Prendre la pelle</b><span>Poser une guilde, une haie ou une plante isolée, puis choisir ses plantes tout de suite.</span></button>';
  h += '<button type="button" class="gj-row gj-spade" data-act="gj-amen"><b>Mobilier, mares et terrain</b><span>Banc, nichoir, mangeoire, hôtel à insectes…' + (G.canExpand(S).ok ? ' · <b>Tu peux agrandir le terrain.</b>' : '') + '</span></button>';
  if (sow.length) h += sow.map(pid => { const ps = planSlots(pid); return '<button type="button" class="gj-row" data-act="gj-plant" data-pid="' + pid + '"><b>Planter : ' + P[pid].name + '</b><span>' + (ps.n ? ps.n + ' emplacement' + (ps.n > 1 ? 's' : '') + ' possible' + (ps.n > 1 ? 's' : '') + ' · ×' + S.cards[pid] : ps.why) + '</span></button>'; }).join('');
  else h += '<p class="note-p">Aucune carte de saison à planter. Ouvre un booster (missions de Guildéon) pour trouver des graines et des plants.</p>';
  const GK = /^(water|harv|mulch|heal|prune|trogne|mow|lawn|fleurs|honey|scare|cook|act-(sauvages|champignons|bois|glanage|feeder|bouquet))$/, GL = MC.list.filter(x => GK.test(x.key)), okL = GL.filter(x => x.ok), koL = GL.filter(x => !x.ok);
  h += '<h3 class="gj-h">' + esc(actLabel()) + ' : ' + okL.length + ' possible' + (okL.length > 1 ? 's' : '') + '</h3>';
  h += gjRunBox(busy);
  h += okL.length ? okL.map(x => allT.filter(t => x.ids.includes(t.id)).map(t => { const pd = pendTrip(t.id), qi = busy && gEtas().find(e => e.id === t.id), cur = !!(qi && qi.cur) || (busy && GJ.cur && GJ.cur.id === t.id && !qi && !pd); if (qi && !cur) return '<div class="gj-row gj-pend"><i class="gj-cat">' + x.cat + ' · dans la file</i>' + gjHg() + '<b>' + t.label + '</b><span class="gj-clock">⏱ prêt dans <b data-gjeta="' + t.id + '">' + Math.ceil(qi.eta) + '</b> s</span></div>'; return (cur ? '<div class="gj-row gj-pend gj-cur">' : '<button type="button" class="gj-row' + (pd ? ' gj-pend' : '') + '" data-act="gj-task" data-id="' + t.id + '">') + '<i class="gj-cat">' + x.cat + (pd ? ' · en route' : '') + '</i>' + (cur ? gjHg() : '') + '<b>' + t.label + '</b><span>' + t.sub + '</span><span class="gj-rew">Résultat : ' + taskRew(t.id) + '</span>' + (cur ? gjClock() : '') + (cur ? '</div>' : '</button>'); }).join('')).join('') : '<p class="note-p">Tout est en ordre : le jardinier se repose.</p>';
  if (koL.length) h += '<h3 class="gj-h">Pas pour le moment</h3>' + koL.map(x => '<div class="gj-row gj-off"><i class="gj-cat">' + x.cat + '</i><b>' + x.label + (x.done ? ' · fait aujourd’hui' : '') + '</b><span>' + x.cond + '</span></div>').join('');
  h += '<p class="note-p">Mini-jeux, plante du jour et booster : ce sont les missions de Guildéon, en bas à droite.</p>';
  h += '<h3 class="gj-h">Trognes et cheminée</h3><p class="note-p">' + formed + ' trogne' + (formed > 1 ? 's' : '') + ' formée' + (formed > 1 ? 's' : '') + ' sur ' + G.TREE_N + ' arbres' + (tr.length ? ', dont ' + tr.length + ' prête' + (tr.length > 1 ? 's' : '') + ' à couper' : '') + '. Réserve de bois : ' + String(Math.round(wood * 10) / 10).replace('.', ',') + ' bûches' + (wood >= .5 ? ' (environ ' + days + ' jour' + (days > 1 ? 's' : '') + ' de chauffage)' : '') + '.</p></div>';
  if (isY()) h += '</details>';
  if (isY()) { const mc = meteoCfg(); h += '<p class="note-p" style="margin-top:10px">🌦️ <b>Météo de chez toi :</b> ' + (mc && !mc.off ? 'suivie (pluie, orage, neige)' : 'non suivie') + ' <button type="button" class="btn sm" data-act="meteo-ask">Changer</button></p>'; }
  modal(isY() ? 'Fiche du personnage' : 'Ton jardinier', h); gjTick();
}
function openSkills() {
  const L = G.skillList(S), X = G.xpInfo(S), tab = ui.skTab || 'all';
  const title = gTitle(X.lvl);
  let h = '<div class="sk-head">' + (portraitImg('gardener', 72) || gardenerPortrait()) + '<div class="sk-id"><b>' + (isY() ? esc(pName()) : 'Ton jardinier') + '</b><span>' + title + '</span><strong>Niveau ' + X.lvl + '</strong><div class="bar"><i style="width:' + Math.round(X.into / X.need * 100) + '%"></i></div><small class="sk-xp">' + X.into + ' / ' + X.need + ' XP · encore ' + (X.need - X.into) + ' pour le niveau ' + (X.lvl + 1) + '</small></div></div>';
  h += '<div class="sk-stats"><div><b>' + X.pts + '</b><span>Points libres</span></div><div><b>' + X.spent + '</b><span>Points investis</span></div><div><b>' + X.acq + '/' + X.total + '</b><span>Skills acquis</span></div></div>';
  h += '<div class="sk-title"><h3>Arbre de compétences</h3><span class="sk-chip">' + X.pts + ' point' + (X.pts > 1 ? 's' : '') + ' libre' + (X.pts > 1 ? 's' : '') + '</span></div><p class="note-p">Chaque geste rapporte de l’XP. À chaque niveau, tu gagnes 1 point à dépenser ici. Monter une compétence demande 1 point et assez de pratique.</p>';
  h += '<div class="sk-tabs" role="tablist">' + [['all', 'Toutes'], ['culture', 'Culture'], ['entretien', 'Entretien'], ['expertise', 'Expertise']].map(([t, n]) => '<button type="button" role="tab" aria-selected="' + (tab === t) + '" class="sk-tab' + (tab === t ? ' on' : '') + '" data-act="skill-tab" data-t="' + t + '">' + n + '</button>').join('') + '</div><div class="sk-grid">';
  SK_ORDER.filter(k => tab === 'all' || SK_CAT[k] === tab).forEach(k => {
    const s = L.find(x => x.k === k); if (!s) return; const st = s.st;
    const seg = Array.from({ length: s.max }, (_, i) => '<i><b style="width:' + (i < s.lv ? 100 : 0) + '%"></b></i>').join('');
    let c = '<div class="sk-card' + (s.locked ? ' lock' : '') + '"><div class="sk-top"><svg viewBox="0 0 80 80" aria-hidden="true">' + SKILL_ART(k) + '</svg><span class="sk-lv">' + s.lv + '/' + s.max + '</span></div><h4>' + s.n + '</h4><p>' + (s.locked ? s.d[0] : s.d[s.lv - 1]) + '</p>';
    if (!st.max && !s.locked) c += '<p class="sk-next">Niveau suivant : ' + s.d[s.lv].charAt(0).toLowerCase() + s.d[s.lv].slice(1) + '</p>';
    c += '<div class="sk-seg" style="grid-template-columns:repeat(' + s.max + ',1fr)">' + seg + '</div><small>' + (st.max ? 'Niveau maximum · ' + s.use + ' ' + s.unit : s.locked ? 'Débloquée après ' + s.req + ' plantations' : (st.need ? 'Pratique ' + Math.min(s.use, st.need) + ' / ' + st.need + ' ' + s.unit : 'Aucune pratique requise') + ' · ' + s.how) + '</small>';
    const A = [];
    if (!st.max) A.push('<button type="button" class="sk-btn dark" data-act="skill-up" data-k="' + k + '"' + (st.can ? '' : ' disabled') + '>' + (st.can ? (s.locked ? 'Débloquer · 1 pt' : 'Améliorer · 1 pt') : st.why) + '</button>');
    if (!s.locked) {
      if (k === 'trogne') A.push('<button type="button" class="sk-btn" data-act="skill-trogne">Tailler une trogne</button>');
      if (k === 'bouture') A.push('<button type="button" class="sk-btn" data-act="skill-mode" data-k="bouture">Prélever une bouture</button>');
      if (k === 'greffe') A.push('<button type="button" class="sk-btn" data-act="skill-mode" data-k="greffe">Greffer un arbre</button>');
      if (k === 'sechage' || k === 'transformation') A.push((S.atelier || S.yali) ? '<button type="button" class="sk-btn" data-act="atelier">Ouvrir l’atelier</button>' : '<button type="button" class="sk-btn" disabled>Il faut un atelier (boutique)</button>');
      if (k === 'fabrication') A.push(Object.keys(G.RECIPES).map(r => { const rc = G.RECIPES[r], ok = s.lv >= rc.lvl && (S.mats.paillage || 0) >= (rc.paillage || 0) && (S.mats.compost || 0) >= (rc.compost || 0); return '<button type="button" class="sk-btn sm" data-act="craft" data-k="' + r + '"' + (ok ? '' : ' disabled') + ' title="' + (s.lv >= rc.lvl ? '' : 'Niveau ' + rc.lvl + ' requis') + '">' + RECIPE_N[r] + ' · ' + (rc.paillage || 0) + ' paillage' + (rc.compost ? ' + ' + rc.compost + ' compost' : '') + (s.lv >= rc.lvl ? '' : ' (niv. ' + rc.lvl + ')') + '</button>'; }).join(''));
      if (k === 'plantation') A.push('<button type="button" class="sk-btn" data-act="close">Aller planter</button>');
      if (k === 'tonte') A.push('<button type="button" class="sk-btn" data-act="close">Aller tondre</button>');
      if (k === 'observation') A.push('<button type="button" class="sk-btn" data-act="cam">Ouvrir l’appareil photo</button>');
      if (k === 'cuisine') A.push('<button type="button" class="sk-btn" data-act="kitchen">Ouvrir le garde-manger</button>');
    }
    c += '<div class="sk-acts">' + A.join('') + '</div></div>';
    h += c;
  });
  if (tab === 'all' || tab === 'expertise') G.advList(S).forEach(a => {
    const st = a.st;
    let c = '<div class="sk-card adv' + (st.have ? '' : ' lock') + '"><div class="sk-top"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="26" fill="#f3e3a8"/><path d="M40 18l6 14 15 2-11 10 3 15-13-8-13 8 3-15-11-10 15-2z" fill="#d9a521"/></svg><span class="sk-lv">' + (st.have ? 'Acquise' : 'Avancée') + '</span></div><h4>' + a.n + '</h4><p>' + a.d + '</p>';
    if (!st.have) c += '<small>' + st.reqs.map(r => (r.ok ? '✓ ' : '• ') + r.n + ' niveau ' + r.need).join(' · ') + '<br>' + (st.prog >= a.prac.n ? '✓ ' : '• ') + Math.min(st.prog, a.prac.n) + ' / ' + a.prac.n + ' ' + a.prac.t + '</small><div class="sk-acts"><button type="button" class="sk-btn dark" data-act="adv-up" data-k="' + a.k + '"' + (st.can ? '' : ' disabled') + '>' + (st.can ? 'Débloquer · ' + a.cost + ' pts' : st.why) + '</button></div>';
    h += c + '</div>';
  });
  h += '</div>';
  modal(!isY() ? 'Mon jardinier' : yFirst() ? 'Compétences de ' + yFirst() : 'Mes compétences', h, true);
}

function openStock() { const e = EXTRA(); modal('Matériel', '<p class="note-p">Touche un objet pour le poser dans le jardin.</p><div class="items" style="display:flex;flex-wrap:wrap;gap:8px">' + e.h + '</div>'); }
function openGardens(msg) {
  const act = gActive(); let rows = '', n = 0;
  for (let i = 0; i < MAXG; i++) {
    const g = i === act ? S : gRaw(i); if (g) n++;
    const T0 = g && g.yali && G.TRADS[g.chosenTrad], jr = g ? (g.born != null ? (g.day || 0) - g.born : (g.day || 0)) : 0;
    const nm = g ? ((g.gardener && g.gardener.first ? g.gardener.first + ' · ' : '') + (T0 ? T0.n + ' · ' : '') + 'jour ' + Math.max(1, jr) + ' · ' + ((g.grid || []).filter(c => c && !c.treille && !c.furn).length) + ' plantes') : 'Emplacement libre';
    let b;
    if (!g) b = '<button type="button" class="btn primary" data-act="g-new" data-i="' + i + '">' + (isY() ? 'Nouvelle partie' : 'Créer un nouveau jardin') + '</button>';
    else if (i === act) b = '<span class="note-p" style="margin:0"><b>En cours</b></span> <button type="button" class="btn sm" data-act="g-reset">Recommencer</button>';
    else b = '<button type="button" class="btn primary" data-act="g-open" data-i="' + i + '">Ouvrir</button> <button type="button" class="btn sm" data-act="g-del" data-i="' + i + '">Supprimer</button>';
    rows += '<div class="menu" style="gap:8px;align-items:center;justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px"><div><b>' + (isY() ? 'Partie ' : 'Jardin ') + (i + 1) + '</b><br><span class="note-p" style="margin:0">' + esc(nm) + '</span></div><div>' + b + '</div></div>';
  }
  modal(isY() ? 'Mes parties' : 'Mes jardins', '<p class="note-p">' + (isY() ? 'Tu peux avoir jusqu’à <b>' + MAXG + ' parties</b>, par exemple une avec chaque héros. Chacune garde son héros, sa progression, sa météo et ses plantes. Ta partie actuelle est sauvegardée avant de changer.' : 'Tu peux avoir jusqu’à <b>' + MAXG + ' jardins</b> dans ton compte. Chacun garde sa progression, sa météo et ses plantes. Ton jardin actuel est sauvegardé avant de changer.') + '</p>' + (msg ? '<p class="note-p" role="status">' + msg + '</p>' : '') + rows);
}
function gardenEnter(ns, i, fresh) {
  save(); gSetActive(i); S = ns; if (!fresh) S = withFamily(S); S.w = G.climate(S, S.day); syncDims(); catchUp();
  ui = { sel: -1, mode: null, confirmDel: false, tool: 'select', delPending: -1 }; save(); $('layer').innerHTML = ''; render();
}
function openAccount(msg) {
  const m = msg ? '<p class="note-p" id="acc-msg" role="status">' + msg + '</p>' : '<p class="note-p" id="acc-msg" role="status"></p>';
  if (CLOUD.sess) {
    modal('Mon compte', '<p class="note-p">Connecté : <b>' + esc(CLOUD.sess.email || '') + '</b>.<br>Ta partie est sauvegardée en ligne automatiquement, et tu peux la reprendre sur un autre appareil.</p>' + m + '<div class="menu" style="gap:10px"><button type="button" class="btn primary" data-act="cloud-push">Sauvegarder maintenant</button><button type="button" class="btn" data-act="cloud-pull">Reprendre ma partie en ligne</button><button type="button" class="btn" data-act="cloud-out">Se déconnecter</button></div>');
  } else {
    modal('Compte en ligne', '<p class="note-p">Crée un compte pour sauvegarder ta forêt en ligne et la retrouver partout. C’est ton compte JF Lab : le même e-mail et le même mot de passe que sur le carnet (jflab.earth). Après l’inscription, un e-mail de confirmation t’est envoyé.</p><div class="menu" style="gap:10px;margin-bottom:8px"><button type="button" class="btn primary" data-act="cloud-google">Continuer avec Google</button></div><p class="note-p" style="text-align:center;margin:6px 0">ou avec ton e-mail</p><div class="acc-f"><label>Adresse e-mail<input id="acc-mail" type="email" autocomplete="email" inputmode="email" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);font:inherit"></label><label>Mot de passe (8 caractères minimum)<input id="acc-pw" type="password" autocomplete="current-password" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);font:inherit"></label></div>' + m + '<div class="menu" style="gap:10px;margin-top:10px"><button type="button" class="btn primary" data-act="cloud-in">Se connecter</button><button type="button" class="btn" data-act="cloud-up">Créer mon compte</button></div>');
  }
}
async function accountAfterLogin() {
  try {
    const r = await cloudPull();
    if (!r) { await cloudPush(); openAccount('Compte connecté. Ta partie actuelle est maintenant sauvegardée en ligne.'); return; }
    modal('Quelle partie garder ?', '<p class="note-p">Une partie existe déjà sur ton compte (jour ' + (r.day || 0) + '). Ta partie sur cet appareil est au jour ' + (S.day || 0) + '.</p><div class="menu" style="gap:10px"><button type="button" class="btn primary" data-act="cloud-pull">Reprendre la partie en ligne</button><button type="button" class="btn" data-act="cloud-push">Garder cet appareil et l’envoyer en ligne</button></div>');
  } catch (e) { openAccount('Connecté, mais la sauvegarde en ligne est indisponible pour le moment : ' + esc(e.message)); }
}
/* Donner mon avis : formulaire Tally ; on joint peuple, jour, chapitre, niveau et type d’appareil (rien de personnel) */
const AVIS_URL = 'https://tally.so/r/Nq0j0O';
function openAvis() {
  let ch = ''; try { const c = G.chainCur(S), o = c && G.chapterOf(c, S); ch = o ? (o.act ? 'Acte II ' : '') + o.n + ' ' + c : (S.act2Done ? 'fin acte II' : S.arcDone ? 'acte II en attente' : ''); } catch (e) {}
  const q = { peuple: (S.chosenTrad || ''), jour: String(Math.max(0, (S.day || 0) - (S.born || 0))), chapitre: ch, niveau: String((G.xpInfo(S) || {}).lvl || ''), appareil: (PHONE() ? 'téléphone' : 'ordinateur ou tablette') + ' ' + innerWidth + 'x' + innerHeight };
  const url = AVIS_URL + '?' + Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&');
  const w = window.open(url, '_blank', 'noopener'); if (!w) location.href = url;
}
function openMenu() {
  const b = (act, icn, l) => '<button type="button" class="btn" data-act="' + act + '">' + (icn ? ico(icn) : '') + l + '</button>';
  modal('Menu', '<div class="menu" style="gap:10px">' + b('avis', 'book', 'Donner mon avis') + b('son', '', SON.on() ? 'Couper le son' : 'Remettre le son') + b('fab-open', 'leaf', 'Atelier de fabrication') + b('herbier', 'leaf', 'Herbier') + b('journal', 'book', 'Carnet') + b('album', 'leaf', 'Album de la faune') + (isY() ? '' : b('mglist', 'leaf', 'Mini-jeux')) + (LIVE ? '' : b('time', 'clock', 'Temps')) + b('famille', 'leaf', isY() ? 'Peuples' : 'Famille') + b('compte', 'leaf', CLOUD.sess ? 'Mon compte' : 'Compte en ligne') + '</div><h3 style="margin:16px 0 6px">État du jardin</h3><div class="gauges" style="flex-wrap:wrap">' + $('gauges').innerHTML + '</div><div class="sep" style="height:1px;background:var(--line);margin:16px 0"></div><div class="menu" style="gap:10px">' + b('gardens', '', 'Mes parties (' + MAXG + ' emplacements)') + b('tuto-restart', '', 'Revoir le tutoriel') + b('g-reset', '', 'Recommencer cette partie') + '</div>');
}
function applyHud() {
  const tl = document.querySelector('.tools'); if (tl) { tl.classList.toggle('shut', !ui.toolsOpen); tl.classList.toggle('act', !!ui.tool && ui.tool !== 'select'); }
  if (ui.trayOpen == null) ui.trayOpen = !PHONE();
  const td = $('today'); if (td) td.classList.toggle('shut', !ui.trayOpen);
  const tp = document.querySelector('.hud-tl .top'); if (tp) tp.classList.toggle('shut', !ui.topOpen);
  document.body.classList.toggle('sel', ui.sel >= 0); document.body.classList.toggle('tools-open', !!ui.toolsOpen);
}
function openJournal() {
  modal('Carnet du jardinier', (S.knowledge.length ? '<p class="note-p">Plantes apprises : ' + S.knowledge.map(id => P[id].name).join(', ') + '.</p>' : '') + '<ul class="log">' + (S.log.length ? S.log.map(l => '<li><span class="d">' + dateStr(l.day, true) + '</span><span class="' + (l.type === 'warn' ? 'warn' : l.type === 'bad' ? 'bad' : '') + '">' + l.text + '</span></li>').join('') : '<li>Rien pour l’instant.</li>') + '</ul>');
}
function openTime() {
  modal('Temps', '<p class="note-p">En vrai, tu joues un jour à la fois. Ces raccourcis servent à voir pousser les plantes : pendant le saut, le jardinier arrose avec ta réserve d’eau.</p><div class="time"><div class="row"><button type="button" class="btn primary" data-act="skip" data-n="1">Demain</button><button type="button" class="btn" data-act="skip" data-n="7">+7 jours</button><button type="button" class="btn" data-act="skip" data-n="30">+30 jours</button><button type="button" class="btn" data-act="skip" data-n="90">+90 jours</button></div><div class="sep"></div><button type="button" class="btn" data-act="demo">Voir un jardin mature (démo, juillet 2027)</button><button type="button" class="btn" data-act="gardens">Mes jardins</button></div>');
}


/* ---------- herbier JF Lab ---------- */
const nrm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const HI = HERB.map(h => nrm(h.n + ' ' + h.l));
let hLimit = 60;
function herbRows() {
  const q = nrm(($('hq') || { value: '' }).value.trim()), play = $('hplay') && $('hplay').checked, ed = $('hedible') && $('hedible').checked;
  const out = []; let total = 0;
  for (let k = 0; k < HERB.length; k++) { const h = HERB[k]; if (HRET.has(k)) continue; if (play && (h.p == null || (P[h.p] && P[h.p].retired))) continue; if (ed && !h.e) continue; if (q && HI[k].indexOf(q) < 0) continue; total++; if (out.length < hLimit) out.push(h); }
  return { out, total };
}
function herbHtml() {
  const { out, total } = herbRows();
  return '<p class="note-p" id="hcount">' + total + ' fiche' + (total > 1 ? 's' : '') + '</p>' + out.map(h => {
    const pl = h.p != null && P[h.p] && !P[h.p].retired ? P[h.p] : null;
    return '<button type="button" class="hrow' + (pl ? ' play' : '') + '" data-act="herb-open" data-k="' + HERB.indexOf(h) + '"><span class="hn"><b>' + esc(h.n) + '</b><i>' + esc(h.l) + '</i></span><span class="hm">' + esc(h.t || '—') + (h.h ? ' · ' + esc(h.h) : '') + '</span><span class="hb ' + (pl ? 'ok' : '') + '">' + (pl ? 'Jouable' : 'Herbier') + '</span></button>';
  }).join('') + (total > out.length ? '<button type="button" class="btn sm" data-act="herb-more" style="margin-top:8px">Afficher plus (' + (total - out.length) + ' restantes)</button>' : '');
}
function openHerbier() {
  hLimit = 60;
  modal('Herbier JF Lab', '<p class="note-p">Les ' + (HERB.length - HRET.size) + ' plantes de ton catalogue. Celles qui sont comestibles et assez documentées sont jouables ; les autres (ornementales, aquatiques, d’intérieur) restent consultables.</p><div class="hbar"><input id="hq" type="search" placeholder="Chercher une plante (nom ou latin)" aria-label="Chercher une plante" autocomplete="off"><label><input type="checkbox" id="hplay"> jouables</label><label><input type="checkbox" id="hedible"> comestibles</label></div><div id="hlist" class="hlist">' + herbHtml() + '</div>', true);
}
function openPlantInfo(k) {
  const h = HERB[k], p = h.p != null && P[h.p] && !P[h.p].retired ? P[h.p] : null, m = G.dateOf(S.day).m;
  let body;
  if (p) body = '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start"><div style="flex:none">' + cardHtml(p, {}) + '</div><div style="flex:1 1 240px;min-width:0;display:grid;gap:10px"><h3 style="font-size:20px">' + esc(p.name) + '</h3><p class="note-p" style="color:var(--ink)">' + esc(p.note) + '</p><p class="note-p">' + sw(p) + ' : ' + G.monthRange(p.semis) + (S && S.yali && (p.strate === 'Arbre' || p.strate === 'Arbuste') ? ' (livré en pot : plantable toute l’année)' : '') + '. Récolte : ' + (G.monthRange(p.recolte) === '—' ? 'aucune' : G.monthRange(p.recolte)) + '.</p>' + cal(p, m) + legend + (p.est ? '<span class="est" style="justify-self:start">Valeurs de jeu estimées' + (p.estH ? ', mois de récolte compris' : '') + '</span>' : '<span class="est" style="justify-self:start;background:color-mix(in srgb,var(--leaf-2) 25%,var(--surface))">Valeurs calibrées</span>') + '<p class="note-p">Source : catalogue JF Lab' + (h.row ? ', ligne ' + h.row + ' du classeur' : '') + '.</p></div></div>';
  else body = '<div style="display:grid;gap:8px"><h3 style="font-size:20px">' + esc(h.n) + '</h3><p class="note-p"><i>' + esc(h.l || 'nom latin non renseigné') + '</i></p><p class="note-p">' + [h.t, h.h && 'Hauteur ' + h.h, h.x && 'Exposition ' + h.x, h.z && 'Zone ' + h.z, h.ho && 'Récolte ' + h.ho].filter(Boolean).map(esc).join(' · ') + '</p><span class="est" style="justify-self:start">Pas encore jouable : ' + esc(h.p != null ? 'retirée du jeu' : (h.why || 'données insuffisantes')) + '</span><p class="note-p">Source : catalogue JF Lab' + (h.row ? ', ligne ' + h.row + ' du classeur' : '') + '.</p></div>';
  modal(p ? 'Fiche plante' : 'Fiche de l’herbier', body);
}
document.addEventListener('input', e => { if (e.target.id === 'hq' || e.target.id === 'hplay' || e.target.id === 'hedible') { hLimit = 60; $('hlist').innerHTML = herbHtml(); } });

/* ---------- actions ---------- */
let tt, TCAP = null; let TLAST = ''; function toast(msg) { msg = yt(msg); TLAST = msg; if (TCAP) { TCAP.push(msg); return; } const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3400); }
function vsize() { const r = $('garden') && $('garden').getBoundingClientRect(), z = view.z; if (r && r.width > 50 && r.height > 50) { const a = r.width / r.height; if (a >= 760 / 460) { const h = 460 / z; return { w: h * a, h }; } const w = 760 / z; return { w, h: w / a }; } return { w: 760 / z, h: (PHONE() ? 880 : 460) / z }; }
function applyView() {
  const svg = $('garden'); if (!svg) return; view.z = clamp(isFinite(view.z) ? view.z : 1, camMin(), CAM.zoomMax); const { w, h } = vsize();
  const ax = (c, sz, lo, hi) => sz >= hi - lo ? (lo + hi) / 2 : clamp(c, lo + sz / 2, hi - sz / 2); view.cx = ax(view.cx, w, -150, 910); view.cy = ax(view.cy, h, -60, 600); const x = view.cx - w / 2, y = view.cy - h / 2;
  svg.setAttribute('viewBox', x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1));
  const wrap = svg.parentNode; wrap.classList.toggle('panable', ui.tool === 'move' || view.z > 1.001); wrap.dataset.tool = ui.tool || 'select';
}
/* ---------- caméra : réglages centralisés ---------- */
const CAM = { zoomMinDesk: .45, zoomMinPhone: .6, zoomMax: 3.2, wheelStep: 1.1, btnStep: 1.3, dragPx: 8, keyPxPerSec: 500, edgeScroll: false };
const camMin = () => PHONE() ? CAM.zoomMinPhone : CAM.zoomMinDesk;
function zoomBy(f) { view.z *= f; applyView(); }
/* ---------- Seed Revolution : l'histoire ---------- */
const INTRO = [
  { t: 'Le monde a perdu sa terre vivante', x: 'Les sols se sont épuisés. La biodiversité s’effondre. Peu à peu, on a perdu la capacité de se nourrir près de chez soi.' },
  { t: 'Il reste une poignée de graines', x: 'Quelques sachets de graines, une poignée de noyaux : c’est tout ce que possède une petite communauté, les Gardiens du Noyau. Leur mission : semer, multiplier, partager, et transformer peu à peu les terres abîmées en forêts comestibles.' },
  { t: 'Chaque arbre planté est un acte de révolution', x: 'Tu es leur nouveau jardinier. Ta terre est en friche, l’herbe est haute. Cinq gestes feront grandir le mouvement : <b>Collecter</b>, <b>Semer</b>, <b>Planter</b>, <b>Régénérer</b>, <b>Transmettre</b>.' },
  { t: 'La révolution commence par un noyau', x: 'Guildéon, le gardien du jardin, te guide pas à pas, chapitre après chapitre. Une seule graine peut changer le monde.' }
];
/* Ouverture de la Révolution du Noyau (nouvelles parties) : quatre tableaux, puis l'arrivée réelle de l'oiseau dans le jardin et un cinquième temps, jouable. Illustrations provisoires (SVG), faciles à remplacer. */
const INTRO_Y = [
  { t: 'Une terre qui attend', x: 'L’aube éclaire des champs appauvris. Des herbes remuent dans le vent. Au loin, une silhouette se dessine un instant dans la poussière, puis se dissipe.', q: 'Au fil des saisons, la terre avait changé. Les étés semblaient plus longs. L’eau se faisait rare. Certains chants avaient disparu.' },
  { t: 'Les quatre refuges', x: 'La lumière traverse une grande serre. Un Semeur prépare ses outils devant l’atelier. Une porte s’ouvre dans une maison intégrée au talus. Dans un arbre, un Veilleur observe l’horizon.', q: 'Autour du jardin, quatre peuples veillaient encore. Chacun avait préservé un savoir. Chacun avait besoin des autres.' },
  { t: 'Un noyau dans la main', x: 'Dans la grande serre, une main referme un noyau. Autour d’elle : sachets étiquetés, godets et jeunes pousses. Guildéon s’approche.', q: 'Chaque peuple gardait un savoir. Chaque graine attendait quelqu’un pour la porter jusqu’à la terre.', g: 'Viens. Aujourd’hui, nous commençons.' },
  { t: 'Le battement d’ailes', x: 'Un cri attire leur attention. L’oiseau approche, une sacoche contre lui. Il va se poser sur le perchoir et déposer son colis.', q: 'Un cri traverse le ciel. Quelque part, au-delà des collines, une autre communauté pense encore à nous.' }
];
function introArt(i) {
  const W = 360, H = 150, bg = ['#2a2036', '#1f2a3a', '#2e2418', '#1b2a3d'][i], sky = ['#f2b27a', '#e8c48a', '#ffd9a0', '#9fc7e8'][i];
  const g = '<defs><linearGradient id="ia' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + bg + '"/><stop offset="1" stop-color="' + sky + '"/></linearGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#ia' + i + ')"/>';
  let s = '';
  if (i === 0) s = '<circle cx="270" cy="96" r="30" fill="#ffe3b0" opacity=".85"/><path d="M0 112q70-24 140-8t140 6 80-10v50H0z" fill="#3b3226"/><path d="M0 130q90-18 180-4t180-6v30H0z" fill="#2a2319"/><g stroke="#6b5a3a" stroke-width="1.6" stroke-linecap="round" fill="none">' + [20, 52, 88, 130, 175, 220, 300, 335].map((x, k) => '<path d="M' + x + ' 140q' + (3 + k % 3) + '-14 ' + (8 - k % 4) + '-22"/>').join('') + '</g><path d="M96 96q2-8 5-8t4 8-4 14z" fill="#1d1710" opacity=".55"/>';
  else if (i === 1) s = '<path d="M0 124q90-20 180-6t180-10v42H0z" fill="#2a2319"/><g fill="none" stroke="#dfe9e6" stroke-width="1.6"><path d="M18 124v-34h66v34M18 90l33-18 33 18"/><path d="M36 90v34M52 90v34M68 90v34" opacity=".6"/></g><rect x="20" y="92" width="62" height="30" fill="#ffd98a" opacity=".35"/><path d="M110 124v-22l24-14 24 14v22z" fill="#6b4a2c"/><rect x="127" y="108" width="14" height="16" fill="#ffd98a"/><path d="M200 124q0-40 40-40t40 40z" fill="#4a6b3a"/><rect x="230" y="104" width="14" height="20" rx="7" fill="#ffd98a"/><rect x="316" y="60" width="9" height="66" fill="#4a3322"/><circle cx="320" cy="48" r="26" fill="#3a5a30"/><rect x="302" y="76" width="42" height="6" fill="#7a5a3a"/><rect x="308" y="62" width="26" height="14" fill="#c9a46c"/><circle cx="326" cy="70" r="2.5" fill="#ffd98a"/>';
  else if (i === 2) s = '<rect y="112" width="360" height="38" fill="#3a2c1e"/><path d="M130 0L210 0L260 150H80z" fill="#ffe2a8" opacity=".16"/><g fill="#8a5a36">' + [40, 80, 120, 250, 290, 322].map((x, k) => '<path d="M' + x + ' 128h16l-3 16h-10z"/>').join('') + '</g><g fill="#6aa64a">' + [48, 88, 128, 258, 298, 330].map(x => '<ellipse cx="' + x + '" cy="122" rx="7" ry="5"/>').join('') + '</g><g fill="#1d1710"><circle cx="176" cy="66" r="9"/><path d="M164 78h24l4 40h-8l-2-22-4 22h-6l-2-22-4 22h-8z"/></g><circle cx="186" cy="94" r="3" fill="#e8c27a"/><g><circle cx="226" cy="98" r="13" fill="#f08a2a"/><circle cx="222" cy="96" r="2.6" fill="#fff"/><circle cx="231" cy="96" r="2.6" fill="#fff"/><path d="M216 87q-4-9 3-11M236 87q4-9-3-11" stroke="#f4a63a" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  else s = '<circle cx="90" cy="46" r="22" fill="#fff6d6" opacity=".7"/><path d="M0 118q90-22 180-8t180-6v46H0z" fill="#4a6b3a"/><path d="M0 132q100-12 200-2t160-4v24H0z" fill="#3a5a2c"/><rect x="236" y="96" width="4" height="40" fill="#7a5a3a"/><rect x="224" y="94" width="28" height="4" fill="#7a5a3a"/><g fill="#2a1d14"><path d="M120 60q18-16 38-4-12-2-22 6 14 0 24 12-22-6-40-14z"/><ellipse cx="146" cy="66" rx="12" ry="7"/><circle cx="160" cy="62" r="5"/><path d="M166 62l8 2-8 3z" fill="#d9a23a"/><rect x="138" y="68" width="14" height="10" rx="3" fill="#b98a4c"/></g><path d="M118 76q40 6 70-6" stroke="#fff" stroke-width="1.4" fill="none" opacity=".4" stroke-dasharray="3 5"/>';
  return '<svg class="intro-art" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Illustration provisoire du tableau ' + (i + 1) + '">' + g + s + '</svg>';
}
function introShowY(i) {
  i = Math.max(0, Math.min(INTRO_Y.length - 1, i | 0)); const p = INTRO_Y[i], last = i === INTRO_Y.length - 1;
  $('layer').innerHTML = '<div class="veil intro" data-act="intro-veil"><div class="modal introm introy" role="dialog" aria-modal="true" aria-label="La Révolution du Noyau"><div class="intro-top"><span class="intro-k">LA RÉVOLUTION DU NOYAU</span><span class="intro-n">' + (i + 1) + ' / ' + INTRO_Y.length + '</span></div>' + introArt(i) + '<h2>' + p.t + '</h2>' + (p.q ? '<p class="intro-q">« ' + p.q + ' »</p>' : '') + (p.g ? '<p class="intro-q"><b>Guildéon :</b> « ' + p.g + ' »</p>' : '') + '<div class="intro-dots">' + INTRO_Y.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div><div class="intro-btns"><button type="button" class="btn sm" data-act="intro-skip">Passer</button><button type="button" class="btn pri" data-act="' + (last ? 'intro-skip' : 'intro-next') + '" data-i="' + (i + 1) + '" data-fin="' + (last ? 1 : 0) + '">' + (last ? 'Choisir mon chemin' : 'Suite') + '</button></div></div></div>';
  const f = $('layer').querySelector('.btn.pri'); if (f) f.focus();
}
function introScene5() {
  if (!S || !S.yali || !S.parcel || $('layer').innerHTML) return;
  modal('La Révolution du Noyau', '<p class="intro-tag" style="text-align:center;margin:0 0 10px"><i>Une seule graine peut changer le monde.</i></p><p class="note-p"><b>Guildéon :</b> « Un paquet de graines ! Une autre communauté nous les a confiées. Ouvre-le, nous allons regarder ensemble. »</p><div class="acts" style="justify-content:flex-end"><button type="button" class="btn primary" data-act="parcel-go">Ouvrir le colis</button></div>');
}
function introShow(i) {
  if (isY()) { introShowY(i); return; }
  i = Math.max(0, Math.min(INTRO.length - 1, i | 0)); const p = INTRO[i], last = i === INTRO.length - 1;
  $('layer').innerHTML = '<div class="veil intro" data-act="intro-veil"><div class="modal introm" role="dialog" aria-modal="true" aria-label="Seed Keepers"><div class="intro-top"><span class="intro-k">SEED REVOLUTION</span><span class="intro-n">' + (i + 1) + ' / ' + INTRO.length + '</span></div><h2>' + p.t + '</h2><p>' + p.x + '</p>' + (last ? '<p class="intro-tag">Une seule graine peut changer le monde.</p>' : '') + '<div class="intro-dots">' + INTRO.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div><div class="intro-btns">' + (last ? '' : '<button type="button" class="btn sm" data-act="intro-skip">Passer</button>') + '<button type="button" class="btn pri" data-act="' + (last ? 'intro-skip' : 'intro-next') + '" data-i="' + (i + 1) + '">' + (last ? 'Commencer' : 'Suite') + '</button></div></div></div>';
  const f = $('layer').querySelector('.btn.pri'); if (f) f.focus();
}
function introDone(full) { if (!S.prog) S.prog = { seen: {} }; if (!S.prog.seen) S.prog.seen = {}; S.prog.seen.intro = 1; try { save(); } catch (e) {} closeModal(); gardenerMaybeCreate(); if (isY()) { if (!S.chosen) { choiceShow(); return; } render(); } }
const ROLEW = { gardiens: 'gardien', semeurs: 'semeur', myceliens: 'mycélien', veilleurs: 'veilleur' };
/* Pour les parties de la Révolution du Noyau, le « jardinier » devient un membre de la communauté choisie. */
function yt(s) { if (!s || !S || !S.yali || typeof s !== 'string') return s; const w = ROLEW[S.chosenTrad]; if (!w) return s; return s.replace(/\b(le|ton|un|du|au|ce|son|mon|Le|Ton|Un|Du|Au|Ce|Son|Mon) jardinier(?![-\w])/g, (m, a) => a + ' ' + w); }
function pName() { return (S && S.gardener && S.gardener.first) || 'Ton personnage'; }
function introMaybe() { if (!S || S.demo || $('layer').innerHTML) return; if (!(S.maxPlantings > 0) && !(S.prog && S.prog.seen && S.prog.seen.intro)) introShow(0); else if (S.yali && !S.chosen) choiceShow(); }
/* Choix du prénom et de la communauté, juste après la cinématique. */
const CHOICES = {
  gardiens: { c: '#6aa64a', v: 'Tu as grandi dans la grande serre, parmi les graines. Tu sais les garder, les faire germer et les confier à la terre.' },
  semeurs: { c: '#c98a3a', v: 'À l’atelier, tu prépares le terrain et tu sèmes au bon moment. Tes mains savent travailler le sol.' },
  myceliens: { c: '#8a6a9a', v: 'Dans ta maison à moitié enterrée, tu écoutes le sol : champignons, racines, tout ce qui relie les arbres.' },
  veilleurs: { c: '#4a8ab0', v: 'Depuis ton refuge dans les branches, tu observes l’horizon, les oiseaux et les saisons.' }
};
function voieHtml() { const v = G.voieInfo(S); if (!v) return ''; const T0 = G.TRIBE_INTRO[v.k] || {}; return '<div class="voie"><h3 class="gh">Ta voie : ' + (T0.ico || '') + ' ' + esc(v.t) + '</h3><p class="note-p" style="font-size:13px">Tu viens des ' + esc(G.TRADS[v.k].n) + '. Ton peuple d’origine te donne ces talents.</p><ul class="voiel">' + v.list.map(x => '<li class="' + (x.on ? 'on' : '') + '"><em>' + (x.lv === 1 ? 'Don' : 'Niv. ' + x.lv) + '</em><b>' + esc(x.t) + (x.on ? '' : ' 🔒') + '</b><span>' + esc(x.d) + '</span></li>').join('') + '</ul></div>'; }
function voieMaybe() {
  if (!S || ftueOn() || !S.yali || !S.chosen || S.demo || $('layer').innerHTML) return; const v = G.voieInfo(S); if (!v) return;
  if (S.voieSeen == null) { S.voieSeen = Math.max(...v.list.filter(x => x.on).map(x => x.lv)); save(); modal('Ta voie', '<p class="note-p">Nouveauté : ton peuple d’origine te donne maintenant des talents, comme une classe de personnage. Tu restes le Relieur des quatre peuples.</p>' + voieHtml()); return; }
  const nw = v.list.filter(x => x.on && x.lv > S.voieSeen); if (!nw.length) return; const L = nw[nw.length - 1]; S.voieSeen = L.lv; save();
  modal('Nouveau talent', '<p class="note-p" style="text-align:center;font-size:17px"><b>' + esc(L.t) + '</b></p><p class="note-p" style="text-align:center">' + esc(L.d) + '</p>' + voieHtml());
}
function choiceDet(k) {
  const V = G.VOIES[k], d = G.TRADS[k]; return '<b>' + esc(G.HEROES[k]) + ', des ' + esc(d.n) + '</b><p>' + CHOICES[k].v + '</p><p><em>Son don :</em> ' + esc(V.p.d) + '</p><p><em>Cadeau de départ :</em> ' + esc(G.TRAD_GIFT[k].t) + '</p><details><summary>Ses talents à venir</summary><p>Niveau 5 : ' + esc(V.t5.d) + '</p><p>Niveau 10 : ' + esc(V.t10.d) + '</p></details>';
}
function choiceShow() {
  const cards = G.TRAD_KEYS.map(k => { const d = G.TRADS[k], hn = G.HEROES[k]; return '<button type="button" class="chc" aria-pressed="false" data-act="choice-pick" data-k="' + k + '" style="--cc:' + CHOICES[k].c + '"><span class="chp" data-h="' + hn.toLowerCase() + '"></span><b>' + esc(hn) + '</b><span class="chr">' + esc(d.n) + '</span></button>'; }).join('');
  $('layer').innerHTML = '<div class="veil intro" data-act="choice-veil"><div class="modal introm introy choicem" role="dialog" aria-modal="true" aria-label="Choisis ton héros"><div class="intro-top"><span class="intro-k">LA RÉVOLUTION DU NOYAU</span></div><h2>Qui seras-tu ?</h2><p class="intro-q">Un jeune de chaque peuple peut devenir le Relieur, celui ou celle qui les réunira.</p><div class="chgrid ch4">' + cards + '</div><div class="chdet" id="chdet" aria-live="polite"><p>Touche un héros pour le découvrir. Tu rencontreras les trois autres en chemin.</p></div><div class="intro-btns"><button type="button" class="btn pri" id="chgo" data-act="choice-go" disabled>Choisis un héros</button></div></div></div>';
  ui.chK = null; renderFtue(); choicePortraits(0);
}
/* portraits 3D des quatre héros sur l’écran de choix (chargés en arrière-plan) */
function choicePortraits(n) { let miss = 0; document.querySelectorAll('.chp[data-h]').forEach(e => { if (e.firstChild) return; let u = ''; try { u = window.V3D && V3D.portrait ? V3D.portrait(e.dataset.h) : ''; } catch (x) { u = ''; } if (u) e.innerHTML = '<img src="' + u + '" alt="Portrait de ' + e.dataset.h + '" width="132" height="150">'; else miss++; }); if (miss && n < 40 && document.querySelector('.chp[data-h]')) setTimeout(() => choicePortraits(n + 1), 500); }
function choiceGo() {
  const k = ui.chK; if (!k) return; const inp = $('chname'), r = G.chooseCommunity(S, inp ? inp.value : '', k); if (!r.ok) return; S.voieSeen = 1;
  save(); closeModal(); render(); if (!ftueOn()) setTimeout(introScene5, 6500);
}
function renderGuil() {
  const m = $('gmasc'); if (!m) return; const g = G.guildeon(S), say = $('gsay'), card = $('gcard'), bd = $('gbadge'), now = Date.now(), tk = tasksHtml(), notif = g.ready + tk.n;
  if (!g.ready && tk.L.length && !(g.qs.find(q => !q.done && !q.daily && !q.claimed) || {}).chain) { const t0 = tk.L[0]; g.text = 'Mission : ' + t0.label.charAt(0).toLowerCase() + t0.label.slice(1) + '. En récompense : ' + taskRew(t0.id).charAt(0).toLowerCase() + taskRew(t0.id).slice(1) + '.'; }
  if (notif > (ui.gReady || 0) || (ui.gText == null && S.maxPlantings === 0)) { ui.gUntil = now + 8000; clearTimeout(ui.gT); ui.gT = setTimeout(() => { const s2 = $('gsay'); if (s2) s2.hidden = true; }, 8200); }
  ui.gText = g.text;
  ui.gReady = notif;
  m.classList.toggle('joy', notif > 0); bd.hidden = !notif; bd.textContent = notif;
  say.textContent = yt(g.text); say.hidden = !(ui.gUntil > now) || !!ui.gOpen;
  tribeCheck(g.qs); card.hidden = !ui.gOpen; m.setAttribute('aria-expanded', ui.gOpen ? 'true' : 'false');
  const row = q => { const gw = qGo(q); return '<li class="gq' + (q.done ? ' done' : '') + (gw && !q.done ? ' go' : '') + '"' + (gw && !q.done ? ' data-act="guil-go" data-go="' + gw + '" role="button" tabindex="0" title="Touche pour y aller"' : '') + '><div class="gqt"><b>' + esc(q.t) + '</b>' + (gw && !q.done ? '<em class="goarr">' + (GOLBL[gw] || (GOT[gw] && GOT[gw][0]) || 'Y aller') + ' ›</em>' : '') + (q.daily ? '<em>Défi du jour</em>' : '') + '</div><div class="gqb"><i style="width:' + Math.round(q.have / q.need * 100) + '%"></i></div><div class="gqr"><span>' + q.have + ' / ' + q.need + ' · ' + esc(q.label) + '</span>' + (q.done && !q.claimed ? '<button type="button" class="btn sm pri" data-act="guil-claim" data-id="' + q.id + '">Récupérer</button>' : q.claimed ? '<span class="ok">Fait</span>' : '') + '</div></li>'; };
  const ready = g.qs.filter(q => q.done && !q.claimed), open = g.qs.filter(q => !q.done && !q.daily && !q.claimed).slice(0, 6), daily = g.qs.find(q => q.daily && !ready.includes(q)), nd = g.qs.filter(q => q.claimed && !q.daily).length;
  card.innerHTML = yt('<div class="gh"><b>Guildéon</b><button type="button" class="gx" data-act="guil-toggle" aria-label="Fermer">×</button></div><p class="gsp">' + esc(g.text) + '</p>' + (open[0] && open[0].chain ? '<div class="gobj">' + (open[0].ch ? '<div class="chap">' + (open[0].ch.act ? 'Acte II · ' : '') + 'Chapitre ' + open[0].ch.i + ' sur ' + open[0].ch.of + ' · ' + esc(open[0].ch.t) + (open[0].ch.k ? ' · avec ' + esc(G.TRADS[open[0].ch.k].g) : '') + '</div>' : '') + '<h4 class="gh2">Ton objectif</h4><p class="gqs">' + esc(open[0].say) + '</p><ul class="gl">' + row(open[0]) + '</ul></div>' : '') + (ready.length || open.length > (open[0] && open[0].chain ? 1 : 0) ? '<h4 class="gh2">Tes missions</h4><ul class="gl">' + ready.map(row).join('') + open.slice(open[0] && open[0].chain ? 1 : 0).map(row).join('') + '</ul>' : '') + '<h4 class="gh2">Aujourd’hui</h4><div class="gtasks">' + tk.h + '</div>' + (g.boost ? '<p class="gbo">Croissance accélérée : encore ' + g.boost + ' j</p>' : '') + (daily ? '<ul class="gl">' + row(daily) + '</ul>' : '') + mabuBlock() + '<h4 class="gh2">Le fil de la révolution</h4><ul class="rev">' + G.revolution(S).map(x => '<li' + (x.done ? ' class="ok"' : '') + ' title="' + esc(x.d) + '"><span>' + x.t + '</span><div class="gqb"><i style="width:' + Math.round(x.have / x.need * 100) + '%"></i></div><em>' + x.have + '/' + x.need + '</em></li>').join('') + '</ul><button type="button" class="btn sm rev-story" data-act="intro-open">Revoir l’histoire</button>' + ((S.conseil || []).length ? '<button type="button" class="btn sm rev-story" data-act="conseil-open">Le Conseil des peuples</button>' : '')+ '<p class="gfoot">' + nd + ' objectif' + (nd > 1 ? 's' : '') + ' réussi' + (nd > 1 ? 's' : '') + ' · ' + g.guilds + ' guilde' + (g.guilds > 1 ? 's' : '') + ' dans ta forêt</p>');
}
function renderStr() {
  const m = $('strmenu'); if (!m) return; m.hidden = !ui.strOpen;
  document.querySelectorAll('#tools [data-act="strate-menu"]').forEach(b => b.classList.toggle('on', !!ui.strF || !!ui.strOpen));
  if (!ui.strOpen) return;
  const n = {}; S.grid.forEach(c => { if (c && !c.treille) { const s = P[c.pid].strate; n[s] = (n[s] || 0) + 1; } });
  m.innerHTML = '<b>Strates</b>' + ['Arbre', 'Arbuste', 'Grimpante', 'Herbacée', 'Racine', 'Couvre-sol'].map(s => '<button type="button" class="sch' + (ui.strF === s ? ' on' : '') + '" data-act="strate-set" data-s="' + s + '">' + strIco(s) + '<span>' + s + '</span><em>' + (n[s] || 0) + '</em></button>').join('') + '<button type="button" class="sch' + (!ui.strF ? ' on' : '') + '" data-act="strate-set" data-s="">Tout afficher</button>';
}
function renderTools() { const sf = $('spadefab'); if (sf) sf.classList.toggle('pulse', !(S.spots || []).length && ui.tool !== 'spade'); document.querySelectorAll('#tools [data-tool], #spadefab[data-tool]').forEach(b => b.classList.toggle('on', (ui.tool || 'select') === b.dataset.tool)); }
/* ---------- navigation caméra : souris, clavier, tactile ---------- */
const camBox = () => { const svg = $('garden'), r = svg.getBoundingClientRect(), { w, h } = vsize(), s = Math.min(r.width / w, r.height / h) || 1; return { r, w, h, s, x: view.cx - w / 2, y: view.cy - h / 2, ox: (r.width - w * s) / 2, oy: (r.height - h * s) / 2 }; };
const camWorld = (cx, cy) => { const b = camBox(); return { x: b.x + (cx - b.r.left - b.ox) / b.s, y: b.y + (cy - b.r.top - b.oy) / b.s }; };
function camPan(dx, dy) { const b = camBox(); view.cx -= dx / b.s; view.cy -= dy / b.s; applyView(); }
function camZoomAt(f, cx, cy) {
  if (!(f > 0) || !isFinite(f)) return; const p = camWorld(cx, cy); view.z = clamp(view.z * f, camMin(), CAM.zoomMax); applyView();
  const q = camWorld(cx, cy); view.cx += p.x - q.x; view.cy += p.y - q.y; applyView();
}
function camReset() { view = defView(); VROT = 0; render(); }
const camNavMode = () => (ui.tool === 'select' || ui.tool === 'move') && !ui.mode;
const camTyping = t => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""]'));
const cam = (function initCamera() {
  const wrap = document.querySelector('.garden-wrap'); if (!wrap) return { destroy() {} };
  const ptrs = new Map(); let g = null, blockUntil = 0; const keys = new Set(); let raf = 0, last = 0;
  const L = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); L.push([t, ev, fn, o]); };
  const cent = () => { const [a, b] = [...ptrs.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const reset = () => { ptrs.clear(); g = null; keys.clear(); cancelAnimationFrame(raf); raf = 0; };
  on(wrap, 'pointerdown', e => {
    if (!e.target.closest || !e.target.closest('#garden')) return;
    if (e.pointerType === 'mouse') [...ptrs].forEach(([id, q]) => { if (q.type === 'mouse') ptrs.delete(id); });
    if (ptrs.size === 0) { g = null; blockUntil = 0; }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, type: e.pointerType, btn: e.button, dead: false, active: false });
    if (e.pointerType === 'mouse') {
      if (e.button === 2 || e.button === 1) { g = { mode: 'pan', id: e.pointerId, forced: true }; try { wrap.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); }
      else if (e.button === 0 && (ui.tool === 'move' || (view.z > 1.001 && camNavMode()))) g = { mode: 'pan', id: e.pointerId };
      return;
    }
    if (ptrs.size === 1) { if (camNavMode()) g = { mode: 'pan', id: e.pointerId }; }
    else if (ptrs.size === 2) { const c = cent(); g = { mode: 'pinch', x: c.x, y: c.y, d: c.d }; blockUntil = Infinity; }
  });
  on(window, 'pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return; const px = p.x, py = p.y; p.x = e.clientX; p.y = e.clientY;
    if (g && g.mode === 'pinch' && ptrs.size === 2) { const c = cent(); camPan(c.x - g.x, c.y - g.y); camZoomAt(c.d / g.d, c.x, c.y); g.x = c.x; g.y = c.y; g.d = c.d; return; }
    const far = Math.hypot(p.x - p.sx, p.y - p.sy) > CAM.dragPx;
    if (far && !p.active && !p.dead) { p.active = true; blockUntil = Infinity; }
    if (g && g.mode === 'pan' && g.id === e.pointerId && p.active && !p.dead) { if (g.moved) camPan(p.x - px, p.y - py); else { g.moved = true; camPan(p.x - p.sx, p.y - p.sy); } }
  });
  const up = e => {
    const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
    if (g && g.mode === 'pinch') { g = null; ptrs.forEach(q => { q.dead = true; }); }
    else if (g && g.id === e.pointerId) g = null;
    if (blockUntil === Infinity || p.active) blockUntil = performance.now() + (ptrs.size ? 1e9 : 400);
    if (!ptrs.size) { if (blockUntil > performance.now() + 1e8) blockUntil = performance.now() + 400; }
  };
  on(window, 'pointerup', up); on(window, 'pointercancel', e => { up(e); if (e.type === 'pointercancel') { ptrs.delete(e.pointerId); } });
  on(wrap, 'lostpointercapture', e => { if (ptrs.has(e.pointerId) && ptrs.get(e.pointerId).forced) up(e); });
  on(window, 'blur', reset); on(document, 'visibilitychange', () => { if (document.hidden) { reset(); try { flushTasks(); save(); } catch (e) {} } });
  on(wrap, 'click', e => { if (blockUntil === Infinity || performance.now() < blockUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  on(wrap, 'contextmenu', e => { if (e.target.closest && e.target.closest('#garden')) e.preventDefault(); });
  on(wrap, 'wheel', e => {
    if (!e.target.closest || !e.target.closest('#garden')) return; e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1), steps = clamp(e.ctrlKey ? dy / 12 : dy / 100, -3, 3);
    camZoomAt(Math.pow(CAM.wheelStep, -steps), e.clientX, e.clientY);
  }, { passive: false });
  // clavier : ZQSD / WASD / flèches, Espace pour recentrer
  const DIR = { arrowup: [0, 1], z: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1], arrowleft: [1, 0], q: [1, 0], a: [1, 0], arrowright: [-1, 0], d: [-1, 0] };
  const loop = t => { if (!keys.size) { raf = 0; return; } const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; let dx = 0, dy = 0; keys.forEach(k => { dx += DIR[k][0]; dy += DIR[k][1]; }); const n = Math.hypot(dx, dy); if (n) camPan(dx / n * CAM.keyPxPerSec * dt, dy / n * CAM.keyPxPerSec * dt); raf = requestAnimationFrame(loop); };
  on(document, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || camTyping(e.target) || $('layer').innerHTML) return; const k = (e.key || '').toLowerCase();
    if (DIR[k]) { e.preventDefault(); if (!keys.has(k)) keys.add(k); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } return; }
    if (e.key === ' ' && !(e.target.closest && e.target.closest('button,a,summary,[role="button"],.cell'))) { e.preventDefault(); camReset(); }
  });
  on(document, 'keyup', e => { keys.delete((e.key || '').toLowerCase()); });
  return { reset, destroy() { reset(); L.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o)); L.length = 0; }, state: () => ({ ptrs: ptrs.size, g: g && g.mode, keys: keys.size }), step: dt => { /* test */ let dx = 0, dy = 0; keys.forEach(k => { dx += DIR[k][0]; dy += DIR[k][1]; }); const n = Math.hypot(dx, dy); if (n) camPan(dx / n * CAM.keyPxPerSec * dt, dy / n * CAM.keyPxPerSec * dt); } };
})();
window.addEventListener('resize', () => { applyView(); }); window.addEventListener('orientationchange', () => setTimeout(applyView, 120));
const TUTO = [
  { get t() { return isY() ? 'Bienvenue, ' + pName() : 'Bienvenue, Gardien du Noyau'; }, get x() { return isY() ? 'Ici, tu cultives une vraie forêt comestible, un petit geste par jour. L’oiseau messager t’a apporté un colis de graines : touche Guildéon en bas à droite, il t’aide à l’ouvrir.' : 'Ici, tu cultives une vraie forêt comestible, un petit geste par jour. Touche Guildéon en bas à droite : il te propose ton booster, des cartes de plantes de saison.'; }, target: '#gmasc', done: () => S.boosters >= 1 },
  { t: 'Prends la pelle', x: 'Touche ton jardinier (la bulle verte flotte au-dessus de lui), puis « Prendre la pelle ». Choisis une guilde (petite, moyenne ou grande), une haie ou une plante isolée, puis touche le sol du jardin pour la poser.', target: '#garden', done: () => (S.spots || []).length > 0 },
  { t: 'Choisis une plante', x: 'Touche ta guilde : tu vois ses emplacements libres et la strate de chacun (arbre, arbuste, herbacées…). Choisis une carte : elle rejoint la liste du jardinier.', target: '#garden', done: () => (S.pq && S.pq.length) || S.maxPlantings > 0 },
  { t: 'Le jardinier travaille', x: 'Il suit les sentiers et fait les tâches une par une : planter, puis arroser, pailler, récolter. Rien n’est instantané, il faut un peu de patience. Plante au moins trois cartes pour lancer ton jardin.', target: '#garden', done: () => S.maxPlantings >= 3 },
  { t: 'Arrose et soigne', x: 'Chaque guilde a une goutte bleue : touche-la pour demander l’arrosage de toutes ses plantes. Les pastilles sur les plantes (goutte, panier, paillage…) sont d’autres tâches à confier au jardinier.', target: '#garden', next: true },
  { t: 'Un jardin en temps réel', x: 'Le jardin vit au rythme du vrai calendrier : un jour de jeu par jour réel, saisons comprises. Chaque nuit, tes plantes poussent et la météo change : une annuelle donne en quelques jours, un arbre en deux mois environ, et une plante arrosée dans la journée pousse plus vite. Reviens chaque jour pour arroser, pailler et récolter : si tu t’absentes plus de trois jours, le jardin se met à dépérir.', target: '#garden', next: true },
  { t: 'Lis ton jardin', x: 'Une goutte bleue veut dire « j’ai soif », un panier « prête à récolter ». Un bandeau coloré t’annonce la veille gel, canicule, sécheresse, tempête ou orage : prépare-toi, les guildes résistent mieux.', target: '#garden', next: true },
  { t: 'XP et compétences', x: 'Chaque geste (planter, tondre, cuisiner, réussir un objectif) te donne de l’XP. À chaque niveau, tu gagnes 1 point à dépenser dans « Compétences » pour débloquer ou améliorer un savoir-faire. Tu as déjà 1 point offert.', target: '[data-act="skills"]', next: true },
  { t: 'Ginkgos et boutique', x: isY() ? 'Les ginkgos sont la monnaie de la Communauté : ils viennent de l’arbre à ginkgos et des colis que tu reçois. Au Comptoir, tu les dépenses en godets, paillage, compost et matériel.' : 'Tu gagnes des ginkgos en ouvrant le booster et en réussissant les objectifs de Guildéon. À la boutique, tu les dépenses en paillage, compost, atelier, poulailler et plus encore.', target: '[data-act="shop"]', next: true },
  { t: 'Guildéon, ton guide', x: 'Guildéon te propose des objectifs et t’apprend les guildes : un arbre entouré de plantes complémentaires. Ouvre-le quand tu veux un conseil. Bon jardin !', target: '#gmasc', next: true, last: true }
];
/* ---------- un bouton « Y aller » pour chaque mission : lance la bonne tâche ou ouvre le bon écran ---------- */
function fireAct(act, k) { const b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.act = act; if (k) b.dataset.k = k; document.body.appendChild(b); b.click(); b.remove(); }
function goTask(pre, hint) { const t = G.buildTasks(S).all.find(x => pre.some(p => x.id === p || (p.slice(-1) === '-' && x.id.indexOf(p) === 0))); render(); if (t) { doTask(t.id); return true; } if (hint) toast(hint); return false; }
function goMat(ks, hint) { const k = ks.find(x => (S.mats[x] || 0) > 0); if (k) { fireAct('mode-mat', k); if (!INSTANT.includes(k)) toast('Touche le jardin pour poser : ' + MATS[k].n.toLowerCase() + '.'); return; } toast(hint); openShop(); }
function goPlant() {
  const free = (S.spots || []).find(sp => !sp.f && sp.cells.some(i => !S.grid[i] && !(S.pq || []).some(q => q.i === i)));
  const nC = Object.values(S.cards || {}).reduce((a, b) => a + b, 0);
  if (!nC) { if (S.boosters > 0) { openBooster(); return; } toast('Tu n’as plus de plante à planter : sème en nursery ou attends le prochain colis.'); openSerre(); return; }
  if (free) { openSpot(free.id); return; } toast((S.spots || []).some(sp => !sp.f) ? 'Tous tes emplacements sont pleins : pose une nouvelle guilde avec la pelle.' : 'Pose d’abord une guilde avec la pelle, puis plantes-y tes plantes.'); openSpade();
}
const GOT = {
  'c-water': ['Arroser', () => goTask(['water-'], 'Aucune plante n’a soif pour l’instant : reviens après une journée sèche.')],
  'c-harvest': ['Récolter', () => goTask(['harv-'], 'Rien n’est mûr pour l’instant : les récoltes viennent avec la saison.')],
  'c-mulch': ['Pailler', () => goTask(['mulch'], (S.mats.paillage || 0) > 0 ? 'Toutes tes plantes sont déjà paillées.' : 'Il te faut du paillage : apporte des feuilles mortes aux Mycéliens ou achète-en à la boutique.')],
  'c-compost': ['Composter', () => openCompost()],
  'c-plant': ['Planter', goPlant], 'c-cards': ['Planter', goPlant],
  'c-sem': ['Semer', () => openSerre()], 'c-seeds': ['Semer', () => openSerre()],
  'c-meals': ['Cuisiner', () => openKitchen()], 'c-frigo': ['Garde-manger', () => openKitchen()], cook: ['Cuisiner', () => openKitchen()],
  'c-photo': ['Photographier', () => { if (!goTask(['act-photo'])) { toast('Aucun animal à photographier pour l’instant : guette les visiteurs et touche l’appareil photo quand l’un d’eux passe.'); openCam(); } }],
  'c-scare': ['Effaroucher', () => goTask(['scare-'], 'Aucun visiteur gênant au jardin pour l’instant.')],
  'c-detente': ['Se poser', () => goTask(['act-detente'], 'Pose un banc ou un hamac pour te détendre au jardin.')],
  'c-send': ['Envoyer', () => { if (!goTask(['send'])) openTaniereTransmission(); }],
  'c-feuillesD': ['Ramasser des feuilles', () => fireGo('feuilles')],
  'c-gardiens': ['Les Gardiens', () => openRefuge('gardiens')], 'c-semeurs': ['Les Semeurs', () => openRefuge('semeurs')], 'c-myceliens': ['Les Mycéliens', () => openRefuge('myceliens')], 'c-veilleurs': ['Les Veilleurs', () => openRefuge('veilleurs')],
  dechets: ['Ramasser', () => goTask(['dechets'], 'Le terrain est propre : il n’y a plus de déchets à ramasser.')],
  recycle: ['Atelier de fabrication', () => openFabrique()], fabrique: ['Atelier de fabrication', () => openFabrique()],
  bitume: ['Débitumer', () => goTask(['bitume'], 'Le chantier de débitumage est en cours : reviens demain.')],
  puits: ['Aller au puits', () => { if (!goTask(['puits'])) openPuits(); }],
  refuge: ['Poser un abri', () => { if (['pierres', 'boismort', 'hotel'].some(x => (S.mats[x] || 0) > 0)) goMat(['pierres', 'boismort', 'hotel'], ''); else { toast('Fabrique un tas de bois mort ou un hôtel à insectes avec des bûches, puis pose-le au jardin.'); openFabrique(); } }],
  cuve: ['Poser la cuve', () => goMat(['cuve'], 'Il te faut une cuve de récupération : elle est à la boutique.')],
  banc: ['Poser un banc', () => goMat(['banc', 'hamac'], 'Il te faut un banc ou un hamac : la boutique en propose.')],
  feeder: ['Remplir la mangeoire', () => { if (!goTask(['act-feeder'])) goMat(['mangeoire'], 'Il te faut une mangeoire : la boutique en propose.'); }],
  trap: ['Piège photo', () => goTask(['act-trap', 'act-trapset'], 'Le piège photo n’est pas encore disponible.')],
  bouquet: ['Cueillir', () => goTask(['act-bouquet', 'fleurs'], 'Pas encore de fleurs à cueillir : laisse pousser la prairie.')],
  tisane: ['Préparer', () => goTask(['act-tisane'], 'Il te faut des plantes à tisane (menthe, mélisse…) dans ton jardin.')],
  affut: ['Faire l’affût', () => goTask(['act-affut'], 'L’affût se fait à la tombée du jour.')],
  ronde: ['Faire la ronde', () => goTask(['act-ronde'], 'La ronde se fait le soir, avec la lampe.')],
  heal: ['Soigner', () => { if (!goTask(['heal'])) { toast('Aucune plante malade : fabrique un purin à l’avance pour être prêt.'); openFabrique(); } }],
  mow: ['Tondre', () => fireAct('tool-faux')],
  spade: ['Prendre la pelle', () => openSpade()], plant: ['Planter', goPlant],
  serre: ['Ouvrir la nursery', () => openSerre()], booster: ['Ouvrir un colis', () => openBooster()],
  skills: ['Compétences', () => openSkills()], herbier: ['Herbier', () => openHerbier()], quiz: ['Quiz du savoir', () => openLearn()],
  album: ['Album', () => openAlbum()], cam: ['Appareil photo', () => { toast('Appareil photo : cadre ton jardin ou une guilde, puis déclenche.'); openCam(); }], kitchen: ['Cuisine', () => openKitchen()], atelier: ['Atelier', () => openAtelier()],
  vivant: ['Ce qui attire le vivant', () => { toast('Sol couvert, fleurs et refuge : le premier visiteur viendra tout seul. Regarde l’album pour voir qui est passé.'); openAlbum(); }],
  conseil2: ['Ouvrir le Conseil', () => openConseil()]
};
/* missions écrites sans destination : où aller pour chacune */
const GOMIS = { p3: 'plant', plant2: 'plant', plant3: 'serre', p12: 'plant', p30: 'plant', guilde1: 'plant', sp6: 'plant', sp12: 'plant', rare1: 'plant', hiver: 'plant', spot1: 'spade', guilde2: 'spade', guilde4: 'spade',
  plant1: 'booster', booster: 'booster', serre0: 'serre', semis1: 'serre', serre1: 'serre', skill1: 'skills', cut1: 'serre-bouture', bouture1: 'serre-bouture', terreau1: 'shop', shop1: 'shop', boutique1: 'shop',
  mush1: 'forest', herbier1: 'herbier', herbier2: 'herbier', quiz1: 'quiz', quiz10: 'quiz', photo1: 'c-photo', snap3: 'cam', snapa: 'c-photo', snapg: 'cam', album3: 'album', album8: 'album', album14: 'album',
  detente1: 'c-detente', banc1: 'banc', feeder1: 'feeder', trap1: 'trap', bouquet1: 'bouquet', tisane1: 'tisane', affut1: 'affut', ronde1: 'ronde', scare1: 'c-scare',
  eau3: 'c-water', cuve1: 'cuve', rec3: 'c-harvest', repas1: 'cook', repas5: 'cook', fete1: 'cook', paille1: 'c-mulch', paille3: 'c-mulch', sol1: 'c-mulch', compost1: 'c-compost', atelier1: 'atelier', conserve1: 'kitchen', soin1: 'heal',
  tonte1: 'mow', auto25: 'kitchen', auto50: 'kitchen', dechets1: 'dechets', pots1: 'recycle', bitume1: 'bitume', puits1: 'puits', refuge1: 'refuge', vivant1: 'vivant', conseil1: 'conseil2', send1: 'c-send', wild1: 'tuto-wild', faux1: 'tuto-faux' };
const qGo = q => q.go || GOMIS[q.id] || '';
function fireGo(w) { const b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.act = 'guil-go'; b.dataset.go = w; document.body.appendChild(b); b.click(); b.remove(); }
const GOLBL = { 'lesson-gardiens': 'Répondre', 'lesson-semeurs': 'Répondre', 'lesson-myceliens': 'Répondre', 'lesson-veilleurs': 'Répondre', conseil: 'Ouvrir le Conseil', ginkgo: 'Semer le ginkgo', 'tuto-faux': 'Prendre la faux', 'tuto-guild': 'Poser la guilde', 'tuto-booster': 'Ouvrir le booster', 'tuto-plant': 'Ouvrir ma guilde', 'tuto-serre': 'Ouvrir la nursery', 'tuto-mulch': 'Voir comment pailler', 'tuto-wild': 'Cueillir', forest: 'Aller en forêt', shop: 'Aller à la boutique' };
const TSVG = {
  mulch: '<svg class="tsv" viewBox="0 0 320 176" role="img" aria-label="Sol nu à gauche, sol paillé à droite"><rect width="320" height="176" fill="#eaf4f6"/><rect y="96" width="160" height="80" fill="#8a5a36"/><rect x="160" y="96" width="160" height="80" fill="#8a5a36"/><path d="M160 96h160v10H160z" fill="#d9b25a"/><path d="M164 98c8-5 14 4 22-1s14 4 22-1 14 4 22-1 14 4 22-1 14 4 22-1 14 3 22-1" fill="none" stroke="#b98a2e" stroke-width="3"/><path d="M166 104c10-4 16 4 26 0s16 4 26 0 16 4 26 0 16 4 26 0 16 4 26 0" fill="none" stroke="#c99a3a" stroke-width="3"/><line x1="160" y1="0" x2="160" y2="176" stroke="#fff" stroke-width="3"/><g fill="none" stroke="#2f7a3c" stroke-width="3" stroke-linecap="round"><path d="M80 96V70M80 80c-10-4-14-10-14-16M80 74c10-4 14-10 14-16"/><path d="M240 96V70M240 80c-10-4-14-10-14-16M240 74c10-4 14-10 14-16"/></g><g fill="#e0b25a"><circle cx="30" cy="28" r="12"/></g><g stroke="#e0b25a" stroke-width="3" stroke-linecap="round"><path d="M30 8v-4M30 48v4M10 28H6M50 28h4M16 14l-3-3M44 14l3-3"/></g><g fill="none" stroke="#5aa7c7" stroke-width="3" stroke-linecap="round"><path d="M60 92c0-12 4-16 4-24M100 92c0-12-4-16-4-24" stroke-dasharray="3 5"/></g><g fill="#4a9bd0"><path d="M222 126c-4 6-4 9 0 9s4-3 0-9zM250 132c-4 6-4 9 0 9s4-3 0-9zM272 124c-4 6-4 9 0 9s4-3 0-9z"/></g><text x="80" y="132" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">Sol nu</text><text x="80" y="148" text-anchor="middle" font-size="10" fill="#f3e3cf">l’eau s’évapore</text><text x="240" y="152" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">Sol paillé</text><text x="240" y="166" text-anchor="middle" font-size="10" fill="#f3e3cf">l’eau reste, la terre se nourrit</text></svg>',
  guild: '<svg class="tsv" viewBox="0 0 320 196" role="img" aria-label="Les strates d’une guilde"><rect width="320" height="196" fill="#eaf4f6"/><rect y="146" width="320" height="50" fill="#8a5a36"/><rect y="140" width="320" height="8" fill="#5b9a45"/><rect x="154" y="62" width="12" height="80" rx="4" fill="#7a5632"/><circle cx="160" cy="48" r="38" fill="#3f8f4a"/><circle cx="136" cy="62" r="22" fill="#4aa055"/><circle cx="186" cy="60" r="24" fill="#4aa055"/><circle cx="70" cy="112" r="24" fill="#6fae55"/><rect x="66" y="124" width="8" height="18" fill="#7a5632"/><path d="M168 140c14-20 2-40 14-60" fill="none" stroke="#c0623a" stroke-width="4"/><g fill="#e8b94a"><circle cx="182" cy="80" r="4"/><circle cx="176" cy="104" r="4"/></g><g fill="none" stroke="#3f8f4a" stroke-width="3" stroke-linecap="round"><path d="M236 140v-30M236 124c-10-4-12-12-12-18M236 118c10-4 12-12 12-18M262 140v-22M262 130c-8-3-10-9-10-14M262 126c8-3 10-9 10-14"/></g><path d="M20 140c12-8 20-8 32 0s20 8 32 0" fill="none" stroke="#2f7a3c" stroke-width="4"/><path d="M236 150c-6 12-6 22 0 30M236 150c6 12 6 22 0 30" fill="#e07a2a" stroke="#c9631a" stroke-width="3"/><g font-size="10" font-weight="700" fill="#22402a"><text x="214" y="30">Arbre</text><text x="22" y="84">Arbuste</text><text x="196" y="94">Liane</text><text x="214" y="96">Herbacée</text><text x="20" y="136">Couvre-sol</text><text x="250" y="174">Racine</text></g></svg>',
  serre: '<svg class="tsv" viewBox="0 0 320 150" role="img" aria-label="La serre et ses pots"><rect width="320" height="150" fill="#eaf4f6"/><path d="M40 120V60l120-40 120 40v60z" fill="#cfe9ef" stroke="#4a7a86" stroke-width="3"/><path d="M160 20v100M100 40v80M220 40v80M40 90h240" stroke="#4a7a86" stroke-width="2"/><g fill="#c0623a"><path d="M70 120l4-22h22l4 22zM140 120l4-22h22l4 22zM210 120l4-22h22l4 22z"/></g><g fill="none" stroke="#2f7a3c" stroke-width="3" stroke-linecap="round"><path d="M85 98V76M85 86c-8-3-10-9-10-14M85 82c8-3 10-9 10-14M155 98V70M155 82c-8-3-10-9-10-14M155 76c8-3 10-9 10-14M225 98V80M225 88c-6-2-8-7-8-11"/></g><rect y="120" width="320" height="30" fill="#8a5a36"/><text x="160" y="140" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">Toutes les plantes en pot, prêtes à replanter</text></svg>',
  wild: '<svg class="tsv" viewBox="0 0 320 120" role="img" aria-label="Plantes sauvages comestibles"><rect width="320" height="120" fill="#eaf4f6"/><rect y="86" width="320" height="34" fill="#6b4a2c"/><rect y="80" width="320" height="8" fill="#5b9a45"/><g fill="none" stroke="#2f7a3c" stroke-width="3" stroke-linecap="round"><path d="M60 82V46M60 62c-12-4-16-12-16-20M60 56c12-4 16-12 16-20"/><path d="M140 82V34M140 60c-14-5-18-16-18-26M140 48c14-5 18-16 18-26"/><path d="M230 82V54M230 66c-10-3-12-10-12-16M230 62c10-3 12-10 12-16"/></g><g fill="#f2d24a"><circle cx="268" cy="62" r="8"/></g><g stroke="#f2d24a" stroke-width="2"><path d="M268 50v-4M268 74v4M256 62h-4M280 62h4"/></g><text x="160" y="108" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">Ortie · ail des ours · pissenlit · plantain…</text></svg>'
};
function tutoPop(k) {
  const ok = (act, lbl) => '<div class="acts" style="margin-top:10px"><button type="button" class="btn" data-act="tuto-do" data-k="' + act + '">' + lbl + '</button> <button type="button" class="btn sm" data-act="close">Plus tard</button></div>';
  const P3 = t => '<p class="note-p">' + t + '</p>';
  if (k === 'faux') modal('La faux et le paillage', TSVG.mulch + P3('<b>Le paillage</b> est une couche d’herbe ou de paille posée au pied des plantes. Il garde l’eau, nourrit la terre en se décomposant et empêche les mauvaises herbes. Ta faux le fabrique : chaque zone d’herbe fauchée te donne 1 paillage.') + P3('<b>Comment faire :</b> touche « Tondre » puis glisse le doigt sur l’herbe pour tracer un chemin. Fauche 3 zones.') + ok('faux', 'Prendre la faux'));
  else if (k === 'guild') modal('Qu’est-ce qu’une guilde ?', TSVG.guild + P3('<b>Une guilde</b> est une petite équipe de plantes qui s’entraident, comme dans une forêt : un arbre au centre (ombre, fruits), des arbustes, une liane, des herbacées, des racines et des couvre-sol. Chaque étage s’appelle une <b>strate</b>. Ensemble, elles se partagent la lumière, l’eau et les nutriments.') + P3('<b>Comment faire :</b> touche « Pelle », choisis « Petite guilde », puis touche l’herbe pour la poser.') + ok('guild', 'Ouvrir la Pelle'));
  else if (k === 'booster') {
    const ps = Object.keys(Object.assign({}, S.seeds || {}, S.cards || {})).map(id => P[id]).filter(Boolean), sp = ps.find(p => p.strate === 'Arbuste' && p.rarete === 'Commune') || ps[0] || Object.values(P).find(p => p.strate === 'Arbuste' && p.rarete === 'Commune') || Object.values(P)[0];
    modal('Comment lire une carte plante', P3(S.nurs ? 'Chaque carte du sachet est <b>une graine ou un noyau</b> : une espèce à semer en godet dans ta nursery, puis à planter. Voici' : 'Chaque carte du booster est <b>une espèce à planter</b>. Voici une vraie carte, avec ses parties encadrées en jaune :') + '<div class="tc-wrap" id="tcw">' + cardHtml(sp) + '</div><ol class="mc-leg"><li><b>Illustration</b> : l’aspect de la plante (il change avec les saisons).</li><li><b>Nom</b> courant et nom latin.</li><li><b>Étiquettes</b> : la strate (l’étage de la forêt où elle pousse : arbre, arbuste, herbacée, couvre-sol…), la façon de la multiplier (graine, plant, bouture) et si elle craint le gel.</li><li><b>Calendrier</b> : les 12 mois. Vert = semis ou plantation, orange = récolte, cadre noir = mois en cours. Plante-la quand c’est vert !</li><li><b>Pied de carte</b> : numéro et rareté (◆ commune, ◆◆◆ rare).</li></ol>' + ok('booster', G.boosterReady(S) ? 'Ouvrir mon booster' : 'Compris'));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const w = document.getElementById('tcw'); if (!w) return; const wr = w.getBoundingClientRect(), c = w.querySelector('.card'); if (!c) return;
      const R = (sels, n) => { const els = sels.map(s => c.querySelector(s)).filter(Boolean); if (!els.length) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; els.forEach(el => { const r = el.getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); });
        const d = document.createElement('div'); d.className = 'fr'; d.style.cssText = 'left:' + (x0 - wr.left - 3) + 'px;top:' + (y0 - wr.top - 3) + 'px;width:' + (x1 - x0 + 6) + 'px;height:' + (y1 - y0 + 6) + 'px'; d.innerHTML = '<span class="mc-n">' + n + '</span>'; w.appendChild(d); };
      R(['.art'], 1); R(['h4', '.lat'], 2); R(['.tags'], 3); R(['.cal-wrap'], 4); R(['.cfoot'], 5);
    }));
  }
  else if (k === 'plant') modal('Planter dans ta guilde', P3('Ta guilde est <b>surlignée en jaune sur la carte</b>. Touche-la : tu verras en haut <b>les plantes que tu peux y planter</b> (tes cartes), et en dessous celles qui y sont déjà.') + P3('<b>Astuce :</b> mets l’arbre au centre, puis les arbustes, les herbacées et les couvre-sol autour. Les cartes « De saison » se plantent tout de suite.') + P3('<b>L’autre façon de planter :</b> la <b>serre</b> (en bas) contient toutes les plantes du jeu, en pot. Tu pourras y multiplier tes plantes plus tard : bouture, semis, division.') + '<div class="acts" style="margin-top:10px"><button type="button" class="btn" data-act="tuto-do" data-k="spot">Ouvrir ma guilde</button> <button type="button" class="btn sm" data-act="tuto-do" data-k="serre">Voir la serre</button> <button type="button" class="btn sm" data-act="close">Plus tard</button></div>');
  else if (k === 'serre' && S.nurs) modal('La nursery', TSVG.serre + P3('<b>La nursery</b> est le cœur de la révolution : tu y sèmes tes <b>graines et tes noyaux</b> en godet. Ils germent en 1 à 3 jours ; tu récupères alors un jeune plant, prêt à être planté dans ta guilde. Chaque semis prend un godet, qui part en terre avec la plante.') + P3('Tes graines viennent des sachets (boosters), de tes récoltes et de la forêt : en cueillant des plantes sauvages, tu ramasses des graines et des noyaux de nos essences locales.') + ok('serre', 'Ouvrir la nursery'));
  else if (k === 'serre') modal('La serre', TSVG.serre + P3('<b>La serre</b> est l’autre façon de planter : toutes les plantes du jeu y sont, en pot. Tu les achètes avec des ginkgos et tu les replantes ensuite dans ton jardin. Plus tard, tu pourras y <b>multiplier</b> tes plantes : bouture, semis, division.') + ok('serre', 'Ouvrir la serre'));
  else if (k === 'mulch') modal('Pailler tes plantes', TSVG.mulch + P3('Tu as du paillage grâce à ta faux. Pour pailler : touche le bouton rond « Pailler » (la feuille, surlignée en jaune), ou touche une plante puis l’icône paillage. Le jardinier étale le paillage au pied de la plante. Fais-le sur 3 plantes.') + '<div class="acts" style="margin-top:10px"><button type="button" class="btn" data-act="tuto-do" data-k="x">Compris</button></div>');
  else if (k === 'wild') modal('Les plantes sauvages', TSVG.wild + P3('La forêt offre gratuitement des plantes comestibles de saison : <b>orties, ail des ours, pissenlit, plantain…</b> Ne cueille que ce que tu reconnais avec certitude. Touche la mission « Cueillir des plantes sauvages » (panier sur la carte) : le jardinier ramène 2 à 4 plantes dans ton garde-manger.') + ok('wild', 'Cueillir'));
}
function hlTargets() {
  const c = G.chainCur(S); if (!c) return [];
  const sp = (S.spots || []).length;
  const T = { faux1: ui.tool === 'faux' ? [] : ['#brtiles [data-act="tool-faux"]', '[data-act="mow-pick"][data-k="faux"]'], spot1: sp ? [] : ['#brtiles [data-act="tool-spade"]', '[data-act="spade-pick"][data-k="0"]'], plant1: ['[data-act="task"][data-id="booster"]', '.pack'], plant2: ['.gcards .card.on', '.gcards .card:not(.no)', '#brtiles [data-act="serre-open"]'], serre0: ['#brtiles [data-act="serre-open"]'], semis1: ['[data-act="nurs-sow"]', '#brtiles [data-act="serre-open"]'], plant3: ['[data-act="serre-sem-collect"]', '[data-act="serre-sem-all"]', '#brtiles [data-act="serre-open"]', '.gcards .card:not(.no)'], paille1: ['[data-act="gt-mulch"]'], wild1: ['[data-act="task"][data-id="act-sauvages"]'] };
  return T[c] || [];
}
function renderHL() {
  document.querySelectorAll('.hl').forEach(e => e.classList.remove('hl')); if (VIS || ftueOn()) return;
  const cur = G.chainCur(S), sp = cur === 'plant2' ? (S.spots || []).find(o => o.t === 'guild') : null;
  if (typeof V3D !== 'undefined' && V3D.hlSpot) { if (sp) { V3D.hlSpot(sp.id); ui.hlSp = true; } else if (ui.hlSp) { V3D.hlSpot(null); ui.hlSp = false; } }
  hlTargets().forEach(sel => { const el = document.querySelector(sel); if (el) el.classList.add('hl'); });
  if (ui.lastCur !== undefined && cur && cur !== ui.lastCur) ui.pendG = true; ui.lastCur = cur;
  if (ui.pendG && !document.querySelector('#layer .modal') && !ui.gOpen) { ui.pendG = false; setTimeout(() => { if (!document.querySelector('#layer .modal') && !ui.gOpen) { ui.gOpen = true; render(); } }, 700); }
}
/*__SONS__*/
/*__FTUE__*/
function renderTuto() {
  const el = $('tuto'); if (!el) return; document.querySelectorAll('.tuto-ring').forEach(e => e.classList.remove('tuto-ring'));
  const t = S.tuto; if (!t || t.done || t.step == null || t.step >= TUTO.length || G.chainCur(S)) { el.hidden = true; return; }
  let st = TUTO[t.step], guard = 0;
  while (st && st.done && st.done() && guard++ < TUTO.length) { t.step++; st = TUTO[t.step]; }
  if (!st) { t.done = true; el.hidden = true; save(); return; }
  if (document.querySelector('#layer .modal')) { el.hidden = true; return; }
  if (st.target && (st.target.indexOf('#today') === 0 || st.target === '#strip') && !ui.trayOpen) { ui.trayOpen = true; applyHud(); }
  el.hidden = false;
  el.innerHTML = yt('<div class="tk"><span>Premiers pas · ' + (t.step + 1) + ' / ' + TUTO.length + '</span></div><h4>' + st.t + '</h4><p>' + st.x + '</p><div class="tbar"><i style="width:' + Math.round((t.step + 1) / TUTO.length * 100) + '%"></i></div><div class="tact"><button type="button" class="btn sm" data-act="tuto-skip">Passer le tutoriel</button>' + (st.next ? '<button type="button" class="btn sm primary" data-act="tuto-next">' + (st.last ? 'Terminer' : 'Suivant') + '</button>' : '') + '</div>');
  const tg = st.target && document.querySelector(st.target); if (tg) tg.classList.add('tuto-ring');
}
/* ---------- Campagne des quatre peuples (nouvelles parties) : arrivée d'un peuple, leçon, Conseil ---------- */
const ARC_LEAD = { gardiens: ['mei', null], semeurs: ['zuri', null], myceliens: ['indira', null], veilleurs: ['yuna', null] };
function arcLead(k) { const L = ARC_LEAD[k]; if (!L) return null; const I = (k === 'semeurs' && G.leadAlt(S, 'Zuri')) || (k === 'veilleurs' && G.leadAlt(S, 'Yuna')) || (k === 'gardiens' ? G.MEI : k === 'semeurs' ? G.ZURI : k === 'myceliens' ? G.INDIRA : k === 'veilleurs' ? G.YUNA : L[1]); return { img: L[0] ? portraitImg(L[0], 96) : '', n: I.n, t: I.t }; }
function arcSceneMaybe() {
  if (!S || ftueOn() || !S.arcV || !S.arcNew || S.demo || !S.chosen || $('layer').innerHTML || (S.tuto && !S.tuto.done && S.tuto.step != null && S.tuto.step < 99)) return;
  const k = S.arcNew; S.arcNew = null; save();
  if (/^acte2-/.test(k)) { const i = +k.slice(6), A2 = G.ARCS2[i], L2 = A2.k ? arcLead(A2.k) : null;
    modal((i === 0 ? 'Acte II · La forêt nourricière' : 'Acte II') + ' · Chapitre ' + A2.n, (L2 ? '<div class="fy-card">' + L2.img + '<div class="fy-id"><b>' + esc(L2.n) + '</b><span>' + esc(L2.t) + '</span><strong>' + esc(G.TRADS[A2.k].g) + '</strong></div></div>' : '') + '<p class="tr-lead">' + esc(A2.t) + '</p><p class="note-p">' + esc(G.swapTxt(S, G.ACT2_INTRO[A2.k || 'fete'])) + '</p>' + (i === 0 ? '<p class="note-p"><small>L’acte I a réuni les quatre peuples. Dans l’acte II, chacun te transmet un savoir plus profond : multiplier, récupérer l’eau, soigner, accueillir les pollinisateurs, puis la fête des récoltes.</small></p>' : '') + '<button type="button" class="btn pri" data-act="close">Commencer le chapitre</button>'); return; }
  const inf = G.arcInfo(S), A = G.ARCS[Math.max(0, inf.chap - 1)];
  if (k === 'conseil') { modal('Chapitre ' + A.n + ' · ' + A.t, '<p class="note-p" style="text-align:center"><i>« Quatre peuples, une terre, une même table. »</i></p><p class="note-p">Les Gardiens, les Semeurs, les Mycéliens et les Veilleurs se retrouvent à la Table d’Abondance. Chacun t’a confié des membres : à toi de les répartir sur les chantiers du jardin. C’est maintenant toi qui relies les quatre peuples.</p><p class="note-p"><b>Ce qui change :</b> les membres du Conseil travaillent chaque jour, même quand tu n’es pas là. Un membre est deux fois plus efficace dans la spécialité de son peuple, et son peuple en est plus heureux.</p><div class="acts" style="justify-content:center"><button type="button" class="btn primary" data-act="conseil-open">Réunir le Conseil</button></div>'); return; }
  const T0 = G.TRIBE_INTRO[k], d = G.TRADS[k], L = arcLead(k); if (!T0) return; S.tribeSeen = S.tribeSeen || {}; S.tribeSeen[k] = true;
  modal('Chapitre ' + A.n + ' · ' + A.t, (L ? '<div class="fy-card">' + (L.img || '<div class="tr-ico">' + T0.ico + '</div>') + '<div class="fy-id"><b>' + esc(L.n) + '</b><span>' + esc(L.t) + '</span><strong>' + esc(d.g) + '</strong></div></div>' : '')
    + '<p class="tr-lead">' + esc(T0.lead) + '</p>' + T0.p.map(x => '<p class="note-p">' + esc(x) + '</p>').join('') + '<p class="tr-tip">💡 ' + esc(T0.tip) + '</p>'
    + '<p class="note-p"><small>À la fin du chapitre, ' + esc(L ? L.n : d.g) + ' te posera une question. ' + esc(d.g) + ' te confieront alors des membres pour le Conseil.</small></p><button type="button" class="btn pri" data-act="close">Commencer le chapitre</button>');
}
/* fiches de savoir des missions : on comprend d'abord, on essaie ensuite */
const SAVOIR = {
  trogne: { t: 'Qu’est-ce qu’une trogne ?', h: '<p class="note-p">Une <b>trogne</b> (on dit aussi <i>arbre têtard</i>) est un arbre que l’on coupe à quelques mètres du sol. Au lieu de mourir, il fait jaillir de sa tête des dizaines de jeunes branches.</p><p class="note-p">Tous les quelques années, on récolte ces branches : du <b>bois</b> pour le feu, des <b>piquets</b>, du <b>fourrage</b> pour les bêtes et du <b>bois raméal</b> broyé qui devient un excellent paillage. L’arbre n’est jamais abattu : une trogne vit souvent <b>plus de 300 ans</b>.</p><p class="note-p">Avec le temps, son tronc se creuse et devient un refuge pour les chouettes, les chauves-souris, les insectes et les champignons. C’est un arbre qui produit et qui accueille la vie à la fois. Saules, frênes, chênes, charmes et mûriers s’y prêtent bien.</p><p class="note-p"><b>Dans le jeu, en 3 étapes :</b> 1) quand le sol revit (paillage, compost, plantes), tu trouves un <b>noyau d’arbre</b> : sème-le au nord du terrain ; 2) attends une dizaine de jours qu’il grandisse ; 3) touche-le pour l’<b>étêter</b> (la première trogne ne demande rien d’autre). Ensuite, touche-la à nouveau quand ses branches ont repoussé pour récolter paillage et bûches.</p>', b: 'Essayer' },
  miel: { t: 'Les abeilles et le miel', h: '<p class="note-p">Les abeilles vont de fleur en fleur pour boire le nectar. En passant, elles transportent le <b>pollen</b> : c’est la <b>pollinisation</b>, sans laquelle la plupart des arbres fruitiers ne donnent presque rien.</p><p class="note-p">Dans la ruche, elles transforment le nectar en <b>miel</b>, leur réserve pour l’hiver. On ne prélève que le surplus, à la belle saison (de mai à septembre), et on leur en laisse toujours assez.</p><p class="note-p">Il n’y a pas que l’abeille domestique : bourdons, osmies et abeilles sauvages pollinisent aussi. Un jardin avec des fleurs à chaque saison et des plantes <b>mellifères</b> (tilleul, sarrasin, phacélie, lavande…) les nourrit toutes.</p><p class="note-p"><b>Dans le jeu :</b> la ruche s’achète au Comptoir (40 ginkgos) dès que ton jardin compte 12 plantations. Pose-la dans une guilde, entourée de plantes mellifères (lavande, bourrache, phacélie, arbres fruitiers…) : plus il y a de fleurs, plus il y a de miel. On récolte de mai à septembre, une fois toutes les 6 semaines environ.</p>', b: 'Y aller' },
  bouture: { t: 'Faire une bouture', h: '<p class="note-p">Une <b>bouture</b>, c’est un morceau de tige que l’on plante pour qu’il fasse des racines. La nouvelle plante est une copie exacte de la plante mère : mêmes fruits, mêmes saveurs.</p><p class="note-p">On coupe un brin sain de 10 à 15 cm, on retire les feuilles du bas et on le pique dans un terreau léger, gardé humide et à l’ombre. Menthe, sauge, romarin, thym, groseillier, figuier, saule… se bouturent facilement.</p><p class="note-p">C’est la façon la plus simple et la plus gratuite de <b>multiplier ses plantes</b> et de les partager.</p><p class="note-p"><b>Dans le jeu :</b> dans la serre, onglet Bouturage, choisis une vivace adulte de ton jardin et prélève un brin.</p>', b: 'Ouvrir la serre' },
  fab: { t: 'Le purin d’ortie', h: '<p class="note-p">L’<b>ortie</b> est riche en azote et en minéraux. Mise à tremper dans l’eau (1 kg d’orties pour 10 L, pendant une à deux semaines), elle donne un <b>purin</b> : un engrais et un fortifiant naturel.</p><p class="note-p">Dilué (1 volume pour 10 volumes d’eau), il s’arrose au pied des plantes pour les aider à pousser, ou se pulvérise sur les feuilles pour les rendre plus résistantes. La <b>prêle</b>, elle, protège des maladies des feuilles.</p><p class="note-p">Fabriquer ses soins, c’est ne plus dépendre des produits achetés : <b>le jardin soigne le jardin</b>.</p><p class="note-p"><b>Dans le jeu :</b> ouvre les Compétences, onglet Fabrication, et transforme paillage et compost en purin.</p>', b: 'Ouvrir les compétences' }
};
function openSavoir(k) { const X = SAVOIR[k]; if (!X) return; modal(X.t, X.h + '<div class="acts"><button type="button" class="btn" data-act="savoir-do" data-k="' + k + '">' + X.b + '</button></div>'); }
function savoirDo(k) {
  closeModal && closeModal();
  if (k === 'trogne') { const ks = Object.keys(S.trees || {}), gk = ks.find(x => G.treeGrown(S, x) && !S.trees[x].formed), sk = ks.find(x => G.treeSown(S, x) && !G.treeGrown(S, x));
    if (gk != null && G.canFormTrogne(S)) { ui.mode = { type: 'mat', k: 'trogne' }; render(); toast('Ton arbre est prêt : touche-le, au nord du terrain, pour l’étêter et en faire une trogne.'); }
    else if (gk != null) { openSkills(); toast('Débloque la compétence Trognes pour former un autre arbre.'); }
    else if (sk != null) toast('Ton jeune arbre pousse au nord du terrain : encore ' + Math.max(1, 10 - (S.day - S.trees[sk].sown)) + ' jours, puis tu pourras l’étêter.');
    else if (G.seedNoyau(S) != null && G.succession(S) >= .3) toast('Première étape : sème un noyau d’arbre au nord du terrain (Guildéon te le propose dans les tâches du jour).');
    else toast('Première étape : fais revivre le sol (paillage, compost, plantes). Bientôt, tu trouveras un noyau d’arbre à semer au nord.'); }
  else if (k === 'miel') { if (S.grid.some(c => c && c.furn === 'ruche')) toast('Ta ruche est posée : touche-la quand le miel est prêt (de mai à septembre).'); else if ((S.mats.ruche || 0) > 0) toast('Tu as une ruche dans ton matériel : pose-la dans une guilde fleurie.'); else { const why = G.shopInfo && (G.shopInfo(S, 'ruche') || {}).why; if (why) toast('La ruche : ' + why.charAt(0).toLowerCase() + why.slice(1) + '.'); openShop(); } }
  else if (k === 'bouture') openSerre('bouture');
  else if (k === 'fab') openFabrique();
}
function lessonOpen(k) {
  const L = G.LESSONS[k]; if (!L) return; if ((S.lessons || {})[k] != null) { toast('Tu as déjà répondu à cette question.'); return; }
  modal('La leçon ' + (k === 'gardiens' ? 'd’' : 'de ') + G.swapTxt(S, L.who), '<p class="note-p"><b>' + esc(L.q) + '</b></p><div class="acts" style="flex-direction:column;align-items:stretch">' + L.a.map((x, i) => '<button type="button" class="btn" data-act="lesson-ans" data-k="' + k + '" data-i="' + i + '">' + esc(x) + '</button>').join('') + '</div>');
}
function lessonAns(k, i) {
  const r = G.lessonAnswer(S, k, i); if (!r.ok) return; save(); const L = G.LESSONS[k];
  modal(r.good ? 'Bonne réponse !' : 'Pas tout à fait…', (r.good ? '' : '<p class="note-p">La bonne réponse : <b>' + esc(L.a[L.ok]) + '</b>.</p>') + '<p class="note-p">' + esc(r.why) + '</p><p class="note-p">' + esc(G.TRADS[L.tr || k].g) + ' te confient <b>' + r.names.map(esc).join(' et ') + '</b> pour le Conseil. ' + (L.tr ? 'Donne-' + (r.names.length > 1 ? 'leur' : 'lui') + ' un chantier dans « Les peuples ».' : 'Tu leur donneras un chantier quand les quatre peuples seront réunis, ou dès maintenant dans « Les peuples ».') + '</p><div class="acts" style="justify-content:center"><button type="button" class="btn sm primary" data-act="conseil-open">Voir le Conseil</button><button type="button" class="btn sm" data-act="close">Plus tard</button></div>');
  render();
}
function conseilHtml() {
  const H = S.conseil || [], J = G.CJOBS;
  if (!H.length) return '<p class="note-p">Le Conseil est encore vide : chaque peuple te confie des membres à la fin de son chapitre, après sa leçon.</p>';
  return '<p class="note-p">Chaque membre fait un chantier par jour, même quand tu n’es pas là. ⭐ = spécialité de son peuple : deux fois plus efficace, et son peuple est plus heureux.</p>' + H.map((h, i) => '<div class="trad on" style="margin:0 0 8px"><b>' + esc(h.n) + '</b> <span class="k">' + esc(G.TRADS[h.k].g) + ((G.HABITANTS[h.n] || {}).r ? ' · ' + esc(G.HABITANTS[h.n].r.charAt(0).toLowerCase() + G.HABITANTS[h.n].r.slice(1)) : '') + '</span><div class="acts" style="justify-content:flex-start;flex-wrap:wrap;margin-top:4px">' + Object.keys(J).map(j => '<button type="button" class="btn sm' + (h.job === j ? ' primary' : '') + '" data-act="conseil-set" data-i="' + i + '" data-j="' + j + '" title="' + esc(J[j].d) + '">' + J[j].t + (J[j].spec === h.k ? ' ⭐' : '') + '</button>').join('') + '<button type="button" class="btn sm' + (!h.job ? ' primary' : '') + '" data-act="conseil-set" data-i="' + i + '" data-j="">Repos</button></div></div>').join('');
}
function openConseil() { modal('Le Conseil des quatre peuples', conseilHtml(), true); }
function firstAnimalMaybe() {
  if (!S || ftueOn() || !S.yali || !S.firstAnimal || S.firstAnimalSeen || S.demo) return; S.firstAnimalSeen = 1; save();
  const a = G.FAUNA.find(f => f.id === S.firstAnimal.id) || { n: 'un animal', d: '' };
  setTimeout(() => { try { if ($('layer').innerHTML) { S.firstAnimalSeen = 0; return; } const q1 = G.firstAnimalQuest(S); if (q1) save(); SON.play('animal'); modal('Le vivant revient', '<p class="note-p" style="text-align:center"><i>« Regarde, là ! Ne bouge pas… »</i> — ' + esc(G.leadName(S, 'Yuna')) + ', des Veilleurs du Vivant</p><p class="note-p">Pour la première fois depuis l’Ère de l’Épuisement, un animal revient dans le jardin : <b>' + a.n.toLowerCase() + '</b>. ' + (a.d || '') + '</p><p class="note-p">La terre se régénère. Chaque nouvelle plante, chaque poignée de paillage rendra la place à d’autres habitants : ils reviendront un par un.</p><p class="note-p" style="text-align:center"><small>' + (q1 ? 'Mission réussie : « ' + q1.t + ' » (' + q1.label + ')' : 'Un bonus d’expérience') + ' · à retrouver dans l’encyclopédie du vivant</small></p>'); } catch (e) { } }, 1200);
}
function render() { setTimeout(firstAnimalMaybe, 0); setTimeout(arcSceneMaybe, 400); setTimeout(voieMaybe, 1600); if (S && S.yali && S.chosen && !S.demo && !S.parcel && ((S.prog && S.prog.seen && S.prog.seen.intro) || S.maxPlantings > 0 || S.boosters > 0) && G.boosterReady(S) && G.parcelArrive(S)) { SON.play('oiseau'); try { save(); } catch (e) { } } applyHud(); mabuChip(); G.cleanFurnSpots(S); const nt = G.takeNotes(S); if (nt.length && !ftueOn()) setTimeout(() => toast(nt.join(' ')), 900); renderTop(); renderGarden(); if (window.V3D && V3D.on) { V3D.sync(); if (V3D.setWorker) V3D.setWorker(wAct()); } applyView(); renderTools(); renderStr(); renderGuil(); mountChars(); renderRes(); renderToday(); renderTray(); renderFiche(); renderFoot(); renderTuto(); renderHL(); renderFtue(); SON.bulles(); save(); wantPhotos(); }
function advance(n) {
  flushTasks(); const before = S.day; const ev = n === 1 ? G.nextDay(S, false) : G.skip(S, n);
  ui.confirmDel = false; const bad = ev.filter(e => e.t === 'bad' || e.t === 'warn');
  render(); const rd = S.grid.filter(c => c && c.ready).length;
  toast(n === 1 ? (S.w.rain >= 1 ? 'Nouveau jour : pluie ' + fmt(S.w.rain, 0) + ' mm.' : 'Nouveau jour.') + (bad.length ? ' ' + bad[0].text : '') + (rd ? ' ' + rd + ' culture' + (rd > 1 ? 's' : '') + ' à récolter.' : '') : (S.day - before) + ' jours passés. ' + (bad.length ? bad.length + ' alerte' + (bad.length > 1 ? 's' : '') + ' dans le carnet.' : 'Le jardin se porte bien.') + (rd ? ' ' + rd + ' à récolter.' : ''));
}
function doTask(id, now) {
  const t = G.buildTasks(S).all.find(x => x.id === id); if (!t) { render(); return; }
  const a = t.act;
  if (!now && (a.type === 'lawn' || a.type === 'fleurs') && window.V3D && V3D.on && V3D.fieldRun && a.cells && a.cells.length) { fieldJob(a.type === 'lawn' ? 'mow' : 'pick', a.cells.slice()); return; }
  if (!now && charsLive && walk.N && $('garden') && ['fleurs', 'honey', 'lawn', 'trogne', 'mow', 'scare'].includes(a.type)) { if (queueTrip(id, () => doTask(id, true), true)) toast('Le jardinier s’en occupe.'); return; }
  if (a.type === 'gink-sow' && S.yali && S.ginkgoSeed > 0 && !S.ginkgo) return sowGinkgoUI();
  if (a.type === 'booster') return openBooster();
  if (a.type === 'send') return openTaniereTransmission();
  if (a.type === 'act') return openAct(a.id);
  if (a.type === 'mg') return openMg(a.id);
  if (a.type === 'cook') return openKitchen();
  if (a.type === 'learn') { openLearn(); return; }
  if (a.type === 'sow') { const ps = planSlots(a.pid); if (!ps.n) { toast(ps.why); return; } ui.mode = { type: 'plant', pid: a.pid }; render(); $('garden').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); toast('Choisis un « + » : ' + ps.n + ' emplacement' + (ps.n > 1 ? 's' : '') + ' possible' + (ps.n > 1 ? 's' : '') + '.'); return; }
  const firstCell = a.cells && a.cells[0];
  if (charsLive && a.cells && a.cells.length && ['water', 'harvest', 'heal', 'prune', 'mulch'].includes(a.type)) {
    let n = 0; a.cells.forEach(i => { if (cellAct(a.type, i)) n++; });
    toast(n ? 'Le jardinier va ' + TLAB[a.type] + ' (' + n + ' tâche' + (n > 1 ? 's' : '') + ').' : 'Le jardinier s’en occupe déjà.'); render(); return;
  }
  const r = G.runTask(S, t).r;
  if (a.type === 'water') toast(r.n + ' plante' + (r.n > 1 ? 's' : '') + ' arrosée' + (r.n > 1 ? 's' : '') + (r.short ? '. Réserve d’eau insuffisante pour les autres.' : '.'));
  if (a.type === 'harvest') toast('Récolte rentrée : ' + fmt(r.kg, 2) + ' kg au garde-manger.');
  if (a.type === 'heal') toast(r.n + ' plante' + (r.n > 1 ? 's soignées' : ' soignée') + '.');
  if (a.type === 'scare') toast('Tu as fait fuir l’animal : tes plantes sont sauves.');
  if (a.type === 'fleurs') toast('+' + Math.round(r.kg * 1000) + ' g de fleurs comestibles au garde-manger.');
  if (a.type === 'honey') toast('+' + fmt(r.kg, 1) + ' kg de miel au garde-manger.');
  if (a.type === 'gink-sow') toast(r && r.ok ? 'Noyau fondateur planté : le ginkgo commence à pousser.' : 'Pas de noyau à semer.');
  if (a.type === 'gink-harvest') toast(r.n + ' noyaux de ginkgo récoltés.');
  if (a.type === 'puits') toast(r && r.ok ? 'Tu t’attaques au puits : une journée de travail.' : 'Le puits est déjà en travaux.');
  if (a.type === 'bitume') toast(r && r.ok ? 'Tu t’attaques au vieux parking : pioche et brouette, une journée de travail.' : 'Ce chantier est déjà en cours.');
  if (a.type === 'dechets') toast(r.n + ' déchets ramassés : transforme-les en pots.');
  if (a.type === 'recycle') toast(r.n + ' pot' + (r.n > 1 ? 's' : '') + ' fabriqué' + (r.n > 1 ? 's' : '') + ' avec les déchets.');
  if (a.type === 'trogne-sow') toast(r && r.ok ? 'Noyau semé : patience, il pousse.' : 'Impossible de semer ici pour le moment.');
  if (a.type === 'lawn') toast('Herbe tondue : +' + 2 * r.n + ' paillage.');
  if (a.type === 'trogne') toast(r.n + ' trogne' + (r.n > 1 ? 's coupées' : ' coupée') + ' : paillage, bûches pour la cheminée et croissance accélérée.');
  if (a.type === 'prune') toast(r.n + ' arbre' + (r.n > 1 ? 's' : '') + ' ou arbuste' + (r.n > 1 ? 's' : '') + ' taillé' + (r.n > 1 ? 's' : '') + ' : +10 % de fruits.');
  if (a.type === 'mulch') toast(r.n + ' plante' + (r.n > 1 ? 's' : '') + ' paillée' + (r.n > 1 ? 's' : '') + '.');
  if (a.type === 'mow') toast('Consoude fauchée : +' + 2 * r.n + ' paillage.');
  render(); if (firstCell != null) if (a.type !== 'lawn' && a.type !== 'trogne' && a.type !== 'honey' && a.type !== 'fleurs') sendGardener(firstCell, a.type === 'mow' || a.type === 'prune' || a.type === 'heal' ? 'mulch' : a.type);
}
function clickCell(i) {
  if (VIS) return;
  if (ui.tool === 'spade' || ui.tool === 'orient') return;
  const c = S.grid[i];
  if (!ui.mode && (!ui.tool || ui.tool === 'select') && S.pq && S.pq.some(q => q.i === i)) { const r = G.cancelPlant(S, i); if (r.ok) { if (PQ.job && PQ.job.items.includes(i)) PQ.job.items = PQ.job.items.filter(x => x !== i); toast('Plantation annulée : la carte de ' + r.name.toLowerCase() + ' est rendue.'); save(); render(); } return; }
  if (ui.tool === 'reloc') {
    if (ui.mvFrom >= 0 && ui.mvFrom !== i && !(c && !c.treille)) {
      const r = G.movePlant(S, ui.mvFrom, i); if (!r.ok) { toast(r.msg); return; }
      toast(r.name + ' déplacé.' + (r.woody ? ' Un arbre ou arbuste déplacé a besoin de repos : arrose-le.' : '')); ui.mvFrom = -1; ui.sel = i; render(); return;
    }
    if (c && !c.treille) { ui.mvFrom = ui.mvFrom === i ? -1 : i; ui.sel = i; if (ui.mvFrom >= 0) toast('Touche une parcelle libre pour déplacer ' + P[c.pid].name.toLowerCase() + '.'); render(); return; }
    toast(ui.mvFrom >= 0 ? G.moveCheck(S, ui.mvFrom, i).msg || 'Choisis une parcelle libre.' : 'Touche d’abord la plante à déplacer.'); return;
  }
  if (ui.tool === 'delete') {
    if (!c) { toast('Rien à supprimer ici.'); return; }
    const nm = c.treille ? FURN_INFO[c.furn || 'treille'].n : P[c.pid].name;
    if (ui.delPending === i) { G.remove(S, i); ui.delPending = -1; ui.sel = -1; toast(nm + ' : supprimé.'); render(); } else { ui.delPending = i; ui.sel = i; toast('Touche encore pour supprimer : ' + nm.toLowerCase() + '.'); render(); }
    return;
  } setTimeout(() => { if (window.innerWidth <= 1040 && ui.sel === i && !ui.mode) $('fiche').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
  if (ui.mode && ui.mode.type === 'plant') {
    if (c && !(c.treille && (c.furn === 'treille' || c.furn === 'pergola') && P[ui.mode.pid].strate === 'Grimpante')) { ui.sel = i; ui.confirmDel = false; render(); return; }
    const r = G.queuePlant(S, i, ui.mode.pid, { noyau: !!ui.mode.noyau }); if (!r.ok) { toast(r.msg); return; }
    if (!S.cards[ui.mode.pid]) ui.mode = null; ui.sel = -1; toast('Le jardinier s’en occupe (' + S.pq.length + ' en attente).'); save(); render(); return;
  }
  ui.planHl = null;
  if (ui.mode && ui.mode.type === 'skill') { const kk = ui.mode.k, r = kk === 'bouture' ? G.bouturer(S, i) : G.greffer(S, i); if (!r.ok) { toast(r.msg); return; } toast(kk === 'bouture' ? 'Bouture de ' + r.name.toLowerCase() + ' mise en pot dans la serre : prête dans ' + r.days + ' jours.' : r.name + ' greffé : plus de fruits et plus vite.'); ui.sel = i; save(); render(); return; }
  if (ui.mode && ui.mode.type === 'mat') {
    const k = ui.mode.k; if (k === 'chemin') return; if (k === 'canard') { if (c && c.furn === 'mare') { if (G.placeDuck(S, i)) { toast('Les canards s’installent à la mare.'); if (!(S.mats.canard > 0)) ui.mode = null; ui.sel = i; render(); } else toast('Cette mare a déjà ses canards.'); } else toast('Touche une mare pour y installer les canards.'); return; }
    if (k === 'trogne') { toast('Touche un arbre au bord du jardin.'); return; }
    if (TARGET[k]) {
      if (!c || c.treille) { toast(TARGET[k]); return; }
      const r = ({ ortie: G.useOrtie, prele: G.usePrele, oya: G.useOya, mycor: G.useMycor, nichoir: G.placeNichoir })[k](S, i); if (!r.ok) { toast(r.msg); return; }
      toast(({ ortie: 'Purin versé : croissance stimulée, limaces repoussées.', prele: 'Prêle appliquée : protégée des champignons un mois.', oya: 'Oya enterrée : arrosage automatique 45 jours.', mycor: 'Mycorhizes ajoutées : croissance accélérée 2 mois.', nichoir: 'Nichoir fixé : les mésanges veillent.' })[k]);
      if (!(S.mats[k] > 0)) ui.mode = null; ui.sel = i; save(); render(); return;
    }
    if (k === 'prairie') { toast('Les prairies fleuries se sèment dans l’espace herbe derrière le jardin : touche une zone d’herbe.'); return; }
    if (FURNK.includes(k)) { if (c) { toast('Pose-le sur une parcelle libre.'); return; } G.placeFurn(S, i, k); }
    else { if (!c || c.treille) { toast('Touche une plante.'); return; } if (!(k === 'paillage' ? G.mulch(S, i) : G.compost(S, i))) { toast(k === 'paillage' ? 'Cette plante est déjà paillée.' : 'Plus de compost.'); return; } }
    if (!(S.mats[k] > 0)) ui.mode = null; ui.sel = i; render(); return;
  }
  ui.sel = i; ui.confirmDel = false; render();
}
document.addEventListener('click', e => {
  if (VIS && !e.target.closest('[data-act="visit-back"],[data-act="close"],[data-act="veil"],[data-act="lb"],[data-act="visit"]')) return;
  if (ui.tool === 'move' && e.target.closest('#garden')) return;
  if (ui.tool && ui.tool !== 'select' && e.target.closest('[data-badge],[data-tree],.lawn')) return;
  const plo = e.target.closest('[data-poulailler]'); if (plo && (!ui.tool || ui.tool === 'select') && !ui.mode) { openPoulailler(); return; }
  const cpo = e.target.closest('[data-compost]'); if (cpo && (!ui.tool || ui.tool === 'select') && !ui.mode) { openCompost(); return; }
  const atl = e.target.closest('[data-atelier]'); if (atl && (!ui.tool || ui.tool === 'select') && !ui.mode) { openAtelier(); return; }
  const b = e.target.closest('[data-badge]');
  if (b && (b.dataset.badge === 'lawn' || b.dataset.badge === 'trogne' || b.dataset.badge === 'mfleurs' || b.dataset.badge === 'tform')) { const bd = b.dataset.badge; if (bd === 'lawn' || bd === 'mfleurs') lawnClick(+b.dataset.k, b); else { if (bd === 'tform') trogneJob(+b.dataset.k, true, badgePos(b)); else treeClick(+b.dataset.k, b); } return; }
  if (b && b.dataset.badge === 'cutok') { openSerre(G.cutsReady(S) ? 'bouture' : 'semis'); return; }
  if (b && (b.dataset.badge === 'fbuy' || b.dataset.badge === 'fsow' || b.dataset.badge === 'fready')) { fieldClick(b.dataset.badge, +b.dataset.k); return; }
  if (b && (b.dataset.badge === 'fsauv' || b.dataset.badge === 'fchamp')) { openAct(b.dataset.badge === 'fsauv' ? 'sauvages' : 'champignons'); return; }
  const trEl = e.target.closest('[data-tree]'); if (trEl && !b) { treeClick(+trEl.dataset.tree, trEl); return; }
  const lwEl = e.target.closest('.lawn'); if (lwEl && !b) { lawnClick(+lwEl.dataset.k, lwEl); return; }
  if (b) { const i = +b.dataset.i, kd = b.dataset.badge; let done = false;
    const pos = badgePos(b);
    if (kd === 'done') done = true;
    else if (kd === 'water') done = cellAct('water', i);
    else if (kd === 'harvest') done = cellAct('harvest', i);
    else if (kd === 'prune') done = cellAct('prune', i);
    else if (kd === 'limaces' || kd === 'fongique') done = cellAct('heal', i, kd === 'limaces' ? 'Limaces ramassées.' : 'Parties malades retirées.');
    else if (kd === 'fleurs') { const h2 = G.harvestFleurs(S, i); done = h2.ok; if (done) toast('+' + Math.round(h2.kg * 1000) + ' g de fleurs comestibles au garde-manger.'); }
    else if (kd === 'honey') { const h2 = G.harvestHoney(S, i); done = h2.ok; if (done) toast('+' + fmt(h2.kg, 1) + ' kg de miel au garde-manger.'); }
    else if (kd === 'compost') done = cellAct('compost', i);
    else if (kd === 'mulch') done = cellAct('mulch', i);
    if (kd === 'done') { const d0 = doneGet(i); if (d0) { doneDel(i); done = true; SON.play('pop'); const kk = d0.kind === 'heal' ? (/Limaces/.test(d0.msg) ? 'limaces' : 'fongique') : d0.kind; popBurst(kk, b); if (d0.msg) toast(d0.msg); render(); flyIcon(kk, pos); try { if (window.V3D && V3D.burst) V3D.burst(d0.kind, i); } catch (e) {} } else render(); return; }
    if (done && lastQueued) { lastQueued = false; render(); return; }
    if (done) { popBurst(kd, b); if (kd === 'honey' || kd === 'fleurs') SON.play(kd); } render(); if (done) { flyIcon(kd, pos); try { if (window.V3D && V3D.burst && (kd === 'honey' || kd === 'fleurs')) V3D.burst(kd, i); } catch (e) {} } return; }
  const cell = e.target.closest('.cell'); if (cell) { clickCell(+cell.dataset.i); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, i = ui.sel;
  if (act === 'veil') { if (e.target === a) closeModal(); return; }
  if (act === 'intro-veil') return;
  switch (act) {
    case 'trap-at': closeLayer(); actTrapSet(a.dataset.i); break;
    case 'close': closeModal(); break;
    case 'intro-open': ui.gOpen = false; introShow(0); break;
    case 'intro-next': introShow(+a.dataset.i); break;
    case 'intro-skip': introDone(a.dataset.fin === '1'); break;
    case 'choice-pick': { ui.chK = a.dataset.k; document.querySelectorAll('.chc').forEach(x => { x.classList.toggle('on', x === a); x.setAttribute('aria-pressed', x === a); }); const d = $('chdet'); if (d) d.innerHTML = choiceDet(ui.chK); const g = $('chgo'); if (g) { g.disabled = false; g.textContent = 'Jouer ' + G.HEROES[ui.chK]; } break; }
    case 'choice-go': choiceGo(); break;
    case 'ftue-do': ftDo(a.dataset.k); break;
    case 'ftue-plant': ftPlant([+a.dataset.pid]); break;
    case 'ftue-plantall': ftPlant(ftPlantable().map(o => o.id)); break;
    case 'ftue-sow': { const r = G.sowSeed(S, +a.dataset.pid); if (!r.ok) { toast(r.msg); break; } S.gq.cnt.serre = (S.gq.cnt.serre || 0) + 1; SON.play('semer'); toast(r.name + ' en godet : le jeune plant sera prêt dans une minute.'); closeModal(); break; }
    case 'ftue-skip': ftEnd(true); break;
    case 'ftue-go': closeModal(); ui.gOpen = true; render(); break;
    case 'choice-veil': break;
    case 'parcel-go': closeModal(); openBooster(); break;
    case 'tuto-do': { const k = a.dataset.k; $('layer').innerHTML = '';
      if (k === 'faux') { G.setMowTool(S, 'faux'); ui.tool = 'faux'; ui.spade = null; save(); render(); toast('Faux en main : glisse le doigt sur l’herbe, chaque zone fauchée te donne du paillage.'); }
      else if (k === 'guild') { render(); openSpade(); }
      else if (k === 'booster') { render(); openBooster(); }
      else if (k === 'spot') { render(); const sp = (S.spots || []).find(o => o.t === 'guild') || (S.spots || [])[0]; if (sp) openSpot(sp.id); else toast('Pose d’abord une guilde avec la Pelle.'); }
      else if (k === 'serre') { render(); openSerre(S.nurs ? 'semis' : 'pots'); }
      else if (k === 'wild') { render(); const t = G.buildTasks(S).all.find(x => x.id === 'act-sauvages'); if (t) doTask('act-sauvages'); else toast('Pas de plante sauvage de saison aujourd’hui : reviens demain, ou va faire un tour en forêt.'); }
      else render(); break; }
    case 'task': ui.gOpen = false; doTask(a.dataset.id); break;
    case 'next': if (LIVE) { toast('Le jardin vit en temps réel : reviens demain, la nuit fait pousser tes plantes.'); break; } advance(1); break;
    case 'skip': if (LIVE) break; $('layer').innerHTML = ''; advance(+a.dataset.n); break;
    case 'mode-plant': { ui.tool = 'select'; ui.mvFrom = -1; ui.delPending = -1; const pid = +a.dataset.pid, same = ui.mode && ui.mode.type === 'plant' && ui.mode.pid === pid, ps = same ? null : planSlots(pid); if (ps && !ps.n) { ui.mode = null; render(); toast(ps.why); break; } ui.mode = same ? null : { type: 'plant', pid }; render(); if (ui.mode && PHONE()) $('hint').scrollIntoView({ block: 'start', behavior: 'smooth' }); break; }
    case 'mode-mat': { if (a.closest('#layer')) closeModal(); ui.tool = 'select'; ui.mvFrom = -1; ui.delPending = -1; const k = a.dataset.k; if (INSTANT.includes(k)) { ui.mode = null; useInstant(k); break; } ui.mode = (ui.mode && ui.mode.k === k) ? null : { type: 'mat', k }; render(); break; }
    case 'strate-menu': ui.strOpen = !ui.strOpen; render(); break;
    case 'strate-set': ui.strF = a.dataset.s || ''; render(); break;
    case 'guil-toggle': ui.gOpen = !ui.gOpen; ui.gUntil = 0; render(); break;
    case 'guil-claim': { const r = G.claimQuest(S, a.dataset.id); if (r.ok) { SON.play('soigner'); toast('Bonus de Guildéon : ' + r.label + '.'); ui.gUntil = 0; render(); } break; }
    case 'tool-reloc': ui.tool = ui.tool === 'reloc' ? 'select' : 'reloc'; ui.mode = null; ui.delPending = -1; ui.mvFrom = -1; render(); break;
    case 'fauna': openFauna(); break;
    case 'scores': openScores(); break;
    case 'lb': openLeaderboard(a.dataset.k); break;
    case 'visit': visitGarden(a.dataset.p); break;
    case 'visit-back': endVisit(); break;
    case 'pub-set': { const inp = $('pubpseudo'), ps = (inp && inp.value || '').trim(); const on = a.dataset.on === '1'; if (on && !/^[\p{L}\p{N}_ .'-]{3,20}$/u.test(ps)) { toast('Pseudo : 3 à 20 caractères (lettres, chiffres).'); break; } S.pub = { on, pseudo: on ? ps : (S.pub && S.pub.pseudo) || ps, err: '' }; toast(on ? 'Publication…' : 'Retrait…'); gardenPush().then(ok => { if (ok) toast(on ? 'Ton jardin est public !' : 'Ton jardin est de nouveau privé.'); openScores(); }); break; }
    case 'tool-faux': if (ui.tool === 'faux') { ui.tool = 'select'; render(); } else { ui.mode = null; ui.spade = null; ui.mvFrom = -1; ui.delPending = -1; modal('Tondre : choisis ton outil', mowSheet()); } break;
    case 'tool-spade': if (ui.tool === 'spade') { ui.tool = 'select'; ui.spade = null; render(); } else { ui.tool = 'spade'; ui.mode = null; ui.spade = null; ui.mvFrom = -1; ui.delPending = -1; render(); openSpade(); } break;
    case 'spade-menu': openSpade(); break;
    case 'hedge-rot': rotSpot(ui.hedgeSel, +a.dataset.d * Math.PI / 180, true); break;
    case 'hedge-orient': ui.hedgeSel = +a.dataset.sp; ui.tool = 'orient'; ui.spade = null; ui.mode = null; $('layer').innerHTML = ''; render(); break;
    case 'spot-del-ask': ui.spotDel = +a.dataset.sp; openSpot(ui.spotDel); break;
    case 'solar-buy': { const r = G.buySolar(S); if (!r.ok) { toast(r.msg); break; } $('layer').innerHTML = ''; save(); render(); toast('Panneau solaire installé : le rotofil et la tondeuse sont maintenant utilisables.'); break; }
    case 'mow-pick': { const k = a.dataset.k; if (!G.mowToolsOf(S)[k]) { const r = G.buyMowTool(S, k); if (!r.ok) { toast(r.msg); break; } } G.setMowTool(S, k); ui.tool = 'faux'; ui.spade = null; $('layer').innerHTML = ''; save(); render(); toast(G.MOWT[k].nm + ' en main : glisse le doigt sur l’herbe pour tracer un chemin, ou touche une zone de prairie.'); break; }
    case 'spade-pick': ui.hedgeSel = null; ui.spade = SPADE[+a.dataset.k]; ui.tool = 'spade'; ui.mode = null; $('layer').innerHTML = ''; render(); if (isY() && window.V3D && V3D.gardenFocus && V3D.gardenFocus()) toast('Voici le jardin : touche la terre pour poser ' + (ui.spade && ui.spade.nm ? 'ta ' + ui.spade.nm.toLowerCase() : 'ta plantation') + '. Le vieux parking gris ne se plante pas tant qu’il n’est pas débitumé.'); break;
    case 'spot-plant': { const sp = (S.spots || []).find(o => o.id === +a.dataset.sp), p = P[+a.dataset.pid]; if (!sp || !p) break; const ci = spotPickSlot(sp, p); if (ci === undefined) { toast('Aucun emplacement libre pour la strate ' + p.strate.toLowerCase() + ' dans cette ' + (sp.t === 'hedge' ? 'haie (arbustes, arbres et lianes)' : 'guilde') + '.'); break; } const r = G.queuePlant(S, ci, p.id, {}); if (!r.ok) { toast(r.msg); break; } toast('Le jardinier s’en occupe (' + S.pq.length + ' en attente).'); save(); render(); openSpot(sp.id); break; }
    case 'spot-del': { ui.spotDel = null; const r = G.removeSpot(S, +a.dataset.sp, true); if (!r.ok) { toast(r.msg || 'Impossible.'); break; } $('layer').innerHTML = ''; save(); render(); break; }
    case 'wx-close': ui.wxOff = a.dataset.k; { const w = $('wxalert'); if (w) w.hidden = true; } break;
    case 'tool-select': ui.spade = null; ui.hedgeSel = null; ui.tool = 'select'; ui.delPending = -1; ui.mvFrom = -1; render(); break;
    case 'tool-move': ui.tool = ui.tool === 'move' ? 'select' : 'move'; ui.mvFrom = -1; ui.mode = null; ui.delPending = -1; render(); break;
    case 'tool-delete': ui.tool = ui.tool === 'delete' ? 'select' : 'delete'; ui.mvFrom = -1; ui.mode = null; ui.delPending = -1; render(); break;
    case 'quiz': openQuiz(+a.dataset.pid); break;
    case 'cam': openCam(); break;
    case 'cam-close': closeCam(); break;
    case 'cam-shot': camShot(); break;
    case 'photos': openPhotos(); break;
    case 'photo-view': openPhoto(a.dataset.id); break;
    case 'photo-del': { const arr = photosLoad().filter(x => String(x.id) !== String(a.dataset.id)); photosSave(arr); openPhotos(); break; }
    case 'zoom-in': zoomBy(1.3); break;
    case 'zoom-out': zoomBy(1 / 1.3); break;
    case 'rot-l': VROT = (VROT + 3) % 4; render(); break;
    case 'rot-r': VROT = (VROT + 1) % 4; render(); break;
    case 'view-reset': view = defView(); VROT = 0; render(); break;
    case 'cancel': ui.mode = null; render(); break;
    case 'kitchen': openKitchen(); break;
    case 'skills': openSkills(); break;
    case 'menu': openMenu(); break;
    case 'album': openAlbum(); break;
    case 'taniere-learn': openLearn(); break;
    case 'taniere': openTaniere(); break;
    case 'table-collect': { const r = G.collectJobs(S); if (!r.ok) { toast(r.msg); break; } toast(r.items.map(j => G.jobInfo(j).e).join(' ') + ' Récupéré à la Table : cellier ou garde-manger.'); try { V3D.fx && V3D.fx('heal'); } catch (e) {} save(); render(); openTable(); break; }
    case 'taniere-labo': openTaniereLabo(); break;
    case 'labo-go': { const x = ($('laboa') || {}).value, y = ($('labob') || {}).value; LABO.a = x; LABO.b = y; if (!x || !y) { toast('Choisis deux plantes.'); break; } const r = G.laboRecord(S, +x, +y); save(); openTaniereLabo(r); break; }
    case 'livre-claim': { const g = G.livreClaim(S); save(); render(); toast(g ? '+' + g + ' ginkgos : le savoir de la communauté grandit.' : isY() ? 'Le savoir de la communauté grandit : de l’expérience pour ton personnage.' : 'Rien à récupérer pour l’instant.'); openTaniereLivre(); break; }
    case 'taniere-plantes': PTQ.q = ''; PTQ.st = ''; PTQ.n = 24; openPlantotheque(); break;
    case 'pt-search': PTQ.q = ($('ptq') || {}).value || ''; PTQ.n = 24; openPlantotheque(); break;
    case 'pt-st': PTQ.st = a.dataset.k || ''; PTQ.q = ($('ptq') || {}).value || ''; PTQ.n = 24; openPlantotheque(); break;
    case 'pt-more': PTQ.n += 24; openPlantotheque(); break;
    case 'taniere-livre': openTaniereLivre(); break;
    case 'taniere-guildes': openTaniereGuildes(); break;
    case 'taniere-archives': openTaniereArchives(); break;
    case 'taniere-transmission': openTaniereTransmission(); break;
    case 'send-parcel': sendParcelUI(); break;
    case 'mglist': openMgList(); break;
    case 'mg-open': openMg(a.dataset.id); break;
    case 'album-claim': { const g = G.albumClaim(S); save(); toast(g ? '+' + g + ' ginkgos pour ton album !' : isY() ? 'Palier d’observation validé : de l’expérience pour ton personnage.' : 'Rien à récupérer pour l’instant.'); openAlbum(); render(); break; }
    case 'tools-toggle': ui.toolsOpen = !ui.toolsOpen; applyHud(); break;
    case 'stock': openStock(); break;
    case 'top-toggle': ui.topOpen = !ui.topOpen; applyHud(); break;
    case 'wx-toggle': { const w = $('wxalert'); if (w) { w.classList.toggle('open'); ui.wxOpen = w.classList.contains('open') ? (G.forecastInfo(S) || {}).title : null; } } break;
    case 'tray-toggle': ui.trayOpen = !ui.trayOpen; applyHud(); break;
    case 'reserve-off': { const m = G.dateOf(S.day).m; modal('Hors saison', '<p class="note-p">Ces plantes attendent leur saison de semis ou de plantation.</p><div class="strip" style="flex-wrap:wrap">' + Object.keys(S.cards).map(Number).filter(id => !G.sowable(P[id], m)).map(id => cardHtml(P[id], { count: S.cards[id] })).join('') + '</div>'); break; }
    case 'fiche-open': ui.ficheFull = true; renderFiche(); break;
    case 'fiche-close': ui.mushSel = null; ui.sel = -1; ui.mvFrom = -1; render(); break;
    case 'skill-trogne': closeModal(); ui.tool = 'select'; ui.mode = { type: 'mat', k: 'trogne' }; render(); toast('Touche un arbre au bord du jardin pour le tailler en trogne.'); break;
    case 'skill-mode': closeModal(); ui.tool = 'select'; ui.mvFrom = -1; ui.delPending = -1; ui.mode = { type: 'skill', k: a.dataset.k }; render(); break;
    case 'fab-open': openFabrique(); break;
    case 'fab-pots': { const n = G.recycleLitter(S); toast(n ? n + ' godet' + (n > 1 ? 's' : '') + ' fabriqué' + (n > 1 ? 's' : '') + ' avec les déchets.' : 'Il faut 2 déchets pour un godet.'); save(); render(); openFabrique(); break; }
    case 'fab-wood': { const r = G.fabWood(S, a.dataset.k); toast(r.ok ? 'Fabriqué : ' + r.n.toLowerCase() + '.' : r.msg); save(); render(); openFabrique(); break; }
    case 'fab-craft': { const r = G.craft(S, a.dataset.k); toast(r.ok ? 'Fabriqué : ' + RECIPE_N[a.dataset.k].toLowerCase() + '.' : r.msg); save(); render(); openFabrique(); break; }
    case 'craft': { const r = G.craft(S, a.dataset.k); toast(r.ok ? 'Fabriqué : ' + RECIPE_N[a.dataset.k].toLowerCase() + '.' : r.msg); save(); render(); openSkills(); break; }
    case 'seasons': openSeasons(); break;
    case 'macros': openMacros(); break;
    case 'shop': openShop(); break;
    case 'shop-tab': ui.shopTab = a.dataset.k; openShop(); break;
    case 'pochette': { const r = G.pochetteBuy(S); toast(r.ok ? 'Pochette : ' + r.names.join(', ') + '.' : r.msg); save(); render(); openShop(); break; }
    case 'shop-buy': { const r = G.shopBuy(S, a.dataset.k); toast(r.ok ? (a.dataset.k === 'piege' ? 'Piège photo acheté : Guildéon te proposera de le poser.' : 'Acheté ! Retrouve-le dans la barre du haut.') : r.msg); save(); render(); openShop(); break; }
    case 'recycle1': { const r = G.recycleCards(S, +a.dataset.pid, 1); if (r.ok) toast('+' + r.gain + ' ginkgo' + (r.gain > 1 ? 's' : '') + '.'); save(); render(); openShop(); break; }
    case 'recycle-all': { const r = G.recycleDoubles(S); toast(r.ok ? '+' + r.gain + ' ginkgos : ' + r.n + ' carte' + (r.n > 1 ? 's' : '') + ' recyclée' + (r.n > 1 ? 's' : '') + '.' : 'Rien à recycler.'); save(); render(); openShop(); break; }
    case 'atelier': openAtelier(); break;
    case 'coop-move': { const r = G.releaseCoop(S); if (!r.ok) break; closeModal(); ui.mode = { type: 'mat', k: 'poulailler' }; ui.sel = null; save(); render(); toast('Touche le nouvel emplacement du poulailler.'); break; }
    case 'cheese-make': { const r = G.makeCheese(S, a.dataset.k); if (!r.ok) { toast(r.msg); break; } toast('Une tomme est prête : ' + r.name + ' (0,4 kg) au garde-manger.'); save(); render(); openAtelier(); break; }
    case 'inst-sechoir': useInstant('sechoir'); openAtelier(); break;
    case 'preserve': { const r = G.preserve(S, +a.dataset.pid, a.dataset.kind); if (!r.ok) toast(r.msg); else { toast((a.dataset.kind === 'bocal' ? 'Mise en bocaux lancée : ' : 'Séchage lancé : ') + fmt(r.kg, 2) + ' kg de ' + r.name.toLowerCase() + '. Prêt dans ' + r.days + ' jours.'); } save(); render(); openAtelier(); break; }
    case 'journal': openJournal(); break;
    case 'kall': document.querySelectorAll('#kit input').forEach(x => { x.checked = true; }); kitchenPreview(); break;
    case 'knone': document.querySelectorAll('#kit input').forEach(x => { x.checked = false; }); kitchenPreview(); break;
    case 'cookall': { const pids = [...document.querySelectorAll('#kit input')].map(pidOf); const r = G.cook(S, pids); if (!r.ok) { toast(r.msg); break; } save(); cookAnim(r, pids); render(); break; }
    case 'herbier': openHerbier(); break;
    case 'village': if (window.V3D && V3D.goVillage) { const vf = $('vilfab'); V3D.goVillage(!(vf && vf.dataset.s === 'Revenir au jardin')); render(); } break;
    case 'famille': openFamily(); break;
    case 'compte': openAccount(); break;
    case 'seedmode': if (ui.mode && ui.mode.type === 'plant') { ui.mode.noyau = a.dataset.v === '1'; render(); } break;
    case 'cloud-google': cloudGoogle(); break;
    case 'cloud-in': case 'cloud-up': {
      const mail = ($('acc-mail') || {}).value, pw = ($('acc-pw') || {}).value, msg = $('acc-msg');
      if (!mail || !/^\S+@\S+\.\S+$/.test(mail)) { if (msg) msg.textContent = 'Entre une adresse e-mail valide.'; break; }
      if (!pw || pw.length < 8) { if (msg) msg.textContent = 'Le mot de passe doit faire au moins 8 caractères.'; break; }
      if (msg) msg.textContent = 'Un instant…';
      (async () => { try {
        if (a.dataset.act === 'cloud-up') { const r = await cloudSignUp(mail.trim(), pw); if (r === 'confirm') { openAccount('Compte créé. Ouvre l’e-mail de confirmation que tu viens de recevoir, puis reviens te connecter ici.'); return; } }
        else await cloudSignIn(mail.trim(), pw);
        await accountAfterLogin();
      } catch (e) { const t = /Invalid login/i.test(e.message) ? 'E-mail ou mot de passe incorrect (ou e-mail pas encore confirmé).' : /already registered/i.test(e.message) ? 'Cette adresse a déjà un compte : choisis « Se connecter ».' : /fetch|network|Failed/i.test(e.message) ? 'Connexion impossible pour le moment. Ta partie reste sauvegardée sur cet appareil.' : e.message; const m2 = $('acc-msg'); if (m2) m2.textContent = t; } })();
      break; }
    case 'cloud-push': (async () => { const ok = await cloudPush(); openAccount(ok ? 'Partie sauvegardée en ligne (jour ' + (S.day || 0) + ').' : 'Sauvegarde en ligne impossible pour le moment. Ta partie reste sur cet appareil.'); })(); break;
    case 'cloud-pull': (async () => { try { const r = await cloudPull(); if (!r) { openAccount('Aucune partie en ligne pour l’instant.'); return; } S = withFamily(cloudApply(r.data)); S.w = G.climate(S, S.day); syncDims(); ui = { sel: -1, mode: null, confirmDel: false, tool: 'select', delPending: -1 }; save(); closeModal(); toast('Partie en ligne reprise (jour ' + (S.day || 0) + ').'); } catch (e) { openAccount('Impossible de reprendre la partie : ' + esc(e.message)); } })(); break;
    case 'cloud-out': cloudSignOut().then(() => openAccount('Tu es déconnecté. Ta partie reste sur cet appareil.')); break;
    case 'amenager': openAmenager(); break;
    case 'expand': if (G.expand(S)) { save(); toast('Terrain agrandi : ' + COLS + ' × ' + ROWS + ' parcelles.'); render(); openAmenager(); } break;
    case 'use-furn': { closeModal(); ui.mode = { type: 'mat', k: a.dataset.k }; render(); $('garden').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); break; }
    case 'herb-open': openPlantInfo(+a.dataset.k); break;
    case 'herb-more': hLimit += 80; $('hlist').innerHTML = herbHtml(); break;
    case 'time': openTime(); break;
    case 'rip': ripBooster(); break;
    case 'flip': a.classList.toggle('up'); SON.play('carte'); break;
    case 'son': { const on = SON.toggle(); toast(on ? 'Son activé.' : 'Son coupé.'); if ($('layer').innerHTML) openMenu(); FT.h = null; renderFtue(); break; }
    case 'flipall': document.querySelectorAll('.flipper').forEach(f => f.classList.add('up')); SON.play('carte'); break;
    case 'kskip': { clearTimeout(window.__ckT); if (window.__ckR) openKitchen(window.__ckR); break; }
    case 'cook': { const pids = [...document.querySelectorAll('#kit input:checked')].map(pidOf); const r = G.cook(S, pids); if (!r.ok) { toast(r.msg); break; } save(); cookAnim(r, pids); render(); break; }
    case 'heal1': cellAct('heal', i); render(); break;
    case 'water1': cellAct('water', i); render(); break;
    case 'mulch1': cellAct('mulch', i); render(); break;
    case 'compost1': cellAct('compost', i); render(); break;
    case 'harvest1': cellAct('harvest', i); render(); break;
    case 'mow1': G.mow(S, i); toast('Consoude fauchée : +2 paillage.'); render(); break;
    case 'remove': if (!ui.confirmDel) { ui.confirmDel = true; renderFiche(); } else { G.remove(S, i); ui.confirmDel = false; ui.sel = -1; render(); } break;
    case 'demo': S = G.demo(); ui = { sel: -1, mode: null, confirmDel: false, tool: 'select', delPending: -1 }; $('layer').innerHTML = ''; render(); toast('Jardin de démonstration : touche une plante pour voir ses voisines.'); break;
    case 'tf-start': { const pid = a.dataset.pid === 'fleurs' ? 'fleurs' : +a.dataset.pid, r = G.startJob(S, a.dataset.k, pid); if (!r.ok) { toast(r.msg); break; } toast(G.TF[a.dataset.k].e + ' ' + G.TF[a.dataset.k].n + ' en préparation : reviens dans ' + (S.jobs[S.jobs.length - 1].ready - S.day) + ' jour' + (S.jobs[S.jobs.length - 1].ready - S.day > 1 ? 's' : '') + '.'); try { V3D.fx && V3D.fx(a.dataset.k); } catch (e) {} save(); render(); openAtelier(); break; }
    case 'collect': collectAtelier(); break;
    case 'cellar-use': { const r = G.useCellar(S, +a.dataset.i); if (!r.ok) { toast(r.msg); break; } toast('La famille se régale (+' + r.v + ' de bonheur).'); save(); render(); openHouse('cellier'); break; }
    case 'house-tab': openHouse(a.dataset.t); break;
    case 'serre-tab': openSerre(a.dataset.t); break;
    case 'serre-sow': { const r = G.semer(S, +a.dataset.i); if (!r.ok) { toast(r.msg); break; } toast('Semis de ' + r.name.toLowerCase() + ' en godet : levée dans ' + (S.yali ? 'quelques minutes' : r.days + ' jours') + '.'); save(); render(); openSerre('semis'); break; }
    case 'serre-sem-collect': { const r = G.collectSem(S, +a.dataset.k); if (!r.ok) { toast(r.msg); break; } toast('Semis levé : 1 carte de ' + r.name.toLowerCase() + ' en pot, à planter dans la forêt.'); save(); render(); openSerre('semis'); break; }
    case 'leaf-give': { const n = S.feuilles || 0, p = G.leafGive(S); if (!p) break; toast('Indira et les Mycéliens étalent ' + (n > 1 ? 'tes ' + n + ' brassées' : 'ta brassée') + ' de feuilles : +' + p + ' paillage pour couvrir le sol.'); save(); render(); openRefuge('myceliens'); break; }
    case 'nurs-fridge': { const r = G.fridgePut(S, +a.dataset.pid); if (!r.ok) { toast(r.msg); break; } toast(r.name + ' au frigo : réveil dans ' + (r.mins ? r.mins + ' minute' + (r.mins > 1 ? 's' : '') : r.days + ' jours') + '.'); save(); render(); openSerre('semis'); break; }
    case 'nurs-sow': { const r = G.sowSeed(S, +a.dataset.pid); if (!r.ok) { toast(r.msg); break; } SON.play('semer'); toast(r.name + ' semé : germination dans ' + (r.mins ? r.mins + ' minute' + (r.mins > 1 ? 's' : '') : r.days + ' jour' + (r.days > 1 ? 's' : '')) + '.'); save(); render(); openSerre('semis'); break; }
    case 'serre-sem-all': { const n = G.collectSems(S); toast(n + ' semis récupéré' + (n > 1 ? 's' : '') + ' : ils sont dans tes pots.'); save(); render(); openSerre('semis'); break; }
    case 'serre-cut': { const r = G.bouturer(S, +a.dataset.i); if (!r.ok) { toast(r.msg); break; } toast('Bouture de ' + r.name.toLowerCase() + ' mise en pot : prête dans ' + r.days + ' jours.'); save(); render(); openSerre('bouture'); break; }
    case 'serre-collect': { const r = G.collectCut(S, +a.dataset.k); if (!r.ok) { toast(r.msg); break; } toast('Bouture prête : ' + r.n + ' carte' + (r.n > 1 ? 's' : '') + ' de ' + r.name.toLowerCase() + ' en pot, à planter dans la forêt.'); save(); render(); openSerre('bouture'); break; }
    case 'serre-collect-all': { const n = G.collectCuts(S); toast(n + ' bouture' + (n > 1 ? 's' : '') + ' récupérée' + (n > 1 ? 's' : '') + ' : elles sont dans tes pots.'); save(); render(); openSerre('bouture'); break; }
    case 'gj-open': openGardener(); break;
    case 'gj-amen': closeModal(); openAmenager(); break;
    case 'gj-spade': closeModal(); ui.tool = 'spade'; ui.mode = null; ui.spade = null; ui.mvFrom = -1; ui.delPending = -1; render(); openSpade(); break;
    case 'gj-plant': { const pid = +a.dataset.pid, ps = planSlots(pid); if (!ps.n) { toast(ps.why); break; } closeModal(); ui.tool = 'select'; ui.mode = { type: 'plant', pid }; render(); toast('Choisis un emplacement : ' + ps.n + ' possible' + (ps.n > 1 ? 's' : '') + '.'); break; }
    case 'gj-task': { const tk = G.buildTasks(S).all.find(x => x.id === a.dataset.id); if (!tk) { closeModal(); break; } if (a.classList.contains('gj-pend')) break; GJ.pending = { id: tk.id, label: tk.label }; const phys = ['water', 'harvest', 'heal', 'prune', 'mulch', 'mow', 'lawn', 'fleurs', 'honey', 'trogne', 'scare'].includes(tk.act.type); if (!phys) closeModal(); doTask(a.dataset.id); if (phys) { closeModal(); setTimeout(() => { if (gBusyNow() && !layerAlive('.gj')) openGardener(); }, 120); } break; }
    case 'tree-plant': { const r = G.forestPlant(S, +a.dataset.k, a.dataset.sp); closeModal(); toast(r.ok ? r.name + ' planté.' : r.msg); forestRefresh(); break; }
    case 'mush-leave': ui.mushSel = null; if (ui.mviewer) { ui.mviewer.dispose(); ui.mviewer = null; } render(); break;
    case 'mush-look': { const r = G.mushLook(S, a.dataset.id); closeModal(); toast(r.ok ? 'Noté dans ton carnet (+3 XP). Fais-le identifier à la pharmacie pour connaître son nom.' : r.msg); forestRefresh(); break; }
    case 'mush-pick': { const id = a.dataset.id; closeModal(); ui.mushSel = null; if (ui.mviewer) { ui.mviewer.dispose(); ui.mviewer = null; } mushQueue(id); break; }
    case 'basket-check': { const r = G.basketCheck(S); closeModal(); if (!r.ok) { toast(r.msg); break; } forestRefresh(); const nm = r.bad.length ? Array.from(new Set(r.bad)).map(k => G.MUSH[k]) : []; modal('Contrôle à la pharmacie', '<p class="note-p">' + r.good.length + ' champignon' + (r.good.length > 1 ? 's' : '') + ' comestible' + (r.good.length > 1 ? 's' : '') + ' gardé' + (r.good.length > 1 ? 's' : '') + (r.gink ? ' · +' + r.gink + ' ginkgo' + (r.gink > 1 ? 's' : '') + ' pour ' + r.fresh.length + ' nouvelle' + (r.fresh.length > 1 ? 's' : '') + ' espèce' + (r.fresh.length > 1 ? 's' : '') : '') + '.</p>' + (nm.length ? '<p class="note-p"><b>Écartés :</b></p><div class="kit">' + nm.map(M => '<div class="ing" style="display:block"><b>' + esc(M.n) + '</b> ' + mushVerdict(M) + '<br><span class="k">' + esc(M.info) + '</span></div>').join('') + '</div>' : '<p class="note-p">Aucun champignon dangereux dans ton panier.</p>') + '<div class="acts" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="basket-cook">Cuisiner les bons</button></div>'); break; }
    case 'basket-cook': { const r = G.basketCook(S); closeModal(); if (!r.ok) { toast(r.msg); break; } forestRefresh(); if (r.sick) modal(r.sick === 3 ? 'Hospitalisation' : 'Intoxication', '<p class="note-p">' + (r.sick === 3 ? 'Un champignon mortel se cachait dans la poêlée (' + r.bad.map(k => G.MUSH[k].n.toLowerCase()).join(', ') + '). Tu es hospitalisé : plus de cueillette pendant ' + r.days + ' jours.' : 'Un champignon toxique se cachait dans la poêlée (' + r.bad.map(k => G.MUSH[k].n.toLowerCase()).join(', ') + '). Tu te reposes ' + r.days + ' jours.') + '</p><p class="note-p"><b>À retenir :</b> en vrai, fais toujours contrôler ta cueillette. Ce n’est pas un jeu, et il n’y a pas de seconde chance.</p>'); else if (r.spoiled) toast('Un bolet amer a gâché toute la poêlée.'); else toast('Poêlée : ' + fmt(r.kg, 2) + ' kg de champignons (' + r.names.join(', ').toLowerCase() + ').'); break; }
    case 'fauna-welcome': { const r = G.faunaWelcome(S, a.dataset.k); if (r.ok) { toast(r.name + ' s’installe dans la forêt.'); forestRefresh(); openFauna(); } else toast(r.msg); break; }
    case 'fauna-watch': { const r = G.faunaWatch(S, a.dataset.k); closeModal(); toast(r.ok ? (r.again ? 'Tu l’as déjà observé aujourd’hui.' : 'Observation notée : +4 XP.') : 'Il n’est pas là.'); forestRefresh(); break; }
    case 'field-buy': { const r = G.fieldBuy(S, +a.dataset.k); toast(r.ok ? 'Champ racheté ! Tu peux le semer.' : r.msg); closeModal(); save(); render(); break; }
    case 'field-sow': { closeModal(); fieldDo('sow', +a.dataset.k, a.dataset.c); break; }
    case 'gj-help': { const k = a.dataset.k; if (!gBusyNow() || GJ.helpers[k]) break; GJ.helpers[k] = 1; S.help = (S.help && S.help.day === S.day) ? S.help : { day: S.day, by: [] }; S.help.by.push(k); toast('Un coup de main : le jardinier va ' + Math.round(gSpeed() * 10) / 10 + ' fois plus vite.'); closeModal(); openGardener(); break; }
    case 'outfit': S.outfit = Object.assign({}, S.outfit, { [a.dataset.slot]: a.dataset.id }); save(); render(); if (ui.viewer && (ui.teamSel || 'm') !== 'f' && ui.teamSel !== 'guil') { ui.viewer.outfit(a.dataset.id); a.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('primary', b === a)); } else openSerre('jardinier'); break;
    case 'team-sel': ui.teamSel = a.dataset.k; ui.teamEdit = null; openSerre('jardinier'); break;
    case 'team-edit': ui.teamEdit = a.dataset.k; openSerre('jardinier'); break;
    case 'team-cancel': ui.teamEdit = null; openSerre('jardinier'); break;
    case 'team-save': { const k = a.dataset.k, f = $('t-first'), l = $('t-last'), fv = f ? f.value.trim() : ''; S.team = S.team || {}; if (k === 'guil') S.team.guil = { name: fv || 'Guildéon' }; else { S.team[k] = { first: fv, last: l ? l.value.trim() : '' }; if (k === (S.gardener && S.gardener.g === 'f' ? 'f' : 'm') && S.gardener) S.gardener = Object.assign({}, S.gardener, { first: fv, last: l ? l.value.trim() : '' }); } ui.teamEdit = null; save(); render(); openSerre('jardinier'); break; }
    case 'team-pick': { S.team = Object.assign({}, S.team, { act: a.dataset.k }); save(); if (window.V3D && V3D.setWorker) V3D.setWorker(a.dataset.k); render(); toast(wName(a.dataset.k) + ' est au jardin.'); openSerre('jardinier'); break; }
    case 'skill-tab': ui.skTab = a.dataset.t; openSkills(); break;
    case 'skill-up': { const r = G.skillUp(S, a.dataset.k); if (r.ok) toast('Compétence « ' + r.name + ' » : niveau ' + r.lv + '.'); else toast(r.msg); save(); render(); openSkills(); break; }
    case 'adv-up': { const r = G.advUp(S, a.dataset.k); if (r.ok) toast('Spécialisation « ' + r.name + ' » acquise !'); else toast(r.msg); save(); render(); openSkills(); break; }
    case 'tuto-skip': S.tuto = { done: true }; save(); renderTuto(); render(); break;
    case 'g-gender': { const f = $('g-first'), l = $('g-last'); S.gardener = Object.assign({}, S.gardener, { g: a.dataset.g, first: f ? f.value.trim() : (S.gardener || {}).first, last: l ? l.value.trim() : (S.gardener || {}).last }); save(); if (a.dataset.ctx === 'c') gardenerCreate(); else openSerre('jardinier'); break; }
    case 'g-save': { const f = $('g-first'), l = $('g-last'); S.gardener = Object.assign({ g: 'm' }, S.gardener, { first: f ? f.value.trim() : '', last: l ? l.value.trim() : '' }); save(); closeModal(); toast(gName() + ' est prêt' + (gF() ? 'e' : '') + ' à planter.'); break; }
    case 'tuto-next': { const t = S.tuto; if (t && t.step != null) { t.step++; if (t.step >= TUTO.length) S.tuto = { done: true }; } save(); renderTuto(); render(); break; }
    case 'tuto-restart': S.tuto = { step: 0 }; $('layer').innerHTML = ''; render(); break;
    case 'gardens': openGardens(); break;
    case 'serre-open': openSerre(); break;
    case 'house-open': openHouse(); break;
    case 'meteo-oui': closeModal(); meteoOn(); break;
    case 'meteo-non': meteoSet({ off: 1 }); closeModal(); toast('D’accord : la météo reste celle du jeu. Tu peux changer d’avis dans ta fiche de personnage.'); break;
    case 'meteo-ask': meteoAsk(); break;
    case 'profil': if (isY()) openGardener(); else openHouse('famille'); break;
    case 'table-open': openTable(); break;
    case 'avis': openAvis(); break;
    case 'tribe-info': openTribe(a.dataset.p); break;
    case 'conseil-open': openConseil(); break;
    case 'conseil-set': { G.conseilSet(S, +a.dataset.i, a.dataset.j); save(); openConseil(); break; }
    case 'lesson-ans': lessonAns(a.dataset.k, +a.dataset.i); break;
    case 'savoir-do': savoirDo(a.dataset.k); break;
    case 'guil-go': { const w = a.dataset.go; ui.gOpen = false; if (GOT[w]) { if (a.closest('#layer')) closeModal(); render(); GOT[w][1](); break; } if (/^lesson-/.test(w)) { render(); lessonOpen(w.slice(7)); break; } if (w === 'conseil') { render(); openConseil(); break; } if (/^savoir-/.test(w)) { render(); openSavoir(w.slice(7)); break; } if (w === 'ginkgo') { if (S.ginkgoSeed > 0 && !S.ginkgo) { sowGinkgoUI(); } else { openGinkgo(); render(); } break; } if (/^tuto-/.test(w)) { render(); tutoPop(w.slice(5)); break; } if (w === 'feuilles') { render(); if ((S.feuilles || 0) > 0) openRefuge('myceliens'); else if (window.V3D && V3D.leafNext && V3D.leafNext()) toast(pName() + ' part ramasser une brassée de feuilles sous un grand arbre de la vallée.'); else toast('Les grands arbres se regarnissent : réessaie dans quelques minutes.'); break; }
      if (w === 'shop') openShop(); else if (w === 'serre-bouture') openSerre('bouture'); else if (w === 'serre-pots') openSerre('pots'); else if (w === 'forest') { if (window.V3D && V3D.enterForest) V3D.enterForest(); else toast('La forêt s’ouvre depuis la porte du jardin.'); render(); } break; }
    case 'gt-harvest': { const L = S.grid.map((c, i) => c && !c.treille && c.ready ? i : -1).filter(i => i >= 0); if (!L.length) { toast('Rien à récolter pour l’instant.'); break; } L.forEach(i => cellAct('harvest', i)); toast(L.length + ' récolte' + (L.length > 1 ? 's' : '') + ' lancée' + (L.length > 1 ? 's' : '') + '.'); break; }
    case 'gt-water': { const L = S.grid.map((c, i) => c && !c.treille && c.water < 40 ? i : -1).filter(i => i >= 0); if (!L.length) { toast('Aucune plante n’a soif.'); break; } L.forEach(i => cellAct('water', i)); toast(L.length + ' plante' + (L.length > 1 ? 's' : '') + ' à arroser.'); break; }
    case 'gt-mulch': { const L = S.grid.map((c, i) => c && !c.treille && !c.mulch ? i : -1).filter(i => i >= 0).slice(0, S.mats.paillage || 0); if (!L.length) { toast(S.mats.paillage > 0 ? 'Tout est déjà paillé.' : 'Plus de paillage.'); break; } L.forEach(i => cellAct('mulch', i)); toast(L.length + ' parcelle' + (L.length > 1 ? 's' : '') + ' à pailler.'); break; }
    case 'g-open': { const i = +a.dataset.i, g = gRaw(i); if (!g) { openGardens('Ce jardin est introuvable.'); break; } gardenEnter(g, i, false); toast(isY() ? 'Partie ' + (i + 1) + ' ouverte.' : 'Jardin ' + (i + 1) + ' ouvert.'); break; }
    case 'g-new': { const i = +a.dataset.i; if (gRaw(i) || i === gActive()) { openGardens('Cet emplacement est déjà utilisé.'); break; } gardenEnter(G.newGame(), i, true); toast(isY() ? 'Nouvelle partie ' + (i + 1) + '.' : 'Nouveau jardin ' + (i + 1) + '.'); if (isY()) introMaybe(); else gardenerMaybeCreate(); break; }
    case 'g-del': { const i = +a.dataset.i; modal('Supprimer le jardin ' + (i + 1) + ' ?', '<p class="note-p">Ce jardin sera effacé de cet appareil et de ton compte à la prochaine sauvegarde. <b>C’est définitif.</b></p><div class="menu" style="gap:10px"><button type="button" class="btn warn" data-act="g-del-ok" data-i="' + i + '">Oui, supprimer</button><button type="button" class="btn primary" data-act="gardens">Non, garder</button></div>'); break; }
    case 'g-del-ok': { const i = +a.dataset.i; if (i !== gActive()) { try { localStorage.removeItem(slotKey(i)); } catch (e) {} cloudDirty(); } openGardens('Jardin ' + (i + 1) + ' supprimé.'); break; }
    case 'g-reset': modal('Commencer une nouvelle partie ?', '<p class="note-p">Ta partie actuelle sera remplacée par une partie toute neuve, ici et dans ton compte en ligne. <b>C’est définitif.</b></p><div class="menu" style="gap:10px"><button type="button" class="btn warn" data-act="newgame">Oui, recommencer</button><button type="button" class="btn primary" data-act="gardens">Non, annuler</button></div>'); break;
    case 'newgame': S = G.newGame(); catchUp(); ui = { sel: -1, mode: null, confirmDel: false, tool: 'select', delPending: -1 }; $('layer').innerHTML = ''; render(); toast('Nouvelle partie.'); introMaybe(); gardenerMaybeCreate(); break;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('layer').innerHTML) closeModal(); else if (ui.mode) { ui.mode = null; render(); } else if (ui.tool && ui.tool !== 'select') { ui.tool = 'select'; ui.mvFrom = -1; ui.delPending = -1; render(); } return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('cell')) { e.preventDefault(); clickCell(+e.target.dataset.i); }
});
const PQ = { job: null };
function pqTick(dt) {
  if (!S.pq || !S.pq.length) { PQ.job = null; return; }
  if (PQ.job) PQ.job.items = PQ.job.items.filter(i => S.pq.some(q => q.i === i));
  if ((!PQ.job || !PQ.job.items.length) && agents.g && (agents.g.task || agents.g.away > 0 || TQ.length || (window.V3D && V3D.fieldBusy && V3D.fieldBusy()))) return;
  if (!PQ.job || !PQ.job.items.length) { const sp = G.plantSpeed(S, S.pq[0].pid), items = S.pq.slice(0, sp.batch).map(q => q.i); const er = S.yali && window.V3D && V3D.on && V3D.errand ? V3D.errand('semeurs', items, 'plant') : 0; PQ.job = { items, left: ftueOn() ? er || 3 : Math.max(sp.sec, er) }; /* premiers pas : pas d’attente au-delà de la course */ if (!er) sendGardener(items[0], 'plant'); render(); return; }
  PQ.job.left -= dt; if (PQ.job.left > 0) return;
  const items = PQ.job.items; PQ.job = null; const msgs = [];
  items.forEach(i => { const r = G.finishPlant(S, i); if (r.ok) SON.play('planter'); if (r.ok && r.reward) msgs.push(r.reward); else if (!r.ok && !r.none) toast(r.msg); });
  save(); render(); if (!ftueOn()) msgs.forEach((m, k) => setTimeout(() => toast(m), 900 + k * 1300));
}
setInterval(() => pqTick(.25), 250);
const trace = (function initTrace() {
  const wrap = document.querySelector('.garden-wrap'); if (!wrap) return {};
  let T = null, swallow = 0;
  const chemMode = () => ui.mode && ui.mode.type === 'mat' && ui.mode.k === 'chemin';
  function gridAt(cx, cy) { const g = $('gGrid'); if (!g || !g.getScreenCTM) return null; const m = g.getScreenCTM(); if (!m) return null; const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()), s1 = (p.x - OX) / TW, s2 = (p.y + PLIFT - OY) / TH, q = irot((s1 + s2) / 2, (s2 - s1) / 2); return { c: q[0], r: q[1] }; }
  function vertexClient(x, y) { const g = $('gGrid'), m = g.getScreenCTM(), p = new DOMPoint(isoX(x, y), isoY(x, y) - PLIFT).matrixTransform(m); return { x: p.x, y: p.y }; }
  const segDist = (c, r, k) => { const [x1, y1, x2, y2] = G.pparse(k), dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((c - x1) * dx + (r - y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(c - (x1 + t * dx), r - (y1 + t * dy)); };
  function nearEdge(c, r, tol) { let best = null, bd = tol; (S.paths || []).forEach(k => { const d = segDist(c, r, k); if (d < bd) { bd = d; best = k; } }); return best; }
  function startVertex(c, r) {
    const dm = G.dims(S), L = G.pathLinked(S); let best = null, bd = 1.7; const tryV = (x, y) => { const d = Math.hypot(x - c, y - r); if (d < bd) { bd = d; best = [x, y]; } };
    for (let x = 1; x < dm[0]; x++) { tryV(x, 0); tryV(x, dm[1]); } for (let y = 1; y < dm[1]; y++) { tryV(0, y); tryV(dm[0], y); }
    L.forEach(v => { const [x, y] = v.split(',').map(Number); tryV(x, y); }); return best;
  }
  function extend(c, r) {
    const dm = G.dims(S), tx = Math.max(0, Math.min(dm[0], Math.round(c))), ty = Math.max(0, Math.min(dm[1], Math.round(r))); let added = 0, guard = 0;
    while ((T.v[0] !== tx || T.v[1] !== ty) && guard++ < 40) {
      const dx = tx - T.v[0], dy = ty - T.v[1], nx = Math.abs(dx) >= Math.abs(dy) ? [T.v[0] + Math.sign(dx), T.v[1]] : [T.v[0], T.v[1] + Math.sign(dy)];
      const res = G.addPath(S, T.v[0], T.v[1], nx[0], nx[1]);
      if (!res.ok) { if (res.why === 'stock') { toast(res.msg); ui.mode = null; T.dead = true; added++; } break; }
      T.v = nx; if (!res.exists) { added++; T.n++; }
    }
    return added;
  }
  const down = e => {
    if (!e.target.closest || !e.target.closest('#garden')) return; if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (T && T.id !== e.pointerId) { T = null; return; }
    const g = gridAt(e.clientX, e.clientY); if (!g) return;
    if (chemMode()) { const v = startVertex(g.c, g.r); T = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, n: 0, g0: g, v: v, bad: !v }; if (v) { ui.trace = { v }; render(); } }
    else if (ui.tool === 'delete' && !ui.mode) T = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, del: true, g0: g };
  };
  const move = e => {
    if (!T || T.id !== e.pointerId || T.del || T.dead) return;
    if (!T.moved && Math.hypot(e.clientX - T.x0, e.clientY - T.y0) > 6) T.moved = true;
    if (!T.moved || !T.v) return; const g = gridAt(e.clientX, e.clientY); if (!g) return;
    if (extend(g.c, g.r)) { ui.trace = { v: T.v }; render(); }
  };
  const up = e => {
    if (!T || T.id !== e.pointerId) return; const t = T; T = null; const g = gridAt(e.clientX, e.clientY);
    if (t.moved) { ui.trace = null; if (t.n) { toast(t.n + (t.n > 1 ? ' tronçons posés' : ' tronçon posé') + (S.mats.chemin > 0 ? ' · reste ' + S.mats.chemin : '')); save(); } render(); swallow = performance.now() + 350; return; }
    if (t.del && g) { const k = nearEdge(g.c, g.r, .15); if (k) { G.removePath(S, k); toast('Tronçon retiré : +1 gravier.'); swallow = performance.now() + 350; save(); render(); } return; }
    if (chemMode()) { ui.trace = null; swallow = performance.now() + 350;
      const k = g && nearEdge(g.c, g.r, .26); if (k) { G.removePath(S, k); toast('Tronçon retiré : +1 gravier.'); save(); }
      else if (t.bad) toast('Un sentier part du bord du jardin ou d’un sentier déjà tracé : glisse depuis là.');
      else toast('Glisse le doigt ou la souris pour tracer le sentier.');
      render(); }
  };
  document.addEventListener('selectstart', e => { if (T) e.preventDefault(); });
  wrap.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', e => { if (T && T.id === e.pointerId) { T = null; ui.trace = null; render(); } });
  wrap.addEventListener('click', e => { if (performance.now() < swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
  return { gridAt, vertexClient, startVertex };
})();
window.__jv = { openBooster: () => openBooster(), _t: () => ({ SON, firstAnimalMaybe, briefHtml, openMenu, lessonOpen, openConseil, choiceShow, voieMaybe, doTask, openRefuge, openTable, openTaniereLabo, openPlantotheque, openTaniere, openTaniereLivre, openTaniereGuildes, openTaniereArchives, openTaniereTransmission, S, G, ui, openGardener, openIndira, openZuri, openMei, openHabitant, openYuna, openTribe, openSpot, forestAct, render, openKitchen, forestRefresh, queueTask, cellAct, TQ, doneGet, flushTasks }), flushTasks, fieldJob, openAtelier: () => openAtelier(), openSerre: t => openSerre(t), openHouse: t => openHouse(t), cardHtml: (id, o) => cardHtml(P[id], o || {}), openGardener: () => openGardener(), openMg: id => openMg(id), openMgList: () => openMgList(), openLearn: () => openLearn(), openQuiz: id => openQuiz(id), openAct: id => openAct(id), openAlbum: () => openAlbum(), cookAnim: (r, p) => cookAnim(r, p), ag: () => { const g = agents.g; return { p: g.path.length, act: g.act, aT: +(g.actT||0).toFixed(1), pause: +(g.pause||0).toFixed(1), tq: TQ.length, node: g.node, arr: g.arr }; }, enterVisit: r => enterVisit(r), endVisit: () => endVisit(), tq: () => ({ n: TQ.length, live: charsLive, anim: animOn, g: agents.g && { act: agents.g.act, task: !!agents.g.task, path: agents.g.path.length, pause: agents.g.pause, actT: agents.g.actT, el: !!agents.g.el, conn: !!(agents.g.el && agents.g.el.isConnected), ring: walk.ring && walk.ring.length } }), G, ui, cam, trace, CAM, view: () => view, state: () => S, flush() { G.flushPlantQueue(S); PQ.job = null; save(); render(); } };
if (!(window.V3D && V3D.mount)) document.querySelectorAll('[data-act="view3d"],[data-act="tool-spade"]').forEach(b => b.remove()); else V3D.mount({ tqN: () => TQ.length + (agents.g && agents.g.task ? 1 : 0), mushPend: id => !!MUSH_PEND[id], forestAct: (kind, k) => forestAct(kind, k), pendI: i => pendI(i), waterSpot: id => waterSpot(id), furnTap: (x, z, b) => furnTap(x, z, b), rotSpot: (id, da, fin) => rotSpot(id, da, fin), openSpot: id => openSpot(id), spadeTap: (x, z, a, b) => spadeTap(x, z, a, b), toast: m => toast(m), S: () => S, P, G, STR, ui: () => ui, agents, walk: () => walk, svg: () => $('garden'), leafColor, dims: () => G.dims(S), rerender: () => render(), openHouse: () => openHouse(), openRefuge: r => openRefuge(r), openParcel: () => openBooster(), openSource, openIndira, openZuri, openMei, openHabitant, openYuna, openPuits, takeLitter, leafReady: i => G.leafReady(S, i), leafTake: i => { if (!G.leafReady(S, i)) { const m = Math.ceil(G.leafWait(S, i) / 60000); toast('Tu as déjà ramassé les feuilles sous cet arbre : il en retombe d’autres dans ' + m + ' minute' + (m > 1 ? 's' : '') + '. Essaie un autre grand arbre.'); return; } G.leafTake(S, i); toast('🍂 Une brassée de feuilles mortes ! Tu en portes ' + S.feuilles + ' : apporte-les à la Maison des Mycéliens.'); save(); render(); }, openGinkgo, openSerre: () => openSerre(), openGardener: () => openGardener(), openGardener: () => openGardener(), openAtelier: () => openAtelier(), gmow: ks => gmowJob(ks), gmowTall: key => G.blockTall(S, key), mowAll: () => { const r = []; for (let k = 0; k < G.LAWN_N; k++) if (G.lawnReady(S, k)) r.push(k); if (r.length) fieldJob('mow', r); else toast('L’herbe repousse : rien à tondre pour l’instant.'); }, collect: () => collectAtelier(), spadeCands: () => (ui.tool === 'spade' && ui.spade) ? G.spotCands(S, ui.spade.t, ui.spade.n, V3D.dims()) : [], dogScare: i => { const r = G.dogScareWild(S, i); if (r.ok) { toast('Le chien a fait fuir le ' + G.WILD[r.k].n + ' !'); save(); render(); } else if (r.fail) toast('Le chien aboie, mais le ' + G.WILD[r.k].n + ' ne bouge pas : effarouche-le toi-même !'); }, scare: i => { const w = (S.wilds || [])[i]; if (!w) return; if (w.scared || w.done) { toast('Il est déjà parti.'); return; } if (G.WILD[w.k] && G.WILD[w.k].good) { toast('Ce visiteur est le bienvenu : le hérisson mange les limaces.'); return; } const r = G.scareWild(S, i); if (r.ok) { toast('Tu as fait fuir le ' + G.WILD[r.k].n + '.'); save(); render(); } } });
catchUp(); claimDaily(); render(); startChars(); calNote(); introMaybe(); gardenerMaybeCreate();
if (LIVE) { const tickDay = () => { if (!VIS && S.day < realDay() && catchUp()) { claimDaily(); $('layer').innerHTML = ''; render(); } }; setInterval(tickDay, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tickDay(); }); }
cloudHandleReturn();
})();
