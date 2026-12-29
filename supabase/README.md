# Supabase

Ce fichier est un simple renvoi. Le jeu utilise le projet Supabase de JF Lab (`itqvpmdxmzxubhmtezub`) et n’écrit que dans les tables `jv_saves`, `jv_gardens` et `jv_ftue` (sécurité par ligne activée), plus la fonction `jv_leaderboard`. Les règles complètes (clés, connexion, ce qu’il ne faut jamais toucher, ancien projet en lecture seule) sont au §4 de `AGENTS.md`.

État vérifié en lecture seule le 20 décembre 2026 : les deux tables existent ; les ajouts du mode peuples (grand livre, laboratoire, ginkgo, etc.) sont stockés dans le JSON de `jv_saves.data` : aucune migration n’a été nécessaire. Le jeu n’utilise que la clé publique (publishable), jamais de clé secrète.
