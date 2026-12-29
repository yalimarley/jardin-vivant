-- Lecture du funnel (éditeur SQL de Supabase, lecture seule).
-- perdus = ne sont pas allés plus loin ; dont_passer = parmi eux, ont touché « Passer » à cette étape.
with p as (
  select run, max(step) filter (where step <= 8) as fin, bool_or(step = 9) as passe
  from public.jv_ftue
  group by run
  having min(at) < now() - interval '1 day' -- laisse un jour pour finir
), e(n, etape) as (
  values (1, 'Colis'), (2, 'Guilde'), (3, 'Plantes'), (4, 'Plantation'), (5, 'Bulle de vie'), (6, 'Semis'), (7, 'Ginkgo'), (8, 'Parcours fini')
)
select e.n, e.etape,
  count(p.run) filter (where p.fin >= e.n) as joueurs,
  round(100.0 * count(p.run) filter (where p.fin >= e.n) / nullif(count(p.run), 0), 1) as pct_du_depart,
  case when e.n < 8 then count(p.run) filter (where p.fin = e.n) end as perdus,
  case when e.n < 8 then count(p.run) filter (where p.fin = e.n and p.passe) end as dont_passer
from e left join p on true
group by e.n, e.etape
order by e.n;
