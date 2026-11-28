"use client";

import {useEffect,useMemo,useState} from "react";
import {Activity,Clock3,Eye,Search,Users,Wifi} from "lucide-react";

type Account={
 userId:string;displayName:string;loginEmail:string|null;studentId:string|null;
 actorKind:string;congressId:string|null;congressName:string|null;area:string;
 lastSeenAt:string;firstSeenAt:string;active:boolean;sessions:number;
};
type LiveResult={checkedAt:string;accounts:Account[];limited:boolean;maxAccounts:number;error?:string};
type Point={at:string;online:number;active:number};
const roles:Record<string,string>={admin:"Quản trị",btc:"Ban Tổ chức",delegate:"Đại biểu"};
const areas:Record<string,string>={
 home:"Trang chủ",login:"Đăng nhập",guest:"Cổng khách",delegate:"Đại biểu",attendance:"Điểm danh",
 seating:"Sơ đồ ghế",bch:"Nhân sự BCH",documents:"Tài liệu",admin:"Quản trị",other:"Khác"
};
const MAX_POINTS=45;
const PAGE_SIZE=15;
function showTime(value:string){
 const d=new Date(value);
 return Number.isNaN(d.getTime())?"—":d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit",second:"2-digit",timeZone:"Asia/Ho_Chi_Minh"});
}
function relativeTime(value:string,now=Date.now()){
 const delta=Math.max(0,Math.floor((now-new Date(value).getTime())/1000));
 if(!Number.isFinite(delta))return "—";
 return delta<60?`${delta} giây trước`:`${Math.floor(delta/60)} phút trước`;
}
function OnlineTrend({points}:{points:Point[]}){
 const values=points.length===1?[points[0],points[0]]:points;
 const max=Math.max(1,...values.map(point=>point.online));
 const coord=(i:number,n:number,online:number)=>{
  const x=16+i*704/Math.max(1,n-1),y=150-(online/max)*125;
  return [x,y] as const;
 };
 const polyline=values.map((p,i)=>coord(i,values.length,p.online).join(",")).join(" ");
 const last=coord(Math.max(0,values.length-1),Math.max(1,values.length),values.at(-1)?.online||0);
 return <section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6" aria-label="Biểu đồ số tài khoản online theo thời gian">
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div><h2 className="text-[15px] font-extrabold text-[#234355]">Xu hướng online trực tiếp</h2>
    <p className="mt-1 text-[12px] leading-5 text-[#7d929e]">
     Mỗi 10 giây · Biểu đồ bắt đầu từ khi bạn mở trang quản trị, không phải lịch sử trước đó.
    </p></div>
   <span className="rounded-md bg-[#eef6f8] px-3 py-1.5 text-xs font-semibold text-[#216c86]">
    {points.at(-1)?.online??0} người online
   </span>
  </div>
  <div className="mt-4">
   <svg viewBox="0 0 744 180" role="img" aria-label={`Đã ghi nhận ${points.length} mốc cập nhật, mới nhất ${points.at(-1)?.online??0} người online`} className="h-auto w-full">
    {[0,.5,1].map(f=><g key={f}><line x1="16" x2="720" y1={150-f*125} y2={150-f*125} stroke="#e4edf1" strokeDasharray="4 4"/>
     <text x="733" y={154-f*125} fontSize="11" fill="#6a8191" textAnchor="end">{Math.round(max*f)}</text></g>)}
    <polygon points={`16,150 ${polyline} 720,150`} fill="#d9eef2" opacity=".7"/>
    <polyline points={polyline} fill="none" stroke="#287c99" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
    <circle cx={last[0]} cy={last[1]} r="5" fill="#237d9e" stroke="white" strokeWidth="2"/>
   </svg>
   <div className="flex justify-between text-[11px] text-[#7c94a0]">
    <span>{points.length?showTime(points[0].at):"Chưa ghi nhận"}</span>
    <span>{points.length?showTime(points[points.length-1].at):"Chưa ghi nhận"}</span>
   </div>
  </div>
 </section>;
}
export function MonitoringOnlinePanel({checkedAt,online,active,guestCount}:{
 checkedAt:string;online:number;active:number;guestCount:number;
}){
 const [result,setResult]=useState<LiveResult|null>(null);
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(true);
 const [search,setSearch]=useState("");
 const [role,setRole]=useState("all");
 const [congress,setCongress]=useState("all");
 const [status,setStatus]=useState("all");
 const [page,setPage]=useState(1);
 const [points,setPoints]=useState<Point[]>([]);
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch("/api/admin/monitoring/online",{
     cache:"no-store",credentials:"same-origin",headers:{"Accept":"application/json"},signal:controller.signal
    });
    const json=await response.json() as LiveResult;
    if(!response.ok)throw Error(json.error||"Không đọc được tài khoản trực tuyến.");
    setResult(json);setError("");
   }catch(err){
    if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Không tải được danh sách tài khoản.");
   }finally{
    if(!controller.signal.aborted){
     setPoints(prev=>prev.at(-1)?.at===checkedAt?prev:[...prev,{at:checkedAt,online,active}].slice(-MAX_POINTS));
     setLoading(false);
    }
   }
  }
  void load();
  return()=>controller.abort();
 },[checkedAt,online,active]);
 const congresses=useMemo(()=>Array.from(
  new Map((result?.accounts||[]).filter(item=>item.congressId)
   .map(item=>[item.congressId||"",item.congressName||"Đại hội"])).entries()
 ).sort((a,b)=>a[1].localeCompare(b[1],"vi")),[result]);
 const filtered=useMemo(()=>{
  const needle=search.trim().toLocaleLowerCase("vi");
  return (result?.accounts||[]).filter(item=>
   (role==="all"||item.actorKind===role)&&
   (congress==="all"||item.congressId===congress)&&
   (status==="all"||(status==="active"?item.active:!item.active))&&
   (!needle||[item.displayName,item.loginEmail,item.studentId,item.congressName,item.userId]
    .some(value=>(value||"").toLocaleLowerCase("vi").includes(needle)))
  );
 },[result,search,role,congress,status]);
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
 const current=Math.min(page,pages);
 const visible=filtered.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE);
 const changeFilter=()=>setPage(1);
 return <div className="space-y-5">
  <OnlineTrend points={points}/>
  <section className="rounded-2xl border border-[#dae5eb] bg-white p-5 sm:p-6" aria-label="Danh sách tài khoản trực tuyến">
   <div className="flex flex-wrap items-start justify-between gap-3">
    <div><h2 className="text-[16px] font-extrabold text-[#234355]">Tài khoản đang online</h2>
     <p className="mt-1 text-[12px] leading-5 text-[#7d929e]">
      Tài khoản đã đăng nhập, có heartbeat trong 75 giây; nhiều thiết bị được gộp theo tài khoản.
     </p></div>
    <div className="inline-flex items-center gap-2 rounded-lg border border-[#d7e8e5] bg-[#f4faf8] px-3 py-2 text-xs text-[#24684f]">
     <Wifi size={15}/><strong>{result?(String(result.accounts.length)+(result.limited?"+":"")):String(Math.max(0,online-guestCount))} tài khoản xác định</strong>
     <span>· {guestCount} khách ẩn danh</span>
    </div>
   </div>
   <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <label className="relative block text-xs font-semibold text-[#516f7f]">
     Tìm kiếm tài khoản
     <Search className="absolute bottom-2.5 left-3 text-[#86a0ab]" size={16} aria-hidden="true"/>
     <input value={search} onChange={e=>{setSearch(e.target.value);changeFilter();}}
      placeholder="Họ tên, email, MSSV..." aria-label="Tìm kiếm tài khoản online"
      className="mt-1 w-full rounded-lg border border-[#d5e1e7] bg-white py-2.5 pl-9 pr-3 text-sm font-normal text-[#29485c] outline-none focus:border-[#3b839d]"/>
    </label>
    <label className="block text-xs font-semibold text-[#516f7f]">Nhóm tài khoản
     <select value={role} onChange={e=>{setRole(e.target.value);changeFilter();}}
      className="mt-1 w-full rounded-lg border border-[#d5e1e7] bg-white px-3 py-2.5 text-sm font-normal text-[#29485c]">
      <option value="all">Tất cả</option><option value="admin">Quản trị</option><option value="btc">Ban Tổ chức</option><option value="delegate">Đại biểu</option>
     </select>
    </label>
    <label className="block text-xs font-semibold text-[#516f7f]">Đại hội
     <select value={congress} onChange={e=>{setCongress(e.target.value);changeFilter();}}
      className="mt-1 w-full rounded-lg border border-[#d5e1e7] bg-white px-3 py-2.5 text-sm font-normal text-[#29485c]">
      <option value="all">Tất cả Đại hội</option>{congresses.map(([id,name])=><option key={id} value={id}>{name}</option>)}
     </select>
    </label>
    <label className="block text-xs font-semibold text-[#516f7f]">Hoạt động
     <select value={status} onChange={e=>{setStatus(e.target.value);changeFilter();}}
      className="mt-1 w-full rounded-lg border border-[#d5e1e7] bg-white px-3 py-2.5 text-sm font-normal text-[#29485c]">
      <option value="all">Tất cả online</option><option value="active">Đang tương tác</option><option value="idle">Đang mở trang</option>
     </select>
    </label>
   </div>
   {error&&<p role="alert" className="mt-4 rounded-lg border border-[#e9cfc5] bg-[#fff8f4] px-3 py-2 text-xs text-[#9f4532]">
    {error} {result&&"Đang hiển thị dữ liệu lần gần nhất."}</p>}
   {result?.limited&&<p className="mt-4 text-xs text-[#97763f]">
    Số phiên quá lớn: chỉ hiển thị {result.maxAccounts} tài khoản gần nhất. Số tổng hợp phía trên vẫn lấy từ thống kê đầy đủ.
   </p>}
   <div className="mt-4 flex items-center justify-between gap-3 text-[12px] text-[#6c8696]">
    <span>{loading&&!result?"Đang tải…":`Hiển thị ${filtered.length} tài khoản đã xác thực`}</span>
    <span>{result?`Cập nhật ${showTime(result.checkedAt)}`:"Chưa có dữ liệu"}</span>
   </div>
   {result&&filtered.length===0&&!error?
    <div className="mt-4 rounded-lg border border-dashed border-[#d9e5eb] p-7 text-center text-sm text-[#738b99]">
     Không có tài khoản nào phù hợp bộ lọc trong khoảng thời gian online.
    </div>:null}
   {visible.length>0&&<>
    <div className="mt-3 overflow-x-auto rounded-lg border border-[#e3edf1]">
     <table className="w-full min-w-[850px] border-collapse text-left text-xs">
      <thead className="bg-[#f5f9fb] text-[#587588]"><tr>
       <th scope="col" className="px-3 py-3 font-bold">Tài khoản</th>
       <th scope="col" className="px-3 py-3 font-bold">Nhóm</th>
       <th scope="col" className="px-3 py-3 font-bold">Đại hội</th>
       <th scope="col" className="px-3 py-3 font-bold">Đang xem</th>
       <th scope="col" className="px-3 py-3 font-bold">Trạng thái</th>
       <th scope="col" className="px-3 py-3 font-bold">Thiết bị</th>
       <th scope="col" className="px-3 py-3 font-bold">Nhịp cuối</th>
      </tr></thead>
      <tbody className="divide-y divide-[#eef3f5]">
       {visible.map(account=><tr key={account.userId} className="hover:bg-[#f8fbfc]">
        <td className="px-3 py-3"><strong className="block text-[#294b60]">{account.displayName}</strong>
         <span className="block max-w-48 truncate text-[11px] text-[#829aa7]">{account.loginEmail||account.studentId||account.userId.slice(0,8)}</span></td>
        <td className="px-3 py-3 text-[#506e80]">{roles[account.actorKind]||"Tài khoản"}</td>
        <td className="max-w-52 px-3 py-3 text-[#506e80]">{account.congressName||"Chưa xác định"}</td>
        <td className="px-3 py-3 text-[#506e80]">{areas[account.area]||"Trang khác"}</td>
        <td className="px-3 py-3"><span className={account.active?
         "inline-flex items-center gap-1.5 rounded-full bg-[#e4f5ec] px-2 py-1 font-semibold text-[#21704b]":
         "inline-flex items-center gap-1.5 rounded-full bg-[#f0f4f6] px-2 py-1 font-semibold text-[#607888]"}>
         <span className={account.active?"h-1.5 w-1.5 rounded-full bg-[#27a56b]":"h-1.5 w-1.5 rounded-full bg-[#8aa1af]"}/>
         {account.active?"Đang tương tác":"Đang mở trang"}</span></td>
        <td className="px-3 py-3 text-[#506e80]">{account.sessions}</td>
        <td className="px-3 py-3 text-[#506e80]" title={showTime(account.lastSeenAt)}>{relativeTime(account.lastSeenAt)}</td>
       </tr>)}
      </tbody>
     </table>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#728b99]">
     <span>Trang {current}/{pages} · {filtered.length} kết quả</span>
     <div className="flex gap-2">
      <button type="button" disabled={current===1} onClick={()=>setPage(v=>Math.max(1,v-1))}
       className="rounded-lg border border-[#d5e3e9] px-3 py-1.5 font-semibold text-[#365d71] disabled:opacity-40">Trước</button>
      <button type="button" disabled={current===pages} onClick={()=>setPage(v=>Math.min(pages,v+1))}
       className="rounded-lg border border-[#d5e3e9] px-3 py-1.5 font-semibold text-[#365d71] disabled:opacity-40">Tiếp</button>
     </div>
    </div>
   </>}
   <div className="mt-5 border-t border-[#edf2f4] pt-3 text-[11px] leading-5 text-[#8aa0aa]">
    <span className="inline-flex items-center gap-1"><Users size={13}/> Chỉ hiển thị người có tài khoản đăng nhập.</span>
    {" "}<span className="inline-flex items-center gap-1"><Eye size={13}/> Khách ẩn danh chỉ được tính tổng.</span>
    {" "}<span className="inline-flex items-center gap-1"><Clock3 size={13}/> Nếu mất kết nối, trạng thái tự hết hạn sau khoảng 75 giây.</span>
    {" "}<span className="inline-flex items-center gap-1"><Activity size={13}/> Không thu thập địa chỉ IP hoặc nội dung truy cập.</span>
   </div>
  </section>
 </div>;
}