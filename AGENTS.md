# Jardin Vivant / « Seed Revolution » — consignes pour Codex

Dernière publication : commit `90032ab` sur `main` (20 déc. 2026, mode peuples). L’ancien repère « v216 » est dépassé : voir §9 et `docs/JOURNAL.md`. Propriétaire : Yali (Simon Desliens), École Jardin-Forêt. Toujours répondre et écrire les textes du jeu **en français** (texte noir sur fond clair, lisible sur mobile).

## 1. Règles absolues (demande explicite de Yali)
- **Aucune migration, aucune suppression de données et aucun déploiement sans son accord explicite**, à chaque fois (un « ok » général ne vaut pas pour la suite).
- Ne jamais pousser sur `main` sans accord : `main` est la référence du code et sert aussi à GitHub Pages (`https://yalimarley.github.io/jardin-vivant/`). Travailler sur une branche et montrer le résultat d'abord.
- Ne jamais afficher, écrire dans un fichier ou committer une clé secrète. Le jeu n'utilise que l'URL et la **clé publique (publishable)** de Supabase, déjà dans `src/ui.js`. Jamais de clé `service_role`.
- Ne pas modifier le nom ni l'adresse d'une page ou d'un fichier publié sans le dire.

## 2. Où se trouve le vrai code
- Dépôt : `github.com/yalimarley/jardin-vivant`, branche `main`.
- **Sources à modifier : `src/` et `data/` uniquement** : `src/engine.js` (règles), `src/ui.js` (interface), `src/view3d.js` (3D Three.js r128), `src/template.html` (HTML + CSS), `data/plants2.json` (700 plantes), `data/*.json`.
- **Ne jamais éditer à la main** `index.html`, `jardin-vivant.html`, `dist/jardin-vivant.html` : ils sont générés (~40 Mo, tout est embarqué : modèles 3D compressés en base64).
- **Fichiers anciens à la racine à ignorer** : `engine.js`, `ui.js`, `template.html`, `sim.js`, `test_*.js`, `test_ui*.js`, etc. Ce sont des copies d'octobre 2026, périmées (958 lignes contre 1 760 pour `src/engine.js`). Ne pas les modifier ni s'y fier.
- Construire : `python3 src/build.py` (depuis la racine). Cela produit `dist/jardin-vivant.html` et le recopie dans `jardin-vivant.html` et `index.html`.
- Tests moteur : `cd src && cp ../data/plants2.json . && node test_engine.js | grep "ÉCHEC\|passent"; rm plants2.json` → doit afficher « Tous les tests passent ». À relancer avant tout commit.
- Le dossier `tests/` et les `test_ui*.js` sont d'anciens tests d'interface (jsdom) qui ne sont plus tous à jour : ne pas les considérer comme la référence.
- Test visuel : le jeu s'ouvre en un seul fichier dans un navigateur. Il faut vérifier sur un écran de téléphone (390×844) : fluidité (~60 images/s) et absence d'erreurs console. Three.js est chargé depuis un CDN : en local, le fournir à part si le réseau est limité.
- Commits : messages en français, une idée par commit.

## 3. Comment c'est publié
- **GitHub Pages** : se met à jour avec `main`.
- **Artefact Claude** (version jouable partagée) : publié séparément par Claude après accord de Yali. Codex n'a pas à le faire.
- Numérotation : v205 → v216 dans l'ordre. Chaque publication a une étiquette `vNNN`.

## 4. Supabase (connexion et sauvegardes en ligne)
Le jeu utilise **le projet Supabase du carnet JF Lab** (compte commun), pas l'ancien projet du jeu.
- **Projet utilisé : `itqvpmdxmzxubhmtezub`** (URL `https://itqvpmdxmzxubhmtezub.supabase.co`, clé publique `sb_publishable_…` dans `src/ui.js`, objet `CLOUD`, ligne ~58). Ce projet contient **49 comptes réels** de la communauté JF Lab.
- Le jeu **n'écrit que dans des tables préfixées `jv_`** :
  - `jv_saves` : une sauvegarde par joueur (`user_id`, `data` jsonb, `day`, `level`, `version`, `updated_at`).
  - `jv_gardens` : jardins publiés et classement (pseudo unique 3–20 caractères, scores bio/rec/esth, `total` calculé, `is_public`, `snapshot` < 250 Ko, limite de 30 s entre deux publications).
  - `jv_ftue` : mesure anonyme des premiers pas (`run` tiré au hasard, `step` 1–9, `device`, `at`). Ajout seul depuis le jeu, aucun lien avec les comptes. Lecture : `supabase/jv_ftue_lecture.sql`.
  - `jv_retour` : mesure anonyme des retours (`run` tiré au hasard, `jour` 0–30 depuis la première partie, `device`, `at`). Ajout seul depuis le jeu, aucun lien avec les comptes. Lecture : `supabase/jv_retour_lecture.sql`.
  - `jv_admins` : comptes autorisés à voir `admin.html` (identifiant seulement). Illisible et non modifiable depuis le navigateur ; la fonction `jv_admin_stats()` vérifie le compte et ne renvoie que des totaux. Voir `supabase/jv_admin.sql`.
  - fonction `jv_leaderboard(kind, lim)` : classement (sécurité « invoker », elle respecte la RLS).
- **Sécurité par ligne (RLS)** : chacun ne lit et n'écrit que ses lignes ; seuls les jardins `is_public` sont lisibles par tous. Ne pas affaiblir ces règles.
- **Connexion** : e-mail + mot de passe, et **Google** (flux « implicite », la session revient dans l'adresse). La session locale est dans `localStorage` sous la clé `jardin-vivant-auth-carnet`. Ne pas changer cette clé : cela déconnecterait tout le monde.
- **À ne jamais toucher dans ce projet** : toutes les autres tables (catalogue botanique `app_419707b973_plant_catalog`, profils `app_419707b973_profiles`, tables `jf_*`, `auth.users`). Aucune écriture, aucun trigger sur `auth.users`, aucune modification de réglages d'authentification sans accord.
- **Ancien projet `wbdduslvjqeersekxaxw`** (tables `profiles`, `saves`, `gardens`) : conservé comme filet de sécurité en lecture seule. **Ne rien y supprimer ni y écrire.** Le fichier `supabase/README.md` renvoie ici.
- Si Codex a un accès Supabase : **lecture seule par défaut**. Tout `CREATE`, `ALTER`, `DROP`, migration ou création de compte de test demande l'accord de Yali, avec sauvegarde vérifiée et retour arrière prévu.
- Format de sauvegarde : changer la structure de l'état de jeu doit rester **compatible avec les anciennes sauvegardes** (voir §5).

## 5. Architecture du jeu en bref
- `src/engine.js` : état `S` (sauvegardé tel quel) et API `G`. Pas d'accès au DOM. Tout changement de règle se teste dans `src/test_engine.js`.
- `src/ui.js` : interface et actions (`switch(act)` pour les `data-act="..."`), fenêtres, Guildéon, boutique.
- `src/ftue.js` : parcours « Premiers pas » des nouvelles parties (inséré dans `ui.js` par `build.py`).
- `src/view3d.js` : jardin 3D (jardinier, faune, plantes, mini-jeux de la ferme).
- Compatibilité : toute nouvelle propriété de `S` doit avoir une valeur par défaut au chargement (voir `fixSave`) ; **ne jamais casser une ancienne partie**. L'indicateur `S.nurs` distingue les nouvelles parties (mode nursery) des anciennes (cartes directes) ; garder les deux modes.
- Débogage : `window.__jv._t()` renvoie `{S, G, ui, …}` dans la console.
- Vitesse du jeu : 1 jour de jeu = 1 jour réel ; 1 saison = 1 mois réel. Ne pas ajouter d'accélération x2/x3.

## 6. Décisions de conception déjà prises (ne pas les défaire)
- **Narration « Seed Revolution »** (« Une seule graine peut changer le monde ») : Gardiens du Noyau, intro de 4 écrans, quêtes en 6 chapitres, « fil de la révolution » (Collecter, Semer, Planter, Régénérer, Transmettre). Le nom « Seed Revolution » n'a **pas** été vérifié (INPI, domaines, réseaux).
- **Nursery** : les cartes des boosters sont des graines et des noyaux ; la serre devient la nursery (6 places) où l'on sème en godet ; germination 1 à 3 jours ; godets achetés à la boutique (lot de 6), consommés ; **on ne peut pas acheter de plantes**, seulement semer. Sources de graines : sachets (le terme « booster » est conservé), récoltes, cueillette et glanage en forêt (essences locales). Le premier sachet donne 2 jeunes plants déjà en godet.
- Début de partie : herbe haute partout, on la fauche à la faux ; un seul outil « Tondre » avec choix de l'outil ; zone réservée aux habitats (maison, serre, atelier).
- Guildéon (assistant) : en bas à droite, donne les quêtes une par une (chaîne séquentielle) avec popups explicatifs et surbrillances jaunes ; les mini-jeux ne sont pas dans Guildéon.
- Jardin Vivant reste un **jeu ludique indépendant** : pas un outil de conception professionnelle (c'est le rôle de JF Designer).
- Monde ouvert / ville : en pause. On reste sur la parcelle n°1.
- Les modèles 3D sont produits avec Tripo/Blender ; **ne jamais afficher ni stocker la clé Tripo.**

## 9. Mode « peuples » (état au 20 décembre 2026)
Le mode est actif quand `S.yali` est vrai (c’est le mode par défaut des nouvelles parties ; les parties hors peuples gardent l’ancien comportement : ne pas le casser).

**Les quatre peuples** (`G.TRADS`, `G.TRIBE_INTRO` dans `src/engine.js`) : Gardiens du Noyau (serre), Semeurs (grange-atelier), Mycéliens (maison troglodyte), Veilleurs (arbre refuge). Personnages Tripo déjà intégrés : Gardien « Yali » (`gardien_yali.glb`), **Zuri** (Semeurs), **Indira** (Mycéliens), **Yuna** (Veilleurs), dans `src/chars/`. Les 12 autres membres n’ont pas encore de modèle. Principe de conception : chaque action appelle son peuple, qui se déplace et la fait lui-même.
- Déplacements : `V.errand(peuple, cellules ou points [x,z], genre)` dans `src/view3d.js` (genres `plant`, `dig`, `watch`), renvoie le délai d’arrivée en secondes (0 si impossible : l’appelant retombe sur l’action immédiate). Côté interface : `yunaGo`, `DT`/`delegable` (paillage, compost), `sowGinkgoUI` dans `src/ui.js`. Trajet en ligne droite, sans évitement d’obstacles.
- Semeurs : plantation des parcelles par Zuri, **semis du ginkgo fondateur par Zuri** ; Mycéliens : paillage et compost par Indira ; Veilleurs : mangeoire et piège photo par Yuna.

**Bâtiments** (GLB allégés dans `src/bat/`, intégrés par `src/build.py` via des marqueurs `/*__NOM_GLB__*/` et chargés par `batLoad` ; largeurs dans la table `BATD` de `src/view3d.js`) :
- Habitations des peuples : `serre_gardiens`, `maison_semeurs`, `maison_myceliens`, `arbre_veilleurs` (emprise 8, arbre 10). Étiquettes posées automatiquement au-dessus du toit (`habLabel`). Noms provisoires : La Serre des Gardiens, La Grange des Semeurs, La Maison des Mycéliens, L’Arbre des Veilleurs (`TRADS.refuge`). Au clic : un écran commun `openHab(r)` dans `src/ui.js` (la serre et la maison passent par lui en mode peuples).
- Lieux neutres : **La Tanière du Savoir** (`taniere_savoir`, noyau géant, au sud ; fiche `openTaniere` : grand livre du vivant, encyclopédie, arbre des connaissances, plantothèque de toutes les cartes, bibliothèque des guildes, archives du Noyau, transmission, laboratoire d’expérimentation, liens directs vers JF Lab, la communauté et le catalogue de plantes) ; **La Table d’Abondance** (`taverne`, au nord ; fiche `openTable` : cuisiner, transformer la récolte, récupérer les préparations, missions des peuples).
- Sol aplani sous chaque bâtiment : `setPads` (plateformes dans `syncDecor`). Tout nouveau bâtiment doit y ajouter son emplacement.
- Ginkgo fondateur : modèle `ginkgo.glb`, taille continue de 2 à 9 selon l’âge (`ginkgoGrow`), stades à 5/18/45 jours, production par jour 0/1/2/3,5 (équilibrage demandé par Yali pour gagner des ginkgos vite ; à valider).

**Règles de jeu ajoutées (moteur)** : `hasAtelier(s)` = atelier acheté **ou** mode peuples (la Table remplace l’achat de l’atelier) ; grand livre du vivant `s.livre` (associations découvertes, plafond 400) ; laboratoire (`laboNotes`, `laboRecord`) ; récompense de savoir `livreClaim` (paliers 5/15/30/60/100 inscriptions = 2/3/5/8/12 ginkgos, une seule fois, `s.livreRw`). Tous ces champs ont une valeur par défaut au chargement : les anciennes sauvegardes restent valides.

**Retours de la simulation (branche `ameliorations-simulation`)** : Transmettre (`sendParcel`, un colis par semaine), succession `succV = 2`, faune au rythme d’un animal tous les 4 jours au plus et scène du premier animal, source plus faible l’été, guilde qui amortit sans protéger totalement, peuples plus exigeants (part du jardin et repas variés), nursery agrandissable. Simulateur : `node tools/sim_mois.js [profil] [jours]`, à relancer après tout changement d’équilibrage. Climat des parties `succV = 2` : `climate(s, day)` (réchauffement `warmOf`), intempéries qui peuvent tuer une plante sauf pendant une absence ; ne plus appeler `weather(day)` directement. Parking à débitumer (`BITUME`, `s.bitume`, `bitUpdate`) : gardé par Yali. Campagne des quatre peuples (`s.arcV = 1`, `ARCS`, `LESSONS`, Conseil `s.conseil`, demandes `REQ`) : toute nouvelle mission d’une partie récente doit trouver sa place dans un chapitre ou dans les demandes des peuples ; vérifier le parcours avec `node tools/sim_parcours.js [profil] [jours]`. Peuple d’origine (`VOIES`, `voie(s, k, niveau)`) : tout nouvel effet de talent passe par `voie`. En mode peuples, les ginkgos passent par `gkGain(s, n, source)` et ne viennent que de `'arbre'` et `'colis'` (règle de Yali) ; les mini-jeux sont mis de côté.

**Interface** : sur écran > 1040 px il y a deux tuiles à gauche (Carnet, Herbier) ; les boutons ronds « tout récolter / pailler » sont retirés en mode peuples.

**Outils et vérifications** : tests moteur (§2) ; test visuel avec Chrome sans interface (Playwright, 390×844 téléphone, 820×1180 et 1180×820 tablette, 1440×900 ordinateur) en retirant le voile d’intro `.veil` ; `window.__jv._t()` expose `S, G, doTask, openRefuge, openTable…`. Ne jamais lire ni afficher les fichiers de clé Tripo.

**À faire / à décider avec Yali** : faire fabriquer avec Tripo les accessoires encore codés (puits, tonneau, panneau, abreuvoir) ; modèles des 12 autres personnages ; récolte du ginkgo par les Gardiens ; amitiés, fêtes saisonnières et recettes à débloquer à la Table ; progression par le savoir plutôt que par l’expérience ; devenir de la quête `atelier1` des Semeurs ; noms de bâtiments ; texte des archives du Noyau ; vérifier le rendu sur tablette réelle, de jour, de nuit et par saison ; GitHub Pages ne peut pas être vérifié depuis le cloud de Claude (recharger la page).

## 7. Avant de livrer
1. `python3 src/build.py` sans erreur ; tests moteur « Tous les tests passent ».
2. Vérification visuelle sur écran de téléphone, sans erreur dans la console.
3. Résumer à Yali en français ce qui change, ce qui n'a pas pu être vérifié, puis **attendre son accord avant de pousser ou publier**.

## 8. Journal de travail partagé (obligatoire)
Codex et Claude ne partagent aucune mémoire : le dépôt est le seul lien entre eux. À la **fin de chaque session**, ajouter une entrée **en haut** de `docs/JOURNAL.md` (la plus récente d'abord), en français, avec :
- la date, ton nom (Codex) et la branche de travail ;
- ce qui a été fait (fichiers principaux touchés, version concernée) ;
- ce qui reste à faire ou ce qui bloque ;
- ce qui n'a pas pu être vérifié (tests, téléphone, Supabase…) ;
- si quelque chose a été poussé, publié ou touché dans Supabase (la réponse attendue est « non » sans accord de Yali).

Au **début** de chaque session : lire `docs/JOURNAL.md` et `git log -10` pour reprendre là où l'autre s'est arrêté, puis relire ces consignes. Ne jamais effacer les entrées des autres.

