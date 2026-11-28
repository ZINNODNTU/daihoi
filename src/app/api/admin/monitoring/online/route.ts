import {NextResponse} from "next/server";
import {getSystemLogAccess} from "@/lib/system-log-access";
import {createAdminClient} from "@/lib/supabase/admin";
import {ONLINE_ACCOUNT_LIMIT,ONLINE_SESSION_SCAN_LIMIT,summarizeOnlineAccounts,type OnlinePresence} from "@/lib/monitoring-online";
import {MONITORING_ONLINE_WINDOW_MS} from "@/lib/monitoring-freshness";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const preferredRegion="bom1";
const HEADERS={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};

export async function GET(){
 try{
  const access=await getSystemLogAccess();
  if(!access.user)return NextResponse.json({error:"Vui lòng đăng nhập."},{status:401,headers:HEADERS});
  if(!access.allowed)return NextResponse.json({error:"Không có quyền xem tài khoản trực tuyến."},{status:403,headers:HEADERS});
  const db=createAdminClient();
  const now=Date.now();
  let liveQuery=db.from("monitoring_presence_v85")
   .select("user_id,congress_id,actor_kind,area,first_seen_at,last_seen_at,last_active_at,is_visible")
   .gte("last_seen_at",new Date(now-MONITORING_ONLINE_WINDOW_MS).toISOString()).eq("is_visible",true)
   .not("user_id","is",null).in("actor_kind",["admin","btc","delegate"])
   .order("last_seen_at",{ascending:false}).limit(ONLINE_SESSION_SCAN_LIMIT);
  // Scope the underlying query BEFORE the service-role client reads any records.
  if(!access.superAdmin)liveQuery=liveQuery.in("congress_id",access.congressIds);
  const presence=await liveQuery;
  if(presence.error)throw new Error("monitoring_presence_unavailable");
  const collapsed=summarizeOnlineAccounts((presence.data||[]) as OnlinePresence[],now);
  const ids=collapsed.accounts.map(account=>account.userId);
  if(!ids.length)return NextResponse.json({
   checkedAt:new Date(now).toISOString(),accounts:[],limited:false,maxAccounts:ONLINE_ACCOUNT_LIMIT
  },{headers:HEADERS});

  const congressIds=[...new Set(collapsed.accounts.map(row=>row.congressId).filter((id):id is string=>Boolean(id)))];
  const profilesQuery=db.from("profiles").select("id,full_name").in("id",ids).limit(ONLINE_ACCOUNT_LIMIT);
  let btcQuery=db.from("btc_accounts")
   .select("user_id,congress_id,full_name,login_email")
   .in("user_id",ids).is("disabled_at",null).limit(ONLINE_SESSION_SCAN_LIMIT);
  let delegatesQuery=db.from("delegates")
   .select("auth_user_id,congress_id,full_name,login_email,student_id")
   .in("auth_user_id",ids).eq("is_active",true).limit(ONLINE_SESSION_SCAN_LIMIT);
  if(!access.superAdmin){
   btcQuery=btcQuery.in("congress_id",access.congressIds);
   delegatesQuery=delegatesQuery.in("congress_id",access.congressIds);
  }
  const [profiles,btc,delegates,congresses]=await Promise.all([
   profilesQuery,btcQuery,delegatesQuery,
   congressIds.length?db.from("congresses").select("id,name").in("id",congressIds).limit(ONLINE_ACCOUNT_LIMIT):Promise.resolve({data:[],error:null})
  ]);
  if(profiles.error||btc.error||delegates.error||congresses.error)
   throw new Error("monitoring_identity_unavailable");

  const profileById=new Map((profiles.data||[]).map(row=>[row.id,row]));
  const btcByScope=new Map((btc.data||[]).map(row=>[row.user_id+"|"+row.congress_id,row]));
  const delegateByScope=new Map((delegates.data||[]).map(row=>[row.auth_user_id+"|"+row.congress_id,row]));
  const congressById=new Map((congresses.data||[]).map(row=>[row.id,row.name]));
  // BTC may see only members of their assigned congress, not unrelated logged-in visitors on public guest pages.
  const eligible=access.superAdmin?collapsed.accounts:collapsed.accounts.filter(item=>{
   const key=item.userId+"|"+item.congressId;
   return btcByScope.has(key)||delegateByScope.has(key);
  });
  const accounts=eligible.map(item=>{
   const accountKey=item.userId+"|"+item.congressId;
   const profile=profileById.get(item.userId);
   const btcAccount=btcByScope.get(accountKey);
   const delegate=delegateByScope.get(accountKey);
   const nameFromRole=item.actorKind==="btc"?btcAccount?.full_name:
    item.actorKind==="delegate"?delegate?.full_name:null;
   const email=item.actorKind==="btc"?btcAccount?.login_email:
    item.actorKind==="delegate"?delegate?.login_email:null;
   return {
    userId:item.userId,
    displayName:nameFromRole||profile?.full_name||"Tài khoản "+item.userId.slice(0,8),
    loginEmail:email||null,
    studentId:item.actorKind==="delegate"?delegate?.student_id||null:null,
    actorKind:item.actorKind,
    congressId:item.congressId,
    congressName:item.congressId?congressById.get(item.congressId)||"Đại hội":null,
    area:item.area,
    lastSeenAt:item.lastSeenAt,
    firstSeenAt:item.firstSeenAt,
    active:item.active,
    sessions:item.sessions
   };
  });
  return NextResponse.json({
   checkedAt:new Date(now).toISOString(),accounts,
   limited:collapsed.limited||Boolean(presence.data?.length===ONLINE_SESSION_SCAN_LIMIT),
   maxAccounts:ONLINE_ACCOUNT_LIMIT
  },{headers:HEADERS});
 }catch(error){
  console.warn(JSON.stringify({type:"monitoring_online_accounts_unavailable",name:error instanceof Error?error.name:"unknown"}));
  return NextResponse.json({error:"Không thể tải danh sách tài khoản trực tuyến."},{status:503,headers:HEADERS});
 }
}
