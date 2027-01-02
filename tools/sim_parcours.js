// Parcours du joueur (Claude, 20 déc. 2026) : même joueur robot que sim_mois.js, qui suit en plus les missions de Guildéon et fait les activités du jour, et qui écrit la chronologie de la découverte du jeu (missions, peuples, nouvelles mécaniques). Dérivé de : Joueur robot (Claude, 20 déc. 2026) : joue une nouvelle partie en mode peuples pendant des mois au rythme réel (1 jour de jeu = 1 jour réel) et mesure l’économie, la place, la difficulté et les quêtes. N’écrit rien dans Supabase.
const fs = require('fs'), path = require('path');
// Usage : node tools/sim_mois.js [assidu|regulier|weekend|vacances|decroche|negligent] [jours=180] [peuple=semeurs]
const ROOT = path.join(__dirname, '..'), PROFILE = process.argv[2] || 'assidu', DAYS = +(process.argv[3] || 180), TRAD = process.argv[4] || 'semeurs';
const E = require(path.join(ROOT, 'src/engine.js'));
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/plants2.json'), 'utf8'));
const G = E.make(P); G.setRhythm(true);
const realNow = Date.now; let fakeNow = Date.UTC(2026, 11, 20, 9); Date.now = () => fakeNow;
const B = [17, 15];
let s = G.newGame();
const rd0 = G.dayOfDate(2026, 11, 20); s.day = rd0 - 1; s.born = rd0 - 1; G.nextDay(s, false);
G.chooseCommunity(s, 'Robot', TRAD);
const present = d => PROFILE === 'assidu' ? true : PROFILE === 'regulier' ? d % 2 === 0 : PROFILE === 'weekend' ? (d % 7 === 5 || d % 7 === 6) : PROFILE === 'vacances' ? !(d >= 40 && d < 61) : PROFILE === 'decroche' ? (d < 14 || d % 10 === 0) : PROFILE === 'negligent' ? true : true;
const M = { deaths: 0, harvestKg: 0, ginkgoEarned: 0, ginkgoSpent: 0, questsClaimed: [], shop: {}, blocked: {}, events: {}, plantFail: {}, noGodet: 0, noSpot: 0, seedsWasted: 0, cardsStuck: 0, firstHarvest: null, firstFauna: null, chainLog: [] , pochettes: 0, wx: {}};
const block = k => M.blocked[k] = (M.blocked[k] || 0) + 1;
function placeSpot() {
  // privilégie une guilde 7, sinon 5, puis 3, sinon une butte
  for (const [t, n] of [['guild', 7], ['guild', 5], ['guild', 3], ['butte', 6], ['single', 1]]) {
    const c = G.spotCands(s, t, n, B); if (c.length) { const r = G.addSpot(s, t, n, c[0][0], c[0][1], 0, B); if (r.ok) return true; }
  }
  return false;
}
function freeSpotCells() { const out = []; (s.spots || []).forEach(sp => sp.cells.forEach(i => { if (!s.grid[i] && !(s.pq || []).some(q => q.i === i)) out.push(i); })); return out; }
/* la mission de la haie : au bord d'une guilde, avec les arbustes offerts */
function haie() {
  G.quests(s); if (!['haie1', 'relie1'].includes(G.chainCur(s))) return; const plein = o => o.cells.filter(i => s.grid[i]).length >= 4;
  let h = (s.spots || []).find(o => o.t === 'hedge' && !o.b && !plein(o)); if (!h) { const p = G.hedgeSpots(s, B)[0], r = p && G.addSpot(s, 'hedge', 6, p.x, p.z, 0, B); if (!r || !r.ok) { block('haie sans place'); return; } h = r.spot; }
  h.cells.forEach(i => { if (!s.grid[i]) for (const pid of Object.keys(s.cards).map(Number)) if (s.cards[pid] > 0 && G.plantCheck(s, i, pid).ok) { G.plant(s, i, pid, {}); break; } });
}
function plantAll() {
  haie();
  let n = 0;
  for (let guard = 0; guard < 60; guard++) {
    const pids = Object.keys(s.cards).map(Number).filter(p => s.cards[p] > 0); if (!pids.length) break;
    let did = false;
    for (const pid of pids) {
      let cells = freeSpotCells(); if (!cells.length) { if (!placeSpot()) { M.noSpot++; return n; } cells = freeSpotCells(); }
      let ok = false, lastMsg = '';
      for (const i of cells) { const c = G.plantCheck(s, i, pid); if (c.ok) { const r = G.plant(s, i, pid, { noyau: false }); if (r && r.ok !== false) { ok = true; n++; break; } else lastMsg = r && r.msg; } else lastMsg = c.msg; }
      if (!ok && lastMsg) { // essaie un nouvel emplacement si la strate ne convient pas
        if (/accueille|butte/.test(lastMsg) && placeSpot()) { for (const i of freeSpotCells()) { if (G.plantCheck(s, i, pid).ok && G.plant(s, i, pid).ok !== false) { ok = true; n++; break; } } }
        if (!ok) { const k = lastMsg.replace(/ pour .*| \(.*|[0-9]+/g, '').slice(0, 60); M.plantFail[k] = (M.plantFail[k] || 0) + 1; const st = P[pid].strate; M.failStrate = M.failStrate || {}; M.failStrate[st+(/saison/.test(lastMsg)?' (saison)':'')] = (M.failStrate[st+(/saison/.test(lastMsg)?' (saison)':'')]||0)+1; }
      }
      if (ok) did = true;
    }
    if (!did) break;
  }
  return n;
}
const SEEN = {}, TSEEN = {}, TL = []; let lastFeves = s.feves || 0; const weekly = []; const SRC = {};
const wrap = (name, tag) => { const f = G[name]; G[name] = function (...a) { const b = s.feves || 0; const r = f.apply(this, a); const dlt = (s.feves || 0) - b; if (dlt > 0) SRC[tag || name] = (SRC[tag || name] || 0) + dlt; return r; }; };
['claimQuest','harvestGinkgo','parcelOpen','learn','cook','runTask','collectSems','dailySeeds'].forEach(n => wrap(n));
const nd0 = G.nextDay; G.nextDay = function (...a) { const b = s.feves || 0; const r = nd0.apply(this, a); const dlt = (s.feves||0)-b; if (dlt>0) SRC.nextDay=(SRC.nextDay||0)+dlt; return r; };
for (let d = 0; d < DAYS; d++) {
  fakeNow += 86400000;
  if (present(d)) {
    G.dailySeeds(s);
    if (G.parcelArrive(s) || s.parcel) { const c = G.parcelOpen(s); if (!c) block('colis non ouvrable'); }
    // nursery : récupérer les levées, semer les graines
    G.collectSems(s);
    // acheter des godets si besoin et possible
    const seedsN = G.seedsTotal(s);
    while (seedsN > 0 && (s.mats.godet || 0) < 2 && (s.feves || 0) >= 12) { const r = G.shopBuy(s, 'godet'); if (!r || r.ok === false) break; M.shop.godet = (M.shop.godet || 0) + 1; M.ginkgoSpent += 4; }
    for (const pid of Object.keys(s.seeds || {}).map(Number)) { while (s.seeds[pid] > 0) { const r = G.sowSeed(s, pid); if (!r.ok) { if (/godet \(/.test(r.msg)) M.noGodet++; break; } } }
    plantAll();
    // tâches
    for (let pass = 0; pass < 2; pass++) {
      const T = G.buildTasks(s).all;
      for (const t of T) { const ty = t.act.type; if (['booster', 'sow', 'act', 'mg', 'cook', 'learn'].includes(ty)) continue; if (PROFILE === 'negligent' && (ty === 'mulch' || (ty === 'water' && t.id !== 'water-u'))) continue; const r = G.runTask(s, t); if (ty === 'harvest' && r.r) { M.harvestKg += r.r.kg; if (!M.firstHarvest && r.r.kg > 0) M.firstHarvest = d; } }
    }
    // paillage manuel sur tout ce qui ne l'est pas
    if (s.learnedDay < s.day) G.learn(s);
    { const st = G.stockTotals(s), ids = Object.keys(st).map(Number); if (ids.length && s.cookedDay < s.day) G.cook(s, ids.slice(0, 4)); }
    // joueur guidé : ce qu'un vrai joueur fait en suivant Guildéon
    { const cur0 = G.chainCur(s); if (cur0 === 'serre0' || (d % 3 === 0)) { s.gq.cnt.serre = (s.gq.cnt.serre || 0) + 1; } }
    for (const t of G.buildTasks(s).all) { const a = t.act; try { if (a.type === 'booster') G.openBooster(s); else if (a.type === 'act') G.finishAct(s, a.id, .8, {}); else if (a.type === 'mg') G.mgFinish(s, a.id, 2); } catch (e) {} }
    plantAll();
    // campagne des peuples : leçons, Conseil, refuge, compost
    /* feuilles mortes : le joueur va sous les grands arbres de la vallée et rapporte ses brassées aux Mycéliens (le temps réel de repousse est ignoré ici) */
    if (s.yali && G.leafTake && G.leafGive) { s.leafT = {}; for (let i = 0; i < 2; i++) G.leafTake(s, i); G.leafGive(s); }
    if (s.arcV) { G.quests(s); { const c2 = G.chainCur(s); if (c2 && /^lec2_/.test(c2)) G.lessonAnswer(s, c2.slice(5) + '2', G.LESSONS[c2.slice(5) + '2'].ok); } for (const k of Object.keys(G.LESSONS)) if (!G.LESSONS[k].tr && (s.met || {})[k] && s.lessons[k] == null && s.gq.claimed[ G.ARCS.find(a => a.k === k).ids.slice(-2)[0] ]) G.lessonAnswer(s, k, G.LESSONS[k].ok);
      const spec = { gardiens: 'semis', semeurs: 'nettoyage', myceliens: 'paillage', veilleurs: 'veille' }; (s.conseil || []).forEach((h, i) => { if (!h.job) G.conseilSet(s, i, i % 2 && h.k === 'semeurs' ? 'arrosage' : spec[h.k]); });
      for (const k of ['pierres', 'boismort', 'hotel']) if ((s.mats[k] || 0) > 0) { const c = freeSpotCells()[0]; if (c != null && G.placeFurn(s, c, k)) break; }
      if ((s.mats.compost || 0) > 0) { const i = s.grid.findIndex(c => c && !c.treille && !(c.compostUntil > s.day)); if (i >= 0) G.compost(s, i); } }
    // quêtes
    for (const q of G.quests(s)) if (q.done && !q.claimed) { const r = G.claimQuest(s, q.id); if (r.ok) M.questsClaimed.push(d + ':' + q.id); }
    const cur = G.chainCur(s); if (cur && (!M.chainLog.length || M.chainLog[M.chainLog.length - 1].q !== cur)) M.chainLog.push({ d, q: cur });
    // compétences
    while ((s.pts || 0) > 0) { const L = G.skillList ? G.skillList(s) : []; let up = false; const cm = G.chainCur(s), need = { cut1: 'bouture', skill1: 'bouture', fab1: 'fabrication', soin1: 'fabrication', trogne1: 'trogne' }[cm]; for (const k of [...(need ? [need] : []), 'plantation', 'jardinage', 'arrosage', 'semis', ...Object.keys(G.SKILLS)]) { if (!G.SKILLS[k]) continue; const r = G.skillUp(s, k); if (r && r.ok) { up = true; break; } } if (!up) break; }
    // agrandir la nursery quand on en a les moyens
    if ((s.feves || 0) >= 80 && G.shopInfo(s, 'nursery').can) { G.shopBuy(s, 'nursery'); M.shop.nursery = (M.shop.nursery || 0) + 1; M.ginkgoSpent += 40; }
    // achats : pochette hebdo si riche
    if ((s.feves || 0) >= 60) { const r = G.pochetteBuy(s); if (r.ok) { M.pochettes++; M.ginkgoSpent += 25; } }
    for (const k of ['paillage', 'compost']) if ((s.mats[k] || 0) < 2 && (s.feves || 0) >= 40) { const r = G.shopBuy(s, k); if (r && r.ok !== false) { M.shop[k] = (M.shop[k] || 0) + 1; M.ginkgoSpent += G.SHOP ? 0 : 0; } }
  }
  if (present(d)) { const T = G.buildTasks(s).all, ids = T.map(t => t.id.replace(/-.*/, '') === 'harv' ? 'harv' : t.id.replace(/^(mg|act)-.*/, (m0) => m0)), nw = [];
    ids.forEach((id, k) => { const key = id.replace(/^harv.*/, 'récolter').replace(/^water.*/, 'arroser'); if (!SEEN[key]) { SEEN[key] = d; nw.push(T[k].label.replace(/[0-9]+/g, '#')); } });
    const qs = G.quests(s), open = qs.filter(q => !q.done && !q.daily && !q.claimed), cur = G.chainCur(s), ch = cur && G.chapterOf(cur, s);
    let tribe = null; const q1 = qs.find(x => !x.done && !x.daily && G.questPeuple(x.id) && !TSEEN[G.questPeuple(x.id)]); if (q1) { tribe = G.questPeuple(q1.id); TSEEN[tribe] = d; }
    const met = Object.keys(s.met || {}).filter(k => s.met[k]).join(',');
    TL.push({ d, chap: G.arcInfo ? G.arcInfo(s).chap : null, conseil: (s.conseil || []).length, taches: T.length, nouvelles: nw, mission: cur ? (ch ? ch.n + ' ' : '') + cur : null, ouvertes: open.map(q => q.id), peuple: tribe, met, faune: Object.keys(s.fauna || {}).length, succ: +G.succession(s).toFixed(2), niv: G.xpInfo(s).lvl, gk: s.feves || 0 });
  }
  if (present(d) && s.yali) { // gestes de l’acte II : bouture, trogne, ruche
    if (G.skillLevel(s, 'bouture') >= 1) { G.collectCuts(s); for (let i = 0; i < s.grid.length; i++) if (s.grid[i] && !s.grid[i].treille && G.boutureCheck(s, i).ok) { G.bouturer(s, i); break; } }
    { const cm = G.chainCur(s); if ((cm === 'fab1' || cm === 'soin1') && !(s.mats.ortie > 0)) G.craft(s, 'ortie'); if (cm === 'soin1' && s.mats.ortie > 0) { const i = s.grid.findIndex(c => c && !c.treille); if (i >= 0) G.useOrtie(s, i); }
      if (/^album/.test(cm || '')) { const k = Object.keys(s.fauna || {}).find(k => !(s.album && s.album[k] && s.album[k].n > 0)); if (k && G.shoot) G.shoot(s, 'animal', k, .7); }
      if (cm === 'mush1') { const sp = G.mushSpots(s)[0]; if (sp) G.mushPick(s, sp.id); }
      if (cm === 'feeder1' && !s.grid.some(c => c && c.furn === 'mangeoire') && !(s.mats.mangeoire > 0)) G.shopBuy(s, 'mangeoire'); if (s.mats.mangeoire > 0) { const fr = freeSpotCells(); if (fr.length) G.placeFurn(s, fr[0], 'mangeoire'); } }
    const ks = Object.keys(s.trees || {}), kg = ks.find(k => G.treeGrown(s, k) && !s.trees[k].formed); if (kg != null) G.formTrogne(s, kg);
    if (!s.grid.some(c => c && c.furn === 'ruche') && !(s.mats.ruche > 0) && s.maxPlantings >= 12 && s.feves >= 40) G.shopBuy(s, 'ruche');
    if (s.mats.ruche > 0) { const fr = freeSpotCells(); if (fr.length) G.placeFurn(s, fr[0], 'ruche'); }
    s.grid.forEach((c, i) => { if (c && c.furn === 'ruche' && G.honeyReady(s, i)) G.harvestHoney(s, i); });
  }
  const alive0 = s.grid.filter(c => c && !c.treille).length;
  s.grace = !present(d + 1) ? true : false; // absent demain : le jeu applique la grâce au rattrapage
  const ev = G.nextDay(s, false); s.grace = false;
  ev.forEach(e => { if (e.t === 'bad') M.deaths += /n’a pas résisté|brisé|cassé|mort|séché|emporté par/.test(e.text) ? 1 : 0; const k = e.text.replace(/[0-9,.]+/g, '#').replace(/^[A-ZÉÈa-zéèêàçîôû' -]+ (est prêt|est arrivé|a beaucoup)/, 'X $1').slice(0, 55); M.events[k] = (M.events[k] || 0) + 1; });
  if (s.w && s.w.ev) M.wx[s.w.ev] = (M.wx[s.w.ev] || 0) + 1;
  if (!M.firstFauna && Object.keys(s.fauna || {}).length) M.firstFauna = d;
  if (d % 14 === 13 || d === DAYS - 1) {
    const st = G.stats(s), pl = s.grid.filter(c => c && !c.treille && P[c.pid]);
    weekly.push({ j: d + 1, date: G.dateOf(s.day), plantes: pl.length, especes: new Set(pl.map(c => c.pid)).size, matures: pl.filter(c => c.stage === 'mature').length, guildes: G.guilds(s).n, spots: (s.spots || []).length, recolteKg: +M.harvestKg.toFixed(1), repas: s.meals, ginkgos: s.feves || 0, godets: s.mats.godet || 0, graines: G.seedsTotal(s), nursery: (s.sems || []).length, cartesEnMain: Object.values(s.cards).reduce((a, b) => a + b, 0), niveau: G.levelOf(s.xp).lvl, pts: s.pts || 0, faune: Object.keys(s.fauna || {}).length, succession: +G.succession(s).toFixed(2), sol: Math.round(s.soil), bio: st.biodiv, joie: Math.round((s.family || []).reduce((a, f) => a + f.joy, 0) / Math.max(1, (s.family || []).length)), quete: G.chainCur(s), arbreG: G.ginkgoStage(s), boosters: s.boosters, eau: Math.round(s.tank) + '/' + s.tankMax, paillage: s.mats.paillage, compost: s.mats.compost, livre: Object.keys(s.livre || {}).length, trad: JSON.stringify(s.trad) });
  }
}
Date.now = realNow;
const out = { profil: PROFILE, jours: DAYS, trad: TRAD, weekly, M: { ...M, questsClaimed: M.questsClaimed.length, questsList: M.questsClaimed }, unclaimed: G.quests(s).filter(q => !q.claimed).map(q => q.id + (q.done ? '(prête)' : ' ' + q.have + '/' + q.need)), skills: s.skills && s.skills.lv, fauna: Object.keys(s.fauna || {}), cardsLeft: Object.entries(s.cards).map(([k, n]) => P[k].name + '×' + n + '(' + P[k].strate + ')'), seedsLeft: Object.entries(s.seeds || {}).map(([k, n]) => P[k].name + '×' + n) , revolution: G.revolution(s).map(x => x.t + ' ' + x.have + '/' + x.need), log: s.log.slice(0, 15).map(l => l.day + ' ' + l.text) };
out.timeline = TL; out.claimedDays = M.questsClaimed;
if (process.env.SIM_OUT) fs.writeFileSync(process.env.SIM_OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.weekly.map(w => [w.j, w.date.d + '/' + (w.date.m + 1), 'pl', w.plantes, 'esp', w.especes, 'mat', w.matures, 'gu', w.guildes, 'kg', w.recolteKg, 'repas', w.repas, 'gk', w.ginkgos, 'god', w.godets, 'gr', w.graines, 'main', w.cartesEnMain, 'niv', w.niveau, 'pts', w.pts, 'faune', w.faune, 'succ', w.succession, 'joie', w.joie, 'q', w.quete, 'eau', w.eau, 'livre', w.livre].join(' '))).replace(/","/g, '\n'));
console.log('M', JSON.stringify({ deaths: M.deaths, harvestKg: M.harvestKg.toFixed(1), firstHarvest: M.firstHarvest, firstFauna: M.firstFauna, noGodet: M.noGodet, noSpot: M.noSpot, failStrate: M.failStrate, blocked: M.blocked, shop: M.shop, pochettes: M.pochettes, quests: M.questsClaimed.length, wx: M.wx }));
console.log('sources ginkgos', JSON.stringify(SRC), 'spots', (s.spots||[]).length, 'colis envoyés', s.sent || 0, 'premier animal', JSON.stringify(s.firstAnimal || null), 'cellules occupées', s.grid.filter(Boolean).length, '/', G.NCELL, 'spotCands7', G.spotCands(s,'guild',7,B).length, 'spotCands3', G.spotCands(s,'guild',3,B).length, 'single', G.spotCands(s,'single',1,B).length);
console.log('chain', JSON.stringify(M.chainLog));
console.log('unclaimed', JSON.stringify(out.unclaimed));
console.log('cartes', JSON.stringify(out.cardsLeft.slice(0, 20)), 'graines', JSON.stringify(out.seedsLeft.slice(0, 15)));
console.log('revolution', JSON.stringify(out.revolution), 'skills', JSON.stringify(out.skills));
