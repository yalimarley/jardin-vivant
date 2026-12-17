# Jardin Vivant / « Seed Revolution » — consignes pour Codex

Dernière version : **v216**, commit `37dc77c` sur `main`, publiée. Propriétaire : Yali (Simon Desliens), École Jardin-Forêt. Toujours répondre et écrire les textes du jeu **en français** (texte noir sur fond clair, lisible sur mobile).

## 1. Règles absolues (demande explicite de Yali)
- **Aucune migration, aucune suppression de données et aucun déploiement sans son accord explicite**, à chaque fois (un « ok » général ne vaut pas pour la suite).
- Ne jamais pousser sur `main` sans accord : `main` est la référence du code et sert aussi à GitHub Pages (`https://yalimarley.github.io/jardin-vivant/`). Travailler sur une branche et montrer le résultat d'abord.
- Ne jamais afficher, écrire dans un fichier ou committer une clé secrète. Le jeu n'utilise que l'URL et la **clé publique (publishable)** de Supabase, déjà dans `src/ui.js`. Jamais de clé `service_role`.
- Ne pas modifier le nom ni l'adresse d'une page ou d'un fichier publié sans le dire.

## 2. Où se trouve le vrai code
- Dépôt : `github.com/yalimarley/jardin-vivant`, branche `main`.
- **Sources à modifier : `src/` et `data/` uniquement** : `src/engine.js` (règles), `src/ui.js` (interface), `src/view3d.js` (3D Three.js r128), `src/template.html` (HTML + CSS), `data/plants2.json` (700 plantes), `data/*.json`.
- **Ne jamais éditer à la main** `index.html`, `jardin-vivant.html`, `dist/jardin-vivant.html` : ils sont générés (~21 Mo, tout est embarqué).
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
  - fonction `jv_leaderboard(kind, lim)` : classement (sécurité « invoker », elle respecte la RLS).
- **Sécurité par ligne (RLS)** : chacun ne lit et n'écrit que ses lignes ; seuls les jardins `is_public` sont lisibles par tous. Ne pas affaiblir ces règles.
- **Connexion** : e-mail + mot de passe, et **Google** (flux « implicite », la session revient dans l'adresse). La session locale est dans `localStorage` sous la clé `jardin-vivant-auth-carnet`. Ne pas changer cette clé : cela déconnecterait tout le monde.
- **À ne jamais toucher dans ce projet** : toutes les autres tables (catalogue botanique `app_419707b973_plant_catalog`, profils `app_419707b973_profiles`, tables `jf_*`, `auth.users`). Aucune écriture, aucun trigger sur `auth.users`, aucune modification de réglages d'authentification sans accord.
- **Ancien projet `wbdduslvjqeersekxaxw`** (tables `profiles`, `saves`, `gardens`) : conservé comme filet de sécurité en lecture seule. **Ne rien y supprimer ni y écrire.** Le fichier `supabase/README.md` du dépôt est périmé (il parle encore de ce projet).
- Si Codex a un accès Supabase : **lecture seule par défaut**. Tout `CREATE`, `ALTER`, `DROP`, migration ou création de compte de test demande l'accord de Yali, avec sauvegarde vérifiée et retour arrière prévu.
- Format de sauvegarde : les nouvelles parties doivent rester sauvegardables et reprenables (voir §5) ; la compatibilité avec les anciennes sauvegardes n'est plus exigée (décision du 17/12/2026), mais aucune donnée distante ne doit être supprimée.

## 5. Architecture du jeu en bref
- `src/engine.js` : état `S` (sauvegardé tel quel) et API `G`. Pas d'accès au DOM. Tout changement de règle se teste dans `src/test_engine.js`.
- `src/ui.js` : interface et actions (`switch(act)` pour les `data-act="..."`), fenêtres, Guildéon, boutique.
- `src/view3d.js` : jardin 3D (jardinier, faune, plantes, mini-jeux de la ferme).
- Compatibilité : **décision de Yali (17/12/2026) : la refonte « Seed Keepers / Révolution du Noyau » repart sur de NOUVELLES PARTIES.** Il n'est plus nécessaire de reprendre les anciennes sauvegardes ni de maintenir le mode historique à cartes directes (`S.nurs` faux) ; le mode nursery est la base. En revanche, les nouvelles parties doivent pouvoir être **sauvegardées et reprises**, et toute nouvelle propriété de `S` doit avoir une valeur par défaut au chargement (voir `fixSave`). Ne supprimer aucune donnée distante (Supabase) pour autant.
- Débogage : `window.__jv._t()` renvoie `{S, G, ui, …}` dans la console.
- Vitesse du jeu : 1 jour de jeu = 1 jour réel ; 1 saison = 1 mois réel. Ne pas ajouter d'accélération x2/x3.

## 6. Décisions de conception déjà prises (ne pas les défaire)
- **Narration « Seed Revolution »** (« Une seule graine peut changer le monde ») : Gardiens du Noyau, intro de 4 écrans, quêtes en 6 chapitres, « fil de la révolution » (Collecter, Semer, Planter, Régénérer, Transmettre). Le nom « Seed Revolution » n'a **pas** été vérifié (INPI, domaines, réseaux).
- **Nursery** : les cartes des boosters sont des graines et des noyaux ; la serre devient la nursery (6 places) où l'on sème en godet ; germination 1 à 3 jours ; godets achetés à la boutique (lot de 6), consommés ; **on ne peut pas acheter de plantes**, seulement semer. Sources de graines : sachets (le terme « booster » est conservé), récoltes, cueillette et glanage en forêt (essences locales). Le premier sachet donne 2 jeunes plants déjà en godet.
- Début de partie : herbe haute partout, on la fauche à la faux ; un seul outil « Tondre » avec choix de l'outil ; zone réservée aux habitats (maison, serre, atelier).
- Guildéon (assistant) : en bas à droite, donne les quêtes une par une (chaîne séquentielle) avec popups explicatifs et surbrillances jaunes ; les mini-jeux ne sont pas dans Guildéon.
- Jardin Vivant reste un **jeu ludique indépendant** : pas un outil de conception professionnelle (c'est le rôle de JF Designer).
- Monde ouvert / ville : en pause. On reste sur la parcelle n°1.
- Refonte en cours : voir la page Notion « Jardin Vivant — Refonte Seed Keepers : La Révolution du Noyau » (héros Yali, quatre communautés et leurs refuges, introduction en cinq tableaux, lots 1 à 5). Le nom définitif (« Seed Keepers » ou « Seed Revolution ») n'est pas tranché ni vérifié juridiquement ; garder le titre actuel du jeu.
- **Réutiliser d'abord l'existant** (demande de Yali, 17/12/2026) : graphismes, modèles 3D, animations, interfaces et mécaniques déjà faits. On adapte textes, rôles et dispositions au nouveau récit, on ne crée que ce qui manque, et les visuels doivent rester faciles à remplacer.
- Les modèles 3D sont produits avec Tripo/Blender ; **ne jamais afficher ni stocker la clé Tripo.**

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

