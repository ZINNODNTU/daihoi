import {NextResponse} from "next/server";
import {getSystemLogAccess} from "@/lib/system-log-access";
import {createAdminClient} from "@/lib/supabase/admin";
import {summarizeLivePresence,MONITORING_LIVE_SCAN_LIMIT,type LivePresenceRow} from "@/lib/monitoring-fast-summary";
import {MONITORING_ONLINE_WINDOW_MS,MONITORING_ACTIVE_WINDOW_MS} from "@/lib/monitoring-freshness";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const preferredRegion="bom1";
const HEADERS={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(){
 const started=Date.now();
 try{
  const access=await getSystemLogAccess();
  if(!access.user)return NextResponse.json({error:"Vui lòng đăng nhập."},{status:401,headers:HEADERS});
  if(!access.allowed)return NextResponse.json({error:"Không có quyền giám sát."},{status:403,headers:HEADERS});
  const db=createAdminClient();
  const now=Date.now();
  const scope={p_is_super:access.superAdmin,p_congress_ids:access.superAdmin?[]:access.congressIds};
  let presenceQuery=db.from("monitoring_presence_v85")
   .select("visitor_key,user_id,congress_id,actor_kind,area,last_seen_at,last_active_at,is_visible")
   .eq("is_visible",true)
   .gte("last_seen_at",new Date(now-MONITORING_ONLINE_WINDOW_MS).toISOString())
   .order("last_seen_at",{ascending:false}).limit(MONITORING_LIVE_SCAN_LIMIT+1);
  if(!access.superAdmin)presenceQuery=presenceQuery.in("congress_id",access.congressIds);
  const since=new Date(Date.now()-86_400_000).toISOString();
  let incidents=db.from("system_incidents").select("id",{count:"exact",head:true})
   .gte("last_seen_at",since).in("level",["critical","error"])
   .neq("resolution","resolved");
  if(!access.superAdmin)incidents=incidents.in("congress_id",access.congressIds);
  const [online,daily,incident]=await Promise.all([
   presenceQuery,
   db.rpc("monitoring_daily_summary_v85",scope),
   incidents
  ]);
  if(online.error||daily.error){
   const code=online.error?.code||daily.error?.code||"unknown";
   console.warn(JSON.stringify({type:"monitoring_summary_unavailable",code}));
   return NextResponse.json({error:"Chưa cài đặt hoặc chưa thể đọc dữ liệu giám sát V85."},
    {status:503,headers:HEADERS});
  }
  if(!Array.isArray(online.data)||online.data.length>MONITORING_LIVE_SCAN_LIMIT)
   return NextResponse.json({error:"Lưu lượng vượt mức tổng hợp nhanh, vui lòng kiểm tra hệ thống."},
    {status:503,headers:HEADERS});
  const overview=summarizeLivePresence(online.data as LivePresenceRow[],now,
   MONITORING_ONLINE_WINDOW_MS,MONITORING_ACTIVE_WINDOW_MS);
  const congressIds=Object.keys(overview.congresses||{})
   .filter(id=>/^[0-9a-f-]{36}$/i.test(id)).slice(0,100);
  const congressNames=new Map<string,string>();
  if(congressIds.length){
   const {data:congressRows}=await db.from("congresses").select("id,name").in("id",congressIds);
   for(const congress of congressRows||[])congressNames.set(congress.id,congress.name);
  }
  const congresses=congressIds.map(id=>({
   id,name:congressNames.get(id)||"Đại hội",online:Number(overview.congresses?.[id])||0
  })).sort((a,b)=>b.online-a.online);
  const series=Array.isArray(daily.data)?daily.data.map((row:{visit_date:string;visitors:number})=>({
   date:row.visit_date,visitors:Number(row.visitors)||0
  })):[];
  const vietNamDate=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Ho_Chi_Minh",
   year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const today=series.find(day=>day.date===vietNamDate)?.visitors||0;
  return NextResponse.json({
   checkedAt:new Date().toISOString(),
   online:Number(overview.online)||0,
   active:Number(overview.active)||0,
   sessions:Number(overview.sessions)||0,
   roles:overview.roles||{},areas:overview.areas||{},congresses,
   today,history:series,
   unresolved24h:incident.error?null:(incident.count||0),
   database:"operational",
   apiDurationMs:Date.now()-started,
   scope:access.superAdmin?"system":"congress",
   note:access.superAdmin?null:"Chỉ các lượt truy cập gắn với Đại hội được phân quyền."
  },{headers:HEADERS});
 }catch(error){
  console.warn(JSON.stringify({type:"monitoring_overview_failed",name:error instanceof Error?error.name:"unknown"}));
  return NextResponse.json({error:"Chưa thể tải trung tâm giám sát."},
   {status:503,headers:HEADERS});
 }
}