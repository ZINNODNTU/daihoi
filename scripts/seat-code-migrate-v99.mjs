#!/usr/bin/env node
/**
 * v99 live database maintenance for this deployment.
 * Run with: node --env-file=.env.local scripts/seat-code-migrate-v99.mjs --audit
 *    or:    node --env-file=.env.local scripts/seat-code-migrate-v99.mjs --apply
 *
 * Uses existing SECURITY INVOKER seating_save_layout_v6 to update all chairs
 * in ONE PostgreSQL transaction per layout. Keeps seat UUIDs and assignments.
 * Writes a recovery snapshot under .ai-bridge/backups (not committed).
 */
import {createClient} from "@supabase/supabase-js";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";

const project="pnxdxdagpeyqarucdphk";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret=process.env.SUPABASE_SECRET_KEY;
if(!url||!secret||new URL(url).hostname!==project+".supabase.co")
 throw new Error("Refusing: the configured Supabase project does not match the verified production project.");
const mode=process.argv[2]||"--audit";
if(!["--audit","--apply"].includes(mode))throw new Error("Expected --audit or --apply");
const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
const oldPattern=/^([A-Z0-9_]+)-([A-Z]{1,2}-\d{1,4}(?:-\d+)?)$/;
const shortCode=code=>oldPattern.exec(code)?.[2]||code;
async function list(table,fields){
 const result=[];
 for(let n=0;n<15000;n+=700){
  const {data,error}=await db.from(table).select(fields).range(n,n+699);
  if(error)throw new Error(table+": "+error.message);
  result.push(...data);
  if(data.length<700)return result;
 }
 throw new Error("Pagination guard triggered: too many records.");
}
const [layouts,seats,assigned,templates]=await Promise.all([
 list("seating_layouts","id,congress_id,title,stage_label,grid_rows,grid_columns,created_by,version"),
 list("seats","id,layout_id,congress_id,code,zone,row_label,seat_number,x,y,blocked,seat_type"),
 list("seat_assignments","seat_id,layout_id,delegate_id"),
 list("seating_templates","id,seats")
]);
const layoutById=new Map(layouts.map(l=>[l.id,l]));
if(seats.some(s=>!layoutById.has(s.layout_id)))
 throw new Error("Orphan seats detected; migration aborted.");
const changes=seats.filter(s=>shortCode(s.code)!==s.code);
const byLayout=new Map();
for(const s of seats){
 const key=s.layout_id;
 const map=byLayout.get(key)||new Map();
 const normalized=shortCode(s.code).toUpperCase();
 if(map.has(normalized))throw new Error("Duplicate normalized seat code in layout "+key+": "+normalized);
 map.set(normalized,s.id);
 byLayout.set(key,map);
}
const affected=[...new Set(changes.map(s=>s.layout_id))];
const templateChanges=templates.reduce((count,t)=>count+
 (Array.isArray(t.seats)?t.seats.filter(s=>typeof s.code==="string"&&shortCode(s.code)!==s.code).length:0),0);
const beforeAssigned=new Set(assigned.map(a=>a.seat_id+"/"+a.delegate_id));
console.log(JSON.stringify({
 project,mode,layoutCount:layouts.length,seatCount:seats.length,
 assignedCount:assigned.length,affectedLayouts:affected.length,
 seatsToNormalize:changes.length,templateCount:templates.length,
 templatesToNormalize:templateChanges,collisions:0
}));
if(mode==="--apply"){
if(templateChanges>0)
 throw new Error("Templates contain legacy codes; use supabase/upgrade-seating-seat-codes-v99.sql to migrate templates atomically.");
if(affected.length!==1)
 throw new Error("Guard: expected one affected layout; received "+affected.length);
if(seats.length!==98||assigned.length!==75||changes.length!==98)
 throw new Error("Guard: live seat/assignment counts changed since approved audit; aborting.");
// Recovery copy is stored ONLY in the remote workspace; no DB data are printed.
const backupDir=resolve(".ai-bridge","backups");
mkdirSync(backupDir,{recursive:true});
const backupPath=resolve(backupDir,"seat-code-v99-"+new Date().toISOString().replace(/[:.]/g,"-")+".json");
writeFileSync(backupPath,JSON.stringify({project,createdAt:new Date().toISOString(),layouts,seats,assignments:assigned,templates},null,2),"utf8");
console.log("Backup saved privately: "+backupPath);
for(const layoutId of affected){
 const layout=layoutById.get(layoutId);
 const plan=seats.filter(s=>s.layout_id===layoutId);
 if(!plan.length||plan.length>500)throw new Error("Unexpected seat count in layout");
 // Re-validate the optimistic version directly before the atomic RPC.
 const {data:current,error:versionError}=await db.from("seating_layouts")
  .select("version").eq("id",layoutId).single();
 if(versionError||current?.version!==layout.version)throw new Error("Layout changed during preflight; abort.");
 const p_seats=plan.map(s=>({
  id:s.id,code:shortCode(s.code),zone:s.zone,rowLabel:s.row_label,
  seatNumber:s.seat_number,x:s.x,y:s.y,blocked:s.blocked,seatType:s.seat_type
 }));
 const {data:nextVersion,error}=await db.rpc("seating_save_layout_v6",{
  p_congress_id:layout.congress_id,p_layout_id:layout.id,
  p_expected_version:layout.version,p_actor:layout.created_by,
  p_title:layout.title,p_stage_label:layout.stage_label,
  p_grid_rows:layout.grid_rows,p_grid_columns:layout.grid_columns,p_seats
 });
 if(error)throw new Error("Atomic layout migration failed: "+error.message);
 if(nextVersion!==layout.version+1)
  throw new Error("Unexpected version after layout RPC: "+nextVersion);
 console.log("Atomic layout update succeeded; version="+nextVersion);
}
const [after,afterAssignments,afterLayouts]=await Promise.all([
 list("seats","id,layout_id,code,zone,row_label,seat_number"),
 list("seat_assignments","seat_id,layout_id,delegate_id"),
 list("seating_layouts","id,version")
]);
const afterAssigned=new Set(afterAssignments.map(a=>a.seat_id+"/"+a.delegate_id));
const originalIds=new Set(seats.map(s=>s.id));
if(after.length!==seats.length || after.some(s=>!originalIds.has(s.id)) ||
 after.some(s=>shortCode(s.code)!==s.code) ||
 beforeAssigned.size!==afterAssigned.size ||
 [...beforeAssigned].some(x=>!afterAssigned.has(x)) ||
 afterLayouts.some(l=>affected.includes(l.id)&&l.version!==layoutById.get(l.id).version+1))
 throw new Error("POST MIGRATION INVARIANT FAILED: inspect private backup and database NOW.");
console.log(JSON.stringify({verified:true,project,remainingPrefixed:0,seats:after.length,
 preservedAssignments:afterAssignments.length,backupPath}));
}
