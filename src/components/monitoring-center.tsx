"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {MonitoringOnlinePanel} from "@/components/monitoring-online-panel";
import {MONITORING_DASHBOARD_REFRESH_MS} from "@/lib/monitoring-freshness";
import {Activity,AlertTriangle,ArrowUpRight,BarChart3,Database,Eye,RefreshCw,ShieldCheck,Users,Wifi} from "lucide-react";

type Snapshot={
 checkedAt:string;online:number;active:number;sessions:number;
 roles:Record<string,number>;areas:Record<string,number>;
 today:number;history:{date:string;visitors:number}[];
 congresses:{id:string;name:string;online:number}[];
 unresolved24h:number|null;database:string;apiDurationMs:number;
 scope:"system"|"congress";note:string|null;
};
const actorLabels:Record<string,string>={
 admin:"Quản trị hệ thống",btc:"Ban Tổ chức",delegate:"Đại biểu",guest:"Khách chưa đăng nhập"
};
const areaLabels:Record<string,string>={
 home:"Trang chủ",login:"Đăng nhập",guest:"Cổng khách",delegate:"Cổng đại biểu",
 attendance:"Điểm danh",seating:"Sơ đồ ghế",bch:"Nhân sự BCH",
 documents:"Tài liệu",admin:"Quản trị",other:"Trang khác"
};
function formatCount(count:number|null|undefined){
 return typeof count==="number"&&Number.isFinite(count)?count.toLocaleString("vi-VN"):"—";
}
function dateTime(date:string){
 try{return new Date(date).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit",second:"2-digit"});}
 catch{return "—";}
}
function Stat({label,value,detail,icon:Icon}:{label:string;value:number|null;detail:string;icon:typeof Users}){
 return <article className="rounded-2xl border border-[#dae5eb] bg-white p-4 shadow-[0_3px_20px_rgba(20,54,75,.035)] sm:p-5">
  <div className="flex items-center justify-between gap-3">
   <p className="text-xs font-semibold text-[#627b8b]">{label}</p>
   <Icon size={18} className="text-[#477b97]" aria-hidden="true"/>
  </div>
  <p className="mt-3 text-[clamp(25px,3vw,37px)] font-extrabold tracking-tight text-[#17354c]">{formatCount(value)}</p>
  <p className="mt-1 text-[11px] leading-5 text-[#8296a3]">{detail}</p>
 </article>;
}
export function MonitoringCenter(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
  const inFlight=useRef(false);
 const fetchSnapshot=useCallback(async()=>{
  if(inFlight.current)return;
  inFlight.current=true;
  setRefreshing(true);
  try{
   const response=await fetch("/api/admin/monitoring/overview",{
    credentials:"same-origin",cache:"no-store",headers:{"Accept":"application/json"}
   });
   const json=await response.json() as Snapshot&{error?:string};
   if(!response.ok)throw Error(json.error||"Không đọc được dữ liệu giám sát.");
   setSnapshot(json);setError("");
  }catch(err){
   setError(err instanceof Error?err.message:"Không đọc được dữ liệu giám sát.");
  }finally{inFlight.current=false;setLoading(false);setRefreshing(false);}
 },[]);
 useEffect(()=>{
  const initial=window.setTimeout(()=>{void fetchSnapshot();},0);
  const interval=window.setInterval(()=>{
   if(document.visibilityState==="visible")void fetchSnapshot();
  },MONITORING_DASHBOARD_REFRESH_MS);
  const visible=()=>{if(document.visibilityState==="visible")void fetchSnapshot();};
  document.addEventListener("visibilitychange",visible);
  return()=>{window.clearTimeout(initial);window.clearInterval(interval);document.removeEventListener("visibilitychange",visible);};
 },[fetchSnapshot]);

 const history=snapshot?.history||[];
 const max=Math.max(1,...history.map(day=>day.visitors));
 const areas=Object.entries(snapshot?.areas||{}).filter(([,n])=>n>0)
  .sort((a,b)=>b[1]-a[1]).slice(0,9);
 const roleOrder=["delegate","btc","admin","guest"];
 const scoped=snapshot?.scope==="congress";
 return <div className="space-y-6">
  <header className="rounded-[19px] border border-[#24485b] bg-[#18394c] px-5 py-7 text-white sm:px-8">
   <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#b1cbd6]">Trung tâm điều hành / Observability</p>
   <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
    <div>
     <h1 className="text-[clamp(24px,3.5vw,37px)] font-extrabold tracking-tight">Giám sát hệ thống</h1>
     <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[#c9dbe4]">
      Trực tuyến, lưu lượng và sự cố kỹ thuật — đo bằng dữ liệu thực, không dùng số giả lập.
     </p>
    </div>
    <button type="button" onClick={()=>void fetchSnapshot()} disabled={refreshing}
     className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-semibold hover:bg-white/20 disabled:opacity-60">
     <RefreshCw size={15} className={refreshing?"animate-spin":""}/> Làm mới
    </button>
   </div>
   <div className="mt-5 flex flex-wrap gap-3 text-[11px] text-[#bad7dd]">
    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#65dab5]"/> Dữ liệu làm mới khoảng mỗi 10 giây</span>
    <span>{snapshot?"Cập nhật lúc "+dateTime(snapshot.checkedAt):"Chưa có dữ liệu"}</span>
    <span>{scoped?"Phạm vi: Đại hội được phân quyền":"Phạm vi: toàn nền tảng"}</span>
   </div>
  </header>
  {error&&<div role="alert" className="rounded-xl border border-[#e8c6bd] bg-[#fff8f5] px-4 py-3 text-sm text-[#9b4536]">
   <strong>Giám sát chưa sẵn sàng.</strong> {error} {snapshot&&"Đang hiển thị số liệu lần cập nhật gần nhất."}
  </div>}
  {loading&&!snapshot&&<div role="status" className="rounded-xl border border-[#dce7ed] bg-white p-7 text-sm text-[#607c8d]">Đang kiểm tra dữ liệu giám sát…</div>}
  {!snapshot?null:<>
   <section aria-label="Các chỉ số hệ thống" className="grid grid-cols-2 gap-3 xl:grid-cols-3">
    <Stat label="Người trực tuyến" value={snapshot.online} detail="Tab đang hiển thị, có nhịp trong 75 giây" icon={Wifi}/>
    <Stat label="Đang tương tác" value={snapshot.active} detail="Trang đang mở và hoạt động gần đây" icon={Activity}/>
    <Stat label="Phiên trình duyệt" value={snapshot.sessions} detail="Có thể nhiều hơn số người" icon={Eye}/>
    <Stat label="Khách hôm nay" value={snapshot.today} detail="Người dùng duy nhất trong ngày (giờ Việt Nam)" icon={Users}/>
    <Stat label="Sự cố chưa xử lý / 24h" value={snapshot.unresolved24h} detail="Từ nhật ký sự cố hệ thống" icon={AlertTriangle}/>
    <Stat label="Độ trễ API giám sát" value={snapshot.apiDurationMs} detail="Thời gian xử lý một lượt cập nhật, mili giây" icon={BarChart3}/>
   </section>
   <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
    <section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6">
     <h2 className="text-[15px] font-extrabold text-[#234355]">Lưu lượng truy cập 14 ngày</h2>
     <p className="mt-1 text-[12px] text-[#7d929e]">Số người dùng duy nhất mỗi ngày, không phải lượt mở trang.</p>
     {history.length===0?<p className="mt-12 text-center text-sm text-[#8297a2]">Chưa có dữ liệu thống kê.</p>:
      <div role="img" aria-label="Biểu đồ cột số người truy cập theo ngày" className="mt-7 flex h-[210px] items-end gap-2 border-b border-[#e4edf1] pb-1">
       {history.map(day=><div key={day.date} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
        <span className="text-[10px] font-semibold text-[#628095]">{day.visitors}</span>
        <div style={{height:Math.max(4,Math.round(day.visitors/max*165))}}
         className="w-full max-w-12 rounded-t-md bg-[#3b839d] transition-colors group-hover:bg-[#225a72]"/>
        <span className="truncate text-[10px] text-[#8399a5]">{day.date.slice(5).replace("-","/")}</span>
       </div>)}
      </div>}
    </section>
    <section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6">
     <h2 className="text-[15px] font-extrabold text-[#234355]">Phân loại người trực tuyến</h2>
     <p className="mt-1 text-[12px] text-[#7d929e]">Gộp nhiều thiết bị của cùng tài khoản.</p>
     <div className="mt-5 space-y-4">
      {roleOrder.map(role=>{
       const value=snapshot.roles[role]||0;
       const width=snapshot.online?Math.max(0,value/snapshot.online*100):0;
       return <div key={role}>
        <div className="mb-1.5 flex justify-between gap-3 text-[12px]">
         <span className="font-semibold text-[#4d697a]">{actorLabels[role]}</span>
         <strong className="text-[#25485b]">{formatCount(value)}</strong>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#edf3f6]">
         <div className="h-full rounded-full bg-[#3c8d9e]" style={{width:width+"%"}}/>
        </div>
       </div>;
      })}
     </div>
    </section>
   </div>
   <MonitoringOnlinePanel checkedAt={snapshot.checkedAt} online={snapshot.online}
     active={snapshot.active} guestCount={snapshot.roles.guest||0}/>
    <div className="grid gap-5 xl:grid-cols-2">
    <section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6">
     <h2 className="text-[15px] font-extrabold text-[#234355]">Các khu vực đang sử dụng</h2>
     <div className="mt-4 space-y-2">
      {areas.length===0?<p className="text-sm text-[#7d929e]">Chưa có người trực tuyến.</p>:areas.map(([area,count])=>
       <div key={area} className="flex items-center justify-between border-b border-[#eef2f4] py-2 text-[12px]">
        <span className="text-[#617d8d]">{areaLabels[area]||"Trang khác"}</span>
        <strong className="text-[#284d60]">{formatCount(count)}</strong>
       </div>)}
     </div>
    </section>
    <section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6">
     <h2 className="text-[15px] font-extrabold text-[#234355]">Sức khỏe vận hành</h2>
     <div className="mt-4 space-y-3 text-[12px]">
      <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[#617d8d]"><Database size={16}/> Supabase Database</span><strong className="text-[#1e8060]">Hoạt động</strong></div>
      <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[#617d8d]"><Activity size={16}/> API giám sát</span><strong className="text-[#1e8060]">Hoạt động</strong></div>
      <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[#617d8d]"><ShieldCheck size={16}/> Nhật ký sự cố</span><strong className={snapshot.unresolved24h===null?"text-[#9b7b4e]":"text-[#436579]"}>{snapshot.unresolved24h===null?"Không đọc được":"Đã kết nối"}</strong></div>
     </div>
     <Link href="/dashboard/system-logs" className="mt-6 inline-flex items-center gap-1 text-[12px] font-bold text-[#28738c] hover:underline">Mở nhật ký kỹ thuật <ArrowUpRight size={15}/></Link>
     {snapshot.note&&<p className="mt-4 text-[11px] leading-5 text-[#8094a0]">{snapshot.note}</p>}
    </section>
   </div>
   {snapshot.congresses.length>0&&<section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6">
    <h2 className="text-[15px] font-extrabold text-[#234355]">Người trực tuyến theo Đại hội</h2>
    <p className="mt-1 text-[12px] text-[#7d929e]">Chỉ tính phiên có thể xác định được Đại hội, không cộng thay cho tổng hệ thống.</p>
    <div className="mt-4 divide-y divide-[#eef2f4]">
     {snapshot.congresses.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
      <span className="font-semibold text-[#456578]">{item.name}</span>
      <strong className="text-[#1e657f]">{item.online} online</strong>
     </div>)}
    </div>
   </section>}
   <p className="text-[11px] leading-6 text-[#8699a4]">
    Các chỉ số online là ước lượng theo nhịp kết nối, tự hết hạn khoảng 75 giây khi mất mạng; chuyển tab/đóng trang cập nhật nhanh hơn.
    Khách chưa đăng nhập được nhận diện theo phiên trình duyệt, không phải cá nhân được xác minh.
    Không lưu IP, mật khẩu, mã QR hoặc nội dung trang trong dữ liệu giám sát.
   </p>
  </>}
 </div>;
}
