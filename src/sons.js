/* ---------- Sons du jeu ----------
   Tout est fabriqué par le navigateur (Web Audio) : aucun fichier à télécharger, aucun droit à payer.
   SON.play(nom) joue un son ; l'ambiance suit le jardin : du vent sur la terre nue, puis de plus en plus d'oiseaux quand la vie revient.
   Un navigateur interdit le son avant le premier toucher : le contexte n'est créé qu'à ce moment. Réglage gardé sous « jv-son » (« 0 » = coupé). */
const SON = (function () {
  const K = 'jv-son', AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, bus = null, amb = null, off = false, wait = null; const last = {};
  try { off = localStorage.getItem(K) === '0'; } catch (e) {}
  const R = (a, b) => a + Math.random() * (b - a);
  function noiseBuf(c) { if (c.__nb) return c.__nb; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return c.__nb = b; }
  function env(c, o, t, v, a, d) { const g = c.createGain(); g.gain.value = .0001; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(o); return g; }
  /* note : f = fréquence, f2 = fréquence d'arrivée */
  function note(c, o, t, f, v, a, d, type, f2) { const s = c.createOscillator(); s.type = type || 'sine'; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + a + d * .7); s.connect(env(c, o, t, v, a, d)); s.start(t); s.stop(t + a + d + .05); }
  function souffle(c, o, t, type, f, q, v, a, d, f2) { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = noiseBuf(c); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); s.connect(b); b.connect(env(c, o, t, v, a, d)); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  const bois = (c, o, t, f, v, d) => { note(c, o, t, f, v, .005, d); note(c, o, t, f * 4, v * .18, .003, d * .25); }; /* petite lame de bois */
  const sifflet = (c, o, t, f, v) => { note(c, o, t, f, v, .02, .09, 'sine', f * R(1.12, 1.3)); note(c, o, t + .13, f * 1.2, v * .9, .015, .1, 'sine', f * R(.9, 1)); };
  const SONS = {
    planter: (c, o, t) => { note(c, o, t, 150, .5, .006, .16, 'sine', 62); souffle(c, o, t, 'lowpass', 1100, .5, .3, .008, .2, 300); souffle(c, o, t + .17, 'lowpass', 1500, .5, .16, .02, .16, 500); bois(c, o, t + .27, 587, .16, .28); },
    semer: (c, o, t) => { souffle(c, o, t, 'lowpass', 1500, .5, .2, .01, .15, 500); bois(c, o, t + .13, 784, .15, .25); bois(c, o, t + .23, 988, .12, .3); },
    arroser: (c, o, t) => { souffle(c, o, t, 'bandpass', 2600, .7, .13, .12, .75, 1700); for (let k = 0; k < 9; k++) { const f = R(700, 1500); note(c, o, t + .05 + k * .085 + R(0, .03), f, R(.05, .1), .004, .07, 'sine', f * 1.7); } },
    pailler: (c, o, t) => { for (let k = 0; k < 3; k++) souffle(c, o, t + k * .13, 'bandpass', R(3200, 4600), .8, .2, .03, .12, 2300); },
    composter: (c, o, t) => { note(c, o, t, 120, .3, .008, .15, 'sine', 60); for (let k = 0; k < 3; k++) souffle(c, o, t + k * .1, 'lowpass', R(900, 1600), .6, .26, .015, .14, 400); },
    recolter: (c, o, t) => { souffle(c, o, t, 'bandpass', 2400, 1, .14, .006, .07); note(c, o, t + .03, 330, .2, .004, .08, 'sine', 620); [587, 740, 880].forEach((f, k) => bois(c, o, t + .1 + k * .085, f, .17, .3)); },
    tailler: (c, o, t) => { [0, .17].forEach(d => { souffle(c, o, t + d, 'highpass', 3400, .5, .16, .003, .045); note(c, o, t + d, 1900, .05, .002, .05, 'triangle', 1300); }); souffle(c, o, t + .24, 'bandpass', 2800, .8, .09, .03, .2, 1500); },
    soigner: (c, o, t) => { [740, 880, 1175].forEach((f, k) => note(c, o, t + k * .1, f, .09, .03, .5)); },
    carte: (c, o, t) => { souffle(c, o, t, 'bandpass', 1900, .9, .2, .012, .07, 4200); bois(c, o, t + .06, 659 * [1, 1.125, 1.25, 1.5][Math.floor(Math.random() * 4)], .09, .22); },
    colis: (c, o, t) => { for (let k = 0; k < 5; k++) souffle(c, o, t + k * .055, 'bandpass', 2000 + k * 420, 1.1, .2, .008, .07); [587, 880, 1175].forEach((f, k) => bois(c, o, t + .34 + k * .1, f, .14, .45)); },
    pop: (c, o, t) => note(c, o, t, 420, .16, .004, .07, 'sine', 760),
    oiseau: (c, o, t) => { for (let k = 0; k < 5; k++) souffle(c, o, t + k * .13, 'lowpass', 850, .7, .1 + k * .035, .035, .08, 380); [[.72, 1568], [.95, 1976], [1.16, 1760]].forEach(([d, f]) => note(c, o, t + d, f, .11, .025, .17, 'sine', f * 1.05)); },
    animal: (c, o, t) => { [587, 740, 880, 1175].forEach((f, k) => { bois(c, o, t + k * .16, f, .14, .6); note(c, o, t + k * .16, f / 2, .06, .05, .7); }); sifflet(c, o, t + .85, 2300, .06); },
    /* la bulle de vie : le son le plus beau du jeu, un accord qui s'ouvre comme une fleur */
    bulle: (c, o, t) => { [146.8, 220, 293.7, 370].forEach((f, k) => { note(c, o, t + k * .08, f, .1, .7, 2.6); note(c, o, t + k * .08, f * 1.004, .06, .9, 2.4); }); [587, 740, 880, 1175, 1480, 1760].forEach((f, k) => bois(c, o, t + .25 + k * .15, f, .13 - k * .012, .9)); souffle(c, o, t, 'bandpass', 600, .6, .05, 1.1, 1.8, 2600); sifflet(c, o, t + 1.5, 2500, .05); sifflet(c, o, t + 2.05, 2900, .04); }
  };
  const KIND = { water: 'arroser', mulch: 'pailler', compost: 'composter', harvest: 'recolter', prune: 'tailler', heal: 'soigner', honey: 'recolter', fleurs: 'recolter' };
  function build(c, dest) { const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = 1.3; k.threshold.value = -14; k.ratio.value = 5; g.connect(k); k.connect(dest); return g; }
  function vent(c, o, t) { /* souffle continu, qui enfle et retombe */
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = noiseBuf(c); s.loop = true; b.type = 'lowpass'; b.frequency.value = 420; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + 4); l.frequency.value = .07; lg.gain.value = 170; l.connect(lg); lg.connect(b.frequency); s.connect(b); b.connect(g); g.connect(o); s.start(t); l.start(t);
    const p = c.createBufferSource(), pf = c.createBiquadFilter(), pg = c.createGain(); p.buffer = noiseBuf(c); p.loop = true; pf.type = 'highpass'; pf.frequency.value = 2600; pg.gain.value = 0; p.connect(pf); pf.connect(pg); pg.connect(o); p.start(t); return { pluie: pg };
  }
  /* vie : 0 (terre nue) à 1 (jardin plein de vie) */
  function chant(c, o, t, vie, nuit) {
    if (nuit) { if (Math.random() < .12 + vie * .3) for (let k = 0; k < 4; k++) note(c, o, t + k * .07, 4100, .012, .008, .035, 'sine'); return; }
    if (Math.random() > vie * .4) return; const f = R(1900, 3400), n = 1 + Math.floor(R(0, 3)); for (let k = 0; k < n; k++) sifflet(c, o, t + k * .32, f * R(.95, 1.05), R(.014, .034));
  }
  const vie = () => { try { return Math.min(1, Object.keys(S.fauna || {}).length / 14 + G.lifeHalos(S).length * .12); } catch (e) { return 0; } };
  function start() {
    if (off || !AC || VIS) return; if (!ctx) { try { ctx = new AC(); bus = build(ctx, ctx.destination); amb = vent(ctx, bus, ctx.currentTime); } catch (e) { ctx = null; return; } }
    if (ctx.state !== 'running' && !document.hidden) { const p = ctx.resume(); if (p && p.then) p.then(attente).catch(() => {}); } else attente();
  }
  function attente() { if (wait && Date.now() - wait.t < 60000) { const n = wait.n; wait = null; play(n); } else wait = null; }
  function play(n) {
    n = KIND[n] || n; if (off || VIS || !SONS[n]) return; if (!ctx || ctx.state !== 'running') { if (n === 'oiseau' || n === 'bulle') wait = { n, t: Date.now() }; return; }
    const now = Date.now(); if (now - (last[n] || 0) < 140) return; last[n] = now; /* plusieurs plantes d'un coup : un seul son */
    try { SONS[n](ctx, bus, ctx.currentTime + .01); } catch (e) {}
  }
  setInterval(() => {
    if (!ctx || off || document.hidden || ctx.state !== 'running' || !S) return; const h = new Date().getHours(), pl = !!(S.w && S.w.rain >= 1);
    amb.pluie.gain.setTargetAtTime(pl ? .022 : 0, ctx.currentTime, 1.5); if (!pl) chant(ctx, bus, ctx.currentTime + R(0, .8), vie(), h < 6 || h >= 21);
  }, 1000);
  ['pointerup', 'keydown'].forEach(ev => document.addEventListener(ev, start, true));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!off) start(); });
  /* une guilde vient d'être complète : on ne le dit qu'au moment où cela arrive, pas à l'ouverture d'une partie */
  let hS = null, hIds = new Set();
  function bulles() { if (!S || !S.yali) return; let ids; try { ids = G.lifeHalos(S).map(h => h.id); } catch (e) { return; } if (hS === S && ids.some(i => !hIds.has(i))) play('bulle'); hS = S; hIds = new Set(ids); }
  return { play, bulles, SONS, build, vent, chant, on: () => !off, etat: () => ctx ? ctx.state : 'aucun',
    toggle() { off = !off; try { localStorage.setItem(K, off ? '0' : '1'); } catch (e) {} if (off) { if (ctx) ctx.suspend(); } else start(); return !off; } };
})();
