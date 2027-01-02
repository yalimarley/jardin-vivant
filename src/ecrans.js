/* ---------- les écrans clairs ----------
   Même forme partout (comme la nursery, le Comptoir et Guildéon) : des images, quelques mots, une action.
   Tuiles pour aller quelque part, lignes pour agir, étiquettes pour les chiffres ; les explications sont derrière « 💡 ». */
const pl = (n, s, p) => n + ' ' + (n > 1 ? p || s + 's' : s);
const ecT = (act, em, t, n, o) => '<button type="button" class="ec-t' + (o && o.pri ? ' pri' : '') + '" data-act="' + act + '"' + (o && o.x || '') + '><span>' + em + '</span>' + t + (n ? '<i>' + n + '</i>' : '') + '</button>';
const ecG = L => '<div class="ec-g">' + L.filter(Boolean).join('') + '</div>';
const ecL = (href, em, t) => '<a class="ec-t" href="' + href + '" target="_blank" rel="noopener"><span>' + em + '</span>' + t + '</a>';
const ecH = t => '<h4 class="gm-s">' + t + '</h4>';
const ecC = L => '<div class="gm-r ec-c">' + L.filter(Boolean).map(x => '<i' + (x[2] ? ' class="' + x[2] + '"' : '') + '>' + x[0] + ' ' + x[1] + '</i>').join('') + '</div>';
const ecD = (h, t) => '<details class="ec-d"><summary>' + (t || '💡 En savoir plus') + '</summary>' + h + '</details>';
const ecTabs = (act, cur, L) => '<div class="gm-tabs ec-tabs" style="grid-template-columns:repeat(' + L.length + ',1fr)" role="tablist">' + L.map(t => '<button type="button" role="tab" aria-selected="' + (t[0] === cur) + '" class="' + (t[0] === cur ? 'on' : '') + '" data-act="' + act + '" data-t="' + t[0] + '"><span>' + t[1] + '</span>' + t[2] + (t[3] ? '<i>' + t[3] + '</i>' : '') + '</button>').join('') + '</div>';
const ecV = (em, t, s) => '<div class="gm-vide"><span>' + em + '</span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div>';
const ecBar = (em, a, b, t) => '<div class="gm-p"><span>' + em + '</span>' + gmBar(a, b) + '<b>' + (t || a + ' / ' + b) + '</b></div>';
const ecBtn = (act, l, o) => '<button type="button" class="btn' + (o && o.pri ? ' primary' : '') + '" data-act="' + act + '"' + (o && o.x || '') + (o && o.off ? ' disabled' : '') + '>' + l + '</button>';
const ecDuo = L => '<div class="ec-duo">' + L.join('') + '</div>';
const ecW = h => '<div class="gm ec">' + h + '</div>';
const STRE = { 'Arbre': '🌳', 'Arbuste': '🌸', 'Grimpante': '🍇', 'Herbacée': '🌿', 'Racine': '🥕', 'Couvre-sol': '🍀' };
const ecN = x => x > 0 ? fmt(x, x % 1 ? 1 : 0) : '0';
const ecPA = p => '<span class="ec-pa t-' + p.strate + '">' + cardArt(p) + '</span>';
const PEUE = { gardiens: '🌰', semeurs: '🌱', myceliens: '🍄', veilleurs: '🦉' };

/* ----- source, puits, ginkgo ----- */
function openSource() {
  const sc = G.succession(S);
  modal('La source', ecW(ecC([['💧', Math.round(10 + 50 * sc) + ' L par jour'], ['🌱', Math.round(sc * 100) + ' % de vie revenue']]) + '<p class="gm-say">Elle remplit ton puits. Plus la vie revient, plus elle coule.</p>'));
}
function openPuits() {
  const ps = G.puitsCheck(S);
  if (ps !== 'ok') { modal('Le vieux puits', ecW(ps === 'ruine' ? ecV('🧱', 'Le puits est en ruine', 'Une journée de travail, et l’eau revient.') + gmRow('data-act="task" data-id="puits"', '🔨', 'Réhabiliter le puits') : ecV('🔨', 'Travaux en cours', 'Le puits sera prêt demain.'))); return; }
  modal('Le puits', ecW(ecBar('💧', Math.round(S.tank), Math.round(S.tankMax), Math.round(S.tank) + ' / ' + Math.round(S.tankMax) + ' L') + ecC([['🏞️', '+' + Math.round(10 + 50 * G.succession(S)) + ' L par jour'], ['🌧️', '+ la pluie']]) + '<p class="gm-say">C’est ici que tu puises l’eau pour arroser.</p>'));
}
function openGinkgo() {
  const n = G.ginkgoStock(S);
  if (n > 0) { const r = G.harvestGinkgo(S); toast(r + ' noyau' + (r > 1 ? 'x' : '') + ' de ginkgo récolté' + (r > 1 ? 's' : '') + ' : la monnaie du Comptoir.'); save(); render(); return; }
  const st = G.ginkgoStage(S), nx = G.ginkgoNext(S), rate = Math.round(G.ginkgoRate(S) * 10) / 10;
  if (!S.ginkgo) { modal('Le ginkgo fondateur', ecW(ecV('🌰', 'Pas encore planté', 'Cet arbre te donnera la monnaie du jeu.'))); return; }
  modal('Le ginkgo fondateur', ecW('<div class="gm-main"><div class="gm-h"><span class="gm-e">' + ['🌱', '🌿', '🌳', '🌟'][st] + '</span><b>' + ['Une pousse fragile', 'Un jeune ginkgo', 'Un grand ginkgo', 'Le ginkgo doré'][st] + '</b></div>' + ecC([['🌰', st === 0 ? 'trop jeune pour donner' : String(rate).replace('.', ',') + ' par jour'], nx > 0 ? ['⏳', 'grandit dans ' + nx + ' j'] : ['✨', 'plein éclat']]) + '</div>' + ecD('<p class="gm-say">Ses noyaux sont la monnaie du Comptoir. Il garde trois jours de réserve : reviens souvent. Plus la vie revient au jardin, plus il donne.</p>')));
}

/* ----- la Tanière du Savoir ----- */
const TAN_BACK = '<div class="ec-b"><button type="button" class="btn sm" data-act="taniere">‹ La Tanière</button></div>';
function openTaniere() {
  G.livreUpdate(S); save();
  const nl = Object.keys(S.livre || {}).length, al = G.albumInfo(S), X = G.xpInfo(S), rw = S.livreRw || {}, due = G.LIVRE_PALIERS.some(([k]) => nl >= k && !rw[k]);
  modal('La Tanière du Savoir', ecW(ecH('Apprendre') + ecG([ecT('taniere-learn', '🧠', 'Savoir du jour', '', { pri: 1 }), ecT('skills', '⭐', 'Compétences', X.pts || ''), ecT('taniere-labo', '🧪', 'Laboratoire')])
    + ecH('Mes découvertes') + ecG([ecT('taniere-livre', '📖', 'Grand livre', due ? '🎁' : ''), ecT('album', '🦋', 'Animaux ' + al.n + '/' + al.total), ecT('taniere-plantes', '🌿', 'Plantes')])
    + ecH('Le monde') + ecG([ecT('taniere-guildes', '🌳', 'Les guildes'), ecT('taniere-archives', '📜', 'Les peuples'), S.yali ? ecT('taniere-transmission', '📮', 'Envoyer') : '', S.yali ? ecT('monde', '🗺️', 'Carte') : ''])
    + ecD('<p class="gm-say">Des jardiniers documentent leurs plantes pour de vrai. Rejoins-les.</p>' + ecG([ecL('https://www.jflab.earth', '🏡', 'JF Lab'), ecL('https://board.jflab.earth/community', '💬', 'Communauté'), ecL('https://www.jflab.earth/catalogue-plantes/', '📚', 'Catalogue')]), '🌍 Dans la vraie vie')));
}
/* Plantothèque : toutes les cartes de plantes du jeu, avec recherche et filtre par strate */
const PTQ = { q: '', st: '', n: 24 };
function openPlantotheque() {
  const q = PTQ.q.trim().toLowerCase();
  const all = P.filter(p => !p.retired), list = all.filter(p => (!PTQ.st || p.strate === PTQ.st) && (!q || (p.name + ' ' + p.latin).toLowerCase().includes(q))), shown = list.slice(0, PTQ.n), own = new Set(Object.keys(S.cards || {}).map(Number)), kn = new Set(S.knowledge || []);
  modal('Les plantes', '<div class="ec-q"><input id="ptq" value="' + esc(PTQ.q) + '" placeholder="Nom de la plante" aria-label="Nom de la plante"><button type="button" class="btn primary" data-act="pt-search">🔍 Chercher</button></div>'
    + '<div class="ec-f">' + ['', ...Object.keys(STRE)].map(x => '<button type="button" class="' + (PTQ.st === x ? 'on' : '') + '" aria-pressed="' + (PTQ.st === x) + '" data-act="pt-st" data-k="' + x + '">' + (x ? STRE[x] + ' ' + x : 'Toutes') + '</button>').join('') + '</div>'
    + '<h4 class="gm-s">' + pl(list.length, 'plante') + '</h4>'
    + '<div class="gcards">' + shown.map(p => '<div>' + cardHtml(p, {}) + (own.has(p.id) ? '<p class="ec-n">🎒 En réserve</p>' : kn.has(p.id) ? '<p class="ec-n">🧠 Apprise</p>' : '') + '</div>').join('') + '</div>'
    + (list.length > shown.length ? '<div class="ec-b"><button type="button" class="btn" data-act="pt-more">Voir plus</button></div>' : '') + TAN_BACK, true);
}
const LABO = { a: '', b: '' };
function openTaniereLabo(res) {
  const all = P.filter(p => !p.retired).slice().sort((x, y) => x.name.localeCompare(y.name, 'fr')), opt = v => '<option value="">Choisis une plante</option>' + all.map(p => '<option value="' + p.id + '"' + (String(v) === String(p.id) ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  let out = '';
  if (res) out = (res.notes.length ? '<ul class="ec-l">' + res.notes.map(n => '<li><span>' + (n.t === 'good' ? '💚' : '⚠️') + '</span>' + esc(n.text) + '</li>').join('') + '</ul>' : ecV('😐', 'Rien de spécial', 'Ces deux plantes ne s’aident pas et ne se gênent pas.')) + (res.nouveaux ? '<div class="gm-ok"><span class="gm-e">📖</span><span class="gm-t"><b>' + pl(res.nouveaux, 'découverte') + ' dans le grand livre !</b></span></div>' : '');
  modal('Laboratoire', ecW('<p class="gm-say">Ces deux plantes s’entendent-elles ?</p><div class="ec-2"><select id="laboa" aria-label="Première plante">' + opt(LABO.a) + '</select><b>+</b><select id="labob" aria-label="Seconde plante">' + opt(LABO.b) + '</select></div>' + ecBtn('labo-go', '🧪 Essayer', { pri: 1 }) + out + TAN_BACK), true);
}
function openTaniereLivre() {
  G.livreUpdate(S); save(); const L = S.livre || {}, ks = Object.keys(L).sort((a, b) => L[b] - L[a]);
  const nn = ks.length, rw = S.livreRw || {}, nxt = G.LIVRE_PALIERS.find(([k]) => !rw[k]), due = G.LIVRE_PALIERS.some(([k]) => nn >= k && !rw[k]);
  modal('Grand livre du vivant', ecW((due ? '<div class="gm-ok"><span class="gm-e">🎁</span><span class="gm-t"><b>' + pl(nn, 'découverte') + ' !</b><small>Ta récompense t’attend.</small></span>' + ecBtn('livre-claim', 'Prendre', { pri: 1 }) + '</div>' : nxt ? '<div class="gm-main"><span class="gm-k">Prochaine récompense</span>' + ecBar('📖', nn, nxt[0]) + '</div>' : '')
    + (nn ? ecH('Les plantes qui s’aident') + '<ul class="ec-l">' + ks.map(k => '<li><span>💚</span>' + esc(k) + '</li>').join('') + '</ul>' : ecV('📖', 'Le livre est vide', 'Plante des espèces différentes côte à côte : leurs amitiés s’écrivent ici.')) + TAN_BACK), true);
}
function openTaniereGuildes() {
  const ng = G.guilds(S).n, r = (e, a, b) => '<li><span>' + e + '</span><div><b>' + a + '</b><small>' + b + '</small></div></li>';
  modal('Les guildes', ecW('<div class="gm-main"><span class="gm-k">Tu as ' + pl(ng, 'guilde') + '</span><div class="gm-h"><span class="gm-e">🌳</span><b>Un arbre et ses amies</b></div>' + ecC([['🌿', '4 étages différents'], ['🌱', '5 espèces']]) + '</div>' + ecH('Chacune a son rôle') + '<ul class="ec-l">'
    + r('🥜', 'Fixe l’azote', 'Nourrit ses voisines') + r('🐝', 'Mellifère', 'Attire les abeilles : plus de fruits') + r('👃', 'Odeur forte', 'Éloigne les ravageurs') + r('🍀', 'Couvre-sol', 'Garde l’eau : moins d’arrosage') + r('🍂', 'À faucher', 'Donne du paillage') + r('⚠️', 'Deux arbres trop proches', 'Ils se disputent l’eau et la lumière') + '</ul>' + TAN_BACK), true);
}
function openTaniereArchives() {
  const T = G.TRIBE_INTRO;
  modal('Les quatre peuples', ecW(G.TRAD_KEYS.map(k => gmRow('data-act="tribe-info" data-p="' + k + '"', T[k].ico, esc(T[k].h), '', '<small>' + esc(T[k].lead) + '</small>')).join('') + TAN_BACK), true);
}
/* Transmettre (parties peuples) : renvoyer ses graines en surplus aux autres communautés par l'oiseau messager */
function openTaniereTransmission() {
  const f = S.yali ? G.sendInfo(S) : { pick: [], why: 'Pas disponible.' };
  modal('Envoyer des graines', ecW('<div class="gm-main"><span class="gm-k">' + (f.sent ? pl(f.sent, 'colis envoyé', 'colis envoyés') : 'Ton premier envoi') + '</span><div class="gm-h"><span class="gm-e">🕊️</span><b>Offre tes graines en trop</b></div>' + ecC([['📤', pl(f.pick.length, 'sachet')], ['🎁', 'une plante rare en retour']])
    + (f.can ? ecBtn('send-parcel', '📮 Envoyer le colis', { pri: 1 }) : '<p class="gm-say">⏳ ' + f.why + '</p>') + '</div>'
    + (f.pick.length ? ecD('<p class="gm-say">' + f.pick.map(it => P[it.pid].name).join(', ') + '.</p>', '👀 Voir ce qu’il y a dedans') : '') + '<p class="gm-f">Tu gardes toujours tes 8 meilleurs sachets.</p>' + TAN_BACK));
}

/* ----- la Table d'Abondance : cuisiner, transformer, garder ----- */
function openTable() {
  const rd = G.jobsReady(S).length, nj = (S.jobs || []).length, cel = (S.cellar || []).reduce((a, x) => a + x.n, 0), frais = S.stock.filter(x => !x.keep && x.kg > .03).length;
  modal('La Table d’Abondance', ecW((rd ? '<div class="gm-ok"><span class="gm-e">🎁</span><span class="gm-t"><b>' + pl(rd, 'préparation prête', 'préparations prêtes') + ' !</b></span>' + ecBtn('table-collect', 'Prendre', { pri: 1 }) + '</div>' : roomImg('cellier'))
    + ecG([ecT('kitchen', '🍲', 'Cuisiner', frais || '', { pri: 1 }), ecT('atelier', '🍓', 'Conserver', nj ? '⏳' : ''), ecT('house-tab', '🧺', 'Cellier', cel || '', { x: ' data-t="cellier"' })]) + '<p class="gm-f">Quatre peuples, une terre, une même table.</p>'));
}
function openAtelier() {
  if (!(S.atelier || S.yali)) { toast('Pas encore d’atelier : achète-le à la boutique.'); return; }
  const DCAP = [0, 3, 5, 8][Math.max(1, G.skillLevel(S, 'sechage'))];
  const fresh = {}, kept = {}; S.stock.forEach(it => { const o = it.keep ? kept : fresh; o[it.pid] = (o[it.pid] || 0) + it.kg; });
  const dried = S.dryDay === S.day ? S.dryKg : 0, jars = S.mats.bocaux || 0, fid = Object.keys(fresh).map(Number).filter(id => fresh[id] > .03), kid = Object.keys(kept).map(Number).filter(id => kept[id] > .03);
  const jb = S.jobs || [], rd = G.jobsReady(S).length, opt = G.tfOptions(S), byK = {}; opt.forEach(o => (byK[o.k] = byK[o.k] || []).push(o));
  let h = ecC([['🏺', pl(jars, 'bocal', 'bocaux'), jars ? '' : 'low'], ['☀️', S.sechoir ? 'Séchoir : ' + fmt(Math.max(0, DCAP - dried), 1) + ' kg libres' : 'Pas de séchoir', S.sechoir ? '' : 'low'], ['⏳', G.tfUsed(S) + ' / ' + G.tfSlots(S) + ' places']]);
  if (!S.sechoir && S.mats.sechoir > 0) h += ecBtn('inst-sechoir', '☀️ Installer le séchoir', { pri: 1 });
  if (rd) h += '<div class="gm-ok"><span class="gm-e">🎁</span><span class="gm-t"><b>' + pl(rd, 'préparation prête', 'préparations prêtes') + ' !</b></span>' + ecBtn('collect', 'Ranger', { pri: 1 }) + '</div>';
  if (jb.length > rd) h += ecH('En préparation') + jb.filter(j => j.ready > S.day).map(j => { const I = G.jobInfo(j), tot = Math.max(1, j.ready - j.day); return '<div class="ec-r"><span class="gm-e">' + I.e + '</span><span class="gm-t"><b>' + I.n + '</b><small>' + esc(j.name) + '</small>' + gmBar(S.day - j.day, tot) + '</span><em>' + (j.ready - S.day) + ' j</em></div>'; }).join('');
  const poss = Object.keys(G.TF).filter(k => byK[k]), non = Object.keys(G.TF).filter(k => !byK[k]);
  if (poss.length) h += ecH('Préparer') + poss.map(k => { const t = G.TF[k]; return '<div class="ec-k"><div class="gm-h"><span class="gm-e">' + t.e + '</span><span class="gm-t"><b>' + t.n + '</b>' + ecC([['⚖️', fmt(t.kg, 2) + ' kg'], t.jar ? ['🏺', '1 bocal'] : null, ['⏳', t.days + ' j']]) + '</span></div><div class="ec-o">' + byK[k].map(o => '<button type="button" class="btn sm' + (o.why ? '' : ' primary') + '" data-act="tf-start" data-k="' + k + '" data-pid="' + o.pid + '"' + (o.why ? ' disabled title="' + esc(o.why) + '"' : '') + '>' + esc(o.name) + '</button>').join('') + '</div>' + (byK[k].every(o => o.why) ? '<small class="ec-w">' + esc(byK[k][0].why) + '</small>' : '') + '</div>'; }).join('');
  if (fid.length) h += ecH('Garder pour l’hiver') + fid.map(id => '<div class="ec-r ec-rw">' + ecPA(P[id]) + '<span class="gm-t"><b>' + esc(P[id].name) + '</b><small>' + fmt(fresh[id], 2) + ' kg</small></span><button type="button" class="btn sm" data-act="preserve" data-pid="' + id + '" data-kind="bocal"' + (jars > 0 ? '' : ' disabled') + '>🏺 Bocal</button><button type="button" class="btn sm" data-act="preserve" data-pid="' + id + '" data-kind="sec"' + (S.sechoir && dried < DCAP ? '' : ' disabled') + '>☀️ Sécher</button></div>').join('');
  else if (!poss.length) h += ecV('🧺', 'Rien de frais à transformer', 'Récolte d’abord dans ton jardin.');
  const MI = G.milkInfo(S).filter(x => x.has || x.milk > 0 || x.cheese > 0); if (MI.length) h += ecH('Fromage') + MI.map(x => '<div class="ec-r"><span class="gm-e">🧀</span><span class="gm-t"><b>' + x.n.replace('fromage', 'Fromage') + '</b>' + ecC([['🥛', fmt(x.milk, 1) + ' / 4 L'], ['🧀', fmt(x.cheese, 1) + ' kg']]) + '</span>' + ecBtn('cheese-make', 'Faire', { pri: x.can, off: !x.can, x: ' data-k="' + x.k + '"' }) + '</div>').join('');
  if (kid.length) h += ecD('<p class="gm-say">' + kid.map(id => P[id].name + ' ' + fmt(kept[id], 2) + ' kg').join(' · ') + '</p>', '🏺 Déjà en conserve : ' + kid.length);
  if (non.length) h += ecD('<ul class="ec-l">' + non.map(k => '<li><span>' + G.TF[k].e + '</span><div><b>' + G.TF[k].n + '</b><small>' + G.TF[k].d + '</small></div></li>').join('') + '</ul>', '📋 Autres recettes : ' + non.length);
  modal(S.yali && !S.atelier ? 'Conserver la récolte' : 'Atelier de transformation', ecW(h + (isY() ? '<div class="ec-b">' + ecBtn('table-open', '‹ La Table') + '</div>' : ecBtn('fab-open', '🔨 Atelier de fabrication'))));
}
function cellierHtml() {
  const it = cellarItems(), g = {}; it.forEach(x => (g[x.t] = g[x.t] || []).push(x)); const m = G.dateOf(S.day).m, froid = m >= 10 || m <= 2;
  return ecC([['🔥', S.fire ? 'Cheminée allumée' : froid ? 'Cheminée éteinte' : 'Cheminée au repos', !S.fire && froid ? 'low' : ''], ['🪓', ecN(S.wood || 0) + ((S.wood || 0) >= 2 ? ' bûches' : ' bûche')]]) + (!S.fire && froid ? '<p class="gm-say">Taille une trogne ou ramasse du bois mort pour la rallumer.</p>' : '')
    + (it.length ? Object.keys(CELLAR_N).filter(k => g[k]).map(k => ecH(CELLAR_N[k]) + g[k].map(x => '<div class="ec-r"><span class="gm-e">' + (k === 'conserve' ? '🏺' : CELLAR_E[k]) + '</span><span class="gm-t"><b>' + x.name + '</b><small>' + (x.kg != null ? fmt(x.kg, 2) + ' kg' : '×' + x.n) + '</small></span>' + (x.kg != null ? '' : '<button type="button" class="btn sm primary" data-act="cellar-use" data-i="' + x.i + '">Servir</button>') + '</div>').join('')).join('') : ecV('🧺', 'Le cellier est vide', 'Récolte, puis conserve : confitures, bocaux, tisanes.'))
    + ecG([ecT('kitchen', '🍲', 'Cuisiner'), (S.atelier || S.yali) ? ecT('atelier', '🍓', 'Conserver') : '']) + (isY() ? '<div class="ec-b">' + ecBtn('table-open', '‹ La Table') + '</div>' : '');
}

/* ----- la cuisine : on touche les ingrédients, les trois familles s'allument ----- */
const KGRP = { p: ['💪', 'Protéines'], l: ['🌰', 'Lipides'], g: ['🍎', 'Glucides'], f: ['🌸', 'Fleurs'] };
function kitGroups(t, ids, hasE, hasF, hasH) {
  const L = { p: [], l: [], g: [], f: [] }, one = (pid, art, n, q, sub) => '<label class="ec-i"><input type="checkbox" data-pid="' + pid + '">' + art + '<span class="gm-t"><b>' + n + '</b><small>' + q + (sub ? ' · ' + sub : '') + '</small></span></label>', em = x => '<span class="gm-e">' + x + '</span>';
  if (hasE) L.p.push(one('eggs', em('🥚'), 'Œufs', '×' + Math.floor(S.eggs)));
  if (hasF) L.f.push(one('fleurs', em('🌸'), 'Fleurs', Math.round(S.fleurs * 1000) + ' g'));
  if (hasH) L.g.push(one('honey', em('🍯'), 'Miel', fmt(S.honey, 2) + ' kg'));
  Object.keys(G.CHEESE).forEach(k => { const kg = (S.cheese || {})[k] || 0; if (kg > .02) L.p.push(one('ch_' + k, em('🧀'), G.CHEESE[k].n.replace('fromage', 'Fromage'), fmt(kg, 2) + ' kg')); });
  ids.forEach(id => { const p = P[id], it = S.stock.filter(x => x.pid === id), kp = it.some(x => x.keep), left = p.cons && !kp ? p.cons - (S.day - Math.min(...it.map(x => x.day))) : null; L[G.macroGroup(p)].push(one(id, ecPA(p), esc(p.name), fmt(t[id], 2) + ' kg', kp ? '🏺' : left != null && left <= 3 ? '⏰ vite !' : '')); });
  return ['p', 'l', 'g', 'f'].filter(k => L[k].length).map(k => ecH(KGRP[k][0] + ' ' + KGRP[k][1]) + '<div class="ec-is">' + L[k].join('') + '</div>').join('');
}
function openKitchen(res) {
  const t = G.stockTotals(S), ids = Object.keys(t).map(Number).filter(id => t[id] > .03), hasH = (S.honey || 0) > .02, hasE = (S.eggs || 0) >= 1, hasF = (S.fleurs || 0) > .01, hasC = Object.values(S.cheese || {}).some(v => v > .02), L = G.basketSummary(S);
  let h = '';
  if (res) { const ok = res.kcal / res.need >= .6; h += '<div class="gm-main"><div class="gm-h"><span class="gm-e">' + (ok ? '😋' : '🙂') + '</span><span class="gm-t"><b>' + res.name + '</b><small>' + (ok ? 'Tout le monde se régale !' : 'C’est bon, mais un peu léger.') + '</small></span></div>' + ecC([['🔥', res.kcal + ' kcal'], ['💪', fmt(res.prot) + ' g de protéines']]) + ecBar('⚖️', res.balance, 100, res.balance + ' %') + (res.balance < 60 ? '<p class="gm-say">💡 Mélange racines, feuilles et fruits.</p>' : '') + '</div>'; }
  if (L.length) h += ecH('🍄 Champignons cueillis') + L.map(r => { const M = G.MUSH[r.sp]; return '<div class="ec-r"><span class="gm-e">🍄</span><span class="gm-t"><b>' + (r.known ? esc(M.n) : 'Inconnu') + ' ×' + r.n + '</b>' + (r.known ? '<small>' + mushVerdict(M) + '</small>' : '') + '</span></div>'; }).join('') + ecBtn('basket-check', '✅ Faire contrôler (gratuit)', { pri: 1 }) + ecBtn('basket-cook', '⚠️ Cuisiner sans contrôle');
  if (!ids.length && !hasH && !hasE && !hasF && !hasC) h += ecV('🧺', 'Le garde-manger est vide', 'Récolte d’abord dans ton jardin.');
  else h += '<p class="gm-say">Touche tes ingrédients. Mélange les familles !</p><div id="kit">' + kitGroups(t, ids, hasE, hasF, hasH) + '</div><div class="ec-ck"><div id="kprev"></div><div class="gm-n"><button type="button" class="btn" data-act="kall">Tout</button><button type="button" class="btn primary" id="cookBtn" data-act="cook" disabled>🍲 Cuisiner</button></div></div>';
  modal('Cuisine', ecW(h));
  const kit = $('kit'); if (kit) { kit.addEventListener('change', kitchenPreview); kitchenPreview(); }
}

/* ----- l'atelier de fabrication ----- */
const FAB_TXT = { ortie: 'Remet une plante d’aplomb', prele: 'Contre les maladies des feuilles', nichoir: 'Les mésanges mangent les chenilles', oya: 'Arrose doucement les racines', cuve: 'Garde l’eau de pluie', hotel: 'Pour abeilles et coccinelles', boismort: 'Pour les hérissons', broyat: '3 paillages pour le sol' };
function openFabrique() {
  const mt = S.mats || {}, d = S.dechets || 0, nl = G.litterLeft ? G.litterLeft(S) : 0, lv = G.skillLevel(S, 'fabrication'), wood = S.wood || 0, L = [];
  const card = x => '<div class="bo-c' + (x.why ? '' : ' now') + (x.lock ? ' ec-off' : '') + '"><div class="bo-t"><svg viewBox="0 0 80 80" aria-hidden="true">' + MATS[x.svg].svg + '</svg><div><b>' + x.n + '</b><small>' + FAB_TXT[x.k] + '</small></div></div>' + ecC(x.cost) + '<button type="button" class="btn sm primary bo-b" data-act="' + x.act + '" data-k="' + x.k + '"' + (x.why ? ' disabled' : '') + '>' + (x.why || 'Fabriquer') + '</button></div>';
  Object.keys(G.FAB_BOIS).forEach(k => { const r = G.FAB_BOIS[k]; L.push({ k, n: r.n, svg: r.mat, act: 'fab-wood', cost: [['🪓', pl(r.wood, 'bûche'), wood < r.wood ? 'low' : '']], why: wood < r.wood ? 'Pas assez de bois' : '' }); });
  ['ortie', 'prele', 'nichoir', 'oya', 'cuve'].forEach(k => { const r = G.RECIPES[k], p = r.paillage || 0, c = r.compost || 0, a = p > (mt.paillage || 0), b = c > (mt.compost || 0), lock = lv < r.lvl; L.push({ k, n: RECIPE_N[k], svg: k, act: 'fab-craft', lock, cost: [p ? ['🍂', p + ' paillage' + (p > 1 ? 's' : ''), a ? 'low' : ''] : null, c ? ['♻️', c + ' compost', b ? 'low' : ''] : null], why: lock ? '🔒 Niveau ' + r.lvl : a ? 'Pas assez de paillage' : b ? 'Pas assez de compost' : '' }); });
  const ok = L.filter(x => !x.why), no = L.filter(x => x.why && !x.lock), lk = L.filter(x => x.lock), n = Math.floor(d / 2), grid = A => '<div class="bo-l">' + A.map(card).join('') + '</div>';
  let h = ecC([['🗑️', pl(d, 'déchet')], ['🪓', ecN(wood) + (wood >= 2 ? ' bûches' : ' bûche')], ['🍂', (mt.paillage || 0) + ' paillage'], ['♻️', (mt.compost || 0) + ' compost'], ['🌱', pl(mt.godet || 0, 'godet')]]);
  h += '<div class="gm-main"><div class="gm-h"><span class="gm-e">♻️</span><span class="gm-t"><b>2 déchets = 1 godet</b></span></div>' + (n ? ecBtn('fab-pots', 'Faire ' + pl(n, 'godet'), { pri: 1 }) : nl > 0 ? ecBtn('task', '🗑️ Ramasser les déchets (' + nl + ')', { pri: 1, x: ' data-id="dechets"' }) : '<p class="gm-say">Plus de déchets au jardin, bravo !</p>') + '</div>';
  if (ok.length) h += ecH('Tu peux fabriquer') + grid(ok);
  if (no.length) h += ecH('Il manque un peu de matériel') + grid(no) + (no.some(x => x.act === 'fab-wood') ? '<p class="gm-f">🪓 Le bois vient de la forêt et des trognes.</p>' : '');
  if (lk.length) h += ecBtn('skills', '⭐ Apprendre à fabriquer plus') + ecD(grid(lk), '🔒 À débloquer : ' + lk.length);
  modal('Atelier de fabrication', ecW(h));
}

/* ----- les peuples, leurs maisons, leurs habitants ----- */
const LEAD_OF0 = { gardiens: 'Mei', semeurs: 'Zuri', myceliens: 'Indira', veilleurs: 'Yuna' };
const leadOf = r => G.leadName(S, LEAD_OF0[r]);
const yFirst = () => (S && S.gardener && S.gardener.first) || '';
const actLabel = () => !isY() ? 'Actions du jardinier' : yFirst() ? 'Actions de ' + yFirst() : 'Mes actions';
const ecWho = (img, ico, n, r, q) => '<div class="ec-p">' + (img || '<span class="gm-e">' + ico + '</span>') + '<div>' + (n ? '<b>' + esc(n) + '</b>' : '') + '<small>' + esc(r) + '</small>' + (q ? '<q>' + esc(q) + '</q>' : '') + '</div></div>';
function habList(k, skip) { const H = G.HABITANTS, m = G.TRADS[k].m, he = G.HEROES[k], L = m.concat(m.includes(he) ? [] : [he]).filter(n => n !== skip && !(isY() && S.chosen && n === G.heroOf(S))); return '<div class="ec-f">' + L.map(n => '<button type="button" data-act="habitant" data-n="' + esc(n) + '">' + PEUE[k] + ' ' + esc(n) + '</button>').join('') + '</div>'; }
function habWith(r) {
  const mine = (S.conseil || []).filter(c => c.k === r), J = G.CJOBS || {}; if (!mine.length) return '';
  return ecH('Ils t’aident') + mine.map(c => gmRow('data-act="conseil-open"', CJE[c.job] || '😴', esc(c.n), '', '<small>' + (c.job && J[c.job] ? J[c.job].t : 'Au repos : donne-lui un travail') + '</small>')).join('');
}
function openHab(r) {
  const d = G.TRADS[r]; if (!d) return; const n = r === 'semeurs' || r === 'veilleurs' ? leadOf(r) : LEAD_OF0[r], h0 = G.HABITANTS[n] || {}, mt = S.mats || {}, rdy = G.semsReady ? G.semsReady(S) : 0, fN = S.feuilles || 0;
  const A = {
    gardiens: [ecT('serre-open', '🌱', 'Nursery', rdy || '', { pri: 1 }), S.yali ? ecT('taniere-transmission', '📮', 'Envoyer') : ''],
    semeurs: [ecT('gj-spade', '🌳', 'Planter une guilde', '', { pri: 1 }), ecT('fab-open', '🔨', 'Fabriquer')],
    myceliens: [mt.paillage > 0 ? ecT('mode-mat', '🍂', 'Pailler', mt.paillage, { x: ' data-k="paillage"', pri: 1 }) : '', mt.compost > 0 ? ecT('mode-mat', '♻️', 'Composter', mt.compost, { x: ' data-k="compost"' }) : '', ecT(isY() ? 'table-open' : 'house-open', '🍲', 'La Table')],
    veilleurs: [ecT('album', '🦋', 'Animaux', '', { pri: 1 }), ecT('fauna', '🏠', 'Accueillir'), ecT('photos', '📷', 'Mes photos')]
  }[r];
  modal(d.refuge, ecW(ecWho(portraitImg(LEAD_OF0[r].toLowerCase(), 96), PEUE[r], n, h0.r || '', h0.q)
    + (r === 'myceliens' && fN > 0 ? '<div class="gm-ok"><span class="gm-e">🍂</span><span class="gm-t"><b>' + pl(fN, 'brassée') + ' de feuilles</b></span>' + ecBtn('leaf-give', 'Donner', { pri: 1 }) + '</div>' : '')
    + ecG(A) + (isY() ? habWith(r) : '') + ecH('Les habitants') + habList(r, n) + gmRow('data-act="tribe-info" data-p="' + r + '"', PEUE[r], esc(d.g), '', '<small>Qui sont-ils ?</small>') + (isY() ? gmRow('data-act="famille"', '👥', 'Les quatre peuples') : '')));
}
function openRefuge(r) {
  if (r === 'savoir') { openTaniere(); return; }
  if (r === 'table') { openTable(); return; }
  openHab(r);
}
function openTribe(k) {
  const T0 = G.TRIBE_INTRO[k], d = G.TRADS[k]; if (!T0) return; S.tribeSeen = S.tribeSeen || {}; S.tribeSeen[k] = true;
  modal(T0.h, ecW('<div class="gm-main"><div class="gm-h"><span class="gm-e">' + T0.ico + '</span><b>' + esc(T0.lead) + '</b></div>' + ecC([['🏠', esc(d.refuge)]]) + '</div>' + ecH('Les habitants') + habList(k) + '<p class="gm-say">💡 ' + esc(T0.tip) + '</p>' + ecD(T0.p.map(x => '<p class="gm-say">' + esc(x) + '</p>').join(''), '📜 Lire leur histoire') + ecBtn('close', 'Compris', { pri: 1 })));
}
function tribeCheck(qs) {
  if (!S.yali || S.arcV) return; S.tribeSeen = S.tribeSeen || {};
  if ($('layer').innerHTML || ui.gOpen || (S.tuto && !S.tuto.done) || ui.tribeT > Date.now()) return;
  const q = qs.find(x => !x.done && !x.daily && G.questPeuple(x.id) && !S.tribeSeen[G.questPeuple(x.id)]); if (!q) return;
  ui.tribeT = Date.now() + 4000; openTribe(G.questPeuple(q.id));
}
/* fiche d'un habitant : portrait, rôle, une réplique ; les quatre guides ajoutent leur conseil */
function openHabitant(n, face0) {
  const h = G.HABITANTS[n]; if (!h) return; const d = G.TRADS[h.k], G0 = { Mei: G.MEI, Zuri: G.ZURI, Indira: G.INDIRA, Yuna: G.YUNA }[n] || (face0 && G.leadAlt(S, face0));
  modal(n, ecW(ecWho(portraitImg((face0 || n).toLowerCase(), 118), PEUE[h.k], '', h.r, h.q) + (G0 && G0.tip ? '<p class="gm-say">💡 ' + esc(G0.tip) + '</p>' : '') + gmRow('data-act="tribe-info" data-p="' + h.k + '"', PEUE[h.k], esc(d.g), '', '<small>' + esc(d.refuge) + '</small>')));
}
const openGuidePeuple = n0 => { const alt = G.leadAlt(S, n0); openHabitant(alt ? alt.n : n0, n0); };
function openMei() { openGuidePeuple('Mei'); }
function openZuri() { openGuidePeuple('Zuri'); }
function openIndira() { openGuidePeuple('Indira'); }
function openYuna() { openGuidePeuple('Yuna'); }
const MOODE = j => j >= 80 ? '😄' : j >= 60 ? '🙂' : j >= 40 ? '😐' : j >= 22 ? '😕' : '😫';
const HARM_TXT = { comestible: ['🥕', 'Plus de légumes et de fruits'], guildes: ['🌳', 'Plus de guildes'], mare: ['🐸', 'Une mare'], ruche: ['🐝', 'Une ruche'], canards: ['🦆', 'Des canards'], esthetique: ['🌸', 'Des fleurs et de jolis coins'] };
function harmonyHtml() {
  const H = G.harmony(S); if (!H.started) return '<div class="gm-main"><div class="gm-h"><span class="gm-e">🌱</span><b>Plante d’abord ton jardin</b></div></div>';
  return '<div class="gm-main"><span class="gm-k">Harmonie du jardin</span>' + ecBar('💚', H.score, 100, H.score + ' %') + (H.happy ? '<b>Tout le monde est heureux !</b>' : '<span class="gm-k">Ils aimeraient</span>' + ecC(H.tips.slice(0, 3).map(t => HARM_TXT[t.k] || ['🌿', t.text]))) + '</div>';
}
function familyHtml() {
  return S.family.map((m, k) => { const t = m.hist.filter(x => S.day - x.day < 1).reduce((a, b) => a + b.kcal, 0), T = isY() && m.trad; return (T ? '<button type="button" class="gm-l" data-act="tribe-info" data-p="' + m.trad + '">' : '<div class="ec-r">') + '<span class="ec-face">' + face(k, m.joy, 46) + '</span><span class="gm-t"><b>' + esc(m.n) + '</b>' + gmBar(m.joy, 100) + '<small>🍲 ' + t + ' / ' + m.need + ' kcal</small></span><em class="ec-m" title="' + mood(m.joy) + '">' + MOODE(m.joy) + '</em>' + (T ? '<span class="gm-a" aria-hidden="true">›</span></button>' : '</div>'); }).join('');
}
const CJE = { arrosage: '💧', paillage: '🍂', semis: '🌱', nettoyage: '🗑️', veille: '👀' };
function conseilHtml() {
  const H = S.conseil || [], J = G.CJOBS;
  if (!H.length) return ecV('👥', 'Le Conseil est vide', 'À la fin de chaque chapitre, un peuple t’envoie des amis.');
  return '<p class="gm-say">Chacun fait un travail par jour, même sans toi. ⭐ = deux fois mieux.</p>' + H.map((h, i) => '<div class="ec-k"><div class="gm-h"><span class="gm-e">' + PEUE[h.k] + '</span><span class="gm-t"><b>' + esc(h.n) + '</b><small>' + (h.job && J[h.job] ? J[h.job].t : 'Au repos') + '</small></span></div><div class="ec-j">' + Object.keys(J).map(j => '<button type="button" class="' + (h.job === j ? 'on' : '') + '" aria-pressed="' + (h.job === j) + '" data-act="conseil-set" data-i="' + i + '" data-j="' + j + '"><span>' + CJE[j] + '</span>' + J[j].t + (J[j].spec === h.k ? '<i>⭐</i>' : '') + '</button>').join('') + '<button type="button" class="' + (!h.job ? 'on' : '') + '" aria-pressed="' + !h.job + '" data-act="conseil-set" data-i="' + i + '" data-j=""><span>😴</span>Repos</button></div></div>').join('');
}
function openConseil() { modal('Le Conseil des quatre peuples', ecW(conseilHtml()), true); }
function openFamily() {
  if (!isY()) { modal('La famille', ecW(harmonyHtml() + familyHtml() + ecBtn('kitchen', '🍲 Cuisiner', { pri: 1 }) + '<p class="gm-f">Camille et Léa sortent dans la cour de 10 h à 11 h et de 16 h à 17 h.</p>')); return; }
  const n = (S.conseil || []).length;
  modal('Les peuples', ecW(harmonyHtml() + ecBtn('kitchen', '🍲 Cuisiner pour eux', { pri: 1 }) + familyHtml() + (S.arcV ? gmRow('data-act="conseil-open"', '👥', 'Le Conseil', n ? String(n) : '', '<small>' + (n ? 'Donne un travail à chacun' : 'Encore vide') + '</small>') : '')));
}

/* ----- poser une guilde, une haie, une plante ----- */
const SPADE_E = [['🌳🌸🌿🌿🌿', '5 plantes · 10 m²', ''], ['🌳🌸🍇🌿🌿🌿🍀🍀', '8 plantes · 16 m²', '👍 Idéale pour commencer'], ['🌳🌸🌸🍇🌿🌿🌿🌿🌿🍀🍀🍀', '12 plantes · 22 m²', ''], ['🌸🌸🌸🌸🌸🌸', '6 arbustes en ligne', '🛡️ Protège et relie tes guildes · ❄️ novembre à mars'], ['🌱', '1 plante · 11 m²', '🐌 Pousse plus lentement']];
function openSpade() {
  modal('Que veux-tu planter ?', ecW(ecDuo(SPADE.map((o, k) => '<button type="button" class="spadeopt ec-s" data-act="spade-pick" data-k="' + k + '"><b>' + o.nm + '</b><span class="ec-e" aria-hidden="true">' + SPADE_E[k][0] + '</span><span>' + SPADE_E[k][1] + (SPADE_E[k][2] ? '<br>' + SPADE_E[k][2] : '') + '</span></button>')) + ecD('<p class="gm-say">' + Object.keys(STRE).map(s => STRE[s] + ' ' + s).join(' · ') + '</p>', '👀 Que veulent dire les images ?')));
}
const AMT = x => x === 'Paillée' ? ['🍂', 'Paillée'] : x === 'Compost' ? ['♻️', 'Compost'] : /^Oya/.test(x) ? ['🏺', x] : /^Nichoir/.test(x) ? ['🐦', 'Nichoir'] : ['🎁', x];
const offW = (m, p) => /saison/.test(m) ? '📅 ' + G.monthRange(p.semis) : /annuelles/.test(m) ? 'Pas une annuelle' : /emplacement libre|occupée|accueille/.test(m) ? 'Plus de place' : /débloquée/.test(m) ? '🔒 Plus tard' : 'Pas ici';
function openSpot(id) {
  if (VIS) return;
  const sp = (S.spots || []).find(o => o.id === id); if (!sp) return;
  const sl = G.slotsOf(sp), prLb = pr => !pr ? [sp.b ? '🥕' : '🌱', sp.b ? 'annuelle' : 'plante'] : pr.includes('Arbuste') && pr.length >= 3 ? ['🌸', 'arbuste'] : pr.length >= 3 ? ['🌿', 'petite plante'] : [pr.map(x => STRE[x]).join(''), pr.map(x => x === 'Grimpante' ? 'liane' : x.toLowerCase()).join(' ou ')];
  const inQ = i => (S.pq || []).find(q => q.i === i), free = sp.cells.filter(i => !S.grid[i] && !inQ(i)), filled = sp.cells.filter(i => S.grid[i] && !S.grid[i].treille && P[S.grid[i].pid]), hasAny = sp.cells.some(i => S.grid[i] || inQ(i));
  const need = new Set(), mc = {}; sp.cells.forEach((i, k) => { if (free.includes(i)) { (sl[k][2] || []).forEach(s => need.add(s)); const [e, t] = prLb(sl[k][2]); (mc[t] = mc[t] || [e, 0])[1]++; } });
  const fx = G.spotFx(S, sp.cells[0]), pc = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + ' %';
  let h = ecBar(sp.t === 'hedge' ? '🌸' : sp.t === 'single' ? '🌱' : '🌳', filled.length, sp.cells.length) + ecC([['🚀', 'Pousse ' + pc(fx.g - 1), fx.g < 1 ? 'low' : ''], ['🛡️', 'Résiste ' + pc(fx.r), fx.r < 0 ? 'low' : ''], sp.t === 'guild' ? (fx.hb ? ['🌸', 'Haie à côté'] : ['🌸', 'Pas de haie', 'low']) : null, sp.t === 'hedge' && sp.hs === 0 ? ['❄️', 'Plantée hors saison', 'low'] : null]);
  if (sp.t === 'hedge' && !sp.b) { const nt = G.corridorNet(S), nd = nt.nodes.find(o => o.id === sp.id && o.on); h += '<p class="ec-n">' + (nd && nt.g ? '🟢 <b>La ligne verte</b> : cette haie est reliée à une guilde. Les animaux suivent ce chemin jusqu’à la forêt.' : '🟢 Au bord d’une guilde complète, une haie la protège et trace un chemin vert pour les animaux.') + '</p>'; }
  if (free.length) {
    const ids = Object.keys(S.cards || {}).map(Number).filter(x => P[x] && S.cards[x] > 0), ck = {};
    ids.forEach(id => { const ci = spotPickSlot(sp, P[id]); ck[id] = ci === undefined ? { ok: false, msg: 'Pas d’emplacement libre pour cette strate (' + P[id].strate.toLowerCase() + ').' } : G.plantCheck(S, ci, id); });
    ids.sort((a, b) => (ck[b].ok - ck[a].ok) || (need.has(P[b].strate) - need.has(P[a].strate)) || P[a].name.localeCompare(P[b].name));
    h += '<div class="gm-main"><span class="gm-k">Il manque</span>' + ecC(Object.keys(mc).map(t => [mc[t][0], (mc[t][1] > 1 ? mc[t][1] + ' ' : '') + t.replace(/ ou /, mc[t][1] > 1 ? 's ou ' : ' ou ') + (mc[t][1] > 1 ? 's' : '')])) + '</div>';
    h += ids.length ? ecH(ids.some(x => ck[x].ok) ? 'Touche une carte pour la planter' : 'Tes plantes en réserve') + '<div class="gcards">' + ids.map(id => '<div class="cpick' + (ck[id].ok ? '' : ' off') + (need.has(P[id].strate) ? ' want' : '') + '" title="' + (ck[id].ok ? '' : ck[id].msg.replace(/"/g, '')) + '" role="button" tabindex="0" data-act="spot-plant" data-pid="' + id + '" data-sp="' + sp.id + '">' + cardHtml(P[id], { count: S.cards[id] }) + (ck[id].ok ? '' : '<p class="ec-n no">' + offW(ck[id].msg, P[id]) + '</p>') + '</div>').join('') + '</div>' : ecV('🎒', 'Aucune plante en réserve', S.nurs ? 'Fais pousser une graine à la nursery.' : 'Ouvre un booster.') + (S.nurs ? ecBtn('serre-open', '🌱 Ouvrir la nursery', { pri: 1 }) : '');
  }
  const qd = sp.cells.map(inQ).filter(Boolean), mb = sp.cells.filter(i => S.grid[i] && S.grid[i].treille);
  if (filled.length || qd.length || mb.length) h += ecH('Déjà en terre') + '<div class="nu-l">' + filled.map(i => { const c = S.grid[i], ph = G.phase(c), pr = Math.round(ph.prog * 100); return nuCard(P[c.pid], { ok: c.ready, bar: c.ready ? 100 : ph.stage === 'graine' ? 2 : pr, left: c.ready ? '🧺 Prête' : ph.stage === 'graine' ? 'Graine' : pr >= 100 ? '🌿 Adulte' : pr + ' %', path: ecC([['💧', Math.round(c.water) + ' %', c.water < 40 ? 'low' : '']].concat(amenTags(c).map(AMT))) }); }).join('') + qd.map(q => nuCard(P[q.pid], { off: 1, why: '⏳ Plantation en cours' })).join('') + mb.map(i => '<div class="nu-c"><b>🎁 ' + ((FURN_INFO[S.grid[i].furn || 'treille'] || {}).n || 'Meuble') + '</b></div>').join('') + '</div>';
  h += ecD('<ul class="ec-l"><li><span>💧</span>Arrosée aujourd’hui, une plante pousse 25 % plus vite cette nuit.</li>' + (sp.t === 'guild' ? '<li><span>🌳</span>Plus la guilde est complète et variée, plus elle est forte.</li><li><span>🌸</span>Une haie au bord la protège du vent et du gel, et la relie aux autres.</li>' : sp.t === 'single' ? '<li><span>🌳</span>Dans une guilde, elle pousserait mieux sur moins de place.</li>' : sp.b ? '' : '<li><span>🌍</span>Avec 4 arbustes sur 6, elle relie tes guildes vers la prochaine forêt.</li>') + '</ul>');
  h += '<div class="ec-b">' + (sp.t === 'hedge' ? ecBtn('hedge-orient', '🔄 Tourner', { x: ' data-sp="' + sp.id + '"' }) : '') + (ui.spotDel === sp.id ? '<b>Sûr ?' + (hasAny ? ' Tu perds ses plantes.' : '') + '</b><button type="button" class="btn sm danger" data-act="spot-del" data-sp="' + sp.id + '">Oui, supprimer</button><button type="button" class="btn sm" data-act="spot-del-ask" data-sp="0">Non</button>' : '<button type="button" class="btn sm" data-act="spot-del-ask" data-sp="' + sp.id + '">🗑️ Supprimer</button>') + '</div>';
  modal(spadeName(sp), ecW(h), true);
}
function openAmenager() {
  syncDims(); const c = G.canExpand(S), L = G.FURN.concat(['canard']).filter(k => (S.mats[k] || 0) > 0);
  let h = '<div class="gm-main"><span class="gm-k">Ton terrain : ' + COLS + ' × ' + ROWS + '</span>' + (c.done ? '<b>✅ Taille maximale</b>' : '<div class="gm-h"><span class="gm-e">📐</span><b>Agrandir à ' + c.to[0] + ' × ' + c.to[1] + '</b></div>' + ecBar('🌱', c.plant[0], c.plant[1], c.plant[0] + ' / ' + c.plant[1] + ' plantées') + ecBar('🌿', c.species[0], c.species[1], c.species[0] + ' / ' + c.species[1] + ' espèces') + ecBtn('expand', 'Agrandir', { pri: 1, off: !c.ok })) + '</div>';
  h += ecH('À poser au jardin') + (L.length ? '<div class="bo-l">' + L.map(k => '<div class="bo-c"><div class="bo-t"><svg viewBox="0 0 80 80" aria-hidden="true">' + MATS[k].svg + '</svg><div><b>' + FURN_INFO[k].n + (S.mats[k] > 1 ? ' <em>×' + S.mats[k] + '</em>' : '') + '</b><small>' + (BO_TXT[k] || '') + '</small></div></div><button type="button" class="btn sm primary bo-b" data-act="use-furn" data-k="' + k + '">Poser</button></div>').join('') + '</div>' : ecV('🎁', 'Rien en réserve', 'Mares, abris et bancs viennent du Comptoir et des missions.')) + ecBtn('shop', '🛒 ' + (isY() ? 'Aller au Comptoir' : 'Aller à la boutique'));
  modal('Aménager le jardin', ecW(h), true);
}

/* ----- le personnage : « Moi » et « Actions » ----- */
function ficheY() {
  const X = G.xpInfo(S), tr = S.trad || {}, v = G.voieInfo(S), mc = meteoCfg();
  return '<div class="ec-p">' + (portraitImg('gardener', 118) || gardenerPortrait()) + '<div><b>' + esc(v ? v.t : gTitle(X.lvl)) + '</b>' + ecBar('⭐', Math.round(X.into), Math.round(X.need), 'Niv. ' + X.lvl) + '</div></div>'
    + gmRow('data-act="skills"', '⭐', 'Mes compétences', X.pts ? '+' + X.pts : '', X.pts ? '<small>' + pl(X.pts, 'point') + ' à dépenser</small>' : '') + voieHtml()
    + ecH('Peuples rencontrés') + '<div class="ec-f">' + G.TRAD_KEYS.map(k => '<button type="button" class="' + (tr[k] > 0 ? 'on' : 'z') + '" data-act="tribe-info" data-p="' + k + '">' + PEUE[k] + ' ' + esc(G.TRADS[k].n.split(' ')[0]) + (tr[k] > 0 ? ' ✓' : '') + '</button>').join('') + '</div>'
    + gmRow('data-act="meteo-ask"', '🌦️', 'Météo de chez toi', mc && !mc.off ? 'Oui' : 'Non');
}
function voieHtml() { const v = G.voieInfo(S); if (!v) return ''; return ecH('Mes talents') + '<ul class="ec-l">' + v.list.map(x => '<li' + (x.on ? '' : ' class="z"') + '><span>' + (x.on ? '✨' : '🔒') + '</span><div><b>' + esc(x.t) + '</b><small>' + (x.on ? esc(x.d) : 'Au niveau ' + x.lv) + '</small></div></li>').join('') + '</ul>'; }
const GJ_E = { water: '💧', harv: '🧺', mulch: '🍂', heal: '💚', prune: '✂️', trogne: '✂️', mow: '🌾', lawn: '🌾', fleurs: '💐', honey: '🍯', scare: '👋', cook: '🍲', 'act-sauvages': '🌿', 'act-champignons': '🍄', 'act-bois': '🪓', 'act-glanage': '🌰', 'act-feeder': '🐦', 'act-bouquet': '💐' };
const gjE = k => GJ_E[k] || GJ_E[String(k).split('-')[0]] || '🌿';
function openGardener(tab) {
  if (tab) ui.gjTab = tab; const t = isY() ? ui.gjTab || 'moi' : 'act', X = G.xpInfo(S), MC = G.missionCatalog(S), allT = G.buildTasks(S).all, busy = window.__gBusy && window.__gBusy();
  const GK = /^(water|harv|mulch|heal|prune|trogne|mow|lawn|fleurs|honey|scare|cook|act-(sauvages|champignons|bois|glanage|feeder|bouquet))$/, GL = MC.list.filter(x => GK.test(x.key)), okL = GL.filter(x => x.ok), koL = GL.filter(x => !x.ok);
  let h = isY() ? ecTabs('gj-tab', t, [['moi', '🙂', 'Moi', X.pts || ''], ['act', '🧺', 'Actions', okL.length || '']]) : '';
  if (t === 'moi') h += ficheY();
  else {
    const m = G.dateOf(S.day).m, sow = Object.keys(S.cards).map(Number).filter(pid => P[pid] && G.plantSeason(S, P[pid], m) && G.unlocked(S).has(P[pid].strate)).slice(0, 8);
    if (!isY()) h += '<div class="ec-p">' + (portraitImg('gardener', 72) || gardenerPortrait()) + '<div><b>Ton jardinier</b><small>Niveau ' + X.lvl + '</small></div></div>';
    h += gjRunBox(busy) + ecH('Au jardin maintenant') + (okL.length ? okL.map(x => allT.filter(q => x.ids.includes(q.id)).map(q => {
      const pd = pendTrip(q.id), qi = busy && gEtas().find(e => e.id === q.id), cur = !!(qi && qi.cur) || (busy && GJ.cur && GJ.cur.id === q.id && !qi && !pd);
      if (cur) return '<div class="ec-r gj-pend">' + gjHg() + '<span class="gm-t"><b>' + q.label + '</b>' + gjClock() + '</span></div>';
      if (qi) return '<div class="ec-r gj-pend">' + gjHg() + '<span class="gm-t"><b>' + q.label + '</b></span><em><b data-gjeta="' + q.id + '">' + Math.ceil(qi.eta) + '</b> s</em></div>';
      return '<button type="button" class="gm-l' + (pd ? ' gj-pend' : '') + '" data-act="gj-task" data-id="' + q.id + '"><span class="gm-e">' + gjE(x.key) + '</span><span class="gm-t"><b>' + q.label + '</b></span>' + (pd ? '<em>En route</em>' : '') + '<span class="gm-a" aria-hidden="true">›</span></button>'; }).join('')).join('') : ecV('✅', 'Tout est fait', 'Ton jardin va bien.'));
    h += ecH('Planter et aménager') + ecG([ecT('gj-spade', '🌳', 'Guilde ou haie', '', { pri: 1 }), ecT('gj-amen', '🏡', 'Mobilier', G.canExpand(S).ok ? '📐' : ''), ecT('serre-open', '🌱', isY() ? 'Nursery' : 'Serre')]);
    if (sow.length) h += ecH('De saison') + '<div class="ec-f">' + sow.map(pid => '<button type="button" data-act="gj-plant" data-pid="' + pid + '">' + STRE[P[pid].strate] + ' ' + esc(P[pid].name) + (S.cards[pid] > 1 ? ' ×' + S.cards[pid] : '') + '</button>').join('') + '</div>';
    const formed = S.trees.filter(q => q.formed).length; h += ecH('Bois') + ecC([['🪓', ecN(S.wood || 0) + ((S.wood || 0) >= 2 ? ' bûches' : ' bûche')], ['🌳', formed + ' / ' + G.TREE_N + ' trognes']]);
    if (koL.length) h += ecD('<ul class="ec-l">' + koL.map(x => '<li class="z"><span>' + gjE(x.key) + '</span><div><b>' + x.label + (x.done ? ' ✓' : '') + '</b><small>' + (x.done ? 'Fait aujourd’hui' : x.cond) + '</small></div></li>').join('') + '</ul>', '⏳ Pas pour le moment : ' + koL.length);
  }
  modal(isY() ? pName() : 'Ton jardinier', '<div class="gj">' + ecW(h) + '</div>'); if (t === 'act') gjTick();
}
/* compétences : une ligne chacune, on touche pour ouvrir */
const SK_TXT = { plantation: 'Planter plus vite', tonte: 'Plus de paillage', trogne: 'Bois et paillage', bouture: 'Multiplier ses plantes', greffe: 'Plus de fruits', fabrication: 'Purins, nichoirs, cuves', sechage: 'Herbes et fruits secs', transformation: 'Confitures et bocaux', cuisine: 'Des repas plus joyeux', observation: 'Plus d’animaux en photo', herboristerie: 'Fleurs et tisanes' };
const SK_ADV = { botaniste: 'Tes plantes poussent plus vite', resilient: 'Tes plantes résistent mieux', naturaliste: 'Tes gains augmentent de moitié', autonome: 'La récolte se garde plus longtemps' };
function openSkills() {
  const L = G.skillList(S), X = G.xpInfo(S), o = ui.skSel, dots = (a, b) => '<span class="ec-dots" aria-label="Niveau ' + a + ' sur ' + b + '">' + '●'.repeat(a) + '<i>' + '●'.repeat(b - a) + '</i></span>';
  let h = '<div class="gm-main"><span class="gm-k">Niveau ' + X.lvl + '</span>' + ecBar('⭐', Math.round(X.into), Math.round(X.need), Math.round(X.into) + ' / ' + Math.round(X.need)) + '<b>' + (X.pts ? '🎁 ' + pl(X.pts, 'point') + ' à dépenser' : 'Prochain point au niveau ' + (X.lvl + 1)) + '</b></div>';
  const row = (k, svg, n, sub, right, lock, body, can) => '<div class="ec-sk' + (o === k ? ' on' : '') + (lock && !can ? ' z' : '') + (can ? ' can' : '') + '"><button type="button" class="gm-l" data-act="skill-sel" data-k="' + k + '" aria-expanded="' + (o === k) + '"><svg viewBox="0 0 80 80" aria-hidden="true">' + svg + '</svg><span class="gm-t"><b>' + n + '</b>' + sub + '</span>' + right + '</button>' + (o === k ? '<div class="ec-x">' + body + '</div>' : '') + '</div>';
  const one = k => {
    const s = L.find(x => x.k === k); if (!s) return ''; const st = s.st, A = [], go = (act, l, x) => A.push(ecBtn(act, l, { x: x || '' }));
    if (!s.locked) {
      if (k === 'trogne') go('skill-trogne', '✂️ Tailler'); if (k === 'bouture') go('skill-mode', '✂️ Bouturer', ' data-k="bouture"'); if (k === 'greffe') go('skill-mode', '🌳 Greffer', ' data-k="greffe"');
      if ((k === 'sechage' || k === 'transformation') && (S.atelier || S.yali)) go('atelier', '🍓 Conserver'); if (k === 'fabrication') go('fab-open', '🔨 Fabriquer'); if (k === 'plantation') go('gj-spade', '🌱 Planter'); if (k === 'tonte') go('close', '🌾 Aller tondre'); if (k === 'observation') go('cam', '📷 Photographier'); if (k === 'cuisine') go('kitchen', '🍲 Cuisiner');
    }
    const b = (s.locked ? '<p class="gm-say">' + s.d[0] + '</p>' : '<p class="gm-say"><b>Aujourd’hui :</b> ' + s.d[s.lv - 1] + '</p>' + (st.max ? '' : '<p class="gm-say"><b>Ensuite :</b> ' + s.d[s.lv] + '</p>')) + (!st.max && !s.locked && st.need ? ecBar('💪', Math.min(s.use, st.need), st.need) + '<small class="ec-w">' + s.how + '</small>' : '')
      + '<div class="gm-n">' + A.join('') + (st.max ? '' : ecBtn('skill-up', st.can ? (s.locked ? 'Débloquer · 1 point' : 'Améliorer · 1 point') : s.locked && s.req > (S.maxPlantings || 0) ? '🔒 Après ' + s.req + ' plantations' : st.need && s.use < st.need ? '🔒 Encore de la pratique' : '🔒 Il faut 1 point', { pri: 1, off: !st.can, x: ' data-k="' + k + '"' })) + '</div>';
    return row(k, SKILL_ART(k), s.n, '<small>' + SK_TXT[k] + '</small>' + (s.locked ? '' : dots(s.lv, s.max)), '<em>' + (st.can ? '⬆️' : st.max ? '🏅' : s.locked ? '🔒' : '') + '</em>', s.locked, b, st.can);
  };
  const st = k => L.find(x => x.k === k) || {}, can = SK_ORDER.filter(k => st(k).st && st(k).st.can), mine = SK_ORDER.filter(k => !can.includes(k) && st(k).st && !st(k).locked), lk = SK_ORDER.filter(k => !can.includes(k) && st(k).locked), adv = G.advList(S);
  if (can.length) h += ecH('⬆️ À choisir maintenant') + ecDuo(can.map(one));
  if (mine.length) h += ecH('Mes compétences') + ecDuo(mine.map(one));
  if (lk.length) h += ecH('🔒 Plus tard') + ecDuo(lk.map(one));
  h += ecH('🏅 Spécialités') + ecDuo(adv.map(a => row(a.k, '<circle cx="40" cy="40" r="26" fill="#f3e3a8"/><path d="M40 18l6 14 15 2-11 10 3 15-13-8-13 8 3-15-11-10 15-2z" fill="#d9a521"/>', a.n, '<small>' + (SK_ADV[a.k] || a.d) + '</small>', '<em>' + (a.st.have ? '✅' : a.st.can ? '⬆️' : '🔒') + '</em>', !a.st.have && !a.st.can, '<p class="gm-say">' + a.d + '</p>' + (a.st.have ? '<p class="gm-say">✅ Acquise !</p>' : '<ul class="ec-l">' + a.st.reqs.map(r => '<li><span>' + (r.ok ? '✅' : '▫️') + '</span>' + r.n + ' niveau ' + r.need + '</li>').join('') + '<li><span>' + (a.st.prog >= a.prac.n ? '✅' : '▫️') + '</span>' + Math.min(a.st.prog, a.prac.n) + ' / ' + a.prac.n + ' ' + a.prac.t + '</li></ul>' + ecBtn('adv-up', a.st.can ? 'Débloquer · ' + a.cost + ' points' : a.st.why, { pri: 1, off: !a.st.can, x: ' data-k="' + a.k + '"' })), a.st.can)));
  modal(!isY() ? 'Mon jardinier' : 'Compétences', ecW(h), true);
}

/* ----- menu, scores, saisons, faune ----- */
function openMenu() {
  modal('Menu', ecW(ecG([ecT('herbier', '📗', 'Herbier'), ecT('album', '🦋', 'Animaux'), ecT('journal', '📔', 'Carnet'), ecT('fab-open', '🔨', 'Fabriquer'), ecT('famille', '👥', isY() ? 'Peuples' : 'Famille'), ecT('scores', '🏆', 'Scores'), isY() ? '' : ecT('mglist', '🎮', 'Mini-jeux'), LIVE ? '' : ecT('time', '⏰', 'Temps')])
    + ecH('Réglages') + ecG([ecT('compte', '👤', CLOUD.sess ? 'Mon compte' : 'Compte'), ecT('gardens', '💾', 'Mes parties'), ecT('son', SON.on() ? '🔊' : '🔇', SON.on() ? 'Son activé' : 'Son coupé'), ecT('tuto-restart', '🎓', 'Tutoriel'), ecT('avis', '💬', 'Mon avis'), ecT('g-reset', '🔄', 'Recommencer')]) + '<p class="note-p" style="text-align:center"><a href="confidentialite.html">🔒 Confidentialité</a></p>'
    + ecD('<div class="gauges" style="flex-wrap:wrap">' + $('gauges').innerHTML + '</div>', '🌡️ État du jardin')));
}
function openScores() {
  const sc = G.scores(S), r = (e, n, v, d) => '<div class="ec-r"><span class="gm-e">' + e + '</span><span class="gm-t"><b>' + n + '</b>' + gmBar(v, 100) + '<small>' + d + '</small></span><em>' + v + '</em></div>';
  modal('Mon jardin ★ ' + sc.total + ' / 100', ecW(r('🦋', 'Biodiversité', sc.bio, Object.keys(S.fauna || {}).length + ' / ' + G.FAUNA.length + ' animaux, espèces, abris') + r('🧺', 'Récolte', sc.rec, 'Tes 30 derniers jours') + r('🌸', 'Beauté', sc.esth, 'Fleurs, mobilier, bonheur')) + pubBlock(), true);
}
function openSeasons() {
  const si = seasonInfo(), E = { 'Printemps': ['🌸', 'Semer, planter, pailler'], 'Été': ['☀️', 'Arroser, récolter, tondre'], 'Automne': ['🍂', 'Planter arbres et arbustes'], 'Hiver': ['❄️', 'Tailler, couper du bois'] };
  let day = si.end + 1, nx = si.next, rows = [];
  for (let k = 0; k < 3; k++) { let e = day; while (e - day < 140 && SEASON(G.dateOf(e + 1).m) === nx) e++; rows.push([nx, day - S.day]); day = e + 1; nx = SEASON(G.dateOf(day).m); }
  modal('Les saisons', ecW('<div class="gm-main"><span class="gm-k">En ce moment</span><div class="gm-h"><span class="gm-e">' + E[si.cur][0] + '</span><b>' + si.cur + '</b></div>' + ecBar('📅', S.day - si.start + 1, si.end - si.start + 1, 'encore ' + si.left + ' j') + '<p class="gm-say">' + E[si.cur][1] + '</p></div>' + ecH('Ensuite') + rows.map(([n, d]) => '<div class="ec-r"><span class="gm-e">' + E[n][0] + '</span><span class="gm-t"><b>' + n + '</b><small>' + E[n][1] + '</small></span><em>' + d + ' j</em></div>').join('')));
}
function openMacros() {
  const M = G.macroStats(S), T = { p: ['💪', 'Haricots, pois, œufs'], l: ['🌰', 'Noix, noisettes, amandes'], g: ['🍎', 'Fruits, légumes, miel'] };
  modal('Bien manger', ecW('<p class="gm-say">Tes récoltes de la semaine :</p>' + ['p', 'l', 'g'].map(k => '<div class="ec-r"><span class="gm-e">' + T[k][0] + '</span><span class="gm-t"><b>' + M[k].n + '</b>' + gmBar(M[k].pct, 100) + '<small>' + T[k][1] + '</small></span><em>' + M[k].pct + ' %</em></div>').join('') + '<p class="gm-f">Un plat qui mélange les trois rend tout le monde heureux.</p>' + ecBtn('kitchen', '🍲 Cuisiner', { pri: 1 })));
}
function openFauna() {
  const f = G.faunaOf(S), n = Object.keys(f).length, plein = n >= G.FOREST_MAXFAUNA;
  modal('Accueillir des animaux', ecW(ecC([['🏠', n + ' / ' + G.FOREST_MAXFAUNA + ' accueillis'], ['🌰', pl(S.feves || 0, 'ginkgo')]]) + Object.keys(G.ANI).map(k => { const a = G.ANI[k], inn = f[k] !== undefined, ok = !a.need || a.need(S), cher = (S.feves || 0) < a.cost; return '<div class="ec-r"><span class="gm-t"><b>' + a.n + '</b><small>' + esc(inn ? a.fact : a.why) + '</small></span>' + (inn ? ecBtn('fauna-watch', '👀 Observer', { x: ' data-k="' + k + '"' }) : ecBtn('fauna-welcome', plein ? 'Complet' : !ok ? '🔒' : a.cost + ' 🌰', { pri: 1, off: !ok || plein || cher, x: ' data-k="' + k + '" aria-label="Accueillir, ' + a.cost + ' ginkgos"' })) + '</div>'; }).join('')));
}
function openCompost() {
  const c = G.compostInfo(S), pc = Math.min(100, Math.round(c.pts / c.kg * 100));
  modal('Composteur', ecW('<div class="gm-main"><span class="gm-k">Prochain compost</span>' + ecBar('♻️', pc, 100, pc + ' %') + ecC([['🥕', fmt(c.waste, 1) + ' kg de restes'], ['🏅', c.made + ' déjà faits'], c.ducks ? ['🦆', pl(c.ducks, 'canard')] : null]) + '</div><p class="gm-say">Il se remplit tout seul quand tu récoltes et cuisines.</p>'));
}
function openPoulailler() {
  const c = G.henInfo(S), m = G.dateOf(S.day).m;
  modal('Poulailler', ecW('<div class="gm-main"><span class="gm-k">Œufs au garde-manger</span>' + ecBar('🥚', c.eggs, c.cap) + ecC([[m >= 3 && m <= 8 ? '☀️' : '❄️', m >= 3 && m <= 8 ? 'Elles pondent bien' : m === 2 || m === 9 ? 'Elles pondent moins' : 'Elles pondent très peu'], ['🐌', 'Moins de limaces']]) + '</div>' + ecG([ecT('kitchen', '🍲', 'Cuisiner', '', { pri: 1 }), ecT('coop-move', '🔄', 'Déplacer')]) + ecD('<p class="gm-say">Les poules mangent les restes du composteur. Sans restes, elles pondent deux fois moins.</p>')));
}
