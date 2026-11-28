import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";

function loadOnlineHelper(){
 const source=readFileSync(new URL("../src/lib/monitoring-online.ts",import.meta.url),"utf8");
 const js=ts.transpileModule(source,{compilerOptions:{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS
 }}).outputText;
 const mod={exports:{}};
 new Function("module","exports","require",js)(mod,mod.exports,(name)=>{
   if(name==="@/lib/monitoring-freshness")return {MONITORING_ONLINE_WINDOW_MS:75_000,MONITORING_ACTIVE_WINDOW_MS:60_000};
   throw new Error("Unexpected import: "+name);
  });
 return mod.exports;
}
const now=Date.parse("2026-11-28T14:30:00.000Z");
const userA="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const userB="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
function row(patch={}){
 return {
  user_id:userA,congress_id:"11111111-1111-4111-8111-111111111111",
  actor_kind:"delegate",area:"bch",first_seen_at:new Date(now-600_000).toISOString(),
  last_seen_at:new Date(now-40_000).toISOString(),last_active_at:new Date(now-30_000).toISOString(),
  is_visible:true,...patch
 };
}
test("V89 online list deduplicates devices, retains newest screen and never identifies guests",()=>{
 const {summarizeOnlineAccounts}=loadOnlineHelper();
 const result=summarizeOnlineAccounts([
  row({area:"documents",last_seen_at:new Date(now-50_000).toISOString()}),
  row({area:"attendance",last_seen_at:new Date(now-20_000).toISOString()}),
  row({user_id:null,actor_kind:"guest"}),
  row({user_id:userB,actor_kind:"btc",is_visible:true,
   last_active_at:new Date(now-190_000).toISOString()})
 ],now);
 assert.equal(result.accounts.length,2);
 assert.equal(result.accounts[0].userId,userA);
 assert.equal(result.accounts[0].sessions,2);
 assert.equal(result.accounts[0].area,"attendance");
 assert.equal(result.accounts[0].active,true);
 assert.equal(result.accounts[1].active,false);
 assert.equal(result.limited,false);
});
test("V89 rejects stale online records and enforces server-side account cap",()=>{
 const {summarizeOnlineAccounts}=loadOnlineHelper();
 const result=summarizeOnlineAccounts([
  row({last_seen_at:new Date(now-90_000).toISOString()}),
  row({user_id:userB,area:"home"})
 ],now,1);
 assert.equal(result.accounts.length,1);
 assert.equal(result.accounts[0].userId,userB);
 const capped=summarizeOnlineAccounts([row(),row({user_id:userB})],now,1);
 assert.equal(capped.accounts.length,1);
 assert.equal(capped.limited,true);
});
test("V89 named online API is access-controlled and scoped before identity lookups",()=>{
 const api=readFileSync(new URL("../src/app/api/admin/monitoring/online/route.ts",import.meta.url),"utf8");
 assert.match(api,/getSystemLogAccess\(\)/);
 assert.match(api,/if\(!access\.user\)/);
 assert.match(api,/if\(!access\.allowed\)/);
 assert.match(api,/liveQuery=liveQuery\.in\("congress_id",access\.congressIds\)/);
 assert.match(api,/btcQuery=btcQuery\.in\("congress_id",access\.congressIds\)/);
 assert.match(api,/delegatesQuery=delegatesQuery\.in\("congress_id",access\.congressIds\)/);
 assert.match(api,/summarizeOnlineAccounts\(/);
 assert.match(api,/const eligible=access\.superAdmin\?/);
 assert.match(api,/btcByScope\.has\(key\)\|\|delegateByScope\.has\(key\)/);
 assert.match(api,/Cache-Control.*private, no-store/);
 assert.doesNotMatch(api,/auth\.admin\.listUsers/);
 assert.doesNotMatch(api,/ip_address|user_agent|visitor_key/);
});
test("V89 charts and live search are integrated in the operations dashboard",()=>{
 const center=readFileSync(new URL("../src/components/monitoring-center.tsx",import.meta.url),"utf8");
 const panel=readFileSync(new URL("../src/components/monitoring-online-panel.tsx",import.meta.url),"utf8");
 assert.match(center,/<MonitoringOnlinePanel checkedAt=/);
 assert.match(center,/fetch\("\/api\/admin\/monitoring\/overview"/);
 assert.match(panel,/Xu hướng online trực tiếp/);
 assert.match(panel,/Tài khoản đang online/);
 assert.match(panel,/Tìm kiếm tài khoản/);
 assert.match(panel,/Khách ẩn danh chỉ được tính tổng/);
});
