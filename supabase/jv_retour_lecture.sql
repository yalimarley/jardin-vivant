-- Lecture des retours (éditeur SQL de Supabase, lecture seule).
-- joueurs = ceux arrivés depuis assez longtemps pour être comptés ; revenus_ce_jour = venus exactement ce jour-là ; revenus_ensuite = venus ce jour-là ou plus tard (30 jours au plus).
with p as (
  select run, min(at) as debut, array_agg(jour) as jours, max(jour) as dernier
  from public.jv_retour group by run having min(jour) = 0
), r(n) as (values (1), (2), (3), (7), (14), (30))
select r.n as jour, count(p.run) as joueurs,
  count(p.run) filter (where r.n = any (p.jours)) as revenus_ce_jour,
  round(100.0 * count(p.run) filter (where r.n = any (p.jours)) / nullif(count(p.run), 0), 1) as pct_ce_jour,
  round(100.0 * count(p.run) filter (where p.dernier >= r.n) / nullif(count(p.run), 0), 1) as pct_ensuite
from r left join p on p.debut < now() - make_interval(days => r.n + 1)
group by r.n order by r.n;
