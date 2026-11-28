/**
 * Read-only model for live authenticated sessions.
 * Guest sessions have no verified identity and are never included in this list.
 * Must only be called with presence rows already scoped to the requesting admin.
 */
export type OnlinePresence = {
 user_id:string|null;
 congress_id:string|null;
 actor_kind:string;
 area:string;
 first_seen_at:string;
 last_seen_at:string;
 last_active_at:string|null;
 is_visible:boolean;
};
export type OnlineAccountState = {
 userId:string;
 congressId:string|null;
 actorKind:string;
 area:string;
 firstSeenAt:string;
 lastSeenAt:string;
 active:boolean;
 sessions:number;
};
import {MONITORING_ONLINE_WINDOW_MS,MONITORING_ACTIVE_WINDOW_MS} from "@/lib/monitoring-freshness";
const ONLINE_MS=MONITORING_ONLINE_WINDOW_MS;
const ACTIVE_MS=MONITORING_ACTIVE_WINDOW_MS;
export const ONLINE_ACCOUNT_LIMIT=250;
export const ONLINE_SESSION_SCAN_LIMIT=800;
export function summarizeOnlineAccounts(
 rows:readonly OnlinePresence[],now=Date.now(),max=ONLINE_ACCOUNT_LIMIT
):{accounts:OnlineAccountState[];limited:boolean}{
 const people=new Map<string,OnlineAccountState>();
 for(const row of rows){
  if(!row.user_id || !row.is_visible || !Number.isFinite(Date.parse(row.last_seen_at)) ||
   Date.parse(row.last_seen_at)<now-ONLINE_MS)continue;
  const active=Boolean(row.is_visible && row.last_active_at &&
   Date.parse(row.last_active_at)>=now-ACTIVE_MS);
  const old=people.get(row.user_id);
  if(!old){
   people.set(row.user_id,{
    userId:row.user_id,congressId:row.congress_id,actorKind:row.actor_kind,
    area:row.area,firstSeenAt:row.first_seen_at,lastSeenAt:row.last_seen_at,
    active,sessions:1
   });
   continue;
  }
  old.sessions++;
  old.active=old.active||active;
  if(Date.parse(row.first_seen_at)<Date.parse(old.firstSeenAt))old.firstSeenAt=row.first_seen_at;
  if(Date.parse(row.last_seen_at)>Date.parse(old.lastSeenAt)){
   old.lastSeenAt=row.last_seen_at;
   old.congressId=row.congress_id;
   old.actorKind=row.actor_kind;
   old.area=row.area;
  }
 }
 const accounts=[...people.values()].sort((a,b)=>Date.parse(b.lastSeenAt)-Date.parse(a.lastSeenAt));
 return {accounts:accounts.slice(0,max),limited:accounts.length>max};
}
