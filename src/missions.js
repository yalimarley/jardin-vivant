/* ---------- le panneau de Guildéon : quatre onglets, une seule chose à la fois ----------
   Missions : ce qui fait avancer l'histoire · Aujourd'hui : les petites choses du jour · Voyage : le corridor et la carte · Histoire : chapitre, Conseil, récit.
   Chaque ligne se lit de la même façon : une image, quelques mots, la récompense, et on touche pour y aller. */
const GM_TABS = [['m', '🎯', 'Missions'], ['j', '☀️', 'Aujourd’hui'], ['v', '🌍', 'Voyage'], ['h', '📖', 'Histoire']];
const GM_GO = { mow: '🌾', 'tuto-faux': '🌾', spade: '🌳', 'tuto-guild': '🌳', booster: '📦', 'tuto-booster': '📦', plant: '🌱', 'tuto-plant': '🌱', 'c-plant': '🌱', 'c-haie': '🌿', 'c-corridor': '🌲', 'c-cards': '🌱', ginkgo: '🌰', serre: '🌱', 'tuto-serre': '🌱', 'serre-pots': '🌱', 'c-sem': '🌱', 'c-seeds': '🌱', 'tuto-wild': '🌿', forest: '🍄', skills: '⭐', shop: '🛒', 'savoir-bouture': '✂️', 'serre-bouture': '✂️', 'savoir-trogne': '✂️', 'savoir-miel': '🍯', 'savoir-fab': '🔨',
  herbier: '📗', quiz: '🧠', 'c-photo': '📷', cam: '📷', album: '📷', trap: '📷', 'c-detente': '😌', banc: '😌', feeder: '🐦', bouquet: '💐', tisane: '🍵', affut: '🌙', ronde: '🔦', 'c-scare': '👋', 'c-water': '💧', cuve: '💧', puits: '💧', 'c-harvest': '🧺', cook: '🍲', 'c-meals': '🍲', kitchen: '🍲', 'c-frigo': '🧺', 'c-mulch': '🍂', 'tuto-mulch': '🍂', feuilles: '🍂', 'c-feuillesD': '🍂', 'c-compost': '♻️', recycle: '♻️', dechets: '🗑️', atelier: '🔨', fabrique: '🔨', heal: '💚', bitume: '⛏️', refuge: '🐞', vivant: '🦋', conseil: '👥', conseil2: '👥', 'c-send': '📮', 'c-gardiens': '👥', 'c-semeurs': '👥', 'c-myceliens': '👥', 'c-veilleurs': '👥' };
const GM_TASK = { booster: ['📦', '🌱 Des graines'], learn: ['🧠', '⭐ XP'], 'gink-sow': ['🌰', '⭐ XP'], 'gink-harvest': ['🌰', '🌰 Des ginkgos'], 'act-photo': ['📷', '📷 Album'], 'act-affut': ['🌙', '📷 Album'], 'act-trap': ['📷', '📷 Album'], 'act-trapset': ['📷', '📷 Album'], 'act-ronde': ['🔦', '🐌 Moins de limaces'], 'act-tisane': ['🍵', '😌 Du calme'], 'act-detente': ['😌', '⭐ XP'], bitume: ['⛏️', '⭐ XP'], puits: ['💧', '💧 De l’eau'], dechets: ['🗑️', '♻️ À recycler'], recycle: ['♻️', '🌱 Des pots'], send: ['📮', '👥 Entraide'], 'trogne-sow': ['🌰', '⭐ XP'] };
const gmEm = q => q.wx ? '🌦️' : /haie$/.test(q.id) ? '🌿' : /^lesson-/.test(qGo(q)) ? '❓' : GM_GO[qGo(q)] || '🎯';
/* la récompense en images : [image, nombre ou mot, texte entier] */
const GM_ITEM = { prairie: '🌼', boismort: '🐞', pierres: '🐞', hotel: '🐞', banc: '🎁', cabane: '🎁', mangeoire: '🐦', piege: '📷', nichoir: '🐦', hamac: '🎁', mare: '💧', ruche: '🐝', treille: '🌿' };
function gmRew(q) {
  const r = q.rw || {}, o = [];
  if (r.items) Object.keys(r.items).forEach(k => o.push([GM_ITEM[k] || '🎁', (G.rwLabel({ items: { [k]: 1 } }) || '').replace(/^une? /, '')]));
  if (r.paillage) o.push(['🍂', r.paillage + ' paillage']); if (r.compost) o.push(['♻️', r.compost + ' compost']); if (r.eau) o.push(['💧', r.eau + ' L']); if (r.chemin) o.push(['👣', r.chemin + ' sentiers']); if (r.cuve) o.push(['💧', 'cuve']); if (r.pts) o.push(['⭐', '1 point']); if (r.boost) o.push(['🚀', 'pousse vite ' + r.boost + ' j']); if (q.fv) o.push(['🌰', q.fv + ' ginkgos']);
  return o;
}
const gmChips = (q, court) => { const L = gmRew(q); return L.length ? '<span class="gm-r" aria-label="Récompense : ' + esc(q.label || '') + '">' + (court ? L.slice(0, 1) : L).map(x => '<i>' + x[0] + ' ' + esc(x[1]) + '</i>').join('') + '</span>' : ''; };
/* « La canicule arrive : arrose 3 plantes » : le contexte devient une petite étiquette, l'action reste seule */
const gmCut = q => { const m = /^(.{12,}?|Zarni|Jara) : (.+)$/.exec(q.t); return m && !q.ch ? [m[1], m[2].charAt(0).toUpperCase() + m[2].slice(1)] : ['', q.t]; };
const gmTitle = q => gmCut(q)[1];
const gmBar = (a, b) => '<span class="gm-b"><i style="width:' + Math.round(Math.min(1, a / b) * 100) + '%"></i></span>';
const gmRow = (act, em, t, right, sub) => '<button type="button" class="gm-l" ' + act + '><span class="gm-e">' + em + '</span><span class="gm-t"><b>' + t + '</b>' + (sub || '') + '</span>' + (right ? '<em>' + right + '</em>' : '') + '<span class="gm-a" aria-hidden="true">›</span></button>';
const gmQRow = q => gmRow(qGo(q) ? 'data-act="guil-go" data-go="' + qGo(q) + '"' : 'data-act="guil-why" data-id="' + q.id + '"', gmEm(q), esc(gmTitle(q)), q.need > 1 ? q.have + '/' + q.need : '', gmChips(q, true));
const gmLine = x => gmQRow(x) + (ui.gTip === x.id && !qGo(x) ? '<p class="gm-say">' + esc(x.say) + '</p>' : '');

function gmMissions(g) {
  const ready = g.qs.filter(q => q.done && !q.claimed && !q.daily), open = g.qs.filter(q => !q.done && !q.daily && !q.claimed), q = open[0]; let h = '';
  if (ready.length) h += '<div class="gm-ok"><span class="gm-e">🎁</span><span class="gm-t"><b>' + (ready.length > 1 ? ready.length + ' missions réussies !' : 'Réussi !') + '</b><small>' + (ready.length > 1 ? 'Tes récompenses t’attendent.' : esc(gmTitle(ready[0]))) + '</small>' + (ready.length > 1 ? '' : gmChips(ready[0])) + '</span><button type="button" class="btn primary" data-act="' + (ready.length > 1 ? 'guil-claim-all' : 'guil-claim') + '" data-id="' + ready[0].id + '">' + (ready.length > 1 ? 'Tout prendre' : 'Prendre') + '</button></div>';
  if (ready.length && open.length) h += '<h4 class="gm-s">Ensuite</h4>' + open.slice(0, 3).map(gmLine).join('');
  else if (q) {
    const go = qGo(q), tag = q.ch ? 'Chapitre ' + q.ch.i + (q.ch.k ? ' · ' + G.TRADS[q.ch.k].n : '') : q.guide ? 'Mission de ' + G.guideOf(S).n : gmCut(q)[0] || 'Ta mission', tip = ui.gTip === q.id;
    h += '<div class="gm-main"><span class="gm-k">' + esc(tag) + '</span><div class="gm-h"><span class="gm-e">' + gmEm(q) + '</span><b>' + esc(gmTitle(q)) + '</b></div>' + (q.need > 1 ? '<div class="gm-p">' + gmBar(q.have, q.need) + '<b>' + q.have + ' / ' + q.need + '</b></div>' : '') + gmChips(q)
      + (tip ? '<p class="gm-say">' + esc(q.say) + '</p>' : '') + '<div class="gm-n">' + (q.say ? '<button type="button" class="btn" data-act="guil-why" data-id="' + q.id + '" aria-expanded="' + tip + '">💡 Aide</button>' : '') + (go ? '<button type="button" class="btn primary gm-go" data-act="guil-go" data-go="' + go + '">' + (GOLBL[go] || (GOT[go] && GOT[go][0]) || 'Y aller') + '</button>' : '') + '</div></div>';
    const rest = open.slice(1, 4); if (rest.length) h += '<h4 class="gm-s">Ensuite, si tu veux</h4>' + rest.map(gmLine).join('');
  } else if (!ready.length) { const w = S.arcV && !S.arcDone && G.arcInfo(S).wait; h += '<div class="gm-vide"><span>' + (w ? '⏳' : '🌳') + '</span><b>' + (w ? 'La suite arrive bientôt' : 'Toutes tes missions sont faites') + '</b><small>' + esc(w ? g.text : 'Regarde ce qu’il y a à faire aujourd’hui.') + '</small></div>'; }
  return h;
}
function gmJour(g, tk) {
  const d = g.qs.find(q => q.daily), n = tk.T.all.filter(t => /^(water|harv|mulch|heal|prune|trogne|mow|lawn|fleurs|honey|scare)(-|$)/.test(t.id) && t.id !== 'trogne-sow').length; let h = '';
  if (d && d.done && !d.claimed) h += '<div class="gm-ok"><span class="gm-e">🎁</span><span class="gm-t"><b>Défi réussi !</b>' + gmChips(d) + '</span><button type="button" class="btn primary" data-act="guil-claim" data-id="' + d.id + '">Prendre</button></div>';
  else if (d && !d.claimed) h += '<h4 class="gm-s">Le défi du jour</h4>' + gmQRow(d);
  /* ce qui est déjà dans l'onglet Missions n'est pas répété ici */
  const deja = g.qs.filter(q => !q.done && !q.daily && !q.claimed).slice(0, 4).map(qGo), L = tk.L.filter(t => !deja.includes(t.id === 'gink-sow' ? 'ginkgo' : t.id === 'booster' ? 'tuto-booster' : t.id)).slice(0, 3);
  if (L.length) h += '<h4 class="gm-s">À faire aujourd’hui</h4>' + L.map(t => { const e = GM_TASK[t.id] || ['🌿', '⭐ XP']; return gmRow('data-act="task" data-id="' + t.id + '"', e[0], t.label, '', '<span class="gm-r"><i>' + e[1] + '</i></span>'); }).join('');
  else if (!d || d.claimed) h += '<div class="gm-vide"><span>✅</span><b>Tout est fait pour aujourd’hui</b><small>Reviens demain.</small></div>';
  h += '<h4 class="gm-s">Les soins du jardin</h4>' + gmRow('data-act="guil-soins"', '💧', 'Arroser, pailler, récolter', n ? String(n) : '✓');
  if (isY() && S.chosen && LIVE) h += '<h4 class="gm-s">Bientôt</h4>' + gmRow('data-act="demain"', '🌙', 'Ce qui t’attend demain');
  return h + (g.boost ? '<p class="gm-f">🚀 Tes plantes poussent plus vite : encore ' + g.boost + ' j</p>' : '');
}
function gmVoyage() {
  if (!(S.yali && S.chosen && G.mabuProgress)) return '<div class="gm-vide"><span>🌍</span><b>Bientôt</b><small>Le voyage commence avec ton premier peuple.</small></div>';
  const p = G.mabuProgress(S), pas = Math.min(24, Math.floor(p * 24 + 1e-6)), net = G.corridorNet(S), done = p >= 1 || S.mabuOk, lieu = G.lieuOf(S), nm = lieu !== 'jardin' ? G.LIEUX[lieu] : 'Białowieża', gd = G.guideOf(S), tip = ui.gTip === 'voyage';
  return '<div class="gm-main"><span class="gm-k">La grande quête</span><div class="gm-h"><span class="gm-e">' + (done ? '🎉' : '🌲') + '</span><b>' + (done ? 'Ton jardin est relié à ' : 'Relie ton jardin à ') + nm + '</b></div><div class="gm-p"><span>🌱</span>' + gmBar(done ? 24 : pas, 24) + '<span>🌲</span><b>' + (done ? 24 : pas) + ' / 24</b></div><span class="gm-r"><i>🌳 ' + net.g + (net.g > 1 ? ' guildes reliées' : ' guilde reliée') + '</i><i>🌿 ' + net.h + (net.h > 1 ? ' haies' : ' haie') + '</i></span>'
    + (tip ? '<p class="gm-say">' + (done ? 'Garde tes guildes en bonne santé pour que le chemin tienne.' : 'Plante des haies le long de tes guildes : elles les relient entre elles.') + '</p><p class="gm-say">🌿 Haie : 1 pas · 🌳 Petite guilde : 1 · Moyenne : 2 · Grande : 3</p>' : '') + '<div class="gm-n"><button type="button" class="btn" data-act="guil-why" data-id="voyage" aria-expanded="' + tip + '">💡 Aide</button><button type="button" class="btn primary" data-act="monde">🗺️ Carte du monde</button></div></div>'
    + (gd ? gmRow('data-act="guide"', '<img src="' + MO.I.esprit(lieu) + '" alt="">', esc(gd.n), '', '<small>' + esc(gd.r.replace('Guildéon, e', 'E')) + '</small>') : '');
}
const GM_REV = { collecter: '📦', semer: '🌱', planter: '🌳', regenerer: '💚', transmettre: '📮' };
function gmHistoire(g) {
  const q = g.qs.find(x => x.ch && !x.claimed), nd = g.qs.filter(x => x.claimed && !x.daily).length; let h = '';
  if (q) h += '<div class="gm-main"><span class="gm-k">' + (q.ch.act ? 'Acte II · ' : '') + 'Chapitre ' + q.ch.i + ' sur ' + q.ch.of + '</span><div class="gm-h"><span class="gm-e">📖</span><b>' + esc(q.ch.t) + '</b></div><div class="gm-p">' + gmBar(q.ch.i - 1, q.ch.of) + '</div></div>';
  h += '<h4 class="gm-s">Ton chemin</h4><ul class="gm-rev">' + G.revolution(S).map(x => '<li' + (x.done ? ' class="ok"' : '') + ' title="' + esc(x.d) + '"><span>' + (GM_REV[x.k] || '🌱') + '</span><b>' + x.t + '</b>' + (x.done ? '<em>✅</em>' : '<em>' + x.have + '/' + x.need + '</em>') + '</li>').join('') + '</ul>';
  h += '<h4 class="gm-s">Revoir</h4>' + ((S.conseil || []).length ? gmRow('data-act="conseil-open"', '👥', 'Le Conseil des peuples') : '') + gmRow('data-act="intro-open"', '🎬', 'Le début de l’histoire');
  return h + '<p class="gm-f">🏅 ' + nd + (nd > 1 ? ' missions réussies' : ' mission réussie') + ' · 🌳 ' + g.guilds + (g.guilds > 1 ? ' guildes' : ' guilde') + '</p>';
}
function renderGuil() {
  const m = $('gmasc'); if (!m) return;
  { const gl = G.guideOf(S), nm = gl ? gl.n : 'Guildéon', im = m.querySelector('img'), k = G.lieuOf(S); if (im && im.dataset.k !== k) { if (gl || im.dataset.k) im.src = MO.I.esprit(k); im.dataset.k = k; im.alt = nm; m.setAttribute('aria-label', nm + ', ton guide'); } } /* dans une autre forêt, c'est son Guildéon qui accompagne le joueur */
  const g = G.guildeon(S), say = $('gsay'), card = $('gcard'), bd = $('gbadge'), now = Date.now(), tk = dayTasks(), notif = g.ready + tk.n;
  if (!g.ready && tk.L.length && !(g.qs.find(q => !q.done && !q.daily && !q.claimed) || {}).chain) { const t0 = tk.L[0]; g.text = (GM_TASK[t0.id] || ['🌿'])[0] + ' ' + t0.label; }
  if (notif > (ui.gReady || 0) || (ui.gText == null && S.maxPlantings === 0)) { ui.gUntil = now + 8000; clearTimeout(ui.gT); ui.gT = setTimeout(() => { const s2 = $('gsay'); if (s2) s2.hidden = true; }, 8200); }
  ui.gText = g.text; ui.gReady = notif;
  m.classList.toggle('joy', notif > 0); bd.hidden = !notif; bd.textContent = notif;
  say.textContent = yt(g.text); say.hidden = !(ui.gUntil > now) || !!ui.gOpen;
  tribeCheck(g.qs); card.hidden = !ui.gOpen; m.setAttribute('aria-expanded', ui.gOpen ? 'true' : 'false');
  if (!ui.gOpen) { ui.gTab = 'm'; ui.gTip = null; if (card.innerHTML) card.innerHTML = ''; return; }
  const tab = ui.gTab || 'm', dr = g.qs.some(q => q.daily && q.done && !q.claimed), nb = { m: g.ready - (dr ? 1 : 0), j: tk.n + (dr ? 1 : 0) };
  card.innerHTML = yt('<div class="gm-top"><b>' + esc((G.guideOf(S) || { n: 'Guildéon' }).n) + '</b><button type="button" class="gx" data-act="guil-toggle" aria-label="Fermer">×</button></div><div class="gm-tabs" role="tablist">' + GM_TABS.map(t => '<button type="button" role="tab" aria-selected="' + (t[0] === tab) + '" class="' + (t[0] === tab ? 'on' : '') + '" data-act="guil-tab" data-k="' + t[0] + '"><span>' + t[1] + '</span>' + t[2] + (nb[t[0]] > 0 ? '<i>' + nb[t[0]] + '</i>' : '') + '</button>').join('') + '</div><div class="gm" role="tabpanel">' + (tab === 'j' ? gmJour(g, tk) : tab === 'v' ? gmVoyage() : tab === 'h' ? gmHistoire(g) : gmMissions(g)) + '</div>');
}
