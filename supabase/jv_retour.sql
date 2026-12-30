-- Mesure anonyme des retours (src/ftue.js). Exécuté le 30/12/2026 avec l'accord de Yali : ne pas relancer.
-- Une ligne par jour de visite : 0 = premier jour, 1 = lendemain… jusqu'à 30.
-- Aucun lien avec auth.users, jv_ftue ni les autres tables. Le jeu peut ajouter des lignes, jamais les lire, les modifier ni les effacer.
-- Limites connues : la clé du jeu est publique, quelqu'un pourrait envoyer de fausses lignes ; un joueur qui change d'appareil compte deux fois.
create table public.jv_retour (
  run uuid not null,
  jour smallint not null check (jour between 0 and 30),
  device text not null check (device in ('telephone', 'ordinateur')),
  at timestamptz not null default now(),
  primary key (run, jour)
);
alter table public.jv_retour enable row level security;
revoke all on public.jv_retour from public, anon, authenticated;
grant insert (run, jour, device) on public.jv_retour to anon;
create policy jv_retour_insert on public.jv_retour for insert to anon with check (true);

-- Retour arrière : drop table public.jv_retour;
