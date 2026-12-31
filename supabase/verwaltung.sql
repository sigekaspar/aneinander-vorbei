-- Verwaltung der Online-Karten (Archiv, Freigabe, Empfohlen, Meldungen, Admin-Code).
-- Der Code selbst steht NICHT hier, nur sein SHA-256 (in Grossbuchstaben gehasht). Neuen Code setzen:
--   update public.verwaltung_code set code_hash = encode(extensions.digest('NEUER-CODE','sha256'),'hex');
alter table public.karten add column if not exists archiv boolean not null default false;
alter table public.karten add column if not exists freigegeben boolean not null default true;
alter table public.karten add column if not exists empfohlen boolean not null default false;
alter table public.karten add column if not exists meldungen integer not null default 0;

create table if not exists public.einstellungen (schluessel text primary key, wert jsonb not null);
alter table public.einstellungen enable row level security;
drop policy if exists "alle lesen" on public.einstellungen;
create policy "alle lesen" on public.einstellungen for select using (true);
insert into public.einstellungen values ('freigabe', 'false'::jsonb) on conflict do nothing;

create table if not exists public.verwaltung_code (code_hash text primary key);
alter table public.verwaltung_code enable row level security;
revoke all on public.verwaltung_code from anon, authenticated;
insert into public.verwaltung_code values ('9580c2f0bc2b3c789acd781d4018484910609d116a14e51bfd85d2426c59e5ca') on conflict do nothing;

create table if not exists public.meldungen (karte_id uuid references public.karten(id) on delete cascade, schluessel_hash text, grund text, zeit timestamptz default now(), primary key (karte_id, schluessel_hash));
alter table public.meldungen enable row level security;
revoke all on public.meldungen from anon, authenticated;

-- Lesen: Archiv nie, unfreigegebene nur die eigenen
drop policy if exists "alle lesen" on public.karten;
create policy "alle lesen" on public.karten for select using (not archiv and (freigegeben or schluessel_hash = public.mein_schluessel_hash()));

-- Schutz: Besitzer können Verwaltungsfelder nicht selbst setzen
create or replace function public.karten_geaendert() returns trigger language plpgsql set search_path to '' as $$
begin
  if coalesce(current_setting('av.verwaltung', true), '') = '1' then new.geaendert := coalesce(new.geaendert, now()); return new; end if;
  new.geaendert := now(); new.erstellt := old.erstellt; new.schluessel_hash := old.schluessel_hash; new.id := old.id;
  new.archiv := old.archiv; new.empfohlen := old.empfohlen; new.meldungen := old.meldungen;
  if (select wert from public.einstellungen where schluessel = 'freigabe') = 'true'::jsonb and new.inhalt is distinct from old.inhalt then new.freigegeben := false; else new.freigegeben := old.freigegeben; end if;
  return new; end $$;

create or replace function public.karten_neu() returns trigger language plpgsql set search_path to '' as $$
begin
  if coalesce(current_setting('av.verwaltung', true), '') = '1' then return new; end if;
  new.archiv := false; new.empfohlen := false; new.meldungen := 0;
  new.freigegeben := coalesce((select wert from public.einstellungen where schluessel = 'freigabe'), 'false'::jsonb) <> 'true'::jsonb;
  return new; end $$;
drop trigger if exists karten_neu on public.karten;
create trigger karten_neu before insert on public.karten for each row execute function public.karten_neu();

create or replace function public.verwaltung_ok(code text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.verwaltung_code where code_hash = encode(extensions.digest(upper(trim(coalesce(code, ''))), 'sha256'), 'hex'))
$$;
revoke all on function public.verwaltung_ok(text) from public, anon, authenticated;

create or replace function public.karte_melden(karte uuid, grund text) returns void language plpgsql security definer set search_path to '' as $$
declare h text := public.mein_schluessel_hash(); n int;
begin
  if char_length(coalesce(current_setting('request.headers', true)::json->>'x-schluessel', '')) < 24 then raise exception 'kein Schlüssel'; end if;
  insert into public.meldungen(karte_id, schluessel_hash, grund) values (karte, h, left(coalesce(grund, ''), 200)) on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 then perform set_config('av.verwaltung', '1', true); update public.karten set meldungen = meldungen + 1 where id = karte; end if;
end $$;
grant execute on function public.karte_melden(uuid, text) to anon, authenticated;

create or replace function public.verwaltung_liste(code text) returns table(id uuid, art text, name text, inhalt text, autor text, erstellt timestamptz, geaendert timestamptz, archiv boolean, freigegeben boolean, empfohlen boolean, meldungen integer, gruende text, freigabe_modus boolean)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.verwaltung_ok(code) then raise exception 'falscher Code' using errcode = '28000'; end if;
  return query select k.id, k.art, k.name, k.inhalt, k.autor, k.erstellt, k.geaendert, k.archiv, k.freigegeben, k.empfohlen, k.meldungen,
    (select string_agg(nullif(m.grund, ''), ' · ') from public.meldungen m where m.karte_id = k.id),
    coalesce((select e.wert from public.einstellungen e where e.schluessel = 'freigabe'), 'false'::jsonb) = 'true'::jsonb
  from public.karten k order by k.meldungen desc, k.geaendert desc;
end $$;
grant execute on function public.verwaltung_liste(text) to anon, authenticated;

create or replace function public.verwaltung_aktion(code text, karte uuid, aktion text, wert text default null) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not public.verwaltung_ok(code) then raise exception 'falscher Code' using errcode = '28000'; end if;
  perform set_config('av.verwaltung', '1', true);
  if aktion = 'name' then
    update public.karten set name = left(wert, 80), inhalt = regexp_replace(inhalt, '^name:.*$', 'name: ' || left(wert, 80), 'n'), geaendert = now() where id = karte;
  elsif aktion = 'archiv' then update public.karten set archiv = true where id = karte;
  elsif aktion = 'zurueck' then update public.karten set archiv = false where id = karte;
  elsif aktion = 'empfohlen' then update public.karten set empfohlen = (wert = 'ja') where id = karte;
  elsif aktion = 'freigeben' then update public.karten set freigegeben = (wert is distinct from 'nein') where id = karte;
  elsif aktion = 'meldung_weg' then delete from public.meldungen where karte_id = karte; update public.karten set meldungen = 0 where id = karte;
  elsif aktion = 'loeschen' then delete from public.karten where id = karte;
  elsif aktion = 'freigabe_modus' then update public.einstellungen set wert = to_jsonb(wert = 'an') where schluessel = 'freigabe';
  else raise exception 'unbekannte Aktion %', aktion; end if;
end $$;
grant execute on function public.verwaltung_aktion(text, uuid, text, text) to anon, authenticated;

create or replace function public.verwaltung_einspielen(code text, daten jsonb) returns integer language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  if not public.verwaltung_ok(code) then raise exception 'falscher Code' using errcode = '28000'; end if;
  perform set_config('av.verwaltung', '1', true);
  insert into public.karten(id, art, name, inhalt, autor, erstellt, geaendert, archiv, freigegeben, empfohlen, meldungen, schluessel_hash)
  select (r->>'id')::uuid, r->>'art', r->>'name', r->>'inhalt', r->>'autor', coalesce((r->>'erstellt')::timestamptz, now()), coalesce((r->>'geaendert')::timestamptz, now()),
    coalesce((r->>'archiv')::boolean, false), coalesce((r->>'freigegeben')::boolean, true), coalesce((r->>'empfohlen')::boolean, false), 0, 'sicherung'
  from jsonb_array_elements(daten) r where r ? 'id' and r ? 'inhalt' and (r->>'art') in ('strasse', 'welt', 'hinueber', 'auftrag', 'landschaft')
  on conflict (id) do update set name = excluded.name, inhalt = excluded.inhalt, autor = excluded.autor, archiv = excluded.archiv, freigegeben = excluded.freigegeben, empfohlen = excluded.empfohlen;
  get diagnostics n = row_count; return n;
end $$;
grant execute on function public.verwaltung_einspielen(text, jsonb) to anon, authenticated;
