/* ---------- poser du matériel, faucher, tailler : un choix en images, des repères « + » dans le jardin, puis « Annuler » si on s’est trompé ---------- */
const FURN_R = { poulailler: 1.6, boismort: 1.1, pierres: 1.0, hotel: 1.0, prairie: 1.5, hamac: 1.7, banc: 1.2, mangeoire: .9, cabane: 2.0 };
const MA_ON = { nichoir: ['un arbre', 'Plante d’abord un arbre'], oya: ['une plante', 'Il faut d’abord une plante'], ortie: ['une plante', 'Il faut d’abord une plante'], prele: ['une plante', 'Il faut d’abord une plante'], mycor: ['un arbre ou un arbuste', 'Plante d’abord un arbre'], canard: ['une mare', 'Pose d’abord une mare'], trogne: ['un arbre du bord', 'Aucun arbre à tailler'], prairie: ['une zone d’herbe', 'L’herbe n’a pas encore repoussé'] };
const maName = k => ((FURN_INFO[k] || MATS[k]).n).replace(/ \(.*\)$/, '');
const lawnsOk = () => { const L = []; for (let k = 0; k < 8; k++) if (G.lawnReady(S, k)) L.push(k); return L; };
/* où l’objet peut aller : plantes, arbres du bord, zones d’herbe ou sol libre */
function maWhere(k) {
  const cells = f => S.grid.map((c, i) => c && f(c) ? i : -1).filter(i => i >= 0), pl = f => cells(c => !c.treille && P[c.pid] && f(c, P[c.pid]));
  if (k === 'nichoir') return { cells: pl((c, p) => p.strate === 'Arbre' && !c.nichoir) };
  if (k === 'mycor') return { cells: pl((c, p) => ['Arbre', 'Arbuste'].includes(p.strate) && !(c.mycoUntil >= S.day)) };
  if (k === 'oya') return { cells: pl(c => !(c.oyaUntil >= S.day)) };
  if (k === 'ortie' || k === 'prele') return { cells: pl(() => true) };
  if (k === 'canard') return { cells: cells(c => c.furn === 'mare' && !c.ducks) };
  if (k === 'trogne') return { trees: S.trees.map((t, i) => i).filter(i => !S.trees[i].formed && G.treeSown(S, i) && G.treeGrown(S, i)) };
  if (k === 'prairie') return { lawns: [0, 1, 2, 3, 4, 5, 6, 7].filter(i => i < G.lawnCount(S) && !(S.meadow && S.meadow[i])) };
  return FURNK.includes(k) ? { ground: FURN_R[k] || 1.7 } : {};
}
const maCan = k => { const w = maWhere(k); return INSTANT.includes(k) || !!w.ground || !!(w.cells || w.trees || w.lawns || []).length; };
/* repères affichés par la vue 3D */
function maMarks() {
  if (ui.mode && ui.mode.type === 'mat' && (MA_ON[ui.mode.k] || FURNK.includes(ui.mode.k))) return Object.assign({ key: ui.mode.k, ic: '+' }, maWhere(ui.mode.k));
  if (ui.tool === 'spade' && ui.spade && ui.spade.t === 'hedge' && window.V3D && V3D.dims) return { key: 'haie', ic: '+', haies: G.hedgeSpots(S, V3D.dims()).map(p => [p.x, p.z, p.sx, p.sz]) };
  if (ui.tool === 'faux' && !ui.mode) return { key: 'faux', ic: '🌾', lawns: lawnsOk() };
  return null;
}
function maStart(k) {
  closeModal(); ui.tool = 'select'; ui.spade = null; ui.mvFrom = -1; ui.delPending = -1; ui.matUndo = null;
  if (INSTANT.includes(k)) { ui.mode = null; useInstant(k); return; }
  if (!maCan(k)) { ui.mode = null; render(); toast(MA_ON[k][1] + '.'); return; }
  ui.mode = { type: 'mat', k }; render(); if (window.V3D && V3D.on && V3D.markFocus) V3D.markFocus();
}
function openStock() {
  const L = Object.keys(MATS).filter(k => (S.mats[k] || 0) > 0 && (FURNK.includes(k) || MA_ON[k] || INSTANT.includes(k))), grp = [['📍', 'À poser sur le sol', k => FURNK.includes(k) && k !== 'prairie'], ['🎯', 'À donner à…', k => !!MA_ON[k]], ['⚡', 'À utiliser tout de suite', k => INSTANT.includes(k)]];
  const card = k => { const ok = maCan(k), nm = maName(k); return '<div class="bo-c"><div class="bo-t"><svg viewBox="0 0 80 80" aria-hidden="true">' + MATS[k].svg + '</svg><div><b>' + nm + (S.mats[k] > 1 ? ' <em>×' + S.mats[k] + '</em>' : '') + '</b><small>' + (BO_TXT[k] || MATS[k].d) + '</small></div></div>' + (MA_ON[k] ? '<span class="bo-o">👉 Sur ' + MA_ON[k][0] + '</span>' : '') + '<button type="button" class="btn sm primary bo-b" data-act="mat-go" data-k="' + k + '" aria-label="' + (INSTANT.includes(k) ? 'Utiliser ' : 'Poser ') + nm + '"' + (ok ? '' : ' disabled') + '>' + (ok ? INSTANT.includes(k) ? 'Utiliser' : 'Poser' : MA_ON[k][1]) + '</button></div>'; };
  let h = grp.map(([e, t, f]) => { const M = L.filter(f); return M.length ? ecH(e + ' ' + t) + '<div class="bo-l">' + M.map(card).join('') + '</div>' : ''; }).join('') || ecV('🎁', 'Rien en réserve', 'Le matériel vient du Comptoir et des missions.');
  if (S.atelier) h += ecBtn('atelier', '🔨 Aller à l’atelier');
  modal('Matériel', ecW(h), true);
}
function maHint() {
  const k = ui.mode.k, t = MA_ON[k] ? MA_ON[k][0] : '';
  return '<svg class="ma-i" viewBox="0 0 80 80" aria-hidden="true">' + MATS[k].svg + '</svg><span><b>' + maName(k) + '</b><br>' + (t ? 'Touche ' + t + ' avec un <i class="ma-p">+</i>' : 'Touche un <i class="ma-p">+</i> ou un sol libre') + '</span><button type="button" class="btn sm" data-act="cancel">Annuler</button>';
}
function maPlaced(ci, k) {
  const t = Date.now(); ui.mode = null; ui.matUndo = { ci, k, t }; setTimeout(() => { if (ui.matUndo && ui.matUndo.t === t) { ui.matUndo = null; render(); } }, 15000);
}
const maUndoHint = () => { const u = ui.matUndo, n = S.mats[u.k] || 0; return '<span>✅ <b>' + maName(u.k) + '</b> : c’est posé !</span>' + (n ? '<button type="button" class="btn sm" data-act="mat-go" data-k="' + u.k + '">Un autre · ' + n + '</button>' : '') + (u.k === 'poulailler' ? '' : '<button type="button" class="btn sm" data-act="mat-undo">Reprendre</button>'); };
function maUndo() {
  const u = ui.matUndo; ui.matUndo = null; if (!u) return; const c = S.grid[u.ci];
  if (c && c.treille && c.furn === u.k && !c.ducks) { S.grid[u.ci] = null; S.mats[u.k] = (S.mats[u.k] || 0) + 1; G.cleanFurnSpots(S); ui.sel = -1; save(); maStart(u.k); } else render();
}
/* ----- la faux ----- */
function mowLawns(ks) { const ok = ks.filter(k => G.lawnReady(S, k)); if (ok.length) fieldJob('mow', ok); else toast(mowWait()); }
function mowWait() {
  if (!G.lawnCount(S)) return 'Pas encore d’herbe : elle revient quand la terre est plus vivante. Plante et paille pour l’aider.';
  const n = G.lawnNext(S); return n ? 'L’herbe est coupée. Elle aura repoussé dans ' + n + ' jour' + (n > 1 ? 's' : '') + '.' : 'Toute l’herbe est semée en prairie fleurie.';
}
const mowHint = () => { const n = isY() ? lawnsOk().length : 0; return '<span><b>🌾 Faucher</b><br>' + (isY() && !n ? mowWait() : 'Touche ou glisse sur l’herbe') + '</span>' + (n ? '<button type="button" class="btn sm primary" data-act="mow-all" aria-label="Tout faucher">Tout · ' + n + '</button>' : ''); };
function mowState() {
  if (!isY()) return ''; const n = lawnsOk().length;
  return '<div class="gm-main"><div class="gm-h"><span class="gm-e">' + (n ? '🌾' : '🌱') + '</span><b>' + (n ? n + (n > 1 ? ' zones d’herbe à faucher' : ' zone d’herbe à faucher') : mowWait()) + '</b></div><button type="button" class="btn primary" data-act="mow-pick" data-k="' + (S.mowTool || 'faux') + '">Prendre ' + ({ faux: 'la faux', rotofil: 'le rotofil', tondeuse: 'la tondeuse' })[S.mowTool || 'faux'] + '</button></div>';
}
/* ----- l’icône scie : on explique avant de tailler ----- */
function askTrogne(k) {
  modal('Tailler cet arbre ?', ecW(ecV('✂️', 'Une trogne', 'On coupe la tête de l’arbre. Il ne meurt pas : il refait des branches toute sa vie.') + ecC([['🍂', 'Du paillage'], ['🪵', 'Des bûches'], ['🚀', 'Le jardin pousse plus vite']]) + '<button type="button" class="btn primary" data-act="trogne-go" data-k="' + k + '">✂️ Tailler l’arbre</button>'));
}
