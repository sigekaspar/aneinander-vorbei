-- Karten aus dem neuen Baukasten (src/landschaft/teilen.js) in der Online-Sammlung erlauben. Bestehende Karten bleiben unverändert.
alter table public.karten drop constraint karten_art_check;
alter table public.karten add constraint karten_art_check check (art in ('strasse', 'welt', 'hinueber', 'auftrag', 'landschaft'));
-- Danach verwaltung_einspielen aus verwaltung.sql neu anlegen: die Sicherung spielt damit alle Kartenarten zurück, nicht nur zwei.
