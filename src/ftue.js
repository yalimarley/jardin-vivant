/* ---------- Premiers pas (FTUE) : les premières minutes d'une nouvelle partie du mode peuples ----------
   Une seule consigne et une seule action à la fois. Le reste de l'interface est masqué (classe « ftue » sur <body>).
   S.ftue = 1 pendant le parcours, 0 ensuite. Absent des anciennes parties : elles ne le voient jamais.
   L'étape n'est pas enregistrée : elle se déduit de l'état du jeu, donc un rechargement reprend au bon endroit. */
const FT = { cur: null, t0: 0, cam: 0 };
const ftueOn = () => !!(S && S.ftue === 1 && S.yali && S.chosen && !S.demo && !VIS);
const ftGuild = () => (S.spots || []).find(o => o.t === 'guild');
const ftFill = () => { const g = ftGuild(); return g ? { n: g.cells.filter(i => S.grid[i] && P[S.grid[i].pid]).length, q: (S.pq || []).filter(o => g.cells.includes(o.i)).length, of: g.cells.length } : { n: 0, q: 0, of: 5 }; };
const ftPlantable = () => { const g = ftGuild(); if (!g) return []; return Object.keys(S.cards || {}).map(Number).filter(id => P[id] && S.cards[id] > 0).map(id => ({ id, i: spotPickSlot(g, P[id]) })).filter(o => o.i !== undefined && G.plantCheck(S, o.i, o.id).ok); };
const ftSeeds = () => Object.keys(S.seeds || {}).map(Number).filter(id => P[id] && S.seeds[id] > 0);
const ftFocus = (x, z, d) => { if (window.V3D && V3D.on && V3D.camTo) V3D.camTo(x, z, d); };
const ftVillage = () => { if (window.V3D && V3D.on && V3D.goVillage && !V3D.atVillage()) V3D.goVillage(true); };
const ftLead = k => G.leadName(S, { semeurs: 'Zuri', gardiens: 'Mei' }[k]);
const FTUE = [
  { id: 'colis', done: () => S.boosters >= 1,
    x: () => 'Regarde le ciel, ' + pName() + ' ! L’oiseau messager nous apporte un colis de graines.', b: ['Ouvrir le colis', 'colis'] },
  { id: 'guilde', done: () => !!ftGuild(),
    x: () => 'La terre est nue. <b>Touche le sol</b>, à l’endroit que tu veux : ta première guilde y naîtra, une petite équipe de plantes qui s’entraident.',
    on: () => { ui.spade = SPADE[0]; ui.tool = 'spade'; ui.mode = null; if (window.V3D && V3D.gardenFocus) V3D.gardenFocus(); } },
  { id: 'planter', done: () => { const f = ftFill(); return f.n + f.q > 0 && !(f.n + f.q < f.of && ftPlantable().length) || f.n + f.q === 0 && !ftPlantable().length; },
    x: () => 'Ta guilde attend ses plantes : un arbre au centre, les autres autour.', b: ['Choisir les plantes', 'planter'], on: () => setTimeout(() => { if (ftueOn() && FT.cur === 'planter' && !$('layer').innerHTML) ftPlantOpen(); }, 700) },
  { id: 'pousse', done: () => !ftFill().q,
    x: () => { const f = ftFill(); return esc(ftLead('semeurs')) + ', des Semeurs, met tes plantes en terre : <b>' + f.n + ' sur ' + (f.n + f.q) + '</b>.'; },
    on: () => { const g = ftGuild(); if (g) ftFocus(g.x, g.z, 20); } },
  { id: 'bulle', done: () => !!S.ftBulle || !ftGuild(),
    x: () => { const g = ftGuild(), h = g && G.lifeHalos(S).some(o => o.id === g.id); return h ? 'Ta guilde est complète. Regarde : l’herbe et les fleurs reviennent autour d’elle. C’est ta première <b>bulle de vie</b> !' : 'Tes premières plantes sont en terre. Quand ta guilde sera complète, une <b>bulle de vie</b> naîtra autour d’elle.'; },
    b: ['Continuer', 'bulle'], on: () => { const g = ftGuild(); if (g) ftFocus(g.x, g.z, 24); } },
  { id: 'semis', done: () => !ftSeeds().length || ((S.gq && S.gq.cnt.sem) || 0) >= 1,
    x: () => 'Il reste une graine dans ton colis. À la nursery, ' + esc(ftLead('gardiens')) + ' va te montrer comment la faire germer.', b: ['Aller à la nursery', 'semis'], on: ftVillage },
  { id: 'ginkgo', done: () => !!S.ginkgo || !(S.ginkgoSeed > 0),
    x: () => sowGinkgoUI.busy ? esc(ftLead('semeurs')) + ' plante le noyau au milieu du village…' : 'Dernier trésor du colis : un noyau de <b>ginkgo</b>. En grandissant, l’arbre donnera les noyaux dorés, la monnaie des quatre peuples.',
    b: () => sowGinkgoUI.busy ? null : ['Planter le noyau', 'ginkgo'],
    on: () => { const g = window.V3D && V3D.gkSpot && V3D.gkSpot(); if (g) ftFocus(g[0], g[1], 24); else ftVillage(); } }
];
function ftStep() { return FTUE.find(s => !s.done()) || null; }
function ftPlantOpen() {
  const L = ftPlantable(), g = ftGuild(); if (!g) return; if (!L.length) { closeModal(); return; }
  const ROLE = { Arbre: 'donne l’ombre et les fruits', Arbuste: 'nourrit et abrite', Grimpante: 'monte dans l’arbre', 'Herbacée': 'attire les insectes utiles', Racine: 'ameublit la terre', 'Couvre-sol': 'garde le sol humide' };
  const f = ftFill(), ord = Object.keys(ROLE); L.sort((a, b) => ord.indexOf(P[a.id].strate) - ord.indexOf(P[b.id].strate));
  modal('Ta première guilde', '<p class="note-p">Touche une plante pour la mettre en terre. Chacune a son rôle.</p><div class="ftpl">' + L.map(o => { const p = P[o.id]; return '<button type="button" class="ftp" data-act="ftue-plant" data-pid="' + p.id + '"><span class="pa">' + cardArt(p) + '</span><span class="ftt"><b>' + esc(p.name) + '</b><small>' + esc(p.strate) + ' : ' + ROLE[p.strate] + '</small></span><em>Planter</em></button>'; }).join('') + '</div><div class="acts" style="justify-content:space-between;align-items:center;margin-top:10px"><small>' + (f.n + f.q) + ' sur ' + f.of + ' choisies</small><button type="button" class="btn primary" data-act="ftue-plantall">Tout planter</button></div>');
}
function ftPlant(ids) {
  const g = ftGuild(); if (!g) return;
  ids.forEach(id => { const i = spotPickSlot(g, P[id]); if (i === undefined) return; const r = G.queuePlant(S, i, id, {}); if (!r.ok) toast(r.msg); });
  save(); if (ftPlantable().length) { render(); ftPlantOpen(); } else closeModal();
}
function ftSemisOpen() {
  const id = ftSeeds()[0], p = P[id]; if (!p) { render(); return; }
  const kd = G.seedKind(p) === 'noyau' ? 'Ce noyau' : 'Cette graine';
  modal('La nursery des Gardiens', '<div class="fy-card">' + (portraitImg('mei', 96) || '') + '<div class="fy-id"><b>' + esc(G.MEI.n) + '</b><span>' + esc(G.MEI.t) + '</span></div></div><p class="note-p">« Un peu de terre, un peu d’eau, un peu de patience. ' + kd + ' deviendra un jeune plant. »</p><div class="ftpl"><button type="button" class="ftp" data-act="ftue-sow" data-pid="' + id + '"><span class="pa">' + cardArt(p) + '</span><span class="ftt"><b>' + esc(p.name) + '</b><small>prend un godet, germe en 1 minute</small></span><em>Semer</em></button></div>');
}
function ftDo(k) {
  if (k === 'colis') openBooster();
  else if (k === 'planter') ftPlantOpen();
  else if (k === 'bulle') { S.ftBulle = 1; save(); render(); }
  else if (k === 'semis') ftSemisOpen();
  else if (k === 'ginkgo') { sowGinkgoUI(); render(); }
}
/* ---------- Mesure anonyme du parcours ----------
   Pour savoir où l'on décroche : étapes 1 à 7 atteintes, 8 = parcours fini, 9 = « Passer ».
   Envoyé : un numéro tiré au hasard, l'étape, « telephone » ou « ordinateur ». Jamais le compte, le prénom ni la partie.
   Le numéro vit dans son propre emplacement local, hors de la sauvegarde (qui, elle, est liée au compte), et il est effacé à la fin.
   Seulement sur le site en ligne, et pas si le navigateur demande à ne pas être suivi. Un échec d'envoi ne gêne jamais le jeu. */
const FTM = { K: 'jv-ftue-mesure', busy: false, on: LIVE && location.hostname === 'games.jflab.earth' && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1' && !(() => { try { return localStorage.getItem('jv-sans-mesure') === '1'; } catch (e) { return false; } })() };
const ftmGet = () => { try { return JSON.parse(localStorage.getItem(FTM.K) || 'null'); } catch (e) { return null; } };
const ftmSet = m => { try { if (m) localStorage.setItem(FTM.K, JSON.stringify(m)); else localStorage.removeItem(FTM.K); } catch (e) {} };
function ftMesure(n) {
  if (!FTM.on || !window.crypto || !crypto.randomUUID) return;
  if (n === 1) rvMesure(true);
  let m = ftmGet(); if (n === 1 && (!m || m.max > 1)) m = { r: crypto.randomUUID(), max: 0, q: [] };
  if (!m || m.max >= n) return; /* parcours commencé avant la mesure, ou étape déjà comptée */
  if (n === 9) m.q.push(9); else for (let k = m.max + 1; k <= n; k++) m.q.push(k);
  m.max = n; ftmSet(m); ftmSend();
}
async function ftmSend() {
  if (FTM.busy) return; FTM.busy = true;
  try {
    for (let m = ftmGet(); m && m.q.length; m = ftmGet()) {
      const r = await fetch(CLOUD.url + '/rest/v1/jv_ftue', { method: 'POST', keepalive: true, headers: { apikey: CLOUD.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ run: m.r, step: m.q[0], device: PHONE() ? 'telephone' : 'ordinateur' }) });
      if (!r.ok && r.status !== 409) break; /* 409 : déjà reçu. Autre erreur : on réessaiera à l'étape suivante */
      const c = ftmGet(); if (!c || c.r !== m.r) continue; c.q.shift(); ftmSet(c.max >= 8 && !c.q.length ? null : c);
    }
  } catch (e) {}
  FTM.busy = false;
}
/* ---------- Mesure anonyme des retours ----------
   Pour savoir si l'on revient le lendemain ou après 7 jours. Envoyé, une fois par jour de visite : un autre numéro tiré au hasard, le nombre de jours depuis le premier (0 à 30), l'appareil.
   Commence avec les premiers pas d'une nouvelle partie. Mêmes règles que ci-dessus : hors de la sauvegarde, jamais le compte, rien si le navigateur refuse le suivi.
   Après 30 jours le numéro est effacé ; il ne reste que { fin: 1 }, pour ne pas recompter ce joueur. */
const RV = { K: 'jv-retour-mesure', busy: false, get() { try { return JSON.parse(localStorage.getItem(RV.K) || 'null'); } catch (e) { return null; } }, set(m) { try { localStorage.setItem(RV.K, JSON.stringify(m)); } catch (e) {} } };
const rvJour = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function rvMesure(debut) {
  if (!FTM.on || !window.crypto || !crypto.randomUUID) return;
  let m = RV.get(); if (!m) { if (!debut) return; m = { r: crypto.randomUUID(), d0: rvJour(), max: -1, q: [] }; }
  if (m.fin) return; const j = rvJour() - m.d0; if (j > 30) { RV.set({ fin: 1 }); return; }
  if (j > m.max) { m.max = j; m.q.push(j); RV.set(m); }
  if (m.q.length) rvSend();
}
async function rvSend() {
  if (RV.busy) return; RV.busy = true;
  try {
    for (let m = RV.get(); m && m.q && m.q.length; m = RV.get()) {
      const r = await fetch(CLOUD.url + '/rest/v1/jv_retour', { method: 'POST', keepalive: true, headers: { apikey: CLOUD.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ run: m.r, jour: m.q[0], device: PHONE() ? 'telephone' : 'ordinateur' }) });
      if (!r.ok && r.status !== 409) break; /* 409 : déjà reçu. Autre erreur : on réessaiera plus tard */
      const c = RV.get(); if (!c || c.r !== m.r) break; c.q.shift(); RV.set(c);
    }
  } catch (e) {}
  RV.busy = false;
}
setTimeout(() => rvMesure(false), 3000); setInterval(() => { if (!document.hidden) rvMesure(false); }, 60000);
/* fin du parcours : les objectifs déjà réussis sont validés d'un coup, puis Guildéon reprend la main */
function ftEnd(skip) {
  ftMesure(skip ? 9 : 8);
  S.ftue = 0; S.tuto = { done: true }; ui.tool = 'select'; ui.spade = null; FT.cur = null; if (!skip && S.arcNew === 'gardiens') S.arcNew = null;
  const got = []; if (!skip) for (let k = 0; k < 12; k++) { const q = G.quests(S).find(x => x.chain && x.done && !x.claimed); if (!q || !G.claimQuest(S, q.id).ok) break; got.push(q.t); }
  save(); render(); if (skip) { toast('Touche Guildéon quand tu veux : il garde ton prochain objectif.'); return; }
  const sem = G.semsOf(S)[0];
  modal('La révolution a commencé', '<p class="tr-lead">Bravo ' + esc(pName()) + ' ! Là où il n’y avait que de la terre nue, une petite forêt commence.</p><h3 class="gh">Et maintenant ?</h3>' + demListe(sem ? ['pousse', 'Dans une minute', 'Ta graine de ' + esc(P[sem.pid].name.toLowerCase()) + ' aura germé'] : null) + semHtml()
    + '<div class="acts" style="justify-content:flex-end;margin-top:12px">' + (CLOUD.sess ? '' : '<button type="button" class="btn" data-act="compte">Sauvegarder en ligne</button>') + '<button type="button" class="btn primary" data-act="ftue-go">Continuer</button></div>');
}
function renderFtue() {
  document.body.classList.toggle('ftue', !!(S && S.ftue === 1 && S.yali && !S.demo && !VIS));
  let el = $('ftue'); if (!ftueOn()) { if (el) el.hidden = true; FT.cur = null; return; }
  if (!el) { el = document.createElement('aside'); el.id = 'ftue'; el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', 'Premiers pas avec Guildéon'); document.body.appendChild(el); }
  const busy = !!$('layer').innerHTML; if (busy) { el.hidden = true; return; }
  const st = ftStep(); if (!st) { ftEnd(false); return; }
  if (FT.cur !== st.id) { FT.cur = st.id; ftMesure(FTUE.indexOf(st) + 1); if (st.id !== 'guilde' && ui.tool === 'spade') { ui.tool = 'select'; ui.spade = null; } if (st.on) st.on(); }
  else if (st.id === 'guilde' && ui.tool !== 'spade') { ui.spade = SPADE[0]; ui.tool = 'spade'; }
  const k = FTUE.indexOf(st), b = typeof st.b === 'function' ? st.b() : st.b, img = document.querySelector('#gmasc img');
  const h = '<div class="ftb"><img src="" alt="Guildéon"><p>' + st.x() + '</p></div><div class="ftf"><span class="ftd" role="img" aria-label="Étape ' + (k + 1) + ' sur ' + FTUE.length + '">' + FTUE.map((_, j) => '<i class="' + (j < k ? 'ok' : j === k ? 'on' : '') + '"></i>').join('') + '</span><button type="button" class="fts ftson" data-act="son" aria-label="' + (SON.on() ? 'Couper le son' : 'Remettre le son') + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>' + (SON.on() ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="M17 9.5l5 5M22 9.5l-5 5"/>') + '</svg></button><button type="button" class="fts" data-act="ftue-skip">Passer</button>' + (b ? '<button type="button" class="btn primary" data-act="ftue-do" data-k="' + b[1] + '">' + b[0] + '</button>' : '') + '</div>';
  if (FT.h !== h) { FT.h = h; el.innerHTML = h; if (img) el.querySelector('img').src = img.src; }
  el.dataset.st = st.id; el.hidden = false;
}
