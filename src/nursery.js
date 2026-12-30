/* ---------- La nursery en images (parties avec nursery) ----------
   Cinq étapes, cinq pictogrammes : graines, frigo, semis, boutures, à planter. Toucher une étape filtre l'écran ; la retoucher montre tout.
   Chaque carte porte sa provenance (enveloppe = reçue, feuille = venue de mes plantes, sapins = forêt) et son chemin, avec l'étape en cours. */
const NI = (function () {
  const w = (b, s) => '<svg class="ni" width="' + (s || 32) + '" height="' + (s || 32) + '" viewBox="0 0 32 32" aria-hidden="true">' + b + '</svg>', K = 'stroke="#4a3520" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  const pot = '<path d="M8 19h16l-2 11H10z" fill="#d07a45" ' + K + '/><path d="M6.5 16.5h19v4h-19z" fill="#e39259" ' + K + '/>', noyau = (x, y, r) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + (r || 0) + ')"><path d="M0-6C4-3 4.6 3 0 6-4.6 3-4-3 0-6z" fill="#a8683a" ' + K + '/><path d="M0-3v6" stroke="#6b3f1f" stroke-width="1.2" stroke-linecap="round"/></g>';
  const D = {
    graines: noyau(11, 12, -20) + noyau(21, 13, 25) + noyau(15.5, 23, 80),
    semis: pot + noyau(16, 6.5) + '<path d="M9 9v4m-2-1.6L9 13l2-1.6M23 9v4m-2-1.6 2 1.6 2-1.6" fill="none" stroke="#3f8a4a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    frigo: '<rect x="7" y="2" width="18" height="27" rx="3" fill="#cfe8f5" ' + K + '/><path d="M7 12h18M10.5 6v3M10.5 15v5M10 29v1.5M22 29v1.5" fill="none" ' + K + '/><path d="M18 16v9M14.1 18.2l7.8 4.6M21.900 18.2l-7.800 4.6" stroke="#2f7fb5" stroke-width="1.8" stroke-linecap="round"/>',
    bouture: '<path d="M3 27C10 23 18 16 28 5" fill="none" stroke="#7a5230" stroke-width="2.6" stroke-linecap="round"/><path d="M22 11c-1-4 1-7 5-8 1 4-1 7-5 8zM21 12c4-1 7 0 9 4-4 2-7 0-9-4z" fill="#69b04f" ' + K + '/><path d="M17 26 8.500 13.500M7.500 21.500 20 17.500" stroke="#8b98a3" stroke-width="2.8" stroke-linecap="round"/><circle cx="19" cy="28" r="2.800" fill="none" stroke="#d2453b" stroke-width="2.2"/><circle cx="5" cy="22.500" r="2.800" fill="none" stroke="#d2453b" stroke-width="2.2"/>',
    pret: pot + '<path d="M16 17V8" stroke="#3f8a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M16 10C10 11 7 8 6.500 3.500 12 3 15.500 5 16 10zM16 12c5 1 8.500-1.500 9.500-6C20 5 16.500 7.500 16 12z" fill="#69b04f" ' + K + '/>',
    colis: '<rect x="3" y="7" width="26" height="19" rx="2.500" fill="#fff3d0" ' + K + '/><path d="M4 8.500 16 18 28 8.500" fill="none" ' + K + '/><circle cx="16" cy="18" r="3.600" fill="#d2453b" ' + K + '/>',
    jardin: '<path d="M5 27C4 13 12 4 28 4c0 16-8 24-19 22" fill="#69b04f" ' + K + '/><path d="M4 29C9 20 15 14 22 10M12 19v-6M16 15.500h7" fill="none" stroke="#2f6b35" stroke-width="1.7" stroke-linecap="round"/>',
    foret: '<path d="M11 3 4 14h4l-5 9h16l-5-9h4z" fill="#3f8a4a" ' + K + '/><path d="M23 11l-5 8h3l-4 6h12l-4-6h3z" fill="#69b04f" ' + K + '/><path d="M11 23v6M23 25v4" ' + K + '/>',
    godet: pot
  };
  return (k, s) => w(D[k] || '', s);
})();
const NU_ST = { graines: 'Graines', frigo: 'Frigo', semis: 'Semis', bouture: 'Boutures', pret: 'À planter' };
const NU_OR = { colis: ['Reçues', 'Reçue : colis, cadeau ou pochette'], jardin: ['Mes plantes', 'Venue de tes plantes'], foret: ['Forêt', 'Trouvée en forêt'] };
const nuDur = ms => { const s = Math.max(1, Math.ceil(ms / 1000)); return s > 90 ? Math.ceil(s / 60) + ' min' : s + ' s'; };
/* chemin d'une carte : les étapes faites, l'étape en cours (cur), les suivantes en gris */
const nuPath = (steps, cur, txt) => '<span class="nu-p" role="img" aria-label="' + txt + '">' + steps.map((k, j) => (j ? '<i class="' + (j <= cur ? 'ok' : '') + '"></i>' : '') + '<span class="' + (j < cur ? 'ok' : j === cur ? 'on' : '') + '">' + NI(k, 20) + '</span>').join('') + '</span>';
const nuOr = (k, n) => NU_OR[k] ? '<span class="nu-o" role="img" title="' + NU_OR[k][1] + '" aria-label="' + NU_OR[k][1] + (n > 1 ? ', ' + n : '') + '">' + NI(k, 18) + (n > 1 ? '<b>' + n + '</b>' : '') + '</span>' : '';
function nuCard(p, o) {
  return '<div class="nu-c t-' + p.strate + (o.ok ? ' ok' : '') + (o.off ? ' off' : '') + '"><div class="nu-t"><span class="pa">' + cardArt(p) + '</span><div><b>' + esc(p.name) + (o.n > 1 ? ' <em>×' + o.n + '</em>' : '') + '</b><span class="nu-os">' + (o.or || '') + '</span></div></div>' + (o.path || '')
    + (o.bar != null ? '<div class="nu-b"' + (o.rt ? ' data-rt="' + o.rt + '" data-t0="' + o.t0 + '"' : '') + '><span class="bar"><i style="width:' + o.bar + '%"></i></span><small>' + o.left + '</small></div>' : '')
    + (o.btn ? '<button type="button" class="btn sm primary nu-a" ' + o.btn[0] + '>' + (o.btn[2] ? NI(o.btn[2], 22) : '') + o.btn[1] + '</button>' : o.why ? '<small class="nu-w">' + o.why + '</small>' : '') + '</div>';
}
function openNursery(tab) {
  const seen = !!$('layer').querySelector('.nu'); if (tab === 'pots') tab = 'pret'; if (tab === 'semis' && ui.nuKeep) tab = ui.nuTab; else if (tab === 'semis' || !(tab in NU_ST)) tab = tab === 'filtre-semis' ? 'semis' : 'tout'; ui.nuKeep = 0;
  if (!seen) ui.nuOr = ''; ui.nuTab = tab; ui.serreTab = tab;
  const t = tab, all = t === 'tout', now = Date.now(), gd = S.mats.godet || 0, mx = G.semMax(S), sems = G.semsOf(S), fr = G.fridgeOf(S), fx = G.fridgeMax(S), cuts = G.cutsOf(S), lv = G.skillLevel(S, 'bouture');
  const full = sems.length >= mx, name = pid => P[pid].name, byN = (a, b) => name(a).localeCompare(name(b), 'fr'), seeds = Object.keys(S.seeds || {}).map(Number).filter(id => P[id] && S.seeds[id] > 0).sort(byN), pots = Object.keys(S.cards || {}).map(Number).filter(id => P[id] && S.cards[id] > 0);
  const cold = id => G.needsStrat(P[id]) && !G.stratFree(S), way = p => G.needsStrat(p) ? ['graines', 'frigo', 'semis', 'pret'] : ['graines', 'semis', 'pret'], sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const grain = []; S.grid.forEach((c, i) => { if (c && !c.treille && P[c.pid]) grain.push({ i, p: P[c.pid], ck: G.semisCheck(S, i) }); });
  const mere = {}; grain.filter(g => g.ck.ok).forEach(g => { if (!mere[g.p.id]) mere[g.p.id] = g; }); const mères = Object.values(mere).sort((a, b) => a.p.name.localeCompare(b.p.name, 'fr'));
  const semR = G.semsReady(S), cutR = G.cutsReady(S), frR = G.fridgeReadyCount(S);
  const stop = gd > 0 ? (full ? 'Plus de place' : '') : 'Il manque un godet';
  /* bandeau des étapes : nombre dans chaque étape, pastille verte quand il y a quelque chose à faire */
  const cnt = { graines: sum(S.seeds || {}), frigo: fr.length, semis: sems.length, bouture: cuts.length, pret: sum(S.cards || {}) }, act = { frigo: frR, semis: semR, bouture: cutR };
  let h = '<div class="nu"><div class="nu-s" role="group" aria-label="Filtrer par étape">' + Object.keys(NU_ST).map(k => '<button type="button" class="' + (t === k ? 'on' : '') + '" aria-pressed="' + (t === k) + '" data-act="nu-tab" data-t="' + k + '" aria-label="' + NU_ST[k] + ' : ' + cnt[k] + (act[k] ? ', dont ' + act[k] + ' à récupérer' : '') + '">' + NI(k, 34) + '<span>' + NU_ST[k] + '</span><b class="' + (act[k] ? 'go' : cnt[k] ? '' : 'z') + '">' + cnt[k] + '</b></button>').join('') + '</div>';
  h += '<div class="nu-r"><button type="button" data-act="shop" data-k="godet" class="' + (gd ? '' : 'low') + '" aria-label="' + gd + ' godets en réserve. Ouvrir le comptoir">' + NI('godet', 20) + '<b>' + gd + '</b><em>godet' + (gd > 1 ? 's' : '') + '</em><i>+</i></button><span class="' + (full ? 'low' : '') + '" aria-label="' + sems.length + ' places sur ' + mx + ' occupées">' + NI('semis', 20) + '<b>' + sems.length + '/' + mx + '</b></span><span class="' + (fr.length >= fx ? 'low' : '') + '" aria-label="Frigo : ' + fr.length + ' places sur ' + fx + ' occupées">' + NI('frigo', 20) + '<b>' + fr.length + '/' + fx + '</b></span>' + (all ? '' : '<button type="button" class="nu-all" data-act="nu-tab" data-t="tout">Tout voir</button>') + '</div>';
  const sec = (k, titre, body, extra) => '<section class="nu-g"><h3>' + NI(k, 24) + titre + (extra || '') + '</h3>' + body + '</section>', grid = L => '<div class="nu-l">' + L.join('') + '</div>', vide = x => '<p class="nu-v">' + x + '</p>', show = k => all || t === k;
  /* carte qui attend : barre et temps restant, mis à jour chaque seconde */
  const att = (c, tot) => { const t0 = c.t0 || (c.rt ? c.rt - tot * 60000 : 0); return c.rt ? { rt: c.rt, t0, bar: Math.max(4, Math.min(100, Math.round((now - t0) / Math.max(1, c.rt - t0) * 100))), left: nuDur(c.rt - now) } : { bar: Math.max(4, Math.min(100, Math.round((S.day - c.day) / Math.max(1, c.ready - c.day) * 100))), left: (c.ready - S.day) + ' j' }; };
  if (show('semis') && (sems.length || !all)) {
    const L = sems.map((c, k) => { const p = P[c.pid], rd = G.semReady(S, c), W = c.src === 'mere' ? ['semis', 'pret'] : way(p), cur = W.length - (rd ? 1 : 2); return { rd, h: nuCard(p, Object.assign({ ok: rd, or: nuOr(c.src === 'mere' ? 'jardin' : c.src), path: nuPath(W, cur, rd ? 'Prêt à récupérer' : 'En train de germer') }, rd ? { btn: ['data-act="serre-sem-collect" data-k="' + k + '"', 'Récupérer', 'pret'] } : att(c, G.germMins(S, p)))) }; }).sort((a, b) => b.rd - a.rd).map(x => x.h);
    h += sec('semis', 'En train de germer', L.length ? grid(L) : vide('Aucun semis en cours.'), semR > 1 ? '<button type="button" class="btn sm primary" data-act="serre-sem-all">Tout récupérer</button>' : '');
  }
  if (show('frigo') && (fr.length || !all)) {
    const L = fr.map(c => { const p = P[c.pid], rd = G.fridgeReady(S, c); return { rd, h: nuCard(p, Object.assign({ ok: rd && !stop, or: nuOr(c.src), path: nuPath(way(p), rd ? 2 : 1, rd ? 'Prête à semer' : 'Au frigo') }, rd ? (stop ? { why: stop } : { btn: ['data-act="nurs-sow" data-pid="' + c.pid + '"', 'Semer', 'semis'] }) : att(c, 10))) }; }).sort((a, b) => b.rd - a.rd).map(x => x.h);
    h += sec('frigo', 'Au frigo', L.length ? grid(L) : vide('Le frigo est vide. Les graines d’arbres et d’arbustes y passent avant d’être semées.'));
  }
  if (show('graines')) {
    const O = {}; seeds.forEach(id => { O[id] = G.seedOrigins(S, id); }); const tot = k => seeds.reduce((a, id) => a + (O[id][k] || 0), 0), or = ui.nuOr || '';
    const chips = '<div class="nu-f" role="group" aria-label="Filtrer par provenance">' + [['', 'Toutes']].concat(Object.keys(NU_OR).map(k => [k, NU_OR[k][0]])).map(([k, n]) => '<button type="button" class="' + (or === k ? 'on' : '') + '" aria-pressed="' + (or === k) + '" data-act="nu-or" data-k="' + k + '">' + (k ? NI(k, 20) : '') + n + (k ? ' <b>' + (tot(k) + (k === 'jardin' ? mères.length : 0)) + '</b>' : '') + '</button>').join('') + '</div>';
    const L = seeds.filter(id => !or || O[id][or] > 0).map(id => { const p = P[id], cd = cold(id), n = or ? O[id][or] : S.seeds[id], f = fr.length >= fx, no = cd ? (f ? 'Frigo plein' : '') : stop, W = cd ? way(p) : ['graines', 'semis', 'pret']; return { no: !!no, h: nuCard(p, { n, off: !!no, or: Object.keys(NU_OR).filter(k => O[id][k] > 0 && (!or || or === k)).map(k => nuOr(k, or ? 1 : O[id][k])).join(''), path: nuPath(W, 0, cd ? 'Étape suivante : le frigo' : 'Étape suivante : semer'), why: no, btn: no ? null : cd ? ['data-act="nurs-fridge" data-pid="' + id + '" data-src="' + or + '"', 'Au frigo', 'frigo'] : ['data-act="nurs-sow" data-pid="' + id + '" data-src="' + or + '"', 'Semer', 'semis'] }) }; }).sort((a, b) => a.no - b.no).map(x => x.h);
    const M = !or || or === 'jardin' ? mères.map(g => nuCard(g.p, { off: full, or: nuOr('jardin'), path: nuPath(['jardin', 'semis', 'pret'], 0, 'À récolter sur ta plante puis à semer'), why: full ? 'Plus de place' : '', btn: full ? null : ['data-act="serre-sow" data-i="' + g.i + '"', 'Récolter et semer', 'semis'] })) : [];
    h += sec('graines', 'Graines et noyaux', chips + (L.length ? grid(L) : M.length ? '' : vide(or === 'jardin' ? 'Pas encore de graines : tes plantes doivent d’abord grandir.' : or === 'foret' ? 'Va cueillir en forêt pour en trouver.' : 'Aucune graine. Le prochain colis en apportera.')) + (M.length ? '<h4>' + NI('jardin', 20) + 'À récolter sur tes plantes</h4>' + grid(M) : ''));
  }
  if (show('bouture') && (cuts.length || !all)) {
    const L = cuts.map((c, k) => { const p = P[c.pid], rd = S.day >= c.ready; return { rd, h: nuCard(p, Object.assign({ n: c.n, ok: rd, or: nuOr('jardin'), path: nuPath(['bouture', 'godet', 'pret'], rd ? 2 : 1, rd ? 'Prête à récupérer' : 'En train de raciner') }, rd ? { btn: ['data-act="serre-collect" data-k="' + k + '"', 'Récupérer', 'pret'] } : att({ day: c.day, ready: c.ready }))) }; }).sort((a, b) => b.rd - a.rd).map(x => x.h);
    h += sec('bouture', 'Boutures en pot', L.length ? grid(L) : vide('Aucune bouture en cours.'), cutR > 1 ? '<button type="button" class="btn sm primary" data-act="serre-collect-all">Tout récupérer</button>' : '');
  }
  if (t === 'bouture') {
    if (lv < 1) h += '<div class="nu-lock">' + NI('bouture', 44) + '<p>Coupe un brin, mets-le en pot : tu as une plante de plus.</p><button type="button" class="btn sm primary" data-act="skills">Apprendre à bouturer</button></div>';
    else {
      const seenP = {}, cf = cuts.length >= G.CUT_MAX, R = []; let jeune = 0; S.grid.forEach((c, i) => { if (!c || c.treille || !P[c.pid]) return; const p = P[c.pid]; if (!['vivace', 'continue'].includes(p.kind) || p.strate === 'Arbre') return; const ck = G.boutureCheck(S, i); if (!ck.ok && gd > 0) { jeune++; return; } if (seenP[p.id]) return; seenP[p.id] = 1; const no = !gd ? 'Il manque un godet' : cf ? 'Plus de place' : ''; R.push(nuCard(p, { off: !!no, path: nuPath(['bouture', 'godet', 'pret'], 0, 'Étape suivante : couper un brin'), why: no, btn: no ? null : ['data-act="serre-cut" data-i="' + i + '"', 'Couper', 'bouture'] })); });
      h += sec('jardin', 'Plantes à bouturer', (R.length ? grid(R) : vide('Aucune plante à couper pour l’instant.')) + (jeune ? '<p class="nu-v">' + jeune + ' plante' + (jeune > 1 ? 's' : '') + ' encore trop jeune' + (jeune > 1 ? 's' : '') + ' ou au repos.</p>' : ''));
    }
  }
  if (show('pret') && (pots.length || !all)) {
    const R = pots.map(id => ({ id, ps: planSlots(id) })).sort((a, b) => (b.ps.n > 0) - (a.ps.n > 0) || byN(a.id, b.id)), few = all ? R.slice(0, 4) : R;
    h += sec('pret', 'Prêts à planter', R.length ? grid(few.map(({ id, ps }) => nuCard(P[id], { n: S.cards[id], off: !ps.n, why: ps.n ? '' : 'À planter plus tard', btn: ps.n ? ['data-act="gj-plant" data-pid="' + id + '"', 'Planter', 'pret'] : null }))) : vide('Aucun plant prêt : sème une graine.'), R.length > few.length ? '<button type="button" class="btn sm" data-act="nu-tab" data-t="pret">Voir les ' + R.length + '</button>' : '');
  }
  h += '<div class="nu-e">' + '<button type="button" class="btn sm" data-act="serre-tab" data-t="jardinier">' + (S.yali ? 'Les Gardiens' : 'Mon équipe') + '</button></div></div>';
  modal('La nursery', h, true);
}
/* le temps restant avance sans redessiner l'écran ; il n'est redessiné que lorsqu'une graine est prête */
setInterval(() => { const L = document.querySelectorAll('#layer .nu [data-rt]'); if (!L.length) return; const n = Date.now(); let fin = false; L.forEach(e => { const rt = +e.dataset.rt, t0 = +e.dataset.t0; if (n >= rt) { fin = true; return; } e.querySelector('i').style.width = Math.max(4, Math.round((n - t0) / Math.max(1, rt - t0) * 100)) + '%'; e.querySelector('small').textContent = nuDur(rt - n); }); if (fin) { nuBack(); render(); } }, 1000);
function nuBack() { ui.nuKeep = 1; openNursery('semis'); }
