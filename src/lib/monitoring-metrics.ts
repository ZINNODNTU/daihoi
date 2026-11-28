export type MonitoringArea=
 "home"|"login"|"guest"|"delegate"|"attendance"|"seating"|"bch"|"documents"|"admin"|"other";
export type MonitoringActor="guest"|"delegate"|"btc"|"admin";
export const MONITORING_WINDOW_MS=180_000;
export const ACTIVE_WINDOW_MS=120_000;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

/** Allowlisted route grouping; no student IDs, access tokens, slugs or query strings. */
export function monitoringRoute(path:string):{area:MonitoringArea;congressId:string|null}{
 if(!path.startsWith("/")||path.length>250)return {area:"other",congressId:null};
 const bits=path.split("/").filter(Boolean);
 const congressId=bits[0]==="congresses"&&UUID.test(bits[1]||"")?bits[1]:null;
 if(bits.length===0)return {area:"home",congressId:null};
 if(bits[0]==="login")return {area:"login",congressId:null};
 if(bits[0]==="guest")return {area:"guest",congressId:null};
 if(bits[0]==="checkin")return {area:"attendance",congressId:null};
 if(bits[0]==="my-card") {
  const segment=bits[1];
  const area:MonitoringArea=segment==="checkin"?"attendance":segment==="seats"?"seating":
   segment==="bch"||segment==="bch-new"?"bch":segment==="documents"?"documents":"delegate";
  return {area,congressId:null};
 }
 if(bits[0]==="dashboard"||bits[0]==="account")return {area:"admin",congressId:null};
 if(congressId){
  const seg=bits[2];
  const area:MonitoringArea=seg?.startsWith("attendance")?"attendance":seg==="seating"?"seating":
   seg==="delegates"?"delegate":seg==="bch-candidates"||seg==="ballots"?"bch":
   seg==="documents"?"documents":"admin";
  return {area,congressId};
 }
 return {area:"other",congressId:null};
}
export type PresenceRow={
 visitor_key:string;user_id:string|null;congress_id:string|null;
 actor_kind:MonitoringActor;area:MonitoringArea;
 last_seen_at:string;last_active_at:string|null;is_visible:boolean;
};
export type DailyVisitorRow={
 visit_date:string;visitor_key:string;user_id:string|null;
 congress_id:string|null;actor_kind:MonitoringActor;
};
function personKey(row:{visitor_key:string;user_id:string|null}){
 return row.user_id?"user:"+row.user_id:"visitor:"+row.visitor_key;
}
export function liveSummary(rows:PresenceRow[],nowMs:number){
 const cutoff=nowMs-MONITORING_WINDOW_MS,activeCutoff=nowMs-ACTIVE_WINDOW_MS;
 const people=new Map<string,{row:PresenceRow;active:boolean}>();
 let onlineSessions=0;
 for(const row of rows){
  const seen=Date.parse(row.last_seen_at);
  if(!Number.isFinite(seen)||seen<cutoff)continue;
  onlineSessions++;
  const active=Boolean(row.is_visible&&row.last_active_at&&Date.parse(row.last_active_at)>=activeCutoff);
  const key=personKey(row);
  const prior=people.get(key);
  if(!prior||Date.parse(prior.row.last_seen_at)<seen)
   people.set(key,{row,active:active||Boolean(prior?.active)});
  else if(active)prior.active=true;
 }
 const roles:Record<MonitoringActor,number>={admin:0,btc:0,delegate:0,guest:0};
 const areas:Record<MonitoringArea,number>={
  home:0,login:0,guest:0,delegate:0,attendance:0,seating:0,bch:0,documents:0,admin:0,other:0
 };
 const congresses:Record<string,number>={};
 let active=0;
 for(const person of people.values()){
  roles[person.row.actor_kind]++;
  areas[person.row.area]++;
  if(person.row.congress_id)congresses[person.row.congress_id]=(congresses[person.row.congress_id]||0)+1;
  if(person.active)active++;
 }
 return {online:people.size,active,sessions:onlineSessions,roles,areas,congresses};
}
export function uniqueDaily(rows:DailyVisitorRow[]){
 const days=new Map<string,Set<string>>();
 for(const row of rows){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(row.visit_date))continue;
  const set=days.get(row.visit_date)||new Set<string>();
  set.add(personKey(row));
  days.set(row.visit_date,set);
 }
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,visitors])=>({date,visitors:visitors.size}));
}
