-- Spielverlauf (anonym) aus allen Spielwelten: ein Eintrag pro Versuch eines Levels.
-- Schreiben nur über spur_senden (höchstens 30 Versuche à 60 kB pro Aufruf). Lesen nur mit dem Dienst-Schlüssel (Auswertung).
-- Keine Gerätekennung, keine IP, nur eine Zufallsnummer pro Sitzung.
create table if not exists public.spuren (
  id bigserial primary key,
  zeit timestamptz not null default now(),
  sitzung text,
  version text,
  welt text,
  level int,
  name text,
  ergebnis text,
  sterne int,
  max int,
  runden int,
  dauer int,
  hilfe boolean,
  mehrspiel boolean,
  mobil boolean,
  daten jsonb
);
create index if not exists spuren_welt_name on public.spuren (welt, name);
alter table public.spuren enable row level security;
revoke all on public.spuren from anon, authenticated;
revoke all on sequence public.spuren_id_seq from anon, authenticated;

create or replace function public.spur_senden(d jsonb) returns int language plpgsql security definer set search_path to '' as $$
declare x jsonb; n int := 0;
begin
  if jsonb_typeof(d) <> 'array' or jsonb_array_length(d) > 30 then raise exception 'zu viel'; end if;
  for x in select * from jsonb_array_elements(d) loop
    if jsonb_typeof(x) <> 'object' or octet_length(x::text) > 60000 then continue; end if;
    insert into public.spuren (sitzung, version, welt, level, name, ergebnis, sterne, max, runden, dauer, hilfe, mehrspiel, mobil, daten)
    values (left(x->>'sitzung', 16), left(x->>'version', 20), left(x->>'welt', 40),
            case when (x->>'level') ~ '^-?\d{1,6}$' then (x->>'level')::int end, left(x->>'name', 120), left(x->>'ergebnis', 20),
            case when (x->>'sterne') ~ '^\d{1,3}$' then (x->>'sterne')::int end, case when (x->>'max') ~ '^\d{1,3}$' then (x->>'max')::int end,
            case when (x->>'runden') ~ '^-?\d{1,6}$' then (x->>'runden')::int end, case when (x->>'dauer') ~ '^\d{1,7}$' then (x->>'dauer')::int end,
            (x->>'hilfe')::boolean, (x->>'mehrspiel')::boolean, (x->>'mobil')::boolean,
            jsonb_build_object('klicks', x->'klicks', 'fehler', x->'fehler', 'log', x->'log', 'extra', x->'extra'));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.spur_senden(jsonb) from public;
grant execute on function public.spur_senden(jsonb) to anon, authenticated;

-- Übersicht pro Level (für die Auswertung)
create or replace view public.spuren_uebersicht with (security_invoker = true) as
select welt, name, count(*) as versuche,
  count(*) filter (where ergebnis = 'geschafft') as geschafft,
  count(*) filter (where ergebnis in ('neustart', 'levelwechsel', 'verlassen')) as abgebrochen,
  count(*) filter (where ergebnis = 'loesung') as loesung_angeschaut,
  round(avg(sterne::numeric / nullif(max, 0)) filter (where ergebnis = 'geschafft'), 2) as sterne_anteil,
  percentile_cont(0.5) within group (order by runden) as runden_median,
  percentile_cont(0.5) within group (order by dauer) as sekunden_median,
  round(avg(jsonb_array_length(coalesce(daten->'fehler', '[]'::jsonb))), 1) as fehler_schnitt,
  round(avg(coalesce((daten->'klicks'->>'undo')::int, 0)), 1) as zurueck_schnitt,
  max(zeit) as zuletzt
from public.spuren group by welt, name;
revoke all on public.spuren_uebersicht from anon, authenticated;
