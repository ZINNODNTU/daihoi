-- V85: minimal, privacy-preserving live operations telemetry.
-- Apply ONLY to pnxdxdagpeyqarucdphk after backup/review; no browser grants.
BEGIN;
CREATE TABLE IF NOT EXISTS public.monitoring_presence_v85 (
 visitor_key text PRIMARY KEY CHECK (visitor_key ~ '^[a-f0-9]{64}$'),
 user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 congress_id uuid REFERENCES public.congresses(id) ON DELETE SET NULL,
 actor_kind text NOT NULL CHECK (actor_kind IN ('guest','delegate','btc','admin')),
 area text NOT NULL CHECK (area IN ('home','login','guest','delegate','attendance','seating','bch','documents','admin','other')),
 first_seen_at timestamptz NOT NULL DEFAULT now(),
 last_seen_at timestamptz NOT NULL DEFAULT now(),
 last_active_at timestamptz,
 is_visible boolean NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS monitoring_presence_last_seen_v85_idx
 ON public.monitoring_presence_v85(last_seen_at DESC);
CREATE INDEX IF NOT EXISTS monitoring_presence_congress_last_seen_v85_idx
 ON public.monitoring_presence_v85(congress_id,last_seen_at DESC);
ALTER TABLE public.monitoring_presence_v85 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.monitoring_presence_v85 FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.monitoring_presence_v85 TO service_role;

CREATE TABLE IF NOT EXISTS public.monitoring_daily_visitors_v85 (
 visit_date date NOT NULL,
 visitor_key text NOT NULL CHECK (visitor_key ~ '^[a-f0-9]{64}$'),
 user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 congress_id uuid REFERENCES public.congresses(id) ON DELETE SET NULL,
 actor_kind text NOT NULL CHECK (actor_kind IN ('guest','delegate','btc','admin')),
 last_seen_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (visit_date, visitor_key)
);
CREATE INDEX IF NOT EXISTS monitoring_daily_congress_date_v85_idx
 ON public.monitoring_daily_visitors_v85(congress_id,visit_date DESC);
ALTER TABLE public.monitoring_daily_visitors_v85 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.monitoring_daily_visitors_v85 FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.monitoring_daily_visitors_v85 TO service_role;

-- One server-side transaction per heartbeat; no user input is trusted for authorization.
CREATE OR REPLACE FUNCTION public.monitoring_touch_v85(
 p_visitor_key text,p_user_id uuid,p_congress_id uuid,p_actor_kind text,
 p_area text,p_is_active boolean,p_is_visible boolean
) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE v_now timestamptz := clock_timestamp();
BEGIN
 IF p_visitor_key !~ '^[a-f0-9]{64}$'
  OR p_actor_kind NOT IN ('guest','delegate','btc','admin')
  OR p_area NOT IN ('home','login','guest','delegate','attendance','seating','bch','documents','admin','other')
  OR (p_user_id IS NULL AND p_actor_kind<>'guest')
 THEN RAISE EXCEPTION 'Invalid monitoring data' USING ERRCODE='22023'; END IF;
 -- Ignore rapid duplicate pings without writing two tables again.
 IF EXISTS (SELECT 1 FROM public.monitoring_presence_v85
  WHERE visitor_key=p_visitor_key AND user_id IS NOT DISTINCT FROM p_user_id
   AND congress_id IS NOT DISTINCT FROM p_congress_id AND actor_kind=p_actor_kind
   AND area=p_area AND is_visible=coalesce(p_is_visible,false)
   AND last_seen_at>v_now-interval '20 seconds'
   AND (NOT coalesce(p_is_active,false) OR last_active_at>v_now-interval '20 seconds')
 ) THEN RETURN; END IF;
 INSERT INTO public.monitoring_presence_v85(
  visitor_key,user_id,congress_id,actor_kind,area,last_seen_at,last_active_at,is_visible
 ) VALUES (
  p_visitor_key,p_user_id,p_congress_id,p_actor_kind,p_area,v_now,
  CASE WHEN p_is_active THEN v_now ELSE NULL END,coalesce(p_is_visible,false)
 )
 ON CONFLICT(visitor_key) DO UPDATE SET
  user_id=excluded.user_id,congress_id=excluded.congress_id,actor_kind=excluded.actor_kind,
  area=excluded.area,last_seen_at=excluded.last_seen_at,
  last_active_at=CASE WHEN p_is_active THEN v_now ELSE public.monitoring_presence_v85.last_active_at END,
  is_visible=excluded.is_visible;
 INSERT INTO public.monitoring_daily_visitors_v85(
  visit_date,visitor_key,user_id,congress_id,actor_kind,last_seen_at
 ) VALUES (
  (v_now AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
  p_visitor_key,p_user_id,p_congress_id,p_actor_kind,v_now
 )
 ON CONFLICT(visit_date,visitor_key) DO UPDATE SET
  user_id=excluded.user_id,congress_id=excluded.congress_id,
  actor_kind=excluded.actor_kind,last_seen_at=excluded.last_seen_at;
END;
$$;
REVOKE ALL ON FUNCTION public.monitoring_touch_v85(text,uuid,uuid,text,text,boolean,boolean)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.monitoring_touch_v85(text,uuid,uuid,text,text,boolean,boolean)
 TO service_role;

-- Run using a trusted scheduled task after verifying backup and project ref.
CREATE OR REPLACE FUNCTION public.monitoring_prune_v85() RETURNS void
 LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
 DELETE FROM public.monitoring_presence_v85 WHERE last_seen_at<now()-interval '30 days';
 DELETE FROM public.monitoring_daily_visitors_v85
  WHERE visit_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-90;
END;
$$;
REVOKE ALL ON FUNCTION public.monitoring_prune_v85() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.monitoring_prune_v85() TO service_role;
-- Aggregate in PostgreSQL: no raw visitor identities leave the DB.
CREATE OR REPLACE FUNCTION public.monitoring_overview_v85(
 p_is_super boolean,p_congress_ids uuid[]
) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER
 SET search_path=public,pg_temp AS $$
 WITH recent AS (
  SELECT visitor_key,user_id,congress_id,actor_kind,area,is_visible,last_active_at,last_seen_at,
   coalesce(user_id::text,visitor_key) AS person_key
  FROM public.monitoring_presence_v85
  WHERE last_seen_at >= now()-interval '3 minutes'
   AND (p_is_super IS TRUE OR congress_id=ANY(coalesce(p_congress_ids,'{}'::uuid[])))
 ),
 people AS (
  SELECT DISTINCT ON (person_key) person_key,congress_id,actor_kind,area,is_visible,last_active_at
  FROM recent ORDER BY person_key,last_seen_at DESC
 )
 SELECT jsonb_build_object(
  'online',(SELECT count(*) FROM people),
  'active',(SELECT count(DISTINCT person_key) FROM recent
   WHERE is_visible AND last_active_at>=now()-interval '2 minutes'),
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

CREATE OR REPLACE FUNCTION public.monitoring_daily_summary_v85(
 p_is_super boolean,p_congress_ids uuid[]
) RETURNS TABLE(visit_date date,visitors bigint)
 LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public,pg_temp AS $$
 SELECT day.visit_date,count(DISTINCT coalesce(day.user_id::text,day.visitor_key)) AS visitors
 FROM public.monitoring_daily_visitors_v85 day
 WHERE day.visit_date >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-13
  AND (p_is_super IS TRUE OR day.congress_id=ANY(coalesce(p_congress_ids,'{}'::uuid[])))
 GROUP BY day.visit_date ORDER BY day.visit_date;
$$;
REVOKE ALL ON FUNCTION public.monitoring_daily_summary_v85(boolean,uuid[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.monitoring_daily_summary_v85(boolean,uuid[]) TO service_role;

COMMIT;
