import {createHash,createHmac,randomUUID,timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {getAuth} from "@/lib/auth";
import {createAdminClient} from "@/lib/supabase/admin";
import {monitoringRoute,type MonitoringActor} from "@/lib/monitoring-metrics";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const preferredRegion="bom1";
const COOKIE_NAME="dh_monitor_v85";
const COOKIE_DAYS=7;
const NO_STORE={"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

function signingKey(){
 const secret=process.env.MONITORING_SIGNING_SECRET||process.env.QR_HMAC_SECRET||process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||"";
 return secret.length>=32?secret:null;
}
function signature(id:string,secret:string){
 return createHmac("sha256",secret).update("daihoi-presence-v85:"+id).digest("hex");
}
function validatedVisitor(value:string|undefined,secret:string){
 if(!value)return null;
 const [id,provided,...extra]=value.split(".");
 if(extra.length||!id||!provided||!UUID.test(id)||!/^[a-f0-9]{64}$/.test(provided))return null;
 const expected=Buffer.from(signature(id,secret),"hex");
 const actual=Buffer.from(provided,"hex");
 return expected.length===actual.length&&timingSafeEqual(expected,actual)?id:null;
}
function permittedOrigin(req:NextRequest){
 if(req.headers.get("sec-fetch-site")==="cross-site")return false;
 const origin=req.headers.get("origin");
 if(!origin)return true;
 try{
  const actual=new URL(origin);
  const expected=new URL(req.url);
  return actual.host===expected.host&&actual.protocol===expected.protocol;
 }catch{return false;}
}
export async function POST(request:NextRequest){
 // Never let development machines write statistics to production accidentally.
 if(process.env.VERCEL_ENV!=="production"&&process.env.MONITORING_ALLOW_LOCAL!=="true")
  return new NextResponse(null,{status:204,headers:NO_STORE});
 if(!permittedOrigin(request))
  return NextResponse.json({error:"Origin không hợp lệ."},{status:403,headers:NO_STORE});
 if(!request.headers.get("content-type")?.startsWith("application/json"))
  return NextResponse.json({error:"JSON bắt buộc."},{status:415,headers:NO_STORE});
 if(Number(request.headers.get("content-length")||0)>1024)
  return NextResponse.json({error:"Yêu cầu quá lớn."},{status:413,headers:NO_STORE});
 const secret=signingKey();
 if(!secret)return NextResponse.json({error:"Chưa cấu hình monitoring."},{status:503,headers:NO_STORE});
 let input:{path?:unknown;active?:unknown;visible?:unknown};
 try{input=await request.json();}catch{
  return NextResponse.json({error:"JSON không hợp lệ."},{status:400,headers:NO_STORE});
 }
 if(typeof input.path!=="string"||input.path.length>250||!/^\/[a-zA-Z0-9/_-]*$/.test(input.path))
  return NextResponse.json({error:"Trang không hợp lệ."},{status:400,headers:NO_STORE});
 const path=monitoringRoute(input.path);
 const visible=input.visible===true;
 const active=visible&&input.active===true;
 const visitorId=validatedVisitor(request.cookies.get(COOKIE_NAME)?.value,secret)||randomUUID();
 const visitorKey=createHash("sha256").update("daihoi:v85:"+visitorId).digest("hex");
 try{
  const {supabase,user}=await getAuth();
  const db=createAdminClient();
  let actorKind:MonitoringActor="guest";
  let congressId:string|null=null;
  if(user){
   actorKind="delegate";
   const profile=await supabase.from("profiles").select("platform_role").eq("id",user.id).maybeSingle();
   if(profile.data?.platform_role==="super_admin"){
    actorKind="admin";
    congressId=path.congressId;
   }else{
    const btc=await supabase.from("btc_accounts")
     .select("congress_id").eq("user_id",user.id).is("disabled_at",null).maybeSingle();
    if(!btc.error&&btc.data){
     actorKind="btc";
     congressId=btc.data.congress_id;
    }else{
     const delegate=await supabase.from("delegates").select("congress_id")
      .eq("auth_user_id",user.id).eq("is_active",true).limit(3);
     const unique=[...new Set((delegate.data||[]).map(item=>item.congress_id))];
     if(path.congressId&&unique.includes(path.congressId))congressId=path.congressId;
     else if(unique.length===1)congressId=unique[0];
    }
   }
  }
  const guestMatch=/^\/guest\/([a-z0-9-]{2,90})(?:\/|$)/i.exec(input.path);
  if(guestMatch){
   const {data:publicCongress}=await db.from("congresses").select("id")
    .eq("slug",guestMatch[1]).eq("status","live").maybeSingle();
   if(publicCongress)congressId=publicCongress.id;
  }
  const {error}=await db.rpc("monitoring_touch_v85",{
   p_visitor_key:visitorKey,p_user_id:user?.id||null,
   p_congress_id:congressId,p_actor_kind:actorKind,p_area:path.area,
   p_is_active:active,p_is_visible:visible
  });
  if(error){
   console.warn(JSON.stringify({type:"monitoring_heartbeat_unavailable",code:error.code||"unknown"}));
   return NextResponse.json({error:"Giám sát chưa sẵn sàng."},{status:503,headers:NO_STORE});
  }
  const response=new NextResponse(null,{status:204,headers:NO_STORE});
  response.cookies.set(COOKIE_NAME,visitorId+"."+signature(visitorId,secret),{
   httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",
   path:"/",maxAge:COOKIE_DAYS*86400
  });
  return response;
 }catch(error){
  console.warn(JSON.stringify({type:"monitoring_heartbeat_failed",name:error instanceof Error?error.name:"unknown"}));
  return NextResponse.json({error:"Giám sát tạm thời không khả dụng."},{status:503,headers:NO_STORE});
 }
}
