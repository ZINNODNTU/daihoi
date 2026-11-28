import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PGlite} from "@electric-sql/pglite";
import ts from "typescript";
const base=readFileSync(new URL("../supabase/upgrade-monitoring-presence-v85.sql",import.meta.url),"utf8");
const migration=readFileSync(new URL("../supabase/upgrade-monitoring-freshness-v90.sql",import.meta.url),"utf8");
const uid="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const congress="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
const key="c".repeat(64);

async function fixture(){
 const db=new PGlite();
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;
 CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid primary key);
 CREATE TABLE public.congresses(id uuid primary key);
 INSERT INTO auth.users(id) VALUES ('${uid}');
 INSERT INTO public.congresses(id) VALUES ('${congress}');`);
 await db.exec(base);
 await db.exec(migration);
 return db;
}
const overview="SELECT public.monitoring_overview_v85(true,ARRAY[]::uuid[]) AS value";
test("V90 visible heartbeat counted immediately; hidden window removed immediately",async t=>{
 const db=await fixture();t.after(()=>db.close());
 await db.query(`SELECT public.monitoring_touch_v85(
  '${key}','${uid}','${congress}','delegate','bch',true,true)`);
 let value=(await db.query(overview)).rows[0].value;
 assert.equal(Number(value.online),1);assert.equal(Number(value.active),1);
 await db.query(`UPDATE public.monitoring_presence_v85 SET is_visible=false WHERE visitor_key='${key}'`);
 value=(await db.query(overview)).rows[0].value;
 assert.equal(Number(value.online),0);assert.equal(Number(value.active),0);
 await db.query(`UPDATE public.monitoring_presence_v85 SET is_visible=true,
 last_seen_at=now()-interval '85 seconds' WHERE visitor_key='${key}'`);
 value=(await db.query(overview)).rows[0].value;
 assert.equal(Number(value.online),0);
});
test("V90 active expires after 60s; anonymous table/API remain restricted",async t=>{
 const db=await fixture();t.after(()=>db.close());
 await db.query(`SELECT public.monitoring_touch_v85(
  '${key}','${uid}','${congress}','delegate','bch',true,true)`);
 await db.query(`UPDATE public.monitoring_presence_v85
 SET last_active_at=now()-interval '65 seconds' WHERE visitor_key='${key}'`);
 const value=(await db.query(overview)).rows[0].value;
 assert.equal(Number(value.online),1);assert.equal(Number(value.active),0);
 const perms=(await db.query(`SELECT
 has_function_privilege('anon','public.monitoring_overview_v85(boolean,uuid[])','EXECUTE') AS anon,
 has_function_privilege('service_role','public.monitoring_overview_v85(boolean,uuid[])','EXECUTE') AS server`)).rows[0];
 assert.equal(perms.anon,false);assert.equal(perms.server,true);
 await db.exec(migration);
});
test("V90 client and admin agree on refresh, visibility, and TTL",()=>{
 const heartbeat=readFileSync(new URL("../src/components/monitoring-heartbeat.tsx",import.meta.url),"utf8");
 const center=readFileSync(new URL("../src/components/monitoring-center.tsx",import.meta.url),"utf8");
 const online=readFileSync(new URL("../src/app/api/admin/monitoring/online/route.ts",import.meta.url),"utf8");
 const shared=readFileSync(new URL("../src/lib/monitoring-freshness.ts",import.meta.url),"utf8");
 assert.match(shared,/MONITORING_ONLINE_WINDOW_MS=75_000/);
 assert.match(shared,/MONITORING_DASHBOARD_REFRESH_MS=10_000/);
 assert.match(heartbeat,/addEventListener\("pagehide",onPageHide\)/);
 assert.match(heartbeat,/addEventListener\("visibilitychange",onVisibility\)/);
 assert.match(heartbeat,/MONITORING_HEARTBEAT_MIN_MS/);
 assert.match(center,/MONITORING_DASHBOARD_REFRESH_MS/);
 assert.match(online,/MONITORING_ONLINE_WINDOW_MS/);
 assert.match(online,/\.eq\("is_visible",true\)/);
 assert.match(migration,/WHERE is_visible AND last_seen_at >= now\(\)-interval '75 seconds'/);
});
test("V90 aggregate endpoint deduplicates people and never counts hidden sessions",()=>{
 const ts=requireTs();
 const helper=readFileSync(new URL("../src/lib/monitoring-fast-summary.ts",import.meta.url),"utf8");
 const mod={exports:{}};
 new Function("module","exports",ts.transpileModule(helper,{compilerOptions:{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS
 }}).outputText)(mod,mod.exports);
 const timestamp=Date.parse("2026-11-28T14:30:00Z");
 const row=(patch={})=>({visitor_key:"a".repeat(64),user_id:"a-user",congress_id:"a-congress",
  actor_kind:"delegate",area:"bch",is_visible:true,
  last_seen_at:new Date(timestamp-20_000).toISOString(),
  last_active_at:new Date(timestamp-25_000).toISOString(),...patch});
 const data=mod.exports.summarizeLivePresence([
  row(),row({visitor_key:"b".repeat(64),area:"attendance",last_seen_at:new Date(timestamp-5_000).toISOString()}),
  row({visitor_key:"c".repeat(64),user_id:null,actor_kind:"guest",area:"guest"}),
  row({visitor_key:"d".repeat(64),user_id:"other",is_visible:false}),
  row({visitor_key:"e".repeat(64),user_id:"expired",last_seen_at:new Date(timestamp-85_000).toISOString()}),
 ],timestamp,75_000,60_000);
 assert.equal(data.online,2);
 assert.equal(data.active,2);
 assert.equal(data.sessions,3);
 assert.deepEqual(data.roles,{delegate:1,guest:1});
 assert.deepEqual(data.areas,{attendance:1,guest:1});
});
function requireTs(){return ts}
