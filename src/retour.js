/* ---------- Pendant ton absence ----------
   Au retour (ou au premier passage du jour) : ce qui a poussé, qui est passé, le temps qu'il a fait, puis ce qui attend le joueur.
   Le récit vient de G.absence ; il est gardé dans S.retour jusqu'à ce que l'écran ait été vu. */
const RI = (function () {
  const K = 'stroke="#4a3520" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"', terre = '<path d="M3 29c1-4 6-6 13-6s12 2 13 6z" fill="#8a5a35" ' + K + '/>', nuage = '<path d="M9 19a5 5 0 0 1 0-10 7 7 0 0 1 13-1 5.500 5.500 0 0 1 1 11z" fill="#dfe9ef" ' + K + '/>';
  const D = {
    graine: terre + '<path d="M16 25.500c-3-1-3-5 0-7 3 2 3 6 0 7z" fill="#c98a4f" ' + K + '/>',
    pousse: terre + '<path d="M16 24v-7" stroke="#3f8a4a" stroke-width="2.400" stroke-linecap="round"/><path d="M16 18c-4 0-6-2-6-5 4 0 6 2 6 5zM16 17c0-3 2-5 6-5 0 3-2 5-6 5z" fill="#8cc75f" ' + K + '/>',
    croissance: terre + '<path d="M16 24V9" stroke="#3f8a4a" stroke-width="2.600" stroke-linecap="round"/><path d="M16 21c-5 0-8-2-8-5 5 0 8 2 8 5zM16 18c0-3 3-5 8-5 0 3-3 5-8 5zM16 12c-4 0-6-3-6-6 4 0 6 3 6 6zM16 10c0-3 2-5 5-6 1 4-1 6-5 6z" fill="#69b04f" ' + K + '/>',
    jeune: terre + '<path d="M16 24v-9" stroke="#7a5230" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="11" r="7.500" fill="#5fa84a" ' + K + '/>',
    mature: terre + '<path d="M16 24v-8" stroke="#7a5230" stroke-width="4" stroke-linecap="round"/><path d="M8 18a6 6 0 0 1-1-11 9 9 0 0 1 18 0 6 6 0 0 1-1 11z" fill="#4c9440" ' + K + '/><circle cx="11" cy="12" r="2" fill="#d2453b"/><circle cx="18" cy="8" r="2" fill="#d2453b"/><circle cx="21" cy="14" r="2" fill="#d2453b"/>',
    jeuneH: terre + '<path d="M16 24V8" stroke="#3f8a4a" stroke-width="2.600" stroke-linecap="round"/><path d="M16 23c-6 0-10-2-10-6 6 0 10 2 10 6zM16 20c0-4 4-6 10-6 0 4-4 6-10 6zM16 15c-4 0-7-2-7-6 4 0 7 2 7 6zM16 13c0-3 3-5 7-5 0 3-3 5-7 5z" fill="#5fa84a" ' + K + '/><circle cx="16" cy="6" r="2.800" fill="#e8d36a" ' + K + '/>',
    matureH: terre + '<path d="M16 24V10" stroke="#3f8a4a" stroke-width="2.600" stroke-linecap="round"/><path d="M16 24c-7 0-11-2-11-7 7 0 11 3 11 7zM16 21c0-4 4-7 11-7 0 5-4 7-11 7z" fill="#4c9440" ' + K + '/><path d="M16 1.500l2 3.500 4-1-1 4 3.500 2-3.500 2 1 4-4-1-2 3.500-2-3.500-4 1 1-4L7.500 10 11 8l-1-4 4 1z" fill="#f2b8c6" ' + K + '/><circle cx="16" cy="10" r="2.800" fill="#f0b92e" ' + K + '/>',
    recolte: '<path d="M4 15h24l-3 13H7z" fill="#d9a35c" ' + K + '/><path d="M8 15a8 9 0 0 1 16 0" fill="none" ' + K + '/><circle cx="12" cy="13" r="3.500" fill="#d2453b" ' + K + '/><circle cx="19" cy="13" r="3.500" fill="#e8a02b" ' + K + '/>',
    pluie: nuage + '<path d="M10 23l-1.500 5M16 23l-1.500 5M22 23l-1.500 5" stroke="#3f8fc9" stroke-width="2.400" stroke-linecap="round"/>',
    neige: nuage + '<path d="M10 25h.1M16 28h.1M22 25h.1" stroke="#6fa9cf" stroke-width="4" stroke-linecap="round"/>',
    orage: nuage + '<path d="M17 18l-5 6h4l-2 6 7-8h-4l2-4z" fill="#f0b92e" ' + K + '/>',
    vent: '<path d="M3 12h16a4 4 0 1 0-4-4M3 18h21a4 4 0 1 1-4 4M3 24h9" fill="none" stroke="#7b96a6" stroke-width="2.600" stroke-linecap="round"/>',
    chaud: '<circle cx="16" cy="16" r="6.500" fill="#f0b92e" ' + K + '/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M7 7l2 2M23 23l2 2M25 7l-2 2M9 23l-2 2" stroke="#e8892b" stroke-width="2.400" stroke-linecap="round"/>',
    gel: '<path d="M16 3v26M5 9.500l22 13M27 9.500l-22 13M12 5l4 4 4-4M12 27l4-4 4 4" fill="none" stroke="#5aa3cf" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  return (k, s) => D[k] ? '<svg class="ni" width="' + (s || 32) + '" height="' + (s || 32) + '" viewBox="0 0 32 32" aria-hidden="true">' + D[k] + '</svg>' : BI(k, s);
})();
/* arbres et arbustes finissent en arbre, les autres plantes en fleur */
const reIc = (p, st) => (st === 'jeune' || st === 'mature') && !['Arbre', 'Arbuste'].includes(p.strate) ? st + 'H' : st;
const RE_ST = { graine: 'graine', pousse: 'pousse', croissance: 'en croissance', jeune: 'jeune plante', mature: 'adulte' };
const RE_WX = { canicule: ['chaud', 'Canicule'], secheresse: ['chaud', 'Temps sec'], tempete: ['vent', 'Tempête'], vent: ['vent', 'Grand vent'], orage: ['orage', 'Orage'], neige: ['neige', 'Neige'], gel: ['gel', 'Gel'] };
/* deux absences non lues à la suite n'en font qu'une */
function retourAdd(a, b) {
  if (!a) return b; const wx = Object.assign({}, a.wx); Object.keys(b.wx).forEach(k => { wx[k] = (wx[k] || 0) + b.wx[k]; });
  return { days: a.days + b.days, grown: b.grown.length ? b.grown : a.grown, fauna: a.fauna.concat(b.fauna.filter(x => !a.fauna.includes(x))), wx, rain: a.rain + b.rain, weak: b.weak };
}
/* ce qui attend : [image, nombre, texte, destination (GOT)], le plus utile d'abord */
function retourTodo() {
  const pl = S.grid.filter(c => c && !c.treille && P[c.pid]), n = f => pl.filter(f).length, L = [], add = (ic, k, un, pl2, go) => { if (k) L.push([ic, k, k > 1 ? pl2 : un, go]); };
  add('soin', n(c => c.sick), 'plante malade', 'plantes malades', 'heal'); add('eau', n(c => c.water < 30), 'plante a soif', 'plantes ont soif', 'c-water'); add('recolte', n(c => c.ready), 'plante à récolter', 'plantes à récolter', 'c-harvest');
  if (S.nurs) { add('pret', G.semsReady(S) + G.cutsReady(S), 'plant prêt en nursery', 'plants prêts en nursery', 'serre'); add('frigo', G.fridgeReadyCount(S), 'graine prête à semer', 'graines prêtes à semer', 'serre'); }
  if (S.boosters > 0 && G.boosterReady(S)) add('colis', 1, 'colis à ouvrir', '', 'booster');
  return L;
}
function retourHtml(r) {
  const sec = (ic, t, b) => '<section class="nu-g"><h3>' + RI(ic, 24) + t + '</h3>' + b + '</section>', by = {}; let h = '';
  r.grown.forEach(g => { const k = g.pid + g.from + g.to; if (by[k]) by[k].n++; else by[k] = Object.assign({ n: 1 }, g); });
  const G0 = Object.values(by), vu = G0.slice(0, 4), reste = r.grown.length - vu.reduce((a, g) => a + g.n, 0);
  if (vu.length) h += sec('pousse', 'Ça a poussé' + (r.days > 1 ? ' en ' + r.days + ' jours' : ''), '<div class="re-l">' + vu.map(g => { const p = P[g.pid], ch = g.from !== g.to; return '<div class="nu-c t-' + p.strate + (ch ? ' ok' : '') + '"><div class="nu-t"><span class="pa">' + cardArt(p) + '</span><div><b>' + esc(p.name) + (g.n > 1 ? ' <em>×' + g.n + '</em>' : '') + '</b></div></div>' + (ch ? '<div class="re-s" role="img" aria-label="De ' + RE_ST[g.from] + ' à ' + RE_ST[g.to] + '">' + RI(reIc(p, g.from), 34) + '<i>→</i>' + RI(reIc(p, g.to), 44) + '</div>' : '<div class="nu-b" role="img" aria-label="Croissance : de ' + g.a + ' à ' + g.b + ' %"><span class="bar re-b"><i style="width:' + g.b + '%"></i><i style="width:' + g.a + '%"></i></span><small>+' + (g.b - g.a) + ' %</small></div>') + '</div>'; }).join('') + '</div>' + (reste > 0 ? '<p class="nu-v">Et ' + reste + ' autre' + (reste > 1 ? 's plantes ont' : ' plante a') + ' grandi.</p>' : ''));
  if (r.fauna.length) h += sec('faune', r.fauna.length > 1 ? 'Ils sont passés' : 'Une visite', '<div class="re-f">' + r.fauna.map(id => '<span>' + anArt(id) + '<b>' + FNAME(id) + '</b></span>').join('') + '</div>');
  const W = Object.keys(r.wx).filter(k => RE_WX[k]).map(k => [RE_WX[k][0], RE_WX[k][1], r.wx[k]]); if (r.rain) W.unshift(['pluie', 'Pluie', r.rain]);
  const sd = S.seedGot && S.seedGot.day === S.day && S.seedGot.ids.length ? S.seedGot.ids : null;
  if (W.length || r.weak) h += '<div class="nu-r re-w">' + W.map(w => '<span>' + RI(w[0], 22) + w[1] + (r.days > 1 ? ' <b>' + w[2] + ' j</b>' : '') + '</span>').join('') + (r.weak ? '<span class="low">' + RI('soin', 22) + '<b>' + r.weak + '</b> plante' + (r.weak > 1 ? 's affaiblies' : ' affaiblie') + '</span>' : '') + '</div>';
  if (sd) h += '<div class="nu-r re-w"><span>' + RI('colis', 22) + '<span>' + (sd.length > 1 ? 'Graines' : 'Graine') + ' du jour : <b>' + sd.map(id => esc(P[id].name)).join(', ') + '</b></span></span></div>';
  const T = retourTodo();
  const su = G.surprise(S), sb = su && !su.done ? '<button type="button" class="re-su" data-act="surprise">' + SI('cadeau', 30) + '<span><b>La surprise du jour</b></span><i>›</i></button>' : '';
  h += sec('utile', 'À faire maintenant', T.length || sb ? '<div class="re-t">' + sb + T.map(t => '<button type="button" data-act="guil-go" data-go="' + t[3] + '">' + RI(t[0], 30) + '<span><b>' + t[1] + '</b> ' + t[2] + '</span><i>›</i></button>').join('') + '</div>' : '<p class="nu-v">Rien d’urgent : profite du jardin.</p>');
  h += semHtml();
  const st = S.streak || 0, m = 7 - st % 7;
  if (st >= 2) h += '<p class="nu-v">🌱 <b>' + st + ' jours</b> passés au jardin' + (m <= 3 ? ' : plus que ' + m + (isY() ? ' pour un sac de compost offert.' : ' pour 6 ginkgos offerts.') : '.') + '</p>';
  return '<div class="nu re">' + h + '</div>';
}
function openRetour() {
  const r = S.retour; if (!r) return; delete S.retour; save();
  if (r.days < 2 && !r.grown.length && !r.fauna.length && !(S.seedGot && S.seedGot.day === S.day && S.seedGot.ids.length) && !retourTodo().length && !(G.surprise(S) && !S.surp.done)) return;
  modal(r.days > 1 ? 'Pendant ton absence' : 'Depuis hier au jardin', retourHtml(r));
}
/* s'ouvre dès que l'écran est libre ; pas pendant les premiers pas */
function retourMaybe(k) { setTimeout(() => { try { if (!S || !S.retour || VIS || S.demo) return; if (ftueOn()) { delete S.retour; return; } if ($('layer').innerHTML.trim()) { if (k < 20) retourMaybe(k + 1); return; } openRetour(); } catch (e) {} }, k ? 3000 : 900); }
