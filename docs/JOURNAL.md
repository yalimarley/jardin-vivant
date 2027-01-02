# Journal de travail — Jardin Vivant / Seed Revolution

Chaque session (Claude ou Codex) ajoute une entrée **en haut**, la plus récente d'abord. Format : date, auteur, branche, fait, reste à faire, non vérifié, push/publication/Supabase touchés. Voir `AGENTS.md` §8.

---

## 2 janvier 2027 · Claude · branche `compte-confidentialite-admin` (publiée)

- Demande de Yali : suppression de compte, page de confidentialité, espace administrateur avec les chiffres de suivi.
- **Effacer mes données** (menu › Compte) : efface les lignes du joueur dans `jv_saves` et `jv_gardens` (règles existantes), puis les parties de l'appareil, et déconnecte. Il faut écrire EFFACER. Si l'effacement en ligne n'est pas confirmé, rien n'est effacé sur l'appareil. Le compte étant commun à JF Lab, sa suppression complète reste celle de JF Lab (réglages), vers laquelle le jeu renvoie.
- **Nouvelle page `confidentialite.html`** : données gardées, durées, services, droits, et un bouton « Ne pas me compter » (clé locale `jv-sans-mesure`, respectée par `src/ftue.js`).
- **Nouvelle page `admin.html`** : connexion avec le compte, puis totaux seulement. La protection est dans Supabase (`supabase/jv_admin.sql` : table `jv_admins`, fonction `jv_admin_stats`), pas dans la page.
- Les deux pages sont dans `src/pages/` et générées par `src/build.py`.
- Vérifié : tests du moteur ; effacement avec un faux serveur (mot manquant, panne, envoi tardif) en 390×844 et 360×640 ; SQL sur une base d'essai locale (administrateur accepté ; autre compte et visiteur refusés ; chiffres recoupés avec les requêtes de lecture ; retour arrière).
- **Supabase** : `supabase/jv_admin.sql` exécuté avec l'accord de Yali (« Oui »), un seul administrateur ajouté. Aucune table existante modifiée. Publié sur `main` avec le même accord.
- Non vérifié : vrai téléphone, connexion réelle à `admin.html`, effacement sur un vrai compte. Image : `docs/essais/compte_confidentialite_suivi.png`.

## 2 janvier 2027 · Claude · branche `miel-hors-saison` (publiée)

- Demande de Yali (« Oui ») : préparer la correction de la mission du miel, sans publier.
- **Mission `miel1`** : d'octobre à avril, elle devient « Installe une ruche » et poser la ruche suffit. Elle reste réussie si la belle saison arrive avant que la récompense soit prise. De mai à septembre, il faut toujours récolter le miel. Nouveau champ facultatif `s.dons.miel1`. Parties sans campagne des peuples : rien ne change.
- **Écran « Les abeilles et le miel »** : en images, avec un bouton qui pose directement la ruche. Le texte long est replié.
- Vérifié : tests du moteur (6 de plus), robots (joueur assidu : mission du miel du jour 38 au jour 42 au plus tard, au lieu de 38 à 75), écrans en 390×844 et 360×640, ancienne partie.
- Non vérifié : un vrai téléphone. Supabase non touché. Image : `docs/essais/miel_hors_saison.png`.
- Publié sur `main` avec l’accord de Yali (« Oui »).

## 2 janvier 2027 · Claude · branche `blocages-beta` (publiée)

- Demande de Yali : préparer les corrections des 4 blocages avant la bêta, sans publier.
- **Photo** : en parties peuples, `photoSujet` propose aussi un petit animal déjà revenu (abeille, papillon…), d'abord ceux qui manquent à l'album. Une photo par jour. Les animaux sauvages restent prioritaires.
- **Haies** : deux missions dans l'histoire, `haie1` (chapitre V, 4 arbustes offerts) et `relie1` (chapitre X). Le bouton montre des « + » au bord des guildes (`hedgeSpots`). Nouvelle mission `bia1` « Relie ton jardin à Białowieża », visible après l'acte I.
- **Premier soin** : `coupDePouce` donne la compétence quand la mission du moment la demande et que le joueur n'a plus de point. Message de `craft` corrigé.
- **Compte** : `src/sauvegarde.js` (nouveau). Proposition après 3 plantes et 1 jour, puis 2 jours plus tard, puis tous les 7 jours. « Mot de passe oublié » et choix d'un nouveau mot de passe. Nouveau champ facultatif `S.sauv`.
- `tools/sim_parcours.js` : le robot sait poser une haie.
- Vérifié : tests du moteur (nouveaux cas, anciennes parties comprises), robots sur 112 à 125 jours (fin de l'acte I au jour 29 au lieu de 49 à 56), écrans en 390×844 et 360×640, premiers pas, ancienne partie, mot de passe avec un faux serveur.
- Non vérifié : un vrai e-mail de récupération, l'adresse de retour autorisée dans Supabase, un vrai téléphone. Supabase non touché.
- Publié sur `main` avec l’accord de Yali (« Oui »).
- Reste : `miel1` attend la saison du miel (jusqu'à 5 semaines) ; points 5 à 11 de l'analyse ; GDD à mettre à jour après publication.

## 2 janvier 2027 · Claude · branche `aide-materiel-faux` (publiée)

- Demande de Yali, avec une capture du jeu en ligne : la faux ne marche pas, sa mission est impossible, l'icône marron ne répond pas, rien n'explique comment poser le matériel.
- **Faux, trois causes corrigées** : faux en main, toucher l'herbe ne faisait rien ; un travail en cours était perdu quand le personnage 3D changeait, et le jardinier restait « occupé » (`jobMove` dans `src/view3d.js`) ; la mission et la tâche du jour comptaient des zones d'herbe pas encore visibles (`lawnCount`, `lawnNext`).
- Mission `tonte1` : 4 zones au lieu de 12 dans les parties peuples, proposée seulement quand l'herbe est revenue. Les anciennes parties gardent 12.
- **Icône marron (scie, « former une trogne »)** : n'apparaît plus que sur un vrai arbre prêt à tailler, à sa place, et explique avant de tailler. Toucher une icône avec la faux en main range la faux.
- **Matériel** (`src/materiel.js`, nouveau) : choix en images, repères « + » dans le jardin, puis « Reprendre » si on s'est trompé.
- Fiche d'une haie : une phrase explique la ligne verte. Règle de pose des haies inchangée.
- Vérifié : tests du moteur (4 de plus), simulation de 180 jours, écrans en 390×844, 360×640 et 844×390, fauchage et taille menés au bout dans un navigateur. Non vérifié : un vrai téléphone. Supabase non touché. Image : `docs/essais/aide_materiel_faux.png` (le bandeau de la faux a été raccourci depuis).
- Publié sur `main` avec l’accord de Yali (« Oui »).

## 30 décembre 2026 · Claude · branche `mesure-retours` (publiée)

- Demande de Yali (« Oui ») : créer la table qui mesure les retours et mettre le GDD à jour sur Notion.
- **Supabase touché** : migration `jv_retour` sur `itqvpmdxmzxubhmtezub`, une table neuve et rien d'autre (`supabase/jv_retour.sql`). Le jeu peut seulement ajouter des lignes. Lecture : `supabase/jv_retour_lecture.sql`.
- Jeu : `rvMesure` dans `src/ftue.js`. Une ligne par jour de visite, de 0 à 30, avec un numéro au hasard propre à cette mesure. Hors de la sauvegarde ; rien si le navigateur refuse le suivi ; numéro effacé à la première visite après 30 jours.
- Vérifié : tests du moteur ; navigateur simulé (premier jour, même jour, lendemain, coupure de réseau, 7 jours, 37 jours, refus du suivi) ; ajout accepté par la vraie table, puis annulé ; droits de la table ; requête de lecture sur des données inventées. Non vérifié : un vrai envoi depuis le site en ligne.
- GDD : première semaine, « À demain » et mesure des retours ajoutés.
- Publié sur `main` avec l’accord de Yali (« Ok »).

## 30 décembre 2026 · Claude · branche `premiere-semaine` (publiée)

- Demande de Yali : éviter que le joueur décroche après les premiers pas. Accord donné avant (« Corrigé et Publie direct »).
- **Première semaine** : dans une nouvelle partie, les sept premières surprises du jour suivent un ordre choisi (`SEM7` dans `src/engine.js`) : geai, trésor, voisin à aider, devinette, champignon, rosée, puis la fête du septième jour (bilan, une graine rare, 1 compost, 3 paillages). Seuls comptent les jours où le joueur vient : une absence ne fait rien perdre.
- **« À demain »** (`src/demain.js`, nouveau) : ce qui attend le joueur, en images. `G.demain` fait passer un jour à une copie de la partie, donc ce qui est annoncé est calculé. S'ouvre seul une fois par jour pendant la première semaine, quand l'essentiel est fait et que le joueur ne touche plus à rien ; ensuite, Guildéon, onglet « Aujourd’hui ». La fin des premiers pas utilise les mêmes images.
- Sauvegarde : `s.sem7` et `s.dem`, absents des anciennes parties, qui ne changent pas. Aucun ginkgo ajouté. Supabase non touché.
- Vérifié : tests du moteur (8 de plus) ; écrans en 390×844, 844×390, 360×640 et 1200×850 ; parcours des premières minutes ; ancienne partie. Non vérifié : un vrai téléphone, sept vrais jours de jeu. Image : `docs/essais/premiere_semaine.png`.
- Pas fait, demande l'accord de Yali : rappel par e-mail, mesure des retours (lendemain, 7 jours).

## 30 décembre 2026 · Claude · branche `ecrans-clairs` (publiée)

- Demande de Yali : refaire les autres espaces trop chargés, dans le style de Guildéon, du Comptoir et de la nursery. Tout est dans `src/ecrans.js` (nouveau, inséré par `src/build.py`), styles « écrans clairs » dans `src/template.html`.
- Refaits : compétences, atelier de fabrication, cuisine, conservation, cellier, Table d'Abondance, maisons des peuples, fiches des peuples et des habitants, Conseil, Tanière et ses pages, personnage (onglets Moi et Actions), pelle, fiche de guilde, aménager, menu, scores, saisons, animaux à accueillir, composteur, poulailler, puits, source, ginkgo.
- Aménager ne montre plus que ce qu'on possède ; le reste s'achète au Comptoir. Cuisine : « Tout » puis « Cuisiner » remplace « Tout cuisiner d'un coup ».
- Corrigé : « undefined » (ginkgo pas encore planté, poulailler), « La leçon d'Mei », « Assiette de œufs », et l'aperçu de la cuisine qui annonçait deux fois trop de kcal.
- Règles du jeu, récompenses et sauvegardes inchangées.
- Vérifié : tests du moteur ; écrans en six formats et parties ; environ 260 boutons touchés un par un sans erreur, y compris sur une ancienne partie ; parcours des premières minutes. Pas essayé sur un vrai téléphone. Images : `docs/essais/ecrans_clairs_1.png` et `ecrans_clairs_2.png`.

## 30 décembre 2026 · Claude · branche `guildeon-clair` (publiée)

- Demande de Yali : le panneau de Guildéon avait trop de texte et mélangeait tout. Il est refait dans `src/missions.js`, avec **quatre onglets** : 🎯 Missions, ☀️ Aujourd’hui, 🌍 Voyage, 📖 Histoire.
- Missions : la récompense à prendre d'abord, sinon une seule grande mission avec son bouton, puis trois lignes courtes au plus. L'explication s'ouvre avec « 💡 Aide ». Plusieurs récompenses se prennent d'un coup (« Tout prendre »).
- Aujourd’hui : le défi, trois tâches au plus, et les soins du jardin. Voyage : la grande quête et la carte du monde. Histoire : chapitre, cinq étapes, Conseil, début de l'histoire.
- Missions, récompenses et sauvegardes inchangées. `rwLabel` est seulement exporté par le moteur.
- Vérifié : tests du moteur ; panneau en 390×844, 844×390, 820×1180 et 1200×850, en début de partie, en campagne, à Komi et sur une ancienne partie. Image : `docs/essais/guildeon_clair.png`.
- Publié sur `main` avec l'accord de Yali (« Oui »). Supabase non touché. Non vérifié : un vrai téléphone.

## 30 décembre 2026 · Claude · branche `secret-guildeon` (publiée)

- Décisions de Yali : **Guildéon est l'esprit de Białowieża**, et le dernier esprit, le plus secret, attend à Mabu.
- Une image de plus à l'arrivée à Białowieża, « Le secret de Guildéon », entre le bison et l'indice sur Mabu (`biaEsprit` dans `src/monde.js`). La visite compte sept images. Les joueurs déjà passés la voient avec « Revoir la visite ».
- Vérifié : tests du moteur ; visite entière en 390×844, 844×390, 820×1180 et 1200×850. Image : `docs/essais/secret_de_guildeon.png`.
- Reste à choisir : le nom et la parure de l'esprit de Mabu.
- Publié sur `main` avec l'accord de Yali (« Tu peux publier »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `guides-guildeons` (publiée)

- Décision de Yali : les guides des forêts ne sont pas des humains, ce sont des **Guildéons**, les petites boules orange. Chacun est l'**esprit de son biotope**.
- Jara : feuilles et fleurs de ciste. Zarni : aiguilles de pin et neige. Même corps que Guildéon (`src/guildeon.webp`), parure dessinée dans `src/monde.js` (`PARURE`, `esprit`). Pour une nouvelle forêt : ajouter une parure et une entrée dans `GUIDES`.
- Dans une autre forêt, son Guildéon remplace Guildéon en bas à droite (image et nom). Au retour, Guildéon reprend sa place.
- Textes des deux guides réécrits (plus de grands-parents). Les deux portraits humains sont retirés. Fiche du guide resserrée en écran couché : le bouton n'est plus coupé.
- Missions, récompenses et sauvegardes inchangées.
- Vérifié : tests du moteur ; Komi en 390×844, 844×390 et 820×1180 ; Los Alcornocales en 390×844 et 1200×850 ; aller et retour au premier jardin. Images : `docs/essais/guildeons_des_forets.png`, et les deux arrivées refaites.
- Publié sur `main` avec l'accord de Yali (« Oui »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `komi` (publiée)

- Demande de Yali : préparer Komi (forêt boréale, Russie) et proposer trois noms de guide. Avec elle, la carte offre un vrai choix entre deux forêts.
- Arrivée en six images : la taïga, le climat, les trois étages, le casse-noix qui sème les pins, l'élan, le guide. Dessins dans `src/monde.js` (`kom…`).
- Climat (`weatherKom`) : neige au sol de novembre à la mi-avril (`w.manteau`), fonte (`w.fonte`), été court, gelées possibles en juin, août et septembre. Nouveauté : **la neige protège** les petites plantes et les jeunes arbres du grand froid et garde l'eau. Une gelée d'été abîme les petites plantes sans paillage ni arbre voisin. `w.nord` : le froid normal n'est pas annoncé comme un gel. Croissance par mois propre au lieu (`SEASONF_LIEU`).
- Plantes : liste `PAYS.kom` (27). Quatre arbres ajoutés à la fin de `data/plants2.json` : 702 Pin de Sibérie, 703 Épicéa de Sibérie, 704 Mélèze de Sibérie, 705 Bouleau blanc ; trois fiches ajoutées à la fin de `data/herbier.json`. Ils peuvent aussi sortir dans les autres jardins. Le premier colis contient toujours un pin de Sibérie.
- Guide : cinq missions, un conseil par saison. Nom : **Zarni** (`GUIDES` dans `src/engine.js`), proposé en premier et gardé après le « Oui » de Yali.
- 3D : neige au sol l'hiver, sapins et bouleaux tout autour (`buildFarTrees` est refait au changement de lieu), forêt de conifères à l'horizon. Carte du monde un peu plus haute pour que l'épingle ne soit plus coupée.
- Indice de Komi sur Mabu : « Un tout petit caméléon ne vit que là. »
- Vérifié : tests du moteur (Komi, voyage direct Komi → Los Alcornocales) ; arrivée en 390×844, 844×390, 820×1180 ; jardin l'hiver, l'été et l'automne en 1200×850 ; les deux premières forêts inchangées à l'écran. Images : `docs/essais/komi_arrivee.png`, `docs/essais/komi_saisons.png` (partie d'essai).
- Équilibre à surveiller : avec le même entretien, un robot perd moins de plantes à Komi que dans le premier jardin (10 contre 38 sur 144). Les températures par mois sont une approximation d'après les relevés de la région. Non vérifié : vrai téléphone, sauvegarde en ligne réelle.
- Publié sur `main` avec l'accord de Yali (« Oui »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `voyage-entre-forets`, Los Alcornocales (publiée)

- Demande de Yali : préparer Los Alcornocales (arrivée en images, climat sec, plantes, guide).
- Arrivée en six images, à la première visite ; « Revoir la visite » depuis la carte. `ARR` et `MO_ET` (`src/monde.js`) sont maintenant rangés par forêt.
- Climat propre au lieu (`weatherAlc`, `METEO_LIEU` dans `src/engine.js`) : hiver doux et pluvieux, été presque sans pluie, canicule, vent, brume de mer qui donne un peu d'eau certains matins d'été. Ni gel ni neige. La météo réelle du joueur ne compte pas là-bas.
- Plantes : liste `PAYS.alc` (29 plantes), choisies en premier dans les colis, les graines du jour et les surprises ; le premier colis contient toujours un chêne-liège. Deux plantes ajoutées à la fin de `data/plants2.json` : 700 Caroubier, 701 Pistachier lentisque (non compté comme nourriture). Elles peuvent aussi sortir dans le premier jardin.
- Guide : portrait, conseil de saison, cinq missions une à la fois (chez Guildéon). Nom choisi par Yali : **Jara** (`GUIDES` dans `src/engine.js`).
- 3D : herbe verte l'hiver, blonde l'été, pas de sapins, forêt de chênes-lièges à l'horizon.
- Vérifié : tests du moteur (climat, plantes, missions, pertes sur une année égales à celles du premier jardin avec le même entretien) ; arrivée en 390×844, 844×390, 820×1180, 1200×850 ; aller-retour en 390×844. Images : `docs/essais/alcornocales_arrivee.png`, `docs/essais/alcornocales_saisons.png` (partie d'essai).
- Le feu est raconté dans les images, ce n'est pas encore une règle du jeu. Non vérifié : vrai téléphone, sauvegarde en ligne réelle. Reste : les autres forêts, encyclopédie par forêt.
- Publié sur `main` avec l'accord de Yali (« Oui, publie et mets à jour le GDD »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `voyage-entre-forets` (publiée)

- Demande de Yali : le voyage entre deux jardins d'une même partie. Accord sur 5 graines à emporter et un nouveau ginkgo par forêt.
- Carte du monde : Los Alcornocales devient « Ouverte ». « Préparer le voyage » → pochette de 5 graines à remplir en images → départ. Une épingle rouge et « Tu es ici » montrent où l'on est ; « Retourner à mon premier jardin » pour rentrer. Au retour, « Pendant ton absence » raconte les jours passés ailleurs, sans plante perdue.
- Le joueur emporte : niveau, compétences, savoir, peuple, albums, missions déjà faites. Restent sur place : plantes, ginkgos, matériel, animaux, colis. Le nouveau jardin a les réserves d'une partie neuve (dont 15 ginkgos) ; son premier colis apporte le noyau de ginkgo. La campagne ne recommence pas.
- `G.voyage(s, lieu, graines)` (`src/engine.js`) : `S` reste une partie ordinaire ; les autres jardins sont dans `S.autres[lieu]`, sans les champs du joueur (`DU_JOUEUR`). **Tout nouveau champ de `S` appartient au jardin, sauf s'il est ajouté à `DU_JOUEUR`.** `S.lieu` et `S.autres` sont facultatifs : une partie qui n'a pas voyagé ne change pas. La sauvegarde en ligne les contient d'office.
- Vérifié : tests du moteur (16 nouveaux) ; aller, rechargement et retour en 390×844, 844×390, 820×1180, 1200×850. Sur deux essais (fichier local), le navigateur de test a vidé tout son stockage au rechargement ; non reproduit ensuite sur 20 rechargements, dont 15 par http. Image : `docs/essais/voyage.png` (partie d'essai).
- Non vérifié : vrai téléphone, sauvegarde en ligne réelle. Reste avant de publier : le contenu de Los Alcornocales (arrivée en images, climat sec, plantes, guide) ; il a pour l'instant la météo et les plantes du premier jardin.
- Publié sur `main` avec l'accord de Yali (« Oui, publie et mets à jour le GDD »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `bialowieza-carte-du-monde` (publiée)

- Demande de Yali : relier de vraies forêts du monde ; Mabu devient la dernière, secrète, à trouver (projet complet dans le GDD Notion, « Les forêts du monde »).
- Le premier corridor (toujours 24 pas) mène maintenant à Białowieża. Arrivée en six images : la forêt, les saisons, les trois étages de plantes, les feuilles mortes, le bison, le premier indice sur Mabu.
- Carte du monde : Białowieża, puis Los Alcornocales et Komi marquées « Bientôt », et Mabu sans position. Accès : la grande quête chez Guildéon, la Tanière, la fin de l'arrivée. « Revoir la visite » depuis la fiche.
- `src/monde.js` (nouveau, injecté par `src/build.py`) ; `G.monde` et `G.foretLink` (`src/engine.js`) ; `data/terres.txt` : contours tirés de Natural Earth (domaine public) via world-atlas.
- `S.monde` (facultatif) : `bia` jour où la forêt est reliée, `vu` jour où l'arrivée a été vue, `anc` si le corridor était déjà relié à Mabu. `mabuOk`, `mabuKeep` et `mabuProgress` gardent leur nom pour les anciennes parties.
- La forêt 3D à l'horizon devient surtout feuillue.
- Vérifié : tests du moteur (7 nouveaux) ; 390×844, 844×390, 820×1180, 1200×850 ; partie en cours, corridor déjà relié, partie hors mode peuples ; aucune erreur. Images : `docs/essais/arrivee_bialowieza.png`, `docs/essais/carte_du_monde.png` (partie d'essai).
- Non vérifié : vrai téléphone. Reste : jouer dans une nouvelle forêt (plusieurs jardins dans une partie), encyclopédie classée par forêt, guide sur place.
- Publié sur `main` avec l'accord de Yali (« Oui »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `surprise-du-jour` (publiée)

- Deuxième idée du comparatif : une petite chose différente chaque jour, contre la répétition.
- `G.surprise` et `G.surpriseDo` (`src/engine.js`) : sept sortes (geai, fleur rare, demande d'un peuple, devinette, tas de feuilles, rosée, champignon qui aide une plante), jamais une des trois dernières. Gardée dans `s.surp` et `s.surpH` (facultatifs). Aucun ginkgo donné (règle de Yali). La manquer ne coûte rien.
- `src/surprise.js` (nouveau, injecté par `src/build.py`) : bouton rond « cadeau » à côté de l'appareil photo, visible tant que la surprise attend, et première ligne de « À faire maintenant » dans l'écran de retour.
- Parties peuples seulement, après les premiers pas, le premier colis et le premier jour.
- Vérifié : tests du moteur (10 nouveaux, dont 200 jours de suite) ; les sept surprises à 390×844 ; ordinateur, tablette et téléphone couché ; ancienne partie inchangée ; aucune erreur. Image : `docs/essais/surprise_du_jour.png` (partie d'essai).
- Non vérifié : vrai téléphone ; équilibrage des cadeaux sur une longue partie jouée (une graine rare tous les 8 jours environ).
- Publié sur `main` avec l'accord de Yali (« Tu peux publier directement »). Supabase non touché.
- GDD Notion à compléter en fin de journée : boutique, écran de retour, surprise du jour, sons, mesure des 7 étapes, germination, don des Gardiens.

## 30 décembre 2026 · Claude · branche `pendant-ton-absence` (publiée)

- Suite du comparatif avec 10 jeux proches, demandé par Yali : première amélioration retenue, un écran de retour en images.
- `src/retour.js` (nouveau, injecté par `src/build.py`) remplace « Bon retour au jardin » et « Bonjour au jardin » : ce qui a poussé (stade avant et après), les animaux nouveaux, le temps qu'il a fait, les graines du jour, puis « À faire maintenant » avec des boutons qui mènent à l'action.
- `src/engine.js` : `absence(s, n)` fait passer les jours (mêmes règles qu'avant, sans perte) et renvoie le récit. `S.retour` (facultatif) garde ce récit jusqu'à ce que l'écran ait été vu ; deux absences non lues sont réunies.
- L'écran attend que les autres fenêtres soient fermées et ne s'ouvre pas pendant les premiers pas.
- Vérifié : tests du moteur (5 nouveaux) ; absences de 1, 3, 6 et 70 jours, jardin vide, partie hors mode peuples à 390×844 ; 1200×850 ; boutons ; affichage une seule fois ; aucune erreur. Image : `docs/essais/pendant_ton_absence.png` (partie d'essai).
- Non vérifié : vrai téléphone, tablette, passage de minuit avec le jeu ouvert.
- Idées suivantes du comparatif : surprise du jour, visites entre joueurs, photo avant/après, suite après la campagne ; objectifs de retour du GDD à revoir (25 % à J1, 7 % à J7 proposés).
- Publié sur `main` avec l’accord de Yali (« Ok »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `boutique-lisible` (publiée)

- Demande de Yali : boutique en images avec filtres, qui ne montre que les objets utiles au moment où l'on joue et les débloque quand on en a besoin.
- `src/boutique.js` (nouveau, injecté par `src/build.py`) : `openShop` s'ouvre sur « Utile maintenant », avec la raison sur chaque carte. Rayons en images (semis, sol, eau, protéger, faune, cuisine, décor), un rayon vide n'apparaît pas ; filtre « Je peux acheter ».
- Règles dans `src/engine.js` : `shopNeeds` (déblocage et besoin du jour, par objet) et `shopList` (ce qui se montre). Un objet débloqué le reste (`s.shopOpen`, champ facultatif). Une mission qui demande un objet le montre toujours. `shopBuy` et les prix ne changent pas ; les seuils de plantations restent.
- Mode peuples : terreau, plaque alvéolée et atelier retirés de la boutique (sans usage) ; le séchoir devient achetable (il réclamait un atelier qui n'existe plus).
- Rythme mesuré avec le robot assidu de `tools/sim_parcours.js` : 2 objets visibles au jour 1, 8 au jour 17, 20 au jour 33, 26 au jour 41.
- Vérifié : tests du moteur ; début de partie, partie avancée et partie hors mode peuples à 390×844 ; partie avancée à 1200×850 ; achats et filtres ; aucune erreur. Image : `docs/essais/boutique_en_images.png`.
- Non vérifié : vrai téléphone, tablette.
- À faire en fin de journée, à la demande de Yali : mettre à jour le GDD sur Notion (germination, don des Gardiens, mesure des 7 étapes, sons, boutique).
- Publié sur `main` avec l'accord de Yali (« Ok »). Supabase non touché.

## 30 décembre 2026 · Claude · branche `nursery-lisible` (publiée)

- Demande de Yali : nursery plus lisible, moins de texte, un pictogramme par étape, provenance des graines visible, filtres.
- `src/nursery.js` (nouveau, injecté dans `src/ui.js` par `src/build.py`) : écran `openNursery` pour les parties avec nursery (`S.nurs`). Cinq étapes en images (graines, frigo, semis, boutures, à planter) qui servent de filtre ; un chemin d'étapes sur chaque carte ; compteurs de godets et de places. `openSerre` y renvoie, sauf pour l'onglet des Gardiens ; l'ancien écran reste pour les parties sans nursery.
- Provenance : `s.seedSrc[pid] = { colis, jardin, foret }` (`addSeed`, `seedOrigins`, `takeSeed` dans `src/engine.js`), suivie au frigo et en semis. Champ facultatif : les graines des anciennes parties restent sans marque.
- Graines du jour, pochettes et mini-jeux sont comptés comme « reçues ».
- Vérifié : tests du moteur (4 nouveaux) ; semer, frigo, récolte, bouture, récupération, filtres à 390×844 dans un navigateur simulé ; affichage à 1200×850 ; partie sans nursery ; aucune erreur. Image : `docs/essais/nursery_en_images.png`.
- Non vérifié : vrai téléphone, tablette.
- Publié sur `main` avec l'accord de Yali (« Publie »). Supabase non touché.

## 29 décembre 2026 · Claude · branche `sons-et-rythme` (publiée)

- Demande de Yali après la revue game design : corriger le bilan du matin et la mission du premier animal, ajouter les sons.
- Bilan du matin : en mode peuples, le jeu donne un sac de compost tous les 7 jours, le texte annonçait 6 ginkgos. Texte corrigé.
- Premier animal : la mission « Accueille ton premier animal » est validée à l'arrivée de l'animal, pendant la scène de Yuna (`G.firstAnimalQuest`). Si aucun animal n'est venu avant le chapitre IV, elle s'y affiche comme avant.
- Sons (`src/sons.js`, injecté par `src/build.py`) : fabriqués par Web Audio, aucun fichier. Planter, semer, arroser, pailler, composter, récolter, tailler, soigner, cartes, colis, oiseau, premier animal, bulle de vie. Ambiance : vent, pluie du jeu, grillons la nuit, et des oiseaux de plus en plus présents avec la faune et les bulles de vie.
- Couper le son : bouton haut-parleur pendant les premiers pas, puis dans le menu. Réglage local `jv-son`. Son suspendu quand l'onglet est caché.
- Vérifié : tests du moteur (3 nouveaux) ; niveaux mesurés pour chaque son ; premiers pas et ancienne partie dans un navigateur simulé, sans erreur.
- Non vérifié : écoute humaine, vrai téléphone (iPhone en mode silencieux compris).
- Publié sur `main` avec l'accord de Yali (« Publie »). Supabase non touché.

## 29 décembre 2026 · Claude · branche `mesure-premiers-pas` (publiée)

- Demande de Yali : mesurer le funnel des 7 étapes des premiers pas.
- `src/ftue.js` (`ftMesure`, `ftmSend`) : envoie chaque étape atteinte (1 à 7), 8 = parcours fini, 9 = « Passer ». Contenu : numéro tiré au hasard, étape, « telephone » ou « ordinateur ». Ni compte, ni prénom, ni sauvegarde.
- Nouvel emplacement local `jv-ftue-mesure`, hors sauvegarde, effacé à la fin du parcours. Actif seulement sur games.jflab.earth, et pas si le navigateur refuse le suivi.
- Table `jv_ftue` créée le 29/12 dans le projet JF Lab avec l'accord de Yali (« Ok ») : `supabase/jv_ftue.sql` (ajout seul, aucune lecture depuis le jeu). Lecture du funnel : `supabase/jv_ftue_lecture.sql`.
- Vérifié : tests du moteur ; droits de la table sur un Postgres local ; parcours complet avec réseau coupé puis rechargement, « Passer », refus de suivi, sans erreur (envois interceptés).
- Droits revérifiés sur la vraie table par une ligne d'essai annulée (`rollback`) : le jeu ajoute, il ne lit, ne modifie ni n'efface.
- Non vérifié : envoi réel depuis le site en ligne, vrai téléphone.
- Aucune autre table Supabase touchée. Publié sur `main` avec l'accord de Yali.

## 29 décembre 2026 · Claude · branche `ftue-premiers-pas` (publiée)

- Demande de Yali : analyser la page Notion du jeu et faire l'expérience des premières minutes (FTUE).
- Nouveau parcours « Premiers pas » (`src/ftue.js`, injecté dans `src/ui.js` par `src/build.py`) : une bulle de Guildéon, une action à la fois, le reste de l'interface masqué. Sept étapes : colis, sol de la guilde, plantes, plantation, bulle de vie, nursery, ginkgo ; puis un bilan « Et maintenant ? ». « Passer » est toujours disponible. Un rechargement reprend au bon endroit.
- Réservé aux nouvelles parties du mode peuples (`S.ftue = 1` dans `yaliStart`). Une ancienne partie n'a pas ce champ et ne voit rien.
- Pendant le parcours, la plantation dure le temps de la course du Semeur (plus de minimum de 7 à 10 s par plante). Rythme inchangé ensuite.
- À la fin, les objectifs du chapitre I déjà réussis sont validés d'un coup, avec leurs récompenses.
- Intro : les indications de mise en scène ne s'affichent plus, compteur et points corrigés, « Chacun avait préservé un savoir ». Choix du héros : les quatre portraits visibles ensemble, détails du héros touché.
- Bug corrigé, aussi hors parcours : toucher le sol pour poser une guilde plantait parfois une carte par accident.
- Permission météo demandée à partir du deuxième jour. Texte de « Sème 3 graines » : précise qu'une graine est offerte chaque jour.
- Vérifié : construction, tests du moteur (2 nouveaux), parcours complet sur téléphone sans erreur (docs/essais/ftue_premiers_pas.png), rechargement à quatre étapes, « Passer », ancienne partie. Ordinateur (1024 × 640) : parcours complet sans erreur. Paysage et tablette : jusqu'à la plantation seulement.
- Non vérifié : vrai téléphone (essais en navigateur simulé), partie connectée à un compte.
- Publié sur `main` avec l'accord de Yali (« Ok tu peu publier »). Supabase non touché, artefact Claude non mis à jour.

## 29 décembre 2026 · branche `atelier-fabrication` (non publiée, part de `missions-go`)

- Demande de Yali : un atelier pour les fabrications. Nouvel écran « Atelier de fabrication » (`openFabrique` dans `src/ui.js`) qui regroupe :
  - Recyclage : déchets → godets (2 pour 1), avec un raccourci pour ramasser les déchets du terrain ;
  - Soins du jardin : purin d'ortie, prêle (recettes existantes, auparavant cachées dans Compétences) ;
  - Aménagements et abris : nouvelles recettes au bois (`FAB_BOIS`, `fabWood` dans `src/engine.js`) : hôtel à insectes (3 bûches), tas de bois mort (2), broyat de branches (2 bûches → 3 paillages) ; plus nichoir, oya, cuve (recettes existantes).
- Accès : menu, Grange des Semeurs, Table d'Abondance. Missions « Transforme les déchets en pots », « Fabrique ton premier soin », « Offre un refuge à la faune » et « Soigner » y mènent.
- Vérifié : 4 nouveaux tests, fabrications cliquées dans le jeu sans erreur, contrôle téléphone (docs/essais/atelier_fabrication.png).

## 29 décembre 2026 · branche `missions-go` (non publiée)

- Demande de Yali : pour « Transforme les déchets en pots », on ne savait pas où aller. Chaque mission de Guildéon a maintenant un bouton qui mène à l'action.
- `src/ui.js` : table `GOT` (destination → libellé + action) et `GOMIS` (mission → destination) pour les missions écrites sans destination. Une destination lance la bonne tâche quand elle est possible (déchets, pots, débitumage, puits, arrosage, récolte, paillage, soins, mangeoire, affût…), sinon ouvre le bon écran (pelle, nursery, cuisine, boutique, album, herbier, quiz, Conseil…) ou explique ce qui manque (« il faut 2 déchets pour un pot », « pose d'abord une guilde »…).
- `src/engine.js` : les missions générées (défi du jour, missions de saison, demandes des peuples, défense météo) portent leur destination (`go: 'c-<compteur>'`).
- Vérifié : aucune mission sans destination (contrôle automatique), les 47 destinations cliquées dans le jeu sans erreur, tests, contrôle téléphone (docs/essais/missions_boutons.png).

## 28 décembre 2026 · branche `heroines` (publiée)

- Deux héroïnes et deux héros au choix : Yali (Gardiens), Zuri (Semeurs), Amaru (Mycéliens), Yuna (Veilleurs). Choix de Yali : échanger les rôles.
- Quand on joue Zuri, Ren devient chef de la Grange des Semeurs ; quand on joue Yuna, Elias devient chef de l'Arbre des Veilleurs. Le modèle 3D du chef remplace celui de la cheffe au village (courses, guidage, portrait) ; missions, leçons, intros de chapitre, cadeaux et messages passent au nouveau chef (`leadName`, `leadAlt`, `swapTxt` dans `src/engine.js`). Fiches des chefs écrites pour Ren et Elias (`LEAD_ALT`).
- Le Conseil ne propose ni le héros joué ni le chef remplaçant.
- Anciennes parties : un héros déjà choisi (Ren, Elias…) reste le même, et Zuri et Yuna y restent cheffes.
- Vérifié : écran de choix, Zuri et Yuna jouées (marche et course au sol), Ren et Elias en chefs (docs/essais/heroines_zuri_yuna.png), 5 nouveaux tests, contrôle téléphone.

## 28 décembre 2026 · branche `haies-corridor` (publiée)

- La haie se pose contre le bord de la guilde la plus proche (tangente à son cercle, du côté touché) ; elle peut encore être tournée. Écart réduit entre une haie et une guilde (elle la borde).
- Utilité : une guilde bordée par une haie vivante (au moins 4 arbustes sur 6) résiste mieux au gel (+1,5), aux aléas (+12 %) et sèche moins vite (−10 %). Les lapins restaient déjà à distance des haies.
- Saison : novembre à mars. Plantée hors saison, la haie pousse 20 % moins vite pendant 120 jours (`sp.hs`, `sp.d0` ; anciennes haies considérées en saison).
- Corridor vers Mabu (`corridorNet`) : réseau des guildes complètes reliées par des haies vivantes ; seules les haies relient. Le plus grand réseau compte : guilde petite 1 pas, moyenne 2, grande 3, haie 1, pondérés par la santé, sur 24. Une guilde isolée ne compte plus.
- Anciennes parties : les pas déjà gagnés sont gardés (`mabuKeep`, calculé une fois avec l'ancienne règle).
- 3D : bande verte lumineuse le long des haies reliées et jusqu'aux guildes, puis ligne vers la porte de la forêt, plus vive à mesure que le corridor avance (docs/essais/haie_corridor.png).
- Vérifié : 8 nouveaux tests, tous les tests passent, contrôle téléphone 34 écrans sans erreur.

## 28 décembre 2026 · branche `heros-sol` (publiée)

- Ren, Amaru, Elias (et Mei) s'enfonçaient dans le sol en marchant et sautillaient : leur squelette Tripo a le bassin (« Hip ») tourné, l'avancée de l'animation se répartit sur les trois axes ; on ne bloquait que x et z. Nouvelle fonction `hipFix` dans `src/view3d.js` : pour « Hip », dérive retirée sur chaque axe (balancement gardé) ; pour « Hips » (Mixamo : Yali, Zuri, Indira, Yuna), comportement inchangé.
- Écran de choix : portraits des héros agrandis (124×150, cadrés sur le personnage).
- Vérifié : marche et course de Ren, Amaru, Elias filmées au ras du sol (docs/essais/heros_marche_au_sol.png), tests, contrôle téléphone.
- Haie et corridor vers Mabu : proposition acceptée par Yali, faite sur la branche `haies-corridor`.

## 28 décembre 2026 · branche `mes-parties` (non publiée)

- Menu : bouton « Mes parties (3 emplacements) ». Les 3 emplacements (`MAXG`) existaient déjà, sauvegardés sur l'appareil et dans le compte en ligne (dans la même ligne `jv_saves`, aucun changement Supabase), mais aucun bouton n'y menait. « Nouvelle partie » devient « Recommencer cette partie ».
- En mode peuples : « Partie 1/2/3 », héros, peuple, jour depuis le début, nombre de plantes ; une nouvelle partie passe par l'intro et le choix du héros.
- Vérifié : partie 1 avec Elias, partie 2 avec Ren, retour à la partie 1 : le bon héros 3D revient. Tests, aucune erreur.

## 28 décembre 2026 · branche `heros-peuples` (non publiée)

- Choisir son peuple, c'est choisir son héros (choix de Yali) : Gardiens → Yali, Semeurs → Ren, Mycéliens → Amaru, Veilleurs → Elias. `HEROES`, `heroOf(s)`, champ `s.hero` (anciennes parties : Yali par défaut). Plus de saisie de prénom.
- Écran de choix : « Choisis ton peuple et ton héros », portrait 3D, nom et rôle du héros sur chaque carte.
- Monde 3D : seul le héros choisi se déplace ; les trois autres restent près de leur habitation (Yali près de Mei quand on ne le joue pas). Le héros d'un autre peuple reprend l'habitant déjà chargé (`heroFromHab`) ; parser une seconde fois le même GLB donnait un personnage invisible. Portraits : squelette mis à jour avant le rendu (sinon portrait vide ou mal cadré selon le moment).
- Textes : « Actions de … », « … est prêt », fiche avec la réplique du héros ; le Conseil ne confie jamais le héros joué comme membre ; les listes d'habitants retirent le héros joué.
- Vérifié : tests, contrôle téléphone 34 panneaux sans erreur, portraits et marche de Ren, Amaru, Elias et Yali.

## 27 décembre 2026 (fin) · branche `acte2` (non publiée)

- Début de partie : 3 jours de calme (pas de canicule, gel, orage ni sécheresse). Journée ensoleillée réelle annoncée.
- Trogne et miel toujours faisables : première trogne offerte (sans carte ni compétence), missions visibles seulement quand c'est possible, étapes expliquées. Miel : 7 jours réels entre deux récoltes en partie peuples (6 semaines du calendrier du jeu) au lieu de 45.
- Défaut corrigé : la mission « Fais ta première bouture » comptait `cnt.cut`, jamais incrémenté (elle était impossible). Elle compte maintenant `cnt.bouture`.
- Acte II · La forêt nourricière : chapitres VI à X (Mei : multiplier ; Zuri : l'eau et le bois ; Indira : la fabrique du vivant ; Yuna : le peuple des fleurs, avec ruche et mangeoire offertes ; la fête des récoltes). 4 nouvelles leçons (`gardiens2`… dans LESSONS, champ `tr`). État : `s.act2`, `s.arcDoneDay`, `s.act2Done` (les anciennes parties qui ont fini l'acte I entrent dans l'acte II).
- La pluie réelle compte pour les champignons.
- Menu : « Donner mon avis » → formulaire Tally https://tally.so/r/Nq0j0O (peuple, jour, chapitre, niveau, appareil en champs cachés).
- Style low poly harmonisé : sol en mosaïque de facettes (copie dépliée du terrain), plantes et décor en facettes plates, couleurs plus saturées, brume plus légère. Capture : docs/essais/lowpoly_harmonise_avant_apres.png.
- Robot de simulation (`tools/sim_parcours.js`) : bouture, trogne, ruche, purin, champignons, photos, compétence choisie selon la mission.
- Simulation 240 jours après corrections : acte I fini vers J30–33 (assidu), J56 (régulier), J103 (week-end) ; acte II fini vers J57–59 (assidu), J100 (régulier), J153 (week-end).
- Contrôle téléphone : 34 panneaux, aucune erreur.

## 27 décembre 2026 (suite) · branche `peuples2` (non publiée)

- Check-up publié (4109c1d).
- Missions pédagogiques : fiches « Qu'est-ce qu'une trogne ? », abeilles et miel, bouture, purin d'ortie, ouvertes depuis la mission puis bouton pour essayer. Guildéon : « Tes missions » d'abord, « Aujourd'hui » dessous, puis Mabu et la révolution. 3 à 4 missions secondaires visibles au lieu de 2 à 3.
- Godets : 10 au départ, 2 dans chaque colis.
- Mode peuples : plus de maison. La Table d'Abondance la remplace (bouton « Le cellier ») ; le profil ouvre la fiche du personnage ; portraits des guides à la place des visages ronds.
- Nouvelle partie à la date du jour (ancre de calendrier `calAnchor`, ensuite 1 saison = 14 jours réels).
- Météo de chez soi : question au joueur (une fois), géolocalisation du navigateur arrondie à 0,1° et gardée en localStorage `seedkeepers-meteo`, requête quotidienne à api.open-meteo.com (pluie, orage, neige en hiver ; températures du jeu inchangées). Champ de sauvegarde `realWx`. Testé avec une réponse simulée : le vrai service n'est pas joignable depuis l'environnement de Claude.
- En pause (demande de Yali) : missions d'après Mabu ; idée retenue : envoyer des colis aux autres communautés du Noyau.

## 27 décembre 2026 · branche `checkup` (non publiée)

- Check-up complet : 8 simulations de 240 jours (4 peuples × assidu/week-end), partie sur téléphone et tablette avec 26 écrans ouverts : aucune erreur, aucun texte cassé.
- Corrigé : un nichoir, une ruche ou un hôtel posé dans une guilde l'empêchait d'être complète (plus de bulle de vie, Mabu bloqué à 0 % après 240 jours). Maintenant 38 à 75 % à 240 jours.
- Corrigé : colis trop pauvres en couvre-sols (0,1 par colis) et en arbustes ; un couvre-sol semable dans chaque colis, un arbuste un colis sur deux.
- Corrigé : alerte météo « annoncée demain » ; fiche des arbres et arbustes « livré en pot : plantable toute l'année » ; message « Colis ouvert ».
- À décider avec Yali : campagne finie vers le jour 35–40, beaucoup de sécheresses et de canicules, canicule dès le premier jour, bande orange vide dans Guildéon, visages ronds de la maison.

## 26 décembre 2026 · branche `beta` (non publiée)

- Le jeu s'appelle **Seed Keepers** partout : titre de la page, cartes, colis (« Seed Revolution » ne reste que dans des commentaires du code).
- Début de partie : prendre la pelle fait glisser la vue jusqu'au jardin, avec un petit message (le parking gris ne se plante pas).
- Mode peuples : un arbre dans chaque colis ; le premier colis donne arbre + arbuste + 3 petites plantes, assez pour compléter la première guilde. Arbres et arbustes sont livrés en pot, plantables toute l'année (message « hors saison, en pot » si besoin).
- Campagne : plus de blocage au chapitre III (« brassées de feuilles ») ; l'objectif emmène Yali vers le grand arbre le plus proche.
- Mabu : plus de pourcentage à l'écran. C'est la grande quête du corridor écologique, suivie chez Guildéon (pas sur 24), avec un message quand le corridor est relié.
- Mission de saison dès l'arrivée (après le premier colis) : un peuple demande un geste de la saison en cours, renouvelé à chaque saison.
- Méchants du climat : mission « prépare le jardin » avant chaque intempérie annoncée (canicule, sécheresse, gel, tempête, grêle) ; le gel peut emporter les jeunes plantes frileuses sans paillage ni serre ; risques un peu plus forts (simulation 180 j : 3 à 10 plantes perdues au lieu de 0 à 4).
- Publié (e8e777d). Puis branche `allege` : personnages et bâtiments Tripo allégés (textures 512, sommets quantifiés, animations rééchantillonnées), même apparence, page 50 → 36 Mo. Essai low poly local (Zuri, maison des Semeurs) dans `docs/essais/`, pas encore dans le jeu.
- Publié l'allègement (ef0c8b7). Puis branche `lowpoly` : personnages et bâtiments en facettes de couleur unie (25 % des triangles), `lpFix` dans view3d garde les couleurs de sommet ; page 36 → 28 Mo. Rendu en plein jour non vérifié dans le jeu.
- Poids de la page : 50 Mo, dont environ 24 Mo de personnages Tripo (8 fichiers de 2,5 à 4 Mo, 15 000 sommets et 3 textures 1024 chacun) et 7 Mo de bâtiments. Plan proposé à Yali, rien de changé.

## 2026-12-24 (bouton Village, petits objets plus faciles à toucher) — Claude — branche `village2`

**Demande de Yali** : les deux suites proposées : un bouton pour aller au village, et une zone de toucher plus grande autour des petits objets.
**Fait** :
- Bouton rond au-dessus de l'appareil photo (mode peuples) : la maison glisse la vue jusqu'à la place du village ; une fois là, il devient une pousse et ramène la vue où elle était. Faire glisser la vue arrête le trajet. (`src/template.html`, `src/ui.js`, `V3D.goVillage`, `V3D.atVillage`)
- Toucher le sol près d'un petit objet (puits, ginkgo, déchet, source, colis, tondeuse, arbre de la vallée) compte pour cet objet : jusqu'à environ 2 m autour dans le jeu, ou 40 px autour à l'écran (`snapPick`). Marche aussi quand Yali est sélectionné.
**Vérifié** : build, tests du moteur, téléphone 390×844 : aller au village puis revenir, toucher 25 px à côté du puits ouvre sa fiche, sélection de Yali et marche jusqu'à la Maison des Mycéliens toujours bonnes, aucune erreur.
**Non publié.**

## 2026-12-24 (Le village des peuples, Yali qui agit) — Claude — branche `village`

**Demandes de Yali** : regrouper toutes les habitations et tous les bâtiments en un petit village ; donner une utilité au déplacement de Yali : toucher Yali, puis un objet, et il fait l'action.
**Fait (mode peuples seulement, `src/view3d.js`)** :
- Village à gauche du jardin (`villageC`, `vpos`, `VSLOT`) : la Grange des Semeurs, la Serre des Gardiens, la Maison des Mycéliens, la Table d'Abondance, la Tanière du Savoir et l'Arbre des Veilleurs, en cercle (rayon 13) autour d'une place, tournés vers elle. Sol aplani sur tout le village.
- Sur la place : le ginkgo fondateur au centre, le puits et le poteau des colis à côté. Les guides se tiennent entre leur maison et la place (`vguide`) ; les habitants se promènent autour sans entrer dans les maisons. Les déchets qui tombaient dans le village sont décalés de l'autre côté. La caméra peut aller jusqu'au village.
- Toucher Yali : un anneau bleu sous lui (sélection) et une aide ; toucher ensuite un endroit ou un objet : Yali y marche puis fait l'action (bâtiment → sa fiche, déchet → ramassage, arbre de la vallée → feuilles, puits, ginkgo, source, parcelle, animal…). Toucher Yali deux fois : sa fiche. Toucher le sol sans avoir choisi Yali ne le fait plus marcher (une aide l'explique la première fois). Un ordre du joueur passe avant les tâches du jardinier (`sc.order`).
**Vérifié** : build, tests du moteur, téléphone 390×844 : sélection de Yali, marche vers un point, marche jusqu'à la Maison des Mycéliens puis fiche ouverte, aucune erreur ; captures du village.
**Non vérifié** : la vue d'ensemble par défaut reste centrée sur le jardin (il faut faire glisser vers la gauche pour voir le village). Les petits objets (puits) sont difficiles à toucher précisément.
**Publié sur `main` (games.jflab.earth) avec l’accord de Yali.**

## 2026-12-21 (Semis plus rapides, Maison des Mycéliens, serre, feuilles mortes) — Claude — branche `gestes-relieur`

**Demandes de Yali** : la levée des semis est trop lente (« lève dans 1 jour, 8 jours ») ; la Maison des Mycéliens est superposée à l'ancienne maison ; un sol en trop gêne autour de la serre des Gardiens ; ramasser des feuilles mortes sous les arbres de la vallée pour les Mycéliens (paillage), dans une mission ; plus largement, Yali fait des gestes qui permettent aux peuples de travailler.
**Fait** :
- Semis (mode peuples) : la levée en godet se compte en minutes réelles (1 à 3 min ; les 3 premiers semis en 1 min) au lieu de jours réels. Les godets en cours dans les parties existantes lèvent en une minute (`fixSave`).
- Maison des Mycéliens : l'ancienne maison ne s'ajoute plus par-dessus la nouvelle quand le modèle est déjà chargé (rappel immédiat de `batLoad`).
- Serre des Gardiens : plus de dalle ronde de l'ancien jeu en mode peuples ; on voit le sol du modèle de la serre.
- Feuilles mortes : toucher un grand arbre de la vallée → le Relieur y marche, ramasse une brassée (geste de cueillette) ; un arbre se regarnit en 8 minutes. À la Maison des Mycéliens, bouton « Donner ta brassée de feuilles » en haut de la fiche : 2 paillage par brassée (`leafTake`, `leafGive`, `s.feuilles`, `s.leafT`).
- Mission `feuilles1` au début du chapitre III (Mycéliens) : apporter 3 brassées ; demande de saison des Mycéliens (automne-hiver) : 4 brassées. Parties existantes : `feuilles1` comptée faite si `paille1` l'est déjà.
**Vérifié** : build, tests du moteur (3 nouveaux), téléphone 390×844 : marche jusqu'à l'arbre (40 s en test lent), brassée comptée, don aux Mycéliens (+2 paillage), aucune erreur ; captures avant/après de la Maison et de la serre.
**Reste à faire (proposé à Yali)** : les autres gestes du Relieur (faucher, observer et rendre compte aux Veilleurs, ramasser des graines, aller chercher ce qu'il faut pour planter).
**Publié sur `main` (games.jflab.earth) avec l’accord de Yali.**

## 2026-12-20 (Amaru et Elias rejoignent Ren) — Claude — branche `ren-semeur`

**Fait** : Amaru (Mycéliens n°2, près d'Indira) et Elias (Veilleurs n°2, près de Yuna), fichiers fournis par Yali, riggés et animés avec Tripo comme Ren (8 animations), `src/chars/hab_amaru.glb` et `hab_elias.glb`.
- Promenade corrigée : pauses de 5 à 8 s au lieu de 9 à 13 s ; ils ne s'arrêtent face au Relieur que s'il est à moins de 2,2 m.
- Placement : les habitants s'écartent des maisons des peuples (Elias était caché dans l'arbre des Veilleurs), du Relieur et des autres habitants.
- `V3D.habSt(k)` pour les tests (état de chargement et d'animation).
**Vérifié** : build, tests du moteur, téléphone 390×844 : les trois se promènent (positions qui changent en 40 s), marche jusqu'à Amaru puis Elias, fiches avec portrait, aucune erreur.
**Publié sur `main` (games.jflab.earth) avec l’accord de Yali.**

## 2026-12-20 (Ren, le jeune semeur aventurier, dans le monde) — Claude — branche `ren-semeur`

**Fait** : nouveau personnage Ren (Semeurs n°2), fichier fourni par Yali, riggé et animé avec Tripo (repos, marche, course, bêcher, salut, attente, révérence, demi-tour), décompressé pour Three.js r128 (`src/chars/hab_ren.glb`, 2,8 Mo).
- Système générique d'habitants 3D (`HAB3D` dans `src/view3d.js`) : chaque habitant a son GLB `src/chars/hab_<clé>.glb` (injecté par `build.py`), une maison de rattachement, et se promène autour. Il salue quand on lui parle et se tourne vers le Relieur quand il est proche.
- Ren se promène près de la grange des Semeurs. Le toucher : le Relieur marche jusqu'à lui, puis sa fiche s'ouvre (`openHabitant` : réplique, portrait, rôle, peuple, refuge).
- Les prochains habitants : un GLB et une ligne dans `HAB3D`.
**Vérifié** : build, tests du moteur, téléphone 390×844 (Ren placé près de la grange, marche jusqu'à lui, fiche avec portrait), aucune erreur.
**Non vérifié** : la promenade de Ren n'a pas été vue en test (navigateur à 4-5 images/s, 15 s d'observation).
**Publié sur `main` (games.jflab.earth) avec l’accord de Yali.**

## 2026-12-20 (Prototype : le Relieur se déplace librement) — Claude — branche `heros-libre`

**Choix de Yali** : modèle mixte, un héros qu'on incarne (le Relieur) et des peuples qu'on dirige (le Conseil).
**Fait (mode peuples seulement)** :
- Toucher le sol (ou un décor sans action) hors des parcelles : le Relieur y marche, un cercle doré marque l'arrivée, la caméra le suit (`heroGo`, `heroGround`, `heroTick`). Les parcelles gardent leurs actions habituelles.
- Toucher un guide (Mei, Zuri, Indira, Yuna) : le Relieur marche jusqu'à lui, le guide salue, puis sa fiche s'ouvre (`talkTo`).
- Une tâche de la file reprend la main : la marche libre s'arrête dès qu'une tâche est lancée (`A.tqN`). Pas de joystick.
**Vérifié** : tests du moteur, téléphone 390×844 (marche vers un point, caméra qui suit, marche jusqu'à Zuri puis fiche), aucune erreur. Le navigateur de test tourne à 4-5 images/s : les durées de marche réelles n'ont pas été mesurées sur un vrai téléphone.
**Publié sur `main` (games.jflab.earth) avec l’accord de Yali.**

## 2026-12-20 (Les 16 habitants : noms définitifs et répliques) — Claude — branche `mei-gardienne`

**Fait** : noms définitifs de Yali pour les quatre peuples (`TRADS[k].m`) et `HABITANTS` (peuple, rôle, une réplique chacun, à valeur pédagogique). Yali est le héros : prénom proposé et prénom par défaut à l'écran de choix (au lieu de « Voyageur ») ; sa devise apparaît dans la fiche. Les Gardiens ont donc 3 habitants hors héros (Mei, Kofi, Anaya). Les répliques s'affichent dans les habitations des peuples, la présentation de chaque peuple, les fiches des guides ; le rôle apparaît dans le Conseil.
**Parties existantes** : aucune sauvegarde modifiée. La liste des peuples affiche les nouveaux noms ; les membres déjà confiés au Conseil (parties commencées aujourd'hui) gardent leur ancien nom.
**Rôles** : ceux du tableau de Yali, encore « envisagés », à valider ensemble.

## 2026-12-20 (Mei, la sage des Gardiens) — Claude — branche `mei-gardienne`

**Fait** : Mei (personnage n° 2 des Gardiens sur les planches de Yali, « la sage, gardienne des semences anciennes ») intégrée comme les autres guides.
- Modèle fourni par Yali (GLB Tripo sans squelette) ; squelette et 8 animations ajoutés avec le compte Tripo de Yali (accord donné) : idle, walk, run, dig, wave_goodbye_02, wait, bow, turn. Export décompressé (meshopt et quantification retirés avec gltf-transform) dans `src/chars/mei.glb`, intégré par `build.py` (`/*__MEI_GLB__*/`).
- Squelette Tripo par défaut (os `Hip`, pas `mixamorig:Hips`) : le blocage du déplacement intégré aux animations accepte les deux noms pour Mei.
- Vue 3D : Mei se tient près de la Serre des Gardiens (`deco.mei`), salue et attend ; un toucher ouvre sa fiche (`openMei`) ; portrait (`portraitMei`) ; elle peut faire des courses (`V.errand('gardiens', …)`).
- Elle remplace Elior comme guide des Gardiens : scène du chapitre I, leçon, liste des membres, textes. `MEI` dans le moteur.
- Nouvel environnement cloud personnel `jardin-vivant`, avec l'hôte de téléchargement de Tripo autorisé.

**Vérifié** : tests du moteur, build, fiche et portrait sur téléphone, animations rendues à part (même taille que Zuri). Je n'ai pas réussi à cadrer Mei dans la vue 3D pendant le test automatique (la caméra tourne au glisser) : à regarder sur téléphone.
**Non publié** : en attente de l'accord de Yali.

## 2026-12-20 (Peuple d'origine, talents et ginkgos) — Claude — branche `parcours-joueur`

**Demande de Yali** : le héros est le Relieur des quatre peuples, mais le joueur choisit au départ son peuple d’origine, comme une classe, qui lui donne des spécificités ; les ginkgos ne viennent que de l’arbre et des colis reçus, les mini-jeux sont mis de côté.

**Fait**
- **Peuple d’origine** (`VOIES`, `voie`, `voieInfo`) : un don dès le départ et deux talents aux niveaux 5 et 10. Gardiens « Gardien des semences » (germination plus rapide, nursery +3, plante rare en plus par colis) ; Semeurs « Bâtisseur de guildes » (résistance aux intempéries, deux pots par paire de déchets, guildes plus vigoureuses) ; Mycéliens « Gardien du sol » (paillage deux fois plus nourrissant, compost renforcé, sécheresses et canicules moins meurtrières) ; Veilleurs « Œil du vivant » (faune plus rapide, dégâts des animaux sauvages divisés par deux, tempêtes moins meurtrières).
- Écran de choix refait (« Choisis ton peuple d’origine », don et talents sur chaque carte) ; icône du peuple dans le bandeau ; section « Ta voie » dans la fiche ; fenêtre à chaque talent débloqué ; une fenêtre unique présente la voie aux parties déjà commencées (`S.voieSeen`).
- **Ginkgos (mode peuples, parties existantes comprises)** : `gkGain` ne crédite que l’arbre (`'arbre'`) et les colis reçus (`'colis'`, 3 par colis + 4 dans le premier). Plus rien pour les mini-jeux, quiz, album, livre, leçons, fin de campagne, transmission, recyclage, champignons, série de 7 jours (remplacée par un sac de compost). Les récompenses deviennent de l’expérience. Mini-jeux retirés du menu et des tâches. Rendement de l’arbre remis à la normale (le ×0,5 rendait l’économie trop serrée). Veilleurs : un nichoir au départ au lieu de ginkgos.
- Tests moteur ajoutés (voies, ginkgos, mini-jeux masqués) : tous passent.

**Mesures** (`sim_parcours assidu 180 myceliens`) : solde de ginkgos entre 40 et 60 tout au long des 6 mois (599 de l’arbre, 85 des colis), 94 godets et 11 pochettes achetés ; campagne finie au jour 42.

**Vérifié** : build, tests, téléphone 390×844 (écran de choix, bandeau, fenêtre de talent, fiche), aucune erreur de page.
**Non publié** : en attente de l’accord de Yali. Aucun Supabase touché.

## 2026-12-20 (Parcours du joueur : campagne des quatre peuples) — Claude — branche `parcours-joueur`

**Constat (simulateur `tools/sim_parcours.js`, une même partie sur 6 mois)** : le fil guidé s’arrêtait à 14 plantations (jour 4 pour un joueur assidu), puis une quarantaine de missions s’affichaient d’un coup ; les quatre peuples étaient présentés en 5 jours puis ne demandaient plus rien ; seuls les Semeurs étaient « rencontrés » ; dès le premier jour, 8 tâches s’affichaient (puits, bitume, déchets, mini-jeux…).

**Fait (nouvelles parties uniquement, `s.arcV = 1` ; parties existantes inchangées)**
- **Campagne en 5 chapitres** (`ARCS`) : I Gardiens « Le colis des Gardiens », II Semeurs « Rendre la terre aux plantes » (déchets, pots, bitume, puits), III Mycéliens « Nourrir le sol » (paillage, compost, cueillette, vie du sol), IV Veilleurs « Le vivant revient » (refuge, premier animal, photo, album), V « La Communauté du Noyau » (Conseil, diversité, repas, premier colis). Un chapitre ne commence que si le précédent est fini et après un délai minimal (0, 3, 9, 17, 26 jours) ; Guildéon annonce l’arrivée du peuple suivant.
- **Scène d’arrivée** de chaque peuple avec son guide (Elior, Zuri, Indira, Yuna) ; remplace les présentations automatiques.
- **Leçon** en fin de chapitre (`LESSONS`, une question à trois réponses, avec l’explication) : bonne réponse = 2 membres et 5 ginkgos, sinon 1 membre.
- **Le Conseil** (`s.conseil`, `conseilSet`, `conseilWork`) : les membres reçoivent un chantier quotidien (arrosage, paillage, semis, nettoyage, veille) qu’ils font même pendant une absence ; deux fois plus efficaces dans la spécialité de leur peuple, ce qui rend ce peuple plus heureux (`conseilJoy`).
- **Mécaniques présentées au fil des chapitres** : déchets, bitume et puits au chapitre II ; tonte, trognes, mini-jeux et cueillette au III ; affût, piège, ronde… au IV ; transmission au V.
- **Missions limitées** : la mission du chapitre et 2 missions annexes (3 après la campagne) des peuples déjà rencontrés, qui tournent chaque semaine.
- **Après la campagne** : chaque semaine, chaque peuple formule une demande de saison avec un savoir (`REQ`, `reqList`) ; réussie, elle rend ce peuple plus heureux, manquée, elle le déçoit un peu.

**Mesures** : campagne finie en 43 jours (assidu), 64 (vacances), 97 (week-end), 150 (décroche) ; aucun blocage ; 4 missions non faites au bout de 6 mois.

**Non vérifié** : ressenti réel sur plusieurs semaines ; équilibre des ginkgos pour un joueur qui fait tous les mini-jeux (plus de 1 000 au bout de 6 mois, déjà le cas sur `main`).

**Push/publication/Supabase** : branche poussée ; rien sur `main`, rien publié, Supabase non touché.

---

## 2026-12-20 (Climat « méchant », ginkgos plus rares, prototype bitume) — Claude — branche `ameliorations-simulation`

**Fait (nouvelles parties en mode peuples, `succV = 2` ; anciennes parties inchangées)**
- **Climat** : `climate(s, day)` remplace `weather(day)` partout (moteur et interface). Réchauffement progressif `warmOf(s)` (0,35 au départ, 1 après environ trois ans de jeu) : sécheresses plus fréquentes et plus longues (dès avril et jusqu’en septembre quand ça chauffe), canicules, tempêtes, vents et orages plus fréquents.
- **Intempéries qui emportent des plantes** : tempête (arbustes et arbres isolés, risque réduit par une haie haute, la guilde, un tuteur, la maturité), grêle (plantes basses), canicule et sécheresse (plantes basses non paillées, à sec, sans ombre). Dégâts des tempêtes ×3, résistance plafonnée à 0,6. Jamais de mort pendant une absence (`S.grace`) : la plante est seulement affaiblie, et le message de retour le dit.
- **Ginkgos plus rares** : arbre à ginkgos ×0,5, quêtes du jour 2 ginkgos, autres quêtes réduites.
- **Prototype « débitumer »** (commit à part, facile à retirer) : un vieux parking en deux zones au centre (`BITUME`, `s.bitume`) ; impossible d’y planter ; mission Guildéon « Débitumer le vieux parking » (une journée, comme le puits) ; les gravats donnent un tas de pierres et 4 dalles de chemin. Rendu 3D : dalles de bitume avec marquages (`bitUpdate` dans `view3d.js`).

**Mesures (simulateur, 6 mois)** : 25 jours de canicule, 38 de sécheresse, 9 tempêtes ; 13 à 16 plantes perdues selon le profil (contre 1 à 2 avant) ; ginkgos entre 40 et 60, les achats deviennent des choix.

**Non vérifié** : ressenti réel sur téléphone pendant plusieurs semaines ; état « travaux » du parking à l’écran.

**Push/publication/Supabase** : avec l’accord de Yali (« oui on garde tu peux publier »), le prototype bitume est conservé et tout est publié sur `main` (GitHub Pages) ; Supabase non touché.

---

## 2026-12-20 (Améliorations issues de la simulation) — Claude — branche `ameliorations-simulation`

**Fait (nouvelles parties en mode peuples uniquement ; anciennes parties inchangées)**
- **Transmettre** (`sendInfo`, `sendParcel`, `sendPick` dans le moteur ; `sendBlock`, `sendParcelUI` dans l’interface) : un colis par semaine, 3 à 10 sachets en surplus (on garde toujours 8 sachets), +10 ginkgos au premier envoi puis +3 ; la communauté répond par une plante rare dans le colis suivant (`s.sendBonus`). Accès : Tanière → Transmission, et tâche Guildéon quand il y a au moins 6 sachets en surplus. Le fil de la révolution « Transmettre » compte les colis envoyés (3).
- **Difficulté** : la source donne 45 % en été et 20 % pendant les sécheresses et canicules ; la guilde amortit les intempéries (×0,6, gel −2 °C) au lieu de rendre invulnérable ; canicule : une plante non paillée, sans ombre et à moins de 40 % d’eau souffre.
- **Faune** : terre épuisée au départ (sol 30) ; un nouvel animal au plus tous les 4 jours, et seulement si la succession dépasse 0,12 + 0,07 × animaux déjà venus ; scène « Le vivant revient » avec Yuna pour le premier animal (`firstAnimalMaybe`).
- **Succession** (`s.succV = 2`, nouvelles parties) : 40 % plantes (/90), 25 % âge des plantations (/100 jours), 15 % sol, 20 % faune. Elle atteint ~0,7 vers le 42e jour et ~0,9 vers le 100e (avant : 1 au 28e jour).
- **Peuples à nourrir** : part attendue du jardin de 8 % à 35 % selon l’âge de la partie ; repas variés (protéines, lipides, glucides) : −12 à +6 sur le contentement.
- **Comptoir** : « Agrandir la nursery » (40 ginkgos, +3 godets, deux fois au maximum).
- **Textes** : la tâche et la fenêtre du colis annoncent 5 sachets (au lieu de « Sept cartes ») et « Ouvrir le colis de graines ».
- `tools/sim_mois.js` : profil `negligent` (ne paille pas, n’arrose qu’en urgence), achat de l’agrandissement de nursery.

**Résultats de la simulation (180 jours, avant → après, joueur assidu)** : cartes en main au jour 180 110 → 34 ; ginkgos au jour 14 158 → 65 ; animaux au jour 14 10 → 2 ; succession au jour 42 1 → 0,71 ; contentement minimum 92 → 57 ; réserve d’eau au jour 14 545/545 → 324/389.

**Non résolu** : les pertes de plantes restent rares (1 à 2 en 6 mois), même pour le profil négligent, car le jardin est protégé pendant les absences et les tâches d’arrosage urgentes sont faites. À décider avec Yali. Ginkgos : il en reste ~320 au bout de 6 mois ; l’arbre n’a pas été ralenti (réglage demandé par Yali).

**Vérifié** : tests moteur ; téléphone 390×844 sans interface (fenêtre Transmission, envoi, scène du premier animal) sans erreur de script.
**Non vérifié** : tablette, ordinateur, partie réelle sur plusieurs jours.

**Push / publication / Supabase** : branche poussée, rien sur `main`, rien de publié, Supabase non touché.

---

## 2026-12-20 (Simulation de 6 mois de jeu) — Claude — branche `simulation-mois`

**Fait**
- `tools/sim_mois.js` : joueur robot qui joue une nouvelle partie en mode peuples pendant 180 jours au rythme réel (colis, nursery, plantation dans des guildes, tâches, quêtes, cuisine, achats de godets et de pochettes). Cinq profils : assidu, régulier (1 jour sur 2), week-end, vacances (3 semaines d’absence), décroché. Usage : `node tools/sim_mois.js weekend 180`.
- Constats principaux (détail dans Notion, page « Simulation de 6 mois ») : terrain plein vers le jour 100 puis cartes qui s’accumulent (110 en main au jour 180) ; 1 à 2 plantes mortes en 6 mois quel que soit le profil, réserve d’eau toujours pleine ; succession écologique à 100 % dès le jour 28 ; ver de terre présent dès le jour 0 et 10 animaux en 2 semaines (le « retour du premier animal » n’est plus un moment fort) ; joie des peuples 92–100 % dès la 2e semaine ; plus de 400 ginkgos non dépensés ; le texte du booster annonce « Sept cartes » alors qu’il en contient 5.

**Limites** : le robot ne joue ni les mini-jeux, ni la Tanière, ni les quêtes liées à l’interface (`serre0`, photo, affût…) ; le placement des guildes est simplifié.

**Push / publication / Supabase** : branche `simulation-mois` poussée, rien sur `main`, rien de publié, Supabase non touché.

---

## 2026-12-20 (Mise à jour des consignes pour Codex) — Claude (Sonnet 5.5) — branche `docs-codex`

**Fait**
- `AGENTS.md` : nouvelle section 9 « Mode peuples » (peuples, personnages, bâtiments, déplacements, règles ajoutées, outils de vérification, reste à faire), dernière publication corrigée, taille du fichier généré corrigée.
- `supabase/README.md` réécrit (il était périmé) : renvoi vers AGENTS.md §4.
- Supabase vérifié **en lecture seule** : `jv_saves` (1 ligne) et `jv_gardens` (0) existent avec sécurité par ligne. Les nouveautés sont stockées dans le JSON de sauvegarde : aucune migration nécessaire, aucune table touchée.

**Non vérifié** : colonnes détaillées des tables `jv_` (non relues cette fois).

**Push / publication / Supabase** : poussé sur main après l’accord de Yali (« Publie ») ; Supabase en lecture seule.

---

## 2026-12-20 (Harmonie visuelle : relief, icônes, ginkgo) — Claude (Sonnet 5.5) — branche `harmonie-visuelle`

**Fait**
- Relief : le sol est aplani sous chaque bâtiment (plateformes `setPads`, raccord doux) pour les quatre habitations, la Tanière, la Table et le ginkgo. Mesure dans le jeu : écart de hauteur nul sous chaque emprise (serre : plateforme élargie à 7). Mode peuples seulement.
- Icônes en trop sur tablette large : les trois gros boutons ronds (tout récolter, tout pailler…) sont retirés en mode peuples, où les peuples font ces gestes. Carnet reçoit l’icône livre (Herbier garde la feuille) ; les deux tuiles restent seulement sur écrans larges (> 1040 px).
- Ginkgo : hauteur de 2 (semis) à 9 (adulte à 45 jours), en continu ; avant 0,9 à 7. Il est petit au début par construction, il grandit.
- Aplat de sol des habitations : teinte plus chaude en mode peuples.
- Vérifié sur 4 formats (tablette portrait 820×1180 et paysage 1180×820, téléphone 390×844, ordinateur 1440×900) : pas d’erreur de console.

**À décider avec Yali** : lesquelles des icônes étaient « en trop » sur sa tablette (hypothèse : les trois ronds de droite) ; les accessoires non Tripo (puits, tonneau, panneau, abreuvoir) jurent avec les bâtiments : à régénérer avec Tripo pour finir l’harmonie ; le sol fissuré très clair.

**Non vérifié** : tablette réelle, rendu de nuit et par saison (le ginkgo garde ses couleurs d’automne), position de la fumée de cheminée.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali (« Publie »).

---

## 2026-12-19 (Ginkgo Tripo, semé par Zuri) — Claude (Sonnet 5.5) — branche `ginkgo-tripo`

**Fait**
- Le ginkgo fondateur utilise le modèle Tripo de Yali (`src/bat/ginkgo.glb`, 0,9 Mo, issu de `Ginkgo.glb` 20 Mo) à la place de l’arbre codé (gardé comme repli pendant le chargement). Taille continue selon l’âge : 0,9 à 7 de haut, adulte à 45 jours (`ginkgoGrow` dans le moteur).
- Semis : en mode peuples, « Semer le noyau de ginkgo » (tâche, quête Guildéon) envoie Zuri jusqu’à l’emplacement (`V.errand` accepte maintenant des points libres) ; le noyau est planté à son arrivée.
- Équilibrage, à la demande de Yali (gagner des ginkgos plus vite) : stades à 5 / 18 / 45 jours (avant 8 / 30 / 70) ; production par jour 0 / 1 / 2 / 3,5 (avant 0 / 0,5 / 1,5 / 3). Plafond de stock inchangé (3 jours).

**À décider avec Yali** : les chiffres d’équilibrage ; la récolte reste un clic du joueur (pas encore les Gardiens du Noyau) ; le modèle garde ses couleurs d’automne et son socle toute l’année.

**Non vérifié** : rendu de jour, téléphone réel, trajet de Zuri jusqu’au ginkgo (ligne droite, loin de sa grange).

**Push / publication / Supabase** : poussé sur main après l’accord de Yali (« publi »).

---

## 2026-12-19 (Harmonisation des habitations) — Claude (Sonnet 5.5) — branche `habitations-harmonie`

**Fait**
- Emprise commune : serre des Gardiens, grange des Semeurs et maison des Mycéliens font 8 de large (avant 7, 5 et 9,5) ; l’arbre des Veilleurs 10 (avant 11). Tanière (8) et Table (12) inchangées. Largeurs centralisées dans `BATD` (view3d.js).
- Étiquettes : posées 1,1 unité au-dessus du toit, hauteur lue sur le modèle chargé (avant : hauteurs écrites à la main, deux étiquettes tombaient dans le bâtiment) ; texte réduit automatiquement s’il est long.
- Noms de bâtiments (provisoires, à valider par Yali) : La Serre des Gardiens, La Grange des Semeurs, La Maison des Mycéliens, L’Arbre des Veilleurs (`TRADS.refuge`).
- Écran au clic : un seul modèle `openHab` pour les quatre habitations (titre, peuple et citation, résident avec portrait quand il existe, mission, membres, état, boutons d’action), même style que la Tanière et la Table. En mode peuples, la serre et la maison ouvrent cet écran (boutons « Entrer dans la serre » et « Le cellier et les peuples ») ; la grange ouvre aussi cet écran au lieu de l’ancien atelier.
- Hors peuples : inchangé.

**À décider avec Yali** : noms de bâtiments ; la serre passe par un écran de plus avant la nursery ; les Gardiens n’ont pas encore de personnage résident (pas de portrait).

**Non vérifié** : rendu de jour, téléphone réel, chevauchements avec les arbres de bordure autour de la grange agrandie, position de la fumée de cheminée de la maison des Mycéliens.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali (« publie »).

---

## 2026-12-19 (Cuisiner et transformer à la Table d’Abondance) — Claude (Sonnet 5.5) — branche `taverne-cuisine`

**Fait**
- La Table d’Abondance devient le lieu de cuisine et de transformation en mode peuples : fiche avec « Cuisiner un repas » (garde-manger et cuisine existants), « Transformer la récolte » (confiture, sirop, pickles, dessert, tisane : système existant de l’atelier), « Récupérer les préparations prêtes » et compteurs (en cours, prêtes, cellier).
- Moteur : `hasAtelier(s)` = atelier acheté **ou** mode peuples. Les préparations, le fromage, l’installation du séchoir, les bocaux (boutique et carte) n’exigent plus l’achat de l’atelier (45 ginkgos) en mode peuples. Hors peuples : inchangé. Tests ajoutés.
- Citation complète « Quatre peuples, une terre, une même table. ».

**À décider avec Yali** : l’achat de l’atelier est contourné en mode peuples (équilibrage) ; la quête « Construis ton atelier » des Semeurs (`atelier1`) reste telle quelle et peut devenir sans objet.

**Reste à faire** : cuisiner avec des champignons depuis la Table (déjà présent dans la cuisine), énergie, amitiés, fêtes, recettes à débloquer.

**Non vérifié** : rendu de jour, téléphone, quête `atelier1`, équilibrage.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali (règle d’atelier conservée) ; Supabase non touché.

---

## 2026-12-19 (La Table d’Abondance, taverne) — Claude (Sonnet 5.5) — branche `taverne`

**Fait (mode peuples)**
- Nouveau bâtiment neutre : `src/bat/taverne.glb` (« La Taverne des Quatre Peuples », 16,9 Mo → 1,0 Mo), `batLoad('taverne', …, 12)`, placé au nord du jardin, symétrique de la Tanière : `[0, -HH - 18]`. Étiquette « La Table d’Abondance » (nom proposé par Yali, à confirmer).
- Clic : `openTable()` (citation, rôle) avec trois accès : cuisine (garde-manger et recettes existants), missions des peuples, Tanière du Savoir.
- `build.py` : placeholder `TAVERNE`.

**Reste à faire** (rôles décrits par Yali, pas encore codés) : se restaurer et récupérer de l’énergie, amitiés avec les personnages, quêtes par échanges, fêtes saisonnières, recettes débloquées par les plantes découvertes.

**Non vérifié** : rendu de jour, téléphone, orientation de la façade (elle semble tournée vers le jardin), distance aux pâtures au nord, emplacement si le terrain est agrandi.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (Laboratoire et récompense de savoir) — Claude (Sonnet 5.5) — branche `taniere-labo`

**Fait**
- **Laboratoire d’expérimentation** dans la Tanière : on choisit deux plantes, `G.laboRecord` applique les mêmes règles que `synergy` (azote, mellifères, répulsives, couvre-sol, fauche, tuteur, arbres voisins) et inscrit les associations bénéfiques dans le grand livre (mêmes textes que le jardin, donc pas de doublons).
- **Récompense de savoir** : paliers d’associations dans le grand livre (`LIVRE_PALIERS` : 5 → 2 ginkgos, 15 → 3, 30 → 5, 60 → 8, 100 → 12), récupérables une fois (`s.livreRw`), bouton dans le grand livre. Tests ajoutés.
- Correctif : une entrée du livre écrite au jour 0 pouvait être inscrite deux fois (test `!L[...]`) ; remplacé par `in`.
- Correctif d’affichage de la bibliothèque des guildes (liste écrasée en colonnes étroites, déjà publiée) : liste simple.

**À décider avec Yali** : les montants des paliers (équilibrage), et si le savoir doit remplacer l’XP comme progression (non fait).

**Non vérifié** : rendu de jour, téléphone, équilibrage réel.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (Liens JF Lab et communauté dans la Tanière) — Claude (Sonnet 5.5) — branche `taniere-jflab`

**Fait**
- Bloc « Rejoindre la vraie vie » dans la Tanière : liens directs (nouvel onglet) vers le JF Lab (`https://www.jflab.earth`), l’espace Communauté du Noyau (`https://board.jflab.earth/community`) et le catalogue de plantes (`https://www.jflab.earth/catalogue-plantes/`). Lien vers le catalogue aussi dans la Plantothèque.

**À vérifier par Yali** : que ces trois adresses sont les bonnes (la communauté vient de sa note du 17/12 : board.jflab.earth/community), et le texte d’accroche.

**Non vérifié** : ouverture réelle des liens depuis un téléphone ; aucun lien d’inscription direct (la page d’accueil du JF Lab sert d’entrée).

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (Plantothèque dans la Tanière) — Claude (Sonnet 5.5) — branche `taniere-plantotheque`

**Fait**
- Rubrique « Plantothèque » dans la Tanière du Savoir : toutes les cartes de plantes du jeu (696, hors plantes retirées) avec `cardHtml`, recherche par nom ou nom latin, filtre par strate, « Voir plus » par 24. Mention « Dans ta réserve » ou « Apprise » sous les cartes concernées. État `PTQ` en mémoire, rien dans la sauvegarde.

**Reste à faire** : fiche détaillée au clic sur une carte, lien vers la fiche JF Lab, lien avec Seed Keepers (à préciser avec Yali).

**Non vérifié** : rendu de jour, téléphone, fluidité sur appareil modeste (24 cartes à la fois), retour en haut de liste après « Voir plus ».

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (Contenu de la Tanière du Savoir) — Claude (Sonnet 5.5) — branche `taniere-contenu`

**Fait (mode peuples)**
- `openRefuge('savoir')` ouvre `openTaniere()` : compteurs (associations du grand livre, espèces animales, guildes) et six rubriques.
- **Grand livre du vivant** : `G.livreUpdate(s)` (engine) inscrit une fois chaque association bénéfique observée (`synergy`), clé = texte, valeur = jour, plafond 400 ; stocké dans `s.livre`. Test ajouté. Mis à jour à l’ouverture de la Tanière.
- **Bibliothèque des guildes** (règles réelles : 4 strates, 5 espèces, azote, mellifères, répulsifs, couvre-sol, fauche, arbres voisins). **Archives du Noyau** : textes `TRIBE_INTRO` et `TRADS` existants, aucun texte nouveau inventé. **Transmission** : missions des peuples et savoir du jour. **Encyclopédie** = album, **Arbre des connaissances** = compétences.

**Reste à faire** : laboratoire d’expérimentation (interactions entre espèces), récompense de savoir (ginkgos ou compétences) selon le nombre d’associations, textes d’archives plus riches (histoire du Noyau) à valider avec Yali, plantes dans l’encyclopédie.

**Non vérifié** : rendu de jour, téléphone, équilibrage, entrées du livre avec de vraies plantations (test sans plantes).

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (La Tanière du Savoir) — Claude (Sonnet 5.5) — branche `peuples-actions3`

**Fait (mode peuples seulement)**
- Nouveau bâtiment neutre : `src/bat/taniere_savoir.glb` (noyau géant, 5,5 Mo → 0,9 Mo), chargé par `batLoad('tan', …, 8)` (~8 de large, ~11,6 de haut), placé au sud du jardin, à égale distance des refuges : `[0, HH + 12]`. Étiquette « La Tanière du Savoir ».
- Clic : `openRefuge('savoir')` ouvre une fiche (citation, rôle) avec trois accès aux fonctions déjà présentes : album (encyclopédie du vivant), compétences (arbre des connaissances), savoir du jour.
- `build.py` : placeholder `TANIERE_SAVOIR`.

**Reste à faire** : bibliothèque des guildes, archives du Noyau, laboratoire, missions pédagogiques ; grand livre du vivant ; progression par le savoir (touche à l’équilibrage, à décider avec Yali).

**Non vérifié** : orientation de la façade, rendu de jour, téléphone, ouverture de la fiche au clic réel, emplacement si le terrain est agrandi.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (Observation par Yuna) — Claude (Sonnet 5.5) — branche `peuples-actions3`

**Fait (mode peuples seulement)**
- `V.errand('veilleurs', …, 'watch')` : Yuna (Veilleurs) quitte l’arbre, court jusqu’à la cellule, joue « wait », puis rentre. `yunaTick` utilise `errandStep`.
- `ui.js` : `yunaGo(i, fn)`. Remplir la mangeoire, poser le piège photo et le relever sont faits par Yuna ; l’effet (et l’écran des visiteurs du piège) s’applique à la fin de sa course. Sans Yuna disponible ou sans cellule, l’ancienne scène s’affiche.

**Reste à faire** : Yali valide le geste « wait » ; les autres actions d’observation (photo, affût, ronde) ne sont pas déléguées.

**Non vérifié** : piège photo sur un vrai arbre (test sans arbre, repli sur l’ancienne scène) ; rendu de jour ; téléphone ; trajet en ligne droite sans évitement.

**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

---

## 2026-12-19 (Paillage et compost par les Mycéliens) — Claude (Sonnet 5.5) — branche `peuples-actions2`

**Fait (mode peuples seulement)**
- La course d’un peuple est généralisée (`errandStep`, `V.errand`) : Zuri (Semeurs) pour planter, **Indira (Mycéliens) pour pailler et composter**. Elle court à la parcelle, joue « dig », rentre. Jusqu’à 6 parcelles du même geste en une course ; l’effet s’applique à la fin de la course.
- `ui.js` : tâches confiées (`DT`) qui remplacent la marche du jardinier pour `mulch` et `compost` ; prises en compte dans l’occupation du jardinier, les cellules déjà prévues et `flushTasks`. Repli sur l’ancien jardinier si Indira n’est pas disponible.
- Récolter, arroser, tailler, soigner : restent faits par le jardinier, qui est le personnage de Yali, des Gardiens du Noyau.

**Pas fait** : « observer » (Veilleurs) — ce sont des mini-activités (piège photo, mangeoire…) sans parcelle ni course, à voir avec Yali ; trajets qui évitent les obstacles.
**Vérifié** : syntaxe, build, tests moteur ; simulation Chrome d’un paillage : Indira court vers la parcelle.
**Non vérifié** : geste de jour, effet final (paillage consommé) de bout en bout, mobile.
**Push / publication / Supabase** : poussé sur main après l’accord de Yali ; Supabase non touché.

## 2026-12-19 (Prototype : chaque action appelle son peuple) — Claude (Sonnet 5.5) — branche `peuples-actions`

**Idée de Yali** : chaque action est faite par le peuple concerné — planter une guilde : Semeurs ; pailler : Mycéliens ; observer le vivant : Veilleurs ; récolter noyaux et fruits : Gardiens du Noyau. Choix confirmés : observer = Veilleurs ; le personnage se déplace et fait le geste ; on commence par un prototype avec Zuri sur la plantation.

**Fait (prototype, mode peuples seulement)**
- `view3d.js` : `V.errand(peuple, cellules, geste)` ; Zuri quitte l’atelier en courant, va à la parcelle (animation « plantes un arbre »), puis rentre. Durée estimée renvoyée.
- `ui.js` (`pqTick`) : en mode peuples, la plantation en file est confiée à Zuri ; l’effet (plante posée) arrive à la fin de la course (au moins la durée habituelle). Si Zuri n’est pas disponible, l’ancien jardinier prend le relais.

**À faire** : pailler (Indira), observer (Yuna), récolter (Gardiens, rig de Yali) ; trajet qui contourne les obstacles ; geste « dig » si besoin ; plusieurs parcelles d’un coup ; vérifier de jour et sur téléphone.
**Vérifié** : syntaxe, build, tests moteur ; simulation Chrome : la file de plantation déclenche la course, Zuri court puis joue « plantes un arbre ».
**Non vérifié** : rendu visuel de la course, plantation réelle de bout en bout (pas de guilde posée dans mon test), mobile.
**Push / publication** : poussé sur main après l’accord de Yali (« publie »). Supabase : aucun.
## 2026-12-19 (Arbre des Veilleurs et maison des Mycéliens) — Claude (Sonnet 5.5) — branche `batiments-2`

**Fait**
- « L’arbre refuge aux trois nids dorés » (Tripo, 24 600 triangles) remplace l’arbre-refuge des Veilleurs : `src/bat/arbre_veilleurs.glb` (1,2 Mo), ~11 unités de large.
- « Maison troglodyte aux cheminées champignon » (22 700 triangles) remplace la maison des Mycéliens : `src/bat/maison_myceliens.glb` (0,9 Mo), ~9,5 unités de large.
- Même chargeur `batLoad` que la maison des Semeurs et la serre ; anciens visuels affichés pendant le chargement et hors mode peuples. Clics, noms et positions inchangés.
- Yuna ne se tient plus sur l’ancienne plateforme (le nouvel arbre n’a pas la même) : elle est au pied de l’arbre, côté jardin.

**À faire / à régler** : fumée de cheminée de la maison (position de l’ancienne) ; Yuna sur la plateforme d’observation du nouvel arbre (en haut à droite, avec la longue-vue) ; Indira peut-être trop proche de la nouvelle maison ; vérifier de jour et sur téléphone.
**Vérifié** : syntaxe, build, tests moteur, rendu Chrome (de nuit).
**Push / publication** : poussé sur main après l’accord de Yali (« publi »). Supabase : aucun.

## 2026-12-19 (Serre des Gardiens du Noyau) — Claude (Sonnet 5.5) — branche `maison-gardiens`

**Fait**
- `Serre gardien noyau.glb` (Tripo, 24 000 triangles) remplace la grande serre en mode peuples (refuge des Gardiens du Noyau) : `src/bat/serre_gardiens.glb` (1 Mo, texture 1024), embarquée via `build.py`, ~7 unités de large.
- Chargeur commun `batLoad` dans `view3d.js` (la maison des Semeurs l’utilise aussi). L’ancienne serre reste affichée pendant le chargement et en mode hors peuples. Zone de clic et position inchangées.

**À faire** : autres peuples ; vérifier sur téléphone, de jour.
**Vérifié** : syntaxe, build, tests moteur, rendu Chrome (de nuit, deux angles).
**Push / publication** : poussé sur main après l’accord de Yali (« oui »). Supabase : aucun.

## 2026-12-19 (Maison des Semeurs) — Claude (Sonnet 5.5) — branche `maison-semeurs`

**Fait**
- La grange-atelier des Semeurs (`Maison Semeurs.glb`, générée par Yali avec Tripo, 21 600 triangles) remplace l’ancien atelier en mode peuples (refuge des Semeurs). Fichier allégé à 0,9 Mo (`src/bat/maison_semeurs.glb`, texture 1024, sans normal map), embarqué en gzip via `build.py`, mise à l’échelle ~5 unités de large, posée au sol. L’ancien atelier reste affiché le temps du chargement et en mode hors peuples.
- Zone de clic, nom et position inchangés.

**À faire** : orientation de la façade à ajuster si besoin ; même remplacement pour les autres peuples ; vérifier sur téléphone.
**Vérifié** : syntaxe, build, tests moteur, rendu Chrome sous deux angles.
**Push / publication** : poussé sur main après l’accord de Yali (« Tu peux publier »). Supabase : aucun.

## 2026-12-19 (Yuna, l’observatrice des oiseaux) — Claude (Sonnet 5.5) — branche `yuna-veilleuse`

**Fait**
- Yuna (Veilleurs 1) intégrée sur le modèle de Zuri : `src/chars/yuna.glb` (3 Mo), `build.py`, `engine.js` (YUNA), `ui.js` (openYuna), `view3d.js` (chargement, animation, portrait, clic, placement près de l’arbre-refuge des Veilleurs).
- Rig Mixamo fait par Yali sur Tripo ; les 8 animations de Zuri (idle, walk, run, turn, dig, wave_goodbye_02, wait, plantes un arbre) copiées sur son squelette par nom d’os, hanche mise à l’échelle (×0,966).

**Provisoire** : texte et conseil de Yuna rédigés par Claude, à valider par Yali.

**Vérifié** : syntaxe JS, build, tests moteur (« Tous les tests passent »), Chrome 390×844 sans erreur, fiche Yuna avec portrait.
**Non vérifié** : Yuna visible dans la scène de jour, en mouvement, sur téléphone ; poids du jeu (~39 Mo).
**Push / publication** : poussé sur main après l’accord explicite de Yali (« publie-la sur main ») ; vérification GitHub Pages non faite. Supabase : aucun.

## 2026-12-18 (Zuri, la bâtisseuse de forêts nourricières) — Claude (Sonnet 5.5) — branche `zuri-semeuse`
- **Fait** : Zuri (peuple des Semeurs) ajoutée comme Indira : personnage Tripo animé (squelette Mixamo), posé près de l'atelier des Semeurs, cliquable (fiche avec portrait, rôle, conseil). `src/chars/zuri.glb` (4,1 Mo : textures 1K, 8 animations utiles : idle, walk, run, turn, dig, wave_goodbye_02, wait, « plantes un arbre »). Fichiers touchés : `src/engine.js` (`ZURI`), `src/ui.js` (`openZuri`), `src/view3d.js` (chargement, animation, portrait, placement `deco.zuri`, clic), `src/build.py` (`__ZURI_GLB__`). Le jeu passe de ~29,6 à ~35 Mo.
- **Provisoire** : nom, titre « La bâtisseuse de forêts nourricières », texte et conseil rédigés par Claude, à valider ou corriger par Yali (le prénom « Tanguy » de la liste `TRADS.semeurs` n'a pas été modifié).
- **À faire** : animation « plantes un arbre » liée au vrai geste de plantation ; autres membres des Semeurs ; bow et agree absents de ce modèle.
- **Vérifié** : build sans erreur, tests moteur « Tous les tests passent », chargement dans Chrome 390×844 sans erreur console, portrait et fiche de Zuri affichés.
- **Non vérifié** : Zuri vue dans la scène (test de nuit, caméra ailleurs), fluidité sur vrai téléphone.
- **Push / publication** : poussé sur main après l’accord de Yali (« Tu peux publier »). Supabase : aucun.


## 2026-12-17 (succession écologique)
- Branche `succession-ecologique` (non publiée). Nouvelles parties : terre nue au départ (`ggAll`), plus d'herbe haute ni de faux dans le parcours. `succession(s)` (0 à 1) monte avec les plantations : le sol verdit, l'herbe autour et les arbres épars reviennent progressivement.
- Petite source (décor « La source », touchable) : réserve d'eau de départ plus faible (150/300), débit quotidien 10 → 60 L et réserve max 300 → 600 selon la succession.
- Chaîne de quêtes : colis, guilde, 2 plants, nursery, semis, etc. Cueillette sauvage et champignons n'apparaissent plus que quand la succession est assez avancée (≥ 0,3 puis ≥ 0,55). Glanage de noyaux/graines dans la nature : pas encore codé (prévu après succession).
- Le « jardinier » devient « le gardien / le semeur / le mycélien / le veilleur » selon la communauté (fonction `yt`). Chaque communauté a 4 membres nommés (provisoires), affichés dans « Les communautés ».
- Tests moteur OK, audit 60,7 fps, aucune erreur. Forêt lointaine et pelouses nord inchangées.

## 2026-12-17 (choix de communauté)
- Branche `choix-communaute` (non publiée). Yali n'est plus le héros : après la cinématique, écran « Choisis ton chemin » (prénom libre + 4 communautés : Gardiens, Semeurs, Mycéliens, Veilleurs). Guildéon guide. Le choix donne la tradition niveau 1 et un cadeau de départ (compost / godets / paillage / ginkgos) ; les autres communautés se rencontrent en jouant.
- Le colis et l'oiseau n'arrivent qu'après le choix. Si on quitte avant de choisir, l'écran revient au rechargement. Le tutoriel reste commun aux quatre.
- Moteur : `chooseCommunity`, `TRAD_GIFT`, `s.chosen`, `s.chosenTrad`. Textes « Yali » remplacés par le prénom du joueur. Tableau 3 de l'intro rendu neutre.
- Maison des Mycéliens au coin sud-ouest, séparée de la serre des Gardiens (ouest). Tests moteur OK, audit 59,7 fps, aucune erreur.
- À faire : dédier un début propre à chaque communauté (plus tard), refaire les modèles avec Tripo.

## 2026-12-17 (retours du premier test)
- Branche `retours-test-1` (non publiée). Intro : ligne « Séquence animée » (action vidéo, pour plus tard) au-dessus, puis titre et texte lu par le joueur ; tableau 4 a maintenant un texte.
- Parties de Yali : champs, grange et tracteur retirés ; Semeurs (atelier) au coin nord-est, Veilleurs (arbre) au coin sud-est, Mycéliens (maison) et Gardiens (serre) à l'ouest. Oiseau plus gros avec une lettre, vol plus lent, caméra qui le suit jusqu'au perchoir.
- Germination : les 3 premiers semis de Yali lèvent en 1 minute réelle (`rt` dans `sems`) pour ne plus bloquer la chaîne au chapitre 3 ; anciennes parties inchangées.
- À faire (avec Tripo) : refaire nursery, atelier, maison enterrée des Mycéliens, arbre des Veilleurs ; refaire la carte. Audit 51 fps (rendu logiciel), aucune erreur.

## 2026-12-17 (lot 5)
- Branche `refonte-seed-keepers` : début guidé de Yali. Chaîne de quêtes des nouvelles parties : colis d'abord (plant1), puis faux, guilde, 2 premiers plants, nursery des Gardiens, premier semis avec le Semeur. Textes propres à Yali (`GQY` dans engine.js), sans « famille » ; ancien tutoriel inchangé pour les anciennes parties.
- Le premier semis fait rencontrer le Semeur (`learnTrad('semeurs')`). Les autres rencontres (Mycéliens, Veilleurs) restent à faire.
- Tests moteur (7 nouveaux) OK ; navigateur mobile : colis ouvert → quête suivante, 3 graines, aucune erreur ; audit 60 fps, aucune erreur. Non testé sur vrai téléphone.

## 2026-12-17 (lot 4)
- Branche `refonte-seed-keepers` : cinématique d'ouverture de la Révolution du Noyau pour les nouvelles parties de Yali (4 tableaux illustrés provisoirement en SVG, textes poétiques, Passer/Suite), puis arrivée réelle de l'oiseau messager dans le jardin et 5e temps jouable (Guildéon : « Un paquet de graines ! … Ouvre-le »), bouton « Ouvrir le colis ».
- Le colis n'est créé qu'une fois l'intro terminée ou passée (`S.prog.seen.intro`). Passer ou « Revoir l'histoire » ne crée aucun booster en plus.
- Anciennes parties : intro inchangée. Tests moteur OK, audit mobile OK (60 fps, aucune erreur). Illustrations à remplacer par celles de Yali.

## 2026-12-17 (lot 3) — Claude (Sonnet 5.5) — branche `refonte-seed-keepers`
- **Fait (lot 3)** : livraison des boosters par l'oiseau messager, nouvelles parties seulement. Moteur : `s.parcel` (id, jour, expéditeur, message), `parcelArrive` (dépose un colis quand le booster est prêt, un seul à la fois), `parcelOpen` (ouvre une seule fois : un booster, colis retiré ; double clic = rien). Le colis vit dans la sauvegarde : rechargement ou absence ne le perdent pas. Rythme et contenu des boosters inchangés (on réutilise `openBooster`). Interface : fenêtre « Un colis de graines » avec message de la communauté voisine et bouton « Ouvrir le colis » ; le message d'attente dit « colis » au lieu de « booster ». 3D : perchoir et caisse près de la maison, oiseau (modèle existant) qui vole jusqu'au perchoir quand un colis arrive pendant la session et reste posé tant que le colis n'est pas ouvert ; clic sur la caisse = ouverture. 8 tests moteur ajoutés.
- **Reste à faire** : expéditeur réel (qui envoie quoi : non décidé, textes et « Une communauté voisine » provisoires, liste `PARCEL_MSGS`) ; envoi du premier booster par le joueur ; modèle d'oiseau et caisse plus soignés ; l'oiseau ne repart pas à l'ouverture ; vue 2D sans oiseau ni caisse (le colis reste accessible par le bouton booster / la tâche) ; son.
- **Non vérifié** : vrai téléphone ; nuit et pluie (l'oiseau reste visible).
- **Push / publication / Supabase** : branche seulement, rien sur `main`, rien publié, aucune écriture Supabase.

---

## 2026-12-17 (lot 2) — Claude (Sonnet 5.5) — branche `refonte-seed-keepers`
- **Fait (lot 2)** : en vue 3D, une nouvelle partie affiche les quatre refuges avec des visuels provisoires qui réutilisent l'existant : Gardiens = la serre vitrée existante (ouvre la nursery) ; Semeurs = l'atelier existant, visible dès le départ ; Mycéliens = la maison existante, semi-enterrée sous un talus ; Veilleurs = une plateforme et une cabane dans un grand arbre (nouveau, simple). Étiquettes provisoires au-dessus de chaque refuge (`refugeLabel`, sprite de texte), clic sur un refuge = fenêtre `openRefuge` (communauté, tradition, bonheur). Points d'intervention des futurs représentants exposés par `V3D.refugeXZ(k)`. Camille et Léa ne sortent plus dans les nouvelles parties (`famStep`). Pastille de niveau « Yali · niv. N ».
- **Reste à faire** : représentants visibles (aucun personnage dessiné pour eux), déclencheurs des rencontres, vue 2D (la cour 2D n'a pas les refuges), modèle 3D propre de la maison semi-enterrée et du refuge dans l'arbre, réglage de la position des étiquettes. Camille/Léa restent dans les anciennes parties.
- **Non vérifié** : vrai téléphone ; rendu des refuges en hiver et de nuit ; chevauchement avec de grands jardins.
- **Push / publication / Supabase** : branche seulement, rien sur `main`, rien de publié, aucune écriture Supabase.

---

## 2026-12-17 (suite) — Claude (Sonnet 5.5) — branche `refonte-seed-keepers`
- **Fait (lot 1 de la refonte, Notion « Refonte Seed Keepers »)** : nouvelle partie = Yali (héros fixe, plus de création de jardinier) ; la famille Camille/Léa est remplacée, pour les nouvelles parties seulement, par les quatre communautés (Gardiens du Noyau, Semeurs, Mycéliens, Veilleurs du Vivant, 1000 kcal chacune : 4000 kcal au total, équilibre de cuisine inchangé via `famCount`) ; état `yali`, `trad` (4 traditions, Gardiens acquis, les autres à découvrir via `learnTrad`), `met` ; fenêtre « Les communautés » avec les quatre traditions et leurs refuges ; titre de Yali selon ses traditions. Sauvegarde et reprise vérifiées (moteur + navigateur). Anciennes parties : rien n'est converti, elles gardent la famille. 8 tests moteur ajoutés.
- **Reste à faire** : lot 2 (refuges et Yali en 3D, personnages Camille/Léa encore présents en 3D), lot 3 (oiseau et colis), lot 4 (cinématique en 5 tableaux, remplace l'intro actuelle), lot 5 (début guidé). Textes « famille » restants dans l'aide, les infobulles et les quêtes (tranche alimentation). Rencontres des Semeurs, Mycéliens et Veilleurs : `learnTrad` existe mais aucun déclencheur encore.
- **Non vérifié** : test sur vrai téléphone ; visuels provisoires non faits.
- **Push / publication / Supabase** : aucun push sur `main`, aucune publication, aucune écriture Supabase.

---

## 2026-12-17 — Claude (Sonnet 5.5) — branche `main`
- **Fait** : v215 (narration « Seed Revolution » : intro, 6 chapitres de quêtes, fil de la révolution, titre) et v216 (nursery : cartes = graines et noyaux, godets en boutique, germination 1 à 3 jours, graines ramassées en forêt, premier sachet avec 2 jeunes plants). Ajout d'`AGENTS.md` et de ce journal. Version publiée : v216 (commit `37dc77c`).
- **Reste à faire / idées** : vérifier de bout en bout sur téléphone la plantation des semis et les quêtes `plant3`, `paille1`, `wild1` ; repousse de l'herbe sur les blocs tondus laissés vides ; saule et bouleau comme vraies plantes ; texte de l'ancienne quête « Plante depuis la serre » à adapter au mode nursery ; vérification du nom « Seed Revolution » (INPI, domaines, réseaux).
- **Non vérifié** : test réel sur appareil mobile ; connexion Supabase de bout en bout depuis cet environnement (réseau bloqué).
- **Push / publication / Supabase** : `main` poussé et version v216 publiée sur accord de Yali. Aucune écriture Supabase.


## 2026-12-17 (peuples) — 4 peuples, 4 membres chacun
- Vocabulaire aligné sur Notion : « les quatre peuples » (Gardiens du Noyau, Semeurs, Mycéliens, Veilleurs du Vivant) réunis dans « la Communauté du Noyau ».
- 4 membres par peuple (noms provisoires, à remplacer par les personnages des planches V3 Notion) ; tests mis à jour.

## 2026-12-17 (premier personnage 3D : le Gardien de Yali)
- Personnage Tripo texturé (GLB riggé Mixamo, 65 os) + 8 animations (idle, walk, run, dig, bow, turn, wave, agree) préparé par `tools/prep_glb.py` (texture 1K JPEG en data-URI, 2,5 Mo) → `src/chars/gardien_yali.glb`.
- `src/lib/GLTFLoader.r128.js` (three r128) intégré à la page ; le personnage est chargé à la demande, **uniquement dans les parties « Yali » après le choix du peuple** (`yaliSwap` dans view3d.js). Les anciennes parties gardent l'ancien jardinier.
- Animation choisie selon la vitesse (idle / walk / run) et `dig` quand le jardinier agit (planter, arroser, soigner…). Déplacement horizontal du bassin retiré (animations en place).
- À faire : 15 autres personnages (autres peuples / membres), chargement par peuple, animations propres à chaque geste (arroser, récolter), portrait du jardinier.

## 2026-12-18 — Retours de test (branche retours-test-2)
- Gardien : ne court plus que sur les très longs trajets (seuil 2,4), pauses de 4 à 13 s en parties Yali (animation idle visible).
- Parties Yali : plus de renard/visiteurs sauvages tant que la vie n'est pas revenue (succession < .55) → mission « Affût / photographier » retirée ; tâches pelouse/fleurs masquées avant .3.
- Forêt du fond et pelouses du nord poussent avec la succession ; glanage (sauv/champ) dès .5.
- Puits cliquable (modale « Le puits », c'est là qu'on arrose) ; texte de la source corrigé (elle alimente le puits).
- Portail/bouton « Forêt » masqués en parties Yali (remplaçant à décider avec Yali).
- Même branche, 2e série : puits abandonné à réhabiliter (tâche, 1 jour ; la source ne remplit le puits qu'ensuite), 36 déchets plastique à ramasser puis recycler en godets (2 déchets = 1 godet), sol craquelé (calque qui s'efface avec la succession), trognes : aucune au départ, on sème un noyau à partir de succession .3, 10 jours de pousse avant taille.

## 2026-12-18 — Ginkgo, Comptoir, fiche personnage (branche inventaire-histoire)
- Colis de départ : +4 ginkgos et un noyau fondateur ; objectif « Sème le ginkgo fondateur » juste après l'ouverture du colis (chapitre II).
- Arbre ginkgo : 4 stades (8 / 30 / 70 jours), production par jour selon le stade et la succession, réserve plafonnée à 3 jours, récolte en touchant l'arbre ou via la tâche ; doré en automne.
- Boutique → « Comptoir de la Communauté » (parties Yali) : rayons par peuple (Gardiens, Semeurs, Mycéliens, Veilleurs) + Taverne.
- Fiche personnage (parties Yali) : identité, peuple, rôle, traditions, compétences. Inventaire détaillé : projet Adobe JF, claude/inventaire_coherence_histoire_jardin_vivant_v0.md.

## v225 (branche retours-test-4) : retours de test sur capture
- Paysage (iPhone 844×390) : bandeau du haut contraint (date 44 % de la largeur, ressources à droite en retour à la ligne) pour éviter le chevauchement des icônes.
- Tonte : pour les parties Yali, l'herbe se fauche dès 10 % de hauteur (paillage proportionnel à la hauteur, minimum 1) ; la tâche « Tondre » n'est plus masquée avant la succession .3 ; les deux zones enherbées se touchent pour être fauchées.
- Fiche du personnage : portrait rendu depuis le vrai modèle du Gardien (icône d'action masquée pendant le rendu), fiche simplifiée en pastilles (peuple, traditions ✔/○, savoir-faire), actions du jardinier repliées.
- Pergola : échelle ×2,1 pour atteindre la hauteur de la serre.
- Arrondi de l'XP dans la fiche (déjà sur main, non publié).

## v226 (branche indira) : Indira, la sage des sols (Mycéliens)
- Nouveau personnage Tripo « Dame champignon » (fourni par Yali, sans squelette) : squelette et animations du Gardien transférés (squelette adapté à ses proportions, poids de peau par segments d'os, texture réduite à 1024 px) → `src/chars/indira.glb` (3,8 Mo), embarqué en base64 (placeholder `__INDIRA_GLB__`), chargé à la demande.
- Parties Yali : Indira se tient près de la maison (refuge des Mycéliens), repos + salut périodique, se tourne vers le jardinier ; toucher → fiche (portrait rendu depuis le modèle, rôle, conseil). Premier membre des Mycéliens (remplace le nom provisoire « Ysée »).

## v227 (branche tribus) : les missions présentent les peuples
- Chaque mission est rattachée à un peuple (Gardiens : colis, ginkgo, serre, semis ; Semeurs : guildes, plantations, boutures ; Mycéliens : paillage, sol, champignons, conserves ; Veilleurs : faune, photos, album, affût).
- La première fois qu'une mission d'un peuple apparaît (parties Yali, hors tutoriel et sans fenêtre ouverte), une fiche explique le peuple : rôle, spécificité, membres, refuge, conseil (mycélium et mycorhizes pour les Mycéliens, etc.). Une pastille du peuple s'affiche sur chaque mission dans Guildéon et rouvre la fiche.
- (fusion avec Zuri) Indira et Zuri sont embarquées en gzip+base64 et décompressées au chargement (page 35 → 31 Mo, sous la limite de publication de 32 Mio).

## v228 — Le frigo de la nursery (stratification) et durées de levée (branche frigo-stratification)
- Levée en minutes réelles : herbacées 2 min, arbustes et grimpantes 4 min, arbres et noyaux 8 min ; les 3 premiers semis restent à 1 min ; la compétence des Gardiens retire un quart du temps.
- Frigo de la nursery : les graines et noyaux d'arbres et d'arbustes rustiques (`needsStrat`) doivent passer au froid avant d'être semés (6 min arbustes, 10 min arbres et noyaux ; la toute première mise au frigo dure 1 min). 4 places, +2 par agrandissement de la nursery. Les 3 premiers semis restent libres (tutoriel).
- Action « Mettre au frigo » dans la liste des graines, section « Le frigo (stratification) » avec explication, puis « Semer (prête) ». Nouvelle demande de saison des Gardiens : « Mets 2 graines au frigo ».
- Les parties existantes ne sont pas migrées : `s.frigo` se crée à la demande. Les graines déjà possédées passent simplement par le frigo.
- Tests moteur ajoutés. Attention : la page construite pèse ~48 Mio (limite de publication connue : 32 Mio).

## v229 — Une seule partie et sauvegarde visible (branche une-partie-sauvegarde)
- Le menu n'offre plus « Mes jardins » (3 emplacements) mais « Nouvelle partie » (confirmation, remplace la partie ici et dans le compte). Le code des emplacements reste pour ne rien perdre des anciennes sauvegardes.
- Sauvegarde cloud : le minuteur de 20 s n'est plus repoussé à chaque action (il pouvait ne jamais partir), nouvel essai après 30 s en cas d'échec, envoi aussi quand l'onglet passe en arrière-plan.
- Témoin permanent en bas à gauche : « ☁ Sauvegardé à HH:MM », « ⚠ Non sauvegardé en ligne » (touche = ouvrir le compte), « ⚠ Échec de sauvegarde ».
- Connexion obligatoire non imposée : l'adresse games.jflab.earth doit d'abord être autorisée dans Supabase (Redirect URLs).
- Test avec faux serveur : envoi à 20 s, échec simulé détecté, reprise automatique.

## v230 — Plantes enterrées par la place du village (branche fix-plantes-enterrees)
- Bug : l'aplanissement du terrain de la place du village (rayon 21, influence jusqu'à 38 unités) remontait le sol jusque dans la moitié gauche du jardin (1,27 m de hauteur à x = -15) alors que les plantes, feuilles mortes et pierres gardaient leur hauteur d'origine : tout était sous terre.
- Correctif : le « pad » du village ne s'applique plus au-delà du bord gauche du jardin (limite `-HW - 1.5`, fondu de 6 unités). Mesure : hauteur du sol à la plante 0,00 (avant : 1,27).

## v231 — Herbe qui flotte (branche fix-herbe-flottante)
- Bug : les touffes d'herbe et les fleurs des prés étaient posées sur le terrain avant que la place du village ne le remodèle (`setPads`). Une fois le terrain modifié, elles restaient à l'ancienne hauteur et flottaient.
- Correctif : `setPads` repose l'herbe et les fleurs (`scatter()`) dès que le terrain change.

## v233 — Bulles de vie et forêt de Mabu (prototype, branche halos-mabou)
- Une guilde « complète » (tous les emplacements de sa taille remplis de plantes vivantes) crée une bulle de vie bleue autour d'elle ; plus la guilde est grande, plus la bulle est large. La bulle recule quand la santé des plantes baisse et disparaît si une plante meurt.
- Le sol à l'intérieur des bulles reverdit (peinture du terrain).
- La forêt de Mabu apparaît à l'horizon (dôme bleu), avec une jauge « Mabu · N % » alimentée par les guildes vivantes (cible : 24 points de guilde).
- Tests moteur : 7 contrôles ajoutés. Rien n'est publié.

## v234 — Nursery simplifiée, noms plus discrets (branche nursery-simplifiee)
- Nursery : « En train de germer » (avec « Récupérer » / « Tout récupérer ») est maintenant tout en haut, puis « Semer » avec les graines, puis le frigo (replié, ouvert s'il contient des graines) et la récolte de graines sur les plantes (repliée). Textes d'explication raccourcis.
- Les fenêtres gardent leur position de défilement quand on récupère ou sème (avant : retour tout en haut).
- Noms au-dessus des habitations : plus petits (65 %) et translucides.

## v235 — Affichage compact (branche hud-compact)
- Le bloc date/saison/météo est replié par défaut : il ne reste que l'icône, la date et la météo en une ligne ; touche l'icône pour déplier (saison, heure).
- Les annonces (canicule, gel…) deviennent une petite pastille avec le titre ; touche-la pour lire le conseil, × pour la fermer.
- Le témoin « ☁ Connecté / Sauvegardé à… » est masqué ; seul l'avertissement orange (non sauvegardé, échec) reste.
- La jauge Mabu est repositionnée pour ne plus chevaucher le bouton photo en paysage.

## v236 — Bulles de vie vivantes (branche halos-vivants)
- Bulle plus visible : disque bleu plus soutenu et anneau lumineux net sur le contour.
- Sol d'un vert franc à l'intérieur des bulles ; tout le sol du jardin reverdit avec la jauge Mabu (jusqu'à +45 % de vert à 100 %).
- Vie dans les bulles : touffes d'herbe, fleurs de toutes couleurs et poussières lumineuses qui flottent ; leur nombre dépend de la taille de la bulle, elles disparaissent quand la bulle recule.
- Export moteur `slotsOf` (outil de simulation).

## v237 — Cabane dans les arbres (branche habitations-libres)
- Nouvel aménagement « Cabane dans les arbres » : une habitation à poser à la main dans les espaces libres entre les guildes (rayon 2 m, même système que le banc ou le hamac). Débloquée au niveau 6, 40 feuilles en boutique (rubrique Détente et décor).
- Modèle 3D en low-poly : grand tronc, couronne verte, plateforme, petite maison de bois à toit végétal, échelle ; icône dans le menu et dessin en vue 2D.
- Pour l'instant purement décorative et narrative (pas de bonus, ne compte pas dans la jauge Mabu). Pistes : bonus de passage/ambiance, lien avec les peuples, déplacer le village actuel dans la forêt.
