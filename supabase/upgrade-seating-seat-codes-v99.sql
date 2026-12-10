-- V99: make the stored seat code "ROW-NUMBER", without a zone prefix.
-- Metadata zone stays intact for backwards-compatible grid projection and RLS.
-- No seat IDs, delegate assignments, checkins, or template IDs are recreated.
-- Run after upgrade-seating-v6.sql and upgrade-seating-reusable-templates-v26.sql.
-- SAFE: transactional, collision-guarded and repeatable (idempotent).
BEGIN;

CREATE TEMP TABLE _v99_codes ON COMMIT DROP AS
SELECT s.id,s.layout_id,s.code AS old_code,
       regexp_replace(s.code,'^[A-Z0-9_]+-','') AS new_code
FROM public.seats AS s
WHERE s.code ~ '^[A-Z0-9_]+-[A-Z]{1,2}-[0-9]{1,4}(-[0-9]+)?$';

DO $$
BEGIN
 -- Check FINAL normalized state, including unchanged codes in the same layout.
 IF EXISTS (
  SELECT 1 FROM (
   SELECT s.layout_id,upper(coalesce(m.new_code,s.code)) AS normalized
   FROM public.seats AS s LEFT JOIN _v99_codes AS m ON m.id=s.id
  ) AS normalized
  GROUP BY layout_id,normalized HAVING count(*)>1
 ) THEN
  RAISE EXCEPTION 'SEATING_CODE_V99_DUPLICATE: unsafe to remove zone prefix';
 END IF;

 -- Each reusable template is an isolated layout, same uniqueness requirement.
 IF EXISTS (
  SELECT 1 FROM (
   SELECT t.id,
    upper(CASE WHEN e.seat->>'code' ~ '^[A-Z0-9_]+-[A-Z]{1,2}-[0-9]{1,4}(-[0-9]+)?$'
     THEN regexp_replace(e.seat->>'code','^[A-Z0-9_]+-','')
     ELSE e.seat->>'code' END) AS normalized
   FROM public.seating_templates AS t
   CROSS JOIN LATERAL jsonb_array_elements(t.seats) AS e(seat)
  ) AS normalized
  GROUP BY id,normalized HAVING count(*)>1
 ) THEN
  RAISE EXCEPTION 'SEATING_TEMPLATE_V99_DUPLICATE: unsafe to remove zone prefix';
 END IF;
END $$;

UPDATE public.seats AS s SET code=m.new_code
FROM _v99_codes AS m
WHERE s.id=m.id AND s.code=m.old_code AND m.new_code<>m.old_code;

-- Invalidate open seating editors: a stale editor must not restore legacy codes.
UPDATE public.seating_layouts AS l
SET version=version+1,updated_at=now()
WHERE EXISTS (SELECT 1 FROM _v99_codes AS m
              WHERE m.layout_id=l.id AND m.old_code<>m.new_code);

UPDATE public.seating_templates AS t
SET seats=(
 SELECT jsonb_agg(
  CASE WHEN e.seat->>'code' ~ '^[A-Z0-9_]+-[A-Z]{1,2}-[0-9]{1,4}(-[0-9]+)?$'
   THEN jsonb_set(e.seat,'{code}',
      to_jsonb(regexp_replace(e.seat->>'code','^[A-Z0-9_]+-','')),false)
   ELSE e.seat END ORDER BY e.ordinality
 )
 FROM jsonb_array_elements(t.seats) WITH ORDINALITY AS e(seat,ordinality)
),updated_at=now()
WHERE EXISTS (
 SELECT 1 FROM jsonb_array_elements(t.seats) AS e(seat)
 WHERE e.seat->>'code' ~ '^[A-Z0-9_]+-[A-Z]{1,2}-[0-9]{1,4}(-[0-9]+)?$'
);

COMMIT;
