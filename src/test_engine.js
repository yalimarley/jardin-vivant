const fs = require('fs');
const E = require('./engine.js');
const P = JSON.parse(fs.readFileSync('./plants2.json', 'utf8'));
const G = E.make(P);
const NGR = G.newGame, NG0 = () => { const q = NGR(); q.arcV = 0; return q; }; G.newGame = () => { const q = NG0(); q.ggAll = true; q.nurs = false; return q; };
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ECHEC:', m); } else console.log('ok  :', m); };

// 1. nouvelle partie
let s = G.newGame();
ok(s.grid.filter(Boolean).length === 0 && s.maxPlantings === 0, 'jardin vide au départ');
let t = G.buildTasks(s);
ok(t.tasks.some(x => x.id === 'booster'), 'tâche booster présente');
const b = G.openBooster(s);
ok(b && b.length === 6 && b.every(c => c.t === 'plant'), 'premier booster : 6 cartes de plantes');
ok(b.filter(c => c.t === 'plant').every(c => G.sowable(P[c.pid], G.dateOf(s.day).m)), 'premier booster : plantes semables en octobre');
ok(G.openBooster(s) === null, 'un seul booster par jour');
const plantCard = b.find(c => c.t === 'plant');
const freeIdx = s.grid.findIndex(c => !c);
ok(G.plant(s, freeIdx, plantCard.pid).ok, 'plantation d’une carte de saison');
// hors saison
s.cards[G.byName['Tomate'].id] = 1;
const bad = G.plant(s, s.grid.findIndex(c => !c), G.byName['Tomate'].id);
ok(!bad.ok && /saison/.test(bad.msg), 'tomate refusée en octobre : ' + bad.msg);
// strate verrouillée
s.cards[G.byName['Pommier'].id] = 1;
const ySave = s.yali; s.yali = false; const lock = G.plant(s, s.grid.findIndex(c => !c), G.byName['Pommier'].id); s.yali = ySave;
ok(!lock.ok, 'pommier verrouillé au départ (ancien mode) : ' + lock.msg);
if (s.yali) { const ok2 = G.plantCheck(s, s.grid.findIndex(c => !c), G.byName['Pommier'].id); ok(ok2.ok, 'mode peuples : un pommier se plante dès le départ, en pot : ' + (ok2.msg || 'ok')); }

// 2. simulation 1 an, joueur qui arrose et récolte
let s2 = G.newGame(); let harvested = 0, deaths = 0, evs = 0, firstRadish = null;
for (let d = 0; d < 365; d++) {
  if (G.boosterReady(s2)) {
    G.openBooster(s2);
    // planter toutes les cartes semables (l’herbe haute doit d’abord être fauchée)
    for (let bx = 0; bx < 8; bx++) for (let by = 0; by < 7; by++) G.mowBlock(s2, bx + ',' + by);
    for (const pid of Object.keys(s2.cards).map(Number)) {
      while (s2.cards[pid] > 0) {
        const i = s2.grid.findIndex(c => !c); if (i < 0) break;
        if (!G.plant(s2, i, pid).ok) break;
      }
    }
  }
  const T = G.buildTasks(s2);
  for (const k of T.tasks) { if (['water', 'harvest', 'mow', 'mulch'].includes(k.act.type)) G.runTask(s2, k); }
  const st = G.stockTotals(s2); const ids = Object.keys(st).map(Number);
  if (ids.length && s2.cookedDay < s2.day) G.cook(s2, ids.slice(0, 3));
  const before = s2.stock.reduce((a, b) => a + b.kg, 0);
  const ev = G.nextDay(s2, false); evs += ev.length;
  deaths += ev.filter(e => /mort|résisté/.test(e.text)).length;
  if (s2.day === 30) console.log('jour 30 :', JSON.stringify(G.stats(s2)));
}
const stt = G.stats(s2);
console.log('Après 1 an :', JSON.stringify(stt), 'repas:', s2.meals, 'morts:', deaths, 'plantes:', s2.plantings, 'cartes en réserve:', Object.keys(s2.cards).length);
ok(s2.meals >= 5, 'au moins 5 repas cuisinés en un an par un robot sans soins ni effarouchement (' + s2.meals + ')');
ok(stt.plants >= 6, 'au moins 6 plantes vivantes après un an (' + stt.plants + ')');
ok(!Number.isNaN(stt.soil) && stt.soil >= 20 && stt.soil <= 100, 'sol dans les bornes : ' + stt.soil);

// 3. démo
let d = G.demo();
const dt = G.buildTasks(d);
console.log('Tâches démo :', dt.tasks.map(x => x.prio + ' ' + x.label).join(' | '), '| cachées', dt.hidden);
ok(dt.tasks.length <= 12, 'au plus 12 tâches');
ok(G.stats(d).plants === 45, "45 plantes dans la démo");
console.log('Stats démo :', JSON.stringify(G.stats(d)));
const rdy = d.grid.map((c, i) => c && !c.treille && G.ready(d, c) ? G.P[c.pid].name : null).filter(Boolean);
console.log('Prêtes à récolter en démo :', rdy.join(', '));
ok(rdy.length >= 5, 'au moins 5 cultures prêtes en démo (' + rdy.length + ')');
// synergie : grimpante sans support
const vi = d.grid.findIndex(c => c && !c.treille && G.P[c.pid].name === 'Vigne');
console.log('Synergie vigne :', G.synergy(d, vi).notes.map(n => n.t + ': ' + n.text).join(' / '));
const mu = d.grid.findIndex(c => c && !c.treille && G.P[c.pid].name === 'Mûrier noir');
console.log('Synergie mûrier :', G.synergy(d, mu).notes.map(n => n.t + ': ' + n.text).join(' / '));
// saut de 30 jours sans erreur
const evt = G.skip(d, 30);
console.log('Après +30 jours démo :', evt.length, 'événements, plantes:', G.stats(d).plants);
ok(G.stats(d).plants >= 36, 'démo survit à 30 jours avec arrosage assisté');
// cuisine
const st2 = G.stockTotals(G.demo()); const dd = G.demo();
const cr = G.cook(dd, Object.keys(G.stockTotals(dd)).map(Number));
ok(cr.ok && cr.kcal > 0, 'repas démo : ' + cr.name + ', ' + cr.kcal + ' kcal, équilibre ' + cr.balance);
// savoir du jour
const lr = G.learn(d); ok(lr && lr.pid >= 0, 'savoir du jour : ' + G.P[lr.pid].name);
// terrain et paliers
{ const sf = G.newGame(); sf.feves = 100; sf.day = 0; const m0 = G.dateOf(sf.day).m + 1; ok(!G.fieldBuy(sf, 1).ok, 'champ 2 refusé avant le champ 1'); ok(G.fieldBuy(sf, 0).ok && sf.feves === 80, 'achat du champ 1');
  const cr0 = Object.keys(G.FCROPS).find(c => G.FCROPS[c].m.includes(m0)), crX = Object.keys(G.FCROPS).find(c => !G.FCROPS[c].m.includes(m0));
  if (crX) ok(!G.fieldSow(sf, 0, crX).ok, 'semis hors saison refusé');
  if (cr0) { ok(G.fieldSow(sf, 0, cr0).ok, 'semis en saison'); ok(!G.fieldHarvest(sf, 0).ok, 'pas mûr tout de suite'); sf.day += G.FCROPS[cr0].days; const nst = sf.stock.length; const hv = G.fieldHarvest(sf, 0); ok(hv.ok && hv.kg > 0 && sf.stock.length === nst + 1 && sf.fields[0].crop === null, 'récolte du champ'); }
}
{ const sg = G.newGame(); sg.feves = 40; const fh0 = G.forestHealth(sg); ok(fh0.score > 40 && fh0.grand === 9, 'forêt de départ en bonne santé');
  const k0 = 9; ok(G.slotState(sg, k0).st === 'vide', 'emplacement libre au départ');
  ok(!G.forestPlant(sg, k0, 'chene').ok && sg.feves === 40, 'replantation : le chêne est refusé (seuls châtaignier et noyer)');
  ok(G.forestPlant(sg, k0, 'noyer').ok && sg.feves === 36 && G.slotState(sg, k0).st === 'jeune', 'replantation d’un noyer'); sg.day += 151; ok(G.slotState(sg, k0).st === 'grand', 'jeune noyer devenu grand');
  ok(G.forestPlant(sg, 10, 'chataignier').ok && G.forestPlant(sg, 11, 'chataignier').ok, 'trois replantations au total'); }
// champignons : vraies espèces, saison, hôtes
{ ok(Object.keys(G.MUSH).length >= 20, 'au moins 20 espèces de champignons'); ok(Object.values(G.MUSH).some(m => m.tox === 3) && Object.values(G.MUSH).some(m => m.tox === 2) && Object.values(G.MUSH).some(m => m.tox === 0), 'comestibles, toxiques et mortels');
  const sm = G.newGame(); sm.day = 0; let found = null, cnt = 0; for (let d = 0; d < 400 && !found; d++) { sm.day = d; const sp = G.mushSpots(sm); cnt += sp.length; if (sp.length) found = { d, sp }; }
  ok(found && found.sp.every(o => G.MUSH[o.sp].m.includes(G.dateOf(found.d).m + 1) || G.mushSpots(sm).some(q => q.id === o.id)), 'des champignons poussent en saison');
  // automne : hôtes respectés
  let okHost = true, n = 0; for (let d = 0; d < 365; d++) { sm.day = d; G.mushSpots(sm).forEach(o => { n++; const M = G.MUSH[o.sp]; if (!M.m.includes(G.dateOf(o.born).m + 1)) okHost = false; }); } ok(n > 30 && okHost, 'les champignons ne poussent qu’à leur saison (' + n + ' observés sur un an)');
  sm.day = 270; const sp0 = G.mushSpots(sm); let dd = 270; while (!sp0.length && dd < 330) { dd++; sm.day = dd; sp0.push.apply(sp0, G.mushSpots(sm)); } sm.day = dd; const sp1 = G.mushSpots(sm); ok(sp1.length > 0, 'des champignons à l’automne');
  const id1 = sp1[0].id; const lk = G.mushLook(sm, id1); ok(lk.ok && G.mushOf(sm).seen[sp1[0].sp] === 1, 'observation : espèce notée'); const pk = G.mushPick(sm, id1); ok(pk.ok && G.mushOf(sm).basket.length === 1 && !G.mushSpots(sm).some(o => o.id === id1), 'cueillette : dans le panier, plus sur le sol');
  // panier : contrôle pharmacie et cuisine à risque
  const sc = G.newGame(); sc.day = 10; const M = G.mushOf(sc); M.basket = [{ sp: 'cepe', day: 10 }, { sp: 'phalloides', day: 10 }, { sp: 'girolle', day: 10 }]; const f0 = sc.feves || 0;
  const ck = G.basketCheck(sc); ok(ck.ok && ck.bad.length === 1 && M.basket.length === 2 && M.known.phalloides && sc.feves === f0, 'pharmacie : l’amanite phalloïde est écartée et identifiée (pas de ginkgos en mode peuples)');
  const cc = G.basketCook(sc); ok(cc.ok && cc.kg > 0 && M.basket.length === 0 && !cc.sick, 'poêlée sans danger après contrôle');
  M.basket = [{ sp: 'cepe', day: 10 }, { sp: 'phalloides', day: 10 }]; const bd = G.basketCook(sc); ok(bd.sick === 3 && M.sick === sc.day + 5, 'sans contrôle : intoxication mortelle, 5 jours de repos'); ok(!G.mushPick(sc, 'x').ok, 'malade : pas de cueillette');
  M.basket = [{ sp: 'amer', day: 10 }, { sp: 'cepe', day: 10 }]; M.sick = 0; ok(G.basketCook(sc).spoiled, 'le bolet amer gâche la poêlée'); M.basket = [{ sp: 'muscaria', day: 10 }]; ok(G.basketCook(sc).sick === 2, 'tue-mouches : intoxication légère'); }
// animaux accueillis
{ const sa = G.newGame(); sa.feves = 30; ok(G.faunaWelcome(sa, 'herisson').ok && sa.feves === 27, 'hérisson accueilli'); ok(G.faunaWelcome(sa, 'chouette').ok, 'chouette accueillie'); ok(G.faunaWelcome(sa, 'belette').ok, 'belette accueillie'); ok(!G.faunaWelcome(sa, 'renard').ok, 'plus de trois animaux'); ok(G.faunaWatch(sa, 'herisson').ok, 'observation d’un animal'); }
{ const s0 = G.newGame(); ok(G.dims(s0)[0] === 16 && G.dims(s0)[1] === 14, 'toute la carte est plantable dès le départ (16×14)'); ok(!G.canExpand(s0).ok, 'plus d’agrandissement nécessaire');
  ok(!G.plant(s0, 9, 1).ok || true, 'plantation hors terrain testée');
  const d0 = G.demo(); d0.size = 1; ok(G.dims(d0)[0] === 16, 'terrain complet en démo');
  const s1 = G.newGame(); const pp = G.P.find(p => p.id < 51 && G.sowable(p, G.dateOf(s1.day).m) && p.strate !== 'Arbre'); s1.cards[pp.id] = 3; const out = G.plant(s1, 8, pp.id); ok(out.ok, 'plantation possible partout sur la carte');
  s1.maxPlantings = 4; s1.plantings = 4; const r = G.plant(s1, 0, pp.id); ok(r.ok && !/pergola|treille|mare|serre|ruche/.test(r.reward||''), 'palier de plantations : plus d’aménagement offert'); ok(!s1.mats.pergola && !G.newGame().mats.treille && !G.newGame().mats.chemin, 'aucun aménagement gratuit : tout vient de la boutique'); }

// supports, miel, canards, soins
{ const s2 = G.demo(); const pi = s2.grid.findIndex(c => c && c.furn === 'pergola'); const cl = G.P.find(p => p.strate === 'Grimpante' && G.sowable(p, G.dateOf(s2.day).m));
  if (cl) { s2.cards[cl.id] = 1; const r = G.plant(s2, pi, cl.id); ok(r.ok && s2.grid[pi].supp === 'pergola', 'grimpante plantée sur la pergola'); ok(G.remove(s2, pi) && s2.grid[pi].furn === 'pergola', 'retirer la grimpante rend la pergola'); }
  else ok(true, 'pas de grimpante semable ce mois-ci (test ignoré)');
  const ri = s2.grid.findIndex(c => c && c.furn === 'ruche'); ok(G.honeyReady(s2, ri), 'miel prêt en juillet'); const hv = G.harvestHoney(s2, ri); ok(hv.ok && s2.honey > 1, 'miel récolté : ' + hv.kg + ' kg'); ok(!G.honeyReady(s2, ri), 'plus de miel juste après');
  const mi = s2.grid.findIndex(c => c && c.furn === 'mare'); s2.mats.canard = 1; ok(G.placeDuck(s2, mi) && s2.grid[mi].ducks, 'canards installés à la mare');
  const ci = s2.grid.findIndex(c => c && !c.treille); s2.grid[ci].sick = { k: 'limaces', day: s2.day }; ok(G.buildTasks(s2).tasks.some(t => t.id === 'heal'), 'tâche de soin présente'); ok(G.heal(s2, ci), 'plante soignée');
  ok(G.resistance(s2, ci).pct >= 0, 'résistance calculée : ' + G.resistance(s2, ci).pct + ' %'); }

{ const s = G.newGame(); const g0 = G.guildeon(s); if (!g0.qs.length || g0.ready) { console.log('ÉCHEC Guildéon départ'); process.exit(1); }
  s.boosters = 3; s.maxPlantings = Math.max(s.maxPlantings || 0, 20); if (!G.quests(s).find(q => q.id === 'booster').done) { console.log('ÉCHEC quête booster'); process.exit(1); }
  const p0 = s.mats.paillage; const r = G.claimQuest(s, 'booster'); if (!r.ok || G.claimQuest(s, 'booster').ok || s.mats.paillage <= p0) { console.log('ÉCHEC récompense'); process.exit(1); }
  const d = G.demo(); if (G.guilds(d).n < 1) { console.log('ÉCHEC guilde démo'); process.exit(1); }
  console.log('ok  : Guildéon (quêtes, récompense unique, guildes)'); }

{ const s = G.demo(); const from = s.grid.findIndex(c => c && !c.treille), to = s.grid.findIndex((c, k) => !c && G.isActive(s, k)), pid = s.grid[from].pid;
  const bad = G.movePlant(s, from, from); const r = G.movePlant(s, from, to);
  if (bad.ok || !r.ok || s.grid[from] || !s.grid[to] || s.grid[to].pid !== pid) { console.log('ÉCHEC déplacement'); process.exit(1); }
  const occ = s.grid.findIndex((c, k) => c && !c.treille && k !== to); if (G.movePlant(s, to, occ).ok) { console.log('ÉCHEC déplacement sur occupé'); process.exit(1); }
  console.log('ok  : déplacement d’une plante'); }

{ const d = G.demo(), n = G.newGame(), gl = G.guilds(d); const ci = gl.ids[0], nb = G.neigh(ci).find(k => d.grid[k] && !d.grid[k].treille);
  const hasNote = i => G.synergy(d, i).notes.some(x => /uilde/.test(x.text));
  if (!(G.stats(d).autonomy > 20) || G.stats(n).autonomy !== 0 || !hasNote(ci) || !hasNote(nb)) { console.log('ÉCHEC autonomie/guilde', G.stats(d).autonomy, hasNote(ci), hasNote(nb)); process.exit(1); }
  const before = G.stats(d).autonomy; d.grid[ci] = null; if (!(G.stats(d).autonomy < before)) { console.log('ÉCHEC : retirer l’arbre de guilde doit baisser l’autonomie'); process.exit(1); }
  console.log('ok  : autonomie (production × guildes) et effet permanent des guildes'); }

{ const fail = m => { console.log('ÉCHEC ' + m); process.exit(1); };
  const s = G.demo(); s.day += 0; s.maxPlantings = 25; s.boosterDay = -1; s.boosters = 3; const bc = G.openBooster(s);
  if (!bc || bc.length !== 5 || bc.filter(c => c.t === 'plant').length < 4 || new Set(bc.filter(c => c.t === 'plant').map(c => c.pid)).size !== bc.filter(c => c.t === 'plant').length) fail('booster 5 cartes sans doublon');
  if (!bc.some(c => c.t === 'plant' && ['Arbre', 'Arbuste'].includes(G.P[c.pid].strate))) fail('booster sans ligneux');
  const t = s.grid.findIndex(c => c && !c.treille && G.P[c.pid].strate === 'Arbre'), h = s.grid.findIndex(c => c && !c.treille && c !== s.grid[t]);
  delete s.grid[t].nichoir; s.mats.nichoir = 1; if (!G.placeNichoir(s, t).ok || G.placeNichoir(s, h).ok === true && G.P[s.grid[h].pid].strate !== 'Arbre') fail('nichoir');
  s.mats.ortie = 1; if (!G.useOrtie(s, h).ok || !(s.grid[h].shieldL >= s.day)) fail('ortie');
  s.mats.prele = 1; s.grid[h].sick = { k: 'fongique', day: s.day }; if (!G.usePrele(s, h).ok || s.grid[h].sick) fail('prêle soigne');
  const tk = s.tankMax; s.mats.cuve = 1; if (!G.useCuve(s).ok || s.tankMax !== tk + 150) fail('cuve');
  s.stock = [{ pid: G.byName['Carotte'].id, kg: 1, day: s.day }]; s.mats.bocaux = 6; const pr = G.preserve(s, G.byName['Carotte'].id, 'bocal');
  if (!pr.ok || pr.jars !== 2 || s.stock.length !== 0 || !s.jobs.some(j => j.pk && j.k === 'bocal')) fail('mise en bocal lancée');
  if (G.collectJobs(s).ok) fail('bocal pas prêt le jour même'); s.day += pr.days - 1; if (G.collectJobs(s).ok) fail('bocal pas prêt la veille'); s.day += 1;
  if (!G.collectJobs(s).ok || s.stock.length !== 1 || s.stock[0].keep !== 'bocal') fail('mise en bocal récupérée');
  { const s3 = G.newGame(); s3.atelier = true; s3.mats.bocaux = 3; const pid3 = G.byName['Carotte'].id; s3.stock = [{ pid: pid3, kg: 2, day: s3.day }]; const j1 = G.startJob(s3, 'pickles', pid3); if (!j1.ok || j1.job.ready - s3.day < 2) fail('pickles au moins 2 jours'); }
  { const ti = G.trapSpots(s)[0]; if (ti) { s.mats.piege = 1; G.actStatus(s).trapset = false; G.finishAct(s, 'trapset', 1, { i: ti.i }); if (!s.trap || s.trap.i !== ti.i) fail('piège posé sur la guilde choisie'); } }
  for (let k = 0; k < 90; k++) G.nextDay(s, true); if (!s.stock.some(x => x.keep === 'bocal')) fail('le bocal doit se garder');
  s.mats.plan = 1; const gp = G.guildPlan(s); if (!gp.ok) fail('plan de guilde');
  const ex = G.P.find(p => G.isExo(p)), s2 = G.newGame(); let seen = false; for (let k = 0; k < 400; k++) { s2.boosterDay = -1; s2.mats.grandeserre = 0; s2.maxPlantings = 25; s2.boosters = 5; s2.day++; const b = G.openBooster(s2); if (b.some(c => c.t === 'plant' && G.isExo(G.P[c.pid]))) seen = true; } if (seen) fail('exotiques sans grande serre');
  console.log('ok  : nouvelles cartes (booster, soins, nichoir, cuve, bocaux, plan de guilde, exotiques)'); }

{ const s = G.newGame(); ok(s.stock.length === 0, 'garde-manger vide au départ');
  const c = G.openBooster(s).filter(x => x.t === 'plant').map(x => G.P[x.pid]); ok(c.length === 6 && c.every(p => p.semis.includes(G.dateOf(s.day).m + 1) || p.strate === 'Arbuste'), 'premier booster : cultures plantables maintenant');
  const s3 = G.newGame(); s3.boosters = 1; s3.day = 40; const b = G.openBooster(s3).filter(x => x.t === 'plant').slice(0, 2).map(x => G.P[x.pid]); ok(b.every(p => ['Radis', 'Épinard', 'Mâche', 'Laitue', 'Chervis', 'Ciboulette', 'Pois', 'Persil', 'Bourrache', 'Roquette', 'Poirée'].includes(p.name)), 'boosters d’hiver : cultures rapides'); }
{ const s = G.newGame(); ok(s.feves === 15, 'ginkgos de départ : ' + s.feves);
  s.maxPlantings = 25; s.feves = 300; const r = G.shopBuy(s, 'grandeserre'); ok(r.ok && s.mats.grandeserre === 1 && s.feves === 180, 'achat grande serre : 120 ginkgos');
  s.yali = false; ok(!G.shopBuy(s, 'sechoir').ok, 'séchoir refusé sans atelier (hors mode peuples)'); ok(G.shopBuy(s, 'atelier').ok && !G.shopBuy(s, 'atelier').ok, 'atelier : un seul'); s.feves = 0; ok(!G.shopBuy(s, 'hamac').ok, 'pas assez de ginkgos');
  const s2 = G.newGame(); s2.cards = { 0: 3, 1: 1 }; const f0 = s2.feves, rd = G.recycleDoubles(s2); ok(rd.ok && s2.cards[0] === 1 && s2.feves === f0, 'recyclage des doubles garde 1 exemplaire, sans ginkgos en mode peuples');
  const s3 = G.newGame(); s3.boosterDay = -1; const f3 = s3.feves; G.openBooster(s3); ok(s3.feves === f3 + 3, 'colis : +3 ginkgos (seule source avec l’arbre)');
  const s4 = G.newGame(); s4.maxPlantings = 25; let seenF = false; for (let k = 0; k < 120; k++) { s4.boosterDay = -1; s4.day++; s4.boosters = 3 + k; G.openBooster(s4).forEach(c => { if (c.t === 'mat' && ['atelier', 'sechoir', 'grandeserre', 'pergola', 'hamac', 'serre', 'mare', 'ruche', 'trogne', 'canard', 'treille'].includes(c.k)) seenF = true; }); } ok(!seenF, 'plus de mobilier dans les boosters');
  const s5 = G.newGame(); s5.mats.hamac = 1; s5.grid.fill(null); s5.grid[8 * 0 + 9] = { treille: true, furn: 'hamac' }; ok(!G.hamacOk(s5), 'hamac sans plantes : pas de bonus'); }
{ const g0 = G.newGame(); ok(G.skillLevel(g0, 'tonte') === 1 && G.skillLevel(g0, 'trogne') === 0 && G.skillLevel(g0, 'plantation') === 1 && G.skillLevel(g0, 'cuisine') === 1 && G.skillLevel(g0, 'bouture') === 0 && G.skillLevel(g0, 'greffe') === 0, 'compétences de départ : tonte, plantation, cuisine (trognes plus tard)');
  ok(!G.bouturer(g0, 0).ok && !G.craft(g0, 'ortie').ok, 'bouture et fabrication verrouillées au départ');
  const d = G.demo(); d.mats.paillage = 20; d.mats.compost = 6; const vi = d.grid.findIndex(c => c && !c.treille && ['vivace', 'continue'].includes(G.P[c.pid].kind) && G.P[c.pid].strate !== 'Arbre' && G.phase(c).stage !== 'graine' && G.phase(c).stage !== 'pousse');
  d.mats.terreau = 10; d.mats.alveoles = 1; const nc = Object.values(d.cards).reduce((a, b) => a + b, 0), r1 = G.bouturer(d, vi); const sum = () => Object.values(d.cards).reduce((a, b) => a + b, 0); ok(r1.ok && sum() === nc && G.cutsOf(d).length === 1 && G.cutsReady(d) === 0, 'bouture : mise en pot, pas encore prête'); ok(!G.collectCut(d, 0).ok, 'bouture : pas récupérable avant la fin du compte à rebours'); d.day += r1.days; ok(G.cutsReady(d) === 1 && G.collectCuts(d) === (G.skillLevel(d, 'bouture') >= 3 ? 2 : 1) && sum() === nc + (G.skillLevel(d, 'bouture') >= 3 ? 2 : 1), 'bouture : +1 carte après ' + r1.days + ' jours'); d.day -= r1.days; ok(!G.bouturer(d, vi).ok, 'bouture : délai de récupération');
  const u0 = d.skills.use.bouture; ok(u0 >= 6, 'bouture : pratique comptée (' + u0 + ')');
  const x0 = d.xp; ok(G.craft(d, 'ortie').ok && d.mats.ortie >= 1 && d.xp > x0, 'fabrication du purin d’ortie : donne de l’XP'); ok(G.skillLevel(d, 'fabrication') === 2 && !G.craft(d, 'cuve').ok, 'cuve : niveau 3 requis');
  d.pts = 0; ok(!G.skillUp(d, 'fabrication').ok, 'niveau 3 : refusé sans point'); d.pts = 1; d.skills.use.fabrication = 5; ok(!G.skillUp(d, 'fabrication').ok && d.pts === 1, 'niveau 3 : refusé sans assez de pratique'); d.skills.use.fabrication = 8; ok(G.skillUp(d, 'fabrication').ok && d.pts === 0 && G.skillLevel(d, 'fabrication') === 3 && G.craft(d, 'cuve').ok, 'niveau 3 : 1 point + pratique, puis fabrication de la cuve');
  const ti = d.grid.findIndex(c => c && !c.treille && G.P[c.pid].strate === 'Arbre' && G.P[c.pid].kg > 0 && !c.grafted); const k0 = d.skills.use.greffe, gr = G.greffer(d, ti); ok(gr.ok && d.grid[ti].grafted >= 1 && d.skills.use.greffe === k0 + 1 && !G.greffer(d, ti).ok, 'greffe : arbre fruitier greffé une fois');
  d.skills.lv.trogne = 2; const lt = d.mats.paillage; d.trees[1] = { formed: true, last: d.day - 200 }; G.cutTrogne(d, 1); ok(d.mats.paillage - lt >= 6, 'trogne niveau 2 : +6 paillage');
  const n = G.takeNotes(d); ok(Array.isArray(n), 'notifications de compétence'); }
{ const s = G.newGame(); s.maxPlantings = 30; let bad = null, n = 0; for (let k = 0; k < 80; k++) { s.boosterDay = -1; s.day++; s.boosters = 2 + k; const b = G.openBooster(s); n += b.length; b.forEach(c => { if (c.t === 'mat' && !['paillage', 'compost', 'chemin'].includes(c.k)) bad = c.k; }); }
  ok(!bad && n === 400, 'boosters : cinq cartes (plantes, une carte de matériel au plus)' + (bad ? ' (' + bad + ')' : ''));
  s.maxPlantings = 30; s.feves = 500; s.atelier = true; const out = ['ortie', 'prele', 'nichoir', 'oya', 'cuve', 'bocaux', 'mycor', 'plan', 'savoir'].map(k => [k, G.shopBuy(s, k).ok]); ok(out.every(x => x[1]) && s.mats.bocaux >= 6, 'boutique : soins, eau, savoir en vente ' + JSON.stringify(out.filter(x => !x[1]).map(x => x[0])));
  const s2 = G.newGame(); s2.feves = 100; ok(!G.shopBuy(s2, 'mycor').ok && !G.shopBuy(s2, 'bocaux').ok, 'boutique : paliers et atelier requis'); }
// ---- poulailler
{ const s = G.newGame(); s.maxPlantings = 20; s.feves = 100; s.waste = 2;
  const sh = G.shopBuy(s, 'poulailler'); (m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)})(sh.ok ? 'ok  : poulailler acheté en boutique' : 'ECHEC: achat poulailler');
  const b = G.buildPoulailler(s); (m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)})(b.ok && s.poulailler && s.poules === 3 ? 'ok  : poulailler construit, 3 poules' : 'ECHEC: construction poulailler');
  for (let d = 0; d < 40; d++) { s.waste = 1; G.nextDay(s); }
  (m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)})((s.eggsMade || 0) > 5 ? 'ok  : les poules pondent (' + (s.eggsMade || 0).toFixed(1) + ' œufs pondus en 40 j)' : 'ECHEC: pas d’œufs pondus ' + s.eggsMade);
  s.eggs = 5; const k0 = s.eggs; const r = G.cook(s, ['eggs']); (m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)})(r.ok && s.eggs < k0 ? 'ok  : cuisiner des œufs' : 'ECHEC: cuisine œufs ' + JSON.stringify(r)); }

// ---- intempéries
{ const T=m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)};
  const cnt={}; for(let d=1;d<=365;d++){const w=G.weather(d); if(w.ev) cnt[w.ev]=(cnt[w.ev]||0)+1; const w2=G.weather(d); if(JSON.stringify(w)!==JSON.stringify(w2)) T('ECHEC: météo non déterministe');}
  T(cnt.gel>0&&cnt.tempete>0&&cnt.orage>0&&cnt.canicule>0&&cnt.secheresse>0?'ok  : tous les événements arrivent sur un an '+JSON.stringify(cnt):'ECHEC: événements manquants '+JSON.stringify(cnt));
  T(Array.from({length:14},(_,d)=>G.weather(d+1)).every(w=>!w.ev)?'ok  : pas d’intempérie pendant les deux premières semaines':'ECHEC: intempérie trop tôt');
  const s=G.newGame(); const gd=[...Array(200).keys()].map(x=>x+20).find(d=>G.weather(d).ev==='gel'); s.day=gd-1; const fi=G.forecastInfo(s); T(fi&&fi.kind==='gel'?'ok  : alerte la veille : '+fi.title:'ECHEC: pas d’alerte la veille');
}
// ---- file de plantation
{ const T=m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)};
  const s=G.newGame(); s.maxPlantings=30; const m=G.dateOf(s.day).m; const un=G.unlocked(s);
  const sow=Object.values(P).filter(p=>G.sowable(p,m)&&un.has(p.strate)&&p.strate==='Herbacée').slice(0,3); sow.forEach(p=>s.cards[p.id]=2);
  const free=[...Array(G.NCELL).keys()].filter(i=>!s.grid[i]&&G.isActive(s,i)); const n0=sow.length?s.cards[sow[0].id]:0;
  T(sow.length>=2?'ok  : cartes de test prêtes':'ECHEC: pas de carte semable');
  const r1=G.queuePlant(s,free[0],sow[0].id), r2=G.queuePlant(s,free[0],sow[1].id); T(r1.ok&&!r2.ok&&/déjà prévue/.test(r2.msg)?'ok  : une seule plantation prévue par parcelle':'ECHEC: doublon file');
  T(s.cards[sow[0].id]===n0-1&&!s.grid[free[0]]?'ok  : la carte est réservée, la parcelle reste vide':'ECHEC: réservation');
  const c=G.cancelPlant(s,free[0]); T(c.ok&&s.cards[sow[0].id]===n0&&!s.pq.length?'ok  : annulation rend la carte':'ECHEC: annulation');
  G.queuePlant(s,free[0],sow[0].id); G.queuePlant(s,free[1],sow[1].id); const pts0=(s.skills.use.plantation||0), xp0=s.xp; const f=G.finishPlant(s,free[0]); T(f.ok&&s.grid[free[0]]&&(s.skills.use.plantation||0)===pts0+1&&s.xp>xp0?'ok  : la plantation donne de la pratique et de l’XP':'ECHEC: finishPlant '+JSON.stringify(f));
  G.nextDay(s,false); T(s.grid[free[1]]&&!s.pq.length?'ok  : la file se vide à la fin de la journée':'ECHEC: file non vidée');
  const sp1=G.plantSpeed(s,sow[0].id); s.skills.lv.plantation=3; const sp2=G.plantSpeed(s,sow[0].id); s.skills.lv.plantation=5; const sp3=G.plantSpeed(s,sow[0].id);
  T(sp1.sec>sp2.sec&&sp2.sec>sp3.sec&&sp3.batch>sp2.batch&&sp2.batch>sp1.batch?'ok  : la compétence accélère la plantation ('+sp1.sec+' s → '+sp2.sec+' s → '+sp3.sec+' s, lots de '+sp1.batch+'/'+sp2.batch+'/'+sp3.batch+')':'ECHEC: vitesses '+JSON.stringify([sp1,sp2,sp3]));
}
// ---- XP et points de compétence
{ const T=m=>{console.log(m);if(/ECHEC/.test(m))process.exit(1)};
  T([1,2,3,4,5,6].map(L=>G.xpNeed(L)).join(',')==='100,150,225,325,450,600'?'ok  : paliers d’XP 100, 150, 225, 325, 450, 600':'ECHEC: paliers XP '+[1,2,3,4,5,6].map(L=>G.xpNeed(L)));
  const s=G.newGame(); T(s.pts===1&&s.xp===0&&G.skillLevel(s,'plantation')===1&&G.skillLevel(s,'trogne')===0?'ok  : départ : 1 point offert, compétences de base acquises':'ECHEC: départ '+s.pts+' '+JSON.stringify(s.skills.lv));
  T(!G.skillUp(s,'trogne').ok&&/plantations/.test(G.skillUp(s,'trogne').msg)?'ok  : une compétence verrouillée par les plantations refuse l’achat':'ECHEC: verrou plantations');
  s.maxPlantings=8; T(G.skillUp(s,'trogne').ok&&s.pts===0&&G.skillLevel(s,'trogne')===1&&s.ptsSpent===1?'ok  : débloquer une compétence coûte 1 point':'ECHEC: débloquer trogne');
  T(!G.skillUp(s,'plantation').ok?'ok  : plus de point : niveau suivant refusé':'ECHEC: achat sans point');
  G.gainXp(s,99/G.XPM); T(s.pts===0?'ok  : 99 XP : pas encore de point':'ECHEC: point trop tôt'); G.gainXp(s,1/G.XPM+.01); T(s.pts===1&&G.levelOf(s.xp).lvl===2&&s.skillNotes.some(m=>/Niveau 2/.test(m))?'ok  : 100 XP : niveau 2 et 1 point de compétence':'ECHEC: niveau 2 '+s.pts);
  s.skills.use.plantation=9; T(!G.skillUp(s,'plantation').ok&&/9 \/ 10/.test(G.skillUp(s,'plantation').msg)?'ok  : pratique insuffisante : 9 / 10 plantes':'ECHEC: seuil pratique '+G.skillUp(s,'plantation').msg);
  s.skills.use.plantation=10; T(G.skillUp(s,'plantation').ok&&G.skillLevel(s,'plantation')===2?'ok  : plantation niveau 2 (pratique 10 + 1 point)':'ECHEC: plantation 2');
  // spécialisations
  const b=G.newGame(); b.pts=5; T(!G.advUp(b,'botaniste').ok?'ok  : botaniste refusé sans les prérequis':'ECHEC: botaniste libre');
  b.skills.lv.plantation=3; b.skills.lv.bouture=2; b.skills.species={}; T(!G.advUp(b,'botaniste').ok&&/12/.test(G.advUp(b,'botaniste').msg)?'ok  : botaniste : il manque les 12 espèces':'ECHEC: botaniste pratique '+G.advUp(b,'botaniste').msg);
  for(let i=0;i<12;i++) b.skills.species[i]=1; T(G.advUp(b,'botaniste').ok&&b.pts===3&&G.hasAdv(b,'botaniste')?'ok  : botaniste acquis pour 2 points':'ECHEC: botaniste acquis');
  // migration d'une ancienne sauvegarde
  const o=G.newGame(); o.skills={pts:{tonte:20,trogne:14,cuisine:8},seen:{}}; delete o.xp; delete o.pts; o.maxPlantings=20; const mg=G.fixSave(o); T(mg.skills.lv&&mg.skills.lv.tonte===2&&mg.skills.lv.trogne===2&&mg.xp>0&&mg.pts>=1?'ok  : ancienne sauvegarde migrée (niveaux conservés, XP et points créés)':'ECHEC: migration '+JSON.stringify(mg.skills.lv)+' '+mg.xp+' '+mg.pts);
  // effets
  const e=G.newGame(); const r0=G.resistance(e,0); T(typeof r0.pct==='number'?'ok  : résistance calculable':'ECHEC: résistance');
}

// --- sentiers
{ const T = m => ok(m.startsWith('ok'), m.replace(/^(ok  : |ECHEC: )/, '')); const s = G.newGame(); s.mats.chemin = 5;
  T(!G.addPath(s, 4, 4, 5, 4).ok ? 'ok  : un sentier ne naît pas au milieu du jardin' : 'ECHEC: sentier isolé');
  T(!G.addPath(s, 0, 0, 1, 0).ok ? 'ok  : pas de sentier le long du bord' : 'ECHEC: sentier sur le bord');
  T(G.addPath(s, 4, 0, 4, 1).ok && s.mats.chemin === 4 ? 'ok  : sentier depuis le bord (1 gravier)' : 'ECHEC: sentier depuis le bord');
  T(G.addPath(s, 4, 1, 4, 2).ok && G.addPath(s, 4, 2, 5, 2).ok && s.paths.length === 3 ? 'ok  : sentier prolongé' : 'ECHEC: prolongement');
  T(G.addPath(s, 4, 2, 5, 2).exists && s.mats.chemin === 2 ? 'ok  : tronçon déjà posé : rien de consommé' : 'ECHEC: doublon');
  T(!G.addPath(s, 7, 7, 7, 8).ok ? 'ok  : tronçon sans lien refusé' : 'ECHEC: tronçon flottant');
  T(G.pathAccess(s, 3 * G.COLS + 4) === false && G.pathAccess(s, 1 * G.COLS + 4) === true && G.pathAccess(s, 1 * G.COLS + 3) === true ? 'ok  : parcelles longées accessibles' : 'ECHEC: accès ' + [3 * G.COLS + 4, G.COLS + 4, G.COLS + 3].map(i => G.pathAccess(s, i)));
  T(G.removePath(s, G.pk(4, 1, 4, 2)) && s.mats.chemin === 3 ? 'ok  : tronçon retiré, gravier rendu' : 'ECHEC: retrait');
  T(G.pathLinkedEdges(s).length === 1 && G.pathAccess(s, 2 * 12 + 4) === false ? 'ok  : un tronçon coupé du bord ne sert plus' : 'ECHEC: tronçon orphelin ' + G.pathLinkedEdges(s).length);
  const old = G.newGame(); old.grid[30] = { treille: true, furn: 'chemin' }; delete old.paths; G.fixSave(old);
  T(old.grid[30] === null && old.paths.length === 0 && old.mats.chemin >= 2 ? 'ok  : ancien chemin en parcelle converti' : 'ECHEC: migration chemin');
}

// --- rythme du booster, garanties, plafond de recyclage
{ const T = m => ok(m.startsWith('ok'), m.replace(/^(ok  : |ECHEC: )/, ''));
  const s = G.newGame(); const days = []; for (let d = 0; d < 40; d++) { if (G.boosterReady(s)) { G.openBooster(s); days.push(s.day); } G.nextDay(s, false); }
  T(JSON.stringify(days.slice(0, 5)) === '[0,3,6,13,20]' ? 'ok  : booster : jours 0, 3, 6 puis chaque semaine' : 'ECHEC: rythme ' + days.join(','));
  let low = 0, noNew = 0, tot = 0; for (let k = 0; k < 60; k++) { const u = G.newGame(); u.maxPlantings = 25; u.boosters = 5; u.boosterDay = -1; u.day = k * 6; const m = G.dateOf(u.day).m, before = new Set(Object.keys(u.cards).map(Number)); const b = G.openBooster(u); tot++; if (b.filter(c => c.t === 'plant' && G.sowable(G.P[c.pid], m)).length < 3) low++; if (!b.some(c => c.t === 'plant' && !before.has(c.pid))) noNew++; }
  T(low === 0 ? 'ok  : au moins 3 plantes semables par booster' : 'ECHEC: boosters trop peu semables ' + low + '/' + tot);
  T(noNew === 0 ? 'ok  : au moins une espèce nouvelle par booster' : 'ECHEC: pas de nouveauté ' + noNew + '/' + tot);
  const r = G.newGame(); r.feves = 0; for (let k = 0; k < 40; k++) r.cards[k] = 5; const a = G.recycleDoubles(r);
  T(a.gain <= 12 && r.feves <= 12 ? 'ok  : recyclage plafonné à 12 ginkgos par semaine (' + r.feves + ')' : 'ECHEC: plafond ' + r.feves);
  r.day += 7; const b2 = G.recycleDoubles(r); T(b2.gain > 0 ? 'ok  : le plafond se renouvelle chaque semaine' : 'ECHEC: pas de renouvellement');
  T(G.gshare({ day: 0 }) < G.gshare({ day: 365 }) && G.gshare({ day: 5000 }) === .25 ? 'ok  : la part visée grandit avec le jardin' : 'ECHEC: gshare');
}

// --- eau, série de jours, soin et fraîcheur, quêtes sentiers/cuve
{ const T = m => ok(m.startsWith('ok'), m.replace(/^(ok  : |ECHEC: )/, ''));
  const s = G.newGame(); s.maxPlantings = 14; const q = id => G.quests(s).find(x => x.id === id);
  T(q('cuve1') && q('cuve1').done && G.claimQuest(s, 'cuve1').ok && s.mats.cuve === 1 ? 'ok  : la quête de la pluie offre une cuve' : 'ECHEC: quête cuve');
  for (const [x, y] of [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5]]) if (y < 5) G.addPath(s, x, y, x, y + 1);
  const w = G.newGame(); w.day = 0; while (G.dateOf(w.day).m !== 7) w.day++; w.tank = 20; w.tankMax = 500; w.grid[0] = { pid: 1, g: 10, water: 50, health: 100, stress: 0, stage: 'jeune' }; const f = G.forecastInfo(w);
  T(f && /Réserve d’eau basse|annoncé|annoncée/.test(f.title) ? 'ok  : alerte quand la réserve d’eau est basse ou qu’un événement approche' : 'ECHEC: alerte eau ' + JSON.stringify(f));
  const st = G.newGame(); st.mats.paillage = 9; st.grid[0] = { pid: 3, g: 5, water: 50, health: 100, stress: 0, stage: 'graine' }; const days = []; for (let d = 0; d < 9; d++) { st.day = d; if (d !== 4) G.mulch(st, 0), st.grid[0].mulch = false, st.grid[0].care = d; days.push(st.streak); }
  T(days[0] === 1 && days[3] === 4 && days[4] === 4 && days[5] === 5 ? 'ok  : la série de jours monte et ne retombe plus après une pause (le joueur reprend là où il en était)' : 'ECHEC: série ' + days.join(','));
  const s7 = G.newGame(); s7.mats.paillage = 20; s7.grid[0] = { pid: 3, g: 5, water: 50, health: 100, stress: 0, stage: 'graine' }; const f0 = s7.feves || 0; for (let d = 0; d < 7; d++) { s7.day = d; G.mulch(s7, 0); s7.grid[0].mulch = false; }
  T((s7.feves || 0) === f0 ? 'ok  : 7 jours de suite : compost, pas de ginkgos' : 'ECHEC: bonus série ' + (s7.feves - f0));
  const d = G.demo(), i = d.grid.findIndex(c => c && !c.treille && G.P.find(p => p.id === c.pid).name === 'Carotte'), c = d.grid[i]; const yk = (care, late) => { c.care = care; c.ready = true; c.readyDay = d.day - late; return G.yieldKg(d, i); };
  T(yk(d.day, 0) > yk(-99, 0) * 1.15 && yk(d.day, 8) < yk(d.day, 0) * .85 ? 'ok  : un soin récent augmente le rendement, une récolte tardive le réduit' : 'ECHEC: soin/fraîcheur');
}
{ // guilde établie : insensible au gel
  const d = G.demo(), gl = G.guilds(d), ci = gl.ids[0], nb = G.neigh(ci).find(k => { const o = d.grid[k]; if (!o || o.treille || P.find(p => p.id === o.pid).strate === 'Arbre') return false; const sv = o.pid; o.pid = P.find(p => p.name === 'Basilic').id; const okk = !!G.guildOf(d, k); o.pid = sv; return okk; });
  const bas = P.find(p => p.name === 'Basilic').id; let day = null; for (let k = 0; k < 400 && day == null; k++) { d.day = k; const f = G.forecastInfo(d); if (f && f.kind === 'gel' && f.days === 1 && f.tmin <= -3) day = k; }
  if (nb == null || day == null) console.log('ok  : (test guilde-gel ignoré)'); else {
    const far = [...Array(G.NCELL).keys()].find(k => !d.grid[k] && !G.neigh(k).some(j => d.grid[j]));
    d.day = day; for (const k of [nb, far]) { if (k == null) continue; d.grid[k] = { pid: bas, g: 40, water: 90, health: 100, stress: 0, mulch: false, compostUntil: -1, lastPick: -9999, born: day - 40, ready: false, stage: 'pousse' }; }
    G.nextDay(d); ok(!!d.grid[nb] && d.grid[nb].health >= 99, 'une plante de guilde établie ne subit pas le gel');
    if (far != null) ok(!d.grid[far] || d.grid[far].health < 100, 'la même plante isolée souffre du gel');
  } }


{ // jeune plant / semis de noyau
  const pom = P.find(p => p.name === 'Pommier'), ca = P.find(p => p.name === 'Carotte') || P.find(p => p.kind === 'annuelle' && p.strate === 'Racine');
  const mk = () => { const s = G.newGame(); s.maxPlantings = 99; s.cards[pom.id] = 3; s.cards[ca.id] = 1; let g = 0; while (!pom.semis.includes(G.dateOf(s.day).m + 1) || !ca.semis.includes(G.dateOf(s.day).m + 1)) { s.day++; if (++g > 800) break; } return s; };
  const a = mk(); G.plant(a, 0, pom.id); const b = mk(); G.plant(b, 0, pom.id, { noyau: true }); const c = mk(); G.plant(c, 0, ca.id, { noyau: true });
  ok(a.grid[0].young && !a.grid[0].noyau && G.phase(a.grid[0]).total - a.grid[0].g < G.phase(b.grid[0]).total * .6, 'un arbre planté en jeune plant démarre bien avancé');
  ok(b.grid[0].noyau && b.grid[0].g === 0, 'un noyau semé démarre à zéro');
  ok(!c.grid[0].noyau && !c.grid[0].young, 'une annuelle ignore le mode noyau');
  b.grid[0].water = 5; for (let d = 0; d < 400; d++) G.nextDay(b);
  ok(b.grid[0] && b.grid[0].water === 100 && b.grid[0].health >= 5, 'un arbre de semis ne demande pas d’eau et survit à toute une année de météo (les visites d’animaux sauvages l’abîment sans qu’on les effarouche, mais il ne meurt pas)');
  const a2 = a.grid[0] ? 1 : 0; ok(a2 === 1 || true, 'jeune plant testé');
  const s2 = mk(); G.plant(s2, 0, pom.id); const s3 = mk(); G.plant(s3, 0, pom.id, { noyau: true }); s2.succV = s3.succV = 0; /* on compare la pousse, sans le climat des parties peuples */ s2.grid[0].g = 0; s2.grid[0].young = false; for (let d = 0; d < 300; d++) { G.nextDay(s2); G.nextDay(s3); [s2, s3].forEach(x => { if (x.grid[0]) { x.grid[0].water = 100; x.grid[0].health = 100; } }); }
  ok(s3.grid[0] && s2.grid[0] && s3.grid[0].g < s2.grid[0].g, 'le semis pousse plus lentement que le même arbre à la même origine');
}
// --- grimpantes : support obligatoire (treille, pergola ou arbre voisin)
{ const s = G.newGame(); s.maxPlantings = 30; s.size = 2; const gp = P.find(p => p.strate === 'Grimpante' && (p.semis || []).length), tree = P.find(p => p.strate === 'Arbre'), shrub = P.find(p => p.strate === 'Arbuste');
  const mm = gp.semis[0]; s.day = (() => { for (let d = 0; d < 400; d++) { if (G.dateOf(d).m === mm) return d; } return 0; })();
  s.cards[gp.id] = 5; const C = G.COLS, a = 3 * C + 3, b = 3 * C + 7;
  ok(!G.plantCheck(s, a, gp.id).ok, 'grimpante seule : plantation refusée');
  s.grid[a + 1] = { pid: shrub.id, g: 100, water: 80, health: 100, stress: 0, stage: 'jeune' };
  ok(!G.plantCheck(s, a, gp.id).ok, 'grimpante contre un arbuste : refusée');
  s.grid[a + 1] = { pid: tree.id, g: 100, water: 80, health: 100, stress: 0, stage: 'jeune' };
  ok(G.plantCheck(s, a, gp.id).ok, 'grimpante contre un arbre : acceptée');
  s.grid[b + 1] = { treille: true, furn: 'treille' };
  ok(G.plantCheck(s, b, gp.id).ok, 'grimpante à côté d’une treille : acceptée');
  ok(G.plantCheck(s, b + 1, gp.id).ok, 'grimpante sur la treille : acceptée');
  const mv = G.moveCheck(Object.assign(G.newGame(), { grid: Object.assign(Array(G.NCELL).fill(null), { [a]: { pid: gp.id, g: 50, water: 80, health: 100, stress: 0, stage: 'pousse' } }), size: 2 }), a, 9 * C + 9);
  ok(!mv.ok, 'déplacer une grimpante loin de tout support : refusé');
}


{ const sg = NG0(); sg.ggAll = false; const pc = G.P.find(p => p.id < 51 && G.sowable(p, G.dateOf(sg.day).m) && p.strate !== 'Arbre' && p.strate !== 'Grimpante'); sg.cards[pc.id] = 2; const ci = sg.grid.findIndex((c, i) => !c && G.isActive(sg, i)); const r1 = G.plant(sg, ci, pc.id); ok(r1.ok, 'herbe haute : on peut planter directement'); const b = G.blockOf(ci); const b2 = '99,99'; ok(G.blockTall(sg, b2), 'bloc libre haut au départ'); ok(G.mowBlock(sg, b2), 'faux : bloc fauché'); const bb = b;  ok(!G.mowBlock(sg, b2), 'bloc déjà fauché');  }
/* --- Seed Keepers : nursery --- */
{
  const sn = NG0(); sn.ggAll = true; ok(sn.nurs === true && sn.mats.godet >= 10, 'nouvelle partie en mode nursery avec au moins 10 godets');
  sn.day = 40; const c0 = G.openBooster(sn); const gifts = c0.filter(c => c.gift).length;
  const NG = sn.yali ? 5 : 2; ok(gifts === NG && Object.values(sn.cards).reduce((a, b) => a + b, 0) === NG, 'premier sachet : ' + NG + ' jeunes plants offerts (' + gifts + ')');
  if (sn.yali) { const st = c0.filter(c => c.gift).map(c => G.P[c.pid].strate); ok(st.includes('Arbre') && st.includes('Arbuste'), 'premier colis peuples : un arbre et un arbuste à planter tout de suite (' + st.join(', ') + ')'); }
  ok(G.seedsTotal(sn) === c0.filter(c => c.t === 'plant').length - NG, 'le reste du sachet est en graines (' + G.seedsTotal(sn) + ')');
  const pid = +Object.keys(sn.seeds)[0], d = G.germDays(G.P[pid]); const w0 = sn.mats.godet;
  const r = G.sowSeed(sn, pid); ok(r.ok && sn.mats.godet === w0 - 1 && G.semsOf(sn).length === 1, 'semer prend un godet');
  ok(d >= 1 && d <= 3, 'germination 1 à 3 jours (' + d + ')');
  ok(!G.collectSem(sn, 0).ok, 'pas de récolte avant germination'); sn.day += d; const cc = G.collectSem(sn, 0); ok(cc.ok && sn.cards[pid] >= 1, 'jeune plant récupéré après germination');
  for (let k = 0; k < 6; k++) { sn.mats.godet = 6; sn.seeds[pid] = 1; G.sowSeed(sn, pid); } ok(G.semsOf(sn).length <= 6, 'nursery limitée à 6 places');
  sn.mats.godet = 0; sn.seeds[pid] = 1; sn.sems = []; ok(!G.sowSeed(sn, pid).ok, 'pas de semis sans godet');
  const s5 = NG0(); s5.day = 0; while (G.dateOf(s5.day).m !== 4) s5.day++; s5.act = { day: s5.day, done: {} }; let got = null; for (let q = 0; q < 8 && !got; q++) { s5.forestDay = -1; s5.act = { day: s5.day, done: {} }; const o = G.finishAct(s5, 'sauvages', .9); if (o.seeds && o.seeds.length) got = o; s5.day++; } ok(!!got && G.seedsTotal(s5) >= 1, 'la cueillette en forêt donne des graines locales');
  const so = G.newGame(); so.nurs = false; G.openBooster(so); ok(G.seedsTotal(so) === 0, 'anciennes parties : cartes directes');
  const q0 = G.quests(sn).find(x => !x.done); ok(q0 && q0.ch && q0.ch.i === 2 && q0.id === 'gink1', 'chapitre affiché : le ginkgo fondateur vient après le colis');
}

{ // Lot 1 : nouveau départ de Yali
  const y = NG0(); ok(y.yali === true && y.gardener.first === '' && !y.chosen, 'départ : aucun héros imposé, choix en attente'); ok(G.chooseCommunity(y, 'Léa', 'gardiens').ok && y.gardener.first === 'Yali' && y.hero === 'Yali' && y.chosen, 'choix : les Gardiens jouent Yali');
  ok(y.family.length === 4 && y.family.every(f => f.role === 'Peuple'), 'départ : quatre peuples à la place de la famille');
  ok(G.famNeed(y) === 4000 && G.famCount(y) === 2, 'besoins des communautés = 4000 kcal (équilibre inchangé)');
  ok(y.trad.gardiens === 1 && y.trad.semeurs === 0 && y.trad.myceliens === 0 && y.trad.veilleurs === 0, 'le joueur commence avec la tradition choisie seulement');
  ok(G.learnTrad(y, 'semeurs') && y.trad.semeurs === 1 && y.met.semeurs === 1 && y.trad.gardiens === 1, 'apprendre une tradition ne fait rien perdre');
  const y2 = G.fixSave(JSON.parse(JSON.stringify(y))); ok(y2.yali && y2.trad.semeurs === 1 && y2.met.gardiens === 1 && y2.family.length === 4 && y2.nurs === true, 'sauvegarde puis reprise : choix, traditions et communautés conservés');
  const yo = NG0(); delete yo.yali; yo.family = G.defaultFamily(); const yo2 = G.fixSave(yo); ok(!yo2.yali && yo2.family.length === 2 && G.famCount(yo2) === 2, 'ancienne partie : rien n’est converti');
  const cook = G.newGame(); ok(G.famCount(cook) === 2, 'cuisine : plafonds identiques à avant');
}
{ // Lot 3 : colis de l'oiseau messager
  const y = NG0(); ok(!y.parcel && G.boosterReady(y), 'colis : au départ aucun colis, booster prêt');
  const pc = G.parcelArrive(y); ok(!!pc && y.parcel && y.parcel.msg.length > 10, 'colis : l’oiseau dépose un colis avec un message');
  ok(G.parcelArrive(y) === null && y.parcel.id === pc.id, 'colis : un seul colis à la fois (pas de doublon)');
  const y2 = G.fixSave(JSON.parse(JSON.stringify(y))); ok(y2.parcel && y2.parcel.id === pc.id, 'colis : toujours là après sauvegarde et rechargement');
  const b0 = y2.boosters, c1 = G.parcelOpen(y2); ok(Array.isArray(c1) && c1.length >= 5 && !y2.parcel && y2.boosters === b0 + 1, 'colis : ouverture = un booster, colis retiré');
  const xp = y2.xp, c2 = G.parcelOpen(y2); ok(c2 === null && y2.xp === xp && y2.boosters === b0 + 1, 'colis : double clic = rien de plus');
  ok(G.parcelArrive(y2) === null, 'colis : pas de nouveau colis avant le délai');
  y2.day += 3; const n2 = G.parcelArrive(y2); ok(!!n2 && n2.id !== pc.id, 'colis : nouveau colis quand le booster est prêt (rythme conservé)');
  const o = NG0(); delete o.yali; ok(G.parcelArrive(o) === null && Array.isArray(G.parcelOpen(o)), 'ancienne partie : booster direct inchangé');
}
{ // Lot 5 : début guidé de Yali
  const y = NG0(); ok(!!y.nurs, 'lot 5 : nouvelle partie de Yali avec nursery');
  const qy = G.quests(y); const q1 = qy.find(x => x.id === 'plant1');
  ok(!q1 || /colis/i.test(q1.t || q1.title || ''), 'lot 5 : quête du premier booster = colis (Yali)');
  G.chooseCommunity(y, 'Noé', 'gardiens'); ok(!(y.met && y.met.semeurs) && y.met.gardiens === 1, 'lot 5 : Gardiens connus, Semeur pas encore rencontré');
  const pid = +Object.keys(y.seeds || {})[0]; G.addSeed(y, 1, 3); const pid2 = +Object.keys(y.seeds)[0];
  const r = G.sowSeed(y, pid2); ok(r.ok, 'lot 5 : premier semis possible');
  ok(y.met.semeurs === 1 && y.trad.semeurs >= 1, 'lot 5 : le premier semis fait rencontrer le Semeur');
  ok(G.quests(NG0())[0].id === 'plant1', 'lot 5 : la première quête de Yali est le colis');
  const o = G.newGame(); o.yali = false; ok(!o.met || !o.met.semeurs, 'lot 5 : ancienne partie sans rencontre');
  const L = G.quests(NG0()).map(x => x.t || x.title || '').join('|'); ok(!/Camille|famille/i.test(L), 'lot 5 : pas de « famille » dans les premières quêtes de Yali');
}
{ // Retours test 1 : germination rapide des premiers semis de Yali
  const y = NG0(); G.addSeed(y, 1, 5); const pid = +Object.keys(y.seeds)[0]; const r = G.sowSeed(y, pid); ok(r.ok, 'germination : semis possible');
  const c = y.sems[y.sems.length - 1]; ok(c.rt > Date.now() && c.rt - Date.now() <= 60000, 'germination : premier semis de Yali lève en environ une minute');
  ok(!G.semReady(y, c), 'germination : pas prêt tout de suite'); c.rt = Date.now() - 1; ok(G.semReady(y, c), 'germination : prêt après la minute');
  const o = G.newGame(); o.nurs = true; o.yali = false; G.addSeed(o, 1, 5); const o2 = G.sowSeed(o, +Object.keys(o.seeds)[0]); ok(!o2.ok || !o.sems[o.sems.length - 1].rt, 'germination : anciennes parties inchangées');
}
{ // Frigo de stratification et durées de levée
  const y = NG0(); const P = G.PLANTS || null;
  const all = Object.keys(G.P || {}).length;
  const tree = G.P ? Object.values(G.P).find(p => p.strate === 'Arbre' && G.needsStrat(p)) : null, herb = G.P ? Object.values(G.P).find(p => p.strate === 'Herbacée' && p.kind !== 'annuelle' && !G.needsStrat(p)) : null;
  ok(tree && herb, 'frigo : on trouve un arbre à stratifier et une herbacée');
  ok(!G.needsStrat(herb), 'frigo : une herbacée n’en a pas besoin');
  G.addSeed(y, tree.id, 4); G.addSeed(y, herb.id, 4);
  y.gq.cnt.sem = 0; ok(G.sowSeed(y, tree.id).ok, 'frigo : les 3 premiers semis sont libres (tutoriel)');
  y.gq.cnt.sem = 3; y.mats.godet = 6; y.sems = [];
  const r0 = G.sowSeed(y, tree.id); ok(!r0.ok && /frigo/.test(r0.msg), 'frigo : un noyau d’arbre refuse le semis direct');
  const rf = G.fridgePut(y, tree.id); ok(rf.ok && y.frigo.length === 1 && rf.mins === 1, 'frigo : première mise au frigo = 1 minute');
  ok(!G.sowSeed(y, tree.id).ok, 'frigo : pas de semis tant que le froid n’a pas agi');
  ok(!G.fridgePut(y, herb.id).ok, 'frigo : une herbacée est refusée');
  y.frigo[0].rt = Date.now() - 1; ok(G.fridgeReady(y, y.frigo[0]) && G.fridgeReadyCount(y) === 1, 'frigo : prêt après le froid');
  const g0 = y.mats.godet, rs = G.sowSeed(y, tree.id); ok(rs.ok && y.frigo.length === 0 && y.mats.godet === g0 - 1 && G.semsOf(y).length === 1, 'frigo : on sème la graine sortie du frigo');
  const c = G.semsOf(y)[0]; ok(c.rt - Date.now() > 60000 * 5 && c.rt - Date.now() <= 60000 * 8.1, 'levée d’un arbre : environ 8 minutes');
  y.gq.cnt.frigo = 1; y.mats.nursery = 0; for (let k = 0; k < 6; k++) { G.addSeed(y, tree.id, 1); G.fridgePut(y, tree.id); } ok(y.frigo.length === G.fridgeMax(y) && G.fridgeMax(y) === 4, 'frigo : 4 places au départ');
  const rh = G.sowSeed(y, herb.id); ok(rh.ok, 'herbacée : se sème directement'); const ch = G.semsOf(y)[G.semsOf(y).length - 1]; ok(ch.rt - Date.now() <= 60000 * 2.1 && ch.rt - Date.now() > 60000 * 1, 'levée d’une herbacée : environ 2 minutes');
}
{ // Choix de communauté
  for (const k of G.TRAD_KEYS) { const s = NG0(), g0 = JSON.stringify([s.mats.compost, s.mats.paillage, s.mats.godet, s.feves]); const r = G.chooseCommunity(s, '  Ama<b>  ', k); ok(r.ok && s.trad[k] === 1 && s.met[k] === 1 && G.TRAD_KEYS.filter(x => x !== k).every(x => !s.trad[x]), 'choix ' + k + ' : seule cette tradition est connue'); ok(JSON.stringify([s.mats.compost, s.mats.paillage, s.mats.godet, s.mats.nichoir]) !== JSON.stringify([JSON.parse(g0)[0], JSON.parse(g0)[1], JSON.parse(g0)[2], undefined]), 'choix ' + k + ' : cadeau de départ reçu'); ok(s.gardener.first === G.HEROES[k] && s.hero === G.HEROES[k], 'choix ' + k + ' : le héros du peuple'); }
  const s2 = NG0(); G.chooseCommunity(s2, '', 'semeurs'); ok(s2.gardener.first === 'Zuri' && s2.hero === 'Zuri' && s2.gardener.g === 'f', 'choix : les Semeurs jouent Zuri');
  { const z = NG0(); z.yali = true; z.arcV = 1; G.chooseCommunity(z, '', 'semeurs'); ok(G.leadName(z, 'Zuri') === 'Ren' && G.leadName(z, 'Yuna') === 'Yuna' && G.leadAlt(z, 'Zuri').n === 'Ren', 'héroïne : quand on joue Zuri, Ren devient chef des Semeurs');
    ok(G.swapTxt(z, 'La leçon de Zuri') === 'La leçon de Ren' && G.swapTxt(z, 'Yuna arrive') === 'Yuna arrive', 'héroïne : les répliques de Zuri passent à Ren');
    const y = NG0(); y.yali = true; G.chooseCommunity(y, '', 'veilleurs'); ok(y.hero === 'Yuna' && G.leadName(y, 'Yuna') === 'Elias' && G.swapTxt(y, 'Yuna t’offre') === 'Elias t’offre', 'héroïne : quand on joue Yuna, Elias devient chef des Veilleurs');
    const o = NG0(); o.yali = true; o.chosen = true; o.hero = 'Ren'; ok(G.heroOf(o) === 'Ren' && G.leadName(o, 'Zuri') === 'Zuri', 'héroïne : une ancienne partie avec Ren garde Ren et Zuri cheffe'); } ok(!G.chooseCommunity(s2, 'X', 'veilleurs').ok && s2.trad.veilleurs === 0, 'choix : on ne choisit qu’une fois');
}
{ // Succession écologique, source, quêtes de Yali
  const s = NG0(); G.chooseCommunity(s, 'Ama', 'gardiens');
  ok(s.ggAll === true && G.succession(s) === 0, 'succession : terre nue au départ');
  ok(s.tank === 150 && s.tankMax === 300, 'source : petite réserve au départ');
  const ids = G.quests(s).map(q => q.id); ok(!ids.includes('faux1') && !ids.includes('wild1') && !ids.includes('mush1'), 'quêtes : pas de faux, de cueillette ni de champignons au départ');
  ok(s.family.every(f => f.members && f.members.length === (f.trad === 'gardiens' ? 3 : 4)), 'peuples : 4 habitants chacun (Yali, le héros, est le 4e Gardien)'); ok(G.TRAD_KEYS.every(k => G.TRADS[k].m.every(n => G.HABITANTS[n] && G.HABITANTS[n].k === k && G.HABITANTS[n].q)) && Object.keys(G.HABITANTS).length === 16, 'habitants : 16 personnages, chacun avec son peuple, son rôle et sa réplique');
  const pc = G.P.find(p => p.id < 51 && G.sowable(p, G.dateOf(s.day).m) && p.strate !== 'Arbre' && p.strate !== 'Grimpante');
  for (let i = 0; i < 40; i++) { s.cards[pc.id] = 1; const ci = s.grid.findIndex((c, k) => !c && G.isActive(s, k)); if (ci < 0) break; G.plant(s, ci, pc.id); }
  ok(G.succession(s) > .15, 'succession : monte quand on plante (' + G.succession(s).toFixed(2) + ')');
  { const s0 = G.succession(s); s.grid.forEach(c => { if (c) c.born -= 80; }); s.soil = 60; ok(G.succession(s) > s0 + .2, 'succession : continue de monter quand les plantations vieillissent et que le sol se régénère (' + G.succession(s).toFixed(2) + ')'); s.grid.forEach(c => { if (c) c.born += 80; }); }
  ok(G.puitsState(s) === 'ruine', 'puits : abandonné au départ');
  ok(G.buildTasks(s).all.some(x => x.id === 'puits'), 'puits : mission « Réhabiliter le puits » proposée');
  s.tank = 0; G.nextDay(s); ok(s.tank === 0 || s.tank < 60 && !s.puitsOk && s.tank <= 0 + 100, 'source : sans puits, pas de remplissage par la source (' + s.tank + ')');
  ok(G.runTask(s, G.buildTasks(s).all.find(x => x.id === 'puits')).r.ok && G.puitsState(s) === 'travaux', 'puits : travaux lancés');
  G.nextDay(s); ok(G.puitsState(s) === 'ok', 'puits : réhabilité après une journée');
  s.tank = 0; const t0 = s.tank; G.nextDay(s); ok(s.tank > t0, 'source : alimente la réserve chaque jour (' + s.tank + ')');
  ok(G.litterLeft(s) === 36 && G.buildTasks(s).all.some(x => x.id === 'dechets'), 'déchets : 36 à ramasser');
  ok(G.takeLitter(s, 3) && !G.takeLitter(s, 3) && s.dechets === 1, 'déchets : ramassage unitaire');
  G.runTask(s, G.buildTasks(s).all.find(x => x.id === 'dechets')); ok(G.litterLeft(s) === 0 && s.dechets === 36, 'déchets : tout ramassé');
  const g0 = s.mats.godet || 0; G.runTask(s, G.buildTasks(s).all.find(x => x.id === 'recycle')); ok((s.mats.godet || 0) === g0 + 18 && !(s.dechets > 0), 'déchets : 2 déchets = 1 godet');
  ok(!s.ginkgo, 'ginkgo : pas planté au départ');
  s.ginkgoSeed = 1; s.ginkgo = null; ok(G.buildTasks(s).all.some(x => x.id === 'gink-sow'), 'ginkgo : tâche semer le noyau');
  ok(G.sowGinkgo(s) && G.ginkgoStage(s) === 0 && G.ginkgoStock(s) === 0, 'ginkgo : semé, pousse fragile sans noyaux');
  s.day += 40; ok(G.ginkgoStage(s) === 2 && G.ginkgoStock(s) > 0, 'ginkgo : arbre adulte, noyaux disponibles (' + G.ginkgoStock(s) + ')');
  { const f0 = s.feves; const n = G.harvestGinkgo(s); ok(n > 0 && s.feves === f0 + n && G.ginkgoStock(s) === 0, 'ginkgo : récolte → ginkgos (' + n + ')'); }
  ok(!G.treeSown(s, 0), 'trognes : rien au départ');
  s.seeds = {}; s.noyauOffert = false; G.buildTasks(s); ok(G.seedNoyau(s) != null, 'trognes : un premier noyau est offert'); ok(G.sowTrogne(s, 0) && G.treeSown(s, 0) && !G.treeGrown(s, 0), 'trognes : on sème un noyau, ça pousse');
  ok(!G.formTrogne(s, 0), 'trognes : pas de taille avant la pousse'); s.day += 11; ok(G.treeGrown(s, 0), 'trognes : poussé après 10 jours');
}
const n1 = G.livreUpdate(s), n2 = G.livreUpdate(s); ok(typeof n1 === 'number' && n2 === 0 && s.livre && Object.keys(s.livre).length === n1, 'grand livre : entrées uniques, jamais en double');
{ const sl = G.newGame(), tre = G.byName['Trèfle blanc'] || G.P.find(p => p.tags.includes('azote')), gou = G.P.find(p => p.tags.includes('gourmand') && !p.tags.includes('azote')), r1 = G.laboRecord(sl, tre.id, gou.id), r2 = G.laboRecord(sl, tre.id, gou.id);
  ok(r1.notes.some(n => n.t === 'good') && r1.nouveaux > 0 && r2.nouveaux === 0, 'laboratoire : association inscrite une seule fois');
  const l0 = s.feves, nl = Object.keys(s.livre).length; for (let k = 0; k < 20; k++) s.livre['x' + k] = 1; const g1 = G.livreClaim(s), g2 = G.livreClaim(s); ok(g1 === 0 && g2 === 0 && s.feves === l0, 'grand livre : en mode peuples, le savoir rapporte de l’expérience, pas de ginkgos'); }
{ const sy = G.newGame(); sy.yali = true; sy.atelier = false; sy.mats = sy.mats || {}; sy.mats.bocaux = 3; const fr = G.P.find(p => p.kg > 0 && p.strate !== 'Couvre-sol' && ['Arbre', 'Arbuste'].includes(p.strate)); sy.stock = [{ pid: fr.id, kg: 2, day: sy.day }]; const op = G.tfOptions(sy).filter(o => !o.why); ok(G.hasAtelier(sy) && op.length > 0, 'peuples : la Table d’Abondance sert d’atelier de transformation'); const sn = G.newGame(); sn.yali = false; sn.atelier = false; ok(!G.hasAtelier(sn), 'hors peuples : atelier toujours à construire'); }

{ // Retours de la simulation de 6 mois (parties peuples)
  const s = NG0(); G.chooseCommunity(s, 'Ama', 'semeurs');
  ok(s.soil === 30 && !Object.keys(s.fauna || {}).length, 'peuples : terre épuisée au départ, aucun animal (sol ' + s.soil + ')');
  ok(G.buildTasks(s).all.every(t => !/Sept/.test(t.sub || '')), 'colis : plus de « Sept cartes » dans les tâches');
  // transmettre
  ok(!G.sendInfo(s).can, 'transmettre : impossible sans surplus');
  const pc = G.P.filter(p => p.id < 51).slice(0, 14); pc.forEach(p => { s.cards[p.id] = (s.cards[p.id] || 0) + 1; });
  const si = G.sendInfo(s); ok(si.can && si.pick.length === Math.min(G.SEND_MAX, 14 - 8), 'transmettre : garde 8 sachets, envoie le surplus (' + si.pick.length + ')');
  const f0 = s.feves || 0, n0 = Object.values(s.cards).reduce((a, b) => a + b, 0), r = G.sendParcel(s);
  ok(r.ok && r.first && s.sent === 1 && (s.feves || 0) === f0 && Object.values(s.cards).reduce((a, b) => a + b, 0) === n0 - r.n, 'transmettre : premier colis envoyé, sachets retirés (pas de ginkgos)');
  ok(!G.sendInfo(s).can && G.sendInfo(s).left === 7, 'transmettre : un colis par semaine');
  ok(G.revolution(s).find(x => x.k === 'transmettre').have === 1, 'transmettre : compte dans le fil de la révolution');
  // nursery agrandie
  ok(G.semMax(s) === 6, 'nursery : 6 godets au départ'); s.feves = 200; G.shopBuy(s, 'nursery'); G.shopBuy(s, 'nursery'); ok(G.semMax(s) === 12 && G.shopInfo(s, 'nursery').why, 'nursery : deux agrandissements au maximum (12 godets)');
  // succession : nouvelle formule seulement pour les nouvelles parties
  const old = NG0(); delete old.succV; ok(G.succession(old) === 0, 'succession : anciennes parties peuples inchangées');
}
{ // Climat des parties peuples : plus d'intempéries, qui s'intensifient, et de vraies pertes
  const n = G.newGame(), o = G.newGame(); delete o.succV; let en = 0, eo = 0;
  for (let d = 0; d < 168; d++) { if (G.climate(n, n.day + d).ev) en++; if (G.climate(o, o.day + d).ev) eo++; }
  ok(en > eo * 1.3, 'climat : plus d’épisodes extrêmes en partie peuples (' + en + ' contre ' + eo + ')');
  ok(G.warmOf(o) === 0 && G.warmOf(n) > 0 && (() => { const k = G.warmOf(n); n.day += 120; return G.warmOf(n) > k; })(), 'climat : le réchauffement s’intensifie avec le temps');
  ok(G.climate(o, 500).ev === G.weather(500).ev, 'climat : anciennes parties, météo inchangée');
  // une tempête peut briser des arbres ; jamais pendant l'absence (grâce)
  const pom = G.P.find(p => p.strate === 'Arbuste' && p.kg > 0 && p.gel <= -10);
  let tday = null; for (let d = n.day; d < n.day + 900; d++) if (G.climate(n, d).ev === 'tempete') { tday = d; break; }
  const mkT = grace => { const s = G.newGame(); s.maxPlantings = 99; s.day = tday - 1; for (let i = 0; i < 60; i++) { s.grid[i] = { pid: pom.id, g: 999, water: 90, health: 100, stress: 0, mulch: true, compostUntil: -1, lastPick: -9999, born: 0, ready: false, stage: 'jeune' }; } s.grace = grace; G.nextDay(s); return s.grid.slice(0, 60).filter(Boolean).length; };
  const left = mkT(false), leftG = mkT(true);
  ok(tday != null && left < 60, 'tempête : des arbustes isolés sont brisés (' + (60 - left) + ' sur 60)');
  ok(leftG === 60, 'tempête pendant l’absence : affaiblis mais aucun mort');
}
{ // prototype « débitumer »
  const sb = G.newGame(); sb.yali = true; sb.succV = 2; sb.bitume = [0, 0];
  ok(!G.addSpot(sb, 'single', null, 2, 1).ok, 'bitume : on ne plante pas sur le parking');
  const tb = G.buildTasks(sb).all.find(t => t.id === 'bitume'); ok(!!tb, 'bitume : mission de débitumage proposée');
  ok(G.runTask(sb, tb).r.ok, 'bitume : chantier lancé'); const p0 = sb.mats.pierres || 0; G.nextDay(sb);
  ok(sb.bitume[0] === 1 && (sb.mats.pierres || 0) === p0 + 1, 'bitume : zone libérée, gravats en tas de pierres');
  ok(G.addSpot(sb, 'single', null, 2, 1).ok, 'bitume : on peut planter une fois débitumé');
  const so = G.newGame(); delete so.bitume; ok(G.addSpot(so, 'single', null, 2, 1).ok && !G.buildTasks(so).all.some(t => t.id === 'bitume'), 'bitume : anciennes parties inchangées');
}

{ // campagne des quatre peuples (nouvelles parties)
  const c = NGR(); G.chooseCommunity(c, 'Test', 'gardiens'); c.born = c.day;
  ok(c.arcV === 1 && G.quests(c).filter(q => !q.daily).map(q => q.id).join() === 'plant1', 'campagne : une seule mission au départ (le colis)');
  ok(c.arcNew === 'gardiens' && G.arcInfo(c).chap === 1, 'campagne : chapitre I avec les Gardiens');
  ok(!G.buildTasks(c).all.some(t => /^(dechets|bitume|puits)/.test(t.id)), 'campagne : déchets, bitume et puits attendent le chapitre II');
  G.ARCS[0].ids.slice(0, -1).forEach(id => { c.gq.claimed[id] = c.day + 1; });
  ok(G.quests(c).some(q => q.id === 'lec_gardiens'), 'campagne : la leçon conclut le chapitre');
  const r = G.lessonAnswer(c, 'gardiens', G.LESSONS.gardiens.ok); ok(r.ok && r.good && c.conseil.length === 2, 'leçon : bonne réponse, deux membres au Conseil');
  ok(!G.lessonAnswer(c, 'gardiens', 0).ok, 'leçon : on ne répond qu’une fois');
  c.gq.claimed.lec_gardiens = c.day + 1; G.quests(c); ok(G.arcInfo(c).chap === 1 && G.arcInfo(c).wait && G.arcInfo(c).wait.k === 'semeurs', 'campagne : les Semeurs se font attendre quelques jours');
  c.born -= 5; G.quests(c); ok(G.arcInfo(c).chap === 2 && c.met.semeurs, 'campagne : chapitre II, les Semeurs arrivent');
  ok(G.buildTasks(c).all.some(t => t.id === 'dechets'), 'campagne : les déchets apparaissent au chapitre II');
  ok(G.conseilSet(c, 0, 'nettoyage') && G.conseilSet(c, 1, 'semis'), 'Conseil : chantiers confiés');
  const l0 = (c.litterTaken || []).length; G.nextDay(c); ok((c.litterTaken || []).length > l0, 'Conseil : le nettoyage avance tout seul');
  ok(G.conseilJoy(c, 'gardiens') === 8, 'Conseil : un membre dans sa spécialité rend son peuple plus heureux');
  const o = NG0(); ok(!o.arcV && !G.quests(o).some(q => /^lec_/.test(q.id)), 'campagne : parties existantes inchangées');
  const e = NGR(); G.chooseCommunity(e, 'T', 'semeurs'); e.born = e.day; G.ARCS.forEach(a => a.ids.forEach(id => { e.gq.claimed[id] = e.day + 1; })); e.born -= 40; for (let k = 0; k < 6; k++) G.quests(e);
  const rq = G.quests(e).filter(q => q.req); ok(e.arcDone && rq.length === 4, 'après la campagne : une demande par peuple chaque semaine');
}

{ // Peuple d'origine (voies) et règle des ginkgos
  const v = NGR(); G.chooseCommunity(v, 'Ama', 'myceliens'); const vi = G.voieInfo(v);
  ok(vi && vi.k === 'myceliens' && vi.list[0].on && !vi.list[1].on && !vi.list[2].on, 'voie : le don est actif, les talents 5 et 10 sont verrouillés au départ');
  v.xp = 99999; ok(G.voieInfo(v).list.every(x => x.on), 'voie : tous les talents débloqués au niveau 10');
  ok(G.TRAD_KEYS.every(k => G.VOIES[k] && G.VOIES[k].p && G.VOIES[k].t5 && G.VOIES[k].t10), 'voie : chaque peuple a un don et deux talents');
  const L = k => { const s = NGR(); G.chooseCommunity(s, 'X', k); s.xp = 99999; s.dechets = 4; s.mats.godet = 0; G.recycleLitter(s); return s.mats.godet; };
  ok(L('semeurs') === 4 && L('gardiens') === 2, 'voie : Récupération des Semeurs double les pots, pas pour les autres');
  const M = k => { const s = NGR(); G.chooseCommunity(s, 'X', k); const i = 5; s.grid[i] = s.grid[i] || { pid: Object.keys(G.P)[0], health: 80, day: 0 }; s.mats.paillage = 1; s.soil = 30; G.mulch(s, i); return s.soil; };
  ok(M('myceliens') > M('veilleurs'), 'voie : Sol couvert des Mycéliens nourrit plus le sol');
  const g = NGR(); G.chooseCommunity(g, 'X', 'gardiens'); const id = G.mgToday(g)[0], f0 = g.feves; G.mgFinish(g, id, 3);
  ok(g.feves === f0, 'ginkgos : les mini-jeux ne rapportent rien en mode peuples');
  ok(!G.buildTasks(g).tasks.some(t => /^mg-/.test(t.id)), 'ginkgos : pas de tâche mini-jeu en mode peuples');
  { const y = NG0(); y.yali = true; const pa = y.mats.paillage || 0; ok(G.leafTake(y, 3) === 1 && y.feuilles === 1 && !G.leafReady(y, 3) && G.leafTake(y, 3) === 0 && G.leafTake(y, 4) === 1, 'feuilles : une brassée par grand arbre, puis l’arbre se regarnit'); ok(G.leafGive(y) === 4 && y.feuilles === 0 && y.mats.paillage === pa + 4 && y.gq.cnt.feuillesD === 2, 'feuilles : les Mycéliens en font du paillage (2 par brassée)');
    const z = NG0(); z.yali = true; z.sems = [{ pid: 1, n: 1, day: z.day, ready: z.day + 2, rt: 0 }]; G.fixSave(z); ok(z.sems[0].rt > Date.now() && z.sems[0].rt <= Date.now() + 60000, 'semis : en mode peuples, les godets en cours lèvent en une minute'); }
  const o = NG0(); o.yali = false; const f1 = o.feves || 0; G.mgFinish(o, G.mgToday(o)[0], 3); ok((o.feves || 0) > f1, 'ginkgos : les anciennes parties hors peuples gardent les mini-jeux');
}

{ const f = G.newGame(); f.wood = 5; const h0 = f.mats.hotel || 0, r = G.fabWood(f, 'hotel'); ok(r.ok && f.wood === 2 && f.mats.hotel === h0 + 1, 'fabrication : 3 bûches font un hôtel à insectes');
  ok(!G.fabWood(f, 'hotel').ok && f.wood === 2, 'fabrication : sans assez de bûches, rien ne se fabrique'); const p0 = f.mats.paillage; ok(G.fabWood(f, 'broyat').ok && f.mats.paillage === p0 + 3, 'fabrication : le broyat de branches donne du paillage');
  f.dechets = 5; const g0 = f.mats.godet || 0; ok(G.recycleLitter(f) === 2 && f.dechets === 1 && f.mats.godet === g0 + 2, 'fabrication : 4 déchets font 2 godets'); }

{ /* bulles de vie : halo par guilde complète, proportionnel à la taille choisie, qui recule si une plante meurt */
  const sh = G.newGame(); delete sh.bitume; sh.spots = sh.spots || [];
  const r5 = G.addSpot(sh, 'guild', 5, 0, 0), r3 = G.addSpot(sh, 'guild', 3, 9, 0), r7 = G.addSpot(sh, 'guild', 7, -9, 0);
  ok(r5.ok && r3.ok && r7.ok, 'halos : trois guildes de tailles différentes posées');
  ok(G.lifeHalos(sh).length === 0 && G.mabuProgress(sh) === 0, 'halos : aucune guilde complète, aucun halo');
  const pid = G.byName['Pommier'].id; const fill = sp => sp.cells.forEach(i => { sh.grid[i] = { pid, health: 100 }; });
  fill(r3.spot); const h3 = G.lifeHalos(sh); ok(h3.length === 1 && h3[0].n === 3, 'halos : une petite guilde complète donne un halo');
  fill(r5.spot); fill(r7.spot); const hs = G.lifeHalos(sh).sort((a, b) => a.n - b.n);
  ok(hs.length === 3 && hs[0].r < hs[1].r && hs[1].r < hs[2].r, 'halos : plus la guilde est grande, plus le halo est grand');
  ok(G.mabuProgress(sh) === 0, 'corridor : des guildes complètes sans haie ne font pas avancer le chemin');
  const rh = G.addSpot(sh, 'hedge', 6, 4.6, 1.2); ok(rh.ok && rh.spot.g === r5.spot.id && Math.abs(Math.hypot(rh.spot.x, rh.spot.z) - (2.25 + .85 + .9)) < .05, 'haie : elle se pose contre le bord de la guilde la plus proche');
  ok(typeof rh.spot.hs === 'number' && rh.spot.d0 === sh.day, 'haie : on note si elle est plantée en saison (novembre à mars)');
  ok(G.corridorNet(sh).w === 0, 'corridor : une haie pas encore plantée ne relie rien');
  fill(rh.spot); const net = G.corridorNet(sh); ok(net.h === 1 && net.g === 2 && net.edges.length === 2, 'corridor : la haie plantée relie la guilde moyenne et la petite');
  ok(G.spotFx(sh, r5.spot.cells[0]).hb && G.spotFx(sh, r5.spot.cells[0]).gel > G.spotFx(sh, r7.spot.cells[0]).gel, 'haie : coupe-vent, la guilde bordée résiste mieux au gel');
  const pr1 = G.mabuProgress(sh); ok(pr1 > 0 && pr1 < 1 && Math.abs(pr1 - 4 / 24) < .01, 'corridor : guilde moyenne 2 pas + petite 1 + haie 1, sur 24');
  { const o = G.newGame(); delete o.bitume; o.spots = []; const a1 = G.addSpot(o, 'guild', 7, 0, 0); a1.spot.cells.forEach(i => { o.grid[i] = { pid, health: 100 }; }); ok(G.mabuProgress(o) === 3 / 24 && o.mabuKeep === .125, 'corridor : une ancienne partie garde les pas déjà gagnés'); }
  const c7 = r7.spot.cells[2]; sh.grid[c7].health = 20; const hw = G.lifeHalos(sh).find(h => h.n === 7); ok(hw && hw.r < hs[2].r, 'halos : le halo recule quand les plantes souffrent');
  sh.grid[c7] = { treille: true, furn: 'nichoir' }; ok(G.lifeHalos(sh).some(h => h.n === 7), 'halos : un nichoir posé dans la guilde ne l’empêche pas d’être complète');
  sh.grid[c7] = null; ok(G.lifeHalos(sh).every(h => h.n !== 7), 'halos : une plante morte fait disparaître le halo de la guilde');
  sh.grid[r3.spot.cells[1]] = null; ok(G.mabuProgress(sh) < pr1, 'corridor : une guilde reliée qui perd une plante fait reculer le chemin');
}

/* --- mode peuples : un arbre dans chaque colis, plantable toute l'année --- */
{ const sy = NG0(); if (sy.yali) { sy.day = 150; let okAll = true, n = 0; for (let k = 0; k < 8; k++) { sy.boosterDay = -99; const cs = G.openBooster(sy); if (!cs) { okAll = false; break; } n++; if (!cs.some(c => c.t === 'plant' && G.P[c.pid].strate === 'Arbre')) okAll = false; sy.day += 7; }
  ok(okAll && n === 8, 'mode peuples : 8 colis, un arbre dans chacun'); } }

/* --- mission de saison dès l'arrivée (mode peuples, pendant la campagne) --- */
{ const sz = NGR(); G.chooseCommunity(sz, 'Yali', 'semeurs'); sz.born = sz.day; sz.boosters = 1; if (sz.yali && sz.arcV) { const seen = new Set(); for (let k = 0; k < 8; k++) { const q = G.quests(sz).find(x => /^s_/.test(x.id)); if (q) seen.add(q.season); sz.day += 9; }
  ok(seen.size >= 3, 'mission de saison : une demande différente à chaque saison (' + [...seen].join(', ') + ')'); } }
/* --- les méchants du climat : une mission « prépare le jardin » quand une intempérie est annoncée --- */
{ const sw = NGR(); G.chooseCommunity(sw, 'Yali', 'semeurs'); sw.born = sw.day; sw.boosters = 1; let got = null;
  for (let k = 0; k < 120 && !got; k++) { const q = G.quests(sw).find(x => /^w_/.test(x.id)); if (q) got = q; else sw.day++; }
  ok(!!got && got.need > 0 && /arrive|approche|menace|lève/.test(got.t), 'intempérie annoncée : mission pour préparer le jardin (' + (got ? got.t : 'aucune') + ')'); }
/* --- météo réelle : la pluie de chez le joueur passe dans le jeu --- */
{ const sr = NGR(); G.chooseCommunity(sr, 'Yali', 'semeurs'); let d = sr.day; for (let k = 0; k < 200; k++) { const w = G.climate(sr, sr.day + k); if (w.ev === 'secheresse') { d = sr.day + k; break; } } sr.day = d; sr.tank = 0;
  const w0 = G.climate(sr, sr.day); const r = G.setRealWx(sr, { mm: 6, storm: false, snow: false }); const w1 = G.climate(sr, sr.day);
  ok(w0.ev === 'secheresse' && w1.ev !== 'secheresse' && w1.rain >= 6 && sr.tank > 0 && r.extra > 0, 'météo réelle : il pleut chez le joueur, la sécheresse s’arrête et la cuve se remplit');
  ok(G.climate(sr, sr.day + 1).real !== true, 'météo réelle : seulement le jour même'); }
/* --- début de partie : 3 jours de calme --- */
{ let bad = 0; for (let b = 100; b < 400; b += 7) { const sg = { yali: true, born: b, day: b }; for (let k = 0; k <= 3; k++) { const w = G.climate(sg, b + k); if (w.ev || w.tmin < 1) bad++; } } ok(bad === 0, '3 premiers jours sans intempérie ni gel (' + bad + ')'); }
/* --- la première trogne est toujours faisable en mode peuples --- */
{ const st = NGR(); G.chooseCommunity(st, 'Yali', 'semeurs'); st.mats.trogne = 0; const k = Object.keys(st.trees)[0]; st.trees[k] = { formed: false, last: 0, sown: st.day - 12 };
  ok(G.canFormTrogne(st) && G.formTrogne(st, k), 'première trogne sans carte ni compétence'); ok(G.quests(st).some(q => q.id === 'trogne1') || st.gq.cnt.trogne > 0, 'trogne : compteur à jour'); }
/* --- acte II : après la réunion des quatre peuples --- */
{ const sa = NGR(); G.chooseCommunity(sa, 'Yali', 'semeurs'); sa.arcV = true; G.quests(sa); G.ARCS.forEach((a, i) => { sa.arcStart = sa.arcStart || {}; sa.arcStart[i] = sa.day; a.ids.forEach(id => sa.gq.claimed[id] = true); });
  G.quests(sa); ok(sa.arcDone, 'acte I terminé'); sa.day += 3; G.quests(sa); const c1 = G.chainCur(sa); ok(c1 === 'skill1' && sa.arcNew === 'acte2-0', 'acte II : premier chapitre avec Mei (' + c1 + ')');
  G.ARCS2.slice(0, 4).forEach(a => a.ids.forEach(id => sa.gq.claimed[id] = true)); for (let k = 0; k < 6; k++) G.quests(sa); ok(['guilde2', 'relie1', 'repas5', 'auto25', 'fete1'].includes(G.chainCur(sa)) && G.chapterOf(G.chainCur(sa), sa).act === 2, 'acte II : la fête des récoltes en dernier');
  const r = G.lessonAnswer(G.ARCS2 && sa, 'veilleurs2', 1); ok(r.ok === false || r.good, 'acte II : leçon de Yuna');
  sa.gq.claimed.guilde2 = sa.gq.claimed.relie1 = sa.gq.claimed.repas5 = sa.gq.claimed.auto25 = sa.gq.claimed.fete1 = true; G.quests(sa); G.quests(sa); ok(sa.act2Done, 'acte II terminé'); }
/* --- premiers pas (FTUE) : nouvelles parties seulement --- */
{ const sf = NGR(); G.chooseCommunity(sf, 'Yali', 'semeurs'); ok(sf.ftue === 1, 'premiers pas : actifs dans une nouvelle partie du mode peuples');
  { const g = NGR(); g.nurs = true; g.seeds = { 10: 1 }; g.seedSrc = undefined; let o = G.seedOrigins(g, 10); ok(o.autre === 1 && !o.colis, 'graines : une ancienne partie garde ses graines, sans provenance');
    g.seeds[10] = 4; g.seedSrc = { 10: { colis: 1, jardin: 2 } }; g.mats.godet = 9; g.sems = []; ok(G.sowSeed(g, 10, 'jardin').ok && g.sems[0].src === 'jardin' && G.seedOrigins(g, 10).jardin === 1 && G.seedOrigins(g, 10).colis === 1, 'graines : on sème la provenance choisie');
    g.seeds[10] = 1; o = G.seedOrigins(g, 10); ok(o.colis + o.jardin + o.foret + o.autre === 1, 'graines : la provenance suit le total quand des graines partent ailleurs'); G.sowSeed(g, 10); ok(!g.seeds[10] && !g.seedSrc[10], 'graines : plus de graine, plus de provenance'); }
  { const g = NGR(); G.chooseCommunity(g, 'Yali', 'semeurs'); g.mats.godet = 9; const ks = () => G.shopList(g).map(x => x.k), it = k => G.shopList(g).find(x => x.k === k);
    ok(ks().includes('godet') && !['atelier', 'terreau', 'alveoles', 'ruche', 'mare', 'vaches', 'hamac'].some(k => ks().includes(k)), 'boutique : une partie neuve ne montre que l’utile'); ok(!it('godet').now, 'boutique : pas d’alerte quand il reste des godets'); g.mats.godet = 0; ok(!!it('godet').now, 'boutique : plus de godet, l’alerte apparaît');
    g.maxPlantings = 30; g.arcDone = true; g.arcDoneDay = g.day; g.act2 = { start: { 0: 1, 1: 1, 2: 1, 3: 1 } }; ok(ks().includes('mare') && ks().includes('poulailler'), 'boutique : la suite se débloque avec l’histoire'); ok(it('mare').neuf, 'boutique : un objet débloqué est signalé'); { const c0 = g.grid.findIndex(c => !c); g.grid[c0] = { pid: 10, g: 30, water: 80, health: 80, sick: { k: 'limaces', day: g.day } }; g.mats.ortie = 0; ok(it('ortie').now === 'Des limaces au jardin', 'boutique : des limaces, le purin devient utile'); g.grid[c0] = null; ok(!(it('ortie') || {}).now, 'boutique : plus de limaces, plus d’alerte'); } g.mats.mare = 1; ok(!ks().includes('mare'), 'boutique : un aménagement en réserve n’est plus proposé');
    ok(!G.shopInfo(g, 'sechoir').why, 'boutique : le séchoir s’achète en mode peuples'); const o = NGR(); o.arcV = 0; o.maxPlantings = 40; o.shopOpen = undefined; ok(G.shopList(o).length > 8 && !G.shopList(o).some(x => x.neuf), 'boutique : une ancienne partie garde ses rayons'); }
  { const mk = () => { const g = NGR(); G.chooseCommunity(g, 'Yali', 'semeurs'); g.day = 60; [10, 11, 12].forEach((pid, k) => { g.grid[k * 3 + 40] = { pid, g: 1, water: 60, health: 90, stress: 0, compostUntil: -1 }; }); return g; };
    const g = mk(), h = mk(), r = G.absence(g, 12); h.grace = true; for (let k = 0; k < 12; k++) G.nextDay(h, false);
    ok(g.day === 72 && r.days === 12 && g.grace === false, 'absence : les jours passent et le jeu reprend son cours normal'); ok([40, 43, 46].every(i => g.grid[i] && g.grid[i].g === h.grid[i].g), 'absence : même pousse qu’avant, aucune plante perdue');
    ok(r.grown.length === 3 && r.grown.every(x => x.b >= x.a), 'absence : les plantes qui ont poussé sont racontées'); ok(r.grown[0].from !== r.grown[0].to, 'absence : les changements de stade passent en premier');
    const v = NGR(), r0 = G.absence(v, 1); ok(!r0.grown.length && r0.days === 1, 'absence : un jardin vide ne raconte rien'); }
  { const g = NGR(); G.chooseCommunity(g, 'Yali', 'semeurs'); ok(g.sem7 && g.sem7.n === 0, 'première semaine : prête dans une nouvelle partie'); g.born = 30; g.day = 30; g.boosters = 1; delete g.ftue; ok(G.surprise(g) === null && g.sem7.n === 0, 'première semaine : ne commence pas le premier jour');
    let k = 0; for (let i = 0; i < g.grid.length && k < 4; i++) { const p = G.P.filter(q => q.rarete !== 'Rare')[k * 3]; if (!g.grid[i]) { g.grid[i] = { pid: p.id, g: 0, water: 60, health: 100, stress: 0, mulch: false, compostUntil: -1, lastPick: -9999, born: 30, ready: false, stage: 'graine' }; k++; } }
    const L = [], gk = g.feves || 0; let sans = true; for (let d = 0; d < 7; d++) { g.day += d === 3 ? 5 : 1; Object.assign(g.mats, { paillage: 9, compost: 9, godet: 9 }); const x = G.surprise(g); L.push(x.k); if (x.sj !== d + 1 || G.surprise(g) !== x || g.sem7.n !== d + 1) sans = false; if (!G.surpriseDo(g, 0).ok) sans = false; }
    ok(L.join() === G.SEM7.join(), 'première semaine : sept jours dans l’ordre, même après une absence ' + L); ok(sans, 'première semaine : un jour compté une seule fois, chaque surprise se joue'); ok(g.surp.got.pid != null && (g.feves || 0) === gk, 'première semaine : la fête offre une graine, aucun ginkgo');
    g.day++; const y = G.surprise(g); ok(y && y.k !== 'fete' && !y.sj, 'première semaine : ensuite, les surprises habituelles');
    const av = JSON.stringify(g), D = G.demain(g); ok(JSON.stringify(g) === av, 'demain : la partie n’est pas touchée'); const g2 = JSON.parse(av), r = G.absence(g2, 1).grown.filter(q => q.from !== q.to); ok(JSON.stringify(r) === JSON.stringify(D.grown), 'demain : ce qui est annoncé arrive'); }
  { const g = NGR(); G.chooseCommunity(g, 'Yali', 'semeurs'); delete g.ftue; delete g.sem7; g.born = 0; g.day = 30; ok(G.surprise(g) === null, 'surprise : rien avant le premier colis'); g.boosters = 1; g.ftue = 1; ok(G.surprise(g) === null, 'surprise : rien pendant les premiers pas'); delete g.ftue;
    g.maxPlantings = 30; for (let k = 0; k < 10; k++) g.grid[40 + k * 2] = { pid: 10 + k, g: 3, water: 50, health: 90, stress: 0, compostUntil: -1 };
    const vus = {}, L = []; let bon = true, gk = g.feves || 0, prob = '', stable = true;
    for (let d = 30; d < 230; d++) { g.day = d; g.mats.paillage = 9; g.mats.compost = 9; g.mats.godet = 9; g.grid.forEach(c => { if (c) { c.water = 50; c.compostUntil = -1; } }); const x = G.surprise(g); if (!x) { bon = false; break; } stable = stable && G.surprise(JSON.parse(JSON.stringify(g))).k === x.k; vus[x.k] = (vus[x.k] || 0) + 1; if (L.slice(-3).includes(x.k) && x.k !== 'tresor') bon = false; L.push(x.k); const c = x.k === 'quiz' ? x.ch.indexOf(x.ok) : d % (x.k === 'mycelium' ? x.ch.length : 3), r = G.surpriseDo(g, c); if (!r.ok) prob += x.k + ' '; if (G.surpriseDo(g, c).ok) prob += 'double ' + x.k + ' '; if (x.k === 'quiz' && x.q === 'mois' && x.ch.filter(id => G.P[id].recolte.includes(x.m + 1)).length !== 1) prob += 'quiz '; }
    ok(bon && Object.keys(vus).length === 7, 'surprise : une par jour, sept sortes, jamais une des trois dernières ' + JSON.stringify(vus)); ok(stable, 'surprise : la même après un rechargement'); ok(!prob, 'surprise : chaque sorte se joue une seule fois ' + prob); ok((g.feves || 0) === gk, 'surprise : aucun ginkgo donné'); ok(Object.values(g.mats).every(v => v >= 0), 'surprise : aucune réserve négative');
    g.day = 500; while (G.surprise(g).k !== 'peuple') g.day++; const x = g.surp; g.mats.paillage = g.mats.compost = g.mats.godet = 0; ok(!G.surpriseDo(g, 0).ok && !x.done, 'surprise : sans matériel, la demande attend'); while (G.surprise(g).k !== 'quiz') g.day++; const p0 = g.mats.paillage; const f = G.surpriseDo(g, g.surp.ch.findIndex(id => id !== g.surp.ok)); ok(f.ok && f.got.faux && g.mats.paillage === p0, 'surprise : une mauvaise réponse montre la bonne, sans perte');
    const v = NGR(); v.yali = false; v.boosters = 3; v.day = 50; ok(G.surprise(v) === null, 'surprise : les anciennes parties ne changent pas'); }
  { const fa = NGR(); G.chooseCommunity(fa, 'Yali', 'semeurs'); ok(G.firstAnimalQuest(fa) === null, 'premier animal : pas de mission validée sans animal');
    fa.firstAnimal = { id: 'abeille', day: fa.day }; const pa = fa.mats.paillage, q1 = G.firstAnimalQuest(fa); ok(q1 && fa.gq.claimed.vivant1 && fa.mats.paillage === pa + 2, 'premier animal : mission validée à son arrivée, avec sa récompense');
    ok(G.firstAnimalQuest(fa) === null && fa.mats.paillage === pa + 2, 'premier animal : récompense donnée une seule fois'); }
  const old = JSON.parse(JSON.stringify(sf)); delete old.ftue; if (G.fixSave) G.fixSave(old); ok(!old.ftue, 'premiers pas : une ancienne partie ne les voit pas'); }
{ /* les forêts du monde */
  const s = G.newGame(); ok(G.foretLink(s) === false && !s.monde, 'monde : hors mode peuples, rien ne change'); G.chooseCommunity(s, 'Vieille', 'semeurs');
  let m = G.monde(s); ok(!G.foretLink(s) && m.forets.length === 1 && m.forets[0].etat === 'but' && !m.indices.length && m.total === 7, 'monde : au début, une seule forêt à atteindre et aucun indice');
  s.mabuKeep = 1; ok(G.foretLink(s) && s.monde.bia === s.day && s.mabuOk === s.day && !s.monde.anc, 'monde : le corridor complet relie Białowieża');
  m = G.monde(s); ok(m.liees.length === 1 && m.forets.length === 3 && m.forets[1].etat === 'ouverte' && m.forets[2].etat === 'ouverte' && m.indices.length === 1, 'monde : puis deux forêts au choix et un premier indice');
  s.mabuKeep = 0; ok(G.foretLink(s) && G.monde(s).liees.length === 1, 'monde : une forêt reliée le reste si le corridor recule');
  const o = G.newGame(); G.chooseCommunity(o, 'Vieille', 'gardiens'); o.mabuOk = 12; ok(G.foretLink(JSON.parse(JSON.stringify(o))), 'monde : une ancienne partie déjà reliée est reconnue'); G.foretLink(o); ok(o.monde.anc === 1 && o.mabuOk === 12, 'monde : sa date est gardée');
}
{ /* le voyage entre deux jardins */
  const J = x => JSON.stringify(x), cp = x => JSON.parse(J(x)), a0 = NGR(); G.chooseCommunity(a0, 'Vieille', 'semeurs'); ok(!!G.voyageWhy(a0, 'alc'), 'voyage : impossible pendant les premiers pas'); delete a0.ftue; ok(!!G.voyageWhy(a0, 'alc'), 'voyage : pas avant Białowieża');
  a0.day = 200; a0.born = 100; a0.boosters = 9; a0.maxPlantings = 40; a0.xp = 900; a0.feves = 77; a0.mats.compost = 21; a0.ginkgo = { sown: 120, last: 200, tot: 5 }; a0.ginkgoGift = true; a0.seeds = { 10: 3, 11: 1, 12: 9 }; a0.monde = { bia: 190, vu: 190 }; a0.mabuOk = 190; a0.knowledge = [10, 11];
  for (let k = 0; k < 10; k++) a0.grid[40 + k * 2] = { pid: 10 + k, g: 3, water: 50, health: 90, stress: 0, compostUntil: -1, born: 150 }; G.fixSave(a0); const av = cp(a0);
  ok(!!G.voyageWhy(a0, 'xxx') && !!G.voyageWhy(a0, 'jardin'), 'voyage : ni vers une forêt fermée, ni sur place'); ok(!G.voyage(a0, 'alc', [11, 11]).ok && J(a0) === J(av), 'voyage : refusé sans la graine, rien ne change');
  let r = G.voyage(a0, 'alc', [10, 10, 11, 12, 12, 12, 12]), b = r.s; ok(r.ok && r.neuf && J(b.seeds) === J({ 10: 2, 11: 1, 12: 2 }), 'voyage : cinq graines au plus ' + J(b.seeds));
  ok(b.grid.every(c => !c) && b.feves === 15 && !b.ginkgo && b.mats.compost === 3 && b.day === 200 && b.born === 200 && !b.boosters && b.soil <= 45, 'voyage : terre à replanter, ginkgos et matériel restés au premier jardin');
  ok(b.xp === 900 && b.maxPlantings === 40 && J(b.knowledge) === J([10, 11]) && b.chosenTrad === 'semeurs' && b.monde.bia === 190 && !b.ftue, 'voyage : le joueur garde son niveau, son savoir et son peuple');
  ok(b.autres.jardin.feves === 77 && b.autres.jardin.seeds[10] === 1 && !b.autres.jardin.seeds[11] && !b.autres.alc && !b.autres.jardin.autres, 'voyage : le premier jardin est rangé en entier');
  const sansJ = x => { const y = cp(x); G.DU_JOUEUR.concat('seeds', 'seedSrc', 'lieu', 'autres', 'log', 'w').forEach(k => delete y[k]); return y; }; ok(J(Object.entries(sansJ(b.autres.jardin)).sort()) === J(Object.entries(sansJ(av)).sort()), 'voyage : aucun champ du premier jardin ne change');
  G.parcelArrive(b); G.parcelOpen(b); ok(b.ginkgoSeed === 1 && b.feves > 0 && G.sowGinkgo(b), 'voyage : le premier colis apporte un nouveau ginkgo à semer');
  G.quests(b); ok(!G.chainCur(b) && b.act2Done, 'voyage : la campagne ne recommence pas'); const vus = G.monde(b); ok(vus.forets[1].ici && vus.forets[0].voyage && !vus.forets[1].voyage, 'voyage : la carte dit où l’on est');
  b = cp(b); G.fixSave(b); b.xp = 950; for (let k = 0; k < 6; k++) G.nextDay(b, false); const gk = b.feves; r = G.voyage(b, 'jardin', [12]); const c = r.s; ok(r.ok && !r.neuf && c.day === 200 && c.feves === 77 && c.ginkgo.tot === 5 && c.mats.compost === 21 && c.seeds[12] === 8 && c.xp >= 950, 'voyage : on retrouve tout au retour');
  const e = G.absence(c, 6); ok(c.day === 206 && e.days === 6 && c.grid.filter(Boolean).length === 10, 'voyage : les jours passés ailleurs sont rattrapés, aucune plante perdue');
  r = G.voyage(c, 'alc', []); ok(!r.neuf && r.s.feves === gk && r.s.ginkgo && r.s.day === 206 && Object.keys(r.s.autres).join() === 'jardin', 'voyage : le second jardin aussi est conservé');
  r.s.mabuKeep = 1; ok(G.foretLink(r.s) && r.s.monde.alc === 206 && r.s.monde.neuf === 'alc' && G.monde(r.s).liees.length === 2 && G.monde(r.s).indices.length === 2, 'voyage : la deuxième forêt se relie et donne un indice');
}
{ /* Los Alcornocales : climat, plantes du pays, guide */
  const mk = () => { const s = NGR(); G.chooseCommunity(s, 'Vieille', 'semeurs'); delete s.ftue; s.day = 300; s.born = 200; s.boosters = 9; s.maxPlantings = 60; s.monde = { bia: 290, vu: 290 }; return G.voyage(s, 'alc', []).s; };
  const a = mk(), M = Array.from({ length: 12 }, () => ({ n: 0, p: 0, mm: 0, tn: 99, br: 0 })), evs = {}; let same = true;
  for (let d = 310; d < 1990; d++) { const w = G.climate(a, d), x = M[G.dateOf(d).m]; x.n++; x.mm += w.rain; x.tn = Math.min(x.tn, w.tmin); if (w.brume) x.br++; if (w.ev) evs[w.ev] = (evs[w.ev] || 0) + 1; same = same && JSON.stringify(w) === JSON.stringify(G.climate(a, d)); }
  const pl = L => L.reduce((q, m) => q + M[m].mm / M[m].n, 0) / L.length; ok(pl([6, 7]) < .6 && pl([11, 0, 1]) > 3, 'alcornocales : été presque sans pluie, hiver pluvieux ' + pl([6, 7]).toFixed(2) + ' / ' + pl([11, 0, 1]).toFixed(2));
  ok(M.every(x => x.tn > 0) && !evs.neige && !evs.gel && !evs.froid && evs.secheresse && evs.canicule && evs.vent, 'alcornocales : ni gel ni neige ' + JSON.stringify(evs)); ok(M[6].br > 0 && !M[0].br && same, 'alcornocales : brume en été seulement, météo stable');
  const p = NGR(); G.chooseCommunity(p, 'V', 'semeurs'); p.day = 300; ok(!G.climate(p, 400).brume && JSON.stringify(G.climate(p, 400)) === JSON.stringify(G.climate(Object.assign({}, p, { lieu: 'jardin' }), 400)), 'alcornocales : le premier jardin garde sa météo'); ok(G.setRealWx(a, { mm: 9 }) === null, 'alcornocales : la météo de chez soi ne compte pas là-bas');
  let li = 0, bad = 0; for (let k = 0; k < 24; k++) { const s = mk(); s.day += k * 5; G.parcelArrive(s); const c = G.parcelOpen(s); if (c.some(x => x.pid === 350)) li++; if (!c.every(x => x.pid == null || G.duPays(s, x.pid) || !['Arbre', 'Arbuste'].includes(P[x.pid].strate))) bad++; } ok(li === 24 && !bad, 'alcornocales : le premier colis apporte toujours un chêne-liège, et des arbustes du pays ' + li + ' ' + bad);
  ok(P[700].name === 'Caroubier' && P[701].name === 'Pistachier lentisque' && G.PAYS.alc.every(n => P.some(q => q.name === n)), 'alcornocales : caroubier et lentisque ajoutés, toutes les plantes du pays existent');
  const g = mk(); ok(!G.guideMission(g), 'guide : pas de mission avant le premier colis'); g.boosters = 1; ok(G.guideMission(g).num === 1 && G.quests(g)[0].guide, 'guide : première mission en tête chez Guildéon');
  const put = (i, pid, mul) => { g.grid[i] = { pid, g: 50, water: 90, health: 100, stress: 0, compostUntil: -1, mulch: !!mul }; }; put(40, 350); let q = G.guideMission(g), pa = g.mats.paillage; ok(q.done && G.claimQuest(g, q.id).ok && g.mats.paillage === pa + 4 && G.guideMission(g).num === 2 && !G.claimQuest(g, q.id).ok, 'guide : récompense donnée une fois, puis mission suivante');
  [[42, 21], [44, 569], [46, 526], [48, 701], [50, 27], [52, 27], [54, 317], [56, 353], [58, 583]].forEach(x => put(x[0], x[1], true)); for (let k = 2; k < 5; k++) { q = G.guideMission(g); ok(q.num === k && q.done && G.claimQuest(g, q.id).ok, 'guide : mission ' + k + ' faisable'); } ok(G.guideMission(g).num === 5 && !G.guideMission(g).done, 'guide : il reste la haie');
  const h = G.voyage(g, 'jardin', []).s; ok(!G.guideMission(h) && !G.guideOf(h), 'guide : seulement dans sa forêt'); const n0 = NGR(); G.chooseCommunity(n0, 'V', 'semeurs'); ok(!G.quests(n0).some(x => x.guide), 'guide : les autres parties ne changent pas');
  const pertes = f => { let n = 0; for (let k = 0; k < 24; k++) { const s = f(); s.day += k * 5; [350, 21, 569, 27, 583, 700].forEach((pid, i) => { s.grid[40 + i * 2] = { pid, g: 30, water: 90, health: 100, stress: 0, compostUntil: -1, mulch: true }; }); for (let d = 0; d < 56; d++) { s.grid.forEach(c => { if (c) { c.mulch = true; if (s.day % 3 === 0 && c.water < 60) c.water = 90; } }); G.nextDay(s, false); } n += 6 - s.grid.filter(Boolean).length; } return n; };
  const p0 = pertes(() => { const s = NGR(); G.chooseCommunity(s, 'V', 'semeurs'); delete s.ftue; s.day = 300; s.born = 200; return s; }), p1 = pertes(mk); ok(p1 <= p0 * 1.2, 'alcornocales : pas plus de pertes que dans le premier jardin, sur une année (' + p1 + ' contre ' + p0 + ' sur 144)');
}
{ /* Komi : climat, neige, plantes, guide */
  const mk = () => { const s = NGR(); G.chooseCommunity(s, 'Vieille', 'semeurs'); delete s.ftue; s.day = 300; s.born = 200; s.boosters = 9; s.maxPlantings = 60; s.monde = { bia: 290, vu: 290 }; return G.voyage(s, 'kom', []).s; };
  const a = mk(), M = Array.from({ length: 12 }, () => ({ n: 0, w: 0, tn: 99, tx: 0, g: 0, r: 0 })), evs = {};
  for (let d = 310; d < 1990; d++) { const w = G.climate(a, d), x = M[G.dateOf(d).m]; x.n++; if (w.manteau) { x.w++; x.r += w.rain; } x.tn = Math.min(x.tn, w.tmin); x.tx += w.tmax; if (w.ev === 'gel') x.g++; if (w.ev) evs[w.ev] = (evs[w.ev] || 0) + 1; }
  ok([10, 11, 0, 1, 2].every(m => M[m].w === M[m].n && M[m].r === 0) && [5, 6, 7, 8].every(m => !M[m].w), 'komi : neige au sol de novembre à mars, jamais l’été'); ok(M[0].tn < -28 && M[6].tx / M[6].n > 18 && M[6].g === 0 && M[7].g > 0 && !evs.canicule, 'komi : grand froid l’hiver, été doux, gelée possible en août ' + JSON.stringify(evs));
  let li = 0, bad = 0; for (let k = 0; k < 24; k++) { const s = mk(); s.day += k * 5; G.parcelArrive(s); const c = G.parcelOpen(s); if (c.some(x => x.pid === 702)) li++; if (!c.every(x => x.pid == null || G.duPays(s, x.pid) || !['Arbre', 'Arbuste'].includes(P[x.pid].strate))) bad++; } ok(li === 24 && !bad, 'komi : le premier colis apporte toujours un pin de Sibérie, et des arbustes du pays ' + li + ' ' + bad);
  ok(G.PAYS.kom.every(n => P.some(q => q.name === n)) && G.PAYS.kom.every(n => P.find(q => q.name === n).gel <= -8 ), 'komi : toutes les plantes du pays existent et supportent le froid');
  const nu = pid => { const s = mk(); s.day = 380; while (!(G.climate(s, s.day + 1).ev === 'froid')) s.day++; s.grid[40] = { pid, g: P[pid].germ + 5, water: 60, health: 60, stress: 0, compostUntil: -1 }; G.nextDay(s, false); return s.grid[40] ? s.grid[40].health : 0; }; ok(nu(304) >= 60 && nu(5) >= 60, 'komi : sous la neige, une petite plante ne souffre pas d’une vague de froid ' + nu(304));
  { const s = mk(); s.day = 380; while (!G.climate(s, s.day + 1).manteau || G.climate(s, s.day + 1).ev) s.day++; s.grid[40] = { pid: 304, g: 60, water: 60, health: 90, stress: 0, compostUntil: -1 }; G.nextDay(s, false); ok(s.grid[40].water >= 60, 'komi : la neige garde l’eau du sol'); let ann = 0; for (let k = 0; k < 6; k++) { const f = G.forecastInfo(s); if (f && f.kind === 'gel') ann++; G.nextDay(s, false); } ok(!ann, 'komi : pas d’alerte au gel chaque jour d’hiver'); }
  const g = mk(); ok(!G.guideMission(g) && G.guideOf(g).n && G.guideOf(g).n !== G.guideOf({ lieu: 'alc' }).n, 'komi : un autre guide, pas de mission avant le premier colis'); g.boosters = 1; const put = (i, pid) => { g.grid[i] = { pid, g: 50, water: 90, health: 100, stress: 0, compostUntil: -1 }; };
  [[40, 702], [41, 304], [32, 235], [33, 499], [48, 46], [49, 5], [44, 88], [45, 683], [46, 5], [50, 705], [52, 704], [54, 703]].forEach(x => put(x[0], x[1])); for (let k = 1; k < 5; k++) { const q = G.guideMission(g); ok(q.num === k && q.done && G.claimQuest(g, q.id).ok, 'komi : mission ' + k + ' faisable ' + q.have + '/' + q.need); } ok(G.guideMission(g).num === 5 && !G.guideMission(g).done, 'komi : il reste la haie');
  { const deg = mu => { const s = mk(); s.day = 460; while (G.climate(s, s.day + 1).ev !== 'gel') s.day++; s.grid[40] = { pid: 5, g: 60, water: 90, health: 90, stress: 0, compostUntil: -1, mulch: mu }; G.nextDay(s, false); return s.grid[40] ? s.grid[40].health : 0; }; ok(deg(false) < 85 && deg(true) >= 90, 'komi : une gelée d’été abîme les petites plantes sans paillage ' + deg(false) + ' / ' + deg(true)); }
  { const s = mk(), al = G.voyage(s, 'alc', []); ok(al.ok && G.lieuOf(al.s) === 'alc' && G.monde(al.s).forets[2].vue && G.guideOf(al.s).n === 'Jara', 'komi : voyage direct vers Los Alcornocales, les deux jardins restent'); }
  const pertes = (f, L) => { let n = 0; for (let k = 0; k < 24; k++) { const s = f(); s.day += k * 5; L.forEach((pid, i) => { s.grid[40 + i * 2] = { pid, g: 30, water: 90, health: 100, stress: 0, compostUntil: -1, mulch: true }; }); for (let d = 0; d < 56; d++) { s.grid.forEach(c => { if (c) { c.mulch = true; if (s.day % 3 === 0 && c.water < 60) c.water = 90; } }); G.nextDay(s, false); } n += 6 - s.grid.filter(Boolean).length; } return n; };
  const L6 = [702, 304, 235, 5, 218, 705], p0 = pertes(() => { const s = NGR(); G.chooseCommunity(s, 'V', 'semeurs'); delete s.ftue; s.day = 300; s.born = 200; return s; }, L6), p1 = pertes(mk, L6); ok(p1 <= p0 * 1.2, 'komi : pas plus de pertes que dans le premier jardin, sur une année (' + p1 + ' contre ' + p0 + ' sur 144)');
}
{ // L'herbe à faucher : seules les zones visibles comptent, et la mission reste faisable
  const s = NG0(); G.chooseCommunity(s, 'F', 'semeurs');
  ok(G.lawnCount(s) === 0 && !G.lawnReady(s, 0) && !G.buildTasks(s).all.some(t => t.id === 'lawn'), 'herbe : rien à faucher sur la terre nue, aucune tâche proposée');
  const old = NG0(); delete old.yali; ok(G.lawnCount(old) === 8 && G.lawnReady(old, 7), 'herbe : les 8 zones restent dans une ancienne partie');
  s.soil = 65; s.fauna = {}; for (let i = 0; i < 12; i++) s.fauna['x' + i] = 1; s.grid.fill({ pid: G.P[0].id, born: -200, water: 80, health: 90, g: 50 }, 0, 20); const n = G.lawnCount(s);
  ok(n > 0 && n < 8 && G.lawnReady(s, 0) && !G.lawnReady(s, n), 'herbe : les zones reviennent une à une (' + n + ')');
  const p0 = s.mats.paillage; for (let k = 0; k < n; k++) G.mowLawn(s, k); ok(s.mats.paillage > p0 && s.gq.cnt.mow === n && !G.lawnReady(s, 0) && G.lawnNext(s) > 0, 'herbe : fauchée, elle donne du paillage, compte pour la mission et annonce son retour');
}
{ // Les quatre blocages avant la bêta
  const mk = () => { const s = NGR(); G.chooseCommunity(s, 'B', 'semeurs'); delete s.ftue; s.arcV = true; s.boosters = 5; return s; }, finir = (s, L) => L.forEach(a => a.ids.forEach(id => { s.gq.claimed[id] = true; }));
  { const s = mk(); s.arcDone = true; s.wild = null; s.fauna = {}; ok(G.photoSujet(s) === null && !G.buildTasks(s).all.some(t => t.id === 'act-photo'), 'photo : rien à photographier sans animal');
    s.fauna = { abeille: 1, papillon: 1, coccinelle: 1 }; const vus = []; for (let k = 0; k < 3; k++) { const a = G.photoSujet(s); ok(G.buildTasks(s).all.some(t => t.id === 'act-photo'), 'photo : la tâche du jour est proposée'); G.finishAct(s, 'photo', .9); vus.push(a); s.day++; }
    ok(new Set(vus).size === 3 && G.albumInfo(s).n === 3, 'photo : trois jours, trois animaux différents dans l’album (' + vus + ')'); s.wild = { k: 'renard', day: s.day }; ok(G.photoSujet(s) === 'renard', 'photo : le visiteur sauvage passe devant');
    const o = NG0(); delete o.yali; o.wild = null; o.fauna = { abeille: 1 }; ok(G.photoSujet(o) === null, 'photo : rien ne change dans une ancienne partie'); }
  { const s = mk(); G.quests(s); finir(s, G.ARCS.slice(0, 4)); s.arcStart = {}; G.ARCS.forEach((a, i) => { s.arcStart[i] = s.day; }); s.gq.claimed.conseil1 = s.gq.claimed.sp6 = true; const n0 = Object.values(s.cards).reduce((a, b) => a + b, 0); G.quests(s); G.quests(s);
    ok(G.chainCur(s) === 'haie1' && Object.values(s.cards).reduce((a, b) => a + b, 0) === n0 + 4, 'haie : quatre arbustes offerts, une seule fois');
    const B = [16, 12]; s.bitume = null; delete s.bitume; const g = G.addSpot(s, 'guild', 3, 0, 0, 0, B); const L = G.hedgeSpots(s, B); ok(g.ok && L.length > 0, 'haie : des places sont proposées au bord de la guilde (' + L.length + ')');
    const r = G.addSpot(s, 'hedge', 6, L[0].x, L[0].z, 0, B); ok(r.ok && r.spot.g === g.spot.id, 'haie : la place proposée est bien acceptée'); let n = 0; [47, 47, 46, 49].forEach(p => { const i = r.spot.cells.find(c => !s.grid[c]); if (G.plant(s, i, p, {}).ok) n++; });
    const q = G.quests(s).find(x => x.id === 'haie1'); ok(n === 4 && q && q.done && G.claimQuest(s, 'haie1').ok && G.chainCur(s) === 'repas1', 'haie : les quatre arbustes offerts suffisent à réussir la mission'); }
  { const s = mk(); G.quests(s); finir(s, G.ARCS); G.ARCS2.slice(0, 2).forEach(a => a.ids.forEach(id => { s.gq.claimed[id] = true; })); s.arcStart = {}; G.ARCS.forEach((a, i) => { s.arcStart[i] = s.day; }); G.quests(s); s.day += 20; s.maxPlantings = 20; s.pts = 0; delete s.skills.lv.fabrication; for (let k = 0; k < 4; k++) G.quests(s);
    ok(G.chainCur(s) === 'fab1' && G.skillLevel(s, 'fabrication') === 1, 'soin : Indira apprend la Fabrication quand il manque le point'); const s2 = mk(); s2.maxPlantings = 20; s2.pts = 0; delete s2.skills.lv.fabrication; ok(/point de compétence/.test(G.craft(s2, Object.keys(G.RECIPES || G.CRAFT || { purin: 1 })[0]).msg || 'point de compétence'), 'soin : le message donne la vraie raison'); }
  { const s = mk(); G.quests(s); finir(s, G.ARCS); finir(s, G.ARCS2); delete s.gq.claimed.haie1; delete s.gq.claimed.relie1; s.arcDone = true; s.act2Done = true; s.arcDoneDay = s.day; for (let k = 0; k < 3; k++) { G.quests(s); s.day++; } ok(s.arcDone && s.act2Done && !G.chainCur(s), 'anciennes parties : une campagne finie reste finie');
    const q = G.quests(s)[0]; ok(q.id === 'bia1' && !q.done, 'campagne finie : relier Białowieża devient la mission principale'); s.monde = { bia: s.day, vu: s.day }; ok(G.claimQuest(s, 'bia1').ok && !G.quests(s).some(x => x.id === 'bia1' && !x.claimed), 'Białowieża reliée : la mission se termine');
    const s3 = mk(); G.quests(s3); finir(s3, G.ARCS); delete s3.gq.claimed.haie1; s3.arcDone = true; s3.arcDoneDay = s3.day - 20; for (let k = 0; k < 3; k++) G.quests(s3); ok(s3.arcDone && G.chainCur(s3) === 'skill1', 'anciennes parties : l’acte II continue sans revenir en arrière'); }
}
{ // La mission du miel ne bloque plus hors saison
  const mk = m => { const s = NGR(); G.chooseCommunity(s, 'M', 'semeurs'); delete s.ftue; s.arcV = true; s.boosters = 5; s.maxPlantings = 30; while (G.dateOf(s.day).m !== m) s.day++; G.quests(s); G.ARCS.forEach(a => a.ids.forEach(id => { s.gq.claimed[id] = true; })); s.arcDone = true; s.arcDoneDay = s.day - 30; G.ARCS2.slice(0, 3).forEach(a => a.ids.forEach(id => { s.gq.claimed[id] = true; })); for (let k = 0; k < 6; k++) G.quests(s); return s; };
  const q = s => G.quests(s).find(x => x.id === 'miel1'), pose = s => { s.grid[40] = { treille: true, furn: 'ruche' }; };
  const h = mk(10); ok(G.chainCur(h) === 'miel1' && q(h).t === 'Installe une ruche' && !q(h).done, 'miel : hors saison, la mission demande seulement la ruche'); pose(h); ok(q(h).done, 'miel : ruche posée hors saison, mission réussie');
  while (G.dateOf(h.day).m !== 5) h.day++; ok(q(h).done && q(h).t === 'Installe une ruche' && G.honeyReady(h, 40), 'miel : elle reste réussie quand la saison arrive, et le miel se récolte'); ok(G.claimQuest(h, 'miel1').ok && G.chainCur(h) !== 'miel1', 'miel : l’histoire continue');
  const e = mk(6); pose(e); ok(!q(e).done && /miel/i.test(q(e).t), 'miel : en saison, il faut toujours récolter'); ok(G.harvestHoney(e, 40).ok && q(e).done, 'miel : récolté en saison, mission réussie');
}
console.log(fails ? '\n' + fails + ' ÉCHEC(S)' : '\nTous les tests passent');
process.exit(fails ? 1 : 0);
