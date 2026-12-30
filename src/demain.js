/* ---------- À demain ----------
   En fin de visite : ce qui attend le joueur la prochaine fois, en images (G.demain fait passer un jour à une copie de la partie).
   S'ouvre seul une fois par jour pendant la première semaine, quand tout est fait et que le joueur ne touche plus à rien. Ensuite : Guildéon, « Aujourd'hui ». */
const DE_ST = { pousse: 'aura germé', croissance: 'aura bien grandi', jeune: 'sera une jeune plante', mature: 'sera adulte' };
const DE_SU = { geai: 'Un geai passera au jardin', tresor: 'Un trésor sous les feuilles', peuple: 'Un voisin aura besoin de toi', quiz: 'Une devinette', mycelium: 'Un champignon voudra t’aider', rosee: 'La rosée du matin', fete: 'La fête de ta première semaine' };
const deLi = (im, t, x, st) => '<li><span class="pa' + (st ? ' ec-pa t-' + st : '') + '">' + im + '</span><span><b>' + t + '</b>' + x + '</span></li>';
/* premier : une ligne à mettre en tête, [image, quand, texte] */
function demListe(premier) {
  const D = G.demain(S), L = [], j = n => n <= 1 ? 'Demain' : 'Dans ' + n + ' jours', w = S.sem7, vus = {};
  if (premier) L.push(deLi(RI(premier[0], 44), premier[1], premier[2]));
  if (w && w.n < G.SEM7.length) L.push(deLi(SI(G.SEM7[w.n], 44), 'Demain', DE_SU[G.SEM7[w.n]])); else if (!w || S.boosters > 0) L.push(deLi(SI('cadeau', 44), 'Demain', 'Une nouvelle surprise'));
  D.grown.filter(g => !vus[g.pid] && (vus[g.pid] = 1)).slice(0, 2).forEach(g => L.push(deLi(cardArt(P[g.pid]), 'Demain', esc(P[g.pid].name) + ' ' + (DE_ST[g.to] || 'aura poussé'), P[g.pid].strate)));
  if (D.visite) L.push(deLi(RI('faune', 44), 'Demain', 'Un animal approche du jardin'));
  if (D.sems > 0) L.push(deLi(RI('pret', 44), 'Demain', D.sems > 1 ? D.sems + ' plants prêts en nursery' : 'Un plant prêt en nursery'));
  if (D.colis > 0 && D.colis <= 3) L.push(deLi(RI('colis', 44), j(D.colis), 'Un colis de graines'));
  if (D.chap) L.push(deLi(SI('peuple', 44), j(D.chap.d), D.chap.k ? G.TRADS[D.chap.k].g + ' arrivent' : 'Les quatre peuples se réunissent'));
  return '<ul class="de-l">' + L.slice(0, 4).join('') + '</ul>';
}
/* les sept jours : passés, aujourd'hui, demain en image, la fête au bout */
function semHtml() {
  const w = S.sem7; if (!w || !isY()) return ''; const auj = S.surp && S.surp.sj && S.surp.day === S.day ? S.surp.sj : 0; if (w.n >= G.SEM7.length && !auj) return '';
  return '<section class="de-s"><h3>Ta première semaine</h3><ol class="de-j">' + G.SEM7.map((k, i) => { const n = i + 1, on = n === auj, ok = n <= w.n && (!on || S.surp.done), vu = n <= w.n + 1 || k === 'fete'; return '<li class="' + (ok ? 'ok' : '') + (on ? ' on' : '') + '" aria-label="Jour ' + n + (on ? ', aujourd’hui' : ok ? ', passé' : '') + '">' + (vu ? SI(k, 26) : '<i>?</i>') + n + '</li>'; }).join('') + '</ol></section>';
}
/* la fête du septième jour : ce que le joueur a fait vivre */
function feteBilan() {
  const pl = S.grid.filter(c => c && !c.treille && P[c.pid]), f = Object.keys(S.fauna || {}).length, e = new Set(pl.map(c => c.pid)).size, c = (n, a, b) => '<span><b>' + n + '</b>' + (n > 1 ? b : a) + '</span>';
  return '<div class="de-b">' + c(pl.length, 'plante', 'plantes') + c(e, 'espèce', 'espèces') + (f ? c(f, 'animal revenu', 'animaux revenus') : '') + '</div>';
}
/* tout est fait : la surprise, les soins, les récompenses */
const demFini = () => { const x = G.surprise(S); return !!x && x.done && !retourTodo().length && !G.quests(S).some(q => q.done && !q.claimed); };
function openDemain() {
  const fini = demFini(), im = document.querySelector('#gmasc img');
  modal('À demain', '<div class="de-h">' + (im ? '<img src="' + im.src + '" alt="' + esc(im.alt || 'Guildéon') + '">' : '') + '<p>' + (fini ? '<b>L’essentiel est fait.</b> Le jardin continue sans toi.' : 'Voilà ce qui se prépare au jardin.') + '</p></div>' + demListe() + semHtml()
    + '<div class="acts" style="justify-content:flex-end;margin-top:14px">' + (CLOUD.sess ? '' : '<button type="button" class="btn" data-act="compte">Sauvegarder en ligne</button>') + '<button type="button" class="btn primary" data-act="close">' + (fini ? 'À demain !' : 'D’accord') + '</button></div>');
}
let demTouch = Date.now(); ['pointerdown', 'keydown', 'wheel'].forEach(e => window.addEventListener(e, () => { demTouch = Date.now(); }, { passive: true, capture: true }));
function demainAuto() {
  try {
    if (!LIVE || VIS || document.hidden || !S || !S.yali || !S.chosen || S.demo || ftueOn() || !S.sem7 || S.dem === S.day || S.retour || Date.now() - demTouch < (ui.gOpen ? 25000 : 12000)) return;
    if (!(S.surp && S.surp.sj && S.surp.day === S.day) || ui.tool !== 'select' || ui.sel >= 0 || $('layer').innerHTML.trim() || !demFini()) return;
    S.dem = S.day; ui.gOpen = false; save(); render(); openDemain();
  } catch (e) {}
}
setInterval(demainAuto, 4000);
