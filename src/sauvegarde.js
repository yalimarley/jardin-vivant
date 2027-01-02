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
