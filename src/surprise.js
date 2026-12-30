/* ---------- La surprise du jour ----------
   Un bouton rond apparaît tant qu'elle attend. Une image, une phrase, un geste (G.surprise, G.surpriseDo). */
const SI = (function () {
  const K = 'stroke="#4a3520" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"', D = {
    cadeau: '<path d="M5 14h22v14H5z" fill="#69b04f" ' + K + '/><path d="M3.500 9h25v5.500h-25z" fill="#8cc75f" ' + K + '/><path d="M13.500 9h5v19h-5z" fill="#f0b92e" ' + K + '/><path d="M16 9c-6 0-8-2-7-5 3-1.500 6 1 7 5zM16 9c6 0 8-2 7-5-3-1.500-6 1-7 5z" fill="#f0b92e" ' + K + '/>',
    geai: '<path d="M3 17l5-2c1-5 5-8 10-7 5 .500 8 4 9 9l2 6-7-2c-3 3-8 4-12 1-2-1-3-3-3-4z" fill="#c9a08a" ' + K + '/><path d="M15 15c5-1 9 2 10 6-5 1-9 0-10-6z" fill="#4f93cf" ' + K + '/><circle cx="12" cy="13" r="1.300" fill="#2b1d10"/><path d="M4 22a2.500 3 0 1 0 4 0z" fill="#a8683a" ' + K + '/><path d="M3 22h6" ' + K + '/>',
    rare: '<path d="M16 30V16" stroke="#3f8a4a" stroke-width="2.600" stroke-linecap="round"/><path d="M16 27c-6 0-9-2-9-6 6 0 9 2 9 6z" fill="#69b04f" ' + K + '/><path d="M16 2c3 2 4 5 3 8 3-1 6 0 7 3-2 2-5 3-8 1 0 3-1 5-2 6-1-1-2-3-2-6-3 2-6 1-8-1 1-3 4-4 7-3-1-3 0-6 3-8z" fill="#a77bd0" ' + K + '/><circle cx="16" cy="12" r="2.600" fill="#f0b92e" ' + K + '/>',
    peuple: '<path d="M3 5h26v16H15l-6 6v-6H3z" fill="#fff3d0" ' + K + '/><path d="M16 18c-5-3-6-5-6-7a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 2-1 4-6 7z" fill="#d2453b" ' + K + '/>',
    quiz: '<circle cx="16" cy="16" r="13" fill="#cfe8f5" ' + K + '/><path d="M11.500 12.500c0-3 2-4.500 4.500-4.500s4.500 1.500 4.500 4c0 3-4.500 3.500-4.500 7" fill="none" stroke="#2f6b8f" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="24" r="1.900" fill="#2f6b8f"/>',
    tresor: '<path d="M2 27c2-9 7-14 14-14s12 5 14 14z" fill="#c9772f" ' + K + '/><path d="M8 23c-2-4 0-7 4-8 1 4 0 7-4 8zM19 17c4-1 7 1 8 5-4 1-7-1-8-5zM13 25c1-3 4-5 7-4-1 4-4 5-7 4z" fill="#e8a02b" ' + K + '/>',
    rosee: '<path d="M4 25C5 13 14 6 28 6c0 14-9 21-20 20" fill="#69b04f" ' + K + '/><path d="M3 29C9 20 15 15 22 11" fill="none" ' + K + '/><path d="M14 11c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6zM22 14c1.500 2 2.200 3 2.200 4.500a2.200 2.200 0 0 1-4.400 0c0-1.500.700-2.500 2.200-4.500z" fill="#a9dcf5" ' + K + '/>',
    mycelium: '<path d="M4 15c0-7 5-11 12-11s12 4 12 11z" fill="#d2553b" ' + K + '/><path d="M13 15h6l1 8h-8z" fill="#fff3d0" ' + K + '/><circle cx="11" cy="10" r="1.800" fill="#fff"/><circle cx="18" cy="8" r="1.800" fill="#fff"/><circle cx="23" cy="12" r="1.500" fill="#fff"/><path d="M12 23c-3 1-6 2-8 6M16 23v7M20 23c3 1 6 2 8 6M10 25l-1 4M22 25l1 4" fill="none" stroke="#b58a5a" stroke-width="1.800" stroke-linecap="round"/>',
    fete: '<path d="M4 13h24v5H4z" fill="#fff3d0" ' + K + '/><path d="M6 18h20v10H6z" fill="#8cc75f" ' + K + '/><path d="M4 16c2 4 4 4 6 0 2 4 4 4 6 0 2 4 4 4 6 0 2 4 4 4 6 0" fill="#fff3d0" ' + K + '/><path d="M10 13V7M16 13V6M22 13V7" stroke="#4f93cf" stroke-width="2.400" stroke-linecap="round"/><path d="M10 5V3M16 4V2M22 5V3" stroke="#f0932b" stroke-width="2.800" stroke-linecap="round"/>',
    paillage: '<path d="M3 26h26l-4-9H7z" fill="#e3c06a" ' + K + '/><path d="M7 22l5-4M12 25l6-6M19 25l5-6M9 17l3-4M16 17l1-5M22 17l-2-4" fill="none" stroke="#a8823a" stroke-width="1.800" stroke-linecap="round"/>',
    compost: '<path d="M5 12h22l-2.500 17h-17z" fill="#a8683a" ' + K + '/><path d="M5 12c2-4 6-5 11-5s9 1 11 5z" fill="#5f3f28" ' + K + '/><path d="M16 7c0-3 2-5 5-5 0 3-2 5-5 5z" fill="#69b04f" ' + K + '/>'
  };
  return (k, s) => D[k] ? '<svg class="ni" width="' + (s || 32) + '" height="' + (s || 32) + '" viewBox="0 0 32 32" aria-hidden="true">' + D[k] + '</svg>' : RI(k, s);
})();
const SU_MAT = { paillage: ['paillage', 'paillages'], compost: ['compost', 'composts'], godet: ['godet', 'godets'] };
const suMat = o => Object.keys(o).map(k => '<span class="su-m">' + SI(k, 34) + '<b>' + o[k] + '</b> ' + SU_MAT[k][o[k] > 1 ? 1 : 0] + '</span>').join('');
const suPl = (pid, act, lab) => { const p = P[pid], t = act != null ? 'button' : 'div'; return '<' + t + (act != null ? ' type="button" data-act="surprise-do" data-i="' + act + '"' : '') + ' class="su-c nu-c t-' + p.strate + '"><span class="pa">' + cardArt(p) + '</span><b>' + esc(p.name) + '</b>' + (lab ? '<small>' + lab + '</small>' : '') + '</' + t + '>'; };
const SU_WHO = { gardiens: ['Mei', 'mei'], semeurs: ['Zuri', 'zuri'], myceliens: ['Indira', 'indira'], veilleurs: ['Yuna', 'yuna'] };
const SU_ASK = { gardiens: 'aimerait couvrir ses semis pour la nuit.', semeurs: 'a une graine à semer, mais plus de pot.', myceliens: 'cherche de quoi nourrir ses champignons.', veilleurs: 'prépare un coin fleuri pour les insectes.' };
const SU_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function suBtn(t, ok) { return '<button type="button" class="btn primary su-b" data-act="surprise-do" data-i="0"' + (ok === false ? ' disabled' : '') + '>' + t + '</button>'; }
function surpHtml(x) {
  const tete = (img, t) => '<div class="su-h">' + img + '<p>' + t + '</p></div>', ch = L => '<div class="su-l">' + L.join('') + '</div>', gr = SI(x.k, 104);
  if (x.done) {
    const g = x.got || {}, de = 'Une autre surprise arrive demain.';
    const T = g.faux ? 'Pas tout à fait. C’était celle-ci :' : x.k === 'quiz' ? 'Bravo, c’est la bonne !' : x.k === 'rosee' ? '<b>' + g.n + '</b> plante' + (g.n > 1 ? 's ont' : ' a') + ' bu la rosée.' : x.k === 'mycelium' ? 'Le champignon la nourrit. Elle pousse plus vite pendant 10 jours.' : x.k === 'peuple' ? 'Merci ! Voilà pour toi :' : x.k === 'fete' ? 'Les peuples t’offrent :' : 'Tu as trouvé :';
    const pid = g.aide != null ? g.aide : g.pid0 != null ? g.pid0 : g.pid;
    return '<div class="su">' + tete(gr, T) + (pid != null ? ch([suPl(pid, null, g.pid != null ? '1 graine, à la nursery' : '')]) : '') + (g.mats ? '<div class="su-g">' + suMat(g.mats) + '</div>' : '') + '<p class="nu-v su-d">' + de + '</p></div>';
  }
  let b = '';
  if (x.k === 'fete') b = tete(gr, '<b>Sept jours au jardin !</b> Les peuples fêtent ta première semaine.') + feteBilan() + suBtn('Ouvrir le cadeau');
  else if (x.k === 'geai') b = tete(gr, 'Un geai s’envole et laisse tomber une graine.') + suBtn('La ramasser');
  else if (x.k === 'rare') b = tete(gr, 'Une fleur rare s’est ouverte cette nuit.') + suBtn('Récolter sa graine');
  else if (x.k === 'rosee') b = tete(gr, 'La rosée couvre le jardin ce matin.') + suBtn('Secouer les feuilles');
  else if (x.k === 'tresor') b = tete('', 'Quelque chose est caché sous les feuilles. Choisis un tas.') + ch(x.lots.map((l, i) => '<button type="button" class="su-c su-t" data-act="surprise-do" data-i="' + i + '" aria-label="Tas de feuilles ' + (i + 1) + '">' + SI('tresor', 84) + '</button>'));
  else if (x.k === 'mycelium') b = tete(gr, 'Un champignon veut aider une plante. Laquelle ?') + ch(x.ch.map((i, j) => S.grid[i] && !S.grid[i].treille && P[S.grid[i].pid] ? suPl(S.grid[i].pid, j) : ''));
  else if (x.k === 'quiz') b = tete(gr, x.q === 'mois' ? 'Laquelle se récolte en <b>' + SU_MOIS[x.m] + '</b> ?' : 'Laquelle se mange sous la terre ?') + ch(x.ch.map((id, j) => suPl(id, j)));
  else if (x.k === 'peuple') {
    const w = SU_WHO[x.t], n = G.leadName(S, w[0]), im = n === w[0] ? portraitImg(w[1], 104) : '', no = Object.keys(x.don).find(k => (S.mats[k] || 0) < x.don[k]);
    b = tete(im || gr, '<b>' + esc(n) + '</b> ' + SU_ASK[x.t]) + '<div class="su-g">' + suMat(x.don) + '</div>' + (no ? '<button type="button" class="btn su-b" data-act="shop" data-k="' + no + '">En trouver au Comptoir</button><p class="nu-v su-d">Tu as jusqu’à ce soir.</p>' : suBtn('Donner'));
  }
  return '<div class="su">' + b + '</div>';
}
function openSurprise() { const x = G.surprise(S); if (!x) return; save(); modal('La surprise du jour', surpHtml(x)); surpFab(); }
/* bouton rond, visible seulement tant que la surprise attend */
function surpFab() {
  const el = $('surfab'); if (!el) return; const x = LIVE && !VIS && S && !ftueOn() ? G.surprise(S) : null, on = !!x && !x.done; el.hidden = !on;
  if (on && !el.innerHTML) el.innerHTML = SI('cadeau', 30);
}
