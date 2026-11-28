-- V90: faster and consistent monitoring presence. Requires V85 already installed.
-- Production Supabase ref pnxdxdagpeyqarucdphk. Read-only aggregate RPC replacement.
-- Hidden/closed tabs do not count as visible online; dropped connections expire after 75s.
BEGIN;
CREATE OR REPLACE FUNCTION public.monitoring_overview_v85(
 p_is_super boolean,p_congress_ids uuid[]
) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER
 SET search_path=public,pg_temp AS $$
 WITH recent AS (
  SELECT visitor_key,user_id,congress_id,actor_kind,area,is_visible,last_active_at,last_seen_at,
   coalesce(user_id::text,visitor_key) AS person_key
  FROM public.monitoring_presence_v85
  WHERE is_visible AND last_seen_at >= now()-interval '75 seconds'
   AND (p_is_super IS TRUE OR congress_id=ANY(coalesce(p_congress_ids,'{}'::uuid[])))
 ),
 people AS (
  SELECT DISTINCT ON (person_key) person_key,congress_id,actor_kind,area,is_visible,last_active_at
  FROM recent ORDER BY person_key,last_seen_at DESC
 )
 SELECT jsonb_build_object(
  'online',(SELECT count(*) FROM people),
  'active',(SELECT count(DISTINCT person_key) FROM recent
   WHERE is_visible AND last_active_at>=now()-interval '60 seconds'),
  'sessions',(SELECT count(*) FROM recent),
  'roles',coalesce((SELECT jsonb_object_agg(actor_kind,n)
   FROM (SELECT actor_kind,count(*) AS n FROM people GROUP BY actor_kind) t),'{}'::jsonb),
  'areas',coalesce((SELECT jsonb_object_agg(area,n)
   FROM (SELECT area,count(*) AS n FROM people GROUP BY area) t),'{}'::jsonb),
  'congresses',coalesce((SELECT jsonb_object_agg(congress_id,n)
   FROM (SELECT congress_id,count(*) AS n FROM people
    WHERE congress_id IS NOT NULL GROUP BY congress_id) t),'{}'::jsonb)
 );
$$;
REVOKE ALL ON FUNCTION public.monitoring_overview_v85(boolean,uuid[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.monitoring_overview_v85(boolean,uuid[]) TO service_role;
COMMIT;
