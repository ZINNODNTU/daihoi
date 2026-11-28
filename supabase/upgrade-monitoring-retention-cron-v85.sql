-- Reproducible retention schedule for live monitoring V85.
-- Applied to production project pnxdxdagpeyqarucdphk on 2026-11-28.
-- Idempotent: cron.schedule uses named-job upsert; no other jobs are changed.
-- Server scheduler timezone: UTC, 19:00 UTC = 02:00 Asia/Ho_Chi_Minh.
-- Requirements: supabase/upgrade-monitoring-presence-v85.sql already applied.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;
SELECT cron.schedule(
  'daihoi-monitoring-v85-prune',
  '0 19 * * *',
  'SELECT public.monitoring_prune_v85();'
);
COMMIT;
-- Verify (read-only):
-- SELECT jobid,jobname,schedule,command,active
-- FROM cron.job WHERE jobname='daihoi-monitoring-v85-prune';
-- The function removes only monitoring_presence_v85 rows older than 30 days
-- and monitoring_daily_visitors_v85 rows older than 90 days.
