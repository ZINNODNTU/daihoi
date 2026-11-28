/** Aggregate authorized, pre-filtered presence rows on the server (no identifiers in API response).
 * Dedicated fast window avoids altering legacy SQL RPC/migration in production. */
export const MONITORING_LIVE_SCAN_LIMIT=1500;
export type LivePresenceRow={
 visitor_key:string;
 user_id:string|null;
 congress_id:string|null;
 actor_kind:string;
 area:string;
 last_seen_at:string;
 last_active_at:string|null;
 is_visible:boolean;
};
export type LiveOverview={
 online:number;active:number;sessions:number;
 roles:Record<string,number>;areas:Record<string,number>;
 congresses:Record<string,number>;
};
export function summarizeLivePresence(rows:readonly LivePresenceRow[],now:number,onlineMs:number,activeMs:number):LiveOverview{
 const liveRows=rows.filter(row=>row.is_visible&&Number.isFinite(Date.parse(row.last_seen_at))&&
  Date.parse(row.last_seen_at)>=now-onlineMs);
 const people=new Map<string,LivePresenceRow>();
 const active=new Set<string>();
 for(const row of liveRows){
  const person=row.user_id||row.visitor_key;
  const previous=people.get(person);
  if(!previous||Date.parse(row.last_seen_at)>Date.parse(previous.last_seen_at))people.set(person,row);
  if(row.last_active_at&&Date.parse(row.last_active_at)>=now-activeMs)active.add(person);
 }
 const roles:Record<string,number>={};
 const areas:Record<string,number>={};
 const congresses:Record<string,number>={};
 for(const row of people.values()){
  roles[row.actor_kind]=(roles[row.actor_kind]||0)+1;
  areas[row.area]=(areas[row.area]||0)+1;
  if(row.congress_id)congresses[row.congress_id]=(congresses[row.congress_id]||0)+1;
 }
 return {online:people.size,active:active.size,sessions:liveRows.length,roles,areas,congresses};
}
