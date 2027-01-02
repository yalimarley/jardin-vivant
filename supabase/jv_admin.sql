-- Espace administrateur du jeu (admin.html). Exécuté le 02/01/2027 avec l'accord de Yali : ne pas relancer.
-- Une table neuve (qui est administrateur) et une fonction de lecture. Aucune table existante n'est modifiée, aucune clé vers auth.users.
-- La fonction ne renvoie que des totaux : jamais un e-mail, un pseudo ni une partie.
create table public.jv_admins (
  user_id uuid primary key,
  added_at timestamptz not null default now()
);
alter table public.jv_admins enable row level security;
revoke all on public.jv_admins from public, anon, authenticated; -- aucune règle : personne ne la lit ni ne l'écrit depuis le navigateur

create function public.jv_admin_stats() returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r jsonb;
begin
  if uid is null or not exists (select 1 from public.jv_admins a where a.user_id = uid) then
    raise exception 'Réservé à l''administrateur' using errcode = '42501';
  end if;
  with
  f as (select run, max(step) filter (where step <= 8) as fin, bool_or(step = 9) as passe, min(at) as debut, min(device) as device from public.jv_ftue group by run),
  v as (select run, min(at) as debut, array_agg(jour) as jours, max(jour) as dernier from public.jv_retour group by run having min(jour) = 0),
  j as (select d::date as d from generate_series((now() at time zone 'Europe/Paris')::date - 29, (now() at time zone 'Europe/Paris')::date, interval '1 day') d),
  s as (select updated_at, coalesce(data ->> 'arcDone', '') = 'true' as a1, coalesce(data ->> 'act2Done', '') = 'true' as a2,
      data #>> '{monde,bia}' is not null as bia, coalesce(data ->> 'chosenTrad', '') as peuple from public.jv_saves)
  select jsonb_build_object(
    'maintenant', now(),
    'nouveaux', (select count(*) from f), 'finis', (select count(*) from f where fin = 8),
    'telephone', (select count(*) from f where device = 'telephone'),
    'etapes', (select jsonb_agg(jsonb_build_object('n', e.n, 'joueurs', (select count(*) from f where fin >= e.n), 'perdus', (select count(*) from f where fin = e.n and e.n < 8), 'passer', (select count(*) from f where fin = e.n and passe and e.n < 8)) order by e.n) from generate_series(1, 8) e(n)),
    'jours', (select jsonb_agg(jsonb_build_object('d', j.d, 'nouveaux', (select count(*) from f where (debut at time zone 'Europe/Paris')::date = j.d), 'visites', (select count(distinct x.run) from public.jv_retour x where (x.at at time zone 'Europe/Paris')::date = j.d)) order by j.d) from j),
    'retours', (select jsonb_agg(jsonb_build_object('jour', t.n, 'joueurs', (select count(*) from v where debut < now() - make_interval(days => t.n + 1)), 'revenus', (select count(*) from v where debut < now() - make_interval(days => t.n + 1) and t.n = any (jours)), 'ensuite', (select count(*) from v where debut < now() - make_interval(days => t.n + 1) and dernier >= t.n)) order by t.n) from (values (1), (3), (7), (14), (30)) t(n)),
    'comptes', jsonb_build_object('total', (select count(*) from s), 'j1', (select count(*) from s where updated_at > now() - interval '1 day'), 'j7', (select count(*) from s where updated_at > now() - interval '7 days'), 'j30', (select count(*) from s where updated_at > now() - interval '30 days'),
      'acte1', (select count(*) from s where a1), 'acte2', (select count(*) from s where a2), 'bia', (select count(*) from s where bia), 'publics', (select count(*) from public.jv_gardens where is_public)),
    'peuples', (select coalesce(jsonb_object_agg(peuple, n), '{}') from (select peuple, count(*) as n from s where peuple in ('gardiens', 'semeurs', 'myceliens', 'veilleurs') group by peuple) q)
  ) into r;
  return r;
end $$;
revoke all on function public.jv_admin_stats() from public, anon, authenticated;
grant execute on function public.jv_admin_stats() to authenticated;

-- Donner l'accès (adresse à écrire à la main, jamais dans ce fichier : le dépôt est public) :
-- insert into public.jv_admins (user_id) select id from auth.users where email = 'ADRESSE' and email_confirmed_at is not null;

-- Retour arrière : drop function public.jv_admin_stats(); drop table public.jv_admins;
