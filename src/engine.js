// ===== MOTEUR : pur JavaScript, sans DOM =====
(function (root) {
'use strict';
const START = Date.UTC(2026, 9, 19), DAYMS = 86400000;
const MONTHS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const COLS = 16, ROWS = 14, NCELL = COLS * ROWS, OLD_COLS = 12;
const SIZES = [[8, 6], [10, 8], [12, 10], [14, 12], [16, 14]];
const SIZE_REQ = [null, { plant: 10, species: 6 }, { plant: 25, species: 14 }, { plant: 60, species: 30 }, { plant: 120, species: 45 }];
const MILESTONES = [[4, { paillage: 4 }, '4 paillage pour tes premières trognes']];
const CLIM = [[1,9],[2,11],[4,14],[6,17],[10,21],[13,25],[15,28],[15,28],[12,24],[9,19],[5,13],[2,9]];
const RAINP = [.3,.27,.28,.32,.3,.24,.17,.2,.24,.3,.32,.32];
const EVAP = [2,2.5,4,6,8,11,14,13,9,6,3,2];
const SEASONF = [.15,.2,.5,.85,1,1,1,1,.9,.7,.35,.15];
const NEEDF = {1:.7, 2:1, 3:1.4};
const UNLOCK = {'Arbuste':2, 'Grimpante':4, 'Arbre':6};
const FURN = ['poulailler', 'treille', 'pergola', 'serre', 'mare', 'ruche', 'grandeserre', 'hamac', 'boismort', 'pierres', 'prairie', 'hotel', 'banc', 'mangeoire', 'cabane'];
const FURN_UNLOCK = { chemin: 0, treille: 3, pergola: 5, mare: 6, serre: 8, ruche: 12, trogne: 8, canard: 6, grandeserre: 20, hamac: 8, boismort: 2, pierres: 3, prairie: 4, hotel: 5, banc: 3, mangeoire: 4, cabane: 6 };
const SHOP = { paillage: 3, compost: 4, ortie: 6, prele: 6, bocaux: 8, savoir: 8, plan: 10, nichoir: 8, oya: 12, cuve: 15, mycor: 20, treille: 12, hamac: 20, pergola: 30, serre: 30, canard: 20, sechoir: 25, mare: 30, ruche: 40, atelier: 45, poulailler: 40, oies: 35, moutons: 80, grandeserre: 120, boismort: 5, pierres: 5, prairie: 8, hotel: 12, banc: 10, cabane: 40, mangeoire: 6, piege: 12, terreau: 3, godet: 4, nursery: 40, alveoles: 8, chevres: 60, vaches: 100 };
const SKILLS = {
  plantation: { n: 'Plantation', cat: 'culture', max: 5, req: 0, use: [10, 30, 60, 120], unit: 'plantes plantées', xpk: 5, d: ['Le jardinier plante une plante à la fois, environ 7 secondes (un peu plus pour un arbre).', 'Plantation plus rapide : 6 secondes par plante.', 'Il plante deux plantes à la fois, en 4,5 secondes.', 'Deux plantes à la fois, en 3 secondes.', 'Plantation experte : quatre plantes à la fois, en 2 secondes.'], how: 'Plante une carte.' },
  tonte: { n: 'Tonte', cat: 'entretien', max: 5, req: 0, use: [8, 25, 50, 90], unit: 'zones tondues', xpk: 8, d: ['Tondre l’herbe : +2 paillage par zone.', '+3 paillage par zone.', '+4 paillage par zone.', '+5 paillage par zone, et l’herbe repousse 3 jours plus vite.', '+6 paillage par zone.'], how: 'Tonds les zones d’herbe autour du jardin.' },
  trogne: { n: 'Trognes', cat: 'entretien', max: 3, req: 8, use: [4, 10], unit: 'trognes formées ou coupées', xpk: 6, d: ['Tailler un arbre en trogne : +4 paillage et croissance accélérée 20 jours.', '+6 paillage par coupe.', '+8 paillage par coupe, croissance accélérée 30 jours, et une coupe tous les 75 jours.'], how: 'Forme une trogne puis coupe-la.' },
  bouture: { n: 'Bouture', cat: 'culture', max: 3, req: 3, use: [3, 8], unit: 'boutures prélevées', xpk: 4, d: ['Prélever une bouture sur une plante vivace mature : une nouvelle carte de la même espèce (une par plante tous les 45 jours).', 'Une bouture par plante tous les 30 jours.', 'Tous les 20 jours, et 2 cartes par bouture.'], how: 'Prélève une bouture.' },
  greffe: { n: 'Greffe', cat: 'culture', max: 3, req: 14, use: [2, 6], unit: 'greffes réussies', xpk: 6, d: ['Greffer un arbre ou un arbuste fruitier (1 compost) : +10 % de récolte et croissance avancée de 15 %.', '+20 % de récolte, croissance avancée de 25 %.', '+30 % de récolte, croissance avancée de 35 %.'], how: 'Greffe un arbre ou un arbuste.' },
  fabrication: { n: 'Fabrication', cat: 'entretien', max: 3, req: 8, use: [3, 8], unit: 'fabrications', xpk: 5, d: ['Fabriquer soi-même du purin d’ortie et de la prêle avec du paillage et du compost.', 'Fabriquer aussi des nichoirs et des oyas.', 'Fabriquer aussi des cuves de récupération.'], how: 'Fabrique un soin ou un équipement.' },
  sechage: { n: 'Séchage', cat: 'expertise', max: 3, req: 10, use: [3, 8], unit: 'séchages', xpk: 5, d: ['Sécher herbes et fruits au séchoir : 3 kg par jour.', '5 kg par jour.', '8 kg par jour.'], how: 'Sèche une récolte au séchoir.' },
  transformation: { n: 'Transformation', cat: 'expertise', max: 3, req: 8, use: [3, 8], unit: 'mises en bocaux', xpk: 5, d: ['Mettre fruits et légumes en bocaux : 0,5 kg par bocal.', 'Confitures, compotes, jus : 0,7 kg par bocal.', 'Lacto-fermentation et conserves généreuses : 1 kg par bocal.'], how: 'Mets une récolte en bocaux.' },
  observation: { n: 'Observation', cat: 'expertise', max: 3, req: 3, use: [6, 16], unit: 'photos et observations', xpk: 4, d: ['Chaque nouvelle espèce ajoutée à l’album rapporte 1 ginkgo de plus.', 'Le piège photo ramène une espèce de plus chaque nuit.', 'L’affût fait venir deux espèces nocturnes au lieu d’une.'], how: 'Photographie un animal, guette ou relève le piège.' },
  herboristerie: { n: 'Herboristerie', cat: 'expertise', max: 3, req: 4, use: [6, 16], unit: 'fleurs cueillies et tisanes', xpk: 4, d: ['Les fleurs de la prairie pèsent 20 % de plus à la cueillette.', 'La prairie fleurie repousse 50 % plus vite.', 'Tisanes plus apaisantes (+50 % de calme) et bouquets qui tiennent 5 jours au lieu de 3.'], how: 'Cueille des fleurs ou prépare une tisane.' },
  cuisine: { n: 'Cuisine', cat: 'expertise', max: 5, req: 0, use: [3, 8, 16, 30], unit: 'repas cuisinés', xpk: 7, d: ['Cuisiner les repas de la famille.', 'Les repas rendent la famille 5 % plus heureuse.', '10 % plus heureuse.', '15 % plus heureuse.', '20 % plus heureuse.'], how: 'Cuisine un repas.' }
};
const ADV = {
  botaniste: { n: 'Botaniste', cat: 'expertise', cost: 2, reqs: { plantation: 3, bouture: 2 }, prac: { k: 'species', n: 12, t: 'espèces différentes cultivées' }, d: 'Toutes tes plantes poussent 10 % plus vite.' },
  resilient: { n: 'Jardinier résilient', cat: 'expertise', cost: 2, reqs: { fabrication: 2, trogne: 2 }, prac: { k: 'soin', n: 6, t: 'soins apportés aux plantes' }, d: 'Tes plantes résistent mieux aux intempéries et aux maladies (+10 % de résistance).' },
  naturaliste: { n: 'Naturaliste', cat: 'expertise', cost: 2, reqs: { observation: 2, herboristerie: 1 }, prac: { k: 'album', n: 8, t: 'espèces dans l’album de la faune' }, d: 'Tous tes gains de ginkgos (album, activités, photos) augmentent de 50 %.' },
  autonome: { n: 'Garde-manger autonome', cat: 'expertise', cost: 2, reqs: { transformation: 2, cuisine: 3 }, prac: { k: 'meals', n: 20, t: 'repas cuisinés' }, d: 'La récolte fraîche se garde 50 % plus longtemps.' }
};
const XPB = { fleurs: 3, harvest: 4, water: 2, mulch: 3, soin: 5, honey: 8, prune: 6, compost: 6 };
const xpNeed = L => 100 + 25 * (L * (L + 1) / 2 - 1);
function levelOf(xp) { let L = 1, r = xp || 0; while (r >= xpNeed(L)) { r -= xpNeed(L); L++; } return { lvl: L, into: r, need: xpNeed(L) }; }

const OUTFIT = { tenue: { n: 'Tenue', o: [['auto', 'Selon la saison'], ['printemps', 'Printemps'], ['ete', 'Été'], ['automne', 'Automne'], ['hiver', 'Hiver']] } };
const RECIPES = { ortie: { lvl: 1, paillage: 2, compost: 1 }, prele: { lvl: 1, paillage: 2, compost: 1 }, nichoir: { lvl: 2, paillage: 3 }, oya: { lvl: 2, paillage: 4, compost: 1 }, cuve: { lvl: 3, paillage: 6, compost: 3 } };
const RECYCLE = { 'Commune': 2, 'Peu commune': 3, 'Rare': 6 };
const MAT_UNLOCK = { savoir: 3, cuve: 4, plan: 5, ortie: 6, prele: 8, bocaux: 8, atelier: 10, poulailler: 12, oies: 9, moutons: 18, nichoir: 10, oya: 10, sechoir: 12, mycor: 14, piege: 4, chevres: 14, vaches: 22 };
const EGG_CAP = 30, EGG_KCAL = 86, EGG_PROT = 7.5, EGG_G = 60;
const NEWMATS = Object.keys(MAT_UNLOCK).concat(['grandeserre', 'hamac', 'boismort', 'pierres', 'prairie', 'hotel', 'banc', 'mangeoire', 'cabane']), JAR_KG = .5, DRY_CAP = 3;
const JARKG = [0, .5, .7, 1], DRYCAP = [0, 3, 5, 8];
const MAT_QTY = { chemin: 6, bocaux: 6, paillage: 5, compost: 3, terreau: 6, godet: 6 };
const COMPOST_RATE = .6, COMPOST_KG = 2.5;
const NOT_EXO = new Set(['Maïs', 'Tournesol', 'Basilic vivace', 'Basilic']), EXO_EXTRA = new Set(['Curcuma', 'Poivre-cannelle', 'Thym antillais']);
const isExo = p => !NOT_EXO.has(p.name) && p.gel >= -1 && (p.strate === "Arbre" || p.strate === "Arbuste" || EXO_EXTRA.has(p.name) || /^Bananier/.test(p.name));
const age = s => Math.max(0, (s.day || 0) - (s.born || 0)), gshare = s => s && s.yali ? Math.min(.35, .08 + .0012 * age(s)) : Math.min(.25, .04 + .0002 * age(s)), BOOSTER_SIZE = 5, RCY_CAP = 12, KGM = { annuelle: 2.4, continue: 2, vivace: 1.4 }, NEED_KCAL = 2000, CORE = 51;
const SAVE_VERSION = 1;
const LAWN_N = 8, LAWN_DAYS = 14, TREE_N = 8, TREE_DAYS = 18, LAWN_MULCH = 2, TREE_MULCH = 4;
function defaultFamily() { return [{ n: 'Camille', role: 'Adulte', need: 2100, joy: 50, hist: [] }, { n: 'Léa', role: '10 ans', need: 1900, joy: 50, hist: [] }]; }
const famNeed = s => (s.family || []).reduce((a, m) => a + m.need, 0) || NEED_KCAL;
const famCount = s => Math.max(1, Math.round(famNeed(s) / 2000));
/* Refonte « Révolution du Noyau » : Yali + quatre communautés (humains de cultures différentes) */
const TRADS = { gardiens: { n: 'Gardiens du Noyau', g: 'Les Gardiens du Noyau', refuge: 'La Serre des Gardiens', m: ['Mei', 'Kofi', 'Anaya'], d: 'Préserver les semences et les faire germer.' }, semeurs: { n: 'Semeurs', g: 'Les Semeurs', refuge: 'La Grange des Semeurs', m: ['Zuri', 'Ren', 'Alba', 'Idris'], d: 'Préparer le terrain et planter.' }, myceliens: { n: 'Mycéliens', g: 'Les Mycéliens', refuge: 'La Maison des Mycéliens', m: ['Indira', 'Amaru', 'Nia', 'Hiro'], d: 'Nourrir le sol et reconnecter les écosystèmes.' }, veilleurs: { n: 'Veilleurs du Vivant', g: 'Les Veilleurs du Vivant', refuge: 'L’Arbre des Veilleurs', m: ['Yuna', 'Elias', 'Kiano', 'Alma'], d: 'Observer et protéger la faune.' } };
const INDIRA = { n: 'Indira', t: 'La sage des sols', peuple: 'myceliens', d: 'Doyenne des Mycéliens, elle lit la terre comme d’autres lisent un livre. Elle sait ce que le sol a perdu, et comment lui rendre la vie : paillage, compost, champignons et patience.', tip: 'Un sol vivant se nourrit toujours par le dessus : couvre-le, ne le retourne pas.' };
const ZURI = { n: 'Zuri', t: 'La bâtisseuse de forêts nourricières', peuple: 'semeurs', d: 'Semeuse du peuple des Semeurs, elle prépare le terrain et plante les premiers arbres. Pour elle, une forêt nourricière se bâtit étage par étage, avec patience.', tip: 'Plante d’abord l’arbre, les autres étages viendront s’installer à son pied.' };
/* Les habitants de Seed Keepers : noms définitifs de Yali, rôle et une réplique chacun. Yali est le héros (nom proposé au joueur). */
const HABITANTS = {
  Yali: { k: 'gardiens', r: 'Le jeune gardien des graines', q: 'Une graine seule ne fait pas une forêt. Quatre peuples ensemble, si.' },
  Mei: { k: 'gardiens', r: 'La sage, gardienne des semences anciennes', q: 'Cette graine a voyagé de main en main pendant cent ans. Prends-en soin : elle porte notre mémoire.' },
  Kofi: { k: 'gardiens', r: 'Le conservateur des graines', q: 'Au sec, au frais et dans le noir : c’est ainsi qu’une graine dort des années sans perdre sa force.' },
  Anaya: { k: 'gardiens', r: 'La spécialiste de la germination', q: 'Chaque graine a son réveil : certaines veulent le froid de l’hiver, d’autres une nuit dans l’eau tiède.' },
  Zuri: { k: 'semeurs', r: 'La bâtisseuse de forêts nourricières', q: 'On ne plante pas un arbre, on plante une famille : l’arbre, ses arbustes, ses herbes et ses racines.' },
  Ren: { k: 'semeurs', r: 'Le jeune semeur aventurier', q: 'Une poignée de graines dans la poche, et chaque terrain vague devient une promesse !' },
  Alba: { k: 'semeurs', r: 'La maîtresse des guildes végétales', q: 'Le pommier, la consoude et la capucine s’entraident. Seuls, ils survivent ; ensemble, ils prospèrent.' },
  Idris: { k: 'semeurs', r: 'Le maître des plantations', q: 'Creuse large plutôt que profond : les racines veulent explorer autour d’elles, pas descendre dans un puits.' },
  Indira: { k: 'myceliens', r: 'La sage des sols', q: 'Dans une cuillère de sol vivant, il y a plus d’êtres vivants que d’humains sur toute la Terre.' },
  Amaru: { k: 'myceliens', r: 'L’explorateur du monde souterrain', q: 'Là-dessous, les champignons tissent des kilomètres de filaments entre les racines. C’est le grand réseau de la forêt !' },
  Nia: { k: 'myceliens', r: 'La spécialiste des symbioses', q: 'L’arbre donne du sucre au champignon, le champignon lui rapporte l’eau et les minéraux. Personne n’y perd.' },
  Hiro: { k: 'myceliens', r: 'Le maître du compost et des champignons', q: 'Rien ne se perd au jardin : les feuilles d’aujourd’hui sont la terre de demain.' },
  Yuna: { k: 'veilleurs', r: 'L’observatrice des oiseaux', q: 'Écoute ce chant : c’est la mésange. Si elle niche ici, c’est qu’elle trouve des insectes à manger. Ton jardin revit.' },
  Elias: { k: 'veilleurs', r: 'Le sage de la forêt', q: 'J’ai vu des forêts brûler et renaître. La patience est l’outil le plus puissant du jardinier.' },
  Kiano: { k: 'veilleurs', r: 'Le protecteur de la faune', q: 'Un tas de bois mort, c’est un hôtel pour les hérissons, les carabes et les orvets.' },
  Alma: { k: 'veilleurs', r: 'La gardienne des équilibres naturels', q: 'Pas besoin de chasser les pucerons : laisse venir les coccinelles, elles s’en chargeront.' }
};
const MEI = { n: 'Mei', t: 'La sage, gardienne des semences anciennes', peuple: 'gardiens', d: 'Doyenne des Gardiens du Noyau, elle a traversé les années de feu avec une sacoche de graines contre elle. Elle connaît l’histoire de chaque variété qu’elle garde, et l’apprend à qui veut l’écouter.', tip: 'Garde toujours les graines de tes plus belles plantes : c’est ainsi qu’une variété s’adapte à ton jardin.' };
const YUNA = { n: 'Yuna', t: 'L’observatrice des oiseaux', peuple: 'veilleurs', d: 'Veilleuse du peuple des Veilleurs, elle passe des heures immobile sous les branches à écouter et à noter qui vient, quand, et pourquoi. Pour elle, les oiseaux racontent la santé d’un jardin.', tip: 'Laisse un coin de haie touffue et un point d’eau : les oiseaux viendront, et ils t’aideront à garder le jardin en équilibre.' };

/* Chaque mission renvoie à un peuple : la première fois, le jeu présente ce peuple (ce qu'il fait, pourquoi, sa spécificité). */
const PEUPLE_QUESTS = { gardiens: ['plant1', 'gink1', 'serre0', 'semis1', 'serre1', 'rare1', 'booster', 'shop1', 'boutique1', 'terreau1'], semeurs: ['spot1', 'plant2', 'plant3', 'guilde1', 'guilde2', 'guilde4', 'p3', 'p12', 'p30', 'sp6', 'sp12', 'cut1', 'bouture1', 'skill1', 'tonte1', 'faux1', 'atelier1', 'trogne1'], myceliens: ['paille1', 'paille3', 'soin1', 'fab1', 'conserve1', 'cuve1', 'eau3', 'wild1', 'mush1', 'hiver', 'repas1', 'repas5', 'auto25', 'auto50'], veilleurs: ['photo1', 'album3', 'album8', 'album14', 'feeder1', 'trap1', 'affut1', 'ronde1', 'scare1', 'snap3', 'snapg', 'snapa', 'miel1', 'detente1', 'banc1'] };
const QPEUPLE = {}; Object.keys(PEUPLE_QUESTS).forEach(k => PEUPLE_QUESTS[k].forEach(id => { QPEUPLE[id] = k; }));
const questPeuple = id => QPEUPLE[id] || null;
const TRIBE_INTRO = {
  gardiens: { ico: '🌰', h: 'Les Gardiens du Noyau', lead: 'Quand tout a brûlé, ils ont sauvé l’essentiel : les noyaux et les graines.', p: ['Les Gardiens conservent les semences, des variétés anciennes aux arbres fruitiers, et les font germer à l’abri dans la grande serre. Pour eux, un noyau est une forêt qui attend.', 'Leur spécificité : la nursery. Ils savent semer, repiquer et élever les jeunes plants jusqu’au jour où ils peuvent partir en terre. C’est aussi à eux que tu dois ton colis de départ, et ton premier ginkgo.'], tip: 'Une variété perdue ne revient jamais. Un noyau sauvé, lui, peut redonner une forêt entière.' },
  semeurs: { ico: '🌱', h: 'Les Semeurs', lead: 'Ils préparent la terre et savent où mettre chaque plante.', p: ['Les Semeurs plantent en guildes : un arbre, des arbustes, des plantes basses, des racines et des grimpantes qui s’entraident. Chacune a sa strate, sa place et ses voisines.', 'Leur spécificité : l’art de la plantation. Bien choisir l’emplacement, bien espacer, bien associer : c’est ce qui fera la différence dans dix ans. Leur refuge est l’atelier.'], tip: 'Une plante bien placée n’a presque pas besoin d’aide. Une plante mal placée t’en demandera toujours.' },
  myceliens: { ico: '🍄', h: 'Les Mycéliens', lead: 'Ils s’occupent de ce qu’on ne voit pas : le sol vivant.', p: ['Sous nos pieds, le mycélium est un réseau de filaments de champignons qui relie les racines entre elles. Avec les mycorhizes, l’arbre donne des sucres au champignon, et le champignon lui rapporte de l’eau et des minéraux. Ils s’échangent même des signaux d’alerte.', 'Les Mycéliens ne retournent jamais la terre : ils la couvrent. Le paillage nourrit le sol, garde l’humidité, protège du soleil et du froid, et nourrit ces réseaux. Leur refuge est la maison semi-enterrée.'], tip: 'Un sol couvert est un sol qui vit. Un sol nu est un sol qui s’épuise.' },
  veilleurs: { ico: '🦉', h: 'Les Veilleurs du Vivant', lead: 'Ils observent la faune et savent la protéger.', p: ['Oiseaux, pollinisateurs, hérissons, insectes auxiliaires : un jardin vivant est un jardin habité. Les Veilleurs notent qui passe, quand et pourquoi, et les aident à rester.', 'Leur spécificité : l’observation patiente. La biodiversité est la meilleure défense du jardin, car elle régule les ravageurs et assure la pollinisation. Leur refuge est la cabane dans l’arbre.'], tip: 'Observe avant d’agir : bien souvent, la nature a déjà la réponse.' }
};
const TRAD_KEYS = ['gardiens', 'semeurs', 'myceliens', 'veilleurs'];
function communities() { return TRAD_KEYS.map(k => ({ n: TRADS[k].g, role: 'Peuple', need: 1000, joy: 50, hist: [], trad: k, members: TRADS[k].m.slice() })); }
function yaliStart(s) { s.yali = true; s.ftue = 1; s.sem7 = { n: 0 }; s.chosen = false; s.ggAll = true; s.tank = 150; s.tankMax = 300; s.gardener = { first: '', last: '', g: 'm', yali: true }; s.trad = { gardiens: 0, semeurs: 0, myceliens: 0, veilleurs: 0 }; s.met = {}; s.soil = 30; s.succV = 2; s.bitume = [0, 0]; s.arcV = 1; s.conseil = []; s.lessons = {}; s.arcStart = {}; s.family = communities(); return s; }
/* Le joueur choisit son prénom et sa communauté après la cinématique : sa tradition passe au niveau 1 et il reçoit un petit cadeau de départ. */
/* Peuple d'origine (comme une classe) : une spécialité dès le départ, puis deux talents aux niveaux 5 et 10 du personnage. Le personnage devient le Relieur des quatre peuples, mais garde les talents de son peuple. */
const VOIES = {
  gardiens: { t: 'Gardien des semences', p: { t: 'Mains de semence', d: 'Tes graines d’arbres, d’arbustes et de grimpantes germent un jour plus vite.' }, t5: { t: 'Grande nursery', d: '3 godets de plus à la nursery.' }, t10: { t: 'Trésor des Gardiens', d: 'Chaque colis reçu contient une plante rare en plus.' } },
  semeurs: { t: 'Bâtisseur de guildes', p: { t: 'Main verte', d: 'Tes plantes résistent mieux aux intempéries (+10 %).' }, t5: { t: 'Récupération', d: 'Deux déchets donnent deux pots au lieu d’un.' }, t10: { t: 'Guildes vigoureuses', d: 'Les plantes de tes guildes poussent 10 % plus vite.' } },
  myceliens: { t: 'Gardien du sol', p: { t: 'Sol couvert', d: 'Chaque paillage nourrit deux fois plus la vie du sol.' }, t5: { t: 'Compost vivant', d: 'Le compost nourrit le sol 50 % de plus et dure plus longtemps.' }, t10: { t: 'Réseau mycorhizien', d: 'Sécheresses et canicules emportent deux fois moins de plantes.' } },
  veilleurs: { t: 'Œil du vivant', p: { t: 'Patience du guetteur', d: 'Les animaux reviennent plus vite au jardin.' }, t5: { t: 'Gardien des cultures', d: 'Les animaux sauvages abîment deux fois moins tes plantes.' }, t10: { t: 'Sentir l’orage', d: 'Tempêtes et grêle emportent 30 % de plantes en moins.' } }
};
const voie = (s, k, lv) => !!(s && s.yali && s.chosenTrad === k && (!lv || levelOf(s.xp).lvl >= lv));
function voieInfo(s) { const k = s && s.chosenTrad, V = VOIES[k]; if (!V) return null; const L = levelOf(s.xp).lvl; return { k, t: V.t, list: [{ lv: 1, t: V.p.t, d: V.p.d, on: true }, { lv: 5, t: V.t5.t, d: V.t5.d, on: L >= 5 }, { lv: 10, t: V.t10.t, d: V.t10.d, on: L >= 10 }] }; }
const TRAD_GIFT = { gardiens: { t: '2 sacs de compost', f: s => { s.mats.compost = (s.mats.compost || 0) + 2; } }, semeurs: { t: '4 godets supplémentaires', f: s => { s.mats.godet = (s.mats.godet || 0) + 4; } }, myceliens: { t: '2 sacs de paillage', f: s => { s.mats.paillage = (s.mats.paillage || 0) + 2; } }, veilleurs: { t: 'un nichoir', f: s => { s.mats.nichoir = (s.mats.nichoir || 0) + 1; } } };
/* Choisir son peuple, c'est choisir son héros : le jeune de chaque peuple (choix de Yali, 28 déc. 2026). Les anciennes parties gardent Yali. */
const HEROES = { gardiens: 'Yali', semeurs: 'Zuri', myceliens: 'Amaru', veilleurs: 'Yuna' };
const HERO_F = { Zuri: 1, Yuna: 1, Mei: 1, Indira: 1 };
/* quand on joue une cheffe de peuple, un autre membre reprend son rôle de chef (missions, refuge, répliques) */
const LEAD_SWAP = { Zuri: 'Ren', Yuna: 'Elias' };
const LEAD_ALT = {
  Ren: { n: 'Ren', t: 'Le chef de la Grange des Semeurs', peuple: 'semeurs', d: 'Semeur aventurier, Ren veille sur la Grange pendant que tu fais reverdir le monde. Il prépare les outils, trie les semences et connaît le bon moment pour chaque plantation.', tip: 'Plante d’abord l’arbre, les autres étages viendront s’installer à son pied.' },
  Elias: { n: 'Elias', t: 'Le chef de l’Arbre des Veilleurs', peuple: 'veilleurs', d: 'Le sage de la forêt veille sur l’Arbre pendant que tu fais reverdir le monde. Il a vu des forêts brûler et renaître, et il sait lire dans les chants d’oiseaux la santé d’un jardin.', tip: 'Laisse un coin de haie touffue et un point d’eau : les oiseaux viendront, et ils t’aideront à garder le jardin en équilibre.' }
};
const heroOf = s => (s && s.hero) || 'Yali';
/* nom du chef d'un peuple dans cette partie (Ren remplace Zuri, Elias remplace Yuna quand on les joue) */
const leadName = (s, n) => (s && s.yali && s.chosen && heroOf(s) === n && LEAD_SWAP[n]) || n;
const leadAlt = (s, n) => { const m = leadName(s, n); return m !== n ? LEAD_ALT[m] : null; };
const swapTxt = (s, t) => { if (!t || !s || !s.yali || !s.chosen) return t; const h = heroOf(s), b = LEAD_SWAP[h]; return b ? String(t).replace(new RegExp('\\b' + h + '\\b', 'g'), b) : t; };
function chooseCommunity(s, name, k) {
  if (!s.yali || s.chosen || !TRADS[k]) return { ok: false };
  const nm = HEROES[k];
  s.gardener = { first: nm, last: '', g: HERO_F[nm] ? 'f' : 'm', yali: true }; s.hero = nm; s.chosen = true; learnTrad(s, k); s.chosenTrad = k;
  if (!s.mats) s.mats = {}; TRAD_GIFT[k].f(s);
  if (s.log) s.log.unshift({ day: s.day, type: 'good', text: nm + ', tu viens des ' + TRADS[k].n + '. Guildéon fait de toi le Relieur : celui ou celle qui réunira les quatre peuples. Un colis de graines est en route.' });
  return { ok: true, name: nm, trad: k, gift: TRAD_GIFT[k].t };
}
function learnTrad(s, k) { if (!s.yali || !TRADS[k]) return false; if (!s.trad) s.trad = {}; if (!s.met) s.met = {}; s.met[k] = 1; s.trad[k] = Math.max(1, s.trad[k] || 0); return true; }

// Calendrier du jeu : jusqu'au jour D0 il suit le calendrier réel (sauvegardes existantes inchangées) ; ensuite 1 saison = 1 mois réel (une année de jeu = 120 jours réels, 1 mois de jeu = 10 jours).
const D0 = 36, CAL_OLD = 365.25 / 120, CAL = 365.25 / 56; // 1 saison = 14 jours réels (1 an de jeu = 56 jours)
let ANCH = null; // ancre de calendrier des anciennes sauvegardes : garde la même date au moment du changement de rythme
function useCalendar(s) { ANCH = s && s.calAnchor ? s.calAnchor : null; }
function calMigrate(s) { if (s && s.calV !== 56) { if (s.calAnchor == null && (s.day || 0) > D0 && !s.demo) s.calAnchor = { day: s.day, ms: START + D0 * DAYMS + (s.day - D0) * DAYMS * CAL_OLD }; s.calV = 56; } useCalendar(s); }
function dateOf(day) { let ms; if (day <= D0) ms = START + day * DAYMS; else if (ANCH && day >= ANCH.day) ms = ANCH.ms + (day - ANCH.day) * DAYMS * CAL; else if (ANCH) ms = START + D0 * DAYMS + (day - D0) * DAYMS * CAL_OLD; else ms = START + D0 * DAYMS + (day - D0) * DAYMS * CAL; const d = new Date(ms); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; }
function dayOfVDate(y, m, d) { const ms = Date.UTC(y, m, d); if (ANCH && ms >= ANCH.ms) return ANCH.day + Math.round((ms - ANCH.ms) / (DAYMS * CAL)); const b = START + D0 * DAYMS; return ms <= b ? Math.round((ms - START) / DAYMS) : D0 + Math.round((ms - b) / (DAYMS * (ANCH ? CAL_OLD : CAL))); }
function dayOfDate(y, m, d) { return Math.round((Date.UTC(y, m, d) - START) / DAYMS); }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const WOODY_S = ['Arbre', 'Arbuste', 'Grimpante'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const xr = (day, salt) => mulberry(day * 104729 + salt * 7717 + 13)();
function extremeOf(day, m, tmin, tmax, rain, hk) {
  let ev = null, hail = false; hk = hk || 0; const H = 1 + 1.6 * hk; // hk : réchauffement (parties peuples), plus d’épisodes extrêmes
  if (day >= 14) {
    const blk = Math.floor(day / 9), bm = dateOf(blk * 9).m, dry = (bm >= 5 && bm <= 8 || hk > .5 && (bm === 4 || bm === 9)) && xr(blk, 1) < .4 + .3 * hk && day - blk * 9 < 5 + Math.round(2 * hk);
    let heat = false; for (let k = 0; k < 5; k++) { const d0 = day - k, m0 = dateOf(d0).m; if (d0 >= 14 && m0 >= 5 && m0 <= 7 && xr(d0, 2) < .045 * H && k < 3 + Math.floor(xr(d0, 3) * 3)) { heat = true; break; } }
    if (heat) { ev = 'canicule'; tmax = r1(Math.max(tmax, 33) + 3 + xr(day, 4) * 4); tmin = r1(Math.max(tmin, 17) + 2); rain = 0; }
    else if (dry) { ev = 'secheresse'; rain = 0; tmax = r1(tmax + 2); }
    if (!ev) {
      if ((m === 3 || m === 4) && xr(day, 5) < .04) { ev = 'gel'; tmin = r1(Math.min(tmin, -2 - xr(day, 6) * 3)); }
      else if ((m === 11 || m === 0 || m === 1) && xr(day, 5) < .05) { ev = 'gel'; tmin = r1(Math.min(tmin, -7 - xr(day, 6) * 5)); }
    }
    if (!ev && (m >= 8 || m <= 3) && xr(day, 7) < .04 * H) { ev = 'tempete'; rain = r1(rain + 6 + xr(day, 8) * 10); }
    if (!ev) { let cold = false; for (let k = 0; k < 5; k++) { const d0 = day - k, m0 = dateOf(d0).m; if (d0 >= 14 && (m0 === 11 || m0 === 0 || m0 === 1) && xr(d0, 15) < .045 && k < 3 + Math.floor(xr(d0, 16) * 3)) { cold = true; break; } } if (cold) { ev = 'froid'; tmin = r1(Math.min(tmin, -8 - xr(day, 17) * 5)); tmax = r1(Math.min(tmax, 1 + xr(day, 18) * 2)); } }
    if (!ev && (m === 10 || m === 11 || m === 0 || m === 1 || m === 2) && tmin <= 1 && xr(day, 12) < .08) { ev = 'neige'; tmin = r1(Math.min(tmin, -2 - xr(day, 13) * 3)); tmax = r1(Math.min(tmax, 1.5)); rain = 0; }
    if (!ev && m >= 3 && m <= 9 && xr(day, 14) < .04 * H) { ev = 'vent'; }
    if (!ev && m >= 5 && m <= 8 && xr(day, 9) < .05 * H) { ev = 'orage'; rain = r1(rain + 10 + xr(day, 10) * 14); hail = xr(day, 11) < .4; }
  }
  return { tmin, tmax, rain, ev, hail };
}
/* Los Alcornocales (Méditerranée, près de l'océan) : hivers doux et pluvieux, presque pas de pluie en été, vent d'est (levante), brume de mer certains matins d'été. Ni neige ni grand gel. */
const CLIM_ALC = [[7,15],[7,16],[9,18],[10,20],[12,24],[15,28],[17,31],[18,32],[16,28],[13,23],[10,18],[8,16]], RAINP_ALC = [.42,.4,.38,.3,.2,.05,.01,.03,.14,.32,.42,.45];
function weatherAlc(day, hk) {
  const m = dateOf(day).m, r = mulberry(day * 7919 + 211), b = CLIM_ALC[m], sw = (r() - .5) * 5, H = 1 + 1.2 * (hk || 0), ete = m >= 5 && m <= 8;
  let tmin = r1(b[0] + sw), tmax = r1(b[1] + sw + (r() - .5) * 2), rain = r() < RAINP_ALC[m] ? r1(2 + r() * r() * 22) : 0, ev = null, hail = false, brume = false;
  if (day >= 14) {
    let heat = false; for (let k = 0; k < 4; k++) { const d0 = day - k, m0 = dateOf(d0).m; if (d0 >= 14 && m0 >= 5 && m0 <= 7 && xr(d0, 42) < .04 * H) { heat = true; break; } }
    if (heat) { ev = 'canicule'; tmax = r1(Math.max(tmax, 34) + 2 + xr(day, 44) * 4); tmin = r1(Math.max(tmin, 19)); rain = 0; }
    else if (ete && xr(Math.floor(day / 7), 41) < .5 + .2 * (hk || 0) && day % 7 < 5) { ev = 'secheresse'; rain = 0; }
    else if ((m >= 9 || m <= 2) && xr(day, 47) < .04 * H) { ev = 'tempete'; rain = r1(rain + 8 + xr(day, 48) * 12); }
    else if ((m === 8 || m === 9) && xr(day, 49) < .06 * H) { ev = 'orage'; rain = r1(rain + 10 + xr(day, 50) * 14); hail = xr(day, 51) < .25; }
    else if (xr(day, 54) < .035 * H) ev = 'vent';
    if (ete && ev !== 'canicule' && ev !== 'orage' && rain < 1 && xr(day, 55) < .3) brume = true;
  }
  return brume ? { tmin, tmax, rain, ev, hail, brume } : { tmin, tmax, rain, ev, hail };
}
/* Komi (taïga, nord-est de l'Europe) : de novembre à la mi-avril, la neige couvre le sol (« manteau ») ; elle fond au printemps (« fonte ») ; l'été est court et une gelée peut revenir en juin ou en août.
   nord : le froid y est normal, seule une vraie gelée hors saison (ev « gel ») est annoncée. */
const CLIM_KOM = [[-21,-13],[-20,-11],[-14,-4],[-5,4],[1,11],[7,18],[11,22],[8,18],[3,11],[-3,3],[-12,-5],[-18,-11]], RAINP_KOM = [0,0,0,.25,.32,.36,.38,.42,.42,.4,0,0];
const SEASONF_LIEU = { kom: [.15,.15,.2,.55,1.1,1.4,1.4,1.3,.9,.5,.2,.15] }; // été court, mais très longues journées
function weatherKom(day, hk) {
  const D = dateOf(day), m = D.m, r = mulberry(day * 7919 + 317), b = CLIM_KOM[m], sw = (r() - .5) * 7, H = 1 + 1.2 * (hk || 0), manteau = m >= 10 || m <= 2 || (m === 3 && D.d <= 15), fonte = !manteau && (m === 3 || (m === 4 && D.d <= 10));
  let tmin = r1(b[0] + sw), tmax = r1(b[1] + sw + (r() - .5) * 2), rain = !manteau && r() < RAINP_KOM[m] ? r1(1 + r() * r() * 14) : 0, ev = null, hail = false;
  if (m >= 5 && m <= 7) tmin = Math.max(tmin, 3); if (manteau) tmax = Math.min(tmax, -1);
  if (day >= 14) {
    let cold = false; if (m === 11 || m <= 1) for (let k = 0; k < 3; k++) { const d0 = day - k, m0 = dateOf(d0).m; if (d0 >= 14 && (m0 === 11 || m0 <= 1) && xr(d0, 62) < .05) { cold = true; break; } }
    if (cold) { ev = 'froid'; tmin = r1(-29 - xr(day, 63) * 8); tmax = r1(tmin + 7); }
    else if ((m === 5 && D.d <= 20 && xr(day, 64) < .12) || (m === 7 && D.d >= 12 && xr(day, 64) < .12) || (m === 8 && xr(day, 64) < .12)) { ev = 'gel'; tmin = r1(-1 - xr(day, 65) * 3); tmax = r1(Math.min(tmax, 13)); }
    else if (m === 6 && xr(Math.floor(day / 7), 66) < .25 + .2 * (hk || 0) && day % 7 < 4) { ev = 'secheresse'; rain = 0; }
    else if (m >= 5 && m <= 7 && xr(day, 67) < .05 * H) { ev = 'orage'; rain = r1(rain + 8 + xr(day, 68) * 12); hail = xr(day, 69) < .25; }
    else if ((m === 9 || m === 4) && xr(day, 70) < .04 * H) { ev = 'tempete'; rain = r1(rain + 5); }
    else if (xr(day, 71) < .025 * H) ev = 'vent';
  }
  const w = { tmin, tmax, rain, ev, hail, nord: true }; if (manteau) w.manteau = true; if (fonte) w.fonte = true; return w;
}
const METEO_LIEU = { alc: weatherAlc, kom: weatherKom };
function weather(day, hk) {
  const m = dateOf(day).m, r = mulberry(day * 7919 + 101), b = CLIM[m], sw = (r() - .5) * 7;
  const tmin = r1(b[0] + sw), tmax = r1(b[1] + sw + (r() - .5) * 2);
  const rain = r() < RAINP[m] ? r1(1 + r() * r() * 18) : 0;
  return extremeOf(day, m, tmin, tmax, rain, hk);
}
/* Réchauffement (nouvelles parties peuples) : les intempéries sont les « méchants » du jeu ; elles s’intensifient au fil des années de jeu (1 an de jeu = 56 jours réels). */
const warmOf = s => s && s.succV === 2 ? Math.min(1, .35 + Math.max(0, (s.day || 0) - (s.born || 0)) / 168) : 0;
/* Météo réelle (si le joueur l’a acceptée) : la pluie, l’orage ou la neige de chez lui passent dans le jeu, le jour même.
   s.realWx = { day, mm, storm, snow } ; les températures restent celles de la saison du jeu. */
function realMix(w, R, m) {
  const o = Object.assign({}, w, { real: true });
  if (R.snow && (m === 11 || m <= 2)) { o.ev = 'neige'; o.tmin = Math.min(o.tmin, -1); o.rain = r1(Math.max(o.rain, R.mm || 2)); }
  else if (R.storm) { if (o.ev === 'canicule' || o.ev === 'secheresse' || !o.ev) o.ev = 'orage'; o.rain = r1(Math.max(o.rain, R.mm || 8)); }
  else if ((R.mm || 0) >= .5) { if (o.ev === 'canicule' || o.ev === 'secheresse') { o.ev = null; o.tmax = r1(Math.min(o.tmax, 27)); } o.rain = r1(Math.max(o.rain, R.mm)); }
  else if (!o.ev) o.rain = 0;
  return o;
}
/* Début de partie peuples : 3 jours de calme (pas de canicule, gel, orage ni sécheresse), le temps de planter ses premières graines */
const graceOf = (s, day) => !!(s && s.yali && s.born != null && day - s.born <= 3 && day >= s.born);
function calmOf(w) { const o = Object.assign({}, w); o.ev = null; o.hail = false; o.tmin = r1(Math.max(o.tmin, 1.2)); o.tmax = r1(Math.min(Math.max(o.tmax, o.tmin + 3), 28)); if (o.rain > 8) o.rain = 8; return o; }
const climate = (s, day) => { const loc = s && METEO_LIEU[s.lieu]; if (loc) { const w = loc(day, warmOf(s)); return graceOf(s, day) ? (w.nord ? Object.assign({}, w, { ev: null, hail: false }) : calmOf(w)) : w; } /* loin de chez soi, la météo réelle du joueur ne compte pas */
  let w = weather(day, warmOf(s)); if (graceOf(s, day)) w = calmOf(w); const R = s && s.realWx; return R && R.day === day ? realMix(w, R, dateOf(day).m) : w; };
const GW = COLS >> 1, NR = 5.2;
const gkOf = i => (((i / COLS) | 0) >> 1) * GW + ((i % COLS) >> 1);
function gcells(k) { const gx = k % GW, gy = (k / GW) | 0, o = []; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const c = gx * 2 + dx, r = gy * 2 + dy; if (r < ROWS) o.push(r * COLS + c); } return o; }
/* ---------- emplacements : guilde (3/5/7), haie (6), plante isolée (1) ---------- */
const LOW = ['Herbacée', 'Racine', 'Couvre-sol'];
function genSlots(arbustes, liane, herb, sol, mixed, rA, rB) {
  const out = [[0, -.15, ['Arbre']]], ring = [];
  for (let k = 0; k < arbustes; k++) ring.push(['Arbuste']);
  if (liane) ring.push(['Grimpante']);
  ring.forEach((pr, k) => { const a = -2.2 + k * (Math.PI * 2 / Math.max(ring.length, 1)) * .98; out.push([Math.cos(a) * rA, Math.sin(a) * rA + .1, pr]); });
  const low = []; for (let k = 0; k < herb; k++) low.push(['Herbacée', 'Racine']); for (let k = 0; k < sol; k++) low.push(['Couvre-sol']); for (let k = 0; k < mixed; k++) low.push(LOW);
  low.forEach((pr, k) => { const a = .55 + k * (Math.PI * 2 / low.length); out.push([Math.cos(a) * rB, Math.sin(a) * rB, pr]); });
  return out.map(q => [+q[0].toFixed(2), +q[1].toFixed(2), q[2]]);
}
const GSL = { 3: genSlots(1, 0, 0, 0, 3, 1.0, 1.35), 5: genSlots(1, 1, 3, 2, 0, 1.15, 1.75), 7: genSlots(2, 1, 5, 3, 0, 1.3, 2.05) };
const SPOT_R = { 3: 1.75, 5: 2.25, 7: 2.65 }, HSP = 1.15;
function slotsOf(sp) {
  if (sp.t === 'single') return [[0, 0, null]];
  if (sp.t === 'hedge') { const n = sp.cells.length, c = Math.cos(sp.a || 0), sn = Math.sin(sp.a || 0); return sp.cells.map((_, k) => { const dx = (k - (n - 1) / 2) * HSP; return [dx * c, dx * sn, sp.b ? null : ['Arbuste', 'Arbre', 'Grimpante']]; }); }
  return GSL[sp.n] || GSL[3];
}
function spotOf(s, i) { return ((s && s.spots) || []).find(o => o.cells.includes(i)) || null; }
function cellPos(s, i) { const sp = spotOf(s, i); if (!sp) return null; const sl = slotsOf(sp)[sp.cells.indexOf(i)]; return [sp.x + sl[0], sp.z + sl[1]]; }
function discsOf(sp) { if (sp.t === 'hedge') return slotsOf(sp).map(q => [sp.x + q[0], sp.z + q[1], .85]); return [[sp.x, sp.z, sp.t === 'single' ? (sp.f ? (sp.r || 1.7) : 1.9) : SPOT_R[sp.n]]]; }
function spotRadius(sp) { return sp.t === 'hedge' ? (sp.cells.length - 1) * HSP / 2 + .85 : sp.t === 'single' ? (sp.f ? (sp.r || 1.7) : 1.9) : SPOT_R[sp.n]; }
function neigh(i, s) {
  if (s && s.spots) {
    const sp = spotOf(s, i); if (!sp) return []; const pi = cellPos(s, i), out = [];
    for (const o of s.spots) for (const j of o.cells) { if (j === i) continue; const pj = cellPos(s, j), d = Math.hypot(pj[0] - pi[0], pj[1] - pi[1]); if (o === sp ? (sp.t !== 'hedge' || d <= 2.4) : d <= 3.4) out.push(j); }
    return out;
  }
  const c = i % COLS, r = (i / COLS) | 0, out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const cc = c + dc, rr = r + dr;
    if (cc >= 0 && cc < COLS && rr >= 0 && rr < ROWS) out.push(rr * COLS + cc);
  }
  return out;
}

function make(P) {
  const byName = {}; P.forEach(p => { if (!byName[p.name]) byName[p.name] = p; });
  // Plantes retirées du jeu : gardées dans la liste (les identifiants = positions ne bougent pas, donc les sauvegardes restent valides) mais jamais proposées.
  const PA = P.filter(p => !p.retired);
  const maturity = p => p.germ + p.croiss;
  const totalDays = p => maturity(p) + p.juv * 365;
  // rythme de jeu : durée réelle visée jusqu'à maturité selon le type de plante (jours réels)
  let RHYTHM = false;
  function targetDays(p) {
    const tot = totalDays(p);
    if (p.kind === 'annuelle') return clamp(tot / 20, 2.5, 12) * 1.3;
    if (p.strate === 'Arbre') return clamp(tot / 50, 40, 60) * 2.2;
    if (p.juv > 0 && (p.strate === 'Arbuste' || p.strate === 'Grimpante')) return clamp(tot / 25, 28, 60) * 1.8;
    return clamp(tot / 12, 5, 21) * 1.2;
  }
  // ----- faune : visiteurs attirés par les habitats et la biodiversité -----
  const FAUNA = [
    { id: 'abeille', fx: 'Pollinise : récoltes +3 %', n: 'Abeille mellifère', d: 'Elle butine tes fleurs et pollinise les vergers.', h: 'Biodiversité ≥ 15 %', ok: x => x.bio >= 15 },
    { id: 'bourdon', fx: 'Pollinise : récoltes +3 %', n: 'Bourdon', d: 'Gros pollinisateur, actif même par temps frais.', h: 'Biodiversité ≥ 25 %', ok: x => x.bio >= 25 },
    { id: 'papillon', fx: 'Pollinise : récoltes +3 %', n: 'Papillon', d: 'Il vient sur les fleurs sauvages.', h: 'Une prairie fleurie ou biodiversité ≥ 30 %', ok: x => x.prairie >= 1 || x.bio >= 30 },
    { id: 'syrphe', fx: 'Moins de maladies : −10 %', n: 'Syrphe', d: 'Sa larve dévore les pucerons.', h: '2 prairies fleuries', ok: x => x.prairie >= 2 },
    { id: 'coccinelle', fx: 'Moins de maladies : −15 %', n: 'Coccinelle', d: 'Grande mangeuse de pucerons.', h: 'Un hôtel à insectes', ok: x => x.hotel >= 1 },
    { id: 'solitaire', fx: 'Pollinise : récoltes +3 %', n: 'Abeille solitaire', d: 'Elle niche dans les tiges et les petits trous du bois.', h: 'Un hôtel à insectes et biodiversité ≥ 20 %', ok: x => x.hotel >= 1 && x.bio >= 20 },
    { id: 'vers', n: 'Ver de terre', d: 'Il aère et enrichit ton sol.', h: 'Sol vivant ≥ 45 %', ok: x => x.soil >= 45 },
    { id: 'carabe', fx: 'Moins de limaces : −20 %', n: 'Carabe', d: 'Chasseur nocturne de limaces.', h: '5 plantes paillées', ok: x => x.mulch >= 5 },
    { id: 'grenouille', fx: 'Moins de limaces : −15 %', n: 'Grenouille', d: 'Elle s’installe près de l’eau et mange les limaces.', h: 'Une mare', ok: x => x.mare >= 1 },
    { id: 'libellule', n: 'Libellule', d: 'Prédatrice de moustiques, signe d’une eau saine.', h: 'Une mare et biodiversité ≥ 30 %', ok: x => x.mare >= 1 && x.bio >= 30 },
    { id: 'crapaud', fx: 'Moins de limaces : −15 %', n: 'Crapaud', d: 'Il chasse la nuit entre tes plantes.', h: 'Une mare et un tas de bois mort', ok: x => x.mare >= 1 && x.bois >= 1 },
    { id: 'lezard', n: 'Lézard des murailles', d: 'Il se chauffe au soleil sur les pierres.', h: 'Un tas de pierres', ok: x => x.pierres >= 1 },
    { id: 'orvet', fx: 'Moins de limaces : −10 %', n: 'Orvet', d: 'Un lézard sans pattes, très discret.', h: 'Tas de pierres et tas de bois mort', ok: x => x.pierres >= 1 && x.bois >= 1 },
    { id: 'herisson', fx: 'Moins de limaces : −25 %', n: 'Hérisson', d: 'Il dort dans le bois mort et mange les limaces.', h: 'Bois mort et biodiversité ≥ 35 %', ok: x => x.bois >= 1 && x.bio >= 35 },
    { id: 'mesange', fx: 'Moins de maladies : −15 %', n: 'Mésange charbonnière', d: 'Une famille mange des centaines de chenilles.', h: 'Un nichoir', ok: x => x.nich >= 1 },
    { id: 'rougegorge', n: 'Rouge-gorge', d: 'Il suit le jardinier qui bêche.', h: 'Un arbre ou arbuste arrivé à maturité', ok: x => x.woodyMat >= 1 },
    { id: 'salamandre', fx: 'Moins de limaces : −10 %', n: 'Salamandre', d: 'Rare, elle aime les coins frais et humides.', h: 'Mare, bois mort et biodiversité ≥ 55 %', ok: x => x.mare >= 1 && x.bois >= 1 && x.bio >= 55 },
    { id: 'chevreuil', n: 'Chevreuil', d: 'Il vient brouter les jeunes pousses à la lisière de ta forêt.', h: 'Visiteur sauvage', ok: () => false },
    { id: 'sanglier', n: 'Sanglier', d: 'Il retourne la terre à la recherche de racines.', h: 'Visiteur sauvage', ok: () => false },
    { id: 'renard', n: 'Renard roux', d: 'Rusé, il rôde près du poulailler.', h: 'Visiteur sauvage', ok: () => false },
    { id: 'belette', n: 'Belette', d: 'Minuscule chasseuse de campagnols.', h: 'Visiteur sauvage', ok: () => false },
    { id: 'oiseaux', fx: 'Visiteurs de la mangeoire', n: 'Oiseaux du jardin', d: 'Mésanges, rouges-gorges et pinsons viennent à la mangeoire.', h: 'Une mangeoire remplie', ok: () => false },
    { id: 'chauve', n: 'Chauve-souris', d: 'Elle mange des milliers de moustiques par nuit.', h: '3 arbres ou arbustes matures et biodiversité ≥ 60 %', ok: x => x.woodyMat >= 3 && x.bio >= 60 },
    { id: 'chouette', n: 'Chouette chevêche', d: 'Chasse les campagnols dans ton jardin.', h: '2 nichoirs et biodiversité ≥ 80 %', ok: x => x.nich >= 2 && x.bio >= 80 },
  ];
  function faunaCheck(s, st, ev) {
    const f = s.grid.filter(Boolean), cnt = k => f.filter(c => c.furn === k).length, pl = f.filter(c => !c.treille && P[c.pid]);
    const x = { bio: st.biodiv, soil: st.soil, prairie: cnt('prairie') + mCount(s), hotel: cnt('hotel'), mare: cnt('mare'), pierres: cnt('pierres'), bois: cnt('boismort'), mulch: pl.filter(c => c.mulch).length, nich: pl.filter(c => c.nichoir).length, woodyMat: pl.filter(c => isWoody(P[c.pid]) && c.stage === 'mature').length };
    s.fauna = s.fauna || {}; let n = 0;
    const pace = !!s.yali; const vv = voie(s, 'veilleurs'); if (pace && s.day - (s.faunaLast == null ? -99 : s.faunaLast) < (vv ? 3 : 4)) return; if (pace && s.succV === 2 && succession(s) < (vv ? .1 : .12) + (vv ? .06 : .07) * FAUNA.filter(a => s.fauna[a.id]).length) return; // parties peuples : un nouvel animal tous les 4 jours au plus
    for (const a of FAUNA) { if (!s.fauna[a.id] && a.ok(x)) { s.fauna[a.id] = s.day; n++; if (pace) { s.faunaLast = s.day; if (!s.firstAnimal) { s.firstAnimal = { id: a.id, day: s.day }; ev.push({ t: 'good', text: 'Le vivant revient : ' + a.n.toLowerCase() + ' est le premier animal à revenir dans le jardin !' }); gainXp(s, 100); } else ev.push({ t: 'good', text: 'Nouvelle visite dans ton jardin : ' + a.n.toLowerCase() + ' !' }); break; } ev.push({ t: 'good', text: 'Nouvelle visite dans ton jardin : ' + a.n.toLowerCase() + ' !' }); } }
    if (n) s.xp = (s.xp || 0), gainXp(s, 60 * n);
  }
  const rhythmMul = p => RHYTHM ? totalDays(p) / targetDays(p) : 1;

  function blank() {
    return { v: SAVE_VERSION, day: 0, grid: Array(NCELL).fill(null), paths: [], cards: {}, mats: { paillage: 2, compost: 1, treille: 0, chemin: 0, pergola: 0, serre: 0, mare: 0, ruche: 0, trogne: 0, canard: 0 }, honey: 0, lawn: Array(LAWN_N).fill(-99), grass: Array(LAWN_N).fill(1), gm: {}, mowTools: { faux: true }, mowTool: 'faux', trees: Array.from({ length: TREE_N }, () => ({ formed: false, last: -999 })), boostUntil: -1, size: 0, rewarded: { 3: true }, family: defaultFamily(), gq: { claimed: {}, cnt: {}, dc: { day: -1 } },
      tank: 300, tankMax: 500, stock: [], eaten: [], boosterDay: -1, boosters: 0, plantings: 0, maxPlantings: 0,
      cookedDay: -1, learnedDay: -1, knowledge: [], log: [], doneToday: { day: -1, n: 0 }, demo: false, w: weather(0), soil: 45, meals: 0 };
  }
  function cell(pid, day, g) { return { pid, g: g || 0, water: 85, health: 100, stress: 0, mulch: false, compostUntil: -1, lastPick: -9999, born: day, ready: false, stage: 'graine' }; }
  function dims(s) { return SIZES[SIZES.length - 1]; }
  function ownDims(s) { return SIZES[s.size || 0]; }
  function isActive(s, i) { const d = dims(s); return (i % COLS) < d[0] && ((i / COLS) | 0) < d[1]; }
  function newGame() {
    const s = fixSave(blank());
    s.plantings = 0; s.maxPlantings = 0; s.mats.paillage = 8; s.mats.compost = 3; s.nurs = true; s.seeds = {}; s.mats.godet = 10; yaliStart(s);
    checkSkills(s, true);
    log(s, 'good', 'Ton jardin est vide : tout reste à planter. Guildéon t’attend pour commencer.');
    return s;
  }
  function log(s, type, text) { s.log.unshift({ day: s.day, type, text }); if (s.log.length > 60) s.log.length = 60; }

  function unlocked(s) {
    const u = new Set(['Racine', 'Herbacée', 'Couvre-sol']); if (s.yali) { u.add('Arbuste'); u.add('Arbre'); } /* mode peuples : une petite guilde complète est possible dès le premier colis */
    for (const k in UNLOCK) if (s.maxPlantings >= UNLOCK[k]) u.add(k);
    return u;
  }
  function phase(c) {
    const p = P[c.pid], mat = maturity(p), tot = totalDays(p); let stage;
    if (c.g < p.germ) stage = 'graine';
    else if (c.g < p.germ + .35 * p.croiss) stage = 'pousse';
    else if (c.g < mat) stage = 'croissance';
    else if (c.g < tot) stage = 'jeune';
    else stage = 'mature';
    const rm = rhythmMul(p); return { stage, prog: clamp(c.g / tot, 0, 1), total: tot / rm, left: Math.max(0, tot - c.g) / rm };
  }
  function inWindow(p, m) { return p.recolte.indexOf(m + 1) >= 0; }
  // récolte tolérée un mois après la fin de la saison (les mois ne durent que ~5 jours de jeu) ; la fraîcheur baisse déjà avec le retard
  function inWindowG(p, m) { return inWindow(p, m) || inWindow(p, (m + 11) % 12); }
  const isWoody = p => !!p && (p.strate === 'Arbre' || p.strate === 'Arbuste') && p.kind !== 'annuelle';
  /* Seed Revolution : en mode « nursery » (nouvelles parties), les cartes de plantes sont des graines et des noyaux à semer en godet avant de planter */
  const KERNEL = new Set(['Noyau', 'Pépin', 'Noisette', 'Amande']);
  function seedKind(p) { return KERNEL.has(p.propagation) || (p.strate === 'Arbre' && p.kg > 0) ? 'noyau' : 'graine'; }
  function germDays(p) { return p.strate === 'Arbre' || KERNEL.has(p.propagation) ? 3 : (p.strate === 'Arbuste' || p.strate === 'Grimpante' || p.germ > 14) ? 2 : 1; }
  /* provenance des graines : s.seedSrc[pid] = { colis, jardin, foret }. Le total reste s.seeds[pid], que d'autres fonctions diminuent directement :
     on recale donc à la lecture. Le reste (anciennes parties) n'a pas de provenance connue et part en premier. */
  function seedOrigins(s, pid) {
    const n = (s.seeds && s.seeds[pid]) || 0, r = (s.seedSrc && s.seedSrc[pid]) || {}, o = { colis: r.colis || 0, foret: r.foret || 0, jardin: r.jardin || 0 }; let over = o.colis + o.foret + o.jardin - n;
    for (const k of ['colis', 'foret', 'jardin']) if (over > 0) { const d = Math.min(over, o[k]); o[k] -= d; over -= d; } o.autre = n - o.colis - o.foret - o.jardin; return o;
  }
  function takeSeed(s, pid, src) { const o = seedOrigins(s, pid), k = o[src] > 0 ? src : ['autre', 'colis', 'foret', 'jardin'].find(x => o[x] > 0); if (k) o[k]--; s.seeds[pid]--; if (!s.seeds[pid]) delete s.seeds[pid]; setOrigins(s, pid, o); return k === 'autre' ? undefined : k; }
  function setOrigins(s, pid, o) { s.seedSrc = s.seedSrc || {}; const r = {}; ['colis', 'foret', 'jardin'].forEach(k => { if (o[k] > 0) r[k] = o[k]; }); if (Object.keys(r).length) s.seedSrc[pid] = r; else delete s.seedSrc[pid]; }
  function addSeed(s, pid, n, src) { n = n || 1; if (s.nurs) { const o = seedOrigins(s, pid); s.seeds = s.seeds || {}; s.seeds[pid] = (s.seeds[pid] || 0) + n; if (src) o[src] += n; setOrigins(s, pid, o); } else s.cards[pid] = (s.cards[pid] || 0) + n; }
  function seedsTotal(s) { return Object.values(s.seeds || {}).reduce((a, b) => a + b, 0); }
  function potNeed(s) { if (s.nurs) return (s.mats.godet || 0) > 0 ? null : 'Il te faut un godet (boutique, « Atelier et serres »).'; if (!((s.mats.alveoles || 0) > 0)) return 'Il te faut une plaque alvéolée (boutique, « Atelier et serres »).'; if (!((s.mats.terreau || 0) > 0)) return 'Il te faut du terreau à semis (boutique, « Matériaux »).'; return null; }
  function potUse(s) { if (s.nurs) s.mats.godet--; else s.mats.terreau--; }
  /* mode peuples : arbres et arbustes arrivent en jeunes plants en pot, plantables toute l’année (à bien arroser l’été) */
  function plantSeason(s, p, m) { return sowable(p, m) || !!(s && s.yali && (p.strate === 'Arbre' || p.strate === 'Arbuste')); }
  function sowable(p, m) { return p.semis.indexOf(m + 1) >= 0 || ((p.strate === 'Arbre' || p.strate === 'Arbuste') && (m >= 10 || m <= 1)); }

  // ----- synergies de voisinage -----
  function synergy(s, i) {
    const c = s.grid[i], res = { growth: 0, yield: 0, evap: 1, notes: [], score: 0 };
    if (!c || c.treille) return res;
    const p = P[c.pid], m = dateOf(s.day).m;
    let azote = 0, mell = 0, rep = 0, couvre = 0, mul = 0, comp = 0, same = 0, support = false, tree = null, pathNear = -1;
    const add = (t, text, from, g, y) => {
      res.growth += g || 0; res.yield += y || 0;
      const ex = res.notes.find(n => n.text === text);
      if (ex) { ex.n++; ex.froms.push(from); return; }
      res.notes.push({ t, text, from, froms: [from], n: 1 }); res.score += t === 'good' ? 1 : -1;
    };
    for (const j of neigh(i, s)) {
      const n = s.grid[j]; if (!n) continue;
      if (n.treille || n.supp) {
        const f = n.treille ? (n.furn || 'treille') : n.supp;
        if ((f === 'treille' || f === 'pergola') && p.strate === 'Grimpante') support = true;
        if (f === 'pergola' && p.soleil <= 4 && m >= 4 && m <= 7) add('good', 'La pergola voisine donne une ombre fraîche : ' + p.name + ' apprécie.', j, .06, 0);
        if (f === 'mare' && n.ducks) add('good', 'Les canards coureurs indiens de la mare mangent les limaces : ' + p.name.toLowerCase() + ' est mieux protégé.', j, .02, .03);
        if (f === 'mare') { res.evap = Math.min(res.evap, .85); add('good', 'La mare voisine garde l’air humide et attire grenouilles et libellules : moins de limaces, plus de pollinisateurs.', j, .03, .07); }
        if (f === 'grandeserre') add('good', 'La grande serre voisine garde la chaleur : les plantes frileuses y prospèrent, même en hiver.', j, (m >= 10 || m <= 3) ? .22 : .06, isExo(p) ? .12 : 0);
        if (f === 'serre') add('good', 'La serre voisine abrite du gel et réchauffe le sol en hiver.', j, (m >= 10 || m <= 2) ? .12 : 0, 0);
                if (f === 'ruche' && (p.kind === 'vivace' || p.tags.includes('gourmand'))) add('good', 'La ruche voisine : les abeilles pollinisent, plus de fruits pour ' + p.name + '.', j, 0, .1);
        if (n.treille) continue;
      }
      const q = P[n.pid], st = phase(n).stage;
      if (n.nichoir) add('good', 'Un nichoir à mésanges voisin : les mésanges mangent chenilles et pucerons.', j, 0, .04);
      if (p.strate === 'Grimpante' && q.strate === 'Arbre') support = true;
      if (st === 'graine') continue;
      if (q.tags.includes('azote') && p.tags.includes('gourmand') && azote < 2) { azote++; add('good', q.name + ' fixe l’azote de l’air : ' + p.name + ' en profite.', j, .12, .12); }
      if (q.tags.includes('mellifere') && (p.kind === 'vivace' || (p.tags.includes('gourmand') && p.kg >= 1)) && q.pid !== c.pid && mell < 2) { mell++; add('good', q.name + ' attire les pollinisateurs : plus de fruits pour ' + p.name + '.', j, 0, .1); }
      if (q.tags.includes('repulsif') && q.pid !== c.pid && rep < 2) { rep++; add('good', q.name + ' (odeur forte) éloigne une partie des ravageurs.', j, .03, .08); }
      if (q.strate === 'Couvre-sol' && couvre < 1 && q.pid !== c.pid) { couvre++; res.evap = .8; add('good', q.name + ' couvre le sol : il garde l’humidité, tu arroses moins.', j, 0, 0); }
      if (q.tags.includes('mulch') && mul < 1) { mul++; add('good', q.name + ' nourrit le sol quand on la fauche.', j, .08, 0); }
      if (q.strate === 'Arbre' && p.strate === 'Arbre' && comp < 2) { comp++; add('bad', 'Deux arbres côte à côte se disputent lumière et eau.', j, -.15, -.1); }
      if (q.strate === 'Arbre' && p.strate !== 'Arbre') { const qs = phase(n).stage; if (qs === 'jeune' || qs === 'mature') tree = { j, q }; }
      if (n.pid === c.pid && same < 1 && !(p.strate === 'Couvre-sol')) { same++; add('bad', 'Même espèce voisine : les maladies se transmettent plus vite.', j, -.1, 0); }
    }
    if (c.supp) support = true;
    if (p.strate === 'Grimpante') {
      if (support) add('good', p.name + (c.supp ? ' grimpe sur ' + (c.supp === 'pergola' ? 'la pergola' : 'la treille') + '.' : ' grimpe sur le support voisin.'), -1, c.supp ? .06 : 0, c.supp ? .06 : 0);
      else add('bad', p.name + ' n’a rien pour grimper : sans treille, pergola ou arbre voisin, elle ne pousse presque pas.', -1, -.4, -.2);
    }
    // accès : les sentiers se forment d'eux-mêmes entre les guildes (plus de pénalité d'enclavement)
    if (tree) {
      if (p.soleil >= 6) add('bad', tree.q.name + ' fait de l’ombre : ' + p.name + ' manque de soleil (besoin : ' + p.soleil + ' h).', tree.j, -.25, -.25);
      else if (p.soleil <= 4 && m >= 4 && m <= 7) add('good', tree.q.name + ' donne une ombre d’été que ' + p.name + ' apprécie.', tree.j, .08, 0);
    }
    { const gd = guildOf(s, i);
      if (gd) { if (gd.auto) add('good', 'Guilde autonome : l’arbre, un fixateur d’azote et un attracteur de pollinisateurs ou répulsif travaillent ensemble. ' + p.name + ' pousse mieux et donne plus.', gd.c, .12, .15);
        else add('good', 'Guilde : un arbre entouré d’au moins 4 strates et 5 espèces différentes. ' + p.name + ' pousse un peu mieux et donne plus.', gd.c, .06, .08); } }
    res.growth = clamp(res.growth, -.6, .5); res.yield = clamp(res.yield, -.5, .5);
    return res;
  }

  // ----- récolte -----
  function ready(s, c) {
    if (!c || c.treille) return false;
    const p = P[c.pid]; if (!p.recolte.length || p.kg <= 0) return false;
    if (phase(c).stage !== 'mature') return false;
    if (!inWindowG(p, dateOf(s.day).m)) return false;
    if (p.kind === 'annuelle') return true;
    if (p.kind === 'continue') return s.day - c.lastPick >= p.regrow;
    return s.day - c.lastPick >= 94;
  }
  function yieldKg(s, i) {
    const c = s.grid[i], p = P[c.pid], sy = synergy(s, i);
    let kg = (p.kind === 'continue' ? p.kg * .3 : p.kg) * (KGM[p.kind] || 1) * (RHYTHM ? .5 : 1);
    if (p.kind === 'vivace' && p.juv > 0) { const yrs = (c.g - totalDays(p)) / 365; kg *= Math.min(1, .35 + .65 * Math.max(0, yrs) / 4); }
    const late = c.ready && c.readyDay != null ? s.day - c.readyDay : 0, fresh = late <= 3 ? 1 : Math.max(.5, 1 - (late - 3) * .04), cared = s.day - (c.care == null ? -99 : c.care) <= 3 ? 1.2 : 1;
    return Math.max(0, r2(kg * fresh * cared * (c.health / 100) * (1 + sy.yield) * (c.pruned === pruneKey(s) ? 1.1 : 1) * (c.sick ? .7 : 1) * (c.grafted ? 1 + .1 * c.grafted : 1) * faunaYield(s)));
  }
  function harvest(s, i) {
    const c = s.grid[i]; if (!ready(s, c)) return { ok: false };
    const p = P[c.pid], kg = yieldKg(s, i);
    s.waste = r2((s.waste || 0) + kg * .6); s.stock.push({ pid: p.id, kg, day: s.day }); macAdd(s, p.id, kg); (s.prod = s.prod || []).push({ day: s.day, kcal: Math.round(kg * 10 * p.kcal) });
    if (p.kind === 'annuelle') { s.grid[i] = null; s.soil = clamp(s.soil + .3, 0, 100); }
    else c.lastPick = s.day;
    const lateD = c.readyDay != null ? s.day - c.readyDay : 0; c.readyDay = null; c.ready = false;
    log(s, 'good', 'Récolte : ' + kg.toFixed(2).replace('.', ',') + ' kg de ' + p.name.toLowerCase() + (lateD > 3 ? ' (un peu passé : récolte plus vite la prochaine fois).' : '.'));
    discover(s, 'harvest', p.id, 60);
    let seed = false; if (p.kind !== 'vivace' && s.seedDay !== s.day && mulberry(s.day * 31 + i * 7 + s.plantings)() < .22) { s.seedDay = s.day; addSeed(s, p.id, 1, 'jardin'); seed = true; log(s, 'good', 'Tu as gardé des graines de ' + p.name.toLowerCase() + (s.nurs ? ' : à semer dans la nursery.' : ' : une carte en plus.')); }
    bump(s, 'harvest'); return { ok: true, kg, name: p.name, seed };
  }
  function mowReady(s, c) { return c && !c.treille && P[c.pid].tags.includes('mulch') && phase(c).stage !== 'graine' && phase(c).stage !== 'pousse' && s.day - c.lastPick >= 21; }
  function mow(s, i) { const c = s.grid[i]; if (!mowReady(s, c)) return false; c.lastPick = s.day; s.mats.paillage += 2; log(s, 'good', 'Consoude fauchée : +2 paillage.'); bump(s); return true; }
  function gqInit(s) { if (!s.gq) s.gq = { claimed: {}, cnt: {}, dc: { day: -1 } }; if (!s.gq.claimed) s.gq.claimed = {}; if (!s.gq.cnt) s.gq.cnt = {}; if (!s.gq.dc) s.gq.dc = { day: -1 }; return s.gq; }
  /* Ginkgos : en mode peuples, ils ne viennent que de l'arbre à ginkgos et des colis reçus (choix de Yali, 20 déc. 2026). */
  function gkGain(s, n, src) { if (!(n > 0)) return 0; if (s.yali && src !== 'arbre' && src !== 'colis') return 0; s.feves = (s.feves || 0) + n; return n; }
  function bump(s, k, n) { if (s.doneToday.day !== s.day) { s.doneToday = { day: s.day, n: 0 }; s.streak = (s.streak || 0) + 1; s.lastActive = s.day; if (s.streak % 7 === 0) { if (s.yali) { s.mats.compost = (s.mats.compost || 0) + 1; log(s, 'good', s.streak + ' jours passés au jardin : un sac de compost offert par la Communauté.'); } else { s.feves = (s.feves || 0) + 6; log(s, 'good', s.streak + ' jours passés au jardin : 6 ginkgos offerts.'); } } } s.doneToday.n++; if (k) { const g = gqInit(s), a = n == null ? 1 : n; g.cnt[k] = (g.cnt[k] || 0) + a; if (g.dc.day !== s.day) g.dc = { day: s.day }; g.dc[k] = (g.dc[k] || 0) + a; }  if (k && XPB[k]) gainXp(s, XPB[k] * (n == null ? 1 : n)); }

  // ----- actions -----
  function climbSupport(s, i) {
    const o = s.grid[i]; if (o && o.treille && (o.furn === 'treille' || o.furn === 'pergola')) return true;
    const pq = s.pq || [];
    return neigh(i, s).some(j => { const n = s.grid[j]; if (n) { if (n.treille) return n.furn === 'treille' || n.furn === 'pergola'; return P[n.pid].strate === 'Arbre'; } return pq.some(q => q.i === j && P[q.pid].strate === 'Arbre'); });
  }
  const CLIMB_MSG = 'Une plante grimpante a besoin d’un support : pose-la sur une treille ou une pergola, ou juste à côté, ou plante-la contre un arbre.';
  function plantCheck(s, i, pid) {
    const p = P[pid];
    if (!p) return { ok: false, msg: 'Carte inconnue.' };
    if (!(s.cards[pid] > 0)) return { ok: false, msg: 'Tu n’as plus cette carte.' };
    if (!isActive(s, i)) return { ok: false, msg: 'Cette parcelle n’est pas encore à toi : agrandis le terrain.' };
    if ((s.pq || []).some(q => q.i === i)) return { ok: false, msg: 'Une plantation est déjà prévue ici.' };
    const occ = s.grid[i];
    if (occ && !(occ.treille && (occ.furn === 'treille' || occ.furn === 'pergola') && p.strate === 'Grimpante')) return { ok: false, msg: 'Cette parcelle est occupée.' };
    if (!unlocked(s).has(p.strate)) return { ok: false, msg: 'Strate pas encore débloquée.' };
    if (s.spots && !spotOf(s, i)) return { ok: false, msg: 'Pose d’abord un emplacement avec la pelle (guilde, haie ou plante isolée).' };
    if (s.spots && !occ) { const sp0 = spotOf(s, i); if (sp0 && sp0.b && p.kind !== 'annuelle') return { ok: false, msg: 'Une butte potager n’accueille que des plantes annuelles (légumes, aromatiques, fleurs).' }; }
    if (s.spots && !occ) { const sp = spotOf(s, i); if (sp) { const pr = slotsOf(sp)[sp.cells.indexOf(i)][2]; if (pr && !pr.includes(p.strate)) return { ok: false, msg: 'Cet emplacement accueille : ' + pr.map(x => x === 'Grimpante' ? 'liane' : x.toLowerCase()).join(' ou ') + '. ' + p.name + ' est ' + (p.strate === 'Grimpante' ? 'une liane' : 'de strate ' + p.strate.toLowerCase()) + '.' }; } }
    if (p.strate === 'Grimpante' && !climbSupport(s, i)) return { ok: false, msg: CLIMB_MSG };
    const m = dateOf(s.day).m;
    if (!plantSeason(s, p, m)) return { ok: false, msg: 'Pas la bonne saison pour ' + p.name.toLowerCase() + ' (' + (['Arbre', 'Arbuste', 'Grimpante'].includes(p.strate) ? 'plantation' : 'semis') + ' : ' + monthRange(p.semis) + '). Garde la carte.' };
    return { ok: true };
  }
  function queuePlant(s, i, pid, opt) { const c = plantCheck(s, i, pid); if (!c.ok) return c; s.cards[pid]--; if (!s.cards[pid]) delete s.cards[pid]; (s.pq = s.pq || []).push({ i, pid, noyau: !!(opt && opt.noyau && isWoody(P[pid])) }); return { ok: true }; }
  function cancelPlant(s, i) { const k = (s.pq || []).findIndex(q => q.i === i); if (k < 0) return { ok: false }; const q = s.pq.splice(k, 1)[0]; s.cards[q.pid] = (s.cards[q.pid] || 0) + 1; return { ok: true, name: P[q.pid].name }; }
  function finishPlant(s, i) { const k = (s.pq || []).findIndex(q => q.i === i); if (k < 0) return { ok: false, none: true }; const q = s.pq.splice(k, 1)[0]; s.cards[q.pid] = (s.cards[q.pid] || 0) + 1; const r = plant(s, i, q.pid, { noyau: q.noyau }); return r; }
  function flushPlantQueue(s) { (s.pq || []).slice().forEach(q => finishPlant(s, q.i)); s.pq = []; }
  function plantSpeed(s, pid) { const lv = Math.max(1, skillLevel(s, 'plantation')); const woody = ['Arbre', 'Arbuste'].includes((P[pid] || {}).strate); return { sec: [7, 6, 4.5, 3, 2][lv - 1] * (woody ? 1.5 : 1), batch: [1, 1, 2, 2, 4][lv - 1], lv }; }
  function plant(s, i, pid, opt) {
    const p = P[pid];
    if (!p) return { ok: false, msg: 'Carte inconnue.' };
    if (!(s.cards[pid] > 0)) return { ok: false, msg: 'Tu n’as plus cette carte.' };
    if (!isActive(s, i)) return { ok: false, msg: 'Cette parcelle n’est pas encore à toi : agrandis le terrain.' };
    const occ = s.grid[i];
    if (occ && !(occ.treille && (occ.furn === 'treille' || occ.furn === 'pergola') && p.strate === 'Grimpante')) return { ok: false, msg: 'Cette parcelle est occupée.' };
    if (!unlocked(s).has(p.strate)) return { ok: false, msg: 'Strate pas encore débloquée.' };
    if (p.strate === 'Grimpante' && !climbSupport(s, i)) return { ok: false, msg: CLIMB_MSG };
    const m = dateOf(s.day).m;
    if (!plantSeason(s, p, m)) return { ok: false, msg: 'Pas la bonne saison pour ' + p.name.toLowerCase() + ' (' + (['Arbre', 'Arbuste', 'Grimpante'].includes(p.strate) ? 'plantation' : 'semis') + ' : ' + monthRange(p.semis) + '). Garde la carte.' };
    s.cards[pid]--; if (!s.cards[pid]) delete s.cards[pid];
    s.grid[i] = cell(pid, s.day); { const wd = isWoody(p), ny = wd && !!(opt && opt.noyau); if (ny) s.grid[i].noyau = true; else if (wd) { s.grid[i].g = maturity(p) + Math.round(.5 * p.juv * 365); s.grid[i].young = true; } } if (occ && occ.treille) s.grid[i].supp = occ.furn; s.plantings++; s.maxPlantings = Math.max(s.maxPlantings, s.plantings); discover(s, 'plant', pid, 30);
    if (s.yali && !sowable(p, m) && isWoody(p) && !s.grid[i].noyau) log(s, 'info', p.name + ' planté hors saison, en pot : arrose-le bien et paille-le, surtout s’il fait chaud.');
    log(s, 'good', s.grid[i].noyau ? p.name + ' : semis en pleine terre. Il sera long, mais il se débrouillera tout seul.' : p.name + ' planté' + (s.grid[i].young ? ' (jeune plant)' : p.propagation === 'Plant' ? '' : ' (' + p.propagation.toLowerCase() + ')') + '.');
    let reward = null; const gl = []; s.rewarded = s.rewarded || {};
    for (const [n, gift, label] of MILESTONES) if (s.maxPlantings >= n && !s.rewarded[n]) { s.rewarded[n] = true; for (const k in gift) s.mats[k] = (s.mats[k] || 0) + gift[k]; gl.push(label); }
    if (gl.length) { reward = 'Palier de plantations : tu reçois ' + gl.join(', ') + '.'; log(s, 'good', reward); }
    s.skills.species[pid] = 1; gainSkill(s, 'plantation', 1); gainXp(s, p.strate === 'Arbre' ? 35 : p.strate === 'Arbuste' || p.strate === 'Grimpante' ? 10 : 0); checkSkills(s); bump(s); return { ok: true, reward };
  }

  /* ---------- champs de monoculture à racheter ---------- */
  const FIELD_PRICE = [20, 35, 55];
  const FCROPS = {
    ble: { pid: 539, n: 'Blé', e: '🌾', m: [10, 11], days: 90, kg: 34, col: 0xe0b84a, d: 'Céréale d’automne : on sème en octobre-novembre.' },
    mais: { pid: 376, n: 'Maïs', e: '🌽', m: [4, 5], days: 70, kg: 48, col: 0x9cbc3c, d: 'Grande céréale d’été : semis d’avril à mai.' },
    tournesol: { pid: 418, n: 'Tournesol', e: '🌻', m: [4, 5], days: 65, kg: 26, col: 0xf2c21a, d: 'Fleurit en été et nourrit les pollinisateurs.' },
    patate: { pid: 478, n: 'Pomme de terre', e: '🥔', m: [3, 4], days: 60, kg: 62, col: 0x6a9a3a, d: 'Plantation de mars à avril, récolte généreuse.' },
    colza: { pid: 521, n: 'Colza', e: '🌼', m: [8, 9], days: 80, kg: 22, col: 0xe8d23a, d: 'Semis d’août à septembre, floraison jaune au printemps.' }
  };
  function fieldsOf(s) { if (!Array.isArray(s.fields)) s.fields = []; while (s.fields.length < FIELD_PRICE.length) s.fields.push({ b: 0, crop: null, day: 0, last: null }); return s.fields; }
  function fieldBuy(s, k) {
    const f = fieldsOf(s)[k]; if (!f) return { ok: false, msg: 'Champ inconnu.' }; if (f.b) return { ok: false, msg: 'Ce champ est déjà à toi.' };
    if (k > 0 && !fieldsOf(s)[k - 1].b) return { ok: false, msg: 'Rachète d’abord le champ précédent.' };
    if ((s.feves || 0) < FIELD_PRICE[k]) return { ok: false, msg: 'Il te manque ' + (FIELD_PRICE[k] - (s.feves || 0)) + ' ginkgos.' };
    s.feves -= FIELD_PRICE[k]; f.b = 1; log(s, 'good', 'Tu as racheté le champ ' + (k + 1) + ' : une parcelle à cultiver en monoculture.'); gainXp(s, 20); bump(s); return { ok: true };
  }
  function fieldSowCheck(s, k, c) {
    const f = fieldsOf(s)[k], cr = FCROPS[c]; if (!f || !f.b) return { ok: false, msg: 'Ce champ n’est pas encore à toi.' }; if (!cr) return { ok: false, msg: 'Culture inconnue.' };
    if (f.crop) return { ok: false, msg: 'Ce champ est déjà semé.' };
    if (!cr.m.includes(dateOf(s.day).m + 1)) return { ok: false, msg: cr.n + ' : semis en ' + cr.m.map(mo => ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][mo]).join(' ou ') + ' seulement.' };
    return { ok: true };
  }
  function fieldSow(s, k, c) {
    const r = fieldSowCheck(s, k, c); if (!r.ok) return r; const f = fieldsOf(s)[k]; f.crop = c; f.day = s.day; log(s, 'good', FCROPS[c].n + ' semé sur tout le champ ' + (k + 1) + '.'); gainXp(s, 6); bump(s); return { ok: true };
  }
  function fieldGrowth(s, k) { const f = fieldsOf(s)[k]; if (!f || !f.crop) return 0; return Math.max(0, Math.min(1, (s.day - f.day) / FCROPS[f.crop].days)); }
  function fieldReady(s, k) { const f = fieldsOf(s)[k]; return !!(f && f.crop && fieldGrowth(s, k) >= 1); }
  function fieldHarvest(s, k) {
    const f = fieldsOf(s)[k]; if (!f || !f.crop) return { ok: false, msg: 'Rien à récolter ici.' }; if (!fieldReady(s, k)) return { ok: false, msg: 'La culture n’est pas encore mûre.' };
    const cr = FCROPS[f.crop]; let kg = cr.kg, notes = [];
    if (f.last === f.crop) { kg *= .72; notes.push('Même culture que la dernière fois : le sol s’appauvrit (−28 %). Pense à la rotation.'); }
    if (xr(s.day, 300 + k) < .22) { kg *= .6; notes.push('Les ravageurs ont profité de la monoculture : −40 % de récolte.'); }
    kg = Math.round(kg * 10) / 10; s.stock.push({ pid: cr.pid, kg, day: s.day }); macAdd(s, cr.pid, kg); (s.prod = s.prod || []).push({ day: s.day, kcal: Math.round(kg * ((P[cr.pid] || {}).kcal || 300) / 10) });
    f.last = f.crop; f.crop = null; f.day = 0; s.harvested = (s.harvested || 0) + kg; log(s, 'good', 'Récolte du champ ' + (k + 1) + ' : ' + kg.toFixed(1).replace('.', ',') + ' kg de ' + cr.n.toLowerCase() + '.'); gainXp(s, 12); bump(s);
    return { ok: true, kg, name: cr.n, notes };
  }

  /* ---------- la forêt : clairière à gérer (bois, lianes, replantation) ---------- */
  const FSLOTS = [[-9, -4], [-5, -10], [2, -12], [9, -9], [13, -2], [12, 6], [7, 12], [-1, 13], [-8, 10], [-13, 3], [-16, -6], [16, 11]];
  const TSP = {
    chene: { n: 'Chêne', days: 170, wood: 7 }, hetre: { n: 'Hêtre', days: 150, wood: 6 }, charme: { n: 'Charme', days: 120, wood: 5 },
    chataignier: { n: 'Châtaignier', days: 140, wood: 6 }, bouleau: { n: 'Bouleau', days: 90, wood: 3 }, noyer: { n: 'Noyer', days: 150, wood: 4 }
  };
  const PLANTABLE = ['chataignier', 'noyer'], FOREST_MAXPLANT = 6;
  const FOREST_PLANT = 4, LIANE_PID = [18, 113, 302, 604, 168];
  function forestOf(s) {
    if (!s.forest || !Array.isArray(s.forest.slots)) { const ini = ['chene', 'hetre', 'charme', 'chene', 'bouleau', 'chataignier', 'hetre', 'chene', 'charme', null, null, null]; s.forest = { slots: FSLOTS.map((q, k) => ({ k, dx: q[0], dz: q[1], sp: ini[k], st: ini[k] ? 'grand' : 'vide', day: 0, liane: null, lday: 0 })), cut: 0, planted: 0 }; }
    return s.forest;
  }
  function slotState(s, k) { const f = forestOf(s), o = f.slots[k]; if (!o) return null; if (o.st === 'jeune') { const g = Math.min(1, (s.day - o.day) / TSP[o.sp].days); if (g >= 1) { o.st = 'grand'; return Object.assign({}, o, { g: 1 }); } return Object.assign({}, o, { g }); } return Object.assign({}, o, { g: o.st === 'grand' ? 1 : 0 }); }
  function forestCut(s, k) {
    const o = forestOf(s).slots[k], st = slotState(s, k); if (!o || st.st !== 'grand') return { ok: false, msg: 'Seul un grand arbre se coupe.' };
    const sp = TSP[o.sp], w = sp.wood + (skillLevel(s, 'trogne') >= 2 ? 1 : 0); s.wood = r2((s.wood || 0) + w); s.mats.paillage = (s.mats.paillage || 0) + 3; const lian = o.liane;
    o.st = 'souche'; o.day = s.day; o.liane = null; forestOf(s).cut++; log(s, 'good', sp.n + ' abattu : +' + w + ' bûches et un peu de paillage. La souche va rejeter.'); gainXp(s, 8); gainSkill(s, 'trogne', 1); bump(s);
    const fh = forestHealth(s); return { ok: true, wood: w, name: sp.n, lost: lian, health: fh.score, warn: fh.score < 45 ? 'La forêt s’éclaircit trop : replante des arbres pour la garder en bonne santé.' : '' };
  }
  function forestPlant(s, k, sp) {
    const o = forestOf(s).slots[k], st = slotState(s, k); if (!o || !TSP[sp] || !PLANTABLE.includes(sp)) return { ok: false, msg: 'Ici, on ne replante que des châtaigniers et des noyers.' }; if (st.st === 'grand' || st.st === 'jeune') return { ok: false, msg: 'Il y a déjà un arbre ici.' }; if (forestOf(s).slots.filter(q => q.pl).length >= FOREST_MAXPLANT) return { ok: false, msg: 'La clairière est replantée : ' + FOREST_MAXPLANT + ' arbres au plus, laisse la forêt faire le reste.' };
    if ((s.feves || 0) < FOREST_PLANT) return { ok: false, msg: 'Il te manque ' + (FOREST_PLANT - (s.feves || 0)) + ' ginkgos pour un jeune plant.' };
    s.feves -= FOREST_PLANT; o.sp = sp; o.st = 'jeune'; o.day = s.day; o.liane = null; o.pl = 1; forestOf(s).planted++; log(s, 'good', TSP[sp].n + ' planté en forêt. Il mettra des mois à devenir grand.'); gainXp(s, 10); bump(s); return { ok: true, name: TSP[sp].n };
  }
  function lianeChoices(s) { return Object.keys(s.cards || {}).map(Number).filter(pid => P[pid] && P[pid].strate === 'Grimpante'); }
  function forestLiane(s, k, pid) {
    const o = forestOf(s).slots[k], st = slotState(s, k); if (!o || st.st !== 'grand') return { ok: false, msg: 'Une liane ne grimpe que sur un grand arbre.' }; if (o.liane) return { ok: false, msg: 'Cet arbre porte déjà une liane.' };
    if (!(s.cards[pid] > 0) || !P[pid] || P[pid].strate !== 'Grimpante') return { ok: false, msg: 'Tu n’as pas cette liane en réserve.' };
    s.cards[pid]--; if (!s.cards[pid]) delete s.cards[pid]; o.liane = pid; o.lday = s.day; o.lh = 0; s.skills && s.skills.species && (s.skills.species[pid] = 1); discover(s, 'plant', pid, 20); log(s, 'good', P[pid].name + ' plantée au pied d’un ' + TSP[o.sp].n.toLowerCase() + ' : elle grimpera dans la couronne.'); gainXp(s, 8); bump(s); return { ok: true, name: P[pid].name };
  }
  function lianeReady(s, k) { const o = forestOf(s).slots[k]; if (!o || !o.liane || slotState(s, k).st !== 'grand') return false; const p = P[o.liane]; return p.kg > 0 && inWindowG(p, dateOf(s.day).m) && s.day - (o.lh || -99) >= 20 && s.day - o.lday >= 10; }
  function lianeHarvest(s, k) { const o = forestOf(s).slots[k]; if (!lianeReady(s, k)) return { ok: false, msg: 'Pas de fruits pour l’instant.' }; const p = P[o.liane], kg = r2(Math.min(2.5, p.kg * .5)); o.lh = s.day; s.stock.push({ pid: p.id, kg, day: s.day }); log(s, 'good', 'Récolte en forêt : ' + kg + ' kg de ' + p.name.toLowerCase() + '.'); gainXp(s, 6); bump(s); return { ok: true, kg, name: p.name }; }
  function forestHealth(s) {
    const f = forestOf(s), sl = f.slots.map((o, k) => slotState(s, k)), grand = sl.filter(o => o.st === 'grand'), jeune = sl.filter(o => o.st === 'jeune'), sp = new Set(sl.filter(o => o.st === 'grand' || o.st === 'jeune').map(o => o.sp)), lian = sl.filter(o => o.liane).length, dead = sl.filter(o => o.st === 'souche').length;
    const score = Math.round(Math.max(0, Math.min(100, grand.length / sl.length * 42 + jeune.length / sl.length * 12 + Math.min(5, sp.size) * 6 + Math.min(4, lian) * 4 + Math.min(3, dead) * 2)));
    return { score, grand: grand.length, jeune: jeune.length, species: sp.size, lianes: lian, souches: dead, total: sl.length };
  }

  /* ---------- champignons de la forêt : vraies espèces, saison, pluie, arbre hôte ---------- */
  /* tox : 0 comestible · 1 immangeable (gâche le plat) · 2 toxique · 3 mortel */
  const MUSH = {
    cepe: { n: 'Cèpe de Bordeaux', lat: 'Boletus edulis', tox: 0, m: [6, 7, 8, 9, 10], h: ['chene', 'chataignier', 'hetre', 'charme'], kg: .35, twin: ['amer', 'satan'],
      t: ['Chapeau brun noisette, bombé, un peu luisant par temps humide.', 'Dessous à tubes (pores) blancs puis verdâtres, sans lames.', 'Pied trapu, renflé, orné d’un fin réseau blanc.', 'Chair blanche qui ne change pas de couleur, odeur de noisette.'], info: 'Le roi du châtaignier et du chêne : il vit en symbiose avec leurs racines.' },
    bai: { n: 'Bolet bai', lat: 'Imleria badia', tox: 0, m: [8, 9, 10, 11], h: ['chataignier', 'chene', 'hetre'], kg: .3, twin: ['amer'],
      t: ['Chapeau brun marron, lisse et velouté.', 'Dessous à tubes jaune pâle qui bleuissent à la pression.', 'Pied brun clair, fibreux, sans réseau.', 'Chair crème qui bleuit légèrement à la coupe.'], info: 'Un bolet commun sous les châtaigniers. Il bleuit, mais c’est bon signe ici.' },
    girolle: { n: 'Girolle', lat: 'Cantharellus cibarius', tox: 0, m: [6, 7, 8, 9, 10], h: ['chene', 'hetre', 'charme', 'chataignier'], kg: .25, twin: ['olivier', 'orellanus'],
      t: ['Chapeau jaune d’œuf, irrégulier, en entonnoir.', 'Dessous à plis épais et ramifiés qui descendent sur le pied (pas de vraies lames).', 'Pied plein, jaune, qui s’amincit vers le bas.', 'Chair blanc-jaune, odeur d’abricot.'], info: 'Elle a des sosies redoutables : fais toujours contrôler ta récolte.' },
    pied: { n: 'Pied-de-mouton', lat: 'Hydnum repandum', tox: 0, m: [8, 9, 10, 11], h: ['chene', 'hetre', 'chataignier', 'charme'], kg: .3, twin: [],
      t: ['Chapeau crème orangé, irrégulier, un peu ondulé.', 'Dessous couvert de petits aiguillons fragiles, pas de lames.', 'Pied court, épais, blanc crème.', 'Chair blanche et cassante, odeur douce de fruit.'], info: 'Facile à reconnaître grâce à ses aiguillons.' },
    trompette: { n: 'Trompette-de-la-mort', lat: 'Craterellus cornucopioides', tox: 0, m: [8, 9, 10, 11], h: ['hetre', 'chene', 'charme'], kg: .2, twin: [],
      t: ['Entonnoir noir à gris-brun, bord ondulé.', 'Face externe lisse, gris cendré, sans lames.', 'Pied creux qui se confond avec l’entonnoir.', 'Chair fine, forte odeur fruitée.'], info: 'Son nom fait peur, mais elle est excellente. Elle se sèche très bien.' },
    coulemelle: { n: 'Coulemelle', lat: 'Macrolepiota procera', tox: 0, m: [7, 8, 9, 10, 11], h: ['pre'], kg: .3, twin: ['lepiote'],
      t: ['Très grand chapeau (15 à 25 cm) couvert d’écailles brunes, avec un mamelon central.', 'Lames blanches, serrées, qui n’atteignent pas le pied.', 'Pied haut et grêle, moucheté comme une peau de serpent, avec un anneau qui coulisse.', 'Chair blanche douce, odeur de noisette.'], info: 'Ne ramasse que les grandes : les petites lépiotes peuvent être mortelles.' },
    rose: { n: 'Rosé des prés', lat: 'Agaricus campestris', tox: 0, m: [8, 9, 10], h: ['pre'], kg: .25, twin: ['jaunissant', 'phalloides', 'virosa'],
      t: ['Chapeau blanc soyeux, arrondi.', 'Lames roses chez le jeune, brun chocolat chez l’adulte.', 'Pied court et blanc avec un anneau fin.', 'Chair blanche qui rosit légèrement, bonne odeur de champignon.'], info: 'Le vrai champignon de Paris sauvage. Ses lames ne sont jamais blanches.' },
    pleurote: { n: 'Pleurote en huître', lat: 'Pleurotus ostreatus', tox: 0, m: [10, 11, 12, 1, 2, 3], h: ['bois'], kg: .3, twin: [],
      t: ['Chapeaux en forme d’huître, gris-bleu à brun, en console.', 'Lames blanches qui descendent sur le pied.', 'Pied court et latéral, ou absent.', 'Pousse en étages sur du bois mort, odeur douce légèrement anisée.'], info: 'Il pousse l’hiver sur le bois mort : un recycleur de la forêt.' },
    morille: { n: 'Morille', lat: 'Morchella esculenta', tox: 0, m: [3, 4, 5], h: ['any'], kg: .12, twin: ['gyromitre'],
      t: ['Chapeau ovale, alvéolé comme un nid d’abeille, brun miel.', 'Le chapeau est creux et soudé au pied.', 'Pied blanc crème, creux, un peu granuleux.', 'Chair cireuse et fragile, odeur de terre.'], info: 'À toujours cuire : crue, elle est toxique.' },
    muscaria: { n: 'Amanite tue-mouches', lat: 'Amanita muscaria', tox: 2, m: [8, 9, 10, 11], h: ['bouleau', 'chene'], kg: .1, twin: [],
      t: ['Chapeau rouge vif parsemé de verrues blanches.', 'Lames blanches, serrées.', 'Pied blanc avec un anneau et une base bulbeuse écailleuse.', 'Pousse au pied des bouleaux.'], info: 'Toxique : nausées, confusion, hallucinations. Elle vit en symbiose avec le bouleau.' },
    phalloides: { n: 'Amanite phalloïde', lat: 'Amanita phalloides', tox: 3, m: [7, 8, 9, 10, 11], h: ['chene', 'chataignier', 'hetre'], kg: .1, twin: ['rose', 'cepe'],
      t: ['Chapeau vert olive à jaune verdâtre, lisse, fibrillé en rayons.', 'Lames blanches, serrées.', 'Pied blanc avec un anneau en jupe et une base enfoncée dans un sac (la volve).', 'Odeur douceâtre de rose fanée.'], info: 'Mortelle : elle détruit le foie, et les symptômes arrivent 6 à 24 h après le repas. Elle cause l’immense majorité des décès par champignons.' },
    pantherina: { n: 'Amanite panthère', lat: 'Amanita pantherina', tox: 2, m: [7, 8, 9, 10], h: ['chene', 'hetre'], kg: .1, twin: ['muscaria'],
      t: ['Chapeau brun grisâtre couvert de verrues blanches.', 'Lames blanches.', 'Pied blanc avec un anneau et un bourrelet net à la base.', 'Chair blanche, odeur de radis.'], info: 'Toxique : troubles digestifs et nerveux, plus dangereuse que la tue-mouches.' },
    virosa: { n: 'Amanite vireuse', lat: 'Amanita virosa', tox: 3, m: [6, 7, 8, 9, 10], h: ['chene', 'chataignier', 'charme'], kg: .1, twin: ['rose'],
      t: ['Entièrement blanc pur, chapeau conique puis bombé.', 'Lames blanches.', 'Pied blanc, floconneux, avec un anneau fragile et une volve en sac.', 'Odeur désagréable de chlore ou de raifort.'], info: 'Mortelle, l’ange de la mort : tout blanc, jamais de lames roses.' },
    satan: { n: 'Bolet de Satan', lat: 'Rubroboletus satanas', tox: 2, m: [7, 8, 9], h: ['chene', 'hetre'], kg: .1, twin: ['cepe'],
      t: ['Chapeau massif blanc grisâtre.', 'Tubes jaunes avec des pores rouge sang.', 'Pied renflé jaune et rouge, orné d’un réseau rouge.', 'Chair qui bleuit à la coupe, odeur fétide en vieillissant.'], info: 'Toxique : de violents troubles digestifs. Des pores rouges, c’est non.' },
    entolome: { n: 'Entolome livide', lat: 'Entoloma sinuatum', tox: 2, m: [6, 7, 8, 9, 10], h: ['chene', 'hetre'], kg: .1, twin: ['rose'],
      t: ['Chapeau crème grisâtre, massif, bord enroulé.', 'Lames jaunâtres puis rose sale.', 'Pied blanc, épais, fibreux.', 'Odeur de farine rance.'], info: 'Toxique : le champignon qui intoxique le plus en Europe, avec des gastro-entérites sévères.' },
    gyromitre: { n: 'Gyromitre', lat: 'Gyromitra esculenta', tox: 3, m: [3, 4, 5], h: ['any'], kg: .1, twin: ['morille'],
      t: ['Chapeau brun rougeâtre, plissé et bosselé comme une cervelle.', 'Le chapeau est cérébriforme, jamais alvéolé.', 'Pied court, blanc, irrégulier.', 'Chair cassante, odeur agréable (trompeuse).'], info: 'Toxique, parfois mortel : la fausse morille contient de la gyromitrine.' },
    galere: { n: 'Galère marginée', lat: 'Galerina marginata', tox: 3, m: [4, 5, 6, 7, 8, 9, 10, 11], h: ['bois'], kg: .05, twin: [],
      t: ['Petits chapeaux brun miel, lisses, qui pâlissent en séchant.', 'Lames brun rouille.', 'Fin pied avec un anneau, qui brunit vers la base.', 'Pousse en touffes sur du bois mort.'], info: 'Mortelle : les mêmes toxines que la phalloïde dans un tout petit champignon de souche.' },
    jaunissant: { n: 'Agaric jaunissant', lat: 'Agaricus xanthodermus', tox: 2, m: [7, 8, 9, 10], h: ['pre'], kg: .1, twin: ['rose'],
      t: ['Chapeau blanc, un peu carré.', 'Lames roses puis brunes.', 'Pied avec un anneau double. Il jaunit vivement à la base quand on le coupe.', 'Odeur de phénol, d’encre.'], info: 'Toxique : le sosie du rosé des prés. Coupe le pied : s’il jaunit, jette.' },
    amer: { n: 'Bolet amer', lat: 'Tylopilus felleus', tox: 1, m: [7, 8, 9, 10], h: ['chene', 'hetre', 'chataignier'], kg: .1, twin: ['cepe'],
      t: ['Chapeau brun beige, bombé.', 'Tubes blancs puis rosés.', 'Pied brun avec un réseau brun foncé bien marqué.', 'Goût extrêmement amer (goûte du bout de la langue, puis recrache).'], info: 'Non toxique, mais un seul exemplaire gâche tout le plat. Le réseau du cèpe est blanc.' },
    olivier: { n: 'Clitocybe de l’olivier', lat: 'Omphalotus olearius', tox: 2, m: [9, 10, 11], h: ['bois'], kg: .1, twin: ['girolle'],
      t: ['Chapeau orange vif, en entonnoir.', 'Vraies lames orangées qui descendent sur le pied.', 'Pied qui fusionne en touffe, à la base de souches.', 'Il pousse en grosses touffes sur le bois.'], info: 'Toxique : de violentes douleurs digestives. Une girolle pousse seule, dans la mousse, avec des plis.' },
    orellanus: { n: 'Cortinaire de Rocou', lat: 'Cortinarius orellanus', tox: 3, m: [8, 9, 10], h: ['chene', 'hetre', 'charme'], kg: .1, twin: ['girolle'],
      t: ['Chapeau roux orangé, sec, mat, avec un petit mamelon.', 'Vraies lames rouille, espacées.', 'Pied jaune orangé, fibreux.', 'Odeur de radis.'], info: 'Mortelle : elle attaque les reins, 2 à 20 jours après le repas.' },
    lepiote: { n: 'Lépiote brune', lat: 'Lepiota brunneoincarnata', tox: 3, m: [8, 9, 10], h: ['pre'], kg: .05, twin: ['coulemelle'],
      t: ['Petit chapeau (3 à 6 cm) brun rosé couvert de fines écailles.', 'Lames blanches, serrées.', 'Pied fin avec une zone annulaire, couvert de squames brun rosé.', 'Odeur fruitée.'], info: 'Mortelle : les petites lépiotes contiennent des amatoxines. Ne ramasse que les grandes coulemelles.' }
  };
  const MLOGS = [[-7, 9], [11, -2], [-2, -9]], MKEYS = Object.keys(MUSH);
  function mushOf(s) {
    if (!s.mush || typeof s.mush !== 'object') s.mush = {};
    const M = s.mush; M.got = M.got || {}; M.obs = M.obs || {}; M.basket = Array.isArray(M.basket) ? M.basket : []; M.known = M.known || {}; M.seen = M.seen || {}; M.sick = M.sick || 0; M.kg = M.kg || 0;
    Object.keys(M.got).forEach(id => { if (s.day - parseInt(id, 10) > 8) delete M.got[id]; }); Object.keys(M.obs).forEach(id => { if (s.day - parseInt(id, 10) > 8) delete M.obs[id]; });
    return M;
  }
  function mushBorn(s, d) {
    if (d < 0) return [];
    const mo = dateOf(d).m + 1, wet = [0, 1, 2, 3].reduce((a, i) => a + (climate(s, Math.max(0, d - i)).rain || 0), 0), rr = mulberry(d * 7001 + 31), F = forestOf(s);
    const act = MKEYS.filter(k => MUSH[k].m.includes(mo)); if (!act.length) return [];
    const base = wet >= 4 ? 3 : wet > 0 ? 2 : 1; let n = Math.min(3, Math.max(1, Math.round(base * (.5 + rr() * .8)))); const out = [];
    const trees = F.slots.map((o, k) => ({ o, k, st: slotState(s, k) })), grands = trees.filter(t => t.st.st === 'grand'), woods = trees.filter(t => t.st.st === 'souche').map(t => [t.o.dx, t.o.dz]).concat(MLOGS);
    for (let q = 0; q < n; q++) {
      const cand = []; act.forEach(k => { const M = MUSH[k]; if (M.h.includes('pre') || M.h.includes('bois') || M.h.includes('any')) { cand.push([k, null]); return; } grands.filter(t => M.h.includes(t.o.sp)).forEach(t => cand.push([k, t])); });
      if (!cand.length) continue; const c = cand[Math.floor(rr() * cand.length)], k = c[0], t = c[1], M = MUSH[k]; let x, z;
      if (t) { const a = rr() * 6.28, r = 1.8 + rr() * 2.6; x = t.o.dx + Math.cos(a) * r; z = t.o.dz + Math.sin(a) * r; }
      else if (M.h.includes('bois')) { const w = woods[Math.floor(rr() * woods.length)], a = rr() * 6.28; x = w[0] + Math.cos(a) * 1.3; z = w[1] + Math.sin(a) * 1.3; }
      else if (M.h.includes('pre')) { const a = rr() * 6.28, r = 1 + rr() * 5; x = Math.cos(a) * r; z = Math.sin(a) * r; }
      else { const w = grands.length ? grands[Math.floor(rr() * grands.length)] : null, a = rr() * 6.28, r = 2 + rr() * 3; x = (w ? w.o.dx : 0) + Math.cos(a) * r; z = (w ? w.o.dz : 0) + Math.sin(a) * r; }
      out.push({ id: d + ':' + q, sp: k, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, born: d });
    }
    return out;
  }
  function mushSpots(s) { const M = mushOf(s), out = []; for (let d = s.day; d >= Math.max(0, s.day - 2); d--) mushBorn(s, d).forEach(o => { if (!M.got[o.id]) out.push(o); }); return out; }
  function mushNote(s, sp) { const M = mushOf(s); M.seen[sp] = (M.seen[sp] || 0) + 1; }
  function mushLook(s, id) {
    const o = mushSpots(s).find(q => q.id === id), M = mushOf(s); if (!o) return { ok: false, msg: 'Il a disparu.' };
    if (!M.obs[id]) { M.obs[id] = 1; mushNote(s, o.sp); gainXp(s, 3); gainSkill(s, 'observation', 1); bump(s); }
    return { ok: true, sp: o.sp };
  }
  function mushPick(s, id) {
    const M = mushOf(s); if (M.sick > s.day) return { ok: false, msg: 'Tu te remets encore de ton intoxication : repos jusqu’au jour ' + M.sick + '.' };
    const o = mushSpots(s).find(q => q.id === id); if (!o) return { ok: false, msg: 'Il a disparu.' };
    if (M.basket.length >= 12) return { ok: false, msg: 'Le panier est plein : fais-le contrôler ou cuisine-le d’abord.' };
    M.got[id] = 1; { const g = gqInit(s); g.cnt.mush = (g.cnt.mush || 0) + 1; } M.basket.push({ sp: o.sp, day: s.day }); if (!M.obs[id]) mushNote(s, o.sp); bump(s); return { ok: true, sp: o.sp };
  }
  function basketSummary(s) { const M = mushOf(s), by = {}; M.basket.forEach(b => { by[b.sp] = (by[b.sp] || 0) + 1; }); return Object.keys(by).map(k => ({ sp: k, n: by[k], known: !!M.known[k] })); }
  function basketCheck(s) {
    const M = mushOf(s); if (!M.basket.length) return { ok: false, msg: 'Le panier est vide.' };
    const fresh = [], bad = [], good = []; M.basket.forEach(b => { if (!M.known[b.sp]) { M.known[b.sp] = 1; fresh.push(b.sp); } (MUSH[b.sp].tox ? bad : good).push(b.sp); });
    M.basket = M.basket.filter(b => !MUSH[b.sp].tox);
    if (fresh.length) { gkGain(s, fresh.length, 'champi'); gainXp(s, 6 * fresh.length); }
    log(s, 'good', 'Contrôle à la pharmacie : ' + good.length + ' bon(s), ' + bad.length + ' écarté(s) (' + Array.from(new Set(bad)).map(k => MUSH[k].n.toLowerCase()).join(', ') + ').'); bump(s);
    return { ok: true, fresh, bad, good, gink: fresh.length };
  }
  function basketCook(s) {
    const M = mushOf(s); if (!M.basket.length) return { ok: false, msg: 'Le panier est vide.' };
    const tox = Math.max.apply(null, M.basket.map(b => MUSH[b.sp].tox)), bad = Array.from(new Set(M.basket.filter(b => MUSH[b.sp].tox).map(b => b.sp)));
    bad.forEach(k => { M.known[k] = 1; });
    if (tox >= 2) { M.sick = s.day + (tox === 3 ? 5 : 2); M.basket = []; log(s, 'bad', tox === 3 ? 'Intoxication grave aux champignons : hospitalisation, repos 5 jours.' : 'Intoxication aux champignons : repos 2 jours.'); bump(s); return { ok: true, sick: tox, bad, days: tox === 3 ? 5 : 2 }; }
    if (tox === 1) { M.basket = []; log(s, 'bad', 'Un bolet amer a gâché toute la poêlée.'); bump(s); return { ok: true, spoiled: true, bad }; }
    const kg = r2(M.basket.reduce((a, b) => a + MUSH[b.sp].kg, 0)), n = M.basket.length, names = Array.from(new Set(M.basket.map(b => MUSH[b.sp].n)));
    M.basket.forEach(b => { M.known[b.sp] = 1; }); M.basket = []; M.kg = r2(M.kg + kg); s.champi = (s.champi || 0) + n; (s.family || []).forEach(f => { f.joy = Math.min(100, f.joy + 4); }); gainXp(s, 4 + 3 * n); log(s, 'good', 'Poêlée de champignons : ' + kg.toFixed(2).replace('.', ',') + ' kg (' + names.join(', ').toLowerCase() + ').'); bump(s);
    return { ok: true, kg, n, names };
  }
  /* ---------- animaux accueillis en forêt (quelques-uns seulement) ---------- */
  const ANI = {
    herisson: { n: 'Hérisson', cost: 3, why: 'Un tas de bois et de feuilles lui suffit.', fact: 'Il mange limaces, vers et insectes. Il dort l’hiver dans un tas de feuilles.' },
    chouette: { n: 'Chouette hulotte', cost: 4, need: s => forestHealth(s).grand >= 1, why: 'Il lui faut au moins un grand arbre pour nicher.', fact: 'Elle chasse la nuit les campagnols et les mulots. Son « hou-hou » est celui du mâle.' },
    belette: { n: 'Belette', cost: 4, need: s => forestHealth(s).score >= 35, why: 'Elle demande une forêt assez en bonne santé.', fact: 'La plus petite carnivore d’Europe : elle chasse les rongeurs dans leurs galeries.' },
    renard: { n: 'Renard roux', cost: 5, need: s => forestHealth(s).score >= 45, why: 'Il demande une forêt en bonne santé (45 % ou plus).', fact: 'Il régule les petits rongeurs. Un renard peut manger plusieurs milliers de campagnols par an.' },
    chevreuil: { n: 'Chevreuil', cost: 6, need: s => forestHealth(s).grand >= 4 && forestHealth(s).score >= 50, why: 'Il lui faut 4 grands arbres et une forêt en bonne santé (50 % ou plus).', fact: 'Il broute les jeunes pousses : en trop grand nombre, il empêche la forêt de se renouveler.' },
    sanglier: { n: 'Sanglier', cost: 6, need: s => forestOf(s).slots.filter((o, k) => ['chene', 'chataignier'].includes(o.sp) && slotState(s, k).st === 'grand').length >= 2, why: 'Il lui faut au moins 2 grands chênes ou châtaigniers (glands, châtaignes).', fact: 'Il retourne le sol en fouillant : ça aère la terre et enfouit des graines.' }
  }, FOREST_MAXFAUNA = 3;
  function faunaOf(s) { const F = forestOf(s); if (!F.fauna || typeof F.fauna !== 'object') F.fauna = {}; return F.fauna; }
  function faunaWelcome(s, k) {
    const a = ANI[k], f = faunaOf(s); if (!a) return { ok: false, msg: 'Animal inconnu.' }; if (f[k] !== undefined) return { ok: false, msg: 'Il est déjà là.' };
    if (Object.keys(f).length >= FOREST_MAXFAUNA) return { ok: false, msg: 'La clairière est pleine : ' + FOREST_MAXFAUNA + ' animaux accueillis au plus.' };
    if (a.need && !a.need(s)) return { ok: false, msg: a.why }; if ((s.feves || 0) < a.cost) return { ok: false, msg: 'Il te manque ' + (a.cost - (s.feves || 0)) + ' ginkgos pour aménager son refuge.' };
    s.feves -= a.cost; f[k] = s.day; log(s, 'good', a.n + ' s’installe dans la forêt.'); gainXp(s, 10); bump(s); return { ok: true, name: a.n };
  }
  function faunaWatch(s, k) { const f = faunaOf(s), F = forestOf(s); if (f[k] === undefined) return { ok: false }; F.fw = F.fw || {}; if (F.fw[k] === s.day) return { ok: true, again: true }; F.fw[k] = s.day; gainXp(s, 4); gainSkill(s, 'observation', 1); bump(s); return { ok: true }; }
  function canExpand(s) {
    return { ok: false, done: true };
    const n = (s.size || 0) + 1; if (n >= SIZES.length) return { ok: false, done: true };
    const rq = SIZE_REQ[n], sp = stats(s).species; const pl = s.maxPlantings;
    return { ok: pl >= rq.plant && sp >= rq.species, plant: [Math.min(pl, rq.plant), rq.plant], species: [Math.min(sp, rq.species), rq.species], to: SIZES[n] };
  }
  function expand(s) { const c = canExpand(s); if (!c.ok) return false; s.size = (s.size || 0) + 1; log(s, 'good', 'Terrain agrandi : ' + SIZES[s.size][0] + ' × ' + SIZES[s.size][1] + ' parcelles.'); bump(s); return true; }
  function placeFurn(s, i, k) { if (k === 'prairie' || !FURN.includes(k) || !isActive(s, i) || s.grid[i] || !(s.mats[k] > 0) || (s.spots && !spotOf(s, i))) return false; if (k === 'poulailler' && s.poulailler) return false; s.mats[k]--; s.grid[i] = { treille: true, furn: k }; if (k === 'ruche') s.grid[i].honeyDay = s.day; if (k === 'poulailler') { const hk = s.henKeep || { poules: 3, eggs: 0 }; s.poulailler = true; s.poules = hk.poules; s.eggs = hk.eggs; s.henKeep = null; log(s, 'good', 'Poulailler installé : les poules se promènent dans la forêt.'); } bump(s); return true; }
  function placeTreille(s, i) { return placeFurn(s, i, 'treille'); }
  function migrateGrid(s) { if (!s.grid || s.grid.length === NCELL) return s; const oc = s.grid.length === 120 ? OLD_COLS : s.grid.length === 48 ? 8 : 0; if (!oc) return s; const mv = i => ((i / oc) | 0) * COLS + (i % oc), g = Array(NCELL).fill(null); s.grid.forEach((c, i) => { if (c) g[mv(i)] = c; }); s.grid = g; if (Array.isArray(s.pq)) s.pq.forEach(q => { q.i = mv(q.i); }); return s; }
  function fixSave(s) { if (s.yali && Array.isArray(s.sems)) s.sems.forEach(c => { if (!c.rt && s.day < c.ready) c.rt = Date.now() + 60000; }); calMigrate(s); migrateGrid(s); fieldsOf(s); forestOf(s); mushOf(s); faunaOf(s); if (s.mats && s.grid) moveOldMeadows(s); gqInit(s); if (s.gq.claimed && s.gq.claimed.paille1) s.gq.claimed.feuilles1 = true; if (!s.skillNotes) s.skillNotes = []; if (!Array.isArray(s.paths)) s.paths = []; if (!s.disc) s.disc = { plant: {}, harvest: {} };
    s.grid.forEach((c, i) => { if (c && c.treille && c.furn === 'chemin') { s.grid[i] = null; s.mats.chemin = (s.mats.chemin || 0) + 2; s.pathMigrated = (s.pathMigrated || 0) + 1; } });
    if (!s.skills || !s.skills.lv) { const o = s.skills || { pts: {}, seen: {} }, op = o.pts || {}, lv = {}, use = {}; let tot = 0;
      const OLD = { tonte: [0, 15, 45], trogne: [4, 12, 30], bouture: [6, 12, 36], fabrication: [8, 14, 40], sechage: [10, 10, 30], transformation: [8, 10, 30], cuisine: [0, 12, 36], greffe: [14, 12, 32] };
      Object.keys(OLD).forEach(k => { const [rq, t1, t2] = OLD[k], p = op[k] || 0; tot += p; use[k] = Math.min(p, 40); if ((s.maxPlantings || 0) >= rq) lv[k] = 1 + (p >= t1 ? 1 : 0) + (p >= t2 ? 1 : 0); });
      lv.plantation = Math.max(1, lv.plantation || 0); lv.tonte = Math.max(1, lv.tonte || 0); lv.cuisine = Math.max(1, lv.cuisine || 0);
      const sp = {}; (s.grid || []).forEach(c => { if (c && !c.treille) sp[c.pid] = 1; });
      s.skills = { lv, use, adv: {}, species: sp, seen: o.seen || {} }; s.xp = s.xp || tot * 6; s.ptsSpent = s.ptsSpent || 0; s.pts = s.pts != null ? s.pts : levelOf(s.xp).lvl - 1 + 1; }
    if (s.gm == null) { s.gm = {}; if (s.day > 0 || (s.grid || []).some(c => c)) s.ggAll = true; }
    if (Array.isArray(s.family) && s.family.some(f => f.n === 'Julien' || f.n === 'Noé')) s.family = s.family.filter(f => f.n !== 'Julien' && f.n !== 'Noé'); if (!s.outfit) s.outfit = {}; s.outfit = { tenue: s.outfit.tenue || 'auto' }; if (s.wood == null) s.wood = 0; if (!s.cellar) s.cellar = []; if (!s.jobs) s.jobs = []; if (!s.skills.adv) s.skills.adv = {}; if (!s.skills.use) s.skills.use = {}; if (!s.skills.species) s.skills.species = {}; if (s.xp == null) s.xp = 0; if (s.pts == null) s.pts = 0; if (!s.pq) s.pq = []; if (!s.tuto) s.tuto = (s.day > 1 || (s.boosters || 0) > 1 || s.maxPlantings > 6) ? { done: true } : { step: 0 }; if (s.waste == null) { s.waste = 0; s.compostPts = 0; s.compostMade = 0; } Object.keys(SKILLS).forEach(k => { if (skillLevel(s, k) > 0) s.skills.seen[k] = 1; }); if (s.feves == null) s.feves = 15; NEWMATS.forEach(k => { s.mats[k] = s.mats[k] || 0; }); s.cuves = s.cuves || 0; if (s.atelier == null) s.atelier = false; if (s.poulailler == null) { s.poulailler = false; s.poules = 0; s.eggs = 0; s.eggsMade = 0; } if (s.sechoir == null) s.sechoir = false; if (!s.prod) s.prod = []; s.lawn = s.lawn && s.lawn.length === LAWN_N ? s.lawn : Array(LAWN_N).fill(-99); s.trees = Array.isArray(s.trees) ? s.trees.slice(0, TREE_N) : []; while (s.trees.length < TREE_N) s.trees.push({ formed: false, last: -999 }); if (s.boostUntil == null) s.boostUntil = -1; s.mats.trogne = s.mats.trogne || 0; s.mats.canard = s.mats.canard || 0; s.honey = s.honey || 0; return s; }
  /* herbe : hauteur 0..1 par zone, qui repousse selon la saison (migration : déduite de l'ancien minuteur) */
  const MOWT = { faux: { nm: 'Faux', d: 'La vieille faux du grand-père, retrouvée au fond de la grange : lame réaffûtée, manche poncé, retapée de ses mains. Gratuite, silencieuse, lente : parfaite pour tracer des chemins dans l’herbe et récolter du paillage.', cost: 0 }, rotofil: { nm: 'Rotofil électrique', d: 'Rapide, parfait pour les bords et les herbes hautes. Alimenté par le panneau solaire.', cost: 25 }, tondeuse: { nm: 'Tondeuse électrique', d: 'La plus rapide : lignes droites et rayures sur la pelouse. Alimentée par le panneau solaire.', cost: 45 } };
  const MOW_USE = { faux: 0, rotofil: 6, tondeuse: 9 }, SOLAR_COST = 30, SUNF = [.35, .5, .8, 1, 1.2, 1.4, 1.5, 1.4, 1.1, .7, .4, .3];
  function mowToolsOf(s) { if (!s.mowTools) s.mowTools = { faux: true }; if (!s.mowFix) { s.mowFix = 1; if (!s.mowBought) { s.mowTools = { faux: true }; if (s.batt === 100) { s.solar = false; s.batt = 0; } } } s.mowTools.faux = true; if (!MOWT[s.mowTool] || !s.mowTools[s.mowTool]) s.mowTool = 'faux'; return s.mowTools; }
  function activeMowTool(s, n) { mowToolsOf(s); const t = s.mowTool; if (t === 'faux' || !s.solar) return 'faux'; return (s.batt || 0) >= MOW_USE[t] * (n || 1) ? t : 'faux'; }
  function buySolar(s) { if (s.solar) return { ok: true }; if ((s.feves || 0) < SOLAR_COST) return { ok: false, msg: 'Il te faut ' + SOLAR_COST + ' ginkgos.' }; s.feves -= SOLAR_COST; s.solar = true; s.batt = 60; s.mowFix = 1; return { ok: true }; }
  function chargeSolar(s) { if (!s.solar) return; const w = s.w || {}, sun = SUNF[dateOf(s.day).m] * ((w.rain || 0) >= 2 ? .4 : 1); s.batt = Math.min(100, Math.round(((s.batt || 0) + 22 * sun) * 10) / 10); }
  function buyMowTool(s, k) { const o = MOWT[k]; if (!o) return { ok: false, msg: 'Outil inconnu.' }; mowToolsOf(s); if (!s.mowTools[k] && !s.solar) return { ok: false, msg: 'Installe d’abord un panneau solaire : les machines sont électriques.' }; if (s.mowTools[k]) return { ok: true }; s.mowBought = true; if ((s.feves || 0) < o.cost) return { ok: false, msg: 'Il te faut ' + o.cost + ' ginkgos.' }; s.feves -= o.cost; s.mowTools[k] = true; s.mowTool = k; return { ok: true }; }
  function setMowTool(s, k) { if (!mowToolsOf(s)[k]) return false; s.mowTool = k; return true; }
  function grassOf(s, k) { if (!Array.isArray(s.grass)) s.grass = Array.from({ length: LAWN_N }, (_, i) => Math.min(1, Math.max(0, (s.day - (s.lawn[i] == null ? -99 : s.lawn[i])) / LAWN_DAYS))); return s.grass[k] == null ? 1 : s.grass[k]; }
  function grassRate(s) { const m = dateOf(s.day).m, w = s.w || {}; const b = (m >= 2 && m <= 4) ? .13 : (m >= 8 && m <= 10) ? .1 : (m >= 5 && m <= 7) ? .026 : .022; return b * ((w.rain || 0) >= 2 ? 1.4 : 1); }
  function growGrass(s) { grassOf(s, 0); const r = grassRate(s); for (let k = 0; k < LAWN_N; k++) s.grass[k] = r2(Math.min(1, s.grass[k] + r)); }
  function grassStage(s, k) { const g = grassOf(s, k); return g >= .6 ? 2 : g >= .25 ? 1 : 0; }
  /* partie peuples : l'herbe revient zone par zone quand la terre revit ; une zone qui n'existe pas encore ne se fauche pas */
  function lawnCount(s) { if (!s.yali) return LAWN_N; const u = succession(s); return u < .3 ? 0 : Math.min(LAWN_N, Math.floor((u - .3) / .08) + 1); }
  /* jours avant la prochaine zone à faucher (0 : aucune zone) */
  function lawnNext(s) { let b = 0; for (let k = 0; k < lawnCount(s); k++) { if (s.meadow && s.meadow[k]) continue; const d = Math.max(1, Math.ceil(((s.yali ? .1 : .6) - grassOf(s, k)) / grassRate(s) - 1e-6)); if (!b || d < b) b = d; } return b; }
  function lawnReady(s, k) { return k < lawnCount(s) && !(s.meadow && s.meadow[k]) && grassOf(s, k) >= (s.yali ? .1 : skillLevel(s, 'tonte') >= 4 ? .5 : .6); }
  function mowLawn(s, k) { if (!lawnReady(s, k)) return false; { const mt = activeMowTool(s, 1); if (mt !== 'faux') s.batt = Math.max(0, Math.round(((s.batt || 0) - MOW_USE[mt]) * 10) / 10); } const g0 = grassOf(s, k); s.lawn[k] = s.day; s.grass[k] = 0; s.mats.paillage += s.yali ? Math.max(1, Math.round((LAWN_MULCH + Math.max(0, skillLevel(s, 'tonte') - 1)) * Math.min(1, g0 + .3))) : LAWN_MULCH + Math.max(0, skillLevel(s, 'tonte') - 1); gainSkill(s, 'tonte', 1); bump(s, 'mow'); return true; }
  /* herbe haute du jardin : par bloc de 2×2 parcelles, haute au départ partout, fauchée à la faux (touche ou glisse) */
  function blockOf(i) { return Math.floor((i % COLS) / 2) + ',' + Math.floor(Math.floor(i / COLS) / 2); }
  function cellTall(s, i) { if (s.demo || s.ggAll || s.grid[i]) return false; return !(s.gm && s.gm[blockOf(i)] != null); }
  function blockTall(s, b) { if (s.demo || s.ggAll) return false; return !(s.gm && s.gm[b] != null); }
  function mowBlock(s, b) { if (!blockTall(s, b)) return false; if (!s.gm) s.gm = {}; { const mt = activeMowTool(s, 1); if (mt !== 'faux') s.batt = Math.max(0, Math.round(((s.batt || 0) - MOW_USE[mt] / 3) * 10) / 10); } s.gm[b] = s.day; s.mats.paillage += 1; gainSkill(s, 'tonte', 1); bump(s, 'mow'); return true; }
  /* ----- le Ginkgo : l'arbre qui donne les noyaux (monnaie de la Communauté) ----- */
  const GK_DAYS = [5, 18, 45], GK_RATE = [0, 1, 2, 3.5], GK_CAP = 3;
  function ginkgoStage(s) { if (!s.ginkgo) return -1; const a = s.day - s.ginkgo.sown; return a < GK_DAYS[0] ? 0 : a < GK_DAYS[1] ? 1 : a < GK_DAYS[2] ? 2 : 3; }
  function ginkgoGrow(s) { return s.ginkgo ? Math.max(0, Math.min(1, (s.day - s.ginkgo.sown) / GK_DAYS[2])) : 0; }
  function ginkgoRate(s) { const st = ginkgoStage(s); return st < 0 ? 0 : GK_RATE[st] * (.6 + .8 * succession(s)); }
  function ginkgoStock(s) { if (!s.ginkgo) return 0; const d = Math.min(GK_CAP, Math.max(0, s.day - s.ginkgo.last)); return Math.floor(d * ginkgoRate(s)); }
  function ginkgoNext(s) { const st = ginkgoStage(s); return st < 0 || st > 2 ? 0 : s.ginkgo.sown + GK_DAYS[st] - s.day; }
  function ginkgoGift(s) { if (!s.yali || s.ginkgoGift) return; s.ginkgoGift = true; gkGain(s, 4, 'colis'); s.ginkgoSeed = (s.ginkgoSeed || 0) + 1; log(s, 'good', 'Dans le colis : quelques noyaux de ginkgo (la monnaie de la Communauté) et un noyau fondateur à planter.'); }
  function sowGinkgo(s) { if (!s.yali || s.ginkgo || !(s.ginkgoSeed > 0)) return false; s.ginkgoSeed--; s.ginkgo = { sown: s.day, last: s.day, tot: 0 }; log(s, 'good', 'Tu plantes le noyau fondateur en pleine terre. Un jour, ce ginkgo nourrira toute la Communauté.'); gainXp(s, 20); bump(s); return true; }
  function harvestGinkgo(s) { const n = ginkgoStock(s); if (!n) return 0; gkGain(s, n, 'arbre'); s.ginkgo.last = s.day; s.ginkgo.tot = (s.ginkgo.tot || 0) + n; log(s, 'good', 'Tu ramasses ' + n + ' noyau' + (n > 1 ? 'x' : '') + ' de ginkgo.'); gainXp(s, 2 * n); return n; }
  /* ----- Prototype « débitumer » (nouvelles parties peuples) : un ancien parking couvre le centre du terrain.
     On ne peut rien y planter avant de casser le bitume (une journée de travail par zone). Les gravats deviennent un tas de pierres et des chemins. ----- */
  const BITUME = [[-2, -4, 6, 6], [6, -4, 14, 6]]; // [x0, z0, x1, z1] en coordonnées du jardin
  function bitZones(s) { return (s.bitume || []).map((st, k) => ({ k, r: BITUME[k], st: st === 1 ? 'ok' : s.bitT && s.bitT.k === k ? 'travaux' : 'bitume' })).filter(z => z.r); }
  function bitCheck(s) { if (s.bitT && (s.day >= s.bitT.d + 1 || Date.now() >= s.bitT.rt)) { const k = s.bitT.k; s.bitume[k] = 1; s.bitT = null; s.mats.pierres = (s.mats.pierres || 0) + 1; s.mats.chemin = (s.mats.chemin || 0) + 4; log(s, 'good', 'Le bitume est cassé et évacué : la terre respire de nouveau. Les gravats donnent un tas de pierres (refuge pour les lézards) et 4 dalles de chemin.'); gainXp(s, 25); bump(s); } }
  function bitStart(s, k) { bitCheck(s); if (!s.bitume || s.bitume[k] !== 0 || s.bitT) return false; s.bitT = { k, d: s.day, rt: Date.now() + 90000 }; log(s, 'good', 'Tu t’attaques au vieux parking : marteau, pioche et brouette, une journée de travail pour libérer la terre.'); return true; }
  function bitBlocked(s, discs) { if (!s.bitume) return false; return BITUME.some((r, k) => s.bitume[k] !== 1 && discs.some(d => { const nx = Math.max(r[0], Math.min(r[2], d[0])), nz = Math.max(r[1], Math.min(r[3], d[1])); return Math.hypot(d[0] - nx, d[1] - nz) < d[2] + .2; })); }
  /* ----- parties Yali : puits abandonné, déchets, trognes semées ----- */
  const LITTER_N = 36, COLIS_GK = 3;
  function litterLeft(s) { return s.yali ? LITTER_N - (s.litterTaken || []).length : 0; }
  function takeLitter(s, i) { if (!s.yali || !(i >= 0 && i < LITTER_N)) return false; s.litterTaken = s.litterTaken || []; if (s.litterTaken.includes(i)) return false; s.litterTaken.push(i); s.dechets = (s.dechets || 0) + 1; return true; }
  function takeAllLitter(s) { let n = 0; for (let i = 0; i < LITTER_N; i++) if (takeLitter(s, i)) n++; if (n) log(s, 'good', 'Tu ramasses ' + n + ' déchets (bouteilles, sacs, bidons) : de quoi faire des pots.'); return n; }
  /* feuilles mortes : le Relieur ramasse une brassée sous un grand arbre de la vallée (un arbre se regarnit en 8 minutes), les Mycéliens en font du paillage */
  const LEAF_N = 16, LEAF_CD = 8 * 60000;
  function leafWait(s, i) { const t = (s.leafT || {})[i] || 0; return Math.max(0, t + LEAF_CD - Date.now()); }
  function leafReady(s, i) { return !!s.yali && i >= 0 && i < LEAF_N && !leafWait(s, i); }
  function leafTake(s, i) { if (!leafReady(s, i)) return 0; s.leafT = s.leafT || {}; s.leafT[i] = Date.now(); s.feuilles = (s.feuilles || 0) + 1; const g = gqInit(s); g.cnt.feuilles = (g.cnt.feuilles || 0) + 1; log(s, 'good', 'Tu ramasses une brassée de feuilles mortes sous un grand arbre de la vallée.'); gainXp(s, 2); return 1; }
  function leafGive(s) { const n = s.feuilles || 0; if (!n) return 0; s.feuilles = 0; const p = 2 * n; s.mats.paillage = (s.mats.paillage || 0) + p; const g = gqInit(s); g.cnt.feuillesD = (g.cnt.feuillesD || 0) + n; log(s, 'good', 'Les Mycéliens transforment tes ' + n + ' brassée' + (n > 1 ? 's' : '') + ' de feuilles en ' + p + ' paillage.'); gainXp(s, 3 * n); return p; }
  function recycleLitter(s) { let k = Math.floor((s.dechets || 0) / 2); if (!k) return 0; s.dechets -= 2 * k; if (voie(s, 'semeurs', 5)) k *= 2; s.mats.godet = (s.mats.godet || 0) + k; s.potsMade = (s.potsMade || 0) + k; log(s, 'good', 'Tu transformes les déchets en ' + k + ' pot' + (k > 1 ? 's' : '') + ' (godets) pour tes semis.'); gainXp(s, 3 * k); return k; }
  function puitsState(s) { return !s.yali || s.puitsOk ? 'ok' : s.puitsT ? 'travaux' : 'ruine'; }
  function puitsCheck(s) { if (s.yali && s.puitsT && !s.puitsOk && (s.day >= s.puitsT.d + 1 || Date.now() >= s.puitsT.rt)) { s.puitsOk = true; s.puitsT = null; log(s, 'good', 'Le puits est réhabilité : il se remplit de nouveau avec la source et la pluie.'); gainXp(s, 15); } return puitsState(s); }
  function puitsStart(s) { if (puitsState(s) !== 'ruine') return false; s.puitsT = { d: s.day, rt: Date.now() + 90000 }; log(s, 'good', 'Tu te mets à débroussailler et à remonter les pierres du vieux puits : une journée de travail.'); return true; }
  function treeSown(s, k) { return !s.yali || !!(s.trees[k] && s.trees[k].sown != null); }
  function treeGrowth(s, k) { if (!s.yali) return 1; const t = s.trees[k]; return t && t.sown != null ? Math.max(0, Math.min(1, (s.day - t.sown) / 10)) : 0; }
  function treeGrown(s, k) { return treeGrowth(s, k) >= 1; }
  function seedNoyau(s) { for (const k of Object.keys(s.seeds || {})) { const p = P[k]; if (p && s.seeds[k] > 0 && seedKind(p) === 'noyau') return +k; } return null; }
  function sowTrogne(s, k) { const pid = seedNoyau(s); if (!s.yali || pid == null || !s.trees[k] || treeSown(s, k) || succession(s) < .3) return false; s.seeds[pid]--; if (!s.seeds[pid]) delete s.seeds[pid]; s.trees[k] = { formed: false, last: 0, sown: s.day }; log(s, 'good', 'Tu sèmes un noyau d’arbre au nord du terrain : dans une dizaine de jours, il aura assez poussé pour être taillé en trogne.'); gainXp(s, 4); return true; }
  function treeReady(s, k) { const t = s.trees[k]; return !!(t && t.formed && s.day - t.last >= TREE_DAYS - (skillLevel(s, 'trogne') >= 3 ? 6 : 0)); }
  function trogneReward(s) { const lv = skillLevel(s, 'trogne'), mu = TREE_MULCH + 2 * Math.max(0, lv - 1); s.mats.paillage += mu; const wd = 8 + 3 * Math.max(0, lv - 1); s.wood = r2((s.wood || 0) + wd); s.boostUntil = Math.min(s.day + 60, Math.max(s.boostUntil, s.day) + (lv >= 3 ? 30 : 20)); log(s, 'good', 'Trogne coupée : +' + mu + ' paillage, +' + wd + ' bûches pour la cheminée, les plantes poussent plus vite pendant ' + Math.min(60, s.boostUntil - s.day) + ' jours.'); }
  /* la première trogne est offerte en mode peuples (pas besoin de carte ni de compétence) : la mission doit toujours être faisable */
  function canFormTrogne(s) { return s.mats.trogne > 0 || skillLevel(s, 'trogne') >= 1 || !!(s.yali && !((s.gq && s.gq.cnt && s.gq.cnt.trogne) > 0)); }
  function formTrogne(s, k) { const t = s.trees[k]; if (!t || t.formed || !treeGrown(s, k) || !canFormTrogne(s)) return false; if (s.mats.trogne > 0) s.mats.trogne--; t.formed = true; t.last = s.day; trogneReward(s); gainSkill(s, 'trogne', 2); bump(s, 'trogne'); return true; }
  function cutTrogne(s, k) { if (!treeReady(s, k)) return false; s.trees[k].last = s.day; trogneReward(s); gainSkill(s, 'trogne', 3); bump(s, 'trogne'); return true; }
  /* 6 semaines du calendrier du jeu entre deux récoltes : 45 jours réels au rythme normal, 7 jours réels au rythme accéléré des parties peuples */
  const honeyGap = s => s.yali ? 7 : 45;
  function honeyReady(s, i) { const c = s.grid[i], m = dateOf(s.day).m; return !!(c && c.furn === 'ruche' && m >= 4 && m <= 8 && s.day - (c.honeyDay == null ? -999 : c.honeyDay) >= honeyGap(s)); }
  function honeyKg(s) { let nm = 0; s.grid.forEach(c => { if (c && !c.treille && P[c.pid].tags.includes('mellifere')) nm++; }); return r2(1 + Math.min(3, nm * .15)); }
  function harvestHoney(s, i) { if (!honeyReady(s, i)) return { ok: false }; const kg = honeyKg(s); s.grid[i].honeyDay = s.day; s.honey = r2((s.honey || 0) + kg); macAdd(s, 'honey', kg); (s.prod = s.prod || []).push({ day: s.day, kcal: Math.round(kg * 3000) }); log(s, 'good', 'Miel récolté : ' + kg + ' kg.'); bump(s, 'honey'); return { ok: true, kg }; }
  /* prairies fleuries : elles se sèment uniquement sur les zones d'herbe derrière le jardin */
  function meadowOf(s) { if (!s.meadow) s.meadow = Array(LAWN_N).fill(null); return s.meadow; }
  function sowMeadow(s, k) { const m = meadowOf(s); if (!(k >= 0 && k < LAWN_N)) return { ok: false, msg: 'Zone inconnue.' }; if (m[k]) return { ok: false, msg: 'Cette zone est déjà une prairie fleurie.' }; if (!(s.mats.prairie > 0)) return { ok: false, msg: 'Plus de graines de prairie fleurie.' }; s.mats.prairie--; m[k] = { fl: .35, flDay: -1 }; log(s, 'good', 'Prairie fleurie semée : les fleurs arrivent.'); bump(s); return { ok: true }; }
  function mReady(s, k) { const c = s.meadow && s.meadow[k]; return !!(c && (c.fl == null ? 1 : c.fl) >= .3 && c.flDay !== s.day); }
  function harvestMeadow(s, k) { if (!mReady(s, k)) return { ok: false }; const c = s.meadow[k], kg = flKgOf(s, c); c.fl = r2(Math.max(0, (c.fl == null ? 1 : c.fl) - .1)); c.flDay = s.day; gainSkill(s, 'herboristerie', 1); s.fleurs = r2((s.fleurs || 0) + kg); (s.prod = s.prod || []).push({ day: s.day, kcal: Math.round(kg * 300) }); log(s, 'good', 'Fleurs comestibles cueillies : ' + Math.round(kg * 1000) + ' g.'); bump(s, 'fleurs'); return { ok: true, kg, left: c.fl }; }
  function mCount(s) { return (s.meadow || []).filter(Boolean).length; }
  /* anciennes prairies posées dans le jardin : on les transforme en prairie sur une zone d'herbe, ou on rend la carte */
  function moveOldMeadows(s) { let n = 0; for (let i = 0; i < s.grid.length; i++) { const c = s.grid[i]; if (c && c.furn === 'prairie') { const m = meadowOf(s), k = m.findIndex(x => !x); if (k >= 0) m[k] = { fl: c.fl == null ? 1 : c.fl, flDay: c.flDay == null ? -1 : c.flDay }; else s.mats.prairie = (s.mats.prairie || 0) + 1; s.grid[i] = null; n++; } } return n; }
  function flReady(s, i) { const c = s.grid[i]; return !!(c && c.furn === 'prairie' && (c.fl == null ? 1 : c.fl) >= .3 && c.flDay !== s.day); }
  function flSeason(m) { return m >= 2 && m <= 7 ? 1 : m >= 8 && m <= 10 ? .6 : .35; }
  function flKgOf(s, c) { return r2((.075 * Math.min(1, c.fl == null ? 1 : c.fl) * flSeason(dateOf(s.day).m) + .012) * (skillLevel(s, 'herboristerie') >= 1 ? 1.2 : 1)); }
  function flKg(s, i) { return flKgOf(s, s.grid[i]); }
  function harvestFleurs(s, i) { if (!flReady(s, i)) return { ok: false }; const c = s.grid[i], kg = flKg(s, i); c.fl = r2(Math.max(0, (c.fl == null ? 1 : c.fl) - .1)); c.flDay = s.day; gainSkill(s, 'herboristerie', 1); s.fleurs = r2((s.fleurs || 0) + kg); (s.prod = s.prod || []).push({ day: s.day, kcal: Math.round(kg * 300) }); log(s, 'good', 'Fleurs comestibles cueillies : ' + Math.round(kg * 1000) + ' g.'); bump(s, 'fleurs'); return { ok: true, kg, left: c.fl }; }
  function placeDuck(s, i) { const c = s.grid[i]; if (!c || c.furn !== 'mare' || c.ducks || !(s.mats.canard > 0)) return false; s.mats.canard--; c.ducks = true; log(s, 'good', 'Deux canards coureurs indiens s’installent à la mare.'); bump(s); return true; }
  function duckNear(s, i) { const r = (i / COLS) | 0, cc = i % COLS; return s.grid.some((c, j) => c && c.ducks && Math.max(Math.abs(((j / COLS) | 0) - r), Math.abs(j % COLS - cc)) <= 3); }
  function resistance(s, i) { const sy = synergy(s, i), links = new Set(sy.notes.filter(n => n.t === 'good').flatMap(n => n.froms).filter(j => j >= 0)).size; return { links, pct: Math.round(Math.min(.85, links * .1 + (hasAdv(s, 'resilient') ? .1 : 0)) * 100) }; }
  function heal(s, i) { const c = s.grid[i]; if (!c || c.treille || !c.sick) return false; c.sick = null; c.health = Math.min(100, c.health + 4); bump(s); return true; }
  // effets de la faune : fraction d'attaques évitées / bonus de récolte
  const FSHIELD = { limaces: { herisson: .25, carabe: .2, grenouille: .15, crapaud: .15, orvet: .1, salamandre: .1 }, fongique: { coccinelle: .15, syrphe: .1, mesange: .15 }, campagnols: { chouette: .3, belette: .25, renard: .1 } };
  function faunaShield(s, k) { let v = 0; for (const id in (FSHIELD[k] || {})) if (s.fauna && s.fauna[id]) v += FSHIELD[k][id]; return Math.min(.7, v); }
  const POLL = ['abeille', 'bourdon', 'solitaire', 'papillon'];
  function faunaYield(s) { return 1 + .03 * POLL.filter(id => s.fauna && s.fauna[id]).length; }
  const WILD = { chevreuil: { n: 'chevreuil', art: 'Un chevreuil', dmg: 12, kn: 3, tg: ['Arbre', 'Arbuste', 'Herbacée', 'Grimpante'] }, sanglier: { n: 'sanglier', art: 'Un sanglier', dmg: 18, kn: 2, tg: ['Racine', 'Herbacée', 'Couvre-sol'] }, renard: { n: 'renard', art: 'Un renard', eggs: 3 }, belette: { n: 'belette', art: 'Une belette', eggs: 1 }, herisson: { n: 'hérisson', art: 'Un hérisson', good: true }, chouette: { n: 'chouette', art: 'Une chouette', good: true, nofauna: true } };
  function wildResolve(s, ev) {
    (s.wilds || (s.wild ? [s.wild] : [])).forEach(v => {
      if (!v || v.done) return; v.done = true; if (v.scared) return; const d = WILD[v.k]; if (!d) return;
      if (d.good && v.k === 'chouette') return; if (d.good) { let n = 0; (v.cells || []).forEach(i => { const c = s.grid[i]; if (c && c.sick && c.sick.k === 'limaces') { c.sick = null; n++; } }); if (n) ev.push({ t: 'good', text: 'Un hérisson a mangé les limaces de ' + n + ' plante' + (n > 1 ? 's' : '') + '.' }); return; }
      if (d.eggs) { if (s.poulailler && (s.eggs || 0) > 0) { const l = Math.min(s.eggs, d.eggs); s.eggs = r2(s.eggs - l); ev.push({ t: 'warn', text: v.k === 'renard' ? 'Un renard a volé ' + l + ' œuf' + (l > 1 ? 's' : '') + ' au poulailler.' : 'Une belette a croqué ' + l + ' œuf au poulailler.' }); } return; }
      let n = 0; (v.cells || []).forEach(i => { const c = s.grid[i]; if (c && !c.treille && s.day - (c.wildDay == null ? -99 : c.wildDay) >= 2) { c.health = Math.max(5, c.health - d.dmg * (voie(s, 'veilleurs', 5) ? .5 : 1) * (1 - resistance(s, i).pct / 100)); c.wildDay = s.day; n++; } });
      if (n) ev.push({ t: 'warn', text: d.art + ' a abîmé ' + n + ' plante' + (n > 1 ? 's' : '') + ' cette nuit. Effarouche-le plus vite la prochaine fois.' });
    });
  }
  function wildVisit(s, ev, away) {
    if (s.yali && succession(s) < .55) { s.wilds = []; s.wild = null; return; } /* terre nue : aucun animal sauvage ne passe encore */
    const rn = mulberry(s.day * 4001 + 29), m = dateOf(s.day).m, wint = m >= 10 || m <= 1; s.wilds = []; s.wild = null;
    const nv = 3 + (rn() < .85 ? 1 : 0) + (rn() < (wint ? .7 : .55) ? 1 : 0) + (rn() < (wint ? .45 : .3) ? 1 : 0), taken = new Set(), cnt = {}, MAXN = { chevreuil: 2, sanglier: 2, renard: 2 }, W = { chevreuil: 32, sanglier: wint ? 24 : 14, renard: 20, belette: 12, herisson: (m >= 3 && m <= 9) ? 22 : 0, chouette: 14 };
    for (let n = 0; n < nv; n++) {
      let tot = 0; for (const k in W) if (!taken.has(k)) tot += W[k]; if (tot <= 0) break; let r = rn() * tot, k = 'renard'; for (const q in W) { if (taken.has(q)) continue; r -= W[q]; if (r <= 0) { k = q; break; } } cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] >= (MAXN[k] || 1)) taken.add(k);
      const d = WILD[k], cand = []; s.grid.forEach((c, i) => { if (!c || c.treille || !P[c.pid]) return; if (d.tg) { if (!d.tg.includes(P[c.pid].strate)) return; } else if (k === 'herisson' && !(c.sick && c.sick.k === 'limaces')) return; cand.push(i); });
      let cells = []; const nt = d.kn || (k === 'herisson' ? 2 : 1); while (cells.length < nt && cand.length) cells.push(cand.splice(Math.floor(rn() * cand.length), 1)[0]);
      if ((d.tg || k === 'herisson') && !cells.length) { if (k === 'herisson' || !s.grid.some(c => c && !c.treille)) continue; }
      if (d.eggs && !s.poulailler) cells = [];
      const v = { k, day: s.day, cells, scared: false, done: false, away: !!away, id: n }; s.fauna = s.fauna || {};
      if (!s.fauna[k] && !d.nofauna) { s.fauna[k] = s.day; ev.push({ t: 'good', text: 'Premier ' + d.n + ' dans ton jardin !' }); gainXp(s, 30); }
      if (!d.good && (d.dmg || d.eggs) && rn() < .2) { v.scared = true; v.dog = true; }
      s.wilds.push(v);
      if (!d.good && (d.dmg || d.eggs) && !v.scared && !away) ev.push({ t: 'warn', text: d.art + ' rôde dans le jardin. Effarouche-le avant qu’il fasse des dégâts !' });
      else if (d.good) ev.push({ t: 'good', text: d.art + ' fait sa ronde dans le jardin.' });
    }
    s.wilds.forEach((v, i) => { v.id = i; }); s.wild = s.wilds[0] || null;
  }
  function dogScareWild(s, idx) { const L = s.wilds || (s.wild ? [s.wild] : []), v = L[idx]; if (!v || v.scared || v.done || v.dogTried || !WILD[v.k] || WILD[v.k].good) return { ok: false }; v.dogTried = true; const rr = mulberry(s.day * 131 + idx * 17 + 5)(), p = v.k === 'sanglier' ? .5 : .85; if (rr > p) return { ok: false, fail: true, k: v.k }; v.scared = true; v.dog = true; gainXp(s, 4); log(s, 'good', 'Le chien a fait fuir le ' + WILD[v.k].n + '.'); return { ok: true, k: v.k }; }
  function scareWild(s, idx) { const L = s.wilds || (s.wild ? [s.wild] : []); const v = idx != null ? L[idx] : L.find(x => !x.scared && !x.done && WILD[x.k] && !WILD[x.k].good); if (!v || v.scared || v.done) return { ok: false }; v.scared = true; gainXp(s, 6); log(s, 'good', 'Tu as effarouché le ' + (WILD[v.k] || {}).n + '.'); bump(s, 'scare'); return { ok: true, k: v.k }; }
  /* ---------- activités quotidiennes : observation, détente, esthétique ---------- */
  const FOREST = ['sauvages', 'champignons', 'bois', 'glanage'];
  const WILDF = [
    { pid: 278, n: 'ail des ours', m: [3, 4, 5], kg: .15 }, { pid: 441, n: 'alliaire', m: [3, 4, 5, 6], kg: .1 }, { pid: 103, n: 'pissenlit', m: [3, 4, 5, 9, 10, 11], kg: .15 },
    { pid: 254, n: 'lierre terrestre', m: [4, 5], kg: .08 }, { pid: 321, n: 'ortie', m: [3, 4, 5, 6, 7, 8, 9, 10], kg: .2 }, { pid: 122, n: 'oseille sauvage', m: [4, 5, 6, 7, 8, 9, 10], kg: .12 },
    { pid: 246, n: 'plantain', m: [5, 6, 7, 8, 9], kg: .1 }, { pid: 250, n: 'chénopode bon-Henri', m: [6, 7, 8, 9, 10], kg: .15 }, { pid: 5, n: 'fraises des bois', m: [5, 6, 7, 8, 9], kg: .1 },
    { pid: 67, n: 'cresson de source', m: [7, 8, 9], kg: .12 }, { pid: 49, n: 'fleurs et baies de sureau', m: [8, 9], kg: .25 }, { pid: 364, n: 'baies d’aubépine', m: [9, 10], kg: .2 },
    { pid: 14, n: 'noisettes', m: [9, 10], kg: .3 }, { pid: 312, n: 'noix', m: [9, 10], kg: .4 }, { pid: 516, n: 'châtaignes', m: [10, 11], kg: .5 }, { pid: 239, n: 'prunelles', m: [11, 12], kg: .3 }
  ];
  const ACT_XP = { photo: 10, affut: 14, trap: 10, trapset: 3, feeder: 6, ronde: 14, bouquet: 8, tisane: 8, detente: 6, bois: 8, glanage: 10, champignons: 12, sauvages: 10 };
  /* l'animal à photographier aujourd'hui : le visiteur sauvage, sinon un animal déjà revenu au jardin (d'abord ceux qui manquent à l'album) */
  function photoSujet(s) {
    const w = s.wild && WILD[s.wild.k] ? s.wild.k : null, al = k => s.album && s.album[k] ? s.album[k].n : 0; if (!s.yali || (w && !al(w))) return w;
    const L = FAUNA.filter(f => s.fauna && s.fauna[f.id] != null).map(f => f.id), neuf = L.filter(k => !al(k)); if (w && !neuf.length) return w;
    const M = neuf.length ? neuf : L; return M.length ? M[(s.day || 0) % M.length] : null;
  }
  function actState(s) { if (!s.act || s.act.day !== s.day) s.act = { day: s.day, done: {} }; return s.act; }
  function calmBonus(s) { return s.calm && s.day - s.calm.day < 3 ? Math.min(10, s.calm.v) : 0; }
  function addCalm(s, v) { const c = calmBonus(s); s.calm = { day: s.day, v: Math.min(10, c + v) }; }
  function hasFurn(s, k) { return s.grid.some(c => c && c.treille && c.furn === k); }
  function albumAdd(s, id, q, rare) { s.album = s.album || {}; const a = s.album[id] || (s.album[id] = { n: 0, best: 0, rare: false, day: s.day }); a.n++; if (a.n === 1 && skillLevel(s, 'observation') >= 1) gkGain(s, 1, 'album');  a.best = Math.max(a.best, Math.round(q * 100)); if (rare) a.rare = true; s.fauna = s.fauna || {}; if (!s.fauna[id]) s.fauna[id] = s.day; return a; }
  function actStatus(s) { return actState(s).done; }
  function trapTree(s) { const rk = { mature: 3, jeune: 2, pousse: 1 }; let b = null, bs = -1; s.grid.forEach((c, i) => { if (!c || c.treille || !P[c.pid] || !isWoody(P[c.pid])) return; const sc = (rk[c.stage || (phase(c) || {}).stage] || 1) * 10 + (i % 7); if (sc > bs) { bs = sc; b = i; } }); return b; }
  function trapSpots(s) {
    const rk = { mature: 3, jeune: 2, pousse: 1 }, out = [];
    s.grid.forEach((c, i) => { if (!c || c.treille || !P[c.pid] || !isWoody(P[c.pid])) return; const g = P[c.pid].strate === 'Arbre' ? guildAt(s, i) : null; let near = 0; for (const j of neigh(i, s)) { const n = s.grid[j]; if (n && !n.treille) near++; } out.push({ i, name: P[c.pid].name, guild: !!g, species: g ? g.species : 0, near, st: rk[c.stage || (phase(c) || {}).stage] || 1 }); });
    out.sort((a, b) => (b.guild - a.guild) || (b.near - a.near) || (b.st - a.st)); return out.slice(0, 8);
  }
  function trapPick(s, rn) {
    const known = FAUNA.filter(f => s.fauna && s.fauna[f.id]).map(f => f.id), pool = ['chevreuil', 'renard', 'sanglier', 'belette', 'herisson', 'chouette', 'chauve'].filter(id => known.includes(id) || id === 'renard' || id === 'herisson' || id === 'chevreuil'), out = [], nb = 1 + Math.floor(rn() * 3) + (skillLevel(s, 'observation') >= 2 ? 1 : 0);
    while (out.length < nb && pool.length) out.push(pool.splice(Math.floor(rn() * pool.length), 1)[0]); return out;
  }
  function finishAct(s, id, q, data) {
    const a = actState(s); if (a.done[id] && id !== 'trapset') return { ok: false }; if (FOREST.includes(id)) { if (s.forestDay === s.day) return { ok: false }; s.forestDay = s.day; } q = clamp(q == null ? 1 : q, 0, 1); a.done[id] = true; const out = { ok: true, id, q }; let g = 0;
    gainXp(s, Math.round(ACT_XP[id] * (.6 + .8 * q)));
    if (id === 'photo') { const v = photoSujet(s); if (v) { albumAdd(s, v, q, q > .85); out.k = v; } g = q > .8 ? 2 : 1; addCalm(s, 2); }
    else if (id === 'affut') { const night = ['chouette', 'chauve', 'herisson', 'belette', 'renard'], rn = mulberry(s.day * 55 + 3), k = night[Math.floor(rn() * night.length)]; albumAdd(s, k, q, true); out.k = k; if (skillLevel(s, 'observation') >= 3) { const k2 = night[(night.indexOf(k) + 1 + Math.floor(rn() * 3)) % night.length]; albumAdd(s, k2, q, true); out.k2 = k2; } g = q > .7 ? 3 : 1; addCalm(s, 3); }
    else if (id === 'trapset') { if (!(s.mats.piege > 0)) { a.done[id] = false; return { ok: false }; } const ci = data && data.i != null && s.grid[data.i] && !s.grid[data.i].treille && isWoody(P[s.grid[data.i].pid]) ? data.i : trapTree(s); s.trap = { day: s.day, i: ci }; addCalm(s, 1); }
    else if (id === 'trap') { const rn = mulberry(s.day * 91 + 5), ks = trapPick(s, rn); ks.forEach(k => albumAdd(s, k, .4 + rn() * .5, rn() < .25)); out.ks = ks; s.trap = null; a.done.trapset = false; g = ks.length > 2 ? 3 : ks.length > 1 ? 2 : 1; }
    else if (id === 'feeder') { s.feed = 3; s.fauna = s.fauna || {}; if (!s.fauna.oiseaux) { s.fauna.oiseaux = s.day; log(s, 'good', 'Les oiseaux découvrent ta mangeoire.'); } addCalm(s, 3); }
    else if (id === 'ronde') { let n = 0; for (const c of s.grid) { if (n >= Math.round(1 + q * 2)) break; if (c && c.sick && c.sick.k === 'limaces') { c.sick = null; n++; } } out.n = n; g = q > .7 ? 3 : 1; addCalm(s, 4); }
    else if (id === 'bouquet') { const c = (s.meadow || []).find(c => c && (c.fl == null ? 1 : c.fl) >= .3); if (c) c.fl = r2(Math.max(0, (c.fl == null ? 1 : c.fl) - .05)); s.bouquet = { day: s.day }; addCalm(s, 4); g = 1; }
    else if (id === 'tisane') { const used = (data && data.pids) || []; used.forEach(p => { if (p === 'fleurs') s.fleurs = r2(Math.max(0, (s.fleurs || 0) - .012)); else if (p === 'honey') s.honey = r2(Math.max(0, (s.honey || 0) - .01)); else { let need = .012; for (const it of s.stock) { if (it.pid !== p || need <= 0) continue; const t = Math.min(it.kg, need); it.kg = r2(it.kg - t); need -= t; } } }); s.stock = s.stock.filter(it => it.kg > 0.004); addCalm(s, Math.round((3 + Math.min(3, used.length)) * (skillLevel(s, 'herboristerie') >= 3 ? 1.5 : 1))); gainSkill(s, 'herboristerie', 1); g = used.length >= 3 ? 2 : 1; }
    else if (id === 'detente') { addCalm(s, 6 + (hasFurn(s, 'banc') || hamacOk(s) ? 3 : 0)); g = 1; }
    else if (id === 'bois') { s.mats.paillage = (s.mats.paillage || 0) + 2; s.wood = r2((s.wood || 0) + 3); out.paillage = 2; out.wood = 3; g = 1; addCalm(s, 2); }
    else if (id === 'glanage') { const pool = s.grid.filter(c => c && !c.treille && P[c.pid] && P[c.pid].kg > 0 && ['Arbre', 'Arbuste'].includes(P[c.pid].strate) && phase(c).stage !== 'graine' && phase(c).stage !== 'pousse'); const c = pool.length ? pool[Math.floor(mulberry(s.day * 37 + 11)() * pool.length)] : null; if (c) { const kg = r2(.2 + .25 * q); s.stock.push({ pid: c.pid, kg, day: s.day }); out.pid = c.pid; out.kg = kg; if (s.nurs && q > .5) { addSeed(s, c.pid, 1, 'jardin'); out.seed = P[c.pid].name; } } else { s.fleurs = r2((s.fleurs || 0) + .05); } g = 1; }
    else if (id === 'sauvages') { const mm = dateOf(s.day).m, pool = WILDF.filter(w => w.m.includes(mm)); const rr = mulberry(s.day * 61 + 9), n = Math.min(pool.length, Math.max(2, Math.round(2 + q * 2))), got = []; const bag = pool.slice(); while (got.length < n && bag.length) got.push(bag.splice(Math.floor(rr() * bag.length), 1)[0]); got.forEach(w => { if (P[w.pid]) s.stock.push({ pid: w.pid, kg: r2(w.kg * (.7 + .6 * q)), day: s.day }); }); { const gq = gqInit(s); gq.cnt.wild = (gq.cnt.wild || 0) + got.length; } out.names = got.map(w => w.n); out.n = got.length; if (s.nurs) { const un = unlocked(s), sd = got.filter(w => P[w.pid] && un.has(P[w.pid].strate)), ns = q > .7 ? 2 : 1; out.seeds = []; for (let k = 0; k < ns && sd.length; k++) { const w = sd.splice(Math.floor(rr() * sd.length), 1)[0]; addSeed(s, w.pid, 1, 'foret'); out.seeds.push(w.n); } } (s.family || []).forEach(f => { f.joy = Math.min(100, f.joy + 3); }); g = got.length >= 3 ? 2 : 1; addCalm(s, 3); }
    else if (id === 'champignons') { const SP = ['cèpes', 'girolles', 'pieds-de-mouton', 'trompettes-de-la-mort', 'coulemelles', 'hygrophores']; const rr = mulberry(s.day * 53 + 7), nm = SP[Math.floor(rr() * SP.length)]; const k = Math.max(1, Math.round(1 + q * 2)); s.champi = (s.champi || 0) + k; out.name = nm; out.n = k; (s.family || []).forEach(f => { f.joy = Math.min(100, f.joy + 5); }); g = k >= 3 ? 2 : 1; addCalm(s, 3); }
    if (['photo', 'affut', 'trap'].includes(id)) gainSkill(s, 'observation', 1);
    if (g && FOREST.includes(id)) { if (id === 'bois' || id === 'glanage' || (s.forageG != null && s.day - s.forageG < 3)) g = 0; else s.forageG = s.day; }
    if (g && hasAdv(s, 'naturaliste')) g = Math.round(g * 1.5);
    { const ag = s.actG && s.actG.day === s.day ? s.actG : (s.actG = { day: s.day, n: 0 }); g = Math.min(g, Math.max(0, 3 - ag.n)); ag.n += g; }
    if (g && !s.yali) { s.feves = (s.feves || 0) + g; out.g = g; }
    bump(s, 'act'); { const gq = gqInit(s); gq.cnt['act_' + id] = (gq.cnt['act_' + id] || 0) + 1; } return out;
  }
  function shoot(s, kind, k, q) {
    q = clamp(q == null ? .6 : q, 0, 1); if (!s.snap || s.snap.day !== s.day) s.snap = { day: s.day, n: 0 }; s.snapKinds = s.snapKinds || {};
    const key = kind + (k ? ':' + k : ''), first = !s.snapKinds[key]; s.snapKinds[key] = 1; const out = { ok: true, first, g: 0, newSp: false };
    if (kind === 'animal' && k) { const had = s.album && s.album[k] && s.album[k].n > 0; albumAdd(s, k, q, q > .85); out.newSp = !had; }
    let g = kind === 'animal' ? (out.newSp ? 2 : 0) : (first ? 1 : 0);
    if (s.snap.n < 6) { s.snap.n++; gainXp(s, 3 + (first ? 5 : 0) + (kind === 'animal' ? 3 : 0)); gainSkill(s, 'observation', 0); }
    if (g && hasAdv(s, 'naturaliste')) g = Math.round(g * 1.5);
    if (g && !s.yali) { s.feves = (s.feves || 0) + g; out.g = g; }
    bump(s, 'snap'); bump(s, 'snap_' + kind); return out;
  }
  const ALB_MS = [[3, 5], [6, 8], [10, 14], [14, 20]];
  function albumInfo(s) { const n = Object.keys(s.album || {}).filter(k => s.album[k].n > 0).length; return { n, total: FAUNA.length, ms: ALB_MS.map(([k, g]) => ({ k, g, done: !!(s.albumRw && s.albumRw[k]), ok: n >= k })) }; }
  function albumClaim(s) { const inf = albumInfo(s); let g = 0; s.albumRw = s.albumRw || {}; inf.ms.forEach(m => { if (m.ok && !m.done) { s.albumRw[m.k] = 1; g += m.g; } }); if (g) { if (hasAdv(s, 'naturaliste')) g = Math.round(g * 1.5); if (s.yali) { g = 0; gainXp(s, 60); log(s, 'good', 'Album de la faune : un nouveau palier d’observation.'); } else { s.feves = (s.feves || 0) + g; gainXp(s, 30); log(s, 'good', 'Album de la faune : +' + g + ' ginkgos.'); } } return g; }
  /* mini-jeux du jour : deux nouveaux chaque jour, jamais les mêmes d’un jour à l’autre */
  const MGS = ['memoire', 'nuisibles', 'arrosage', 'fruits', 'oiseaux', 'tri'];
  const MGN = { memoire: 'Mémoire du potager', nuisibles: 'Chasse aux nuisibles', arrosage: 'Arrosage de précision', fruits: 'Cueillette au vol', oiseaux: 'Concert d’oiseaux', tri: 'Tri du compost' };
  function mgToday(s) { const w = Math.floor(s.day / 3); return [MGS[(s.day * 2 + w) % MGS.length], MGS[(s.day * 2 + 1 + w) % MGS.length]]; }
  function mgState(s) { if (!s.mg || s.mg.day !== s.day) s.mg = { day: s.day, done: {} }; s.mgBest = s.mgBest || {}; return s.mg; }
  function mgFinish(s, id, stars) {
    const st = mgState(s); stars = clamp(Math.round(stars), 0, 3); s.mgBest[id] = Math.max(s.mgBest[id] || 0, stars);
    const today = mgToday(s).includes(id); if (!today || st.done[id] != null) return { ok: true, reward: false, g: 0, stars };
    st.done[id] = stars; let g = [0, 1, 2, 4][stars]; if (hasAdv(s, 'naturaliste')) g = Math.round(g * 1.5);
    gkGain(s, g, 'mg'); gainXp(s, 6 + stars * 6); bump(s, 'mg'); { const gq = gqInit(s); if (stars >= 2) gq.cnt.mg2 = (gq.cnt.mg2 || 0) + 1; if (stars >= 3) gq.cnt.mg3 = (gq.cnt.mg3 || 0) + 1; }
    const plants = []; if (stars >= 2) { const m = dateOf(s.day).m, rg = mulberry(s.day * 313 + (MGS.indexOf(id) + 1) * 7), fp = fastPool(s, m), u = unlocked(s); if (fp.length) plants.push(fp[Math.floor(rg() * fp.length)].id);
      if (stars >= 3) { const sp = P.filter(p => u.has(p.strate) && sowable(p, m) && p.rarete !== 'Rare' && !isExo(p) && !plants.includes(p.id) && p.kind !== 'continue'); if (sp.length) plants.push(sp[Math.floor(rg() * sp.length)].id); }
      plants.forEach(pid => { addSeed(s, pid, 1, 'colis'); }); if (plants.length) log(s, 'good', 'Mini-jeu : ' + plants.map(pid => P[pid].name.toLowerCase()).join(' et ') + ' en graines.'); }
    return { ok: true, reward: true, g, stars, plants };
  }
  function mgInfo(s) { const st = mgState(s), t = mgToday(s); return { today: t, done: st.done, best: s.mgBest, names: MGN, all: MGS }; }
  function pests(s, w, m, ev) {
    const rn = mulberry(s.day * 977 + 13), kinds = [];
    const w1 = climate(s, s.day - 1), w2 = climate(s, s.day - 2), wet = (w.rain || 0) + .6 * (w1.rain || 0) + .35 * (w2.rain || 0), pS = (wet >= 6 ? .5 : wet >= 2.5 ? .34 : wet >= .5 ? .12 : .008) * (s.poulailler ? .85 : 1), pF = (w.rain >= 1 && w.tmax >= 14 && w.tmax <= 28 && m >= 3 && m <= 10) ? .12 : .004;
    s.pestDay = s.pestDay || {};
    if (rn() < pS && w.tmin > 2 && s.day - (s.pestDay.limaces == null ? -99 : s.pestDay.limaces) >= 7) kinds.push('limaces'); if (rn() < pF && s.day - (s.pestDay.fongique == null ? -99 : s.pestDay.fongique) >= 21) kinds.push('fongique');
    kinds.forEach(k => { s.pestDay[k] = s.day; });
    // Lapins (printemps-été) : grignotent les jeunes plantes basses. Parade : une haie ou une serre à côté, ou une guilde installée.
    // Campagnols (hiver) : rongent les racines des jeunes arbres et arbustes. Parade : attirer chouette, belette ou renard.
    { const hedgeNear = i => neigh(i, s).concat([i]).some(j => { const sp = spotOf(s, j); return sp && sp.t === 'hedge'; }), serreNear = i => neigh(i, s).some(j => s.grid[j] && s.grid[j].furn === 'serre'), young = c => ['graine', 'pousse'].includes(phase(c).stage);
      s.pestDay.lapins = s.pestDay.lapins == null ? -99 : s.pestDay.lapins; s.pestDay.campagnols = s.pestDay.campagnols == null ? -99 : s.pestDay.campagnols;
      if (s.day >= 14 && m >= 3 && m <= 8 && rn() < .07 && s.day - s.pestDay.lapins >= 10) {
        s.pestDay.lapins = s.day; let n = 0;
        for (let i = 0; i < NCELL; i++) { const c = s.grid[i]; if (!c || c.treille || !P[c.pid] || !['Herbacée', 'Racine', 'Couvre-sol'].includes(P[c.pid].strate) || !young(c) || hedgeNear(i) || serreNear(i)) continue; if (rn() < .55 * (1 - resistance(s, i).pct / 200)) { c.health = Math.max(5, c.health - 40); n++; } }
        if (n) ev.push({ t: 'warn', text: 'Des lapins ont grignoté ' + n + ' jeune' + (n > 1 ? 's' : '') + ' plante' + (n > 1 ? 's' : '') + ' cette nuit. Une haie ou une serre à côté les protège.' });
      }
      if (s.day >= 14 && (m >= 10 || m <= 1) && rn() < .05 && s.day - s.pestDay.campagnols >= 14) {
        s.pestDay.campagnols = s.day; let n = 0; const sh = faunaShield(s, 'campagnols');
        for (let i = 0; i < NCELL; i++) { const c = s.grid[i]; if (!c || c.treille || !P[c.pid] || !['Arbre', 'Arbuste'].includes(P[c.pid].strate) || !['pousse', 'jeune'].includes(phase(c).stage)) continue; if (rn() < .4 * (1 - sh)) { c.health = Math.max(5, c.health - 30); n++; } }
        if (n) ev.push({ t: 'warn', text: 'Des campagnols ont rongé les racines de ' + n + ' jeune' + (n > 1 ? 's' : '') + ' arbre' + (n > 1 ? 's' : '') + '. La chouette, la belette et le renard les chassent : aménage-leur des abris.' });
      }
    }
    const BS = { Herbacée: .5, Racine: .5, 'Couvre-sol': .4, Grimpante: .25, Arbuste: .1, Arbre: .03 }, BF = { Herbacée: .3, Racine: .2, 'Couvre-sol': .08, Grimpante: .4, Arbuste: .2, Arbre: .15 };
    for (const k of kinds) {
      let n = 0;
      for (let i = 0; i < NCELL; i++) { const c = s.grid[i]; if (!c || c.treille || c.sick) continue; if ((k === 'limaces' && (c.shieldL || -1) >= s.day) || (k === 'fongique' && (c.shieldF || -1) >= s.day)) continue; const p = P[c.pid]; let b = (k === 'limaces' ? BS : BF)[p.strate] || .2; b *= 1 - faunaShield(s, k); if (k === 'limaces') b *= 1 + Math.min(.4, wet / 25); if (nichoirNear(s, i)) b *= .5; if (k === 'limaces' && duckNear(s, i)) b *= .08; if (c.supp === 'pergola' && k === 'fongique') b *= .8; const hit = b * (1 - resistance(s, i).pct / 100); if (rn() < hit) { c.sick = { k, day: s.day }; n++; } }
      if (n) ev.push({ t: 'warn', text: (k === 'limaces' ? 'Attaque de limaces cette nuit (temps humide) : ' : 'Maladie fongique : ') + n + ' plante' + (n > 1 ? 's' : '') + ' touchée' + (n > 1 ? 's' : '') + '. Soigne-les vite.' });
    }
  }
  const WOODY = ['Arbre', 'Arbuste', 'Grimpante'];
  function pruneKey(s) { const d = dateOf(s.day); return d.m >= 9 ? d.y + 1 : d.y; }
  function needsPrune(s, c) { if (!c || c.treille || !WOODY.includes(P[c.pid].strate)) return false; const m = dateOf(s.day).m; if (!(m >= 10 || m <= 2)) return false; const st = phase(c).stage; if (st === 'graine' || st === 'pousse') return false; return c.pruned !== pruneKey(s); }
  function prune(s, i) { const c = s.grid[i]; if (!needsPrune(s, c)) return false; c.pruned = pruneKey(s); c.care = s.day; c.stress = Math.max(0, (c.stress || 0) - 2); bump(s, 'prune'); return true; }
  function mulch(s, i) { const c = s.grid[i]; if (!c || c.treille || c.mulch || !(s.mats.paillage > 0)) return false; s.mats.paillage--; c.mulch = true; c.mulchDay = s.day; c.care = s.day; s.soil = clamp(s.soil + (voie(s, 'myceliens') ? .8 : .4), 0, 100); bump(s, 'mulch'); return true; }
  function compost(s, i) { const c = s.grid[i]; if (!c || c.treille || !(s.mats.compost > 0)) return false; s.mats.compost--; const cv = voie(s, 'myceliens', 5); c.care = s.day; c.compostUntil = s.day + (cv ? 45 : 30); s.soil = clamp(s.soil + (cv ? 2.25 : 1.5), 0, 100); bump(s, 'compost'); return true; }
  function remove(s, i) { const c = s.grid[i]; if (!c) return false; if (c.supp) { s.grid[i] = { treille: true, furn: c.supp }; return true; } if (c.ducks) s.mats.canard = (s.mats.canard || 0) + 1; if (c.treille) s.mats[c.furn || 'treille'] = (s.mats[c.furn || 'treille'] || 0) + 1; s.grid[i] = null; return true; }
  function waterSave(s, i) { const c = s.grid[i], g = c && !c.treille ? guildOf(s, i) : null; return (c && c.mulch ? .5 : 1) * (g ? (g.auto ? .55 : .65) : 1); }
  function waterCost(c, s, i) { return 2.5 * P[c.pid].eau * (s && i != null ? waterSave(s, i) : 1); }
  function waterCells(s, list) {
    let n = 0, short = false;
    for (const i of list) {
      const c = s.grid[i]; if (!c || c.treille) continue;
      const cost = waterCost(c, s, i); if (s.tank < cost) { short = true; break; }
      s.tank -= cost; c.water = 95; c.care = s.day; n++;
    }
    if (n) bump(s, 'water', n); return { n, short };
  }
  function monthRange(arr) {
    if (!arr.length) return '—';
    const a = arr.slice().sort((x, y) => x - y), runs = []; let st = a[0], pr = a[0];
    for (let k = 1; k <= a.length; k++) { if (a[k] === pr + 1) { pr = a[k]; continue; } runs.push([st, pr]); st = a[k]; pr = a[k]; }
    if (runs.length > 1 && runs[0][0] === 1 && runs[runs.length - 1][1] === 12) { const l = runs.pop(); runs[0][0] = l[0]; }
    return runs.map(([x, y]) => x === y ? MONTHS[x - 1] : MONTHS[x - 1] + ' à ' + MONTHS[y - 1]).join(', ');
  }

  // ----- booster -----
  /* plantes du pays : sauvages et cultivées de la région ; ailleurs que dans le premier jardin, elles passent en premier dans les colis, les graines du jour et les surprises */
  const PAYS = { kom: ['Pin de Sibérie', 'Épicéa de Sibérie', 'Mélèze de Sibérie', 'Bouleau blanc', 'Sorbier des oiseleurs', 'Sureau rouge', 'Aulne', 'Airelle rouge', 'Myrtillier', 'Mûrier arctique', 'Framboisier', 'Cassissier', 'Viorne obier', 'Genévrier', 'Busserole', 'Chèvrefeuille à baies de miel', 'Fraisier des bois', 'Épilobe à feuilles étroites', 'Reine des prés', 'Angélique vraie', 'Ortie', 'Oseille commune', 'Ciboulette', 'Rhubarbe', 'Raifort', 'Navet', 'Orge de printemps'],
    alc: ['Chêne-liège', 'Chêne vert ballote', 'Olivier', 'Olivier Picual', 'Olivier Hojiblanco', 'Caroubier', 'Pin parasol', 'Figuier', 'Amandier', 'Arbousier', 'Myrte', 'Ciste', 'Pistachier lentisque', 'Romarin', 'Laurier sauce', 'Câprier', 'Grenadier', 'Vigne', 'Salsepareille', 'Vesce commune', 'Fenouil commun', 'Pois chiche', 'Fève', 'Lupin à fleurs jaunes', 'Origan', 'Artichaut', 'Sauge', 'Thym', 'Trèfle blanc'] };
  const PAYS_ID = {}; Object.keys(PAYS).forEach(k => { PAYS_ID[k] = new Set(PAYS[k].map(n => byName[n] && byName[n].id).filter(x => x != null)); });
  const duPays = (s, pid) => !!(PAYS_ID[s && s.lieu] && PAYS_ID[s.lieu].has(pid));
  const pays = (s, L, rng, part) => { if (!PAYS_ID[s && s.lieu]) return L; const q = L.filter(p => duPays(s, p.id)); return q.length && rng() < (part || .65) ? q : L; };
  function pickPlant(s, rng, force) {
    const u = unlocked(s), m = dateOf(s.day).m, el = pays(s, PA.filter(p => u.has(p.strate) && (!isExo(p) || hasGS(s)) && (!force || (sowable(p, m) && p.rarete !== 'Rare'))), rng);
    if (!el.length) return P[0];
    const SW = { Arbre: 20, Arbuste: 22, Herbacée: 22, Racine: 12, 'Couvre-sol': 8, Grimpante: 8 };
    const sts = [...new Set(el.map(p => p.strate))]; let xs = rng() * sts.reduce((a, k) => a + SW[k], 0), st = sts[sts.length - 1];
    for (const k of sts) { xs -= SW[k]; if (xs <= 0) { st = k; break; } }
    const el2 = el.filter(p => p.strate === st);
    const roll = rng(), rar = roll < .72 ? 'Commune' : roll < .93 ? 'Peu commune' : 'Rare';
    let pool = el2.filter(p => p.rarete === rar); if (!pool.length) pool = el2;
    const w = pool.map(p => (sowable(p, m) ? 3 : 1) * (p.id < CORE ? 5 : 1) * (p.fc ? 2.5 : 1) * ((st === 'Arbre' || st === 'Arbuste') && p.kg > 0 ? 2.5 : 1)), tot = w.reduce((a, b) => a + b, 0); let x = rng() * tot;
    for (let k = 0; k < pool.length; k++) { x -= w[k]; if (x <= 0) return pool[k]; }
    return pool[pool.length - 1];
  }
  function matPick(s, r) {
    const w = [['paillage', 30], ['compost', 24]]; const mp = s.maxPlantings;
    for (const k of ['treille', 'pergola', 'serre', 'mare', 'ruche', 'trogne', 'canard']) if (mp >= FURN_UNLOCK[k]) w.push([k, k === 'treille' ? 8 : k === 'pergola' ? 7 : k === 'canard' ? 4 : 5]);
    for (const e of w) if (['paillage', 'compost', 'chemin'].includes(e[0]) && (s.mats[e[0]] || 0) >= 12) e[1] = Math.max(1, e[1] * .15);
    const tot = w.reduce((a, b) => a + b[1], 0); let x = r * tot;
    for (const [k, v] of w) { x -= v; if (x <= 0) return k; }
    return 'paillage';
  }
  const FAST_NAMES = ['Radis', 'Épinard', 'Mâche', 'Laitue', 'Chervis', 'Ciboulette', 'Pois', 'Persil', 'Bourrache', 'Roquette', 'Poirée'];
  function fastPool(s, m, strates) { const u = unlocked(s); return FAST_NAMES.map(n => byName[n]).filter(p => p && sowable(p, m) && u.has(p.strate) && (!strates || strates.includes(p.strate))); }
  const boosterGap = s => s.boosters < 3 ? 3 : 7;
  function boosterIn(s) { return s.boosterDay < 0 ? 0 : Math.max(0, s.boosterDay + boosterGap(s) - s.day); }
  function boosterReady(s) { return boosterIn(s) === 0; }
  // graines du jour : 2 cartes offertes à la première connexion de chaque jour (une culture rapide de saison + une plante au hasard)
  function dailySeeds(s) {
    if (!RHYTHM || s.seedClaim === s.day || !s.boosters) return null; s.seedClaim = s.day; if (Object.values(s.cards || {}).reduce((x, n) => x + n, 0) >= 8) return [];
    const m = dateOf(s.day).m, rng = mulberry(s.day * 211 + (s.boosters || 0) * 5 + 3), got = [], u = unlocked(s);
    const fp = fastPool(s, m); if (fp.length) got.push(fp[Math.floor(rng() * fp.length)].id);
    { const sp = P.filter(p => u.has(p.strate) && sowable(p, m) && p.rarete !== 'Rare' && !isExo(p) && !got.includes(p.id) && p.kind !== 'continue'), n = s.maxPlantings >= 10 ? 2 : 1; for (let k = 0; k < n && sp.length; k++) { const l = pays(s, sp, rng), q = l[Math.floor(rng() * l.length)]; got.push(q.id); sp.splice(sp.indexOf(q), 1); } }
    got.forEach(id => { addSeed(s, id, 1, 'colis'); }); if (got.length) log(s, 'good', 'Graines du jour : ' + got.map(id => P[id].name.toLowerCase()).join(' et ') + '.');
    return got;
  }
  /* Transmettre (parties peuples) : on renvoie ses graines en surplus aux autres communautés par l'oiseau messager.
     Un colis par semaine, de 3 à 10 sachets pris dans les cartes en main et les graines. Les communautés répondent : le colis suivant contient une plante rare en plus. */
  const SEND_MIN = 3, SEND_MAX = 10, SEND_GAP = 7;
  function sendPick(s) {
    const m = dateOf(s.day).m, out = [], items = [];
    Object.keys(s.cards || {}).forEach(k => { for (let j = 0; j < s.cards[k]; j++) items.push({ src: 'cards', pid: +k, dup: j > 0 }); });
    Object.keys(s.seeds || {}).forEach(k => { for (let j = 0; j < s.seeds[k]; j++) items.push({ src: 'seeds', pid: +k, dup: j > 0 }); });
    const score = it => (it.dup ? 0 : 10) + (sowable(P[it.pid], m) ? 5 : 0) + (it.src === 'seeds' ? 1 : 0);
    items.sort((a, b) => score(a) - score(b));
    const keep = Math.max(0, items.length - 8); // on garde au moins 8 sachets pour son propre jardin
    for (const it of items) { if (out.length >= Math.min(SEND_MAX, keep)) break; out.push(it); }
    return out;
  }
  function sendInfo(s) {
    if (!s.yali) return { can: false, why: 'Pas disponible.' };
    const left = s.sendDay == null ? 0 : Math.max(0, s.sendDay + SEND_GAP - s.day), pick = sendPick(s);
    const why = left ? 'L’oiseau messager repart dans ' + left + ' jour' + (left > 1 ? 's' : '') + '.' : pick.length < SEND_MIN ? 'Il faut au moins ' + SEND_MIN + ' sachets en surplus (au-delà des 8 que tu gardes pour ton jardin).' : null;
    return { can: !why, why, left, pick, sent: s.sent || 0 };
  }
  function sendParcel(s) {
    const f = sendInfo(s); if (!f.can) return { ok: false, msg: f.why };
    f.pick.forEach(it => { const o = s[it.src]; o[it.pid]--; if (!o[it.pid]) delete o[it.pid]; });
    const first = !s.sent; s.sent = (s.sent || 0) + 1; s.sendDay = s.day; s.sendBonus = (s.sendBonus || 0) + 1;
    const g = gqInit(s); g.cnt.send = (g.cnt.send || 0) + 1;
    const fv = gkGain(s, first ? 10 : 3, 'envoi'); gainXp(s, first ? 120 : 40);
    log(s, 'good', first ? 'Ton premier colis de graines s’envole avec l’oiseau messager : la Communauté du Noyau grandit au-delà de ton jardin.' : 'Colis envoyé : ' + f.pick.length + ' sachets partent vers une autre communauté.');
    bump(s); return { ok: true, n: f.pick.length, names: f.pick.map(it => P[it.pid].name), first, fv };
  }
  /* Livraison par l'oiseau messager (nouvelles parties) : le colis arrive quand le booster est prêt, reste là jusqu'à l'ouverture, et ne s'ouvre qu'une fois. Expéditeurs et textes provisoires. */
  const PARCEL_MSGS = [
    'Nous avons mis de côté ces graines pour vous. Qu’elles trouvent chez vous une bonne terre.',
    'Une récolte généreuse cette année : voici une part de nos semences, à multiplier.',
    'Ces noyaux viennent de nos plus vieux arbres. Prenez-en soin.',
    'Le vent a porté votre nom jusqu’à nous. Voici de quoi continuer.',
    'Un petit sachet de la part de voisins qui croient en votre jardin.',
    'Semez, observez, et envoyez-nous des nouvelles de ce qui pousse.'
  ];
  function parcelArrive(s) {
    if (!s.yali || s.parcel || !boosterReady(s)) return null;
    s.parcel = { id: (s.boosters || 0) + 1, day: s.day, from: 'amis', msg: PARCEL_MSGS[(s.boosters || 0) % PARCEL_MSGS.length] };
    log(s, 'good', 'L’oiseau messager a déposé un colis de graines.');
    return s.parcel;
  }
  function parcelOpen(s) {
    if (!s.yali) return openBooster(s);
    if (!s.parcel) return null;
    const cards = openBooster(s); if (!cards) return null;
    ginkgoGift(s);
    s.parcel = null; return cards;
  }
  function openBooster(s) {
    if (!boosterReady(s)) return null; gainXp(s, 40);
    const rng = mulberry(s.day * 131 + s.boosters * 17 + 7), cards = [], m = dateOf(s.day).m;
    if (s.boosters === 0) {
      const used = new Set(), want = s.yali ? ['Arbre', 'Arbuste', 'Racine', 'Herbacée', 'Couvre-sol', 'Herbacée'] : ['Racine', 'Herbacée', 'Couvre-sol', 'Herbacée', 'Racine', 'Arbuste'];
      for (const st of want) {
        let pool = PA.filter(p => p.strate === st && plantSeason(s, p, m) && !isExo(p) && p.rarete !== 'Rare' && !used.has(p.id) && (st !== 'Arbre' && st !== 'Arbuste' || p.kg > 0)); const core = pool.filter(p => p.id < CORE); if (core.length && rng() < .8) pool = core;
        if (st === 'Racine' || st === 'Herbacée') { const fp = fastPool({ day: s.day, maxPlantings: 99, plantings: 99 }, m, [st]).filter(p => !used.has(p.id)); if (fp.length) pool = fp; }
        if (PAYS_ID[s.lieu]) { const q = PA.filter(p => p.strate === st && duPays(s, p.id) && plantSeason(s, p, m) && !used.has(p.id) && (st !== 'Arbre' || p.name === PAYS[s.lieu][0])); if (q.length) pool = q; } /* premier colis d'une nouvelle forêt : l'arbre du pays et ses compagnes */
        if (pool.length) { const p = pool[Math.floor(rng() * pool.length)]; used.add(p.id); cards.push({ t: 'plant', pid: p.id }); }
      }
    } else {
      const wood = p => p.strate === 'Arbre' || p.strate === 'Arbuste', used = new Set(), u = unlocked(s);
      const add = p => { if (p && !used.has(p.id)) { used.add(p.id); cards.push({ t: 'plant', pid: p.id }); return true; } return false; };
      const known = new Set([...Object.keys(s.cards).map(Number), ...Object.keys(s.seeds || {}).map(Number), ...s.grid.filter(c => c && !c.treille).map(c => c.pid), ...Object.keys((s.disc && s.disc.plant) || {}).map(Number)]);
      const fresh = () => { for (let t = 0; t < 50; t++) { const p = pickPlant(s, rng, true); if (!known.has(p.id) && !used.has(p.id)) return p; } for (let t = 0; t < 120; t++) { const p = pickPlant(s, rng, false); if (!known.has(p.id) && !used.has(p.id)) return p; } return pickPlant(s, rng, true); };
      // 3 plantes de saison (au début, 2 cultures rapides : premières récoltes en quelques semaines)
      if (s.boosters < 14) { const fp = fastPool(s, m).filter(p => !known.has(p.id)); for (let k = 0; k < 2 && fp.length; k++) add(fp.splice(Math.floor(rng() * fp.length), 1)[0]); }
      for (let tries = 0; tries < 60 && cards.length < 3; tries++) add(fresh());
      // de l'automne à la fin de l'hiver : une culture qui se récolte en hiver (le jardin ne doit pas rester vide)
      if (m >= 8 || m <= 1) { const wp = PA.filter(p => u.has(p.strate) && sowable(p, m) && p.kg > 0 && !used.has(p.id) && (p.kind === 'annuelle' || p.juv === 0) && p.rarete !== 'Rare' && p.recolte.some(r => r === 11 || r === 12 || r === 1 || r === 2 || r === 3) && !isExo(p)); if (wp.length) { if (cards.length >= 3) used.delete(P[cards[cards.length - 1].pid].id), cards.pop(); add(wp[Math.floor(rng() * wp.length)]); } }
      // au moins un arbre ou arbuste semable quand la strate est débloquée
      if (u.has('Arbuste') && !cards.some(c => wood(P[c.pid]))) { for (let tries = 0; tries < 40; tries++) { const p = pickPlant(s, rng, tries < 10); if (wood(p) && !used.has(p.id) && (tries >= 30 || !known.has(p.id))) { used.delete(P[cards[2].pid].id); cards[2] = { t: 'plant', pid: p.id }; used.add(p.id); break; } } }
      // mode peuples : chaque colis contient au moins un arbre, livré en jeune plant
      if (s.yali && !cards.some(c => P[c.pid].strate === 'Arbre')) { let tp = PA.filter(p => p.strate === 'Arbre' && p.kg > 0 && p.rarete !== 'Rare' && !isExo(p) && !used.has(p.id)); { const nt = tp.filter(p => !known.has(p.id)); if (nt.length) tp = nt; } if (tp.length) { const p = tp[Math.floor(rng() * tp.length)], j = cards.length > 2 ? 2 : cards.length; if (cards[j]) used.delete(cards[j].pid); cards[j] = { t: 'plant', pid: p.id }; used.add(p.id); } }
      // une espèce encore jamais vue : la découverte de la semaine
      { const pool = PA.filter(p => !known.has(p.id) && !used.has(p.id) && u.has(p.strate) && (!isExo(p) || hasGS(s)) && sowable(p, m) && p.rarete !== 'Rare'); const pool2 = pool.length ? pool : PA.filter(p => !used.has(p.id) && u.has(p.strate) && (!isExo(p) || hasGS(s)) && sowable(p, m) && p.rarete !== 'Rare'); if (pool2.length) { const fq = pool2.filter(p => p.fc), src = fq.length && rng() < .5 ? fq : pool2; add(src[Math.floor(rng() * src.length)]); } }
      // dernière carte : une plante rare (1 fois sur 4) ou une nouvelle plante. Les boosters ne contiennent que des plantes : tout le reste s'achète en boutique.
      { let done = false; if (rng() < .25) { let rp = PA.filter(p => p.rarete === 'Rare' && !used.has(p.id) && u.has(p.strate) && (!isExo(p) || hasGS(s))); { const nr = rp.filter(p => !known.has(p.id)); if (nr.length) rp = nr; } { const fr = rp.filter(p => p.fc); if (fr.length && rng() < .5) rp = fr; } if (rp.length) { const sw = rp.filter(p => sowable(p, m)), pool = sw.length ? sw : rp; done = add(pool[Math.floor(rng() * pool.length)]); } } }
      while (cards.length < BOOSTER_SIZE) add(fresh());
    }
    if (s.yali && (s.sendBonus > 0 || voie(s, 'gardiens', 10)) && s.boosters > 0) { const u = unlocked(s), have = new Set(cards.map(c => c.pid)); let rp = PA.filter(p => p.rarete === 'Rare' && u.has(p.strate) && !have.has(p.id) && (!isExo(p) || hasGS(s))); const sw = rp.filter(p => sowable(p, m)); if (sw.length) rp = sw; if (rp.length) { cards.push({ t: 'plant', pid: rp[Math.floor(rng() * rp.length)].id, reply: true }); if (s.sendBonus > 0) s.sendBonus--; } }
    if (s.yali && s.boosters > 0) { /* mode peuples : de quoi compléter les guildes (un couvre-sol dans chaque colis, un arbuste un colis sur deux), à la place d’une herbacée ou d’une racine */
      const known = new Set([...Object.keys(s.cards).map(Number), ...Object.keys(s.seeds || {}).map(Number)]);
      const swap = st => { if (cards.some(c => c.t === 'plant' && P[c.pid].strate === st)) return; let pool = PA.filter(p => p.strate === st && sowable(p, m) && p.rarete !== 'Rare' && !isExo(p) && !cards.some(c => c.pid === p.id)); { const nk = pool.filter(p => !known.has(p.id)); if (nk.length) pool = nk; } if (!pool.length) return;
        let j = -1; for (let k = cards.length - 1; k >= 2; k--) { const q = P[cards[k].pid]; if (cards[k].t === 'plant' && (q.strate === 'Herbacée' || q.strate === 'Racine') && sowable(q, m) && !(q.recolte || []).some(r => r === 11 || r === 12 || r === 1 || r === 2 || r === 3)) { j = k; break; } } if (j < 0) return; cards[j] = { t: 'plant', pid: pool[Math.floor(rng() * pool.length)].id }; };
      swap('Couvre-sol'); if (s.boosters % 2 === 1) swap('Arbuste');
    }
    const firstB = s.boosters === 0; let nGift = 0; for (const c of cards) { if (c.t === 'plant') { const woodY = s.yali && (P[c.pid].strate === 'Arbre' || (firstB && P[c.pid].strate === 'Arbuste')); if (s.nurs && (woodY || (firstB && nGift < (s.yali ? 3 : 2) && P[c.pid].strate !== 'Arbre' && P[c.pid].strate !== 'Arbuste'))) { if (!woodY) nGift++; c.gift = true; s.cards[c.pid] = (s.cards[c.pid] || 0) + 1; } else { c.seed = s.nurs ? seedKind(P[c.pid]) : null; addSeed(s, c.pid, 1, 'colis'); } } else { c.q = MAT_QTY[c.k] || 1; s.mats[c.k] = (s.mats[c.k] || 0) + c.q; } }
    s.boosterDay = s.day; s.boosters++; gkGain(s, s.yali ? COLIS_GK : 2, 'colis'); bump(s); if (s.yali && s.nurs) s.mats.godet = (s.mats.godet || 0) + 2; /* 2 godets glissés dans chaque colis */
    if (Object.values(s.cards).reduce((a, b) => a + b, 0) > 30) recycleDoubles(s);
    log(s, 'good', (s.yali ? 'Colis ouvert : ' + cards.length + ' plantes, en jeunes plants ou en sachets de graines, et 2 godets pour la nursery.' : 'Booster ouvert : ' + cards.length + (s.nurs ? ' sachets de graines et de noyaux.' : ' cartes.')));
    return cards;
  }

  // ----- macronutriments : protéines, lipides, glucides -----
  const MACRO = { p: { n: 'Protéines', day: 55 }, l: { n: 'Lipides', day: 75 }, g: { n: 'Glucides', day: 275 } }, MAC_SHARE = .25, MAC_DAYS = 7;
  function macroPer100(p) { const pr = p.prot || 0; const lip = p.kcal >= 500 ? Math.max(0, (p.kcal - 4 * pr - 60) / 9) : p.kcal >= 300 ? 2.5 : .3; return { p: pr, l: lip, g: Math.max(0, (p.kcal - 4 * pr - 9 * lip) / 4) }; }
  function macroGroup(p) { if (p.grp) return p.grp; const m = macroPer100(p); return m.l >= 15 ? 'l' : m.p >= 8 ? 'p' : 'g'; }
  function macAdd(s, pid, kg) { const m = pid === 'honey' ? { p: .3, l: 0, g: 82 } : macroPer100(P[pid]); (s.mac = s.mac || []).push({ day: s.day, p: Math.round(kg * 10 * m.p), l: Math.round(kg * 10 * m.l), g: Math.round(kg * 10 * m.g) }); if (s.mac.length > 400) s.mac = s.mac.filter(x => s.day - x.day <= 14); }
  function macroStats(s) { const fam = famCount(s), out = {}; for (const k of ['p', 'l', 'g']) { const tot = (s.mac || []).filter(x => s.day - x.day < MAC_DAYS).reduce((a, x) => a + (x[k] || 0), 0), target = Math.round(MACRO[k].day * fam * MAC_DAYS * MAC_SHARE); out[k] = { n: MACRO[k].n, g: tot, target, pct: Math.min(100, Math.round(tot / target * 100)) }; } return out; }
  function balanceOf(used, prot) {
    const sp = new Set(['Miel', 'Œuf', 'Fleur', 'Fromage']), strata = new Set(used.filter(p => !sp.has(p.strate)).map(p => p.strate)).size, groups = new Set(used.filter(p => p.strate !== 'Fleur').map(macroGroup)).size;
    return clamp((strata - 1) * 20 + (groups - 1) * 30 + (prot > 8 ? 15 : prot > 4 ? 8 : 0) + (used.length >= 3 ? 10 : 0), 0, 100);
  }
  // ----- cuisine -----
  function stockTotals(s) { const t = {}; for (const it of s.stock) t[it.pid] = (t[it.pid] || 0) + it.kg; return t; }
  function cook(s, pids) {
    if (!pids.length) return { ok: false, msg: 'Choisis au moins un ingrédient.' };
    const t = stockTotals(s); let kcal = 0, prot = 0, grams = 0; const used = [];
    for (const pid of pids) {
      if (pid === 'honey') { const g = Math.min(40 * famCount(s), Math.round((s.honey || 0) * 1000)); if (g < 20) continue; s.honey = r2(s.honey - g / 1000); kcal += g * 3; prot += g * .003; grams += g; used.push({ name: 'miel', strate: 'Miel', kcal: 300, grp: 'g' }); continue; }
      if (typeof pid === 'string' && pid.slice(0, 3) === 'ch_') { const ck = pid.slice(3), C = CHEESE[ck], have = ((s.cheese || {})[ck] || 0) * 1000, g = Math.min(40 * famCount(s), Math.round(have)); if (!C || g < 20) continue; s.cheese[ck] = r2(s.cheese[ck] - g / 1000); kcal += g * C.kcal / 100; prot += g * C.prot / 100; grams += g; used.push({ name: C.n, strate: 'Fromage', kcal: C.kcal, grp: 'p' }); continue; }
      if (pid === 'fleurs') { const g = Math.min(15 * famCount(s), Math.round((s.fleurs || 0) * 1000)); if (g < 8) continue; s.fleurs = r2(s.fleurs - g / 1000); kcal += g * .3; grams += g; used.push({ name: 'fleurs comestibles', strate: 'Fleur', kcal: g * .3 }); continue; }
      if (pid === 'eggs') { const n = Math.min(2 * famCount(s), Math.floor(s.eggs || 0)); if (n < 1) continue; s.eggs = r2(s.eggs - n); kcal += n * EGG_KCAL; prot += n * EGG_PROT; grams += n * EGG_G; used.push({ name: 'œufs', strate: 'Œuf', kcal: n * EGG_KCAL, grp: 'p' }); continue; }
      const have = t[pid] || 0, g = Math.min(180 * famCount(s), Math.round(have * 1000)); if (g < 30) continue;
      let need = g / 1000;
      for (const it of [...s.stock].sort((a, b) => (a.keep ? 1 : 0) - (b.keep ? 1 : 0))) { if (it.pid !== pid || need <= 0) continue; const take = Math.min(it.kg, need); it.kg = r2(it.kg - take); need -= take; }
      const p = P[pid]; kcal += g * p.kcal / 100; prot += g * p.prot / 100; grams += g; used.push(p);
    }
    s.stock = s.stock.filter(it => it.kg > 0.004);
    if (!used.length) return { ok: false, msg: 'Pas assez de récolte pour cuisiner.' };
    const balance = balanceOf(used, prot);
    s.eaten.push({ day: s.day, kcal: Math.round(kcal), prot: r1(prot) }); s.cookedDay = s.day; s.meals++;
    const fam = s.family || [], tn = famNeed(s), shares = [];
    for (const f of fam) { const sh = kcal * f.need / tn; f.hist.push({ day: s.day, kcal: Math.round(sh), bal: Math.round(balance) }); f.hist = f.hist.filter(x => s.day - x.day <= 6); shares.push({ n: f.n, ratio: Math.min(1.5, sh / (f.need * gshare(s))) }); f.joy = clamp(f.joy + Math.min(14, sh / (f.need * gshare(s)) * 22) * (.6 + balance / 250) * (1 + .05 * Math.max(0, skillLevel(s, 'cuisine') - 1)), 0, 100); }
    s.waste = r2((s.waste || 0) + grams / 1000 * .3); gainSkill(s, 'cuisine', 2); gainXp(s, Math.round(balance / 10)); bump(s);
    const name = mealName(used);
    log(s, 'good', 'Repas : ' + name + ' (' + Math.round(kcal) + ' kcal).');
    return { ok: true, name, kcal: Math.round(kcal), prot: r1(prot), grams, balance, shares, need: tn };
  }
  function mealName(used) {
    const n = used.map(p => p.name.toLowerCase());
    const has = st => used.some(p => p.strate === st);
    const l0 = n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1], list = (/^[aeiouyàâéèêëîïôœ]/.test(l0) ? 'd’' : 'de ') + l0;
    if (used.some(p => p.kcal > 300)) return 'Assiette ' + list;
    if (has('Racine') && n.length >= 2) return 'Soupe ' + list;
    if (has('Arbre') || has('Arbuste')) return 'Assiette fraîche ' + list;
    return 'Salade ' + list;
  }

  // ----- savoir du jour -----
  function tips(p) {
    const t = [];
    if (p.tags.includes('azote')) t.push('Ses racines abritent des bactéries qui captent l’azote de l’air : les voisines gourmandes en profitent.');
    if (p.tags.includes('repulsif')) t.push('Son parfum brouille l’odorat de certains ravageurs : un bon voisin pour les cultures sensibles.');
    if (p.tags.includes('mellifere')) t.push('Ses fleurs nourrissent abeilles et syrphes : plus de pollinisateurs, plus de fruits alentour.');
    if (p.tags.includes('mulch')) t.push('Faucher ses feuilles et les laisser au pied des voisines fabrique du paillage gratuit.');
    if (p.strate === 'Couvre-sol') t.push('Un sol couvert perd moins d’eau et reste vivant : moins d’arrosage, moins d’herbes indésirables.');
    if (p.strate === 'Arbre') t.push('Un arbre met des années à fructifier mais structure toute la guilde : ombre, abri, feuilles pour le sol.');
    if (p.strate === 'Grimpante') t.push('Une grimpante gagne de la place en hauteur : elle a besoin d’un support : une treille, une pergola ou un arbre à côté. Sans support, impossible de la planter.');
    return t;
  }
  /* quiz de la plante du jour */
  function quiz(s, pid) {
    const p = P[pid], rn = mulberry(s.day * 131 + pid * 7 + 5), mr = x => monthRange(x);
    const shuf = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rn() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const mk = (q, right, pool, why) => { const w = shuf([...new Set(pool.map(String))].filter(x => x !== String(right))).slice(0, 3); if (w.length < 2) return null; const o = shuf([String(right), ...w]); return { q, o, ok: o.indexOf(String(right)), why }; };
    const others = () => shuf(PA.map(x => x.id)).slice(0, 40).map(i => P[i]);
    const EAU = ['', 'Peu d’eau : elle est sobre', 'Un arrosage modéré', 'Beaucoup d’eau : elle est gourmande'];
    const C = [];
    C.push(() => mk('À quelle strate appartient « ' + p.name + ' » ?', p.strate, ['Arbre', 'Arbuste', 'Herbacée', 'Couvre-sol', 'Grimpante', 'Racine'], p.name + ' est une plante de la strate « ' + p.strate.toLowerCase() + ' ».'));
    C.push(() => mk('Quand peut-on semer ou planter « ' + p.name + ' » ?', mr(p.semis), others().map(x => mr(x.semis)), 'Semis ou plantation : ' + mr(p.semis) + '.'));
    if (mr(p.recolte) !== '—') C.push(() => mk('À quelle période récolte-t-on « ' + p.name + ' » ?', mr(p.recolte), others().map(x => mr(x.recolte)).filter(x => x !== '—'), 'Récolte : ' + mr(p.recolte) + '.'));
    C.push(() => mk('Quel est le besoin en eau de « ' + p.name + ' » ?', EAU[p.eau], EAU.slice(1), p.name + ' : ' + EAU[p.eau].toLowerCase() + '.'));
    C.push(() => mk('Combien d’heures de soleil par jour faut-il à « ' + p.name + ' » ?', p.soleil + ' h', [3, 4, 5, 6, 7, 8].map(x => x + ' h'), 'Elle apprécie environ ' + p.soleil + ' h de soleil par jour.'));
    C.push(() => mk('Jusqu’à quelle température « ' + p.name + ' » résiste-t-elle au gel ?', p.gel + ' °C', [p.gel + 10, p.gel - 10, p.gel + 20, p.gel - 15, p.gel + 5, p.gel - 5].map(x => x + ' °C'), 'Elle résiste jusqu’à ' + p.gel + ' °C.'));
    C.push(() => mk('Quelle est la rareté de « ' + p.name + ' » dans le jeu ?', p.rarete, ['Commune', 'Peu commune', 'Rare'], p.name + ' est « ' + p.rarete.toLowerCase() + ' ».'));
    const out = []; for (const f of shuf(C)) { const q = f(); if (q) out.push(q); if (out.length >= 3) break; }
    return out;
  }
  function quizInfo(s, pid) { s.quizDone = s.quizDone || {}; const d = s.quizN && s.quizN.day === s.day ? s.quizN.n : 0; return { done: !!s.quizDone[pid], capped: d >= 3, per: 2, bonus: 3 }; }
  function quizResult(s, pid, nOk, total) {
    const inf = quizInfo(s, pid); if (inf.done) return { ok: false, g: 0 }; s.quizDone[pid] = s.day; s.quizN = { day: s.day, n: (s.quizN && s.quizN.day === s.day ? s.quizN.n : 0) + 1 };
    let g = nOk * 2 + (nOk === total && total > 0 ? 3 : 0); if (inf.capped) g = Math.ceil(g / 2); if (g && hasAdv(s, 'naturaliste')) g = Math.round(g * 1.5);
    if (s.yali) g = 0; if (g) { s.feves = (s.feves || 0) + g; } gainXp(s, nOk * 6); bump(s, 'quiz'); { const gq = gqInit(s); gq.cnt.quizOk = (gq.cnt.quizOk || 0) + nOk; if (nOk === total) gq.cnt.quizPerfect = (gq.cnt.quizPerfect || 0) + 1; }
    log(s, 'good', 'Quiz : ' + nOk + '/' + total + ' bonnes réponses, +' + g + ' ginkgos.'); return { ok: true, g, nOk, total };
  }
  function learn(s) {
    const alive = s.grid.filter(c => c && !c.treille).map(c => c.pid);
    const seen = new Set(s.knowledge);
    let pool = [...new Set(alive)].filter(id => !seen.has(id));
    if (!pool.length) pool = Object.keys(s.cards).map(Number).filter(id => !seen.has(id));
    if (!pool.length) pool = PA.filter(p => !seen.has(p.id)).map(p => p.id);
    if (!pool.length) pool = PA.map(p => p.id);
    const pid = pool[Math.floor(mulberry(s.day * 53 + s.knowledge.length)() * pool.length)], p = P[pid];
    if (!seen.has(pid)) s.knowledge.push(pid);
    s.learnedDay = s.day; bump(s);
    return { pid, tips: tips(p) };
  }

  // ----- tâches du jour -----
  function listCells(s, f) { const o = []; s.grid.forEach((c, i) => { if (c && !c.treille && f(c, i)) o.push(i); }); return o; }
  const MISSIONS = [
    ['Jardin', 'water', 'Arroser les plantes', 'Dès que le sol sèche', /^water/], ['Jardin', 'harv', 'Récolter les cultures mûres', 'Quand une plante est prête', /^harv/], ['Jardin', 'sow', 'Semer une carte de saison', 'Il faut une carte de saison et une parcelle libre', /^sow$/],
    ['Jardin', 'mulch', 'Pailler les plantes', 'Il faut du paillage en réserve', /^mulch$/], ['Jardin', 'heal', 'Soigner les plantes attaquées', 'Quand limaces ou maladie apparaissent', /^heal$/], ['Jardin', 'prune', 'Tailler arbres et arbustes', 'En hiver, sur arbres et arbustes adultes', /^prune$/],
    ['Jardin', 'trogne', 'Couper les trognes', 'Quand une trogne est formée et repoussée', /^trogne$/], ['Jardin', 'mow', 'Faucher la consoude', 'Quand la consoude est haute', /^mow$/], ['Jardin', 'lawn', 'Tondre les zones d’herbe', 'Quand l’herbe a repoussé', /^lawn$/],
    ['Jardin', 'fleurs', 'Cueillir les fleurs de la prairie', 'Quand la prairie fleurit', /^fleurs$/], ['Jardin', 'honey', 'Récolter le miel', 'Il faut une ruche prête', /^honey$/], ['Jardin', 'scare', 'Effaroucher un animal', 'Quand un animal vient abîmer le jardin', /^scare-/],
    ['Cuisine', 'cook', 'Cuisiner un repas du jardin', 'Il faut des récoltes au garde-manger, un repas par jour', /^cook$/], ['Cuisine', 'act-tisane', 'Préparer une tisane', 'Il faut des fleurs ou des herbes en réserve', /^act-tisane$/],
    ['Forêt', 'act-sauvages', 'Cueillir des plantes sauvages comestibles', 'Une sortie en forêt par jour. Selon la saison (ail des ours au printemps, baies et noisettes à l’automne…)', /^act-sauvages$/], ['Forêt', 'act-champignons', 'Cueillir des champignons', 'Automne humide : de août à octobre, après plusieurs jours de pluie', /^act-champignons$/],
    ['Forêt', 'act-bois', 'Ramasser le bois mort', 'Une sortie en forêt par jour, de septembre à mars, tant que ta réserve de bûches est basse', /^act-bois$/], ['Forêt', 'act-glanage', 'Glaner dans le verger', 'De septembre à mars, avec des fruitiers plantés', /^act-glanage$/],
    ['Nature', 'act-photo', 'Photographier l’animal du jour', 'Quand un animal passe dans le jardin', /^act-photo$/], ['Nature', 'act-affut', 'Affût à la tombée du jour', 'Le matin tôt ou le soir, après 3 plantations', /^act-affut$/],
    ['Nature', 'act-trapset', 'Poser le piège photo', 'Il faut un piège photo (boutique)', /^act-trapset$/], ['Nature', 'act-trap', 'Relever le piège photo', 'Le lendemain de la pose', /^act-trap$/],
    ['Nature', 'act-feeder', 'Remplir la mangeoire', 'Il faut une mangeoire au jardin', /^act-feeder$/], ['Nature', 'act-ronde', 'Ronde du soir avec la lampe', 'Le soir, après 3 plantations', /^act-ronde$/],
    ['Bien-être', 'act-bouquet', 'Cueillir un bouquet', 'Il faut une prairie fleurie', /^act-bouquet$/], ['Bien-être', 'act-detente', 'Prendre un moment au jardin', 'Toujours possible, une fois par jour', /^act-detente$/],
    ['Savoir', 'mg', 'Mini-jeu du jour', 'Deux mini-jeux différents chaque jour', /^mg-/], ['Savoir', 'learn', 'Savoir du jour', 'Une plante, une association, chaque jour', /^learn$/], ['Savoir', 'booster', 'Ouvrir le booster de la semaine', 'Une fois par semaine', /^booster$/]
  ];
  function missionCatalog(s) {
    const all = buildTasks(s).all, A = actState(s);
    const list = MISSIONS.map(([cat, key, label, cond, re]) => { const ts = all.filter(t => re.test(t.id)); const done = /^act-/.test(key) && A.done[key.slice(4)]; return { cat, key, label, cond, ok: ts.length > 0, done: !!done && !ts.length, ids: ts.map(t => t.id), sub: ts.length ? ts[0].sub : '' }; });
    return { list, n: list.filter(x => x.ok).length, total: list.length };
  }
  function buildTasks(s) {
    const T = [], m = dateOf(s.day).m, free = s.grid.some((c, i) => !c && isActive(s, i));
    if (boosterReady(s)) T.push({ id: 'booster', prio: 1, icon: 'pack', label: s.yali ? 'Ouvrir le colis de graines' : 'Ouvrir le booster', sub: BOOSTER_SIZE + ' sachets : graines, noyaux et plants', act: { type: 'booster' } });
    const urgent = listCells(s, c => c.water < 25);
    const soon = listCells(s, c => c.water >= 25 && c.water < 45 && s.w.rain < 3);
    if (urgent.length) T.push({ id: 'water-u', prio: 0, icon: 'drop', label: 'Arroser ' + urgent.length + (urgent.length > 1 ? ' plantes assoiffées' : ' plante assoiffée'), sub: 'Réserve d’eau : ' + Math.round(s.tank) + ' L', act: { type: 'water', cells: urgent } });
    if (soon.length) T.push({ id: 'water-s', prio: 1, icon: 'drop', label: 'Arroser ' + soon.length + (soon.length > 1 ? ' plantes' : ' plante'), sub: 'Le sol sèche', act: { type: 'water', cells: soon } });
    const rd = listCells(s, (c, i) => ready(s, c)), groups = {};
    rd.forEach(i => { const n = P[s.grid[i].pid].name; (groups[n] = groups[n] || []).push(i); });
    const gk = Object.keys(groups);
    if (gk.length > 3) T.push({ id: 'harv-all', prio: 1, icon: 'basket', label: 'Récolter ' + rd.length + ' cultures', sub: gk.slice(0, 4).join(', ') + '…', act: { type: 'harvest', cells: rd } });
    else gk.forEach(n => T.push({ id: 'harv-' + n, prio: 1, icon: 'basket', label: 'Récolter ' + n.toLowerCase() + (groups[n].length > 1 ? ' ×' + groups[n].length : ''), sub: 'Prêt maintenant', act: { type: 'harvest', cells: groups[n] } }));
    const stockKg = s.stock.reduce((a, b) => a + b.kg, 0);
    if (stockKg >= .25 && s.cookedDay < s.day) T.push({ id: 'cook', prio: 1, icon: 'pot', label: 'Cuisiner un repas du jardin', sub: stockKg.toFixed(1).replace('.', ',') + ' kg en garde-manger', act: { type: 'cook' } });
    const sowCard = Object.keys(s.cards).map(Number).find(pid => sowable(P[pid], m) && unlocked(s).has(P[pid].strate));
    if (sowCard !== undefined && free) T.push({ id: 'sow', prio: 2, icon: 'seed', label: 'Semer : ' + P[sowCard].name.toLowerCase(), sub: 'De saison, une parcelle est libre', act: { type: 'sow', pid: sowCard } });
    if (s.mats.paillage > 0) {
      const nm = listCells(s, c => !c.mulch && phase(c).stage !== 'graine' && P[c.pid].eau >= 2 && P[c.pid].strate !== 'Couvre-sol').slice(0, s.mats.paillage);
      if (nm.length) T.push({ id: 'mulch', prio: 2, icon: 'leaf', label: 'Pailler ' + nm.length + (nm.length > 1 ? ' plantes' : ' plante'), sub: 'Garde l’eau, nourrit le sol', act: { type: 'mulch', cells: nm } });
    }
    const sk = listCells(s, c => c.sick);
    if (sk.length) T.push({ id: 'heal', prio: 0, icon: 'leaf', label: 'Soigner ' + sk.length + (sk.length > 1 ? ' plantes attaquées' : ' plante attaquée'), sub: 'Limaces ou maladie fongique', act: { type: 'heal', cells: sk } });
    const hn = []; s.grid.forEach((c, i) => { if (honeyReady(s, i)) hn.push(i); });
    if (hn.length) T.push({ id: 'honey', prio: 1, icon: 'basket', label: 'Récolter le miel de ' + (hn.length > 1 ? hn.length + ' ruches' : 'la ruche'), sub: '≈ ' + String(honeyKg(s)).replace('.', ',') + ' kg par ruche', act: { type: 'honey', cells: hn } });
    (s.wilds || []).forEach((v, vi) => { if (!v.done && !v.scared && WILD[v.k] && (WILD[v.k].dmg || (WILD[v.k].eggs && s.poulailler))) T.push({ id: 'scare-' + vi, prio: 1, icon: 'leaf', label: 'Effaroucher le ' + WILD[v.k].n, sub: 'avant qu’il abîme ' + (WILD[v.k].eggs ? 'les œufs' : 'tes plantes'), act: { type: 'scare', idx: vi } }); });
    { const A = actState(s), hr = new Date().getHours(), dusk = hr < 8 || hr >= 18, eve = hr >= 18 || hr < 7, known = FAUNA.some(f => s.fauna && s.fauna[f.id]);
      const phk = photoSujet(s); if (phk && !A.done.photo) T.push({ id: 'act-photo', prio: 1, icon: 'leaf', label: s.wild && phk === s.wild.k ? 'Photographier ' + WILD[phk].art.toLowerCase().replace(/^un /, 'le ').replace(/^une /, 'la ') : 'Photographier : ' + FAUNA.find(f => f.id === phk).n.toLowerCase(), sub: 'Il est dans le jardin aujourd’hui', act: { type: 'act', id: 'photo' } });
      if (dusk && !A.done.affut && (s.maxPlantings || 0) >= 3 && !(s.yali && succession(s) < .55)) T.push({ id: 'act-affut', prio: 2, icon: 'leaf', label: 'Affût à la tombée du jour', sub: 'Reste immobile pour voir un animal discret', act: { type: 'act', id: 'affut' } });
      if (s.trap && s.day > s.trap.day) T.push({ id: 'act-trap', prio: 1, icon: 'leaf', label: 'Relever le piège photo', sub: 'Qui est passé cette nuit ?', act: { type: 'act', id: 'trap' } });
      else if (!s.trap && (s.mats.piege || 0) > 0 && !A.done.trapset) T.push({ id: 'act-trapset', prio: 2, icon: 'leaf', label: 'Poser le piège photo', sub: 'Résultat demain', act: { type: 'act', id: 'trapset' } });
      if (hasFurn(s, 'mangeoire') && !(s.feed > 0) && !A.done.feeder) T.push({ id: 'act-feeder', prio: 2, icon: 'leaf', label: 'Remplir la mangeoire', sub: 'Graines et eau fraîche : les oiseaux reviennent', act: { type: 'act', id: 'feeder' } });
      if (eve && !A.done.ronde && (s.maxPlantings || 0) >= 3) T.push({ id: 'act-ronde', prio: 2, icon: 'leaf', label: 'Ronde du soir avec la lampe', sub: 'Trouve limaces et lucioles dans le noir', act: { type: 'act', id: 'ronde' } });
      if ((s.meadow || []).some(c => c && (c.fl == null ? 1 : c.fl) >= .3) && !A.done.bouquet) T.push({ id: 'act-bouquet', prio: 3, icon: 'leaf', label: 'Cueillir un bouquet', sub: 'Pour la table de la maison', act: { type: 'act', id: 'bouquet' } });
      if (!A.done.tisane && ((s.fleurs || 0) > .015 || s.stock.some(it => it.kg > .02 && P[it.pid] && P[it.pid].strate === 'Couvre-sol'))) T.push({ id: 'act-tisane', prio: 3, icon: 'pot', label: 'Préparer une tisane', sub: 'Fleurs et herbes du jardin', act: { type: 'act', id: 'tisane' } });
      if (!s.yali) { const mst = mgState(s); mgToday(s).forEach(id => { if (mst.done[id] == null) T.push({ id: 'mg-' + id, prio: 2, icon: 'leaf', label: MGN[id], sub: 'Mini-jeu du jour · jusqu’à 8 ginkgos', act: { type: 'mg', id } }); }); }
      { const wet3 = [0, 1, 2, 3].reduce((a, d) => a + (climate(s, s.day - d).rain || 0), 0); if (m >= 8 && m <= 10 && wet3 >= 3 && !A.done.champignons && s.forestDay !== s.day) T.push({ id: 'act-champignons', prio: 2, icon: 'basket', label: 'Cueillir des champignons en forêt', sub: 'Automne humide : cèpes, girolles… ne cueille que ceux que tu connais', act: { type: 'act', id: 'champignons' } }); }
      if (s.forestDay !== s.day && !A.done.sauvages && WILDF.some(w => w.m.includes(m))) T.push({ id: 'act-sauvages', prio: 2, icon: 'basket', label: 'Cueillir des plantes sauvages en forêt', sub: 'De saison : ' + WILDF.filter(w => w.m.includes(m)).slice(0, 4).map(w => w.n).join(', ') + '… Ne cueille que ce que tu connais.', act: { type: 'act', id: 'sauvages' } });
      if (m >= 9 || m <= 3) {
        if (!A.done.bois && s.forestDay !== s.day && (s.wood || 0) < 30 && s.grid.some(c => c && !c.treille && WOODY.includes(P[c.pid].strate))) T.push({ id: 'act-bois', prio: 2, icon: 'leaf', label: 'Ramasser le bois mort', sub: '+2 paillage, +3 bûches pour la cheminée', act: { type: 'act', id: 'bois' } });
        if (!A.done.glanage && s.forestDay !== s.day && s.grid.some(c => c && !c.treille && P[c.pid].kg > 0 && WOODY.includes(P[c.pid].strate))) T.push({ id: 'act-glanage', prio: 2, icon: 'basket', label: 'Glaner dans le verger', sub: 'Hiver : fruits tardifs, cynorrhodons, noix', act: { type: 'act', id: 'glanage' } });
      }
      if (!A.done.detente) T.push({ id: 'act-detente', prio: 3, icon: 'leaf', label: 'Prendre un moment au jardin', sub: 'Respirer, regarder, écouter', act: { type: 'act', id: 'detente' } });
    }
    const fl = []; for (let k = 0; k < LAWN_N; k++) if (mReady(s, k)) fl.push(k);
    if (fl.length && !(s.yali && succession(s) < .3)) T.push({ id: 'fleurs', prio: 2, icon: 'basket', label: 'Cueillir les fleurs de la prairie', sub: 'pour les plats et les tisanes · la prairie s’éclaircit', act: { type: 'fleurs', cells: fl } });
    const lr = []; for (let k = 0; k < LAWN_N; k++) if (lawnReady(s, k)) lr.push(k);
    if (lr.length) T.push({ id: 'lawn', prio: 2, icon: 'leaf', label: 'Tondre ' + lr.length + (lr.length > 1 ? ' zones d’herbe' : ' zone d’herbe'), sub: '+' + lr.length * LAWN_MULCH + ' paillage', act: { type: 'lawn', cells: lr } });
    const tr = []; for (let k = 0; k < TREE_N; k++) if (treeReady(s, k)) tr.push(k);
    if (tr.length) T.push({ id: 'trogne', prio: 1, icon: 'leaf', label: 'Couper ' + tr.length + (tr.length > 1 ? ' trognes' : ' trogne'), sub: 'Paillage, bûches pour la cheminée, croissance accélérée', act: { type: 'trogne', cells: tr } });
    const pr = listCells(s, c => needsPrune(s, c));
    if (pr.length) T.push({ id: 'prune', prio: 2, icon: 'leaf', label: 'Tailler ' + pr.length + (pr.length > 1 ? ' arbres et arbustes' : ' arbre ou arbuste'), sub: 'Hiver : +10 % de fruits à la saison', act: { type: 'prune', cells: pr } });
    const mw = listCells(s, (c, i) => mowReady(s, c));
    if (mw.length) T.push({ id: 'mow', prio: 2, icon: 'leaf', label: 'Faucher la consoude', sub: '+2 paillage par pied', act: { type: 'mow', cells: mw } });
    if (s.learnedDay < s.day) T.push({ id: 'learn', prio: 2, icon: 'book', label: 'Savoir du jour', sub: 'Une plante, une association', act: { type: 'learn' } });
    if (s.yali) {
      const ps = puitsCheck(s);
      if (!s.ginkgoGift && (s.boosters || 0) > 0) ginkgoGift(s);
      if (s.ginkgoSeed > 0 && !s.ginkgo) T.push({ id: 'gink-sow', prio: 0, icon: 'leaf', label: 'Semer le noyau de ginkgo', sub: 'Le noyau fondateur : l’arbre de la monnaie de la Communauté', act: { type: 'gink-sow' } });
      { const gs = ginkgoStock(s); if (gs >= 2) T.push({ id: 'gink-harvest', prio: 1, icon: 'basket', label: 'Récolter ' + gs + ' noyaux de ginkgo', sub: 'La monnaie du Comptoir', act: { type: 'gink-harvest' } }); }
      bitCheck(s); if (s.bitume && !s.bitT) { const k = s.bitume.indexOf(0); if (k >= 0) T.push({ id: 'bitume', prio: 1, icon: 'leaf', label: 'Débitumer le vieux parking (' + (k + 1) + '/' + s.bitume.length + ')', sub: 'Une journée de travail : casser le bitume pour rendre la terre à la vie', act: { type: 'bitume', k } }); }
      if (ps === 'ruine') T.push({ id: 'puits', prio: 0, icon: 'drop', label: 'Réhabiliter le puits', sub: 'Un vieux puits abandonné : une journée de travail, puis il se remplit de nouveau', act: { type: 'puits' } });
      const nl = litterLeft(s); if (nl > 0) T.push({ id: 'dechets', prio: 1, icon: 'basket', label: 'Ramasser les déchets du terrain (' + nl + ')', sub: 'Bouteilles, sacs, bidons en plastique : à recycler en pots', act: { type: 'dechets' } });
      if ((s.dechets || 0) >= 2) T.push({ id: 'recycle', prio: 1, icon: 'pot', label: 'Transformer les déchets en pots', sub: '2 déchets = 1 godet pour semer', act: { type: 'recycle' } });
      if (!s.noyauOffert && succession(s) >= .3 && seedNoyau(s) == null) { const np = P.find(p => p.strate === 'Arbre' && seedKind(p) === 'noyau'); if (np) { addSeed(s, np.id, 1, 'foret'); s.noyauOffert = true; log(s, 'good', 'En retournant la terre au nord, tu trouves un noyau d’arbre : de quoi tenter une première trogne.'); } }
      { const si = sendInfo(s); if (si.can && (si.pick.length >= 6 || !s.sent && si.pick.length >= SEND_MIN)) T.push({ id: 'send', prio: 2, icon: 'pack', label: 'Transmettre un colis de graines', sub: si.pick.length + ' sachets en surplus : l’oiseau messager peut les porter à une autre communauté', act: { type: 'send' } }); }
      const fr = s.trees.map((t, k) => treeSown(s, k) ? -1 : k).filter(k => k >= 0);
      if (fr.length && seedNoyau(s) != null && succession(s) >= .3) T.push({ id: 'trogne-sow', prio: 2, icon: 'leaf', label: 'Semer un noyau d’arbre trogne', sub: 'Au nord du terrain : il faudra patienter avant de le tailler', act: { type: 'trogne-sow', cells: [fr[0]] } });
    }
    if (s.arcV) { const lv = arcLevel(s), need = id => /^(dechets|recycle|puits|bitume)/.test(id) ? 2 : /^(trogne|lawn|fleurs|mg-|prune|mow)/.test(id) || /^act-(sauvages|champignons|bois|glanage)/.test(id) ? 3 : /^act-(?!detente)/.test(id) ? 4 : id === 'send' ? 5 : 0; for (let k = T.length - 1; k >= 0; k--) if (need(T[k].id) > lv) T.splice(k, 1); }
    T.sort((a, b) => a.prio - b.prio);
    const all = T.slice(), hidden = Math.max(0, T.length - 12); T.length = Math.min(T.length, 12);
    return { tasks: T, all, hidden, caughtUp: !T.some(t => t.prio <= 1) };
  }
  function runTask(s, t) {
    const a = t.act;
    if (a.type === 'water') return { r: waterCells(s, a.cells) };
    if (a.type === 'harvest') { let kg = 0; a.cells.forEach(i => { const h = harvest(s, i); if (h.ok) kg += h.kg; }); return { r: { kg } }; }
    if (a.type === 'mulch') { let n = 0; a.cells.forEach(i => { if (mulch(s, i)) n++; }); return { r: { n } }; }
    if (a.type === 'heal') { let n = 0; a.cells.forEach(i => { if (heal(s, i)) n++; }); return { r: { n } }; }
    if (a.type === 'scare') { const r0 = scareWild(s, a.idx); return { r: { k: r0.k } }; }
    if (a.type === 'fleurs') { let kg = 0; a.cells.forEach(i => { const h = harvestMeadow(s, i); if (h.ok) kg += h.kg; }); return { r: { kg: r2(kg) } }; }
    if (a.type === 'honey') { let kg = 0; a.cells.forEach(i => { const h = harvestHoney(s, i); if (h.ok) kg += h.kg; }); return { r: { kg: r2(kg) } }; }
    if (a.type === 'lawn') { let n = 0; a.cells.forEach(k => { if (mowLawn(s, k)) n++; }); return { r: { n } }; }
    if (a.type === 'send') return { r: sendParcel(s) };
    if (a.type === 'gink-sow') return { r: { ok: sowGinkgo(s) } };
    if (a.type === 'gink-harvest') return { r: { n: harvestGinkgo(s) } };
    if (a.type === 'puits') return { r: { ok: puitsStart(s) } };
    if (a.type === 'bitume') return { r: { ok: bitStart(s, a.k) } };
    if (a.type === 'dechets') return { r: { n: takeAllLitter(s) } };
    if (a.type === 'recycle') return { r: { n: recycleLitter(s) } };
    if (a.type === 'trogne-sow') return { r: { ok: sowTrogne(s, a.cells[0]) } };
    if (a.type === 'trogne') { let n = 0; a.cells.forEach(k => { if (cutTrogne(s, k)) n++; }); return { r: { n } }; }
    if (a.type === 'prune') { let n = 0; a.cells.forEach(i => { if (prune(s, i)) n++; }); return { r: { n } }; }
    if (a.type === 'mow') { let n = 0; a.cells.forEach(i => { if (mow(s, i)) n++; }); return { r: { n } }; }
    return { r: null };
  }

  /* reçoit la météo réelle du jour : la pluie en plus arrose le jardin et remplit la cuve tout de suite */
  function setRealWx(s, R) {
    if (!s || !R || METEO_LIEU[s.lieu]) return null; const before = climate(s, s.day); s.realWx = { day: s.day, mm: Math.max(0, +R.mm || 0), storm: !!R.storm, snow: !!R.snow }; const w = climate(s, s.day); s.w = w;
    const extra = Math.max(0, (w.rain || 0) - (before.rain || 0));
    if (extra > 0) { s.tank = Math.min(s.tankMax, s.tank + extra * 10 * (1 + .3 * (s.cuves || 0))); s.grid.forEach(c => { if (c && !c.treille) c.water = Math.min(100, (c.water || 0) + extra * 4); }); }
    return { w, extra };
  }
  // ----- jour suivant -----
  function autoWater(s) { for (let i = 0; i < NCELL; i++) { const c = s.grid[i]; if (c && !c.treille && c.water < 30) { const cost = waterCost(c, s, i); if (s.tank >= cost) { s.tank -= cost; c.water = 90; } } } }
  function nextDay(s, assist) {
    useCalendar(s);
    const ev = []; if (s.pq && s.pq.length) flushPlantQueue(s);
    if (assist) autoWater(s);
    if (s.arcV) conseilWork(s, ev);
    const w0 = s.w || {}; s.day++; puitsCheck(s); bitCheck(s); const w = climate(s, s.day), m = dateOf(s.day).m, tm = (w.tmin + w.tmax) / 2; s.w = w;
    growGrass(s); chargeSolar(s); grazeLawn(s, ev);
    s.tank = Math.min(s.tankMax, s.tank + w.rain * 10 * (1 + .3 * (s.cuves || 0)));
    if (s.yali) { const sc = succession(s); s.tankMax = Math.max(s.tankMax, 300 + Math.round(300 * sc)); const sf = (w.ev === 'secheresse' || w.ev === 'canicule') ? .2 : (m >= 5 && m <= 7) ? .45 : 1; s.tank = Math.min(s.tankMax, s.tank + (s.puitsOk ? Math.round((10 + 50 * sc) * sf) : 0)); } // la petite source grossit avec la vie du jardin
    { const rg = (m >= 2 && m <= 7 ? .016 : m >= 8 && m <= 10 ? .006 : .002) * (skillLevel(s, 'herboristerie') >= 2 ? 1.5 : 1); (s.meadow || []).forEach(c => { if (c && c.fl != null && c.fl < 1) c.fl = r2(Math.min(1, c.fl + rg)); }); }
    if (w.manteau && !w0.manteau) ev.push({ t: 'good', text: 'La neige couvre le jardin. Dessous, les petites plantes sont à l’abri du grand froid.' });
    if (w.fonte) { s.tank = Math.min(s.tankMax, s.tank + 40); if (!w0.fonte) ev.push({ t: 'good', text: 'La neige fond : elle arrose le sol et remplit ta réserve d’eau.' }); }
    if (w.tmin < 0 && (!w.nord || w.ev === 'gel')) ev.push({ t: 'warn', text: 'Gelée cette nuit (' + String(w.tmin).replace('.', ',') + ' °C).' });
    if (w.ev) { s.wxCount = s.wxCount || {}; s.wxCount[w.ev] = (s.wxCount[w.ev] || 0) + 1; const WT = { canicule: 'Canicule : ' + String(w.tmax).replace('.', ',') + ' °C, le sol sèche vite.', secheresse: 'Période sèche : pas de pluie, pense à arroser et à pailler.', tempete: 'Tempête de vent cette nuit.', orage: w.hail ? 'Orage de grêle !' : 'Orage : la cuve se remplit.', neige: 'Il a neigé cette nuit (' + String(w.tmin).replace('.', ',') + ' °C) : la neige protège le sol du gel mais alourdit les branches des arbustes et des arbres.', vent: 'Gros coup de vent : le mobilier léger et les plantes hautes sont exposés.', froid: 'Vague de froid : ' + String(w.tmin).replace('.', ',') + ' °C la nuit. Paille tes plantes fragiles.' }; if (WT[w.ev]) ev.push({ t: 'warn', text: WT[w.ev] }); }
    if (w.brume && s.grid.some(c => c && !c.treille)) ev.push({ t: 'good', text: 'La brume de mer a mouillé tes plantes ce matin.' });
    let wxHit = 0;
    for (let i = 0; i < NCELL; i++) {
      const c = s.grid[i]; if (!c || c.treille) continue;
      if ((c.oyaUntil || -1) >= s.day) c.water = Math.max(c.water, 80);
      if (c.mulch) { if (c.mulchDay == null) c.mulchDay = s.day; else if (s.day - c.mulchDay > 80) { c.mulch = false; c.mulchDay = null; ev.push({ t: 'warn', text: 'Le paillage de ' + P[c.pid].name.toLowerCase() + ' est décomposé : il nourrit le sol, remets-en pour garder l’eau.' }); } }
      const h0 = c.health, p = P[c.pid], sy = synergy(s, i), gdw = guildOf(s, i), gdok0 = !!gdw && ['jeune', 'mature'].includes(phase(s.grid[gdw.c]).stage), gdok = !!c.noyau || (gdok0 && !s.yali), gdpk = gdok0 && !!s.yali && !c.noyau, wasStage = c.stage, wasReady = c.ready;
      const fx = spotFx(s, i);
      const wat0 = c.water; c.water = clamp(c.water - EVAP[m] * NEEDF[p.eau] * fx.ev * (c.mulch ? .35 : 1) * (gdw ? (gdw.auto ? .65 : .75) : 1) * sy.evap * (w.ev === 'canicule' ? (shadeOf(s, i, p) ? 1.25 : 1.7) : w.ev === 'secheresse' ? 1.2 : w.tmax > 25 ? 1.15 : 1) + w.rain * 5, 0, 100);
      if (w.manteau) c.water = Math.max(c.water, wat0, 45); else if (w.fonte) c.water = Math.min(100, c.water + 18); // sous la neige, rien ne s'évapore ; puis la fonte arrose
      if (c.noyau) c.water = 100;
      if (w.brume) c.water = Math.min(100, c.water + 12); // la brume de mer se dépose sur les feuilles
      if (s.grace) c.water = Math.max(c.water, 45);
      if (c.water < 20) c.stress++; else c.stress = Math.max(0, c.stress - 2);
      if (c.stress > 7) { if (c.stress >= 44) c.health -= 3; else c.health = Math.max(1, c.health - 1.2); }
      else if (c.stress === 0) c.health = Math.min(100, c.health + 1.5);
      const ph0 = phase(c).stage;
      const rs = (w.ev || w.tmin < 3) ? Math.max(-.4, Math.min(s.succV === 2 ? .6 : .92, resistance(s, i).pct / 100 * (s.succV === 2 ? .7 : 1) + fx.r + (voie(s, 'semeurs') ? .1 : 0))) : 0;
      const gelEff = p.gel - (gsNear(s, i) ? 9 : neigh(i, s).some(j => s.grid[j] && s.grid[j].furn === 'serre') ? 4 : 0) - rs * 4 - (neigh(i, s).some(j => { const q = s.grid[j]; return q && !q.treille && P[q.pid].strate === 'Arbre' && phase(q).stage !== 'graine' && phase(q).stage !== 'pousse'; }) ? 2 : 0) - (gdw ? (gdw.auto ? 3 : 1.5) : 0) - fx.gel;
      const tg = w.manteau && (p.strate !== 'Arbre' && p.strate !== 'Grimpante' || ph0 === 'pousse' || ph0 === 'jeune') ? Math.max(w.tmin, -5) : w.tmin; // la neige isole les petites plantes et les jeunes arbres
      if (tg < gelEff - (gdpk ? 2 : 0) && ph0 !== 'graine' && !gdok) {
        if (p.gel >= -3 && p.kind !== 'vivace') { if (gelEff - tg <= 1.5 && c.health > 45) c.health -= 45; else c.health = 0; } else c.health -= p.gel >= -3 ? 30 : 15;
      }
      if (w.ev && c.g >= 0 && !gdok) {
        let dmg = 0, tallN = neigh(i, s).filter(j => s.grid[j] && !s.grid[j].treille && P[s.grid[j].pid].strate === 'Arbre').length;
        if (w.ev === 'canicule' && s.succV === 2 && c.water >= 10 && c.water < 40 && !c.mulch && p.strate !== 'Arbre' && !shadeOf(s, i, p)) dmg = 14 * (1 - rs);
        else if (w.ev === 'canicule' && c.water < 10) dmg = (p.strate === 'Arbre' ? 1.5 : 7) * (1 - rs) * (shadeOf(s, i, p) ? .6 : 1);
        else if (w.ev === 'secheresse' && s.succV === 2 && c.water >= 5 && c.water < 25 && !c.mulch) dmg = (p.strate === 'Arbre' ? 1.5 : 6) * (1 - rs);
        else if (w.ev === 'secheresse' && c.water < 5) dmg = (p.strate === 'Arbre' ? .8 : 3) * (1 - rs);
        else if (w.ev === 'tempete' && (p.strate === 'Arbre' || p.strate === 'Arbuste' || p.strate === 'Grimpante')) { dmg = (p.strate === 'Arbre' ? 10 : p.strate === 'Grimpante' ? 22 : 12) * (1 - rs) * (tallN >= 2 ? .4 : tallN === 1 ? .7 : 1); if (c.supp) dmg *= .6; }
        else if (w.ev === 'neige' && WOODY_S.includes(p.strate)) { dmg = (p.strate === 'Arbre' ? 5 : p.strate === 'Grimpante' ? 14 : 9) * (1 - rs) * (tallN >= 2 ? .5 : tallN === 1 ? .8 : 1) * (c.supp ? .6 : 1) * (neigh(i, s).some(j => s.grid[j] && s.grid[j].furn === 'serre') ? .3 : 1); }
        else if (w.ev === 'vent' && WOODY_S.includes(p.strate)) { dmg = (p.strate === 'Arbre' ? 4 : p.strate === 'Grimpante' ? 12 : 6) * (1 - rs) * (tallN >= 2 ? .4 : tallN === 1 ? .7 : 1) * (c.supp ? .6 : 1); }
        else if (w.ev === 'orage' && w.hail && !neigh(i, s).some(j => s.grid[j] && s.grid[j].furn === 'serre')) { if (p.strate === 'Herbacée' || p.strate === 'Racine' || p.strate === 'Couvre-sol') dmg = 30 * (1 - rs) * (tallN ? .7 : 1); else if (p.strate === 'Arbuste') dmg = 8 * (1 - rs); }
        else if (w.ev === 'gel' && w.nord && p.strate !== 'Arbre' && !c.mulch && !shadeOf(s, i, p)) dmg = 16 * (1 - rs); // Komi : gelée d'été sur des pousses en pleine croissance
        if (s.succV === 2 && (w.ev === 'tempete' || w.ev === 'orage' || w.ev === 'vent')) dmg *= 3; // parties peuples : tempêtes et grêle frappent fort
        if (gdpk) dmg *= .6; // parties peuples : la guilde amortit les intempéries sans les annuler
        if (dmg > 0.5) { c.health = Math.max(0, c.health - dmg); wxHit++; }
        if (s.succV === 2 && !s.grace && c.health > 0) { // parties peuples : les intempéries peuvent emporter une plante ; guilde, tuteur, paillage, ombre et arrosage réduisent le risque
          const wood = WOODY_S.includes(p.strate), low = !wood, sh = shadeOf(s, i, p), rsp = Math.max(0, rs); let pk = 0;
          if (w.ev === 'tempete' && wood) pk = .15 * (1 - rsp) * (tallN >= 2 ? .5 : 1) * (gdpk ? .6 : 1) * (c.supp ? .6 : 1) * (c.stage === 'mature' ? .5 : 1);
          else if (w.ev === 'orage' && w.hail && low) pk = .08 * (1 - rsp) * (tallN ? .6 : 1);
          else if (w.ev === 'canicule' && low && !c.mulch && c.water < 25 && !sh) pk = .14 * (1 - rsp);
          else if (w.ev === 'secheresse' && low && !c.mulch && c.water < 12) pk = .08 * (1 - rsp);
          else if ((w.ev === 'gel' || (w.tmin != null && w.tmin <= -2)) && p.gel >= -3 && !c.mulch && c.stage !== 'mature' && !neigh(i, s).some(j => s.grid[j] && (s.grid[j].furn === 'serre' || s.grid[j].furn === 'grandeserre'))) pk = .08 * (1 - rsp); /* le gel : jeunes plantes frileuses sans paillage ni serre */
          if ((w.ev === 'canicule' || w.ev === 'secheresse') && voie(s, 'myceliens', 10)) pk *= .5; if ((w.ev === 'tempete' || w.ev === 'orage') && voie(s, 'veilleurs', 10)) pk *= .7;
          if (pk > 0 && mulberry(s.day * 7331 + i * 131 + 17)() < pk) { c.health = 0; wxHit++; }
        }
      }
      if (c.sick) { c.health = Math.max(1, c.health - (c.sick.k === 'limaces' ? 2.2 : 1.6)); if (s.day - c.sick.day >= 8) { c.health = Math.max(1, c.health - 12); c.sick = null; ev.push({ t: 'warn', text: p.name + ' a beaucoup souffert faute de soin.' }); } }
      if (s.grace && c.health < h0) c.health = s.succV === 2 && w.ev ? Math.max(Math.min(h0, 15), h0 - (h0 - c.health) * .5) : h0; // parties peuples : pendant l’absence, les intempéries affaiblissent (moitié des dégâts) sans tuer
      if (c.health <= 0) { ev.push({ t: 'bad', text: p.name + (tg < gelEff ? ' n’a pas résisté au gel.' : w.ev === 'tempete' ? ' a été brisé par la tempête.' : w.ev === 'neige' ? ' a cassé sous le poids de la neige.' : w.ev === 'vent' ? ' a été arraché par le vent.' : w.ev === 'orage' ? ' a été haché par la grêle.' : w.ev === 'canicule' ? ' n’a pas supporté la canicule.' : ' est mort de soif.') }); s.grid[i] = c.supp ? { treille: true, furn: c.supp } : null; continue; }
      let f = 1;
      if (c.g < p.germ) f = (tm < 5 && p.gel >= -5) ? .3 : 1;
      else if (c.g < maturity(p)) { f = (SEASONF_LIEU[s.lieu] || SEASONF)[m]; f = f + (1 - f) * (1 - Math.min(1, p.croiss / 120)); if (p.gel <= -8 && p.croiss <= 130 && ['Herbacée', 'Racine'].includes(p.strate)) f = Math.max(f, .6); if (tm < 8 && p.gel >= 0 && !gsNear(s, i)) f *= .3; }
      else f = 1;
      const sf = c.stress > 7 ? .3 : c.stress > 0 ? .5 : 1;
      c.g += f * (c.noyau ? .6 : 1) * clamp(1 + (c.noyau ? Math.max(0, sy.growth) : sy.growth), .3, 1.5) * (.7 + s.soil / 100 * .6) * sf * (s.day <= c.compostUntil ? 1.2 : 1) * ((c.ortieUntil || -1) >= s.day ? 1.2 : 1) * ((c.mycoUntil || -1) >= s.day ? 1.25 : 1) * (s.day <= s.boostUntil ? 1.6 : 1) * (c.sick ? .5 : 1) * (hasAdv(s, 'botaniste') ? 1.1 : 1) * fx.g * rhythmMul(p) * (RHYTHM && c.care === s.day - 1 ? 1.25 : 1);
      const st = phase(c).stage; c.stage = st; c.ready = ready(s, c);
      if (st === 'mature' && wasStage !== 'mature' && wasStage !== undefined) ev.push({ t: 'good', text: p.name + ' est arrivé à maturité.' });
      if (c.ready && !wasReady) { c.readyDay = s.day; ev.push({ t: 'good', text: p.name + ' est prêt à récolter.' }); }
    }
    if (w.ev === 'vent' || w.ev === 'tempete') {   // le vent emporte le mobilier léger qui n'est pas abrité par un arbre voisin ; il retourne dans le stock
      const LIGHT = { hamac: 'le hamac', mangeoire: 'la mangeoire', banc: 'le banc' }, lost = [];
      for (let i = 0; i < NCELL; i++) { const c = s.grid[i]; if (!c || !c.treille || !LIGHT[c.furn]) continue; if (neigh(i, s).some(j => { const q = s.grid[j]; return q && !q.treille && P[q.pid] && P[q.pid].strate === 'Arbre' && phase(q).stage !== 'graine' && phase(q).stage !== 'pousse'; })) continue; if (xr(s.day, 30 + i) < (w.ev === 'tempete' ? .6 : .35)) { s.mats[c.furn] = (s.mats[c.furn] || 0) + 1; lost.push(LIGHT[c.furn]); s.grid[i] = null; } }
      if (lost.length) ev.push({ t: 'bad', text: 'Le vent a emporté ' + lost.join(', ') + ' : retrouvé' + (lost.length > 1 ? 's' : '') + ' dans ton stock, à reposer. Un grand arbre à côté les met à l’abri.' });
    }
    if (wxHit && w.ev !== 'canicule' && w.ev !== 'secheresse' && w.ev !== 'froid') ev.push({ t: 'bad', text: (w.ev === 'tempete' ? 'Tempête' : w.ev === 'neige' ? 'Neige' : w.ev === 'vent' ? 'Vent' : w.ev === 'gel' ? 'Gelée' : 'Grêle') + ' : ' + wxHit + ' plante' + (wxHit > 1 ? 's' : '') + ' abîmée' + (wxHit > 1 ? 's' : '') + '. Les guildes et les grands arbres protègent mieux.' });
    if (s.cellar && !s.grace) s.cellar = s.cellar.filter(x => !(x.k === 'dessert' && s.day - x.day > 5));
    s.stock = s.stock.filter(it => { const p = P[it.pid]; if (!s.grace && s.day - it.day > (it.keep ? (it.keep === 'sec' ? 400 : 300) : Math.max(1, p.cons * (hasAdv(s, 'autonome') ? 1.5 : 1)))) { ev.push({ t: 'warn', text: it.kg.toFixed(2).replace('.', ',') + ' kg de ' + p.name.toLowerCase() + ' perdus (trop vieux).' }); return false; } return true; });
    { const sea = Math.floor((m % 12) / 3); if (s.lastSea == null) s.lastSea = sea; else if (s.lastSea !== sea) { s.lastSea = sea; gainXp(s, 350); ev.push({ t: 'good', text: 'Une nouvelle saison s’installe : ton jardin a bien vécu, de l’expérience en plus.' }); } }
    if (!s.grace) pests(s, w, m, ev);
    if ((s.feed || 0) > 0) { s.feed--; if (hasFurn(s, 'mangeoire') && s.feed >= 0) { s.fauna = s.fauna || {}; } }
    { const cold = m >= 10 || m <= 2; if (!s.grace) { if (cold) { if ((s.wood || 0) >= .5) { s.wood = r2(s.wood - .5); s.fire = true; (s.family || []).forEach(f => { f.joy = Math.min(100, f.joy + 1); }); if (s.wood < 3 && s.wood >= .5) ev.push({ t: 'warn', text: 'Plus que ' + String(s.wood).replace('.', ',') + ' bûches : coupe une trogne ou ramasse du bois mort.' }); } else { s.wood = 0; s.fire = false; (s.family || []).forEach(f => { f.joy = Math.max(0, f.joy - 3); }); ev.push({ t: 'warn', text: 'La cheminée est éteinte : la maison est froide. Coupe une trogne ou ramasse du bois mort.' }); } } else s.fire = false; } }
    wildResolve(s, ev); if (!s.grace) wildVisit(s, ev, false);
    const macV = s.yali && age(s) >= 14 ? (() => { const ms = macroStats(s); return (['p', 'l', 'g'].filter(k => ms[k].pct >= 50).length - 2) * 6; })() : 0; // parties peuples : repas variés = peuples plus contents (−12 à +6)
    const hm = harmony(s);   // le contentement de la famille suit l'harmonie du jardin (jusqu'à +12)
    for (const f of (s.family || [])) { if (s.grace) break; const rec = f.hist.filter(x => s.day - x.day < 3).reduce((a, b) => a + b.kcal, 0) / 3, ratio = rec / (f.need * gshare(s)); const tgt = clamp((ratio <= 0 ? 12 : clamp(18 + ratio * 70, 12, 100)) + (hamacOk(s) ? 10 : 0) + pathJoy(s) + calmBonus(s) + (hm.started ? hm.score * .12 : 0) + macV + (s.arcV && f.trad ? conseilJoy(s, f.trad) : 0), 12, 100); f.joy = clamp(f.joy + (tgt - f.joy) * .12 - (ratio < .25 ? (age(s) < 120 ? 1 : 3) : 0), age(s) < 45 ? 35 : age(s) < 120 ? 14 : 0, 100); }
    { const hungry = (s.family || []).filter(f => f.joy < 25); if (hungry.length && s.day % 3 === 0) ev.push({ t: 'warn', text: hungry.map(f => f.n).join(', ') + (hungry.length > 1 || s.yali ? ' ont faim' : ' a faim') + ' : cuisine avec ta récolte.' }); }
    { s.waste = (s.waste || 0) + s.grid.filter(c => c && c.furn === 'mare' && c.ducks).length * .25; if (s.poulailler) { const hm = dateOf(s.day).m, per = (hm >= 3 && hm <= 8) ? .75 : (hm === 2 || hm === 9) ? .5 : .2, ate = Math.min(s.waste, .3), fed = ate >= .25 ? 1 : .5, lay = (s.poules || 3) * per * fed; s.waste = r2(s.waste - ate + (s.poules || 3) * .12); const before = s.eggs || 0; s.eggs = Math.min(EGG_CAP, r2(before + lay)); const got = s.eggs - before; s.eggsMade = r2((s.eggsMade || 0) + got); if (got > 0) (s.prod = s.prod || []).push({ day: s.day, kcal: Math.round(got * EGG_KCAL) }); }
    const take = Math.min(s.waste, COMPOST_RATE); s.waste = r2(s.waste - take); s.compostPts = (s.compostPts || 0) + take; while (s.compostPts >= COMPOST_KG) { s.compostPts -= COMPOST_KG; s.mats.compost = (s.mats.compost || 0) + 1; s.compostMade = (s.compostMade || 0) + 1; } }
    const st = stats(s); s.soil += (st.soilTarget - s.soil) * .02; faunaCheck(s, st, ev); s.soil = Math.min(s.soil, 70 + 25 * clamp(age(s) / 730, 0, 1));
    if (s.day % 30 === 0) { s.eaten = s.eaten.filter(e => s.day - e.day <= 60); s.prod = (s.prod || []).filter(e => s.day - e.day <= 56); }
    ev.forEach(e => log(s, e.t, e.text));
    return ev;
  }
  // absence du joueur : au-delà de 3 jours sans soins, le jardin dépérit peu à peu
  function neglect(s, k) {
    return 0; // plus de pénalité d’absence : le joueur reprend là où il en était
    if (k <= 3) return 0; const base = 3 + 1.6 * (k - 3); let hit = 0;
    s.grid.forEach((c, i) => { if (!c || c.treille || c.noyau || c.furn) return; const fx = spotFx(s, i), m = Math.max(.3, Math.min(1.45, 1 - fx.r)) * (c.mulch ? .8 : 1); c.health = Math.max(0, c.health - base * m); c.stress = Math.min(100, (c.stress || 0) + 6); hit++; });
    return hit;
  }
  function skip(s, n) {
    const all = []; for (let k = 0; k < n; k++) all.push(...nextDay(s, true));
    return all;
  }

  // ----- scores du jardin (classement) : biodiversité, récolte, esthétique, chacun sur 100 -----
  const SC_KCAL = 56000; // kcal produites sur 28 jours (deux saisons) pour 100 points
  /* ---------- score d'harmonie de la parcelle : équilibre comestible / guildes / mare / ruche / canards / beauté. 100 % = famille contente. ---------- */
  const HARM_T = { guildes: [1, 2, 2, 3, 4], mare: [1, 1, 1, 1, 2], canards: [0, 0, 1, 1, 2], ruche: [0, 1, 1, 1, 2] };
  const HARM_W = { comestible: 30, guildes: 20, mare: 12, ruche: 12, canards: 11, esthetique: 15 };
  function harmony(s) {
    const z = s.size || 0, cells = s.grid.filter(Boolean), d = ownDims(s);
    let occ = 0; for (let i = 0; i < s.grid.length; i++) if (s.grid[i] && isActive(s, i)) occ++;
    const started = occ / (d[0] * d[1]) >= .01;
    const nMare = cells.filter(c => c.furn === 'mare').length, nRuche = cells.filter(c => c.furn === 'ruche').length, nDuck = cells.filter(c => c.ducks).length, nGuild = (s.spots || []).filter(o => o.t === 'guild' && o.cells.some(j => s.grid[j])).length;
    const sc = scores(s), r = (n, t) => t ? Math.min(1, n / t) : 1;
    const parts = { comestible: Math.min(1, sc.rec / 100), guildes: r(nGuild, HARM_T.guildes[z]), mare: r(nMare, HARM_T.mare[z]), ruche: r(nRuche, HARM_T.ruche[z]), canards: r(nDuck, HARM_T.canards[z]), esthetique: Math.min(1, sc.esth / 100) };
    let score = 0; for (const k in HARM_W) score += HARM_W[k] * parts[k];
    const TIP = { comestible: 'Plantez davantage de légumes et de fruits : on aimerait plus à manger.', guildes: 'On aimerait plus de guildes (' + nGuild + ' sur ' + HARM_T.guildes[z] + ') : des arbres entourés de leurs alliées.', mare: 'Une mare ferait du bien : de l’eau, des grenouilles, des libellules.', ruche: 'Une ruche donnerait du miel et de meilleures récoltes.', canards: 'Des canards coureurs indiens mangeraient les limaces.', esthetique: 'Rendez la parcelle plus jolie : fleurs, mobilier, strates variées.' };
    const tips = started ? Object.keys(HARM_W).filter(k => parts[k] < 1).sort((a, b) => (1 - parts[b]) * HARM_W[b] - (1 - parts[a]) * HARM_W[a]).map(k => ({ k, text: TIP[k], gain: Math.round((1 - parts[k]) * HARM_W[k]) })) : [];
    const pc = started ? Math.round(score) : 0;
    return { started, score: pc, parts, tips, happy: started && pc >= 100 };
  }
  function scores(s) {
    const st = stats(s), f = s.grid.filter(Boolean), pl = f.filter(c => !c.treille && P[c.pid]);
    const nF = Object.keys(s.fauna || {}).length;
    const bio = clamp(st.biodiv * .7 + nF / FAUNA.length * 100 * .3, 0, 100);
    const kcal30 = (s.prod || []).filter(e => s.day - e.day <= 28).reduce((a, e) => a + e.kcal, 0);
    const rec = clamp(kcal30 / SC_KCAL * 100, 0, 100);
    const fl = new Set(pl.filter(c => P[c.pid].tags.includes('mellifere')).map(c => c.pid)).size, colr = new Set(pl.map(c => P[c.pid].col)).size;
    const furn = new Set(f.filter(c => c.treille && c.furn).map(c => c.furn)).size + pl.filter(c => c.nichoir).length * .5 + Math.min(4, pl.filter(c => c.mulch).length * .25);
    const fam = (s.family || []), joy = fam.length ? fam.reduce((a, m) => a + m.joy, 0) / fam.length : 0;
    const esth = clamp((s.bouquet && s.day - s.bouquet.day < (skillLevel(s, 'herboristerie') >= 3 ? 5 : 3) ? 3 : 0) + joy * .3 + Math.min(1, furn / 14) * 25 + Math.min(1, fl / 25) * 20 + Math.min(1, colr / 20) * 10 + Math.min(1, new Set(pl.map(c => P[c.pid].strate)).size / 5) * 5 + Math.min(1, (s.spots || []).length / 12) * 10, 0, 100);
    const r = v => Math.round(v);
    return { bio: r(bio), rec: r(rec), esth: r(esth), total: r((bio + rec + esth) / 3), kcal30: Math.round(kcal30), parts: { joy: r(joy), furn: Math.round(furn * 10) / 10, fleurs: fl } };
  }
  // ----- indicateurs -----
  function stats(s) {
    const cs = s.grid.map((c, i) => ({ c, i })).filter(o => o.c && !o.c.treille);
    const sp = new Set(cs.map(o => o.c.pid)), strata = new Set(cs.map(o => P[o.c.pid].strate));
    let mell = 0, couvre = 0, azote = 0, mul = 0, pk = 0, pkc = 0, comp = 0;
    cs.forEach(({ c, i }) => {
      const p = P[c.pid];
      if (p.tags.includes('mellifere')) mell++;
      if (p.strate === 'Couvre-sol') couvre++;
      if (p.tags.includes('azote')) azote++;
      if (p.tags.includes('mulch')) comp++;
      if (c.mulch) mul++;
      if (p.kg > 0) { const k = p.kg * (KGM[p.kind] || 1) * (RHYTHM ? .5 : 1) * (1 + synergy(s, i).yield) * (p.kind === 'continue' ? (p.recolte.length / 12) * 2.2 : 1); pk += k; pkc += k * 10 * p.kcal; }
    });
    const mares = s.grid.filter(c => c && c.furn === 'mare').length;
    const ruches = s.grid.filter(c => c && c.furn === 'ruche').length + Math.min(2, s.grid.filter(c => c && c.ducks).length);
    const woody = cs.filter(o => P[o.c.pid].strate === 'Arbre' || P[o.c.pid].strate === 'Arbuste'), woodyMature = woody.filter(o => phase(o.c).stage === 'mature').length, nich = cs.filter(o => o.c.nichoir).length;
    const biodiv = cs.length ? Math.round(clamp(5 + Math.min(sp.size, 80) * .55 + strata.size * 2 + Math.min(mell, 10) * 1.2 + Math.min(2, mares) * 5 + Math.min(2, ruches) * 3 + Math.min(3, nich) * 2 + Math.min(4, s.grid.filter(c => c && (c.furn === 'hotel' || c.furn === 'boismort' || c.furn === 'pierres')).length) * 2.5 + Math.min(3, s.grid.filter(c => c && c.furn === 'prairie').length) * 2.5 + Math.min(4, Array.from({ length: LAWN_N }, (_, k) => (s.meadow && s.meadow[k]) ? 0 : grassOf(s, k)).reduce((x, y) => x + y, 0) * .6) + (woody.length ? woodyMature / woody.length * 12 : 0), 0, 100)) : 0;
    const eaten30 = s.eaten.filter(e => s.day - e.day < 30).reduce((a, b) => a + b.kcal, 0);
    const target = Math.min(clamp(45 + Math.min(20, couvre * 3) + Math.min(10, azote * 2.5) + (cs.length ? mul / cs.length * 10 : 0) + comp * 1.5, 20, 95), 70 + 25 * clamp(age(s) / 730, 0, 1));
    const need = famNeed(s) * gshare(s), prod90 = (s.prod || []).filter(x => s.day - x.day < 90).reduce((a, b) => a + b.kcal, 0), gl = guilds(s);
    const aEat = clamp(eaten30 / (need * 30), 0, 1) * 100, aProd = clamp(prod90 / (need * 90), 0, 1) * 100, aPot = clamp(pkc / (need * 365), 0, 1) * 100, base = aEat * .55 + aProd * .3 + aPot * .15, boost = Math.min(.6, gl.auto * .06 + (gl.n - gl.auto) * .025);
    const autonomy = Math.round(clamp(base * (1 + boost), 0, 100) * 10) / 10;
    return { autonomy, aParts: { eat: Math.round(aEat), prod: Math.round(aProd), pot: Math.round(aPot), base: Math.round(base), boost: Math.round(boost * 100) }, guildsN: gl.n, guildsAuto: gl.auto, biodiv, soil: Math.round(s.soil), soilTarget: target,
      species: sp.size, plants: cs.length, potKg: Math.round(pk * 10) / 10, potCover: Math.round(clamp(pkc / (famNeed(s) * 365) * 100, 0, 100)), eaten30: Math.round(eaten30) };
  }

  // ----- jardin mature (démo) -----
  function demo() {
    const s = fixSave(blank()); s.demo = true; s.tuto = { done: true }; s.feves = 80; s.day = dayOfVDate(2027, 6, 12); s.w = weather(s.day);
    const L = [
      [0,0,'Thym'],[1,0,'Cerisier'],[2,0,'Sauge'],[3,0,'Bourrache'],[4,0,'Pommier'],[5,0,'Ciboulette'],[6,0,'Souci'],[7,0,'Prunier'],
      [0,1,'Trèfle blanc'],[1,1,'Groseillier'],[2,1,'Trèfle blanc'],[3,1,'Persil'],[4,1,'Fraisier des bois'],[5,1,'Framboisier'],[6,1,'Trèfle blanc'],[7,1,'Mûrier noir'],
      [0,2,'Menthe'],[1,2,'Vigne'],[2,2,'Tomate'],[3,2,'Basilic'],[4,2,'Courge'],[5,2,'Poirée'],[6,2,'Haricot sec'],[7,2,'Carotte'],
      [0,3,'Ail'],[1,3,'Capucine'],[2,3,'Poirier'],[3,3,'Artichaut'],[4,3,'Chou kale'],[5,3,'Betterave'],[6,3,'Consoude'],[7,3,'Rhubarbe'],
      [0,4,'Figuier'],[1,4,'Romarin'],[2,4,'Topinambour'],[3,4,'Épinard'],[4,4,'Pêcher'],[5,4,'Thym'],[6,4,'Sureau noir'],[7,4,'Sauge'],
      [0,5,'Kiwi'],[1,5,'Souci'],[2,5,'Feijoa'],[3,5,'Poireau'],[4,5,'Trèfle blanc'],[5,5,'Arbousier'],[6,5,'Grenadier'],[7,5,'Amandier']];
    L.forEach(([c, r, n]) => { const p = byName[n], g = p.juv > 0 ? totalDays(p) + 420 : maturity(p) + 6; const k = cell(p.id, s.day - 400, g); k.water = 70; k.mulch = ['Pommier','Cerisier','Poirier','Pêcher'].includes(n); s.grid[r * COLS + c] = k; });
    s.grid[2 * COLS + 5].mulch = true;
    s.plantings = L.length; s.maxPlantings = 99;
    s.cards = {}; [['Poirée', 2], ['Carotte', 2], ['Chou kale', 1], ['Haricot sec', 1]].forEach(([n, q]) => s.cards[byName[n].id] = q);
    s.family.forEach((f, k) => { f.joy = [78, 84][k] || 80; }); s.size = 1; s.rewarded = { 3: true, 5: true, 6: true, 8: true, 12: true };
    s.mats = { paillage: 5, compost: 2, treille: 1, chemin: 2, pergola: 1, serre: 1, mare: 1, ruche: 1, trogne: 1 }; s.mats.canard = 1; s.honey = 0.6; s.trees[1] = { formed: true, last: s.day - 100 }; s.trees[3] = { formed: true, last: s.day - 40 }; s.lawn = s.lawn.map((_, k) => k % 2 ? s.day - 3 : -99); s.tank = 420; s.soil = 68;
    [[6, 1, 'mare'], [5, 4, 'serre'], [1, 3, 'pergola'], [8, 2, 'ruche']].forEach(([c, r, k]) => { s.grid[r * COLS + c] = { treille: true, furn: k }; if (k === 'ruche') s.grid[r * COLS + c].honeyDay = s.day - 60; });
    s.paths = ['4,0-4,1', '4,1-4,2', '4,2-4,3', '4,3-4,4', '4,3-5,3', '5,3-6,3'];
    [['Fraisier des bois', .25], ['Carotte', .5], ['Poirée', .4], ['Cerisier', 1.2]].forEach(([n, kg]) => s.stock.push({ pid: byName[n].id, kg, day: s.day - 1 }));
    s.atelier = true; s.sechoir = true; s.poulailler = true; s.poules = 3; s.eggs = 6; s.cuves = 1; s.tankMax = 650; s.tank = 520; Object.assign(s.mats, { bocaux: 6, ortie: 1, prele: 1, nichoir: 1, oya: 1, cuve: 1, plan: 1, mycor: 1, savoir: 1, grandeserre: 1 });
    { const ti = s.grid.findIndex(c => c && !c.treille && P[c.pid].strate === 'Arbre'); if (ti >= 0) s.grid[ti].nichoir = true; const oi = s.grid.findIndex(c => c && !c.treille && P[c.pid].strate === 'Herbacée'); if (oi >= 0) s.grid[oi].oyaUntil = s.day + 30; const gi = s.grid.findIndex((c, k) => !c && isActive(s, k) && (k % COLS) >= 2); if (gi >= 0) s.grid[gi] = { treille: true, furn: 'grandeserre' }; }
    s.stock.push({ pid: byName['Tomate'].id, kg: 1.2, day: s.day - 5, keep: 'bocal' }, { pid: byName['Thym'].id, kg: .3, day: s.day - 8, keep: 'sec' });
    s.prod = [{ day: s.day - 20, kcal: 30000 }, { day: s.day - 50, kcal: 20000 }, { day: s.day - 75, kcal: 10000 }]; s.knowledge = []; log(s, 'good', 'Jardin mature de démonstration : trois ans de travail, un matin de juillet.');
    s.skills.lv = { plantation: 3, tonte: 4, cuisine: 3, trogne: 2, bouture: 2, fabrication: 2, sechage: 1, transformation: 2, greffe: 1 }; s.skills.use = { plantation: 45, tonte: 60, cuisine: 20, trogne: 8, bouture: 5, fabrication: 6, sechage: 4, transformation: 6, greffe: 3 }; s.xp = 1500; s.ptsSpent = 14; s.pts = 2; Object.keys(s.skills.lv).forEach(k => { s.skills.seen[k] = 1; }); checkSkills(s, true);
    s.grid.forEach((c, i) => { if (c && !c.treille) { c.stage = phase(c).stage; c.ready = ready(s, c); } });
    return s;
  }


  function moveCheck(s, from, to) {
    const c = s.grid[from]; if (!c || c.treille) return { ok: false, msg: 'Rien à déplacer ici.' };
    if (from === to) return { ok: false, msg: 'C’est déjà sa place.' };
    if (!isActive(s, to)) return { ok: false, msg: 'Cette parcelle n’est pas encore à toi.' };
    const t = s.grid[to], p = P[c.pid];
    if (t && !(t.treille && (t.furn === 'treille' || t.furn === 'pergola') && p.strate === 'Grimpante')) return { ok: false, msg: 'Cette parcelle est occupée.' };
    if (p.strate === 'Grimpante' && !climbSupport(s, to)) return { ok: false, msg: CLIMB_MSG };
    return { ok: true, support: t && t.treille ? t.furn : null, p };
  }
  function movePlant(s, from, to) {
    const k = moveCheck(s, from, to); if (!k.ok) return k;
    const c = s.grid[from], woody = k.p.strate === 'Arbre' || k.p.strate === 'Arbuste';
    s.grid[from] = c.supp ? { treille: true, furn: c.supp } : null;
    delete c.supp; if (k.support) c.supp = k.support;
    c.stress = (c.stress || 0) + (woody ? 2 : 1); c.water = Math.max(0, (c.water || 0) - 8);
    s.grid[to] = c; log(s, 'good', k.p.name + ' déplacé' + (woody ? ' (il reprendra mieux en repos)' : '') + '.'); bump(s);
    return { ok: true, name: k.p.name, woody };
  }


  // ----- nouvelles cartes : atelier, soins, eau, savoir -----
  function hasGS(s) { return (s.mats.grandeserre || 0) > 0 || s.grid.some(c => c && c.furn === 'grandeserre'); }
  function gsNear(s, i) { return neigh(i, s).some(j => s.grid[j] && s.grid[j].furn === 'grandeserre'); }
  function nichoirNear(s, i) { return s.grid[i] && s.grid[i].nichoir || neigh(i, s).some(j => s.grid[j] && s.grid[j].nichoir); }
  function plantCell(s, i) { const c = s.grid[i]; return c && !c.treille ? c : null; }
  function shadeOf(s, i, p) { return p.strate === 'Arbre' || neigh(i, s).some(j => s.grid[j] && !s.grid[j].treille && P[s.grid[j].pid].strate === 'Arbre'); }
  function forecastInfo(s) {
    const isGel = w => w.ev === 'gel' || (!w.nord && w.tmin != null && w.tmin <= .5); let f = null, dd = 1;
    for (let k = 1; k <= 3; k++) { const g = climate(s, s.day + k); if (isGel(g)) { f = Object.assign({}, g, { ev: 'gel' }); dd = k; break; } if (g.ev && ['canicule', 'secheresse', 'tempete', 'orage'].includes(g.ev) && !(g.ev === 'orage' && !g.hail && k > 1)) { f = g; dd = k; break; } }
    const mo = dateOf(s.day).m;
    if (!f) { if (s.tank < s.tankMax * .25 && mo >= 5 && mo <= 9 && s.grid.some(c => c && !c.treille)) return { kind: 'secheresse', title: 'Réserve d’eau basse (' + Math.round(s.tank) + ' L)', tip: 'Pose du paillage : il garde l’humidité. Chaque cuve de récupération ajoute 150 L.', hail: false, days: 0 }; return null; }
    const ex = { gel: ['Gel annoncé cette nuit', 'Les guildes établies résistent. Protège tes jeunes plantes : paillage, serre ou grand arbre voisin.'], canicule: ['Canicule annoncée', 'Arrose avant la chaleur, pose du paillage : les plantes à l’ombre des arbres souffrent moins.'], secheresse: ['Période sèche annoncée', 'Garde de l’eau en cuve, pose des oyas et du paillage.'], tempete: ['Tempête annoncée', 'Arbres, arbustes et grimpantes sont exposés. Un grand arbre voisin coupe le vent.'], orage: ['Orage annoncé', f.hail ? 'Risque de grêle : pose un voile sur les cultures tendres.' : 'La cuve va se remplir.'] };
    const base = f.ev === 'gel' && dd > 1 ? 'Gel annoncé' : ex[f.ev][0];
    return { kind: f.ev, title: base + (dd > 1 ? ' dans ' + dd + ' jours' : f.ev !== 'gel' ? ' demain' : '') + (f.ev === 'gel' ? ' (' + String(f.tmin).replace('.', ',') + ' °C)' : f.ev === 'canicule' ? ' (' + String(Math.round(f.tmax)) + ' °C)' : ''), tip: ex[f.ev][1], hail: f.hail, days: dd, tmin: f.tmin };
  }
  function group(s, i) { return [i].concat(neigh(i, s)).filter(j => plantCell(s, j)); }
  function useOrtie(s, i) {
    if (!plantCell(s, i)) return { ok: false, msg: 'Choisis une plante.' }; if (!(s.mats.ortie > 0)) return { ok: false, msg: 'Plus de purin d’ortie.' };
    s.mats.ortie--; const g = group(s, i); g.forEach(j => { const x = s.grid[j]; x.ortieUntil = s.day + 30; x.shieldL = s.day + 21; });
    log(s, 'good', 'Purin d’ortie : ' + g.length + ' plante' + (g.length > 1 ? 's' : '') + ' stimulée' + (g.length > 1 ? 's' : '') + ' et protégée' + (g.length > 1 ? 's' : '') + ' des limaces 3 semaines.'); bump(s, 'soin'); return { ok: true, n: g.length };
  }
  function usePrele(s, i) {
    if (!plantCell(s, i)) return { ok: false, msg: 'Choisis une plante.' }; if (!(s.mats.prele > 0)) return { ok: false, msg: 'Plus de prêle.' };
    s.mats.prele--; const g = group(s, i); let cured = 0; g.forEach(j => { const x = s.grid[j]; x.shieldF = s.day + 30; if (x.sick && x.sick.k === 'fongique') { delete x.sick; cured++; } });
    log(s, 'good', 'Décoction de prêle : ' + g.length + ' plante' + (g.length > 1 ? 's' : '') + ' protégée' + (g.length > 1 ? 's' : '') + ' des maladies fongiques 1 mois' + (cured ? ', ' + cured + ' soignée' + (cured > 1 ? 's' : '') : '') + '.'); bump(s, 'soin'); return { ok: true, n: g.length, cured };
  }
  function placeNichoir(s, i) {
    const c = plantCell(s, i); if (!c || P[c.pid].strate !== 'Arbre') return { ok: false, msg: 'Un nichoir se fixe dans un arbre.' };
    if (c.nichoir) return { ok: false, msg: 'Cet arbre a déjà un nichoir.' }; if (!(s.mats.nichoir > 0)) return { ok: false, msg: 'Plus de nichoir.' };
    s.mats.nichoir--; c.nichoir = true; log(s, 'good', 'Nichoir à mésanges installé dans ' + P[c.pid].name.toLowerCase() + '.'); bump(s, 'soin'); return { ok: true };
  }
  function useOya(s, i) {
    const c = plantCell(s, i); if (!c) return { ok: false, msg: 'Choisis une plante.' }; if (!(s.mats.oya > 0)) return { ok: false, msg: 'Plus d’oya.' };
    s.mats.oya--; c.oyaUntil = s.day + 45; c.water = Math.max(c.water, 80); log(s, 'good', 'Oya enterrée près de ' + P[c.pid].name.toLowerCase() + ' : arrosage automatique 45 jours.'); bump(s, 'soin'); return { ok: true };
  }
  function useMycor(s, i) {
    const c = plantCell(s, i); if (!c || !['Arbre', 'Arbuste'].includes(P[c.pid].strate)) return { ok: false, msg: 'Les mycorhizes se mettent sur un arbre ou un arbuste.' };
    if (!(s.mats.mycor > 0)) return { ok: false, msg: 'Plus d’inoculum.' }; s.mats.mycor--; c.mycoUntil = s.day + 60; log(s, 'good', 'Inoculum de mycorhizes : ' + P[c.pid].name.toLowerCase() + ' pousse plus vite 2 mois.'); bump(s, 'soin'); return { ok: true };
  }
  function useCuve(s) {
    if ((s.cuves || 0) >= 4) return { ok: false, msg: 'Tu as déjà 4 cuves.' }; if (!(s.mats.cuve > 0)) return { ok: false, msg: 'Plus de cuve.' };
    s.mats.cuve--; s.cuves = (s.cuves || 0) + 1; s.tankMax += 150; s.tank = Math.min(s.tankMax, s.tank + 150); log(s, 'good', 'Cuve de récupération installée : réserve d’eau agrandie de 150 L.'); bump(s, 'soin'); return { ok: true };
  }
  function buildPoulailler(s) { if (s.poulailler) return { ok: false, msg: 'Le poulailler est déjà construit.' }; if (!(s.mats.poulailler > 0)) return { ok: false, msg: 'Pas de carte Poulailler.' }; s.mats.poulailler--; s.poulailler = true; s.poules = 3; s.eggs = 0; log(s, 'good', 'Poulailler construit : trois poules s’installent près de la maison.'); bump(s); return { ok: true }; }
  function henInfo(s) { return { on: !!s.poulailler, poules: s.poules || 0, eggs: Math.floor(s.eggs || 0), made: s.eggsMade || 0, cap: EGG_CAP }; }
  const GRAZ = { oies: ['Oies', 'Des oies s’installent sur la pelouse : elles la broutent à ta place.'], moutons: ['Moutons', 'Un petit troupeau de moutons broute désormais ta pelouse : leur lait de brebis servira à faire du fromage.'], chevres: ['Chèvres', 'Trois chèvres s’installent sur la prairie : elles broutent l’herbe et donnent du lait pour le fromage.'], vaches: ['Vaches', 'Deux vaches s’installent sur la prairie : elles broutent l’herbe et donnent beaucoup de lait.'] };
  function buildGrazer(s, k) { if (!GRAZ[k]) return { ok: false, msg: 'Animal inconnu.' }; s.graze = s.graze || {}; if (s.graze[k]) return { ok: false, msg: 'Ils sont déjà sur ta pelouse.' }; if (!(s.mats[k] > 0)) return { ok: false, msg: 'Pas de carte ' + GRAZ[k][0] + '.' }; s.mats[k]--; s.graze[k] = true; log(s, 'good', GRAZ[k][1]); bump(s); return { ok: true }; }
  // Animaux de tonte : ils broutent les zones d'herbe prêtes à être tondues (les oies +1 paillage par zone, les moutons +2).
  const MILK = { chevres: ['chevre', 1.5], moutons: ['brebis', .6], vaches: ['vache', 4] }, MILK_CAP = 20, CHEESE = { chevre: { n: 'fromage de chèvre', kcal: 270, prot: 18, lip: 21 }, brebis: { n: 'fromage de brebis', kcal: 360, prot: 22, lip: 30 }, vache: { n: 'fromage de vache', kcal: 350, prot: 25, lip: 28 } }, MILK_PER_KG = 10;
  function grazeLawn(s, ev) { const gz = s.graze || {}; if (!(gz.oies || gz.moutons || gz.vaches || gz.chevres)) return; const herd = gz.moutons || gz.vaches || gz.chevres, per = herd ? LAWN_MULCH : 1; let n = 0; for (let k = 0; k < LAWN_N; k++) if (lawnReady(s, k)) { s.lawn[k] = s.day; s.grass[k] = 0; n++; } if (n) { s.mats.paillage += n * per; ev.push({ t: 'good', text: (herd ? 'Le troupeau a brouté ' : 'Les oies ont brouté ') + n + ' zone' + (n > 1 ? 's' : '') + ' d’herbe : +' + n * per + ' paillage.' }); }
    s.milk = s.milk || {}; for (const k in MILK) if (gz[k]) { const m = MILK[k]; s.milk[m[0]] = r2(Math.min(MILK_CAP, (s.milk[m[0]] || 0) + m[1])); } }
  function milkInfo(s) { const m = s.milk || {}, c = s.cheese || {}; return Object.keys(CHEESE).map(k => ({ k, n: CHEESE[k].n, milk: r2(m[k] || 0), cheese: r2(c[k] || 0), has: !!(s.graze && s.graze[{ chevre: 'chevres', brebis: 'moutons', vache: 'vaches' }[k]]), can: (m[k] || 0) >= MILK_PER_KG * .4 })); }
  /* En mode peuples, la Table d’Abondance (taverne) sert d’atelier de transformation. */
  const hasAtel = s => !!(s.atelier || s.yali);
  function makeCheese(s, k) { const C = CHEESE[k]; if (!C) return { ok: false, msg: 'Fromage inconnu.' }; if (!hasAtel(s)) return { ok: false, msg: 'Construis d’abord l’atelier.' }; const need = MILK_PER_KG * .4; if (((s.milk || {})[k] || 0) < need) return { ok: false, msg: 'Il faut ' + need + ' L de lait pour une tomme : le troupeau en donne un peu chaque jour.' }; s.milk[k] = r2(s.milk[k] - need); s.cheese = s.cheese || {}; s.cheese[k] = r2((s.cheese[k] || 0) + .4); (s.mac = s.mac || []).push({ day: s.day, p: Math.round(400 * C.prot / 100), l: Math.round(400 * C.lip / 100), g: 0 }); gainXp(s, 8); gainSkill(s, 'cuisine', 2); log(s, 'good', 'Atelier : une tomme de ' + C.n.replace('fromage de ', '') + ' (0,4 kg) est prête.'); bump(s); return { ok: true, name: C.n }; }
  function releaseCoop(s) { if (!s.poulailler) return { ok: false }; s.henKeep = { poules: s.poules || 3, eggs: s.eggs || 0 }; s.grid.forEach((c, i) => { if (c && c.furn === 'poulailler') s.grid[i] = null; }); s.poulailler = false; s.poules = 0; s.eggs = 0; s.mats.poulailler = (s.mats.poulailler || 0) + 1; bump(s); return { ok: true }; }
  function buildAtelier(s) { if (s.atelier) return { ok: false, msg: 'L’atelier est déjà construit.' }; if (!(s.mats.atelier > 0)) return { ok: false, msg: 'Pas de carte Atelier.' }; s.mats.atelier--; s.atelier = true; log(s, 'good', 'Atelier de transformation construit à côté de la maison.'); bump(s); return { ok: true }; }
  function installSechoir(s) { if (!hasAtel(s)) return { ok: false, msg: 'Construis d’abord l’atelier.' }; if (s.sechoir) return { ok: false, msg: 'Le séchoir est déjà installé.' }; if (!(s.mats.sechoir > 0)) return { ok: false, msg: 'Pas de carte Séchoir.' }; s.mats.sechoir--; s.sechoir = true; log(s, 'good', 'Séchoir installé dans l’atelier.'); bump(s); return { ok: true }; }
  function compostInfo(s) { return { hens: s.poulailler ? (s.poules || 3) : 0, waste: r2(s.waste || 0), pts: r2(s.compostPts || 0), kg: COMPOST_KG, rate: COMPOST_RATE, made: s.compostMade || 0, ducks: s.grid.filter(c => c && c.furn === 'mare' && c.ducks).length }; }
  /* ---- sentiers : arêtes entre les parcelles, reliés au bord du jardin ---- */
  const pk = (x1, y1, x2, y2) => (x1 < x2 || (x1 === x2 && y1 <= y2)) ? x1 + ',' + y1 + '-' + x2 + ',' + y2 : x2 + ',' + y2 + '-' + x1 + ',' + y1;
  const pparse = k => { const m = k.split('-').map(t => t.split(',').map(Number)); return [m[0][0], m[0][1], m[1][0], m[1][1]]; };
  const onBorder = (s, x, y) => { const d = dims(s); return x === 0 || y === 0 || x === d[0] || y === d[1]; };
  function pathEdgeOk(s, x1, y1, x2, y2) {
    const d = dims(s); if (Math.abs(x1 - x2) + Math.abs(y1 - y2) !== 1) return false;
    if (Math.min(x1, x2, y1, y2) < 0 || Math.max(x1, x2) > d[0] || Math.max(y1, y2) > d[1]) return false;
    if ((x1 === x2 && (x1 === 0 || x1 === d[0])) || (y1 === y2 && (y1 === 0 || y1 === d[1]))) return false;
    return true;
  }
  function pathLinked(s) { // sommets reliés au bord par des sentiers
    const adj = {}; (s.paths || []).forEach(k => { const [a, b, c, e] = pparse(k), u = a + ',' + b, v = c + ',' + e; (adj[u] = adj[u] || []).push(v); (adj[v] = adj[v] || []).push(u); });
    const seen = new Set(), q = []; Object.keys(adj).forEach(u => { const [x, y] = u.split(',').map(Number); if (onBorder(s, x, y)) { seen.add(u); q.push(u); } });
    while (q.length) { const u = q.pop(); for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); q.push(v); } }
    return seen;
  }
  function pathLinkedEdges(s) { const L = pathLinked(s); return (s.paths || []).filter(k => { const [a, b] = pparse(k); return L.has(a + ',' + b); }); }
  function pathAccess(s, i) {
    if (!s.paths || !s.paths.length) return false; const c = i % COLS, r = (i / COLS) | 0, E = pathLinkedEdges(s); if (!E.length) return false; const set = new Set(E);
    return set.has(pk(c, r, c + 1, r)) || set.has(pk(c, r + 1, c + 1, r + 1)) || set.has(pk(c, r, c, r + 1)) || set.has(pk(c + 1, r, c + 1, r + 1));
  }
  function addPath(s, x1, y1, x2, y2) {
    if (!pathEdgeOk(s, x1, y1, x2, y2)) return { ok: false, why: 'bord', msg: 'Le sentier se trace entre les parcelles, pas le long du bord.' };
    const k = pk(x1, y1, x2, y2); if ((s.paths || []).includes(k)) return { ok: true, exists: true, key: k };
    const L = pathLinked(s); if (!(onBorder(s, x1, y1) || onBorder(s, x2, y2) || L.has(x1 + ',' + y1) || L.has(x2 + ',' + y2))) return { ok: false, why: 'relie', msg: 'Un sentier part du bord du jardin ou d’un sentier déjà tracé.' };
    if (!(s.mats.chemin > 0)) return { ok: false, why: 'stock', msg: 'Plus de gravier : achète du chemin à la boutique.' };
    s.mats.chemin--; (s.paths = s.paths || []).push(k); bump(s); return { ok: true, key: k };
  }
  function removePath(s, k) { const n = (s.paths || []).indexOf(k); if (n < 0) return false; s.paths.splice(n, 1); s.mats.chemin = (s.mats.chemin || 0) + 1; return true; }
  function pathJoy(s) { const n = pathLinkedEdges(s).length; return n >= 10 ? 5 : n >= 5 ? 3 : 0; }
  function hamacOk(s) { return s.grid.some((c, i) => c && c.treille && c.furn === 'hamac' && neigh(i, s).filter(j => s.grid[j] && !s.grid[j].treille && s.grid[j].health > 60).length >= 3); }
  function shopInfo(s, k) {
    const price = SHOP[k], un = (MAT_UNLOCK[k] != null ? MAT_UNLOCK[k] : FURN_UNLOCK[k]) || 0;
    let why = null; if (s.maxPlantings < un) why = 'Débloqué après ' + un + ' plantations'; else if (k === 'poulailler' && (s.poulailler || s.mats.poulailler > 0)) why = s.poulailler ? 'Déjà construit' : 'Déjà en réserve'; else if ((k === 'oies' || k === 'moutons' || k === 'chevres' || k === 'vaches') && ((s.graze && s.graze[k]) || s.mats[k] > 0)) why = (s.graze && s.graze[k]) ? 'Déjà sur ta pelouse' : 'Déjà en réserve'; else if (k === 'atelier' && (s.atelier || s.mats.atelier > 0)) why = s.atelier ? 'Déjà construit' : 'Déjà en réserve'; else if (k === 'sechoir' && (s.sechoir || s.mats.sechoir > 0)) why = s.sechoir ? 'Déjà installé' : 'Déjà en réserve'; else if (k === 'sechoir' && !hasAtel(s) && !(s.mats.atelier > 0)) why = 'Il faut d’abord un atelier';
    if (!why && k === 'piege' && (s.mats.piege || 0) > 0) why = 'Déjà acheté : Guildéon te propose de le poser chaque jour';
    if (!why && k === 'cuve' && (s.cuves || 0) + (s.mats.cuve || 0) >= 4) why = 'Tu as déjà 4 cuves';
    if (!why && k === 'bocaux' && !hasAtel(s)) why = 'Il faut d’abord un atelier';
    if (!why && k === 'nursery' && !s.nurs) why = 'Seulement avec la nursery';
    if (!why && k === 'nursery' && (s.mats.nursery || 0) >= 2) why = 'Ta nursery est déjà agrandie au maximum (12 godets)';
    if (!why && k === 'alveoles' && (s.mats.alveoles || 0) > 0) why = 'Tu as déjà ta plaque alvéolée (elle sert pour toujours)';
    return { price, qty: MAT_QTY[k] || 1, unlock: un, why, owned: s.mats[k] || 0, can: !why && (s.feves || 0) >= price };
  }
  /* Boutique : ce qui se montre, et ce qui est utile aujourd'hui.
     Chaque règle renvoie null (ne sert à rien dans cette partie : jamais montré), ou [débloqué ?, raison du besoin d'aujourd'hui].
     Un besoin débloque l'objet ; une fois débloqué il le reste (s.shopOpen). Sans campagne (anciennes parties), seuls comptent les seuils de plantations. */
  function shopNeeds(s) {
    const pl = s.grid.filter(c => c && !c.treille && P[c.pid]), M = s.mats, lv = arcLevel(s), A = n => lv >= n, B = i => !s.arcV || !!s.act2Done || !!(s.arcDone && s.act2 && s.act2.start && s.act2.start[i] != null), mo = dateOf(s.day).m, hiver = mo >= 10 || mo <= 1;
    const Q = new Set(quests(s).filter(q => !q.done && !q.claimed).map(q => q.id)), fc = forecastInfo(s) || {}, sec = fc.kind === 'secheresse' || fc.kind === 'canicule', malade = k => pl.filter(c => c.sick && c.sick.k === k).length;
    const nus = pl.filter(c => !c.mulch).length, faim = pl.filter(c => !(c.compostUntil >= s.day)).length, soif = s.tank < s.tankMax * .3 && mo >= 4 && mo <= 9, arbres = pl.filter(c => P[c.pid].strate === 'Arbre'), bois = pl.some(c => ['Arbre', 'Arbuste'].includes(P[c.pid].strate));
    const graines = Object.values(s.seeds || {}).reduce((a, b) => a + b, 0), frais = (s.stock || []).reduce((a, x) => a + (x.kg || 0), 0), plein = s.nurs && semsOf(s).length >= semMax(s), lianes = Object.keys(s.cards).some(k => s.cards[k] > 0 && P[k] && P[k].strate === 'Grimpante') || pl.some(c => P[c.pid].strate === 'Grimpante');
    const pose = k => hasFurn(s, k), pl1 = (n, a, b) => n + ' ' + (n > 1 ? b : a), libre = k => !(M[k] > 0), refuge = Q.has('refuge1') && 'Pour ta mission';
    return {
      godet: s.nurs ? [true, (M.godet || 0) < 3 && ((M.godet || 0) ? 'Plus que ' + M.godet : 'Tu n’en as plus')] : null,
      nursery: s.nurs ? [false, plein && graines > 0 && 'Ta nursery est pleine'] : null,
      terreau: s.nurs ? null : [true, !(M.terreau > 0) && 'Tu n’en as plus'], alveoles: s.nurs ? null : [true, !(M.alveoles > 0) && 'Il t’en faut une'],
      plan: arbres.length ? [A(5), ''] : null, savoir: [A(5), ''],
      paillage: [pl.length > 0, nus > 0 && (M.paillage || 0) < Math.min(3, nus) && pl1(nus, 'plante au sol nu', 'plantes au sol nu')],
      compost: [A(3) && pl.length > 0, A(3) && faim > 0 && (M.compost || 0) < 1 && pl1(faim, 'plante à nourrir', 'plantes à nourrir')],
      mycor: bois ? [B(2), ''] : null,
      cuve: [B(1), libre('cuve') && ((Q.has('cuve1') && !s.cuves && 'Pour ta mission') || (soif && 'Ta réserve d’eau est basse'))], oya: pl.length ? [B(1), libre('oya') && sec && pl.some(c => c.water < 50) && 'Temps sec annoncé'] : null,
      ortie: pl.length ? [B(2), libre('ortie') && ((malade('limaces') && 'Des limaces au jardin') || (Q.has('soin1') && 'Pour ta mission'))] : null, prele: pl.length ? [B(2), libre('prele') && malade('fongique') && pl1(malade('fongique'), 'plante malade', 'plantes malades')] : null,
      serre: libre('serre') ? [false, !pose('serre') && !pose('grandeserre') && fc.kind === 'gel' && pl.some(c => c.young || phase(c).stage === 'pousse') && 'Gel annoncé'] : null, grandeserre: libre('grandeserre') && !pose('grandeserre') ? [B(4) && !!s.arcDone || !s.arcV, ''] : null,
      mangeoire: libre('mangeoire') && !pose('mangeoire') ? [A(5), (Q.has('feeder1') && 'Pour ta mission') || (A(4) && hiver && 'Les oiseaux ont faim')] : null,
      nichoir: arbres.some(c => !c.nichoir) && libre('nichoir') ? [A(5), refuge] : null, piege: libre('piege') ? [A(4), ['photo1', 'album3', 'album8'].some(k => Q.has(k)) && 'Pour ton album'] : null,
      hotel: libre('hotel') ? [A(4), refuge] : null, boismort: libre('boismort') ? [A(4), refuge] : null, pierres: libre('pierres') ? [A(4), refuge] : null,
      mare: libre('mare') && !pose('mare') ? [A(5), ''] : null, canard: libre('canard') && s.grid.some(c => c && c.furn === 'mare' && !c.ducks) ? [true, malade('limaces') && 'Des limaces au jardin'] : null,
      ruche: libre('ruche') && !pose('ruche') ? [B(3), Q.has('miel1') && 'Pour ta mission'] : null, poulailler: [!!s.arcDone || !s.arcV, ''], oies: [!!s.arcDone || !s.arcV, ''], moutons: [B(3), ''], chevres: [B(4), ''], vaches: [B(4), ''],
      atelier: s.yali ? null : [true, ''], bocaux: [A(5) && frais > 0, A(3) && hasAtel(s) && !(M.bocaux > 0) && frais >= 1 && 'Récolte à conserver'], sechoir: [A(5) && frais > 0, ''],
      treille: libre('treille') && lianes ? [true, ''] : null, banc: libre('banc') ? [A(3), ''] : null, hamac: libre('hamac') && !pose('hamac') ? [A(5), ''] : null, cabane: libre('cabane') ? [B(0), ''] : null, pergola: libre('pergola') && lianes ? [A(5), ''] : null
    };
  }
  /* surprise du jour (parties peuples) : une petite chose différente chaque jour, jamais une des trois dernières. Tirée au premier regard du jour et gardée dans s.surp
     { day, k, …, done, got }, s.surpH = les dernières. La manquer ne coûte rien. Aucun ginkgo ici : ils ne viennent que de l'arbre et des colis. */
  const SURP_DON = { gardiens: [{ paillage: 3 }, 'graine'], semeurs: [{ godet: 1 }, 'graine'], myceliens: [{ paillage: 3 }, { compost: 1 }], veilleurs: [{ compost: 1 }, { paillage: 5 }] };
  /* première semaine (parties commencées depuis le 30 déc. 2026) : sept surprises dans un ordre choisi, la fête au septième jour.
     s.sem7.n = jours de jeu déjà ouverts. Seuls comptent les jours où le joueur vient : en manquer un ne fait rien perdre. */
  const SEM7 = ['geai', 'tresor', 'peuple', 'quiz', 'mycelium', 'rosee', 'fete'];
  function surpSeed(s, rn, f) { const u = unlocked(s), L = pays(s, P.filter(p => u.has(p.strate) && !isExo(p) && f(p)), rn); return L.length ? L[Math.floor(rn() * L.length)].id : null; }
  function surprise(s) {
    if (!s.yali || !s.chosen || s.demo || s.ftue === 1 || !(s.boosters > 0) || s.day <= (s.born || 0)) return null;
    if (s.surp && s.surp.day === s.day) return s.surp;
    const rn = mulberry(s.day * 977 + (s.born || 0) * 13 + 5), m = dateOf(s.day).m, pick = L => L[Math.floor(rn() * L.length)], mix = L => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rn() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const pl = []; s.grid.forEach((c, i) => { if (c && !c.treille && P[c.pid]) pl.push(i); });
    const com = p => p.rarete !== 'Rare', graine = () => surpSeed(s, rn, p => com(p) && sowable(p, m) && p.strate !== 'Arbre'), mk = {
      geai: () => { const pid = surpSeed(s, rn, p => com(p) && p.gel <= -10 && (p.strate === 'Arbre' || p.strate === 'Arbuste')); return pid == null ? null : { pid }; },
      rare: () => { if (pl.length < 8) return null; const pid = surpSeed(s, rn, p => p.rarete === 'Rare'); return pid == null ? null : { pid }; },
      peuple: () => { const t = pick(TRAD_KEYS), d = SURP_DON[t], pid = d[1] === 'graine' ? graine() : null; return d[1] === 'graine' && pid == null ? null : { t, don: Object.assign({}, d[0]), pid }; },
      quiz: () => { const vu = {}; mix(P.filter(p => com(p) && !isExo(p) && p.recolte.length && p.recolte.length <= 5)).forEach(p => { vu[p.recolte.includes(m + 1) ? 'oui' : 'non'] = (vu[p.recolte.includes(m + 1) ? 'oui' : 'non'] || []).concat(p.id); });
        if (vu.oui && vu.non && vu.non.length >= 2) return { q: 'mois', m, ok: vu.oui[0], ch: mix([vu.oui[0], vu.non[0], vu.non[1]]) }; const R = mix(P.filter(p => com(p) && p.strate === 'Racine')), A = mix(P.filter(p => com(p) && p.strate !== 'Racine')); return { q: 'racine', ok: R[0].id, ch: mix([R[0].id, A[0].id, A[1].id]) }; },
      tresor: () => { const pid = graine(); return { lots: mix([{ paillage: 4 }, { compost: 1 }, pid == null ? { paillage: 3 } : { pid }]) }; },
      rosee: () => pl.filter(i => s.grid[i].water < 80).length ? {} : null,
      mycelium: () => { const L = pl.filter(i => phase(s.grid[i]).stage !== 'mature' && (s.grid[i].compostUntil || -1) < s.day), ch = [], u = {}; mix(L).forEach(i => { const id = s.grid[i].pid; if (!u[id] && ch.length < 3) { u[id] = 1; ch.push(i); } }); return ch.length > 1 ? { ch } : null; }
    };
    const h = s.surpH || [], w7 = s.sem7 && s.sem7.n < SEM7.length ? s.sem7 : null;
    mk.fete = () => { let pid = surpSeed(s, rn, p => p.rarete === 'Rare'); if (pid == null) pid = graine(); return { pid }; };
    if (w7) { let k = SEM7[w7.n], x = mk[k](); if (!x) { k = 'tresor'; x = mk.tresor(); } w7.n++; s.surp = Object.assign({ day: s.day, k, done: false, sj: w7.n }, x); s.surpH = [k].concat(h).slice(0, 3); return s.surp; }
    delete mk.fete;
    for (const k of mix(Object.keys(mk).filter(k => !h.includes(k))).concat('tresor')) { const x = mk[k](); if (x) { s.surp = Object.assign({ day: s.day, k, done: false }, x); s.surpH = [k].concat(h).slice(0, 3); return s.surp; } }
  }
  /* répondre à la surprise ; c = choix (numéro de carte ou de tas). Retour : { ok, msg, got: { mats, pid, n, faux } } */
  function surpriseDo(s, c) {
    const x = surprise(s), got = {}; if (!x || x.done) return { ok: false, msg: 'La surprise du jour est déjà passée : une autre arrive demain.' };
    const give = o => { got.mats = Object.assign({}, o); Object.keys(o).forEach(k => { s.mats[k] = (s.mats[k] || 0) + o[k]; }); }, seed = src => { if (x.pid != null) { addSeed(s, x.pid, 1, src); got.pid = x.pid; } }, bon = v => Number.isInteger(c) && c >= 0 && c < v.length;
    if (x.k === 'geai') seed('foret');
    else if (x.k === 'rare') seed('foret');
    else if (x.k === 'fete') { seed('foret'); give({ compost: 1, paillage: 3 }); }
    else if (x.k === 'peuple') { const no = Object.keys(x.don).find(k => (s.mats[k] || 0) < x.don[k]); if (no) return { ok: false, manque: no, msg: 'Il te manque de quoi l’aider. Tu as jusqu’à ce soir.' }; Object.keys(x.don).forEach(k => { s.mats[k] -= x.don[k]; }); if (SURP_DON[x.t][1] === 'graine') seed('colis'); else give(SURP_DON[x.t][1]); }
    else if (x.k === 'quiz') { if (!bon(x.ch)) return { ok: false, msg: 'Choisis une plante.' }; got.pid0 = x.ok; if (x.ch[c] === x.ok) give({ paillage: 3 }); else got.faux = true; }
    else if (x.k === 'tresor') { if (!bon(x.lots)) return { ok: false, msg: 'Choisis un tas de feuilles.' }; const l = x.lots[c]; if (l.pid != null) { x.pid = l.pid; seed('foret'); } else give(l); }
    else if (x.k === 'rosee') { got.n = 0; s.grid.forEach(q => { if (q && !q.treille && P[q.pid] && q.water < 100) { q.water = Math.min(100, q.water + 25); got.n++; } }); }
    else if (x.k === 'mycelium') { const q = bon(x.ch) ? s.grid[x.ch[c]] : null; if (!q || q.treille) return { ok: false, msg: 'Choisis une plante.' }; q.compostUntil = Math.max(q.compostUntil || -1, s.day + 10); got.aide = q.pid; }
    x.done = true; x.got = got; gainXp(s, 15); bump(s, 'surprise'); return { ok: true, got };
  }
  /* ce qui attend le joueur demain, calculé en faisant passer un jour à une copie de la partie (la vraie n'est pas touchée).
     Retour : { grown (plantes qui changent de stade), sems (plants prêts en nursery), visite (un animal nouveau arrive), colis (jours avant le prochain), chap (peuple attendu et jours) } */
  function demain(s) {
    const g = JSON.parse(JSON.stringify(s)), r = absence(g, 1), w = s.arcV && !s.arcDone ? arcInfo(s).wait : null;
    return { grown: r.grown.filter(x => x.from !== x.to), sems: s.nurs && s.sems ? semsReady(g) - semsReady(s) : 0, visite: r.fauna.length > 0, colis: s.boosters > 0 ? boosterIn(s) : null, chap: w && w.d > 0 ? { k: w.i < 4 ? w.k : null, d: w.d } : null };
  }
  /* absence : fait passer n jours sans pertes (s.grace) et raconte ce qui a changé. Retour : { days, grown, fauna, wx, rain, weak }.
     grown : plantes déjà là avant et encore là après, { pid, from, to, a, b } (stades, avancement en %), celles qui ont changé de stade d'abord. */
  function absence(s, n) {
    const av = {}, fa = Object.assign({}, s.fauna), wx = {}; let rain = 0;
    s.grid.forEach((c, i) => { if (c && !c.treille && P[c.pid]) { const f = phase(c); av[i] = { pid: c.pid, st: f.stage, a: f.prog, h: c.health }; } });
    const g0 = s.grace; s.grace = true;
    try { for (let k = 0; k < n; k++) { nextDay(s, false); if (s.w && s.w.ev) wx[s.w.ev] = (wx[s.w.ev] || 0) + 1; else if (s.w && s.w.tmin < 0 && !s.w.nord) wx.gel = (wx.gel || 0) + 1; else if (s.w && s.w.rain > .5) rain++; } } finally { s.grace = g0 || false; }
    const grown = []; let weak = 0;
    s.grid.forEach((c, i) => { const o = av[i]; if (!o || !c || c.treille || c.pid !== o.pid) return; const f = phase(c), A = Math.round(o.a * 100), B = Math.round(f.prog * 100); if (c.health < 60 && c.health < o.h) weak++; if (f.stage !== o.st || B > A) grown.push({ pid: c.pid, from: o.st, to: f.stage, a: A, b: B }); });
    grown.sort((x, y) => (y.from !== y.to) - (x.from !== x.to) || (y.b - y.a) - (x.b - x.a));
    return { days: n, grown, fauna: FAUNA.filter(f => s.fauna && s.fauna[f.id] && !fa[f.id]).map(f => f.id), wx, rain, weak };
  }
  function shopList(s, force) {
    const N = shopNeeds(s), first = !s.shopOpen, O = s.shopOpen = s.shopOpen || {}, out = []; let reste = 0;
    for (const k of Object.keys(N)) {
      const n = N[k], f = shopInfo(s, k), forced = (force || []).includes(k); if (!n && !forced) continue; const locked = s.maxPlantings < f.unlock;
      if (f.why) { if (locked) reste++; continue; }
      const open = n && n[0], now = (n && n[1]) || ''; if (!open && !now && !forced && O[k] == null) { reste++; continue; }
      if (O[k] == null) O[k] = first ? -9 : s.day; out.push({ k, price: f.price, qty: f.qty, owned: f.owned, can: f.can, now, neuf: s.day - O[k] < 2 });
    }
    out.reste = reste ? (s.arcV && !s.act2Done ? 'D’autres objets arriveront avec la suite de l’histoire.' : 'D’autres objets arriveront quand ton jardin en aura besoin.') : ''; return out;
  }
  const POCHETTE = 25, POCHETTE_UNLOCK = 8;
  function pochetteInfo(s) {
    const w = Math.floor(s.day / 7); let why = null;
    if (s.maxPlantings < POCHETTE_UNLOCK) why = 'Débloquée après ' + POCHETTE_UNLOCK + ' plantations'; else if (s.pochW === w) why = 'Une seule pochette par semaine : la prochaine arrive en ' + ((w + 1) * 7 - s.day) + ' jour' + (((w + 1) * 7 - s.day) > 1 ? 's' : '') + '.';
    return { price: POCHETTE, why, can: !why && (s.feves || 0) >= POCHETTE };
  }
  function pochetteBuy(s) {
    const f = pochetteInfo(s); if (f.why) return { ok: false, msg: f.why }; if ((s.feves || 0) < POCHETTE) return { ok: false, msg: 'Il te manque ' + (POCHETTE - (s.feves || 0)) + ' ginkgos.' };
    const rng = mulberry(s.day * 977 + (s.boosters || 0) * 31 + 5), u = unlocked(s), m = dateOf(s.day).m, used = new Set();
    const known = new Set([...Object.keys(s.cards).map(Number), ...Object.keys(s.seeds || {}).map(Number), ...s.grid.filter(c => c && !c.treille).map(c => c.pid)]);
    const ok = p => u.has(p.strate) && (!isExo(p) || hasGS(s)) && !used.has(p.id), pick = pool => pool[Math.floor(rng() * pool.length)];
    const out = [];
    { let rp = PA.filter(p => p.rarete === 'Rare' && ok(p)); const nw = rp.filter(p => !known.has(p.id)); if (nw.length) rp = nw; const fc = rp.filter(p => p.fc); if (fc.length && rng() < .5) rp = fc; const sw = rp.filter(p => sowable(p, m)); if (sw.length) rp = sw; if (rp.length) { const p = pick(rp); used.add(p.id); out.push(p); } }
    for (let k = 0; k < 2; k++) { let np = PA.filter(p => p.rarete !== 'Rare' && ok(p) && !known.has(p.id)); const sw = np.filter(p => sowable(p, m)); if (sw.length) np = sw; if (!np.length) np = PA.filter(p => p.rarete !== 'Rare' && ok(p) && sowable(p, m)); if (np.length) { const p = pick(np); used.add(p.id); out.push(p); } }
    if (!out.length) return { ok: false, msg: 'Aucune carte à tirer pour l’instant.' };
    s.feves -= POCHETTE; s.pochW = Math.floor(s.day / 7); out.forEach(p => { addSeed(s, p.id, 1, 'colis'); });
    log(s, 'good', 'Pochette découverte : ' + out.map(p => p.name).join(', ') + '.'); gainXp(s, 15); bump(s, 'shop');
    return { ok: true, pids: out.map(p => p.id), names: out.map(p => p.name) };
  }
  function shopBuy(s, k) {
    if (!SHOP[k]) return { ok: false, msg: 'Cet article n’est pas en vente.' }; const f = shopInfo(s, k);
    if (f.why) return { ok: false, msg: f.why + '.' }; if ((s.feves || 0) < f.price) return { ok: false, msg: 'Il te manque ' + (f.price - s.feves) + ' ginkgos.' };
    s.feves -= f.price; s.mats[k] = (s.mats[k] || 0) + (MAT_QTY[k] || 1); { const g = gqInit(s); g.cnt.shop = (g.cnt.shop || 0) + 1; if (k === 'godet') g.cnt.godetbuy = (g.cnt.godetbuy || 0) + 1; } log(s, 'good', 'Boutique : achat de « ' + k + ' » pour ' + f.price + ' ginkgos.'); bump(s, 'shop'); return { ok: true, price: f.price };
  }
  function recycleValue(s, pid, n) { return (RECYCLE[P[pid].rarete] || 1) * n; }
  function recycleLeft(s) { const w = Math.floor(s.day / 7); if (!s.rcy || s.rcy.w !== w) s.rcy = { w, g: 0 }; return RCY_CAP - s.rcy.g; }
  function recycleCards(s, pid, n) { const have = s.cards[pid] || 0; n = Math.min(n == null ? 1 : n, have); if (n <= 0) return { ok: false, gain: 0 }; const unit = RECYCLE[P[pid].rarete] || 1, left = recycleLeft(s); if (left < unit) return { ok: false, gain: 0, n: 0, capped: true }; n = Math.min(n, Math.floor(left / unit)); const g = recycleValue(s, pid, n); s.rcy.g += g; s.cards[pid] -= n; if (!s.cards[pid]) delete s.cards[pid]; gkGain(s, g, 'recyclage'); bump(s); return { ok: true, gain: g, n }; }
  function recycleDoubles(s) { let g = 0, n = 0; for (const k of Object.keys(s.cards)) { const pid = +k, extra = s.cards[pid] - 1; if (extra > 0) { const r = recycleCards(s, pid, extra); g += r.gain; n += r.n; } } if (n) log(s, 'good', 'Recyclage : ' + n + ' carte' + (n > 1 ? 's' : '') + ' en double contre ' + g + ' ginkgos.'); return { ok: n > 0, gain: g, n, left: recycleLeft(s) }; }
  function skillLevel(s, k) { return (s.skills && s.skills.lv && s.skills.lv[k]) || 0; }
  function hasAdv(s, k) { return !!(s.skills && s.skills.adv && s.skills.adv[k]); }
  const XPM = 0.4;
  function discover(s, k, pid, xp) { const d = (s.disc = s.disc || { plant: {}, harvest: {} }); if (!d[k]) d[k] = {}; if (d[k][pid]) return false; d[k][pid] = 1; gainXp(s, xp); return true; }
  function gainXp(s, n) {
    if (!(n > 0)) return; const b = levelOf(s.xp).lvl; s.xp = Math.round(((s.xp || 0) + n * XPM) * 10) / 10; const a = levelOf(s.xp).lvl;
    if (a > b) { s.pts = (s.pts || 0) + (a - b); const m = 'Niveau ' + a + ' ! Tu gagnes ' + (a - b > 1 ? (a - b) + ' points' : '1 point') + ' de compétence.'; s.skillNotes.push(m); log(s, 'good', m); }
  }
  function gainSkill(s, k, n) { s.skills.use[k] = (s.skills.use[k] || 0) + 1; gainXp(s, (n || 1) * (SKILLS[k] ? SKILLS[k].xpk : 5)); }
  function checkSkills(s, quiet) { for (const k of Object.keys(SKILLS)) if (skillLevel(s, k) === 0 && (s.maxPlantings || 0) >= SKILLS[k].req && !s.skills.seen[k]) { s.skills.seen[k] = 1; if (!quiet) { const m = 'Compétence disponible : « ' + SKILLS[k].n + ' » (1 point pour la débloquer).'; s.skillNotes.push(m); log(s, 'good', m); } } }
  function skillState(s, k) {
    const d = SKILLS[k], lv = skillLevel(s, k), use = s.skills.use[k] || 0; if (lv >= d.max) return { max: true, lv };
    const nx = lv + 1; let why = null;
    if (lv === 0 && (s.maxPlantings || 0) < d.req) why = 'Débloquée après ' + d.req + ' plantations';
    else if (nx >= 2 && use < d.use[nx - 2]) why = 'Pratique : ' + use + ' / ' + d.use[nx - 2] + ' ' + d.unit;
    else if (!((s.pts || 0) >= 1)) why = 'Il te faut 1 point de compétence';
    return { lv, nx, why, can: !why, use, need: nx >= 2 ? d.use[nx - 2] : 0 };
  }
  function skillUp(s, k) {
    const d = SKILLS[k]; if (!d) return { ok: false, msg: 'Compétence inconnue.' }; const st = skillState(s, k);
    if (st.max) return { ok: false, msg: 'Niveau maximum atteint.' }; if (!st.can) return { ok: false, msg: st.why + '.' };
    s.pts--; s.ptsSpent = (s.ptsSpent || 0) + 1; s.skills.lv[k] = st.nx;
    const m = 'Compétence « ' + d.n + ' » : niveau ' + st.nx + ' ! ' + d.d[st.nx - 1]; s.skillNotes.push(m); log(s, 'good', m); bump(s); return { ok: true, lv: st.nx, name: d.n };
  }
  function advProgress(s, k) { const a = ADV[k], v = a.prac.k === 'species' ? Object.keys(s.skills.species || {}).length : a.prac.k === 'album' ? albumInfo(s).n : a.prac.k === 'soin' ? ((s.gq && s.gq.cnt.soin) || 0) : (s.meals || 0); return v; }
  function advState(s, k) {
    const a = ADV[k]; if (hasAdv(s, k)) return { have: true };
    const reqs = Object.keys(a.reqs).map(r => ({ k: r, n: SKILLS[r].n, need: a.reqs[r], ok: skillLevel(s, r) >= a.reqs[r] })), prog = advProgress(s, k);
    let why = null; const miss = reqs.filter(r => !r.ok);
    if (miss.length) why = 'Il faut ' + miss.map(r => r.n + ' niveau ' + r.need).join(' et '); else if (prog < a.prac.n) why = 'Pratique : ' + prog + ' / ' + a.prac.n + ' ' + a.prac.t; else if ((s.pts || 0) < a.cost) why = 'Il te faut ' + a.cost + ' points de compétence';
    return { have: false, reqs, prog, why, can: !why };
  }
  function advUp(s, k) { const a = ADV[k]; if (!a) return { ok: false, msg: 'Spécialisation inconnue.' }; const st = advState(s, k); if (st.have) return { ok: false, msg: 'Déjà acquise.' }; if (!st.can) return { ok: false, msg: st.why + '.' }; s.pts -= a.cost; s.ptsSpent = (s.ptsSpent || 0) + a.cost; s.skills.adv[k] = 1; const m = 'Spécialisation « ' + a.n + ' » acquise ! ' + a.d; s.skillNotes.push(m); log(s, 'good', m); bump(s); return { ok: true, name: a.n }; }
  function xpInfo(s) { const L = levelOf(s.xp); const acq = Object.keys(SKILLS).filter(k => skillLevel(s, k) > 0).length + Object.keys(ADV).filter(k => hasAdv(s, k)).length; return { lvl: L.lvl, into: L.into, need: L.need, xp: s.xp || 0, pts: s.pts || 0, spent: s.ptsSpent || 0, acq, total: Object.keys(SKILLS).length + Object.keys(ADV).length }; }
  function skillList(s) { return Object.keys(SKILLS).map(k => { const d = SKILLS[k], st = skillState(s, k); return { k, n: d.n, cat: d.cat, lv: skillLevel(s, k), max: d.max, d: d.d, use: s.skills.use[k] || 0, how: d.how, unit: d.unit, req: d.req, st, locked: skillLevel(s, k) === 0 }; }); }
  function advList(s) { return Object.keys(ADV).map(k => ({ k, n: ADV[k].n, cat: ADV[k].cat, d: ADV[k].d, cost: ADV[k].cost, st: advState(s, k), prac: ADV[k].prac })); }
  function takeNotes(s) { const o = s.skillNotes || []; s.skillNotes = []; const av = o.filter(m => m.indexOf('Compétence disponible') === 0), rest = o.filter(m => m.indexOf('Compétence disponible') !== 0); if (av.length < 2) return o; const names = av.map(m => (m.match(/« (.+?) »/) || [])[1]).filter(Boolean); return rest.concat(['' + av.length + ' compétences disponibles : ' + names.join(', ') + ' (1 point chacune).']); }
  function boutureCheck(s, i) {
    const c = s.grid[i]; if (!c || c.treille) return { ok: false, msg: 'Choisis une plante.' }; const lv = skillLevel(s, 'bouture'); if (lv < 1) return { ok: false, msg: 'Débloque la compétence Bouture dans « Mon jardinier ».' };
    const p = P[c.pid]; if (!['vivace', 'continue'].includes(p.kind) || p.strate === 'Arbre') return { ok: false, msg: p.name + ' ne se bouture pas (annuelle ou arbre : essaie la greffe pour les arbres).' };
    const st = phase(c).stage; if (st === 'graine' || st === 'pousse') return { ok: false, msg: 'Trop jeune : attends qu’elle ait grandi.' };
    const gap = [0, 45, 30, 20][lv], left = gap - (s.day - (c.cutDay == null ? -999 : c.cutDay)); if (left > 0) return { ok: false, msg: 'Elle se remet de la dernière bouture : encore ' + left + ' jours.' };
    { const pn = potNeed(s); if (pn) return { ok: false, msg: pn }; }
    return { ok: true, lv };
  }
  /* boutures : le brin met plusieurs jours à raciner dans la serre, puis on le récupère en pot */
  const CUT_DAYS = [0, 4, 3, 2], CUT_MAX = 3;
  function cutsOf(s) { if (!s.cuts) s.cuts = []; return s.cuts; }
  function cutReady(s, c) { return s.day >= c.ready; }
  function cutsReady(s) { return cutsOf(s).filter(c => cutReady(s, c)).length; }
  function bouturer(s, i) { const ck = boutureCheck(s, i); if (!ck.ok) return ck; if (cutsOf(s).length >= CUT_MAX) return { ok: false, msg: 'Les ' + CUT_MAX + ' places de bouturage sont occupées : récupère celles qui sont prêtes.' }; const c = s.grid[i], p = P[c.pid], n = ck.lv >= 3 ? 2 : 1, days = CUT_DAYS[ck.lv]; potUse(s); c.cutDay = s.day; c.health = Math.max(40, c.health - 6); cutsOf(s).push({ pid: p.id, n, day: s.day, ready: s.day + days }); { const g = gqInit(s); g.cnt.cut = (g.cnt.cut || 0) + 1; } log(s, 'good', 'Bouture de ' + p.name.toLowerCase() + ' mise en pot dans la serre : prête dans ' + days + ' jours.'); gainSkill(s, 'bouture', 3); bump(s, 'bouture'); return { ok: true, n, name: p.name, days }; }
  function collectCut(s, k) { const L = cutsOf(s), c = L[k]; if (!c) return { ok: false, msg: 'Introuvable.' }; if (!cutReady(s, c)) return { ok: false, msg: 'Elle n’a pas encore raciné : encore ' + (c.ready - s.day) + ' jour' + (c.ready - s.day > 1 ? 's' : '') + '.' }; L.splice(k, 1); s.cards[c.pid] = (s.cards[c.pid] || 0) + c.n; log(s, 'good', 'Bouture prête : ' + c.n + ' carte' + (c.n > 1 ? 's' : '') + ' de ' + P[c.pid].name.toLowerCase() + ' en pot.'); return { ok: true, n: c.n, name: P[c.pid].name, pid: c.pid }; }
  function collectCuts(s) { let n = 0; for (let k = cutsOf(s).length - 1; k >= 0; k--) { if (cutReady(s, s.cuts[k])) { const r = collectCut(s, k); if (r.ok) n += r.n; } } return n; }
  /* semis : 3 godets à la fois dans la serre, bien plus lents que les boutures */
  const SEM_MAX = 3, semMax = s => s.nurs ? 6 + 3 * Math.min(2, (s.mats && s.mats.nursery) || 0) + (voie(s, 'gardiens', 5) ? 3 : 0) : SEM_MAX, SEM_DAYS = p => (['Arbre'].includes(p.strate) ? 16 : p.strate === 'Arbuste' || p.strate === 'Grimpante' ? 12 : 8);
  function semsOf(s) { if (!s.sems) s.sems = []; return s.sems; }
  /* mode peuples : la levée se compte en minutes réelles (1 jour de levée = 1 minute), les 3 premiers semis en 1 minute */
  /* levée en minutes réelles : herbacées 2 min, arbustes et grimpantes 4 min, arbres et noyaux 8 min ; les 3 premiers semis lèvent en 1 minute ; la compétence des Gardiens retire un quart du temps */
  const GERM_MIN = { 1: 2, 2: 4, 3: 8 };
  function germMins(s, p) { return Math.max(1, Math.round(GERM_MIN[germDays(p)] * (voie(s, 'gardiens') && p.strate !== 'Herbacée' ? .75 : 1))); }
  function semRt(s, m) { return Date.now() + 60000 * (((gqInit(s).cnt.sem || 0) < 3) ? 1 : Math.max(1, m)); }
  /* frigo de la nursery : la stratification. Les graines et noyaux d'arbres et d'arbustes de climat tempéré lèvent seulement après un passage au froid. */
  function needsStrat(p) { return !!p && p.gel < -1 && ((p.strate === 'Arbre' || p.strate === 'Arbuste') && p.kind !== 'annuelle' || seedKind(p) === 'noyau'); }
  const fridgeOf = s => s.frigo || (s.frigo = []), fridgeMax = s => 4 + 2 * Math.min(2, (s.mats && s.mats.nursery) || 0), STRAT_DAYS = 20;
  const stratFree = s => (gqInit(s).cnt.sem || 0) < 3;
  function stratMins(s, p) { return (gqInit(s).cnt.frigo || 0) < 1 ? 1 : (p.strate === 'Arbre' || seedKind(p) === 'noyau' ? 10 : 6); }
  function fridgeReady(s, c) { return c.rt ? Date.now() >= c.rt : s.day >= c.ready; }
  function fridgeReadyCount(s) { return fridgeOf(s).filter(c => fridgeReady(s, c)).length; }
  function fridgePut(s, pid, src) {
    const p = P[pid]; if (!s.nurs) return { ok: false, msg: 'Pas de nursery ici.' };
    if (!p || !(s.seeds && s.seeds[pid] > 0)) return { ok: false, msg: 'Tu n’as plus cette graine.' };
    if (!needsStrat(p)) return { ok: false, msg: 'Cette graine n’a pas besoin de froid : sème-la directement.' };
    if (fridgeOf(s).length >= fridgeMax(s)) return { ok: false, msg: 'Le frigo est plein (' + fridgeMax(s) + ' places) : sème d’abord les graines qui sont prêtes.' };
    const m = stratMins(s, p), from = takeSeed(s, pid, src);
    fridgeOf(s).push({ pid, src: from, day: s.day, ready: s.day + STRAT_DAYS, rt: s.yali ? Date.now() + 60000 * m : 0, t0: Date.now() });
    const g = gqInit(s); g.cnt.frigo = (g.cnt.frigo || 0) + 1; log(s, 'good', 'Tu mets ' + (seedKind(p) === 'noyau' ? 'le noyau' : 'la graine') + ' de ' + p.name.toLowerCase() + ' au frigo : il lui faut du froid pour se réveiller (stratification).'); gainXp(s, 3); bump(s, 'frigo');
    return { ok: true, name: p.name, mins: s.yali ? m : 0, days: STRAT_DAYS };
  }
  function semReady(s, c) { return s.day >= c.ready || !!(c.rt && Date.now() >= c.rt); }
  function semsReady(s) { return semsOf(s).filter(c => semReady(s, c)).length; }
  function semisCheck(s, i) {
    const c = s.grid[i]; if (!c || c.treille || !P[c.pid]) return { ok: false, msg: 'Choisis une plante.' };
    const p = P[c.pid], st = phase(c).stage; if (st === 'graine' || st === 'pousse') return { ok: false, msg: 'Trop jeune : attends qu’elle ait grandi pour récolter des graines.' };
    const left = 25 - (s.day - (c.semDay == null ? -999 : c.semDay)); if (left > 0) return { ok: false, msg: 'Graines déjà prélevées : encore ' + left + ' jours.' };
    { const pn = potNeed(s); if (pn) return { ok: false, msg: pn }; }
    return { ok: true, days: SEM_DAYS(p) };
  }
  function semer(s, i) {
    const ck = semisCheck(s, i); if (!ck.ok) return ck; if (semsOf(s).length >= semMax(s)) return { ok: false, msg: 'Les ' + semMax(s) + ' godets de semis sont occupés : récupère ceux qui sont prêts.' };
    const c = s.grid[i], p = P[c.pid]; potUse(s); c.semDay = s.day; semsOf(s).push({ pid: p.id, src: 'mere', n: 1, day: s.day, ready: s.day + ck.days, rt: s.yali ? semRt(s, germMins(s, p)) : 0 }); log(s, 'good', 'Semis de ' + p.name.toLowerCase() + ' en godet dans la serre : levée dans ' + ck.days + ' jours.'); gainXp(s, 4); bump(s, 'semis'); return { ok: true, name: p.name, days: ck.days };
  }
  function sowSeed(s, pid, src) {
    if (!s.nurs) return { ok: false, msg: 'Pas de graines à semer ici.' }; const p = P[pid];
    let fk = -1; const cold = needsStrat(p) && !stratFree(s);
    if (cold) { fk = fridgeOf(s).findIndex(c => c.pid === pid && fridgeReady(s, c)); if (fk < 0) return { ok: false, msg: fridgeOf(s).some(c => c.pid === pid) ? 'Cette graine est encore au frigo : elle a besoin d’un peu plus de froid.' : 'Cette graine a besoin de froid pour germer : mets-la d’abord au frigo de la nursery (stratification).' }; }
    else if (!p || !(s.seeds && s.seeds[pid] > 0)) return { ok: false, msg: 'Tu n’as plus cette graine.' };
    if (semsOf(s).length >= semMax(s)) return { ok: false, msg: 'Les ' + semMax(s) + ' godets de la nursery sont occupés : récupère ceux qui ont germé.' };
    if (!((s.mats.godet || 0) > 0)) return { ok: false, msg: 'Il te faut un godet (boutique, « Atelier et serres »).' };
    const d = Math.max(1, germDays(p) - (voie(s, 'gardiens') ? 1 : 0)); const from = fk >= 0 ? fridgeOf(s).splice(fk, 1)[0].src : takeSeed(s, pid, src); s.mats.godet--; semsOf(s).push({ pid, src: from, n: 1, day: s.day, ready: s.day + d, rt: s.yali ? semRt(s, germMins(s, p)) : 0 });
    { const g = gqInit(s); g.cnt.sem = (g.cnt.sem || 0) + 1;  if (s.yali && !(s.met && s.met.semeurs)) learnTrad(s, 'semeurs'); } log(s, 'good', 'Tu sèmes ' + (seedKind(p) === 'noyau' ? 'le noyau' : 'la graine') + ' de ' + p.name.toLowerCase() + ' en godet : elle germe dans ' + (s.yali ? Math.max(1, Math.round((semsOf(s)[semsOf(s).length - 1].rt - Date.now()) / 60000)) + ' minute' : d + ' jour') + (d > 1 && !s.yali ? 's' : '') + '.'); gainXp(s, 4); bump(s, 'semis'); return { ok: true, name: p.name, days: d, mins: s.yali ? Math.max(1, Math.round((semsOf(s)[semsOf(s).length - 1].rt - Date.now()) / 60000)) : 0 };
  }
  function collectSem(s, k) { const L = semsOf(s), c = L[k]; if (!c) return { ok: false, msg: 'Introuvable.' }; if (!semReady(s, c)) return { ok: false, msg: 'Ça n’a pas encore levé : encore ' + (c.ready - s.day) + ' jour' + (c.ready - s.day > 1 ? 's' : '') + '.' }; L.splice(k, 1); s.cards[c.pid] = (s.cards[c.pid] || 0) + c.n; log(s, 'good', 'Semis levé : ' + c.n + ' carte de ' + P[c.pid].name.toLowerCase() + ' en pot.'); return { ok: true, n: c.n, name: P[c.pid].name, pid: c.pid }; }
  function collectSems(s) { let n = 0; for (let k = semsOf(s).length - 1; k >= 0; k--) if (semReady(s, s.sems[k])) { const r = collectSem(s, k); if (r.ok) n += r.n; } return n; }
  /* fabrications au bois (bûches de la forêt et des trognes) : abris pour la faune et broyat pour pailler */
  const FAB_BOIS = {
    hotel: { n: 'Hôtel à insectes', wood: 3, mat: 'hotel', q: 1, d: 'Abeilles sauvages, coccinelles et chrysopes y passent l’hiver, puis pollinisent et mangent les pucerons.' },
    boismort: { n: 'Tas de bois mort', wood: 2, mat: 'boismort', q: 1, d: 'Le refuge des hérissons, des carabes et des orvets, qui mangent les limaces.' },
    broyat: { n: 'Broyat de branches', wood: 2, mat: 'paillage', q: 3, d: 'Les petites branches broyées font un paillage qui nourrit les champignons du sol.' }
  };
  function fabWood(s, k) {
    const r = FAB_BOIS[k]; if (!r) return { ok: false, msg: 'Fabrication inconnue.' };
    if ((s.wood || 0) < r.wood) return { ok: false, msg: 'Il te faut ' + r.wood + ' bûches : ramasse du bois mort en forêt ou taille une trogne.' };
    s.wood = r2((s.wood || 0) - r.wood); s.mats[r.mat] = (s.mats[r.mat] || 0) + r.q; log(s, 'good', 'Fabriqué : ' + r.n.toLowerCase() + (r.q > 1 ? ' (' + r.q + ' paillages)' : '') + '.'); gainSkill(s, 'fabrication', 1); bump(s); return { ok: true, n: r.n };
  }
  function craft(s, k) {
    const r = RECIPES[k]; if (!r) return { ok: false, msg: 'Recette inconnue.' }; const lv = skillLevel(s, 'fabrication');
    if (lv < r.lvl) return { ok: false, msg: lv < 1 ? (s.maxPlantings || 0) >= SKILLS.fabrication.req ? 'Apprends d’abord la compétence Fabrication : il faut 1 point de compétence.' : 'Compétence Fabrication : disponible après ' + SKILLS.fabrication.req + ' plantations.' : 'Il faut le niveau ' + r.lvl + ' en Fabrication.' };
    if (k === 'cuve' && (s.cuves || 0) + (s.mats.cuve || 0) >= 4) return { ok: false, msg: 'Tu as déjà 4 cuves.' };
    for (const m of ['paillage', 'compost']) if ((r[m] || 0) > (s.mats[m] || 0)) return { ok: false, msg: 'Il te manque du ' + m + '.' };
    for (const m of ['paillage', 'compost']) s.mats[m] -= r[m] || 0; s.mats[k] = (s.mats[k] || 0) + 1; log(s, 'good', 'Fabriqué : ' + k + '.'); gainSkill(s, 'fabrication', 2); bump(s, 'fab'); return { ok: true };
  }
  function greffeCheck(s, i) {
    const c = s.grid[i]; if (!c || c.treille) return { ok: false, msg: 'Choisis un arbre ou un arbuste.' }; const lv = skillLevel(s, 'greffe'); if (lv < 1) return { ok: false, msg: 'Débloque la compétence Greffe dans « Mon jardinier ».' };
    const p = P[c.pid]; if (!['Arbre', 'Arbuste'].includes(p.strate) || !(p.kg > 0)) return { ok: false, msg: 'On greffe un arbre ou un arbuste fruitier.' };
    if (c.grafted) return { ok: false, msg: 'Déjà greffé.' }; if (!(s.mats.compost > 0)) return { ok: false, msg: 'Il faut 1 compost pour souder la greffe.' };
    return { ok: true, lv };
  }
  function greffer(s, i) { const ck = greffeCheck(s, i); if (!ck.ok) return ck; const c = s.grid[i], p = P[c.pid]; s.mats.compost--; c.grafted = ck.lv; c.g = Math.min(maturity(p), c.g + maturity(p) * [0, .15, .25, .35][ck.lv]); log(s, 'good', p.name + ' greffé : plus de fruits, et plus vite.'); gainSkill(s, 'greffe', 4); bump(s, 'greffe'); return { ok: true, name: p.name }; }
  function useSavoir(s) { if (!(s.mats.savoir > 0)) return { ok: false, msg: 'Plus de carte Savoir.' }; s.mats.savoir--; return { ok: true, r: learn(s) }; }
  function preserve(s, pid, kind) {
    if (!hasAtel(s)) return { ok: false, msg: 'Construis d’abord l’atelier.' };
    const JK = JARKG[Math.max(1, skillLevel(s, 'transformation'))], DC = DRYCAP[Math.max(1, skillLevel(s, 'sechage'))];
    const fresh = s.stock.filter(it => it.pid === pid && !it.keep), tot = fresh.reduce((a, b) => a + b.kg, 0); if (tot <= 0.004) return { ok: false, msg: 'Rien de frais à transformer.' };
    let kg = tot, jars = 0;
    if (kind === 'bocal') { jars = Math.min(s.mats.bocaux || 0, Math.ceil(tot / JK - 1e-9)); if (jars <= 0) return { ok: false, msg: 'Plus de bocaux : joue une carte Bocaux.' }; kg = Math.min(tot, jars * JK); jars = Math.ceil(kg / JK - 1e-9); s.mats.bocaux -= jars; }
    else { if (!s.sechoir) return { ok: false, msg: 'Installe d’abord le séchoir.' }; const used = s.dryDay === s.day ? s.dryKg : 0, left = DC - used; if (left <= 0.004) return { ok: false, msg: 'Le séchoir est plein pour aujourd’hui (' + DC + ' kg par jour).' }; kg = Math.min(tot, left); s.dryDay = s.day; s.dryKg = r2(used + kg); }
    kg = r2(kg); let need = kg; for (const it of fresh.sort((a, b) => a.day - b.day)) { if (need <= 0) break; const t = Math.min(it.kg, need); it.kg = r2(it.kg - t); need = r2(need - t); }
    s.stock = s.stock.filter(it => it.kg > 0.004); if (!s.jobs) s.jobs = []; const dd = jobDays(s, PJ[kind === 'bocal' ? 'bocal' : 'sec'].days); s.jobs.push({ k: kind === 'bocal' ? 'bocal' : 'sec', pk: 1, pid, name: P[pid].name, kg, jars, day: s.day, ready: s.day + dd, n: 1 });
    log(s, 'good', (kind === 'bocal' ? 'Mise en bocaux : ' : 'Séchage : ') + kg.toFixed(2).replace('.', ',') + ' kg de ' + P[pid].name.toLowerCase() + ' lancé(e). À récupérer à l’atelier dans ' + dd + ' jours.'); gainSkill(s, kind === 'bocal' ? 'transformation' : 'sechage', 2); bump(s, 'preserve'); return { ok: true, kg, jars, name: P[pid].name, days: dd };
  }
  // ----- transformations différées de l'atelier : on lance aujourd'hui, on récupère demain, le produit va au cellier -----
  const FRUITP = p => p && p.kg > 0 && ['Arbre', 'Arbuste', 'Grimpante'].includes(p.strate), LEGP = p => p && p.kg > 0 && ['Racine', 'Herbacée'].includes(p.strate);
  const TF = {
    confiture: { n: 'Confiture', e: '🍓', kg: .5, jar: 1, ok: FRUITP, d: 'Fruits cuits en pot', joy: 6, shelf: 400, days: 3 },
    sirop: { n: 'Sirop', e: '🍯', kg: .4, jar: 1, ok: p => FRUITP(p) || (p && p.strate === 'Couvre-sol' && p.kg > 0), d: 'Fruits ou herbes en bouteille', joy: 5, shelf: 400, days: 2 },
    pickles: { n: 'Pickles', e: '🥒', kg: .4, jar: 1, ok: LEGP, d: 'Légumes au vinaigre', joy: 5, shelf: 400, days: 3 },
    dessert: { n: 'Dessert', e: '🥧', kg: .3, jar: 0, ok: FRUITP, d: 'Tarte ou compote (2 œufs ou un peu de miel)', joy: 10, shelf: 5, days: 1 },
    tisane: { n: 'Tisane séchée', e: '🍵', kg: .12, jar: 0, ok: p => p && p.strate === 'Couvre-sol' && p.kg > 0, d: 'Herbes séchées au séchoir', joy: 4, shelf: 400, sechoir: true, days: 3 }
  };
  const PJ = { bocal: { n: 'Mise en bocaux', e: '🫙', days: 3 }, sec: { n: 'Séchage', e: '🌿', days: 3 } };
  const jobDays = (s, d) => Math.max(1, d - (skillLevel(s, 'transformation') >= 3 ? 1 : 0));
  const tfUsed = s => (s.jobs || []).filter(j => !j.pk).length;
  const jobInfo = j => TF[j.k] || PJ[j.k] || { n: j.k, e: '⏳' };
  const jobLeft = (s, j) => Math.max(0, j.ready - s.day);
  const tfSlots = s => 2 + Math.max(1, skillLevel(s, 'transformation'));
  function tfOptions(s) {
    const fresh = {}; s.stock.forEach(it => { if (!it.keep) fresh[it.pid] = (fresh[it.pid] || 0) + it.kg; });
    const out = [], free = tfUsed(s) < tfSlots(s);
    Object.keys(TF).forEach(k => { const t = TF[k]; Object.keys(fresh).map(Number).filter(id => P[id] && t.ok(P[id]) && fresh[id] >= t.kg - .004).forEach(id => { let why = null; if (!hasAtel(s)) why = 'Pas d’atelier'; else if (!free) why = 'Atelier plein'; else if (t.jar && !(s.mats.bocaux >= t.jar)) why = 'Plus de bocaux'; else if (t.sechoir && !s.sechoir) why = 'Il faut le séchoir'; else if (k === 'dessert' && !((s.eggs || 0) >= 2 || (s.honey || 0) >= .08)) why = 'Il faut 2 œufs ou du miel'; out.push({ k, pid: id, name: P[id].name, kg: t.kg, have: r2(fresh[id]), why }); }); });
    if (s.sechoir && (s.fleurs || 0) >= .05) out.push({ k: 'tisane', pid: 'fleurs', name: 'Fleurs comestibles', kg: .05, have: r2(s.fleurs), why: tfUsed(s) < tfSlots(s) ? null : 'Atelier plein' });
    return out;
  }
  function startJob(s, k, pid) {
    const t = TF[k]; if (!t) return { ok: false, msg: 'Recette inconnue.' }; if (!hasAtel(s)) return { ok: false, msg: 'Construis d’abord l’atelier.' }; if (!s.jobs) s.jobs = [];
    if (tfUsed(s) >= tfSlots(s)) return { ok: false, msg: 'L’atelier est plein : récupère d’abord les préparations prêtes.' };
    if (t.sechoir && !s.sechoir) return { ok: false, msg: 'Installe d’abord le séchoir.' }; if (t.jar && !(s.mats.bocaux >= t.jar)) return { ok: false, msg: 'Plus de bocaux : joue une carte Bocaux.' };
    if (k === 'dessert' && !((s.eggs || 0) >= 2 || (s.honey || 0) >= .08)) return { ok: false, msg: 'Il faut 2 œufs ou un peu de miel.' };
    let name;
    if (pid === 'fleurs') { if (!((s.fleurs || 0) >= t.kg - .004)) return { ok: false, msg: 'Pas assez de fleurs.' }; s.fleurs = r2(s.fleurs - t.kg); name = 'Fleurs comestibles'; }
    else { const fresh = s.stock.filter(it => it.pid === pid && !it.keep), tot = fresh.reduce((a, b) => a + b.kg, 0); if (!P[pid] || !t.ok(P[pid]) || tot < t.kg - .004) return { ok: false, msg: 'Pas assez de ' + (P[pid] ? P[pid].name.toLowerCase() : 'récolte') + ' frais.' }; let need = t.kg; for (const it of fresh.sort((a, b) => a.day - b.day)) { if (need <= 0) break; const x = Math.min(it.kg, need); it.kg = r2(it.kg - x); need = r2(need - x); } s.stock = s.stock.filter(it => it.kg > .004); name = P[pid].name; }
    if (t.jar) s.mats.bocaux -= t.jar; if (k === 'dessert') { if ((s.eggs || 0) >= 2) s.eggs -= 2; else s.honey = r2(s.honey - .08); }
    const job = { k, pid, name, day: s.day, ready: s.day + jobDays(s, t.days || 1), n: skillLevel(s, 'transformation') >= 3 ? 2 : 1 }; s.jobs.push(job);
    log(s, 'good', t.n + ' lancé(e) : ' + name.toLowerCase() + '. À récupérer à l’atelier dans ' + (job.ready - s.day) + ' jour' + (job.ready - s.day > 1 ? 's' : '') + '.'); gainSkill(s, t.sechoir ? 'sechage' : 'transformation', 2); bump(s, 'preserve'); return { ok: true, job };
  }
  function jobsReady(s) { return (s.jobs || []).filter(j => j.ready <= s.day); }
  function collectJobs(s) {
    const r = jobsReady(s); if (!r.length) return { ok: false, msg: 'Rien n’est encore prêt.' }; if (!s.cellar) s.cellar = [];
    r.forEach(j => { if (j.pk) { s.stock.push({ pid: j.pid, kg: j.kg, day: s.day, keep: j.k }); return; } const ex = s.cellar.find(x => x.k === j.k && x.pid === j.pid && s.day - x.day < 1000 && !(j.k === 'dessert' && x.day !== s.day)); if (ex) ex.n += j.n; else s.cellar.push({ k: j.k, pid: j.pid, name: j.name, n: j.n, day: s.day }); });
    s.jobs = s.jobs.filter(j => j.ready > s.day); gainXp(s, 4 * r.length); log(s, 'good', r.length + ' préparation' + (r.length > 1 ? 's' : '') + ' récupérée' + (r.length > 1 ? 's' : '') + ' (cellier ou garde-manger).'); return { ok: true, items: r };
  }
  function useCellar(s, i) {
    const x = (s.cellar || [])[i]; if (!x) return { ok: false, msg: 'Introuvable.' }; const t = TF[x.k], v = t ? t.joy : 4; s.family.forEach(f => { f.joy = Math.min(100, f.joy + v); });
    x.n--; if (x.n <= 0) s.cellar.splice(i, 1); gainXp(s, 3); gainSkill(s, 'cuisine', 1); log(s, 'good', (t ? t.n : 'Produit') + ' servi(e) à la famille : tout le monde est content.'); return { ok: true, v, name: x.name, k: x.k };
  }
  /* Grand livre du vivant (Tanière du Savoir) : chaque association bénéfique observée dans le jardin est inscrite une fois pour toutes. Renvoie le nombre de nouvelles entrées. */
  function livreUpdate(s) {
    const L = s.livre = s.livre || {}; let n = 0;
    s.grid.forEach((c, i) => { if (!c || c.treille) return; synergy(s, i).notes.forEach(nt => { if (nt.t !== 'good' || nt.text in L || Object.keys(L).length >= 400) return; L[nt.text] = s.day; n++; }); });
    return n;
  }
  /* Laboratoire d’expérimentation : ce que deux espèces voisines se font, selon les mêmes règles que le jardin. */
  function laboNotes(a, b) {
    const out = [], eff = (p, q) => {
      if (p.id === q.id) return;
      if (q.tags.includes('azote') && p.tags.includes('gourmand')) out.push({ t: 'good', text: q.name + ' fixe l’azote de l’air : ' + p.name + ' en profite.' });
      if (q.tags.includes('mellifere') && (p.kind === 'vivace' || (p.tags.includes('gourmand') && p.kg >= 1))) out.push({ t: 'good', text: q.name + ' attire les pollinisateurs : plus de fruits pour ' + p.name + '.' });
      if (q.tags.includes('repulsif')) out.push({ t: 'good', text: q.name + ' (odeur forte) éloigne une partie des ravageurs.' });
      if (q.strate === 'Couvre-sol') out.push({ t: 'good', text: q.name + ' couvre le sol : il garde l’humidité, tu arroses moins.' });
      if (q.tags.includes('mulch')) out.push({ t: 'good', text: q.name + ' nourrit le sol quand on la fauche.' });
      if (p.strate === 'Grimpante' && q.strate === 'Arbre') out.push({ t: 'good', text: q.name + ' sert de tuteur : ' + p.name + ' grimpe sur son tronc.' });
    };
    eff(a, b); eff(b, a);
    if (a.strate === 'Arbre' && b.strate === 'Arbre' && a.id !== b.id) out.push({ t: 'bad', text: 'Deux arbres côte à côte se disputent lumière et eau.' });
    return out;
  }
  function laboRecord(s, ida, idb) {
    const a = P[ida], b = P[idb]; if (!a || !b) return { ok: false, notes: [], nouveaux: 0 };
    const notes = laboNotes(a, b), L = s.livre = s.livre || {}; let nouveaux = 0;
    notes.forEach(nt => { if (nt.t === 'good' && !(nt.text in L) && Object.keys(L).length < 400) { L[nt.text] = s.day; nouveaux++; } });
    return { ok: true, notes, nouveaux };
  }
  /* Savoir de la communauté : paliers d’associations inscrites, récompense unique en ginkgos. */
  const LIVRE_PALIERS = [[5, 2], [15, 3], [30, 5], [60, 8], [100, 12]];
  function livreClaim(s) {
    const n = Object.keys(s.livre || {}).length; s.livreRw = s.livreRw || {}; let g = 0;
    LIVRE_PALIERS.forEach(([k, v]) => { if (n >= k && !s.livreRw[k]) { s.livreRw[k] = 1; g += v; } });
    if (s.yali) { if (g) gainXp(s, g * 10); return 0; } if (g) s.feves = (s.feves || 0) + g; return g;
  }
  function guildPlan(s) {
    if (!(s.mats.plan > 0)) return { ok: false, msg: 'Plus de plan de guilde.' };
    let best = null; const m = dateOf(s.day).m;
    s.grid.forEach((c, i) => {
      if (!c || c.treille || P[c.pid].strate !== 'Arbre') return; const st = new Set(), sp = new Set(); let az = P[c.pid].tags.includes('azote'), po = false, free = [];
      for (const j of neigh(i, s)) { const n = s.grid[j]; if (!n) { if (isActive(s, j)) free.push(j); continue; } if (n.treille) continue; const q = P[n.pid]; if (GSTR.includes(q.strate) && q.id !== c.pid) { st.add(q.strate); sp.add(q.id); if (q.tags.includes('azote')) az = true; if (q.tags.includes('mellifere') || q.tags.includes('repulsif')) po = true; } }
      const done = st.size >= 4 && sp.size >= 5, score = (done ? -50 : 0) + st.size * 4 + sp.size + Math.min(free.length, 4) * 1.5; if (!best || score > best.score) best = { score, i, st, sp, az, po, free, done };
    });
    if (!best) { s.mats.plan--; bump(s); return { ok: true, noTree: true, trees: PA.filter(p => p.strate === 'Arbre' && p.kg > 0 && sowable(p, m) && p.id < CORE).slice(0, 4).map(p => p.name) }; }
    s.mats.plan--; bump(s);
    const missing = GSTR.filter(x => !best.st.has(x)), owned = Object.keys(s.cards).map(Number), sug = {};
    missing.forEach(st => { const mine = owned.map(id => P[id]).filter(p => p.strate === st).slice(0, 2).map(p => p.name + ' (dans ta réserve)'); const more = PA.filter(p => p.strate === st && p.id < CORE && p.rarete !== 'Rare' && sowable(p, m)).slice(0, 3).map(p => p.name); sug[st] = mine.concat(more).slice(0, 3); });
    return { ok: true, center: best.i, name: P[s.grid[best.i].pid].name, have: [...best.st], missing, speciesHave: best.sp.size, needStrata: Math.max(0, 4 - best.st.size), needSpecies: Math.max(0, 5 - best.sp.size), azote: best.az, pollin: best.po, free: best.free, suggest: sug, done: best.done };
  }

  // ----- bulles de vie : chaque guilde complète (tous ses emplacements plantés) entoure son lieu d'un halo ; plus la guilde choisie est grande, plus le halo l'est -----
  const HALO_K = 2.8, HALO_W = { 3: 1, 5: 2, 7: 3 }, MABU_CIBLE = 24;
  function lifeHalos(s) {
    const out = []; if (!s || !s.spots) return out;
    for (const sp of s.spots) {
      if (sp.t !== 'guild' || !SPOT_R[sp.n]) continue; const sl = slotsOf(sp); if (!sl || sp.cells.length !== sl.length) continue;
      let hs = 0, ok = true;
      let np = 0; /* un aménagement (nichoir, ruche, hôtel…) posé dans la guilde ne l’empêche pas d’être complète */
      for (const i of sp.cells) { const c = s.grid[i]; if (c && c.treille && c.furn) continue; if (!c || c.treille || !P[c.pid]) { ok = false; break; } hs += Math.max(0, Math.min(100, c.health)); np++; }
      if (!ok || !np) continue; const h = hs / np / 100;
      out.push({ id: sp.id, x: sp.x, z: sp.z, n: sp.n, v: h, r: SPOT_R[sp.n] * HALO_K * (.6 + .4 * h) });
    }
    return out;
  }
  /* ancienne règle (avant les haies) : toutes les guildes complètes comptaient ; gardée une fois pour conserver les pas déjà gagnés */
  function mabuOld(s) { let w = 0; for (const h of lifeHalos(s)) w += (HALO_W[h.n] || 1) * h.v; return Math.min(1, w / MABU_CIBLE); }
  /* part du chemin vers la première forêt (Białowieża ; le nom « mabu » du code date d'avant) : le plus grand réseau de guildes complètes reliées par des haies vivantes
     (petite guilde 1 pas, moyenne 2, grande 3, chaque haie 1 pas, pondérés par la santé). Une guilde sans haie ne compte plus. */
  function mabuProgress(s) { if (!s) return 0; if (s.mabuKeep == null && s.spots) s.mabuKeep = +mabuOld(s).toFixed(3); return Math.min(1, Math.max(s.mabuKeep || 0, corridorNet(s).w / MABU_CIBLE)); }

  /* ----- les forêts du monde : le premier corridor mène à Białowieża ; Mabu, la dernière, reste à trouver -----
     s.monde (facultatif) : { bia: jour où la forêt est reliée, vu: jour où l'arrivée a été vue, anc: 1 si le corridor était déjà relié avant cette version, alc : jour où cette forêt est reliée, neuf : forêt reliée à annoncer } */
  const FORETS = [
    { id: 'bia', nm: 'Białowieża', pays: 'Pologne et Biélorussie', type: 'forêt tempérée', lat: 52.7, lon: 23.9, txt: 'Chênes, tilleuls et bisons. On dit « bia-wo-vié-ja ».', indice: 'Il n’y gèle jamais et il y pleut beaucoup.' },
    { id: 'alc', nm: 'Los Alcornocales', pays: 'Espagne', type: 'forêt méditerranéenne', lat: 36.3, lon: -5.5, txt: 'Son défi : la sécheresse et le feu. Les chênes-lièges y poussent avec l’aide des habitants.', indice: 'Elle pousse sur une montagne isolée.' },
    { id: 'kom', nm: 'Komi', pays: 'Russie', type: 'forêt boréale', lat: 63, lon: 58.5, txt: 'Son défi : un froid long et un été très court. Les pins, les épicéas et les mélèzes y règnent.', indice: 'Un tout petit caméléon ne vit que là.' }];
  const LIEUX = { jardin: 'ton premier jardin', alc: 'Los Alcornocales', kom: 'Komi' }, lieuOf = s => s && s.lieu || 'jardin';
  /* le guide sur place : une mission à la fois. Chaque guide est un Guildéon, l'esprit de son biotope (décision de Yali) ; Guildéon est celui du premier jardin. Dessins : PARURE dans monde.js. Jara (le ciste, en espagnol) : choisi par Yali. Zarni (« en or », en komi) : gardé après le « Oui » de Yali. */
  const GUIDES = { kom: { n: 'Zarni', r: 'Guildéon, esprit de la taïga', d: 'Veille sur les élans et sur les pins de Komi. Dort un peu, l’hiver, sous la neige.', tips: ['La neige est une couverture : laisse-la sur tes plantes. Prépare tes graines en attendant.', 'La neige fond et arrose tout. C’est le moment de planter.', 'L’été est court et les jours sont très longs. Plante vite, et garde du paillage : une gelée peut revenir.', 'Le froid arrive. Plante encore quelques arbres, puis laisse la neige faire le reste.'],
    q: [
      { id: 'pin', t: 'Plante un pin de Sibérie', say: 'C’est le grand pin de cette forêt. Ses pignons nourrissent les oiseaux et les gens.', need: 1, have: s => vivants(s).filter(c => P[c.pid].name === 'Pin de Sibérie').length, rw: { paillage: 4 }, go: 'c-plant' },
      { id: 'baies', t: 'Plante 3 arbustes du pays', say: 'Myrtille, airelle, framboise : elles mûrissent pendant le court été.', need: 3, have: s => vivants(s).filter(c => P[c.pid].strate === 'Arbuste' && duPays(s, c.pid)).length, rw: { compost: 2 }, go: 'c-plant' },
      { id: 'abri', t: 'Abrite 3 petites plantes près d’un arbre', say: 'Un arbre coupe le vent et garde un peu de chaleur la nuit.', need: 3, have: s => s.grid.filter((c, i) => c && !c.treille && P[c.pid] && P[c.pid].strate !== 'Arbre' && shadeOf(s, i, P[c.pid])).length, rw: { paillage: 4 }, go: 'c-plant' },
      { id: 'dix', t: 'Fais vivre 10 plantes du pays', say: 'Elles savent dormir tout l’hiver et pousser très vite l’été.', need: 10, have: s => vivants(s).filter(c => duPays(s, c.pid)).length, rw: { compost: 3 }, go: 'c-plant' },
      { id: 'haie', t: 'Relie une guilde par une haie', say: 'La grande forêt est toute proche. Une haie commence le chemin.', need: 1, have: s => corridorNet(s).h, rw: { paillage: 6 }, go: 'c-plant' }] },
    alc: { n: 'Jara', r: 'Guildéon, esprit de la forêt méditerranéenne', d: 'Veille sur les chênes-lièges de Los Alcornocales. Aime le soleil et l’odeur du ciste.', tips: ['L’hiver est la saison de la pluie : c’est le meilleur moment pour planter.', 'Au printemps, tout fleurit. Paille avant l’été.', 'L’été, il ne pleut presque pas. Arrose peu de plantes, mais arrose-les bien.', 'La pluie revient à l’automne : sème et plante de nouveau.'],
    q: [
      { id: 'liege', t: 'Plante un chêne-liège', say: 'C’est l’arbre de cette forêt. Son écorce épaisse le protège du feu.', need: 1, have: s => vivants(s).filter(c => P[c.pid].name === 'Chêne-liège').length, rw: { paillage: 4 }, go: 'c-plant' },
      { id: 'paille', t: 'Paille 5 plantes avant l’été', say: 'Ici, l’été est sec. Le paillage garde l’eau dans le sol.', need: 5, have: s => vivants(s).filter(c => c.mulch).length, rw: { compost: 2 }, go: 'c-mulch' },
      { id: 'maquis', t: 'Plante 3 arbustes du pays', say: 'Ciste, myrte, arbousier, lentisque : ils font de l’ombre au sol et nourrissent les oiseaux.', need: 3, have: s => vivants(s).filter(c => P[c.pid].strate === 'Arbuste' && duPays(s, c.pid)).length, rw: { paillage: 4 }, go: 'c-plant' },
      { id: 'dix', t: 'Fais vivre 10 plantes du pays', say: 'Elles sont nées avec la sécheresse : elles boivent peu.', need: 10, have: s => vivants(s).filter(c => duPays(s, c.pid)).length, rw: { compost: 3 }, go: 'c-plant' },
      { id: 'haie', t: 'Relie une guilde par une haie', say: 'La forêt est tout près. Une haie plantée le long d’une guilde commence le chemin.', need: 1, have: s => corridorNet(s).h, rw: { paillage: 6 }, go: 'c-plant' }] } };
  const vivants = s => s.grid.filter(c => c && !c.treille && P[c.pid]), guideOf = s => GUIDES[lieuOf(s)] || null;
  function guideMission(s) {
    const g = guideOf(s); if (!g || !(s.boosters > 0)) return null; const i = g.q.findIndex(q => !gqInit(s).claimed[lieuOf(s) + '_' + q.id]); if (i < 0) return null;
    const q = g.q[i], have = Math.min(q.need, q.have(s)); return { id: lieuOf(s) + '_' + q.id, t: g.n + ' : ' + q.t.charAt(0).toLowerCase() + q.t.slice(1), say: q.say, have, need: q.need, done: have >= q.need, claimed: false, rw: q.rw, label: rwLabel(q.rw), daily: false, go: q.go, chain: false, guide: true, num: i + 1, of: g.q.length };
  }
  const guideTip = s => { const g = guideOf(s); return g ? g.tips[saisonOf(dateOf(s.day).m)] : ''; };
  function monde(s) {
    /* lieu : clé du jardin de cette forêt (le premier jardin est celui de Białowieża) ; vue : on y a déjà un jardin ; voyage : on peut y aller maintenant */
    const m = s.monde || {}, ici = lieuOf(s), pas = x => Math.min(MABU_CIBLE, Math.floor(mabuProgress(x) * MABU_CIBLE + 1e-6));
    const F = FORETS.map(f => { const lieu = f.id === 'bia' ? 'jardin' : f.id, x = lieu === ici ? s : s.autres && s.autres[lieu]; return Object.assign({}, f, { lieu, etat: m[f.id] != null ? 'liee' : f.id === 'bia' ? 'but' : LIEUX[lieu] ? 'ouverte' : 'bientot', ici: lieu === ici, vue: !!x, voyage: !voyageWhy(s, lieu), pas: x ? pas(x) : 0 }); }), liees = F.filter(f => f.etat === 'liee');
    return { forets: m.bia != null ? F : F.slice(0, 1), liees, ici, total: 7, nbIndices: 6, indices: liees.map(f => f.indice).filter(Boolean), pas: pas(s), but: MABU_CIBLE };
  }
  /* vrai si la première forêt est reliée ; une forêt reliée le reste, même si le corridor recule ensuite. Dans une autre forêt, le corridor complet la relie à son tour (s.monde.neuf le signale). */
  function foretLink(s) {
    if (!s || !s.yali || !s.chosen) return false; const l = lieuOf(s);
    if (l !== 'jardin') { if (s.monde && s.monde[l] == null && mabuProgress(s) >= 1) { s.monde[l] = s.day; s.monde.neuf = l; s.mabuOk = s.day; } return true; }
    if (s.monde && s.monde.bia != null) return true;
    if (!s.mabuOk && mabuProgress(s) < 1) return false;
    s.monde = Object.assign({}, s.monde, { bia: s.day }); if (s.mabuOk) s.monde.anc = 1; else s.mabuOk = s.day; return true;
  }
  /* ----- le voyage : une partie peut avoir plusieurs jardins -----
     L'état actif reste une partie complète et ordinaire ; les autres jardins sont rangés dans s.autres[lieu], sans les champs du joueur.
     DU_JOUEUR : ce qui voyage avec lui. Tout autre champ appartient au jardin et reste sur place (plantes, ginkgos, matériel, animaux, colis, campagne). */
  const DU_JOUEUR = ['yali', 'nurs', 'chosen', 'chosenTrad', 'hero', 'gardener', 'trad', 'met', 'family', 'eaten', 'outfit', 'team', 'xp', 'pts', 'ptsSpent', 'skills', 'skillNotes', 'maxPlantings', 'rewarded', 'livre', 'livreRw', 'knowledge', 'lessons', 'disc', 'album', 'albumRw', 'snap', 'snapKinds', 'quizDone', 'quizN', 'mgBest', 'firstAnimal', 'firstAnimalSeen',
    'streak', 'lastActive', 'doneToday', 'actG', 'seedDay', 'seedClaim', 'seedGot', 'surp', 'surpH', 'sem7', 'dem', 'sauv', 'pochW', 'sendDay', 'sent', 'sendBonus', 'req', 'reqDone', 'prog', 'tuto', 'voieSeen', 'tribeSeen', 'ggAll', 'ftBulle', 'calV3', 'calAnchor', 'monde'];
  const VOYAGE_GR = 5;
  function voyageWhy(s, to) {
    if (!s || !s.yali || !s.chosen || s.demo || s.ftue === 1) return 'Termine d’abord tes premiers pas.';
    if (!s.monde || s.monde.bia == null) return 'Relie d’abord ton jardin à Białowieża.'; if (!LIEUX[to]) return 'Cette forêt n’est pas encore ouverte.'; return lieuOf(s) === to ? 'Tu es déjà ici.' : null;
  }
  /* graines : liste de pid (5 au plus). Retour : { ok, msg, s: nouvel état actif, neuf } ; l'état reçu n'est plus à utiliser ensuite. */
  function voyage(s, to, graines) {
    const msg = voyageWhy(s, to); if (msg) return { ok: false, msg }; const G5 = (graines || []).slice(0, VOYAGE_GR), n = {}; G5.forEach(p => { n[p] = (n[p] || 0) + 1; });
    if (Object.keys(n).some(p => !((s.seeds || {})[p] >= n[p]))) return { ok: false, msg: 'Il te manque une de ces graines.' };
    if (s.pq && s.pq.length) flushPlantQueue(s);
    const de = lieuOf(s), autres = Object.assign({}, s.autres), garde = autres[to], neuf = !garde, t = garde || newGame(); delete autres[to];
    Object.keys(n).forEach(p => { s.seeds[p] -= n[p]; if (!(s.seeds[p] > 0)) delete s.seeds[p]; });
    if (neuf) { /* une terre abîmée, sans parking ; la campagne reste au premier jardin */
      t.lieu = to; t.day = s.day; t.born = s.day; delete t.ftue; delete t.bitume; t.log = []; t.arcV = s.arcV; t.arcDone = true; t.act2Done = true; t.arcDoneDay = s.day; t.conseil = JSON.parse(JSON.stringify(s.conseil || []));
      const q = JSON.parse(JSON.stringify(gqInit(s))); ARC_CHAIN.concat(ACT2_CHAIN).forEach(id => { if (!q.claimed[id]) q.claimed[id] = s.day; }); t.gq = q; t.shopOpen = Object.assign({}, s.shopOpen);
    }
    const reste = Object.assign({}, s); delete reste.autres; reste.lieu = de;
    DU_JOUEUR.forEach(k => { delete reste[k]; if (s[k] !== undefined) t[k] = s[k]; else delete t[k]; });
    autres[de] = reste; t.autres = autres; t.lieu = to; fixSave(t); t.w = climate(t, t.day);
    Object.keys(n).forEach(p => addSeed(t, +p, n[p], 'jardin'));
    log(t, 'good', neuf ? 'Tu arrives à ' + LIEUX[to] + '. La terre est abîmée : tout est à replanter.' : 'Te revoilà : ' + LIEUX[to] + '.'); return { ok: true, s: t, neuf };
  }

  // ----- Guildéon : objectifs, guildes, bonus -----
  const GSTR = ['Arbuste', 'Herbacée', 'Racine', 'Grimpante', 'Couvre-sol'];
  function guildAt(s, i) {
    const c = s.grid[i]; if (!c || c.treille) return null; const p = P[c.pid]; if (p.strate !== 'Arbre') return null;
    const st = new Set(), sp = new Set(); let az = false, po = false, pr = false;
    for (const j of neigh(i, s)) { const n = s.grid[j]; if (!n || n.treille) continue; const q = P[n.pid]; if (GSTR.includes(q.strate) && q.id !== p.id) { st.add(q.strate); sp.add(q.id); if (q.tags.includes('azote')) az = true; if (q.tags.includes('mellifere')) po = true; if (q.tags.includes('repulsif')) pr = true; } }
    if (p.tags.includes('azote')) az = true;
    return st.size >= 4 && sp.size >= 5 ? { strata: st.size, species: sp.size, auto: az && (po || pr) } : null;
  }
  function guilds(s) { let n = 0, auto = 0; const ids = []; s.grid.forEach((c, i) => { const g = guildAt(s, i); if (g) { n++; if (g.auto) auto++; ids.push(i); } }); return { n, auto, ids }; }
  function guildOf(s, i) { let best = null; const g0 = guildAt(s, i); if (g0) best = { c: i, auto: g0.auto }; for (const j of neigh(i, s)) { const g = guildAt(s, j); if (g && (!best || (g.auto && !best.auto))) best = { c: j, auto: g.auto }; } return best; }
  /* Succession écologique : 0 = terre nue, 1 = milieu bien installé. Elle suit ce que le joueur plante. */
  function succession(s) { if (!s.yali) return 1; const L = s.grid.filter(c => c && !c.treille), n = L.length; if (s.succV !== 2) return Math.max(0, Math.min(1, (n + (s.maxPlantings || 0) * .3) / 45));
    // nouvelles parties : la terre se régénère en trois à quatre mois (nombre de plantes, âge des plantations, sol vivant, retour de la faune)
    const ageM = n ? L.reduce((a, c) => a + Math.min(120, s.day - (c.born == null ? s.day : c.born)), 0) / n : 0, fa = Object.keys(s.fauna || {}).length;
    return Math.max(0, Math.min(1, .4 * Math.min(1, n / 90) + .25 * Math.min(1, ageM / 100) + .15 * Math.max(0, Math.min(1, ((s.soil || 0) - 30) / 35)) + .2 * Math.min(1, fa / 12))); }
  function nSpecies(s) { return new Set(s.grid.filter(c => c && !c.treille).map(c => c.pid)).size; }
  const GQ = [
    { id: 'faux1', t: 'Trace tes premiers chemins à la faux', say: 'Un jardin-forêt imite une vraie forêt : des arbres, des arbustes et des plantes qui s’entraident, sans labour. Ici l’herbe est haute : on ne l’arrache pas, on la fauche et on la garde sur place. Cette herbe coupée s’appelle le paillage : étalée au pied des plantes, elle garde l’humidité, nourrit le sol et freine les mauvaises herbes. Touche « Tondre » en bas (la faux du grand-père est gratuite), puis glisse le doigt sur l’herbe pour tracer tes chemins. Fauche 3 zones : chacune te donne 1 paillage.', go: 'tuto-faux', need: 3, have: s => (s.gq.cnt.mow || 0), rw: { boost: 2 } },
    { id: 'spot1', t: 'Pose ta première guilde (qu’est-ce qu’une guilde ?)', say: 'Une guilde, c’est une petite équipe de plantes qui s’entraident, comme dans une forêt : un arbre au centre (il apporte ombre et fruits), des arbustes, des herbacées, des racines et des couvre-sol (chacun occupe un étage, ce qu’on appelle une strate). Elles se partagent la lumière, l’eau et les nutriments, et se protègent des maladies. Pour commencer : touche la Pelle, choisis « Petite guilde » et place-la sur l’herbe. Tu la rempliras ensuite avec tes cartes.', go: 'tuto-guild', need: 1, have: s => (s.spots || []).filter(o => o.t === 'guild').length, rw: { boost: 2 } },
    { id: 'plant1', t: 'Ouvre ton premier booster', say: 'Tes plantes arrivent sous forme de cartes, dans des boosters. Ouvre ton premier booster : chaque carte est une espèce que tu pourras planter dans ta guilde.', need: 1, have: s => s.boosters || 0, rw: { boost: 1, paillage: 1 }, go: 'tuto-booster', tN: 'Ouvre ton premier sachet de graines', sayN: 'Chaque plante commence par une graine ou un noyau, rangés dans des sachets (les boosters). Ouvre ton premier sachet : les Gardiens du Noyau y ont glissé deux jeunes plants déjà en godet, prêts à planter. Les autres cartes sont des graines et des noyaux à semer dans ta nursery.' },
    { id: 'plant2', t: 'Plante tes premières plantes dans ta guilde', say: 'Touche ta guilde sur la carte (elle clignote en jaune) : en haut, les cartes que tu peux planter ; en dessous, ce qui est déjà planté. Touche une carte pour la planter, l’arbre au centre et les petites plantes autour. Plante 3 plantes. Tu peux aussi aller chercher des plantes dans la serre.', need: 3, have: s => s.maxPlantings, rw: { boost: 3, paillage: 2 }, go: 'tuto-plant', needN: 2, tN: 'Plante tes deux premiers plants', sayN: 'Touche ta guilde (elle clignote en jaune) : en haut, les plants prêts à planter ; en dessous, ce qui est déjà planté. Touche un plant pour le mettre en terre : l’arbre au centre, les petites plantes autour. Plante tes 2 premiers plants.' },
    { id: 'gink1', yOnly: true, t: 'Sème le ginkgo fondateur', say: 'Dans le colis, un noyau à part : celui d’un ginkgo, l’arbre survivant dont les noyaux servaient de monnaie. Plante-le en pleine terre. Quand il aura grandi, il donnera les noyaux avec lesquels la Communauté échange au Comptoir.', need: 1, have: s => s.ginkgo ? 1 : 0, rw: { paillage: 1 }, go: 'ginkgo' },
    { id: 'serre0', t: 'Visite ta serre', say: 'La serre est l’autre façon de planter : toutes les plantes du jeu y sont, en pot, à acheter avec des ginkgos et à replanter ensuite au jardin. Plus tard, tu y multiplieras tes plantes : bouture, semis, division. Ouvre-la pour la découvrir.', need: 1, have: s => (s.gq.cnt.serre || 0), rw: { boost: 2 }, go: 'tuto-serre', tN: 'Visite ta nursery', sayN: 'La nursery est le cœur de la révolution : c’est là que les graines et les noyaux germent en godet, avant d’être plantés. Ouvre-la : tu y trouves tes graines à semer et tes 6 godets de départ.' },
    { id: 'semis1', t: 'Sème tes premières graines', say: 'Dans la nursery, choisis une graine ou un noyau et touche « Semer ». Il prend un godet et germe en quelques minutes (les graines d’arbres et d’arbustes passent d’abord par le frigo, après tes trois premiers semis). Sème 3 graines ou noyaux.', need: 3, have: s => (s.gq.cnt.sem || 0), rw: { boost: 2, compost: 1 }, go: 'tuto-serre' },
    { id: 'plant3', t: 'Plante tes premiers semis', say: 'Quand une graine a germé, récupère le jeune plant dans la nursery, puis plante-le dans ta guilde : le godet part en terre avec lui. Atteins 5 plantes plantées au total.', need: 5, have: s => s.maxPlantings, rw: { boost: 2, paillage: 1 }, go: 'tuto-serre' },
    { id: 'wild1', t: 'Cueille tes premières plantes sauvages', say: 'La forêt nourrit gratuitement : orties, ail des ours, pissenlit, plantain… Chaque saison offre ses plantes sauvages comestibles. Touche la mission « Cueillir des plantes sauvages » (le panier sur la carte) et cueille-en 3 : elles vont dans ton garde-manger.', need: 3, have: s => (s.gq.cnt.wild || 0), rw: { boost: 2, compost: 1 }, go: 'tuto-wild' },
    { id: 'skill1', t: 'Apprends la compétence Bouture (multiplier ses plantes)', say: 'Un bon jardinier-forêt multiplie ses plantes lui-même, gratuitement. La bouture : on prélève un brin sur une vivace adulte, et il fait des racines pour devenir une nouvelle plante identique. Le semis : on fait germer des graines. Ouvre les Compétences (menu) et débloque « Bouture » avec ton point de compétence.', need: 1, have: s => skillLevel(s, 'bouture'), rw: { boost: 2, compost: 1 } },
    { id: 'terreau1', t: 'Achète terreau et alvéoles', say: 'Pour bouturer et semer, il te faut un petit matériel : une plaque alvéolée (des godets où chaque brin ou graine a sa place, à acheter une seule fois) et du terreau à semis (fin et léger, 1 par godet). Achète les deux à la boutique, rayon « Atelier et serres » : ils te serviront dans ta serre. Touche cette mission pour y aller.', need: 2, have: s => s.nurs ? ((s.gq.cnt.godetbuy || 0) > 0 ? 1 : 0) : ((s.mats.alveoles || 0) > 0 ? 1 : 0) + (((s.mats.terreau || 0) > 0 || (s.gq.cnt.cut || 0) + (s.gq.cnt.sem || 0) > 0) ? 1 : 0), rw: { boost: 2, compost: 1 }, go: 'shop', needN: 1, tN: 'Achète des godets', sayN: 'Chaque semis prend un godet, qui part en terre avec la plante. Tu en as 6 pour commencer ; la boutique en vend par lot de 6, rayon « Atelier et serres ». Achètes-en un lot : touche cette mission pour y aller.' },
    { id: 'booster', t: 'Ouvre 3 boosters', say: 'Les boosters sont ta source de nouvelles plantes : cinq cartes tous les trois jours au début. Chaque carte est une espèce à planter. Plus tu en ouvres, plus ton jardin est varié, et un jardin varié est un jardin résistant. Ouvres-en trois.', need: 3, have: s => s.boosters, rw: { paillage: 2 } },
    { id: 'shop1', t: 'Fais un achat à la boutique', say: 'Les ginkgos sont la monnaie du jardin : tu en gagnes en réussissant des quêtes, en récoltant et en prenant soin de tes plantes. À la boutique, dépense-les utilement : un sac de paillage pour continuer à pailler, un nichoir pour accueillir les oiseaux (qui mangent les insectes gênants) ou du mobilier. Touche cette mission pour y aller.', need: 1, have: s => (s.gq.cnt.shop || 0), rw: { compost: 1, boost: 2 }, go: 'shop' },
    { id: 'cut1', t: 'Fais ta première bouture', say: 'Ta compétence est prête ! Dans la serre, choisis une vivace adulte (menthe, sauge, thym…) et prélève un brin : quelques jours plus tard, tu récupères une nouvelle carte de la même espèce, sans rien dépenser. C’est la multiplication de ton jardin ! Touche cette mission pour apprendre à bouturer.', need: 1, have: s => Math.max(s.gq.cnt.cut || 0, s.gq.cnt.bouture || 0), rw: { compost: 2, boost: 3 }, go: 'savoir-bouture', gate: s => s.maxPlantings >= 4 },
    { id: 'mush1', t: 'Cueille ton premier champignon', say: 'Sous les arbres, un réseau invisible de champignons (le mycélium) relie les racines et fait circuler eau et nutriments : c’est l’internet de la forêt. Quand il pleut, des champignons sortent au pied des arbres. Touche cette mission pour partir en forêt, regarde-en un sous toutes les coutures, puis cueille-le ou laisse-le (un champignon que tu ne reconnais pas avec certitude ne se mange jamais). Je t’offre aussi 1 point de compétence.', need: 1, have: s => (s.gq.cnt.mush || 0), rw: { boost: 3, compost: 1, pts: 1 }, go: 'forest', gate: s => s.maxPlantings >= 5 },
    { id: 'serre1', t: 'Plante depuis la serre', say: 'Les plantes en pot de la serre se plantent directement sur ton terrain : ouvre la serre, touche une plante, choisis sa place.', need: 5, have: s => s.maxPlantings, rw: { paillage: 2, boost: 2 }, go: 'serre-pots', gate: s => s.maxPlantings >= 1 },
    { id: 'hiver', t: 'Prépare l’hiver', say: 'Le froid arrive. Voici du paillage : il isole le sol du gel et garde l’humidité. Plante 8 cartes pour le recevoir.', need: 8, have: s => s.maxPlantings, rw: { paillage: 4 } },
    { id: 'herbier1', t: 'Premier herbier', say: 'Chaque espèce plantée entre dans ton herbier. Plante 12 espèces différentes : tes plantes poussent plus vite pendant quelques jours.', need: 12, have: s => Object.keys((s.skills && s.skills.species) || {}).length, rw: { boost: 3 } },
    { id: 'rare1', t: 'Une plante rare', say: 'Certaines plantes sont rares ou oubliées. Plante-en une pour recevoir du compost et un peu de paillage.', need: 1, have: s => Object.keys((s.skills && s.skills.species) || {}).filter(k => P[k] && P[k].rarete === 'Rare').length, rw: { compost: 3, paillage: 3 } },
    { id: 'quiz1', t: 'Réussis un quiz du savoir', say: 'Dans « Savoir du jour », tente le petit quiz sur la plante : trois questions, des ginkgos à la clé.', need: 1, have: s => (s.gq.cnt.quizPerfect || 0), rw: { boost: 4, compost: 1 } },
    { id: 'quiz10', t: '10 bonnes réponses au quiz', say: 'Chaque plante apprise te propose un quiz. Cumule 10 bonnes réponses.', need: 10, have: s => (s.gq.cnt.quizOk || 0), rw: { boost: 6, paillage: 2 } },
    { id: 'photo1', t: 'Photographie un visiteur', say: 'Un animal passe presque chaque jour : touche la tâche « Photographier » et prends-le en photo pour ton album.', need: 1, have: s => (s.gq.cnt.act_photo || 0) + (s.gq.cnt.snap_animal || 0), rw: { paillage: 1 , items: { boismort: 1 } } },
    { id: 'album3', t: 'Album : 3 espèces', say: 'Ton album de la faune se remplit photo après photo. Réunis 3 espèces (Menu, Album de la faune).', need: 3, have: s => albumInfo(s).n, rw: { compost: 2, boost: 3 , items: { pierres: 1 } }, gate: s => s.maxPlantings >= 3 },
    { id: 'detente1', t: 'Cinq moments de détente', say: 'Respirer fait aussi partie du jardin : fais le « Moment de détente » 5 jours.', need: 5, have: s => (s.gq.cnt.act_detente || 0), rw: { boost: 3 , items: { banc: 1 } }, gate: s => s.maxPlantings >= 3 },
    { id: 'banc1', t: 'Aménage un coin repos', say: 'Un banc ou un hamac à l’ombre : la famille s’y repose et ta forêt est plus belle. Achète-en un à la boutique (Détente et décor) et pose-le.', need: 1, have: s => (hasFurn(s, 'banc') || hasFurn(s, 'hamac')) ? 1 : 0, rw: { paillage: 2, boost: 3 , items: { prairie: 1 } }, gate: s => s.maxPlantings >= 4 },
    { id: 'feeder1', t: 'Nourris les oiseaux 3 fois', say: 'Pose une mangeoire (boutique, Faune) puis remplis-la : mésanges et rouges-gorges viendront.', need: 3, have: s => (s.gq.cnt.act_feeder || 0), rw: { compost: 2, boost: 3 , items: { hotel: 1 } }, gate: s => s.maxPlantings >= 5 },
    { id: 'trap1', t: 'Relève ton piège photo', say: 'Achète un piège photo à la boutique (Faune et observation), pose-le le soir, relève-le le lendemain : qui est passé ?', need: 1, have: s => (s.gq.cnt.act_trap || 0), rw: { boost: 5, compost: 2 , items: { mangeoire: 1 } }, gate: s => s.maxPlantings >= 4 },
    { id: 'bouquet1', t: 'Compose 3 bouquets', say: 'Une prairie fleurie donne de quoi faire un bouquet pour la table : cueille-en trois, au fil des jours.', need: 3, have: s => (s.gq.cnt.act_bouquet || 0), rw: { paillage: 2, boost: 3 , items: { prairie: 1 } }, gate: s => s.grid.some(c => c && c.furn === 'prairie') },
    { id: 'tisane1', t: 'Prépare 3 tisanes', say: 'Fleurs de la prairie, miel, menthe ou thym : compose ta tisane trois fois.', need: 3, have: s => (s.gq.cnt.act_tisane || 0), rw: { boost: 4 , items: { prairie: 1 } }, gate: s => s.maxPlantings >= 6 },
    { id: 'affut1', t: 'Veille au crépuscule', say: 'À la tombée de la nuit (après 18 h ou avant 8 h), reste immobile à l’affût : un animal discret viendra peut-être.', need: 2, have: s => (s.gq.cnt.act_affut || 0), rw: { boost: 5, compost: 2 , items: { boismort: 1 } }, gate: s => s.maxPlantings >= 3 },
    { id: 'ronde1', t: 'Fais 3 rondes du soir', say: 'Le soir, prends ta lampe : les limaces se cachent mais tu les trouveras. Trois rondes.', need: 3, have: s => (s.gq.cnt.act_ronde || 0), rw: { paillage: 3, boost: 4 , items: { pierres: 1 } }, gate: s => s.maxPlantings >= 3 },
    { id: 'scare1', t: 'Effarouche 3 visiteurs', say: 'Quand un animal abîme tes plantes, touche « Effaroucher » à temps. Trois fois.', need: 3, have: s => (s.gq.cnt.scare || 0), rw: { compost: 2, boost: 3 } },
    { id: 'album8', t: 'Album : 8 espèces', say: 'Photographie, pose ton piège et guette le soir : réunis 8 espèces dans ton album.', need: 8, have: s => albumInfo(s).n, rw: { boost: 8, compost: 3 , items: { mare: 1 } }, gate: s => s.maxPlantings >= 6 },
    { id: 'album14', t: 'Album : 14 espèces', say: 'Un vrai naturaliste ! 14 espèces dans l’album de la faune.', need: 14, have: s => albumInfo(s).n, rw: { boost: 14, paillage: 4 , items: { ruche: 1 } }, gate: s => s.maxPlantings >= 12 },
    { id: 'snap3', t: 'Prends 3 photos', say: 'Touche le petit appareil photo à droite de la carte : photographie un animal, ta guilde, ton jardinier… tout ce qui est joli.', need: 3, have: s => (s.gq.cnt.snap || 0), rw: { compost: 1 } },
    { id: 'snapg', t: 'Photographie une guilde', say: 'Cadre une de tes guildes bien fournie avec l’appareil photo : elle rejoint tes photos.', need: 1, have: s => (s.gq.cnt.snap_guilde || 0), rw: { items: { prairie: 1 } }, gate: s => guilds(s).n >= 1 },
    { id: 'snapa', t: 'Photographie 3 animaux', say: 'Un animal à l’écran ? Cadre-le avec l’appareil photo avant qu’il parte : trois fois.', need: 3, have: s => (s.gq.cnt.snap_animal || 0), rw: { items: { mangeoire: 1 }, boost: 3 }, gate: s => s.maxPlantings >= 4 },
    { id: 'herbier2', t: 'Herbier de 40 espèces', say: 'Quarante espèces différentes plantées : ton jardin devient une vraie collection. Compost et croissance accélérée à la clé.', need: 40, have: s => Object.keys((s.skills && s.skills.species) || {}).length, rw: { boost: 5, compost: 3 } },
    { id: 'p3', t: 'Plante 6 cartes', say: 'Pose 6 plantes dans ta forêt. Une graine en terre, c’est déjà un jardin.', need: 6, have: s => s.maxPlantings, rw: { compost: 1 } },
    { id: 'eau3', t: 'Arrose 10 plantes', say: 'Elles ont soif ! Arrose 10 plantes au total, la goutte bleue te montre lesquelles.', need: 10, have: s => (s.gq.cnt.water || 0), rw: { boost: 3 } },
    { id: 'cuve1', t: 'Récupère la pluie', say: 'L’été, la réserve d’eau se vide vite. Voici une cuve de récupération : joue-la depuis ton matériel pour agrandir ta réserve de 150 L. Atteins 14 plantations pour la recevoir.', need: 14, have: s => s.maxPlantings, rw: { cuve: 1 } },
    { id: 'guilde1', t: 'Plante ta première guilde', say: 'Tu as appris ce qu’est une guilde : maintenant fais-en une vraie ! Un arbre entouré d’au moins 5 plantes d’espèces différentes couvrant 4 strates (arbuste, herbacée, racine, grimpante, couvre-sol). Plus elle est variée, plus elle est autonome et résistante : je te donne un bonus de croissance !', need: 1, have: s => guilds(s).n, rw: { boost: 7, paillage: 3 , items: { boismort: 1 } } },
    { id: 'rec3', t: 'Récolte 8 fois', say: 'Un panier orange sur une plante : c’est prêt ! Récolte 8 fois.', need: 8, have: s => (s.gq.cnt.harvest || 0), rw: { compost: 1 } },
    { id: 'repas1', t: 'Cuisine 3 repas', say: 'Direction le garde-manger : cuisine trois repas de ta forêt pour ta famille.', need: 3, have: s => s.meals, rw: { paillage: 2 } },
    { id: 'feuilles1', yOnly: true, arcOnly: true, go: 'feuilles', t: 'Ramasse des feuilles mortes pour les Mycéliens', say: 'Les feuilles mortes sont le repas du sol : vers de terre et champignons les transforment en humus. Touche un grand arbre de la vallée : le Relieur y va et ramasse une brassée de feuilles. Puis apporte-les à la Maison des Mycéliens, qui en font du paillage. Apporte 3 brassées.', need: 3, have: s => (s.gq.cnt.feuillesD || 0), rw: { boost: 2, compost: 1 } },
    { id: 'paille1', t: 'Paille tes 3 premières plantes', say: 'Le paillage protège le sol comme une couverture : il garde l’eau, nourrit la terre en se décomposant et évite l’arrosage à répétition. Utilise celui que ta faux t’a donné : dans ta barre de ressources, touche « Paillage » puis une plante. Fais-le sur 3 plantes.', go: 'tuto-mulch', need: 3, have: s => (s.gq.cnt.mulch || 0), rw: { boost: 2 }, gate: s => s.maxPlantings >= 1 },
    { id: 'paille3', t: 'Paille 8 plantes', say: 'La paille garde l’eau et nourrit le sol. Paille 8 plantes.', need: 8, have: s => (s.gq.cnt.mulch || 0), rw: { boost: 3 } },
    { id: 'atelier1', t: 'Construis ton atelier', say: 'Un atelier près de la maison : tu y feras tes conserves et ton séchage. Joue une carte Atelier !', need: 1, have: s => s.atelier ? 1 : 0, rw: { boost: 5, compost: 2 } },
    { id: 'conserve1', t: 'Fais 3 conserves', say: 'L’hiver, rien ne pousse : mets une récolte en bocal ou fais-la sécher dans ton atelier.', need: 3, have: s => (s.gq.cnt.preserve || 0), rw: { paillage: 3, boost: 5 } },
    { id: 'soin1', t: 'Soigne tes plantes 3 fois avec un purin', say: 'Purin d’ortie, prêle, oya, nichoir : un soin naturel protège plusieurs plantes à la fois.', need: 3, have: s => (s.gq.cnt.soin || 0), rw: { compost: 2, boost: 3 } },
    { id: 'bouture1', t: 'Prélève 2 boutures', say: 'Une bouture, c’est une plante gratuite ! Ouvre les Compétences, choisis Bouture et touche une vivace mature.', need: 2, have: s => (s.gq.cnt.bouture || 0), rw: { boost: 3, compost: 1 } },
    { id: 'fab1', t: 'Fabrique ton premier soin', say: 'Le purin d’ortie est un engrais et un fortifiant que l’on fabrique soi-même avec des orties qui trempent dans l’eau. Pas besoin d’acheter de produit : le jardin soigne le jardin. Touche cette mission pour apprendre.', need: 1, have: s => (s.gq.cnt.fab || 0), rw: { boost: 3, paillage: 2 }, go: 'savoir-fab' },
    { id: 'boutique1', t: 'Fais un achat à la boutique', say: 'Tu as des ginkgos ! À la boutique, tu peux t’offrir un meuble ou un bâtiment pour ton jardin.', need: 1, have: s => (s.gq.cnt.shop || 0), rw: { boost: 3 } },
    { id: 'sp6', t: '9 espèces différentes', say: 'Plus c’est varié, plus c’est résistant. Plante 9 espèces différentes.', need: 9, have: s => nSpecies(s), rw: { compost: 2 } },
    { id: 'tonte1', t: 'Fauche 12 zones d’herbe', say: 'Garde ta faux à portée : chaque zone d’herbe fauchée te rend 1 paillage, et libère des chemins pour circuler.', need: 12, have: s => (s.gq.cnt.mow || 0), rw: { paillage: 2 }, gate: s => !s.yali || lawnCount(s) > 0 },
    { id: 'p12', t: 'Atteins 20 plantations', say: 'Ta forêt grandit ! Continue jusqu’à 20 plantations.', need: 20, have: s => s.maxPlantings, rw: { boost: 5 , items: { hotel: 1 } } },
    { id: 'guilde2', t: 'Deux guildes', say: 'Une deuxième guilde ! Elles se protègent entre elles.', need: 2, have: s => guilds(s).n, rw: { boost: 10, compost: 2 , items: { prairie: 1 } } },
    { id: 'auto25', t: 'Autonomie à 30 %', say: 'Plus ta forêt produit et plus tes guildes sont autonomes, plus tu es autonome. Vise 30 %.', need: 30, have: s => Math.floor(stats(s).autonomy), rw: { boost: 7, compost: 2 , items: { pierres: 1 } } },
    { id: 'trogne1', t: 'Taille une trogne', say: 'Une trogne est un arbre qu’on étête pour qu’il refasse sans cesse de jeunes branches : il donne du bois et du paillage chaque année, sans être abattu, et vit souvent plus de 300 ans. Touche cette mission pour comprendre et essayer.', need: 1, have: s => (s.gq.cnt.trogne || 0), rw: { paillage: 4 }, go: 'savoir-trogne', gate: s => !s.yali || Object.keys(s.trees || {}).some(k => treeSown(s, k)) || (seedNoyau(s) != null && succession(s) >= .3) },
    { id: 'repas5', t: 'Cuisine 15 repas', say: 'Ta famille compte sur toi : 15 repas au total.', need: 15, have: s => s.meals, rw: { boost: 5 } },
    { id: 'miel1', t: 'Récolte du miel', say: 'Les abeilles butinent les fleurs du jardin et les pollinisent : sans elles, peu de fruits. En échange d’un abri, elles laissent un peu de miel. Touche cette mission pour apprendre à accueillir une ruche.', need: 1, have: s => (s.gq.cnt.honey || 0) || (s.dons && s.dons.miel1 != null ? 1 : 0), rw: { boost: 5, paillage: 2 }, go: 'savoir-miel', gate: s => s.maxPlantings >= FURN_UNLOCK.ruche || s.grid.some(c => c && c.furn === 'ruche') || (s.mats.ruche || 0) > 0 },
    { id: 'sp12', t: '18 espèces différentes', say: 'Une vraie forêt, c’est de la diversité : 18 espèces.', need: 18, have: s => nSpecies(s), rw: { compost: 3 , items: { prairie: 1 } } },
    { id: 'auto50', t: 'Autonomie à 60 %', say: 'Plus de la moitié de tes besoins couverts par ton jardin : c’est énorme. Vise 60 %.', need: 60, have: s => Math.floor(stats(s).autonomy), rw: { boost: 14, paillage: 5 } },
    { id: 'guilde4', t: 'Quatre guildes', say: 'Quatre guildes, bravo ! Tu penses comme une forêt.', need: 4, have: s => guilds(s).n, rw: { boost: 14, paillage: 4 , items: { hamac: 1 } } },
    { id: 'p30', t: 'Atteins 50 plantations', say: 'Ta forêt devient un vrai jardin-forêt. Cap sur 50 plantations.', need: 50, have: s => s.maxPlantings, rw: { boost: 10, compost: 3 } }
  ];
  const DAILY = [
    { k: 'water', t: 'Arrose 8 plantes aujourd’hui', say: 'Défi du jour : arrose 8 plantes.', need: 8, rw: { paillage: 1 } },
    { k: 'harvest', t: 'Récolte 4 fois aujourd’hui', say: 'Défi du jour : récolte 4 fois.', need: 4, rw: { compost: 1 } },
    { k: 'mulch', t: 'Paille 4 plantes aujourd’hui', say: 'Défi du jour : paille 4 plantes.', need: 4, rw: { boost: 2 } }
  ];
  const ITEMN = { prairie: 'une prairie fleurie', boismort: 'un tas de bois mort', pierres: 'un tas de pierres', hotel: 'un hôtel à insectes', banc: 'un banc', cabane: 'une cabane dans les arbres', mangeoire: 'une mangeoire', piege: 'un piège photo', nichoir: 'un nichoir', hamac: 'un hamac', mare: 'une mare', ruche: 'une ruche', treille: 'une treille' };
  function rwLabel(rw) { const o = []; if (rw.items) Object.keys(rw.items).forEach(k => o.push(ITEMN[k] || k)); if (rw.paillage) o.push(rw.paillage + ' paillage'); if (rw.compost) o.push(rw.compost + ' compost'); if (rw.boost) o.push('croissance accélérée ' + rw.boost + ' j'); if (rw.eau) o.push(rw.eau + ' L d’eau'); if (rw.chemin) o.push(rw.chemin + ' tronçons de sentier'); if (rw.cuve) o.push('une cuve de récupération'); if (rw.pts) o.push('1 point de compétence'); return o.join(' + '); }
  const CHAPTERS = [
    { n: 'I', t: 'Les derniers noyaux', ids: ['faux1', 'spot1'] },
    { n: 'II', t: 'Le premier sachet', ids: ['plant1', 'gink1', 'plant2'] },
    { n: 'III', t: 'La nursery des Gardiens', ids: ['serre0', 'semis1', 'plant3'] },
    { n: 'IV', t: 'La terre se réveille', ids: ['paille1', 'wild1', 'mush1'] },
    { n: 'V', t: 'Multiplier pour transmettre', ids: ['skill1', 'terreau1', 'cut1'] },
    { n: 'VI', t: 'Le mouvement grandit', ids: ['booster', 'shop1', 'guilde1'] }
  ];
  const STORY = {
    faux1: 'Les Gardiens du Noyau t’ont confié cette terre épuisée. Ici commence la révolution : avant de semer, on apprend à nourrir le sol.',
    spot1: 'Les Gardiens n’ont presque plus rien, mais une forêt se bâtit en équipes. Voici la première cellule de ta révolution.',
    plant1: 'Dans chaque sachet de graines dort une forêt entière. Ouvre le colis que l’oiseau t’a apporté : ce sont tes premières armes.',
    plant2: 'Chaque arbre planté est un acte de révolution. Donne vie à ta guilde.',
    serre0: 'Les Gardiens gardent leurs trésors à l’abri : la nursery est le cœur de la révolution, là où tout germe.',
    semis1: 'Un noyau dans la main, c’est une forêt en puissance. Mets-le au chaud : la révolution germe dans l’ombre.',
    plant3: 'Ils ont germé ! Chaque jeune plant que tu mets en terre est un acte de révolution.',
    paille1: 'Un sol couvert est un sol qui renaît. Chaque poignée de paillage est un geste de résistance.',
    wild1: 'Avant nous, la forêt nourrissait déjà tout le monde. Redécouvre ce qu’elle offre, gratuitement.',
    mush1: 'Sous la terre, le réseau du mycélium relie tout le vivant : c’est le modèle de notre mouvement.',
    skill1: 'Un Gardien ne garde pas pour lui : il multiplie, pour pouvoir donner.',
    terreau1: 'Pour que la révolution se propage, il faut un petit atelier. Équipe-toi.',
    cut1: 'Un brin devient une plante : c’est ainsi que le mouvement se transmet, de main en main.',
    booster: 'Plus de graines, c’est plus de voix pour la forêt. La diversité fait la force du mouvement.',
    shop1: 'Les ginkgos financent la révolution. Dépense-les là où ils redonnent de la vie.',
    guilde1: 'Tu n’es plus seul : ta guilde est vraiment une petite forêt qui s’autonomise. La révolution est en marche.'
  };
  function chapterOf(id, s) { if (s && s.arcV && s.arcDone) for (let i = 0; i < ARCS2.length; i++) if (ARCS2[i].ids.includes(id)) return { n: ARCS2[i].n, t: ARCS2[i].t, i: i + 1, of: ARCS2.length, k: ARCS2[i].k || null, act: 2 };
    const C = s && s.arcV ? ARCS : CHAPTERS; for (let i = 0; i < C.length; i++) if (C[i].ids.includes(id)) return { n: C[i].n, t: C[i].t, i: i + 1, of: C.length, k: C[i].k || null }; return null; }
  /* Le fil de la révolution : 5 gestes, mesurés sur ce que le joueur a déjà fait (aucun nouvel état) */
  function revolution(s) {
    gqInit(s); const c = s.gq.cnt;
    const L = [
      { k: 'collecter', t: 'Collecter', d: 'ouvrir des boosters de graines', have: s.boosters || 0, need: 10 },
      { k: 'semer', t: 'Semer', d: 'semer des graines et multiplier tes plantes', have: (c.cut || 0) + (c.sem || 0), need: 8 },
      { k: 'planter', t: 'Planter', d: 'mettre des plantes en terre', have: s.maxPlantings || 0, need: 30 },
      { k: 'regenerer', t: 'Régénérer', d: 'bâtir des guildes vivantes', have: guilds(s).n, need: 4 },
      s.yali ? { k: 'transmettre', t: 'Transmettre', d: 'envoyer des colis de graines aux autres communautés', have: s.sent || 0, need: 3 } : { k: 'transmettre', t: 'Transmettre', d: 'nourrir ta famille et ta communauté', have: s.meals || 0, need: 15 }
    ];
    L.forEach(x => { x.have = Math.min(x.have, x.need); x.done = x.have >= x.need; });
    return L;
  }
  /* ----- Campagne des quatre peuples (nouvelles parties, s.arcV = 1) -----
     Cinq chapitres, chacun mené par un peuple, étalés sur environ un mois : on rencontre un peuple à la fois, on apprend son savoir-faire,
     une leçon (une question) conclut le chapitre et le peuple envoie un membre au Conseil, à qui l'on confie un chantier quotidien. */
  const ARC_Q = [
    { id: 'lec2_gardiens', arcOnly: true, t: 'Le savoir de Mei', say: 'Mei a une question sur la bouture. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).gardiens2 != null ? 1 : 0, rw: { compost: 2 }, go: 'lesson-gardiens2' },
    { id: 'lec2_semeurs', arcOnly: true, t: 'Le savoir de Zuri', say: 'Zuri a une question sur les trognes. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).semeurs2 != null ? 1 : 0, rw: { paillage: 3 }, go: 'lesson-semeurs2' },
    { id: 'lec2_myceliens', arcOnly: true, t: 'Le savoir d’Indira', say: 'Indira a une question sur les remèdes du jardin. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).myceliens2 != null ? 1 : 0, rw: { compost: 2 }, go: 'lesson-myceliens2' },
    { id: 'lec2_veilleurs', arcOnly: true, t: 'Le savoir de Yuna', say: 'Yuna a une question sur les pollinisateurs. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).veilleurs2 != null ? 1 : 0, rw: { boost: 3 }, go: 'lesson-veilleurs2' },
    { id: 'fete1', arcOnly: true, t: 'La fête des récoltes', say: 'Les quatre peuples t’attendent à la Table d’Abondance : cuisine un repas de fête avec ce que la forêt a donné.', need: 1, have: s => Math.max(0, (s.meals || 0) - ((s.act2 && s.act2.meals0) || 0)) >= 1 ? 1 : 0, rw: { paillage: 4, compost: 4, boost: 5 }, go: 'cook' },
    { id: 'lec_gardiens', arcOnly: true, t: 'La leçon des Gardiens', say: 'Mei a une question pour toi avant de te confier un membre des Gardiens. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).gardiens != null ? 1 : 0, rw: { compost: 1 }, go: 'lesson-gardiens' },
    { id: 'dechets1', arcOnly: true, t: 'Nettoie le terrain', say: 'Avant de planter, les Semeurs nettoient. Bouteilles, sacs et bidons traînent partout : ramasse au moins 12 déchets (tâche « Ramasser les déchets »). Rien ne se jette : on en fera des pots.', need: 12, have: s => (s.litterTaken || []).length, rw: { paillage: 1 } },
    { id: 'pots1', arcOnly: true, t: 'Transforme les déchets en pots', say: 'Deux déchets font un godet pour tes semis : c’est la récupération des Semeurs. Fabrique 3 pots (tâche « Transformer les déchets en pots »).', need: 3, have: s => s.potsMade || 0, rw: { compost: 1 } },
    { id: 'bitume1', arcOnly: true, t: 'Débitume le vieux parking', say: 'Sous le bitume, la terre étouffe : l’eau de pluie ne s’infiltre plus et aucune racine ne passe. Zuri t’apprend à casser le revêtement : lance le chantier « Débitumer le vieux parking » (une journée). Les gravats serviront de refuge aux lézards.', need: 1, have: s => (s.bitume || []).filter(x => x === 1).length, rw: { compost: 1 } },
    { id: 'puits1', arcOnly: true, t: 'Remets le vieux puits en service', say: 'L’eau est le nerf du jardin, et les étés deviennent plus secs. Réhabilite le puits abandonné (une journée de travail) : il se remplira avec la pluie.', need: 1, have: s => s.puitsOk ? 1 : 0, rw: { paillage: 1 } },
    { id: 'lec_semeurs', arcOnly: true, t: 'La leçon de Zuri', say: 'Zuri veut savoir si tu as compris pourquoi on débitume. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).semeurs != null ? 1 : 0, rw: { compost: 1 }, go: 'lesson-semeurs' },
    { id: 'compost1', arcOnly: true, t: 'Nourris 3 plantes au compost', say: 'Le compost, ce sont les restes du jardin et de la cuisine transformés par les vers, les bactéries et les champignons. Posé au pied d’une plante, il nourrit toute la vie du sol. Touche « Compost » dans ta barre de ressources, puis 3 plantes.', need: 3, have: s => (s.gq.cnt.compost || 0), rw: { paillage: 2 } },
    { id: 'sol1', arcOnly: true, t: 'Un sol qui revit', say: 'Indira mesure la vie du sol : couvre-le (paillage), nourris-le (compost) et ne le laisse jamais nu. Fais monter la vie du sol à 36.', need: 36, have: s => Math.floor(s.soil || 0), rw: { compost: 2 } },
    { id: 'lec_myceliens', arcOnly: true, t: 'La leçon d’Indira', say: 'Indira t’attend avec une question sur le réseau invisible du sol. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).myceliens != null ? 1 : 0, rw: { compost: 1 }, go: 'lesson-myceliens' },
    { id: 'refuge1', arcOnly: true, t: 'Offre un refuge à la faune', say: 'Les animaux reviennent là où ils trouvent un abri. Pose un tas de pierres (les gravats du parking), un tas de bois mort ou un hôtel à insectes dans ton jardin (barre de ressources, puis un emplacement libre).', need: 1, have: s => (hasFurn(s, 'pierres') || hasFurn(s, 'boismort') || hasFurn(s, 'hotel') || hasFurn(s, 'nichoir')) ? 1 : 0, rw: { compost: 1 } },
    { id: 'vivant1', arcOnly: true, t: 'Accueille ton premier animal', say: 'Plus ta forêt est variée, plus le vivant revient : un sol couvert, des fleurs mellifères, un refuge. Patience : le premier visiteur arrivera quand le milieu sera prêt.', need: 1, have: s => s.firstAnimal || Object.keys(s.fauna || {}).length ? 1 : 0, rw: { paillage: 2 } },
    { id: 'lec_veilleurs', arcOnly: true, t: 'La leçon de Yuna', say: 'Yuna a observé tes visiteurs et a une question pour toi. Touche cette mission pour répondre.', need: 1, have: s => (s.lessons || {}).veilleurs != null ? 1 : 0, rw: { compost: 1 }, go: 'lesson-veilleurs' },
    { id: 'conseil1', arcOnly: true, t: 'Réunis le Conseil des quatre peuples', say: 'Chaque peuple t’a confié des membres. Ouvre « Les peuples » et donne un chantier à un membre de chaque peuple : arrosage, paillage, semis, nettoyage ou veille. Un membre est deux fois plus efficace dans la spécialité de son peuple, et son peuple en est plus heureux.', need: 4, have: s => new Set((s.conseil || []).filter(h => h.job).map(h => h.k)).size, rw: { compost: 2 }, go: 'conseil' },
    { id: 'send1', arcOnly: true, t: 'Transmets ton premier colis', say: 'La révolution ne s’arrête pas à ton jardin : envoie tes graines en surplus à une autre communauté avec l’oiseau messager (Tanière, Transmission).', need: 1, have: s => s.sent || 0, rw: { compost: 2 } }
  ];
  /* la haie : sans elle, aucun chemin vers Białowieża */
  const haieN = s => Math.max(0, ...(s.spots || []).filter(o => o.t === 'hedge' && !o.b).map(o => o.cells.filter(i => s.grid[i] && !s.grid[i].treille && P[s.grid[i].pid]).length));
  ARC_Q.push(
    { id: 'haie1', arcOnly: true, t: 'Plante ta première haie', say: 'Une haie relie tes guildes : les animaux la suivent, et c’est elle qui ouvre le chemin vers la grande forêt. Les Semeurs t’offrent 4 arbustes. Pose la haie au bord d’une guilde, puis plante-les.', need: 4, have: haieN, rw: { paillage: 3 }, go: 'c-haie' },
    { id: 'relie1', arcOnly: true, t: 'Relie deux guildes par une haie', say: 'Une haie posée entre deux guildes complètes les réunit. Une ligne verte apparaît : ton chemin vers Białowieża grandit.', need: 2, have: s => corridorNet(s).g, rw: { compost: 2, paillage: 2 }, go: 'c-corridor' });
  ARC_Q.forEach(q => GQ.push(q));
  ['dechets1', 'pots1', 'bitume1', 'puits1'].forEach(id => { QPEUPLE[id] = 'semeurs'; }); ['compost1', 'sol1'].forEach(id => { QPEUPLE[id] = 'myceliens'; }); ['refuge1', 'vivant1'].forEach(id => { QPEUPLE[id] = 'veilleurs'; });
  const ARCS = [
    { n: 'I', k: 'gardiens', t: 'Le colis des Gardiens', d: 0, ids: ['plant1', 'gink1', 'spot1', 'plant2', 'serre0', 'semis1', 'plant3', 'lec_gardiens'] },
    { n: 'II', k: 'semeurs', t: 'Rendre la terre aux plantes', d: 3, ids: ['dechets1', 'pots1', 'bitume1', 'puits1', 'p3', 'lec_semeurs'] },
    { n: 'III', k: 'myceliens', t: 'Nourrir le sol', d: 9, ids: ['feuilles1', 'paille1', 'compost1', 'wild1', 'sol1', 'lec_myceliens'] },
    { n: 'IV', k: 'veilleurs', t: 'Le vivant revient', d: 17, ids: ['refuge1', 'vivant1', 'photo1', 'album3', 'lec_veilleurs'] },
    { n: 'V', k: null, t: 'La Communauté du Noyau', d: 26, ids: ['conseil1', 'sp6', 'haie1', 'repas1', 'send1'] }
  ];
  const ARC_CHAIN = [].concat(...ARCS.map(a => a.ids));
  /* Acte II · La forêt nourricière : après la réunion des quatre peuples, chaque peuple transmet un savoir plus profond. d = jours après la fin de l’acte I. */
  const ARCS2 = [
    { n: 'VI', k: 'gardiens', t: 'Multiplier la forêt', d: 2, ids: ['skill1', 'cut1', 'sp12', 'lec2_gardiens'] },
    { n: 'VII', k: 'semeurs', t: 'L’eau et le bois', d: 4, ids: ['cuve1', 'trogne1', 'paille3', 'lec2_semeurs'] },
    { n: 'VIII', k: 'myceliens', t: 'La fabrique du vivant', d: 6, ids: ['fab1', 'soin1', 'mush1', 'lec2_myceliens'] },
    { n: 'IX', k: 'veilleurs', t: 'Le peuple des fleurs', d: 8, ids: ['miel1', 'album8', 'feeder1', 'lec2_veilleurs'] },
    { n: 'X', k: null, t: 'La fête des récoltes', d: 10, ids: ['guilde2', 'relie1', 'repas5', 'auto25', 'fete1'] }
  ];
  const ACT2_CHAIN = [].concat(...ARCS2.map(a => a.ids));
  const ACT2_INTRO = {
    gardiens: 'Mei revient avec un panier de rameaux : « Une forêt ne s’achète pas, elle se multiplie. Une bouture, c’est une plante qui en devient deux. Apprends, et ta forêt grandira sans rien coûter. »',
    semeurs: 'Zuri pose la main sur un vieux saule : « L’eau du ciel et le bois qui repousse : voilà ce qui fait durer un jardin. Récupère la pluie, et apprends à tailler un arbre sans jamais l’abattre. »',
    myceliens: 'Indira soulève une feuille et montre les fils blancs dessous : « Le jardin sait se soigner lui-même. Les orties, la prêle et les champignons sont nos remèdes. »',
    veilleurs: 'Yuna écoute le bourdonnement d’une haie fleurie : « Sans pollinisateurs, pas de fruits. Accueillons-les, et ils nourriront la forêt avec nous. »',
    fete: 'Les quatre peuples dressent les tables : « La forêt nourricière donne enfin. Fêtons ensemble ce que nous avons fait renaître. »'
  };
  const ARC_STORY = {
    plant1: 'Les Gardiens du Noyau ont sauvé les dernières graines. Mei, leur gardienne des semences anciennes, t’en confie une part : c’est ainsi que tout commence.',
    dechets1: 'Zuri, des Semeurs, arrive avec ses outils : « Une forêt se bâtit sur un sol propre et libre. Commençons par rendre la terre à elle-même. »',
    feuilles1: 'Indira, la doyenne des Mycéliens, s’agenouille et prend une poignée de terre : « Elle a faim. Va me chercher des feuilles mortes sous les grands arbres de la vallée : nous en ferons une couverture pour le sol. »',
    paille1: 'Indira, la doyenne des Mycéliens, s’agenouille et prend une poignée de terre : « Elle a faim. Nourrissons ce qu’on ne voit pas. »',
    refuge1: 'Yuna, des Veilleurs, s’installe sans bruit au bord du jardin : « Le vivant revient toujours, si on lui laisse une place. »',
    conseil1: 'Les quatre peuples se retrouvent à la Table d’Abondance. Pour la première fois, ils travaillent ensemble : c’est toi qui les relies.'
  };
  const LESSONS = {
    gardiens2: { tr: 'gardiens', who: 'Mei', q: 'Pourquoi une bouture donne-t-elle une plante identique à la plante mère ?', a: ['Parce que c’est un morceau de la même plante : elle a exactement les mêmes gènes', 'Parce qu’on l’arrose plus', 'Ce n’est pas vrai : elle change toujours'], ok: 0, why: 'Une bouture est un clone : un fragment de tige qui refait des racines. On garde ainsi une variété précieuse à l’identique, alors qu’une graine mélange les caractères de deux parents.' },
    semeurs2: { tr: 'semeurs', who: 'Zuri', q: 'Qu’est-ce qui rend une trogne si précieuse pour la biodiversité ?', a: ['Elle pousse plus vite que les autres arbres', 'Son tronc se creuse avec l’âge et abrite chouettes, chauves-souris et insectes', 'Elle n’a jamais de feuilles'], ok: 1, why: 'Taillée régulièrement, la trogne vit des siècles. Sa tête se creuse de cavités où nichent la chouette chevêche, des chauves-souris, des coléoptères rares comme le pique-prune : c’est un immeuble vivant.' },
    myceliens2: { tr: 'myceliens', who: 'Indira', q: 'Comment agit le purin d’ortie au jardin ?', a: ['C’est un insecticide qui tue tout', 'C’est un engrais riche en azote qui fortifie les plantes', 'Il sert seulement à éloigner les chats'], ok: 1, why: 'L’ortie est riche en azote et en minéraux. Fermentée dans l’eau une à deux semaines, puis diluée à 10 %, elle nourrit les plantes et les rend plus résistantes. La prêle, elle, aide contre les maladies des feuilles.' },
    veilleurs2: { tr: 'veilleurs', who: 'Yuna', q: 'Quelle part des cultures dépend des pollinisateurs ?', a: ['Presque aucune', 'Environ les trois quarts des cultures alimentaires', 'Seulement les fleurs d’ornement'], ok: 1, why: 'Environ 75 % des cultures alimentaires profitent des pollinisateurs : abeilles, bourdons, syrphes, papillons. Des fleurs du printemps à l’automne et des abris (haies, tiges creuses, sol nu) les gardent au jardin.' },
    gardiens: { who: 'Mei', q: 'Pourquoi les Gardiens conservent-ils des variétés anciennes plutôt que des hybrides F1 ?', a: ['Leurs graines redonnent des plantes semblables, qu’on peut ressemer chaque année', 'Elles poussent deux fois plus vite', 'Elles n’ont jamais besoin d’eau'], ok: 0, why: 'Les graines d’un hybride F1 donnent des plantes très différentes de leurs parents : il faut racheter des semences chaque année. Une variété ancienne (on dit « population ») se ressème à l’identique et s’adapte peu à peu à ton terrain : c’est elle qui rend une communauté autonome.' },
    semeurs: { who: 'Zuri', q: 'Pourquoi casser le bitume plutôt que poser de la terre par-dessus ?', a: ['Pour que la pluie s’infiltre et que les racines et la vie du sol retrouvent le sous-sol', 'Parce que le bitume rend les fruits amers', 'Ça ne change rien, c’est seulement plus joli'], ok: 0, why: 'Un sol imperméable renvoie la pluie vers les égouts : la nappe ne se recharge pas, et les racines restent prisonnières d’une fine couche de terre qui sèche vite. Désimperméabiliser, c’est rendre au sol son rôle d’éponge, l’un des gestes les plus efficaces contre les sécheresses comme contre les inondations.' },
    myceliens: { who: 'Indira', q: 'Dans une mycorhize, que donne le champignon à l’arbre ?', a: ['Du sucre fabriqué grâce au soleil', 'De l’eau et des minéraux puisés loin dans le sol', 'Rien : il le parasite'], ok: 1, why: 'C’est un échange : l’arbre fabrique des sucres par photosynthèse et en donne une partie au champignon ; le champignon, avec ses filaments très fins, va chercher l’eau, le phosphore et l’azote bien plus loin que les racines. Retourner la terre coupe ces filaments : voilà pourquoi les Mycéliens couvrent le sol au lieu de le labourer.' },
    veilleurs: { who: 'Yuna', q: 'Pourquoi accueillir oiseaux et hérissons au jardin ?', a: ['Ils arrosent les plantes', 'Ils mangent chenilles, pucerons et limaces : ce sont des alliés contre les ravageurs', 'Ils empêchent toute maladie'], ok: 1, why: 'Un couple de mésanges nourrit ses petits avec des milliers de chenilles au printemps, et un hérisson mange limaces et escargots chaque nuit. Un tas de pierres, du bois mort, une haie variée et un point d’eau leur offrent abri et nourriture : le jardin se régule seul, sans produit.' }
  };
  const CJOBS = { arrosage: { t: 'Arrosage', d: 'arrose les plantes les plus assoiffées', spec: 'semeurs' }, paillage: { t: 'Paillage', d: 'paille les plantes au sol nu (avec ta réserve de paillage)', spec: 'myceliens' }, semis: { t: 'Semis', d: 'sème tes graines en godet à la nursery', spec: 'gardiens' }, nettoyage: { t: 'Nettoyage', d: 'ramasse les déchets et en fait des pots', spec: 'semeurs' }, veille: { t: 'Veille', d: 'éloigne les animaux qui abîment les plantes et surveille la faune', spec: 'veilleurs' } };
  const ageD = s => Math.max(0, (s.day || 0) - (s.born || 0));
  function arcStarted(s, i) { return !!(s.arcStart && s.arcStart[i] != null); }
  function arcDoneIdx(s, i) { return ARCS[i].ids.every(id => s.gq.claimed[id]); }
  function arcTick(s) {
    gqInit(s); if (!s.arcV) return; if (s.arcDone) { act2Tick(s); return; } s.arcStart = s.arcStart || {};
    for (let i = 0; i < ARCS.length; i++) {
      if (arcStarted(s, i)) { if (arcDoneIdx(s, i)) continue; return; }
      if ((i === 0 || arcDoneIdx(s, i - 1)) && ageD(s) >= ARCS[i].d) { s.arcStart[i] = s.day; const k = ARCS[i].k; if (k) { learnTrad(s, k); s.arcNew = k; log(s, 'good', 'Chapitre ' + ARCS[i].n + ' : ' + ARCS[i].t + '. ' + TRADS[k].g + ' te rejoignent.'); } else { s.arcNew = 'conseil'; log(s, 'good', 'Chapitre ' + ARCS[i].n + ' : ' + ARCS[i].t + '. Les quatre peuples se réunissent.'); } }
      return;
    }
    s.arcDone = true; s.arcDoneDay = s.day; gainXp(s, 150); log(s, 'good', 'La Communauté du Noyau est réunie : les quatre peuples travaillent ensemble grâce à toi.');
  }
  function act2Tick(s) {
    if (!s.arcV || !s.arcDone || s.act2Done) return; if (s.arcDoneDay == null) s.arcDoneDay = s.day; const A = s.act2 = s.act2 || { start: {} }; A.start = A.start || {};
    const since = s.day - s.arcDoneDay;
    for (let i = 0; i < ARCS2.length; i++) {
      const done = ARCS2[i].ids.every(id => s.gq.claimed[id]);
      if (A.start[i] != null) { if (done) continue; return; }
      if (i === 0 || ARCS2[i - 1].ids.every(id => s.gq.claimed[id])) { if (since >= ARCS2[i].d || i > 0) { A.start[i] = s.day; if (ARCS2[i].k) learnTrad(s, ARCS2[i].k); if (i === ARCS2.length - 1) A.meals0 = s.meals || 0; if (ARCS2[i].k === 'veilleurs') { const gift = []; if (!s.grid.some(c => c && c.furn === 'ruche') && !(s.mats.ruche > 0)) { s.mats.ruche = (s.mats.ruche || 0) + 1; gift.push('une ruche'); } if (!s.grid.some(c => c && c.furn === 'mangeoire') && !(s.mats.mangeoire > 0)) { s.mats.mangeoire = (s.mats.mangeoire || 0) + 1; gift.push('une mangeoire'); } if (gift.length) log(s, 'good', leadName(s, 'Yuna') + ' t’offre ' + gift.join(' et ') + ' : pose-' + (gift.length > 1 ? 'les' : 'la') + ' dans une guilde fleurie.'); } s.arcNew = 'acte2-' + i; log(s, 'good', (i === 0 ? 'Acte II · La forêt nourricière. ' : '') + 'Chapitre ' + ARCS2[i].n + ' : ' + ARCS2[i].t + '.'); } }
      return;
    }
    s.act2Done = true; gainXp(s, 250); log(s, 'good', 'La forêt nourricière donne enfin : les quatre peuples fêtent les récoltes avec toi. Fin de l’acte II.');
  }
  function act2Cur(s) { const A = s.act2; if (!A || !A.start || s.act2Done) return null; for (let i = 0; i < ARCS2.length; i++) { if (A.start[i] == null) return null; for (const id of ARCS2[i].ids) if (!s.gq.claimed[id] && GQ.find(x => x.id === id)) return id; } return null; }
  function arcLevel(s) { if (!s.arcV) return 99; if (s.arcDone) return 99; let n = 0; for (let i = 0; i < ARCS.length; i++) if (arcStarted(s, i)) n = i + 1; return n; }
  function arcCur(s) { if (s.arcDone) return act2Cur(s); for (let i = 0; i < ARCS.length; i++) { if (!arcStarted(s, i)) return null; for (const id of ARCS[i].ids) if (!s.gq.claimed[id]) { const q = GQ.find(x => x.id === id); if (q) return id; } } return null; }
  function arcInfo(s) {
    const lv = arcLevel(s), out = { chap: lv, of: ARCS.length, done: !!s.arcDone, wait: null };
    if (!s.arcDone) for (let i = 0; i < ARCS.length; i++) if (!arcStarted(s, i)) { if (i === 0 || arcDoneIdx(s, i - 1)) out.wait = { i, k: ARCS[i].k || 'gardiens', d: Math.max(0, ARCS[i].d - ageD(s)) }; break; }
    return out;
  }
  function lessonAnswer(s, k, i) {
    const L = LESSONS[k]; if (!L || !s.lessons || s.lessons[k] != null) return { ok: false }; const good = i === L.ok; s.lessons[k] = good ? 1 : 0; const tk = L.tr || k;
    const m = TRADS[tk].m, pool = m.slice(1).filter(n => n !== heroOf(s) && n !== leadName(s, m[0])), mine = (s.conseil = s.conseil || []).filter(h => h.k === tk).length;
    const add = L.tr ? 1 : good ? 2 : 1; for (let j = 0; j < add; j++) s.conseil.push({ k: tk, n: pool[mine + j] || pool[pool.length - 1] || m[0], job: null });
    gainXp(s, good ? 60 : 25);
    log(s, 'good', TRADS[tk].g + ' te confient ' + (add > 1 ? add + ' membres' : 'un membre') + ' pour le Conseil' + (good ? ' (bonne réponse)' : '') + '.');
    return { ok: true, good, why: L.why, add, names: s.conseil.slice(-add).map(h => h.n) };
  }
  function conseilSet(s, idx, job) { const h = (s.conseil || [])[idx]; if (!h || (job && !CJOBS[job])) return false; h.job = job || null; return true; }
  function conseilJoy(s, k) { return (s.conseil || []).some(h => h.k === k && h.job && CJOBS[h.job].spec === k) ? 8 : (s.conseil || []).some(h => h.k === k && h.job) ? 3 : 0; }
  function conseilWork(s, ev) {
    const H = (s.conseil || []).filter(h => h.job); if (!H.length) return; const done = {};
    for (const h of H) {
      const eff = CJOBS[h.job].spec === h.k ? 2 : 1;
      if (h.job === 'arrosage') { const L = []; for (let i = 0; i < NCELL; i++) { const c = s.grid[i]; if (c && !c.treille && c.water < 45) L.push(i); } L.sort((a, b) => s.grid[a].water - s.grid[b].water); let n = 0; for (const i of L.slice(0, 3 * eff)) { const c = s.grid[i], cost = waterCost(c, s, i); if (s.tank < cost) break; s.tank -= cost; c.water = 90; n++; } done.arrosage = (done.arrosage || 0) + n; }
      else if (h.job === 'paillage') { let n = 0; for (let i = 0; i < NCELL && n < eff && s.mats.paillage > 0; i++) { const c = s.grid[i]; if (c && !c.treille && !c.mulch) { s.mats.paillage--; c.mulch = true; c.mulchDay = s.day; s.soil = clamp(s.soil + (voie(s, 'myceliens') ? .8 : .4), 0, 100); n++; } } done.paillage = (done.paillage || 0) + n; }
      else if (h.job === 'semis') { let n = 0; const c0 = s.gq.cnt.sem || 0; for (const pid of Object.keys(s.seeds || {})) { while (n < eff && s.seeds[pid] > 0 && sowSeed(s, +pid).ok) n++; if (n >= eff) break; } s.gq.cnt.sem = c0; done.semis = (done.semis || 0) + n; }
      else if (h.job === 'nettoyage') { let n = 0; for (let i = 0; i < LITTER_N && n < 3 * eff; i++) if (takeLitter(s, i)) n++; if ((s.dechets || 0) >= 2) recycleLitter(s); done.nettoyage = (done.nettoyage || 0) + n; }
      else if (h.job === 'veille') { let n = 0; for (let j = 0; j < eff; j++) { const L = s.wilds || (s.wild ? [s.wild] : []), v = L.find(x => !x.scared && !x.done && WILD[x.k] && !WILD[x.k].good); if (!v) break; v.scared = true; n++; } if (n) done.veille = (done.veille || 0) + n; }
    }
    const parts = []; if (done.arrosage) parts.push(done.arrosage + ' plante' + (done.arrosage > 1 ? 's' : '') + ' arrosée' + (done.arrosage > 1 ? 's' : '')); if (done.paillage) parts.push(done.paillage + ' paillée' + (done.paillage > 1 ? 's' : '')); if (done.semis) parts.push(done.semis + ' semis'); if (done.nettoyage) parts.push(done.nettoyage + ' déchet' + (done.nettoyage > 1 ? 's' : '') + ' ramassé' + (done.nettoyage > 1 ? 's' : '')); if (done.veille) parts.push(done.veille + ' visiteur' + (done.veille > 1 ? 's' : '') + ' éloigné' + (done.veille > 1 ? 's' : ''));
    if (parts.length) log(s, 'good', 'Le Conseil a travaillé : ' + parts.join(', ') + '.');
  }
  /* ----- Après la campagne : chaque semaine, chaque peuple formule une demande de saison (et transmet un savoir) ----- */
  const REQ = {
    gardiens: [{ c: 'sem', n: 4, t: 'Sème 4 graines ou noyaux', why: 'Semer, c’est garder une variété vivante : une graine qui dort trop longtemps perd sa force de germination.', m: [1, 2, 3, 4, 7, 8] }, { c: 'frigo', n: 2, t: 'Mets 2 graines au frigo de la nursery', why: 'Beaucoup d’arbres et d’arbustes ne germent qu’après un passage au froid : c’est la stratification. En forêt, l’hiver s’en charge ; dans la nursery, le frigo le remplace.', m: [9, 10, 11, 0, 1, 2] }, { c: 'send', n: 1, t: 'Transmets un colis de graines', why: 'Une semence partagée s’adapte à un nouveau terrain : c’est ainsi que les variétés locales sont nées.', m: [5, 6, 7, 8, 9] }, { c: 'plant', n: 4, t: 'Mets 4 jeunes plants en terre', why: 'Un jeune plant élevé en godet part avec ses racines intactes : il reprend bien mieux qu’une graine semée en plein soleil.', m: [0, 1, 2, 3, 9, 10, 11] }],
    semeurs: [{ c: 'plant', n: 5, t: 'Plante 5 nouvelles plantes', why: 'L’automne et la fin de l’hiver sont les meilleurs moments pour planter arbres et arbustes : les racines s’installent avant l’été.', m: [0, 1, 2, 9, 10, 11] }, { c: 'harvest', n: 6, t: 'Récolte 6 fois', why: 'Récolter régulièrement relance la production de beaucoup de plantes, comme les haricots ou les courgettes.', m: [4, 5, 6, 7, 8, 9] }, { c: 'water', n: 12, t: 'Arrose 12 plantes', why: 'Mieux vaut arroser peu souvent mais abondamment, le soir, au pied : les racines descendent chercher l’eau en profondeur.', m: [4, 5, 6, 7] }],
    myceliens: [{ c: 'feuillesD', n: 4, t: 'Apporte 4 brassées de feuilles mortes aux Mycéliens', why: 'En forêt, personne ne ramasse les feuilles : elles nourrissent le sol. Une couche de feuilles mortes au pied des plantes, c’est le paillage le plus simple et le plus gratuit.', m: [0, 1, 9, 10, 11] }, { c: 'mulch', n: 6, t: 'Paille 6 plantes', why: 'Un paillage de 10 cm divise par deux l’évaporation du sol : en été, c’est la meilleure assurance contre la sécheresse.', m: [3, 4, 5, 6, 7] }, { c: 'compost', n: 3, t: 'Nourris 3 plantes au compost', why: 'Le compost mûr sent le sous-bois : il est plein de champignons et de bactéries qui rendent les nutriments disponibles pour les racines.', m: [0, 1, 2, 8, 9, 10, 11] }, { c: 'meals', n: 3, t: 'Cuisine 3 repas pour les peuples', why: 'Varier les repas, c’est varier les cultures : un jardin diversifié nourrit mieux qu’un champ d’une seule plante.', m: [5, 6, 7, 8, 9, 10] }],
    veilleurs: [{ c: 'photo', n: 2, t: 'Photographie 2 visiteurs', why: 'Noter qui vient et quand, c’est suivre la santé du jardin : beaucoup d’espèces différentes, c’est un milieu en équilibre.', m: [2, 3, 4, 5, 6, 7, 8] }, { c: 'scare', n: 2, t: 'Éloigne 2 visiteurs gourmands', why: 'Chevreuils et lapins ont besoin d’un abri ailleurs : une haie épineuse protège mieux qu’une clôture.', m: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }, { c: 'detente', n: 3, t: 'Prends 3 moments d’observation', why: 'Rester immobile dix minutes suffit souvent à voir arriver mésanges, rouges-gorges et insectes qu’on ne remarque pas en marchant.', m: [0, 1, 9, 10, 11] }]
  };
  const reqCnt = (s, c) => c === 'plant' ? (s.maxPlantings || 0) : c === 'meals' ? (s.meals || 0) : c === 'send' ? (s.sent || 0) : c === 'photo' ? (s.gq.cnt.act_photo || 0) : c === 'detente' ? (s.gq.cnt.act_detente || 0) : (s.gq.cnt[c] || 0);
  function reqList(s) {
    const w = Math.floor(ageD(s) / 7), mo = dateOf(s.day).m;
    if (!s.req || s.req.w !== w) {
      if (s.req) s.req.list.forEach(r => { if (!s.gq.claimed[r.id]) { const f = (s.family || []).find(m => m.trad === r.k); if (f) f.joy = Math.max(0, f.joy - 6); } });
      const rng = mulberry(w * 977 + 13), list = [];
      TRAD_KEYS.forEach(k => { const pool = REQ[k].filter(x => x.m.includes(mo)), T = (pool.length ? pool : REQ[k])[Math.floor(rng() * (pool.length || REQ[k].length))]; list.push({ k, id: 'r_' + k + '_' + w, c: T.c, n: T.n, t: T.t, why: T.why, base: reqCnt(s, T.c) }); });
      s.req = { w, list };
    }
    const left = 7 - ageD(s) % 7;
    return s.req.list.map(r => { const have = Math.min(r.n, Math.max(0, reqCnt(s, r.c) - r.base)), claimed = !!s.gq.claimed[r.id]; const rw = { compost: 1 }; return { id: r.id, req: r.k, t: TRADS[r.k].g + ' : ' + r.t, say: r.why + ' (' + left + ' jour' + (left > 1 ? 's' : '') + ' pour le faire.)', have, need: r.n, done: have >= r.n, claimed, rw, label: rwLabel(rw), daily: false, go: 'c-' + r.c, chain: false }; });
  }
  /* Les « méchants » du climat : quand une intempérie est annoncée, Guildéon propose de préparer le jardin avant son arrivée.
     Réussie à temps, elle rapporte du paillage ; l’intempérie passée, elle disparaît. */
  const WXDEF = { canicule: { c: 'water', n: 3, t: 'La Canicule arrive : arrose 3 plantes avant la chaleur', why: 'Une plante bien arrosée la veille et paillée garde ses forces pendant les grosses chaleurs. À l’ombre d’un arbre, elle souffre encore moins.' }, secheresse: { c: 'mulch', n: 2, t: 'La Sécheresse approche : paille 2 plantes', why: 'Le paillage est une couverture pour le sol : il garde l’humidité des jours plus longtemps et protège la vie du sol.' }, gel: { c: 'mulch', n: 2, t: 'Le Gel menace : paille 2 jeunes plantes', why: 'Une couche de paillage au pied protège les racines du froid. Les plantes frileuses sont plus à l’abri près d’une serre ou d’un grand arbre.' }, tempete: { c: 'harvest', n: 2, t: 'La Tempête se lève : récolte avant qu’elle passe', why: 'Le vent arrache fruits et feuilles. Une haie haute, une guilde serrée et des tuteurs protègent arbres et arbustes.' }, orage: { c: 'harvest', n: 2, t: 'La Grêle menace : récolte ce qui est mûr', why: 'La grêle abîme les plantes basses. Une serre ou des plantes plus hautes autour les protègent.' } };
  function wxDefense(s) {
    if (!s.yali || !s.chosen || !(s.boosters > 0)) return null; const f = forecastInfo(s);
    if (f && WXDEF[f.kind] && f.days >= 1 && (!s.wxd || s.wxd.day !== s.day + f.days || s.wxd.ev !== f.kind)) { const D = WXDEF[f.kind]; s.wxd = { ev: f.kind, day: s.day + f.days, c: D.c, n: D.n, base: reqCnt(s, D.c) }; }
    if (!s.wxd || s.day > s.wxd.day) return null; const D = WXDEF[s.wxd.ev], id = 'w_' + s.wxd.ev + '_' + s.wxd.day, have = Math.min(s.wxd.n, Math.max(0, reqCnt(s, s.wxd.c) - s.wxd.base)), rw = { paillage: 2 }, left = s.wxd.day - s.day;
    return { id, t: D.t, say: D.why + (left > 0 ? ' (' + left + ' jour' + (left > 1 ? 's' : '') + ' avant son arrivée.)' : ' (C’est aujourd’hui !)'), have, need: s.wxd.n, done: have >= s.wxd.n, claimed: !!s.gq.claimed[id], rw, label: rwLabel(rw), daily: false, go: 'c-' + D.c, chain: false, wx: s.wxd.ev };
  }
  /* Mission de saison (mode peuples, pendant la campagne) : dès l’arrivée, un peuple déjà rencontré demande un geste de la saison en cours ;
     une nouvelle demande à chaque saison du jeu. Pas de pénalité si on la manque : elle est simplement remplacée. */
  const SAISON_N = ['hiver', 'printemps', 'été', 'automne'], saisonOf = m => m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3;
  function seasonMission(s) {
    if (!s.yali || !s.arcV || s.arcDone || !s.chosen || !(s.boosters > 0)) return null; /* après le premier colis */
    const d = dateOf(s.day), si = saisonOf(d.m), key = (d.m === 11 ? d.y + 1 : d.y) * 4 + si;
    if (!s.smis || s.smis.key !== key) {
      const met = TRAD_KEYS.filter(k => (s.met || {})[k]), ks = met.length ? met : TRAD_KEYS, rng = mulberry(key * 389 + 7), pool = [];
      const fill = list => list.forEach(k => REQ[k].forEach(x => { if (x.m.includes(d.m) && x.c !== 'send' && x.c !== 'meals') pool.push({ k, x }); })); fill(ks); if (!pool.length) fill(TRAD_KEYS);
      if (!pool.length) return null; const pk = pool[Math.floor(rng() * pool.length)];
      s.smis = { key, k: pk.k, c: pk.x.c, n: pk.x.n, t: pk.x.t, why: pk.x.why, base: reqCnt(s, pk.x.c), sn: SAISON_N[si] };
    }
    const r = s.smis, id = 's_' + r.key, have = Math.min(r.n, Math.max(0, reqCnt(s, r.c) - r.base)), rw = { compost: 1, paillage: 2 };
    return { id, t: 'Mission ' + (r.sn === 'été' ? 'de l’été' : r.sn === 'automne' ? 'de l’automne' : r.sn === 'hiver' ? 'de l’hiver' : 'du printemps') + ' · ' + TRADS[r.k].g + ' : ' + r.t, say: r.why, have, need: r.n, done: have >= r.n, claimed: !!s.gq.claimed[id], rw, label: rwLabel(rw), daily: false, go: 'c-' + r.c, chain: false, season: r.sn };
  }
  const CHAIN = ['faux1', 'spot1', 'plant1', 'plant2', 'serre0', 'semis1', 'plant3', 'paille1', 'wild1', 'mush1', 'skill1', 'terreau1', 'cut1', 'booster', 'shop1', 'guilde1'];
  const CHAIN_Y = ['plant1', 'gink1'].concat(CHAIN.filter(id => id !== 'plant1' && id !== 'faux1' && id !== 'wild1' && id !== 'mush1'));
  const QGY_GATE = { faux1: () => false, wild1: s => succession(s) >= .3 && s.maxPlantings >= 6, mush1: s => succession(s) >= .55 && s.maxPlantings >= 15 }; // Yali : on ouvre d'abord le colis
  const CH = s => s.arcV ? (s.arcDone ? ARC_CHAIN.concat(ACT2_CHAIN) : ARC_CHAIN) : s.nurs ? (s.yali ? CHAIN_Y : CHAIN) : CHAIN.filter(id => !NURS_ONLY.has(id));
  /* Textes propres au début de Yali (nouvelles parties) : colis, Gardiens, rencontre du Semeur. */
  const GQY = {
    spot1: { t: 'Pose ta première guilde', say: 'La terre est nue et épuisée : il faut y faire revenir la vie. Une guilde, c’est une petite équipe de plantes qui s’entraident, comme dans une forêt : un arbre au centre, des arbustes, des herbacées, des racines et des couvre-sol. Elles se partagent la lumière, l’eau et les nutriments. Touche la Pelle, choisis « Petite guilde » et place-la sur le sol nu. La petite source, au bord du terrain, nous donne l’eau pour les arroser.' },
    paille1: { t: 'Paille tes 3 premières plantes', say: 'Le paillage protège le sol nu comme une couverture : il garde l’eau, nourrit la terre en se décomposant et évite l’arrosage à répétition. Les Gardiens t’en ont donné une réserve : dans ta barre de ressources, touche « Paillage » puis une plante. Fais-le sur 3 plantes.' },
    plant1: { t: 'Ouvre le colis de graines', say: 'L’oiseau messager a déposé un colis : une autre communauté nous confie des graines. Ouvre-le avec Guildéon. Les Gardiens du Noyau y ont glissé deux jeunes plants déjà en godet, prêts à planter. Les autres cartes sont des graines et des noyaux à semer dans la nursery.' },
    plant2: { t: 'Plante tes deux premiers plants', say: 'Touche ta guilde (elle clignote en jaune) : en haut, les plants prêts à planter ; en dessous, ce qui est déjà planté. Touche un plant pour le mettre en terre : l’arbre au centre, les petites plantes autour. Guildéon te montre : plante tes 2 premiers plants.' },
    tonte1: { t: 'Fauche 4 zones d’herbe', need: 4, say: 'L’herbe est revenue près du jardin. Prends la faux, puis touche l’herbe : tu gagnes du paillage.' },
    serre0: { t: 'Découvre la nursery des Gardiens', say: 'La grande serre est le refuge des Gardiens du Noyau. Ils y gardent les semences et les font germer en godet avant la mise en terre. Ouvre la nursery : tes graines à semer et tes 6 godets de départ t’y attendent.' },
    semis1: { t: 'Fais ton premier semis avec le Semeur', say: 'À l’atelier, un Semeur t’apprend à préparer le terrain et à semer au bon moment. Dans la nursery, choisis une graine ou un noyau et touche « Semer ». Il prend un godet et germe en quelques minutes (les graines d’arbres et d’arbustes passent d’abord par le frigo, après tes trois premiers semis). Une nouvelle graine t’est offerte chaque jour : sème-en 3 en tout, sans te presser.' }
  };
  /* coups de pouce : une mission de l'histoire ne doit jamais attendre un point de compétence déjà dépensé ni des arbustes que l'on n'a pas.
     s.dons (facultatif) : cadeaux déjà faits. */
  const APPREND = { skill1: ['bouture', 'Mei'], cut1: ['bouture', 'Mei'], trogne1: ['trogne', 'Zuri'], fab1: ['fabrication', 'Indira'], soin1: ['fabrication', 'Indira'] };
  function coupDePouce(s, cur) {
    if (!s.arcV || !cur) return; const a = APPREND[cur], d = s.dons = s.dons || {};
    if (a && skillLevel(s, a[0]) < 1 && !((s.pts || 0) >= 1) && (s.maxPlantings || 0) >= SKILLS[a[0]].req) {
      if (cur === 'skill1' && d.skill1 == null) { d.skill1 = s.day; s.pts = (s.pts || 0) + 1; log(s, 'good', 'Mei t’offre 1 point de compétence pour apprendre la bouture.'); }
      else { s.skills.lv[a[0]] = 1; const m = swapTxt(s, a[1]) + ' t’apprend une compétence : ' + SKILLS[a[0]].n + '.'; (s.skillNotes = s.skillNotes || []).push(m); log(s, 'good', m); }
    }
    if (cur === 'miel1' && d.miel1 == null && mielHiver(s) && ruchePosee(s)) d.miel1 = s.day; /* reste acquis si la saison du miel commence entre-temps */
    if (cur === 'haie1' && d.haie1 == null) { d.haie1 = s.day; [[47, 2], [46, 1], [49, 1]].forEach(([p, n]) => { if (P[p]) s.cards[p] = (s.cards[p] || 0) + n; }); log(s, 'good', 'Les Semeurs t’offrent 4 arbustes pour ta première haie.'); }
  }
  /* la grande quête reste visible après l'acte I, et devient la mission principale quand la campagne est finie */
  function biaMission(s) {
    if (!s.yali || !s.arcV || !s.arcDone || lieuOf(s) !== 'jardin' || gqInit(s).claimed.bia1 || (s.monde && s.monde.anc)) return null; const have = Math.min(MABU_CIBLE, Math.floor(mabuProgress(s) * MABU_CIBLE + 1e-6)), rw = { paillage: 5, compost: 3 };
    return { id: 'bia1', t: 'Relie ton jardin à Białowieża', say: 'Ajoute des guildes complètes et relie-les par des haies. Une haie compte pour 1 pas, une petite guilde 1, une moyenne 2, une grande 3. Il en faut ' + MABU_CIBLE + '.', have: s.monde && s.monde.bia != null ? MABU_CIBLE : have, need: MABU_CIBLE, done: have >= MABU_CIBLE || !!(s.monde && s.monde.bia != null), claimed: false, rw, label: rwLabel(rw), daily: false, go: 'c-corridor', chain: false };
  }
  /* où poser une haie : au bord des guildes, d'abord entre deux guildes */
  function hedgeSpots(s, bounds) {
    const gs = (s.spots || []).filter(o => o.t === 'guild'), out = [];
    gs.forEach(g => { for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, R = SPOT_R[g.n] + 1.75, c = Object.assign({}, s, { spots: s.spots.slice() }), r = addSpot(c, 'hedge', 6, g.x + R * Math.cos(a), g.z + R * Math.sin(a), 0, bounds); if (!r.ok || !r.spot.g) continue;
      const d = discsOf(r.spot), n = gs.filter(o => discGap(d, discsOf(o)) <= HEDGE_LINK).length, deja = s.spots.some(o => o.t === 'hedge' && !o.b && discGap(d, discsOf(o)) < 2); if (n) out.push({ x: g.x + R * Math.cos(a), z: g.z + R * Math.sin(a), sx: r.spot.x, sz: r.spot.z, n: n - (deja ? .5 : 0) });
    } });
    const L = []; out.sort((a, b) => b.n - a.n).forEach(p => { if (L.length < 5 && L.every(q => Math.hypot(q.sx - p.sx, q.sz - p.sz) > 3.5)) L.push(p); }); return L;
  }
  /* la mission du miel hors saison (octobre à avril) : poser la ruche suffit, le miel viendra à la belle saison */
  const ruchePosee = s => s.grid.some(c => c && c.furn === 'ruche'), mielHiver = s => { const m = dateOf(s.day).m; return !!(s.yali && s.arcV) && (m < 4 || m > 8); };
  const MIEL_H = { t: 'Installe une ruche', say: 'Les abeilles se reposent à la saison froide : pas de miel pour l’instant. Pose leur ruche près des fleurs, elles seront prêtes au printemps. Tu récolteras le miel de mai à septembre.' };
  const qY = (q, s) => q.id === 'miel1' && !(s.gq.cnt.honey > 0) && (mielHiver(s) || (s.dons && s.dons.miel1 != null)) ? MIEL_H : s.yali && GQY[q.id] || null;
  const qT = (q, s) => { const y = qY(q, s); return y ? y.t : (s.nurs && q.tN) || q.t; }, qS = (q, s) => { const y = qY(q, s); return y ? y.say : (s.nurs && q.sayN) || q.say; }, qN = (q, s) => (qY(q, s) || {}).need || (s.nurs && q.needN) || q.need;
  const NURS_ONLY = new Set(['semis1', 'plant3']);
  function chainCur(s) { gqInit(s); if (s.arcV) return arcCur(s); if ((s.maxPlantings || 0) >= 14) return null; for (const id of CH(s)) { const q = GQ.find(x => x.id === id); if (q && !s.gq.claimed[id] && q.have(s) < qN(q, s)) return id; } return null; }
  function quests(s) {
    gqInit(s); const out = [];
    if (s.arcV) arcTick(s); const strict = s.arcV ? true : (s.maxPlantings || 0) < 14; const cur = chainCur(s); coupDePouce(s, cur); const sideC = [];
    for (const q of GQ) { if (q.yOnly && !s.yali) continue; if (q.arcOnly && !s.arcV) continue; if (NURS_ONLY.has(q.id) && !s.nurs) continue; if (s.yali && s.nurs && QGY_GATE[q.id] && !(s.arcV && (ARC_CHAIN.includes(q.id) || (s.arcDone && ACT2_CHAIN.includes(q.id)))) && !QGY_GATE[q.id](s) && !s.gq.claimed[q.id] && !(q.have(s) > 0)) continue; const nd = qN(q, s), inC = CH(s).includes(q.id); if (strict) { if (inC && cur !== q.id && !s.gq.claimed[q.id] && !(q.have(s) >= nd && (!cur || CH(s).indexOf(q.id) < CH(s).indexOf(cur)))) continue; if (!inC && (cur || s.arcV)) { if (!s.arcV) continue; const pk = questPeuple(q.id); if (s.gq.claimed[q.id] || !pk || !(s.met || {})[pk] || arcLevel(s) <= 1 || (q.gate && !q.gate(s))) continue; if (!(q.have(s) >= qN(q, s))) { sideC.push(q); continue; } } } if (q.gate && !(strict && inC) && !q.gate(s) && !(s.gq.claimed[q.id]) && !(q.have(s) > 0)) continue; const have = Math.min(nd, q.have(s)), done = have >= nd, claimed = !!s.gq.claimed[q.id]; out.push({ id: q.id, t: qT(q, s), say: (inC && strict && (s.arcV ? ARC_STORY[q.id] : STORY[q.id]) ? (s.arcV ? ARC_STORY[q.id] : STORY[q.id]) + ' ' : '') + qS(q, s), ch: inC && strict ? chapterOf(q.id, s) : null, have, need: nd, done, claimed, rw: q.rw, label: rwLabel(q.rw), daily: false, go: q.go || '', chain: inC && strict }); }
    if (sideC.length) { const nS = s.arcDone ? 4 : 3, off = Math.floor(ageD(s) / 7) % sideC.length; for (let j = 0; j < Math.min(nS, sideC.length); j++) { const q = sideC[(off + j) % sideC.length], nd = qN(q, s); out.push({ id: q.id, t: qT(q, s), say: qS(q, s), ch: null, have: Math.min(nd, q.have(s)), need: nd, done: false, claimed: false, rw: q.rw, label: rwLabel(q.rw), daily: false, go: q.go || '', chain: false }); } }
    if (s.arcV && s.arcDone) reqList(s).forEach(r => out.push(r));
    { const gm = guideMission(s); if (gm) out.unshift(gm); const bm = biaMission(s); if (bm) { if (s.act2Done || bm.done) out.unshift(bm); else out.push(bm); } }
    { const sm = seasonMission(s); if (sm) out.push(sm); const wd = wxDefense(s); if (wd) out.push(wd); }
    const dcd = s.gq.dc.day === s.day ? s.gq.dc : {}, cl = s.grid.filter(c => c && !c.treille);
    const feas = x => x.k === 'water' ? cl.filter(c => c.water < 60).length + (dcd.water || 0) >= x.need : x.k === 'harvest' ? cl.filter(c => c.ready).length + (dcd.harvest || 0) >= x.need : (s.mats.paillage > 0 || (dcd.mulch || 0) > 0) && cl.length >= x.need;
    let di = s.day % DAILY.length; for (let t = 0; t < DAILY.length && !feas(DAILY[di]) && !(dcd[DAILY[di].k] > 0); t++) di = (di + 1) % DAILY.length;
    const d = DAILY[di], okD = feas(d) || dcd[d.k] > 0, dc = s.gq.dc.day === s.day ? (s.gq.dc[d.k] || 0) : 0, did = 'j' + s.day;
    if (okD && (s.day % 3 === 0 || dc > 0) || s.gq.claimed[did]) out.push({ id: did, t: d.t, say: d.say, have: Math.min(d.need, dc), need: d.need, done: dc >= d.need, claimed: !!s.gq.claimed[did], rw: d.rw, label: rwLabel(d.rw), daily: true, go: 'c-' + d.k });
    out.forEach(q => { if (s.yali) { q.fv = 0; return; } q.fv = q.daily ? (s.succV === 2 ? 2 : 3) : Math.max(s.succV === 2 ? 3 : 5, Math.round((s.succV === 2 ? 3 : 5) + ((q.rw && q.rw.boost) || 0) * (s.succV === 2 ? .3 : .5))); q.label = (q.label ? q.label + ' + ' : '') + q.fv + ' ginkgos'; });
    return s.yali && LEAD_SWAP[heroOf(s)] ? out.map(q => Object.assign({}, q, { t: swapTxt(s, q.t), say: swapTxt(s, q.say) })) : out;
  }
  /* Le premier animal revient souvent avant le chapitre des Veilleurs : sa mission est validée à son arrivée, pendant la scène de Yuna.
     Elle reste dans le chapitre IV si l'animal n'est pas encore là : rien ne peut bloquer. */
  function firstAnimalQuest(s) {
    gqInit(s); const q = GQ.find(x => x.id === 'vivant1'); if (!s.arcV || !s.firstAnimal || !q || s.gq.claimed.vivant1) return null;
    s.gq.claimed.vivant1 = s.day + 1; s.mats.paillage = (s.mats.paillage || 0) + q.rw.paillage; gainXp(s, 40);
    const label = '+' + q.rw.paillage + ' paillage'; log(s, 'good', 'Guildéon : objectif « ' + q.t + ' » réussi. Bonus : ' + label + '.'); return { t: q.t, label };
  }
  function claimQuest(s, id) {
    const q = quests(s).find(x => x.id === id); if (!q || !q.done || q.claimed) return { ok: false }; gainXp(s, 40);
    if (q.req) { const f = (s.family || []).find(m => m.trad === q.req); if (f) f.joy = Math.min(100, f.joy + 12); s.reqDone = (s.reqDone || 0) + 1; }
    s.gq.claimed[id] = s.day + 1;
    for (const k of ['paillage', 'compost']) if (q.rw[k]) s.mats[k] = (s.mats[k] || 0) + q.rw[k];
    if (q.rw.items) Object.keys(q.rw.items).forEach(k => { s.mats[k] = (s.mats[k] || 0) + q.rw.items[k]; });
    if (q.rw.eau) s.tank = Math.min(s.tankMax, s.tank + q.rw.eau);
    if (q.rw.pts) { s.pts = (s.pts || 0) + q.rw.pts; checkSkills(s); } if (q.rw.chemin) s.mats.chemin = (s.mats.chemin || 0) + q.rw.chemin; if (q.rw.cuve) s.mats.cuve = (s.mats.cuve || 0) + q.rw.cuve;
    s.feves = (s.feves || 0) + q.fv;
    if (q.rw.boost) s.boostUntil = Math.min(s.day + 60, Math.max(s.boostUntil, s.day) + q.rw.boost);
    log(s, 'good', 'Guildéon : objectif « ' + q.t + ' » réussi. Bonus : ' + q.label + '.');
    return { ok: true, label: q.label, t: q.t };
  }
  function guildeon(s) {
    const qs = quests(s), ready = qs.filter(q => q.done && !q.claimed), open = qs.filter(q => !q.done && !q.daily && !q.claimed), daily = qs.find(q => q.daily);
    let text, mood = 'talk';
    if (ready.length) { text = 'Bravo ! « ' + ready[0].t + ' » est réussi. Touche-moi pour récupérer ton bonus.'; mood = 'joy'; }
    else if (open.length) text = open[0].chain ? 'Objectif : « ' + open[0].t + ' ». Touche-moi, je t’explique tout.' : open[0].say;
    else if (s.arcV && !s.arcDone && arcInfo(s).wait) { const w = arcInfo(s).wait; text = w.d > 0 ? TRADS[w.k].g + ' arrivent dans ' + w.d + ' jour' + (w.d > 1 ? 's' : '') + ' : ' + ARCS[w.i].t.toLowerCase() + '. En attendant, prends soin de tes plantes.' : 'Termine d’abord les missions du chapitre en cours.'; }
    else if (daily && !daily.claimed) text = daily.say;
    else text = 'Ta forêt est belle. Reviens demain pour un nouveau défi !';
    return { text, mood, ready: ready.length, qs, guilds: guilds(s).n, boost: Math.max(0, s.boostUntil - s.day) };
  }

  function spotFx(s, i) {
    if (!s.spots) return { g: 1, r: 0, gel: 0, ev: 1 }; const sp = spotOf(s, i); if (!sp) return { g: 1, r: 0, gel: 0, ev: 1 };
    if (sp.t === 'single') return sp.f ? { g: 1, r: 0, gel: 0, ev: 1 } : { g: .6, r: -.35, gel: -3, ev: 1.25 };
    const pl = sp.cells.filter(j => s.grid[j] && !s.grid[j].treille && P[s.grid[j].pid]), n = sp.cells.length, gr = new Set(pl.map(j => { const st = P[s.grid[j].pid].strate; return st === 'Herbacée' || st === 'Racine' || st === 'Couvre-sol' ? 'bas' : st; }));
    if (sp.b) return { g: 1.2, r: -.05, gel: -1, ev: .88 };
    if (sp.t === 'hedge') { const q = Math.min(1, pl.length / n), late = sp.hs === 0 && s.day - (sp.d0 || 0) < 120 ? .8 : 1; return { g: (1.05 + .25 * q) * late, r: .1 + .3 * q, gel: .5 + 1.5 * q, ev: .95 - .1 * q }; }
    const q = Math.min(1, .55 * pl.length / Math.max(3, n * .75) + .45 * gr.size / 4), hb = hedgeBorder(s, sp); return { g: (1.3 + .7 * q) * (voie(s, 'semeurs', 10) ? 1.1 : 1), r: .3 + .4 * q + (hb ? .12 : 0), gel: 2 + 3 * q + (hb ? 1.5 : 0), ev: (.9 - .2 * q) * (hb ? .9 : 1), hb };
  }
  /* ----- haies : elles bordent les guildes, coupent le vent, abritent la faune et relient les guildes en corridor vers la première forêt ----- */
  const HEDGE_LINK = 3.2; /* écart maximal entre deux bords pour qu'une haie touche une guilde ou une autre haie */
  const hedgeSeason = m => m >= 10 || m <= 2; /* plantation des haies champêtres : de novembre à mars */
  function hgPair(a, b) { return (a.t === 'hedge' && !a.b && b.t === 'guild') || (b.t === 'hedge' && !b.b && a.t === 'guild'); }
  /* la haie se pose contre le bord de la guilde la plus proche, tangente à son cercle, du côté où l'on a touché */
  function hedgeSnap(s, x, z) {
    let best = null, bd = 1e9; for (const o of s.spots || []) { if (o.t !== 'guild' || !SPOT_R[o.n]) continue; const d = Math.hypot(x - o.x, z - o.z) - SPOT_R[o.n]; if (d < bd) { bd = d; best = o; } }
    if (!best || bd > 5) return null; let ux = x - best.x, uz = z - best.z; const L = Math.hypot(ux, uz); if (L < .01) { ux = 0; uz = 1; } else { ux /= L; uz /= L; }
    const D = SPOT_R[best.n] + .85 + .9; return { id: best.id, x: best.x + ux * D, z: best.z + uz * D, a: Math.atan2(ux, -uz) };
  }
  function discGap(A, B) { let g = 1e9; for (const a of A) for (const b of B) g = Math.min(g, Math.hypot(a[0] - b[0], a[1] - b[1]) - a[2] - b[2]); return g; }
  /* une haie compte quand au moins 4 de ses 6 places sont plantées ; sa valeur suit la santé des arbustes */
  function hedgeLive(s, sp) { if (sp.t !== 'hedge' || sp.b) return 0; let n = 0, h = 0; for (const i of sp.cells) { const c = s.grid[i]; if (c && !c.treille && P[c.pid]) { n++; h += Math.max(0, Math.min(100, c.health)); } } return n >= 4 ? h / n / 100 : 0; }
  /* guilde bordée par une haie vivante : coupe-vent */
  function hedgeBorder(s, sp) { if (sp.t !== 'guild' || !SPOT_R[sp.n]) return false; const me = discsOf(sp); return (s.spots || []).some(o => o.t === 'hedge' && !o.b && hedgeLive(s, o) > 0 && discGap(me, discsOf(o)) <= HEDGE_LINK); }
  /* réseau du corridor : guildes complètes (îlots) et haies vivantes (chemins). Seules les haies relient ; on garde le plus grand réseau. */
  function corridorNet(s) {
    const nodes = []; for (const h of lifeHalos(s)) { const sp = s.spots.find(o => o.id === h.id); nodes.push({ id: h.id, k: 'g', x: h.x, z: h.z, w: (HALO_W[h.n] || 1) * h.v, d: discsOf(sp) }); }
    for (const sp of s.spots || []) { const v = hedgeLive(s, sp); if (v > 0) nodes.push({ id: sp.id, k: 'h', x: sp.x, z: sp.z, w: v, d: discsOf(sp) }); }
    const par = nodes.map((_, i) => i), f = i => par[i] === i ? i : (par[i] = f(par[i])), edges = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { if (nodes[i].k === 'g' && nodes[j].k === 'g') continue; if (discGap(nodes[i].d, nodes[j].d) <= HEDGE_LINK) { edges.push([i, j]); par[f(i)] = f(j); } }
    const comp = {}; nodes.forEach((n, i) => { const r = f(i); (comp[r] = comp[r] || { w: 0, h: 0, g: 0, m: [] }); comp[r].w += n.w; comp[r][n.k]++; comp[r].m.push(i); });
    let best = null; for (const k in comp) { const c = comp[k]; if (c.h && (!best || c.w > best.w)) best = c; }
    const inB = new Set(best ? best.m : []);
    return { nodes: nodes.map((n, i) => ({ id: n.id, k: n.k, x: n.x, z: n.z, on: inB.has(i), d: n.d.map(q => [q[0], q[1], q[2]]) })), edges: edges.filter(e => inB.has(e[0])), w: best ? best.w : 0, g: best ? best.g : 0, h: best ? best.h : 0 };
  }
  function cleanFurnSpots(s) { if (!s.spots) return; s.spots = s.spots.filter(o => !o.f || s.grid[o.cells[0]] || (s.pq || []).some(q => q.i === o.cells[0])); }
  function addSpot(s, t, n, x, z, a, bounds) {
    const isB = t === 'butte'; if (isB) t = 'hedge';
    s.spots = s.spots || []; const want = t === 'guild' ? (GSL[n] || GSL[3]).length : t === 'hedge' ? 6 : 1;
    const used = new Set(); s.spots.forEach(o => o.cells.forEach(j => used.add(j))); (s.pq || []).forEach(q => used.add(q.i));
    const cells = []; for (let i = 0; i < NCELL && cells.length < want; i++) if (isActive(s, i) && !s.grid[i] && !used.has(i)) cells.push(i);
    if (cells.length < want) return { ok: false, msg: 'Plus assez de terrain libre : agrandis le jardin.' };
    const sp = { id: (s.sid = (s.sid || 0) + 1), t, n: t === 'guild' ? n : want, x, z, a: a || 0, cells }; if (isB) sp.b = 1;
    if (t === 'hedge' && !isB) { const m = dateOf(s.day).m; sp.d0 = s.day; sp.hs = hedgeSeason(m) ? 1 : 0; const gd = hedgeSnap(s, x, z); if (gd) { sp.x = gd.x; sp.z = gd.z; sp.a = gd.a; sp.g = gd.id; } } if (t === 'single' && bounds && bounds.f) { sp.f = 1; if (bounds.r) sp.r = bounds.r; bounds = bounds.b; }
    for (let it = 0; it < 8; it++) {
      let moved = false; const mine = discsOf(sp);
      for (const o of s.spots) for (const d2 of discsOf(o)) for (const d1 of mine) { const dx = d1[0] - d2[0], dz = d1[1] - d2[1], dd = Math.hypot(dx, dz), need = d1[2] + d2[2] + (sp.f || o.f || hgPair(sp, o) ? .8 : 1.6); if (dd < need) { const u = dd > .01 ? 1 / dd : 1; sp.x += (dd > .01 ? dx * u : 1) * (need - dd); sp.z += (dd > .01 ? dz * u : 0) * (need - dd); moved = true; break; } }
      if (bounds) { const R = spotRadius(sp) + .3, nx = Math.max(-bounds[0] + R, Math.min(bounds[0] - R, sp.x)), nz = Math.max(-bounds[1] + R, Math.min(bounds[1] - R, sp.z)); if (nx !== sp.x || nz !== sp.z) { sp.x = nx; sp.z = nz; moved = true; } }
      if (!moved) break;
    }
    for (const o of s.spots) for (const d2 of discsOf(o)) for (const d1 of discsOf(sp)) if (Math.hypot(d1[0] - d2[0], d1[1] - d2[1]) < d1[2] + d2[2] + (sp.f || o.f || hgPair(sp, o) ? .5 : 1.3)) return { ok: false, msg: 'Pas la place ici : choisis un endroit plus dégagé.' };
    if (bitBlocked(s, discsOf(sp))) return { ok: false, msg: 'Le sol est bitumé ici (un vieux parking) : rien ne peut y pousser. Débitume d’abord cette zone (mission de Guildéon).' };
    s.spots.push(sp); bump(s); return { ok: true, spot: sp };
  }
  function spotCands(s, t, n, bounds) {
    if (t === 'butte') t = 'hedge'; s.spots = s.spots || []; const want = t === 'guild' ? (GSL[n] || GSL[3]).length : t === 'hedge' ? 6 : 1;
    const used = new Set(); s.spots.forEach(o => o.cells.forEach(j => used.add(j))); (s.pq || []).forEach(q => used.add(q.i)); let nf = 0; for (let i = 0; i < NCELL && nf < want; i++) if (isActive(s, i) && !s.grid[i] && !used.has(i)) nf++;
    if (nf < want || !bounds) return [];
    const tmp = { t, n: t === 'guild' ? n : want, x: 0, z: 0, a: 0, cells: new Array(want).fill(0) }, R = spotRadius(tmp) + .3, ok = (x, z) => { tmp.x = x; tmp.z = z; const mine = discsOf(tmp); if (bitBlocked(s, mine)) return false; for (const o of s.spots) for (const d2 of discsOf(o)) for (const d1 of mine) if (Math.hypot(d1[0] - d2[0], d1[1] - d2[1]) < d1[2] + d2[2] + (o.f ? .5 : 1.3)) return false; return true; };
    const out = [], gap = Math.max(R * 1.5, 3.4); for (let x = -bounds[0] + R; x <= bounds[0] - R + .01; x += 1.5) for (let z = -bounds[1] + R; z <= bounds[1] - R + .01; z += 1.5) { if (out.length >= 24) return out; if (out.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; if (ok(x, z)) out.push([x, z]); } return out;
  }
  function removeSpot(s, id, force) {
    const k = (s.spots || []).findIndex(o => o.id === id); if (k < 0) return { ok: false }; const sp = s.spots[k];
    if (sp.cells.some(i => s.grid[i] || (s.pq || []).some(q => q.i === i))) {
      if (!force) return { ok: false, msg: 'Retire d’abord les plantes de cet emplacement.' };
      sp.cells.forEach(i => { cancelPlant(s, i); let g = 0; while (s.grid[i] && g++ < 4) remove(s, i); s.grid[i] = null; });
    }
    s.spots.splice(k, 1); bump(s); return { ok: true };
  }
  function adoptLegacy(s) {
    if (s.spots) return; s.spots = []; const byK = {}, used = new Set();
    s.grid.forEach((c, i) => { if (c) { used.add(i); (byK[gkOf(i)] = byK[gkOf(i)] || []).push(i); } });
    Object.keys(byK).forEach((k, idx) => { const cs = byK[k].slice(), want = cs.length <= 3 ? 3 : 5, tot = GSL[want].length; for (let i = 0; i < NCELL && cs.length < tot; i++) if (isActive(s, i) && !used.has(i)) { cs.push(i); used.add(i); }
      s.spots.push({ id: (s.sid = (s.sid || 0) + 1), t: 'guild', n: want, x: ((idx % 4) - 1.5) * 5.2, z: (((idx / 4) | 0) - 1) * 5.2, a: 0, cells: cs }); });
  }
  return { rwLabel, GRAZ, CHEESE, milkInfo, makeCheese, releaseCoop, MACRO, macroPer100, macroGroup, macroStats, balanceOf, spotCands, TF, tfOptions, tfSlots, startJob, jobsReady, collectJobs, useCellar, OUTFIT, dailySeeds, scores, faunaShield, FAUNA, setRhythm(b) { RHYTHM = !!b; }, targetDays, discsOf, spotFx, cleanFurnSpots, adoptLegacy, addSpot, removeSpot, spotOf, cellPos, slotsOf, spotRadius, gkOf, gcells, GW, setGuild(s, k, x, z) { s.free = true; (s.gpos = s.gpos || {})[k] = [x, z]; }, guildEmpty(s, k) { return gcells(k).every(j => !s.grid[j]) && !(s.pq || []).some(q => gkOf(q.i) === k); }, XPM, gainXp, levelOf, xpNeed, xpInfo, skillState, skillUp, advList, advUp, advState, hasAdv, ADV, queuePlant, cancelPlant, finishPlant, flushPlantQueue, plantSpeed, forecastInfo, buildPoulailler, buildGrazer, henInfo, compostInfo, SKILLS, RECIPES, skillLevel, skillList, boutureCheck, bouturer, cutsOf, cutsReady, SEM_MAX, semsOf, semsReady, semisCheck, semer, collectSem, collectSems, collectCut, collectCuts, CUT_DAYS, CUT_MAX, craft, greffeCheck, greffer, takeNotes, SHOP, RECYCLE, shopInfo, shopBuy, shoot, mgToday, mgFinish, mgInfo, quiz, quizInfo, quizResult, pochetteInfo, pochetteBuy, recycleCards, recycleDoubles, recycleValue, hamacOk, useOrtie, usePrele, placeNichoir, useOya, useMycor, useCuve, buildAtelier, installSechoir, useSavoir, preserve, guildPlan, hasGS, isExo, MAT_UNLOCK, guildOf, moveCheck, movePlant, guilds, guildAt, quests, claimQuest, guildeon, P, byName, COLS, ROWS, NCELL, MONTHS, newGame, demo, nextDay, skip, plant, placeTreille, mulch, compost, remove, waterCells, harvest, mow, openBooster, cook, learn, tips,
    DU_JOUEUR, photoSujet, hedgeSpots, PAYS, duPays, guideOf, guideMission, guideTip, monde, foretLink, voyage, voyageWhy, lieuOf, LIEUX, VOYAGE_GR, surprise, surpriseDo, SEM7, demain, absence, shopList, shopNeeds, seedOrigins, firstAnimalQuest, FAB_BOIS, fabWood, recycleLitter, lawnCount, lawnNext, lifeHalos, mabuProgress, corridorNet, hedgeSeason, slotsOf, hasAtelier: hasAtel, BOOSTER_SIZE, VOIES, voieInfo, ARCS, ARCS2, ACT2_INTRO, HEROES, heroOf, leadName, leadAlt, swapTxt, LEAD_SWAP, LESSONS, CJOBS, arcInfo, arcTick, arcLevel, lessonAnswer, conseilSet, conseilJoy, BITUME, bitZones, plantSeason, setRealWx, canFormTrogne, bitStart, bitCheck, sendInfo, sendParcel, sendPick, SEND_MIN, SEND_MAX, SEND_GAP, livreUpdate, laboNotes, laboRecord, livreClaim, LIVRE_PALIERS, INDIRA, ZURI, YUNA, MEI, HABITANTS, needsStrat, fridgeOf, fridgeMax, fridgeReady, fridgeReadyCount, fridgePut, stratFree, stratMins, germMins, STRAT_DAYS, questPeuple, TRIBE_INTRO, ginkgoStage, ginkgoGrow, ginkgoRate, ginkgoStock, ginkgoNext, sowGinkgo, harvestGinkgo, puitsState, puitsCheck, puitsStart, litterLeft, takeLitter, LEAF_N, leafReady, leafWait, leafTake, leafGive, takeAllLitter, recycleLitter, treeSown, treeGrowth, treeGrown, sowTrogne, seedNoyau, LITTER_N, chainCur, chapterOf, semReady, succession, revolution, CHAPTERS, sowSeed, seedKind, germDays, addSeed, seedsTotal, semMax, blockOf, cellTall, blockTall, mowBlock, harmony, albumInfo, albumClaim, finishAct, actStatus, hasFurn, calmBonus, FSLOTS, TSP, PLANTABLE, FOREST_MAXPLANT, FOREST_MAXFAUNA, MUSH, ANI, mushOf, mushSpots, mushLook, mushPick, basketSummary, basketCheck, basketCook, faunaOf, faunaWelcome, faunaWatch, FOREST_PLANT, forestOf, slotState, forestCut, forestPlant, lianeChoices, forestLiane, lianeReady, lianeHarvest, forestHealth, FIELD_PRICE, FCROPS, fieldsOf, fieldBuy, fieldSowCheck, fieldSow, fieldGrowth, fieldReady, fieldHarvest, trapPick, trapTree, trapSpots, PJ, jobInfo, jobLeft, tfUsed, scareWild, WILD, flReady, flSeason, dogScareWild, meadowOf, sowMeadow, mReady, harvestMeadow, mCount, moveOldMeadows, LAWN_N, missionCatalog, WILDF, harvestFleurs, neglect, dayOfDate, migrateGrid, climbSupport, plantCheck, buildTasks, runTask, isWoody, waterSave, synergy, gshare, boosterReady, boosterIn, recycleLeft, discover, placeFurn, pathEdgeOk, pathLinked, pathLinkedEdges, pathAccess, addPath, removePath, pathJoy, pk, pparse, honeyReady, honeyKg, harvestHoney, placeDuck, duckNear, resistance, heal, fixSave, lawnReady, grassOf, grassStage, grassRate, MOWT, MOW_USE, SOLAR_COST, activeMowTool, buySolar, mowToolsOf, buyMowTool, setMowTool, mowLawn, treeReady, formTrogne, cutTrogne, LAWN_N, TREE_N, LAWN_DAYS, TREE_DAYS, prune, needsPrune, defaultFamily, famNeed, famCount, parcelArrive, parcelOpen, PARCEL_MSGS, TRADS, INDIRA, TRAD_KEYS, communities, learnTrad, chooseCommunity, TRAD_GIFT, FURN, FURN_UNLOCK, MAT_QTY, dims, isActive, canExpand, expand, SIZES, SIZE_REQ, MILESTONES, phase, ready, yieldKg, stats, stockTotals, unlocked, sowable, inWindow, monthRange, dateOf, useCalendar, weather, climate, warmOf, neigh, waterCost, mowReady, UNLOCK, NEED_KCAL, SAVE_VERSION };
}
const api = { make, MONTHS, COLS, ROWS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
