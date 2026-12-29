-- Mesure anonyme des premiers pas (src/ftue.js). Exécuté le 29/12/2026 avec l'accord de Yali : ne pas relancer.
-- Une ligne par étape atteinte : 1 à 7 = étapes, 8 = parcours fini, 9 = « Passer ».
-- Aucun lien avec auth.users ni avec les autres tables. Le jeu peut ajouter des lignes, jamais les lire, les modifier ni les effacer.
-- Limite connue : la clé du jeu est publique, quelqu'un pourrait donc envoyer de fausses lignes.
create table public.jv_ftue (
  run uuid not null,
  step smallint not null check (step between 1 and 9),
  device text not null check (device in ('telephone', 'ordinateur')),
  at timestamptz not null default now(),
  primary key (run, step)
);
alter table public.jv_ftue enable row level security;
revoke all on public.jv_ftue from public, anon, authenticated;
grant insert (run, step, device) on public.jv_ftue to anon;
create policy jv_ftue_insert on public.jv_ftue for insert to anon with check (true);

-- Retour arrière : drop table public.jv_ftue;
