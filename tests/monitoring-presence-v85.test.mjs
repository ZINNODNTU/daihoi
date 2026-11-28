import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PGlite} from "@electric-sql/pglite";
import ts from "typescript";

const sql=readFileSync(new URL("../supabase/upgrade-monitoring-presence-v85.sql",import.meta.url),"utf8");
const id="11111111-1111-4111-8111-111111111111";
const congressA="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const congressB="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
const keyA="a".repeat(64),keyB="b".repeat(64),keyC="c".repeat(64);
async function database(){
 const db=new PGlite();
 await db.exec(`
  CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;
  CREATE SCHEMA auth;
  CREATE TABLE auth.users(id uuid primary key);
  CREATE TABLE public.congresses(id uuid primary key);
  INSERT INTO auth.users VALUES ('${id}');
  INSERT INTO public.congresses VALUES ('${congressA}'),('${congressB}');
 `);
 await db.exec(sql);
 return db;
}
const touch=(key,user,congress,kind,area,active=true)=>`
 SELECT public.monitoring_touch_v85(
  '${key}',${user?"'"+user+"'::uuid":"NULL"},${congress?"'"+congress+"'::uuid":"NULL"},
  '${kind}','${area}',${active},true
 )`;
test("V85 migration creates private tables and service-only RPCs",async t=>{
 const db=await database();t.after(()=>db.close());
 const privilege=(await db.query(`
 SELECT has_table_privilege('authenticated','public.monitoring_presence_v85','SELECT') AS browser,
 has_table_privilege('service_role','public.monitoring_presence_v85','SELECT') AS server,
 has_function_privilege('authenticated','public.monitoring_touch_v85(text,uuid,uuid,text,text,boolean,boolean)','EXECUTE') AS browser_touch
 `)).rows[0];
 assert.equal(privilege.browser,false);
 assert.equal(privilege.server,true);
 assert.equal(privilege.browser_touch,false);
 await db.exec(sql); // migration is idempotent
});
test("V85 counts distinct identities and scopes BTC data correctly",async t=>{
 const db=await database();t.after(()=>db.close());
 await db.query(touch(keyA,id,congressA,"delegate","attendance"));
 await db.query(touch(keyB,id,congressA,"delegate","bch"));
 await db.query(touch(keyC,null,congressB,"guest","guest"));
 let report=(await db.query("SELECT public.monitoring_overview_v85(true,ARRAY[]::uuid[]) AS result")).rows[0].result;
 assert.equal(Number(report.online),2,"one account, two browsers = one person");
 assert.equal(Number(report.sessions),3);
 assert.equal(Number(report.roles.delegate),1);
 assert.equal(Number(report.roles.guest),1);
 report=(await db.query(`SELECT public.monitoring_overview_v85(false,ARRAY['${congressA}']::uuid[]) AS result`)).rows[0].result;
 assert.equal(Number(report.online),1);
 assert.equal(Number(report.sessions),2);
 const daily=(await db.query("SELECT * FROM public.monitoring_daily_summary_v85(true,ARRAY[]::uuid[])")).rows;
 assert.equal(daily.length,1);
 assert.equal(Number(daily[0].visitors),2);
 const scoped=(await db.query(`SELECT * FROM public.monitoring_daily_summary_v85(false,ARRAY['${congressB}']::uuid[])`)).rows;
 assert.equal(Number(scoped[0].visitors),1);
});
test("V85 rejects invalid visitor keys and disallowed actor data",async t=>{
 const db=await database();t.after(()=>db.close());
 await assert.rejects(()=>db.query(touch("bad",null,null,"guest","guest")));
 await assert.rejects(()=>db.query(touch(keyA,null,congressA,"admin","admin")));
 await assert.rejects(()=>db.query(touch(keyA,id,congressA,"admin","unknown")));
});
test("client tracking removes sensitive route segments and access tokens",()=>{
 const file=readFileSync(new URL("../src/lib/monitoring-metrics.ts",import.meta.url),"utf8");
 const js=ts.transpileModule(file,{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}
 }).outputText;
 const fakeModule={exports:{}};
 const run=new Function("module","exports","require",js);
 run(fakeModule,fakeModule.exports,()=>{throw Error("Unexpected import");});
 const route=fakeModule.exports.monitoringRoute;
 assert.deepEqual(route("/guest/sensitive-slug?token=secret"),{area:"guest",congressId:null});
 assert.deepEqual(route("/my-card/bch"),{area:"bch",congressId:null});
 assert.deepEqual(route("/congresses/"+congressA+"/attendance/live"),{area:"attendance",congressId:congressA});
 assert.deepEqual(route("/checkin/s/token"),{area:"attendance",congressId:null});
 assert.equal(file.includes("searchParams"),false);
 const heartbeat=readFileSync(new URL("../src/app/api/monitoring/heartbeat/route.ts",import.meta.url),"utf8");
 assert.match(heartbeat,/permittedOrigin\(request\)/);
 assert.match(heartbeat,/createHash\("sha256"\)/);
 assert.match(heartbeat,/VERCEL_ENV!=="production"/);
 const api=readFileSync(new URL("../src/app/api/admin/monitoring/overview/route.ts",import.meta.url),"utf8");
 assert.match(api,/getSystemLogAccess\(/);
 assert.match(api,/if\(!access.allowed\)/);
});
