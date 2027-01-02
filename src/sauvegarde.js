/* ---------- garder sa partie : proposer le compte au bon moment, et retrouver un mot de passe oublié ----------
   S.sauv (facultatif) : { n: nombre de rappels déjà montrés, d: jour du dernier }. */
const SAUV_J = [1, 2, 7]; /* jours d'attente avant le 1er, le 2e, puis chaque rappel suivant */
function sauvDue() {
  if (!S || S.demo || CLOUD.sess || !(S.boosters > 0)) return false; const v = S.sauv, n = S.grid.filter(c => c && !c.treille).length;
  return n >= 3 && S.day - (v ? v.d : S.born || 0) >= SAUV_J[Math.min(v ? v.n : 0, 2)];
}
function openSauv() {
  const n = S.grid.filter(c => c && !c.treille).length, f = Object.keys(S.fauna || {}).length;
  modal('Garde ta forêt en sécurité', ecW(ecV('🌳', n + ' plantes' + (f ? ' et ' + f + (f > 1 ? ' animaux' : ' animal') : ''), 'Ta partie est seulement sur cet appareil. Le navigateur peut l’effacer si tu ne reviens pas pendant quelques jours.')
    + '<button type="button" class="btn primary" data-act="compte">☁️ Sauvegarder avec un compte</button><button type="button" class="btn" data-act="close">Plus tard</button>'));
}
function sauvMaybe() {
  try {
    if (!LIVE || VIS || document.hidden || ftueOn() || ui.gOpen || ui.mode || ui.tool !== 'select' || ui.sel >= 0 || S.retour || $('camOv') || $('layer').innerHTML.trim() || Date.now() - demTouch < 6000 || !sauvDue()) return;
    S.sauv = { n: (S.sauv ? S.sauv.n : 0) + 1, d: S.day }; save(); openSauv();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {}
}
setInterval(sauvMaybe, 4000);
/* mot de passe oublié : un e-mail ramène ici avec une session de récupération (type=recovery) */
const ACC_I = ' style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);font:inherit"';
const sayAcc = t => { const m = $('acc-msg'); if (m) m.textContent = t; };
async function pwForgot() {
  const mail = (($('acc-mail') || {}).value || '').trim(); if (!/^\S+@\S+\.\S+$/.test(mail)) { sayAcc('Écris d’abord ton adresse e-mail, puis touche « Mot de passe oublié ».'); return; }
  sayAcc('Un instant…');
  try { await cloudFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', auth: false, body: { email: mail } }); sayAcc('Si un compte existe avec cette adresse, un e-mail arrive. Ouvre son lien sur cet appareil pour choisir un nouveau mot de passe.'); }
  catch (e) { sayAcc(e.status === 429 ? 'Trop de demandes : réessaie dans une heure.' : 'Envoi impossible pour le moment. Réessaie plus tard.'); }
}
function openNewPw() {
  modal('Nouveau mot de passe', '<p class="note-p">Pour le compte <b>' + esc((CLOUD.sess || {}).email || '') + '</b>. Il servira aussi pour JF Lab.</p><div class="acc-f"><label>Nouveau mot de passe (8 caractères minimum)<input id="acc-pw" type="password" autocomplete="new-password"' + ACC_I + '></label></div><p class="note-p" id="acc-msg" role="status"></p><div class="menu" style="gap:10px"><button type="button" class="btn primary" data-act="pw-save">Enregistrer</button></div>');
}
async function pwSave() {
  const pw = ($('acc-pw') || {}).value || ''; if (pw.length < 8) { sayAcc('Le mot de passe doit faire au moins 8 caractères.'); return; }
  sayAcc('Un instant…');
  try { if (!(await cloudRefresh())) throw new Error('session'); await cloudFetch('/auth/v1/user', { method: 'PUT', body: { password: pw } }); toast('Ton nouveau mot de passe est enregistré.'); await accountAfterLogin(); }
  catch (e) { sayAcc(/different|same/i.test(e.message) ? 'Choisis un mot de passe différent de l’ancien.' : e.message === 'session' || e.status === 401 || e.status === 403 ? 'Ce lien a expiré : redemande un e-mail.' : /weak|password/i.test(e.message) ? 'Ce mot de passe est trop simple : choisis-en un plus long.' : 'Enregistrement impossible pour le moment. Réessaie plus tard.'); }
}
/* ---------- confidentialité et effacement ----------
   Ici on efface seulement ce qui appartient au jeu. Le compte est commun à JF Lab : sa suppression complète se fait dans les réglages de JF Lab. */
const accPied = () => '<p class="note-p" style="text-align:center;margin-top:14px"><a href="confidentialite.html">🔒 Confidentialité</a> · <button type="button" data-act="suppr" style="background:none;border:0;padding:10px 4px;font:inherit;color:inherit;text-decoration:underline;cursor:pointer">Effacer mes données</button></p>';
function openSuppr() {
  const c = CLOUD.sess; if (VIS) return;
  modal('Effacer mes données', ecW(ecV('🗑️', 'Tout le jeu sera effacé', 'On ne peut pas revenir en arrière.') + ecC([['📱', 'Tes parties sur cet appareil'], c ? ['☁️', 'Ta partie en ligne'] : null, c ? ['🏆', 'Ton jardin publié et ton pseudo'] : null])
    + (c ? '<p class="note-p">Compte : <b>' + esc(c.email || '') + '</b>. Il reste ouvert pour JF Lab. Ferme aussi le jeu sur tes autres appareils.</p>' : '<p class="note-p">Tu as aussi une partie en ligne ? Connecte-toi d’abord.</p>')
    + '<div class="acc-f"><label>Écris EFFACER pour confirmer<input id="suppr-mot" type="text" autocomplete="off" autocapitalize="characters"' + ACC_I + '></label></div><p class="note-p" id="acc-msg" role="status"></p><button type="button" class="btn" data-act="suppr-ok" style="background:#a8321f;color:#fff">Effacer définitivement</button><button type="button" class="btn" data-act="close">Annuler</button>'
    + ecD('<p class="note-p">Ton compte JF Lab est commun au jeu et au carnet de jardin. Pour tout supprimer (jeu, jardins, plantes et photos), va dans les réglages de JF Lab, puis « Supprimer mon compte ».</p><p class="note-p"><a href="https://board.jflab.earth/reglages" target="_blank" rel="noopener">Ouvrir les réglages de JF Lab</a></p>', '👤 Supprimer tout mon compte JF Lab')));
}
async function supprGo() {
  const sayAcc = m => { const e = $('acc-msg'); if (e) e.textContent = m; else toast(m); };
  if (EFFACE) return; if ((($('suppr-mot') || {}).value || '').trim().toUpperCase() !== 'EFFACER') { sayAcc('Écris le mot EFFACER pour confirmer.'); return; }
  sayAcc('Effacement en cours…'); EFFACE = true; clearTimeout(CLOUD.timer); CLOUD.timer = null;
  try {
    if (CLOUD.sess) {
      if (!(await cloudRefresh())) throw new Error(CLOUD.sess ? 'reseau' : 'session'); const q = '?user_id=eq.' + encodeURIComponent(CLOUD.sess.uid), T = ['jv_gardens', 'jv_saves'];
      const vide = async () => { for (const t of T) await cloudFetch('/rest/v1/' + t + q, { method: 'DELETE' }); await new Promise(r => setTimeout(r, 1500)); for (const t of T) if ((await cloudFetch('/rest/v1/' + t + q + '&select=user_id') || []).length) return false; return true; };
      if (!(await vide()) && !(await vide())) throw new Error('reste'); /* un envoi déjà parti peut arriver juste après : on vérifie, puis on recommence une fois */
    }
  } catch (e) { EFFACE = false; sayAcc(e.message === 'session' ? 'Ta connexion a expiré. Reconnecte-toi, puis recommence.' : 'L’effacement en ligne n’a pas pu être confirmé. Rien n’a été effacé sur cet appareil. Réessaie plus tard.'); return; }
  await cloudSignOut();
  const K = [CLOUD.AK, MKEY, PHKEY, METEO_K, FTM.K, RV.K, 'jv-son', 'jv_v3d']; for (let i = 0; i < MAXG; i++) K.push(slotKey(i));
  try { K.forEach(k => localStorage.removeItem(k)); sessionStorage.setItem('jv-efface', JSON.stringify(K)); } catch (e) {} /* la page de fin repasse derrière, une seule fois */
  location.replace('confidentialite.html?efface=1'); /* on quitte le jeu : l'ancienne partie, encore en mémoire, ne peut plus être réenregistrée */
}
