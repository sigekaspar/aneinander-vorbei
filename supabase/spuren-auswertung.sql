-- Auswertung des Spielverlaufs (im Supabase-SQL-Editor oder von Claude ausführen lassen).

-- 1. Übersicht pro Level: Versuche, geschafft, abgebrochen, Lösung angeschaut, Sterne, Runden, Fehler, «Runde zurück»
select * from public.spuren_uebersicht order by welt, name;

-- 2. Wo geben Kinder auf? Levels mit vielen Abbrüchen im Verhältnis zu den Versuchen
select welt, name, versuche, abgebrochen, round(abgebrochen::numeric / versuche, 2) as abbruch_anteil
from public.spuren_uebersicht where versuche >= 3 order by abbruch_anteil desc limit 20;

-- 3. Häufigste Fehlermeldungen (Zahlen und Namen grob vereinheitlicht) – zeigen, welche Regel stolpern lässt
select welt, regexp_replace(regexp_replace(f->>'t', '\d+', '#', 'g'), '^[^!:]*[!:]\s*', '') as meldung, count(*) as n
from public.spuren, jsonb_array_elements(daten->'fehler') f
group by 1, 2 order by n desc limit 40;

-- 4. In welcher Runde passieren die Fehler (pro Level)?
select welt, name, (f->>'r')::int as runde, count(*) as n
from public.spuren, jsonb_array_elements(daten->'fehler') f
group by 1, 2, 3 order by welt, name, runde;

-- 5. Wunschzeiten prüfen: Anteil Sterne bei geschafften Versuchen (nahe 1 = zu leicht, unter 0.5 = zu streng)
select welt, name, count(*) as geschafft, round(avg(sterne::numeric / nullif(max, 0)), 2) as sterne_anteil,
  percentile_cont(0.5) within group (order by runden) as runden_median
from public.spuren where ergebnis = 'geschafft' group by 1, 2 order by sterne_anteil desc;

-- 6. Welche Knöpfe werden gebraucht (pro Welt)?
select welt, k.key as knopf, sum(k.value::int) as klicks
from public.spuren, jsonb_each_text(daten->'klicks') k group by 1, 2 order by 1, 3 desc;

-- 7. Handy oder grosser Bildschirm, allein oder Mehrspiel
select welt, mobil, mehrspiel, count(*), round(avg(case when ergebnis = 'geschafft' then 1 else 0 end), 2) as geschafft_anteil
from public.spuren group by 1, 2, 3 order by 1;

-- Daten älter als ein Jahr löschen
-- delete from public.spuren where zeit < now() - interval '1 year';
