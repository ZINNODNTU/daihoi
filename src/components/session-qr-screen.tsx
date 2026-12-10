"use client";

import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {QRCodeSVG} from "qrcode.react";
import {BrandMark,type CongressKind} from "@/components/brand-mark";
import {
 ArrowLeft,Check,Clock3,Copy,Download,ExternalLink,Maximize2,Minimize2,
 UserRoundCheck,QrCode,ShieldCheck,Smartphone,X
} from "lucide-react";
import type {AttendanceSession} from "@/lib/types";
import {computeLiveSummary} from "@/lib/attendance-live";
import {ProjectionWelcome,ProjectionSeatingMap,ProjectionArrivalQueue} from "@/components/attendance-projection";
import {useAttendanceLive} from "@/components/use-attendance-live";
import {displayTime} from "@/lib/attendance-report";
import {getWindowStatus,getWindowLabel} from "@/lib/attendance-window";

type Props={congressId:string;sessions:AttendanceSession[];initialSessionId:string;congressName:string;congressKind?:CongressKind};
type Ticket={url:string;sessionName:string;refreshedAt:string};

export function SessionQrScreen({congressId,sessions,initialSessionId,congressName,congressKind="doan"}:Props){
 const [sessionId,setSessionId]=useState(initialSessionId);
 const [ticket,setTicket]=useState<Ticket|null>(null);
 const {data:liveData,featured,waiting,error:liveError,connection}=useAttendanceLive(congressId,sessionId);
 const [error,setError]=useState("");
 const [clock,setClock]=useState(Date.now);
 const [full,setFull]=useState(false);
 const [downloadOpen,setDownloadOpen]=useState(false);
 const [copied,setCopied]=useState(false);
 const selectedRef=useRef(initialSessionId);
 const screen=useRef<HTMLElement>(null);
 const qrSvg=useRef<SVGSVGElement>(null);
 const base="/congresses/"+congressId+"/attendance";
 const session=sessions.find(s=>s.id===sessionId);
 const status=session?getWindowStatus(session,new Date(clock)):"not-configured";
 const allowed=Boolean(session&&(session.qr_policy==="both"||session.qr_policy==="session"));
 const visible=Boolean(ticket&&allowed);
 const canScan=visible&&status==="open";
 const summary=useMemo(()=>liveData?computeLiveSummary(liveData):null,[liveData]);
 // Clock ticks must not rerender a 500-seat map or reload the greeting portrait.
 const welcomeView=useMemo(()=>
  <ProjectionWelcome data={liveData} congressName={congressName} compact featured={featured} congressKind={congressKind}/>,
  [liveData,congressName,featured,congressKind]);
 const queueView=useMemo(()=><ProjectionArrivalQueue data={liveData} waiting={waiting} congressKind={congressKind}/>,
  [liveData,waiting,congressKind]);
 const seatingView=useMemo(()=>
  <ProjectionSeatingMap data={liveData} congressId={congressId} compact featuredDelegateId={featured?.delegate_id}/>,
  [liveData,congressId,featured?.delegate_id]);
 const localQr=Boolean(ticket&&/https?:\/\/(?:localhost|127\.0\.0\.1)(?::|\/)/.test(ticket.url));

 const loadTicket=useCallback(async()=>{
  if(!sessionId){setTicket(null);return;}
  try{
   const q=new URLSearchParams({congressId,sessionId});
   const response=await fetch("/api/attendance/session-qr?"+q.toString(),{
    cache:"no-store",credentials:"same-origin"
   });
   const body=await response.json();
   if(!response.ok)throw new Error(body.error||"Không lấy được QR của phiên.");
   if(selectedRef.current!==sessionId)return;
   setTicket(body as Ticket);setError("");
  }catch(e){
   if(selectedRef.current!==sessionId)return;
   setTicket(null);setError(e instanceof Error?e.message:"Không cấp được QR phiên.");
  }
 },[congressId,sessionId]);
 useEffect(()=>{queueMicrotask(()=>void loadTicket());},[loadTicket]);
 useEffect(()=>{
  const interval=setInterval(()=>setClock(Date.now()),1000);
  return()=>clearInterval(interval);
 },[]);
 useEffect(()=>{
  const changed=()=>setFull(Boolean(document.fullscreenElement));
  document.addEventListener("fullscreenchange",changed);
  return()=>document.removeEventListener("fullscreenchange",changed);
 },[]);
 useEffect(()=>{
  if(!downloadOpen)return;
  const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setDownloadOpen(false);};
  document.addEventListener("keydown",close);
  return()=>document.removeEventListener("keydown",close);
 },[downloadOpen]);

 async function toggleFullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await screen.current?.requestFullscreen();
  }catch{setError("Trình duyệt không cho phép bật chế độ toàn màn hình.");}
 }
 async function copy(){
  if(!ticket)return;
  try{
   if(!navigator.clipboard?.writeText)throw new Error("Clipboard không khả dụng");
   await navigator.clipboard.writeText(ticket.url);
   setCopied(true);window.setTimeout(()=>setCopied(false),2000);
  }catch{window.prompt("Sao chép đường dẫn điểm danh:",ticket.url);}
 }
 function save(blob:Blob,filename:string){
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;a.download=filename;a.style.display="none";
  document.body.appendChild(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 async function downloadQr(format:"png"|"svg"){
  if(!visible||!qrSvg.current)return;
  try{
   const node=qrSvg.current.cloneNode(true) as SVGSVGElement;
   node.setAttribute("xmlns","http://www.w3.org/2000/svg");
   node.setAttribute("width","1200");node.setAttribute("height","1200");
   const xml=new XMLSerializer().serializeToString(node);
   const file="qr-diem-danh-"+(session?.name||"phien").normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9-]+/g,"-").slice(0,40)
    +"-"+sessionId.slice(0,8);
   if(format==="svg"){
    save(new Blob([xml],{type:"image/svg+xml;charset=utf-8"}),file+".svg");
   }else{
    const canvas=document.createElement("canvas");
    canvas.width=1200;canvas.height=1200;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Không thể xuất hình QR.");
    const img=new window.Image();
    const svgUrl=URL.createObjectURL(new Blob([xml],{type:"image/svg+xml"}));
    try{
     await new Promise<void>((resolve,reject)=>{
      img.onload=()=>resolve();img.onerror=()=>reject(new Error("Không đọc được QR."));
      img.src=svgUrl;
     });
     ctx.fillStyle="#ffffff";ctx.fillRect(0,0,1200,1200);
     ctx.drawImage(img,0,0,1200,1200);
    }finally{URL.revokeObjectURL(svgUrl);}
    const png=await new Promise<Blob>((resolve,reject)=>
     canvas.toBlob(b=>b?resolve(b):reject(new Error("Không tạo được PNG.")),"image/png"));
    save(png,file+".png");
   }
   setError("");setDownloadOpen(false);
  }catch(e){setError(e instanceof Error?e.message:"Không tải xuống được QR.");}
 }

 return <div className="mx-auto max-w-[1780px] space-y-5">
  <div className="flex flex-wrap items-start justify-between gap-4">
   <div>
    <p className="page-kicker">TRUNG TÂM ĐIỂM DANH · MÀN HÌNH TRÌNH CHIẾU</p>
    <h1 className="page-title mt-2">Màn hình điểm danh đại biểu</h1>
    <p className="page-description mt-2">Theo dõi đại biểu đến dự, hiển thị QR và sơ đồ hội trường theo thời gian thực.</p>
   </div>
   <div className="flex flex-wrap gap-2">
    <Link className="btn btn-secondary" href={base}><ArrowLeft size={16}/> Quản lý phiên</Link>
    <Link className="btn btn-secondary" href={base+"/desk?sessionId="+sessionId}><UserRoundCheck size={16}/> Quét tại bàn BTC</Link>
   </div>
  </div>

  <div className="flex flex-wrap items-end justify-between gap-4 rounded-[18px] border border-[#d8e7ef] bg-white p-4 shadow-sm sm:px-6 sm:py-4">
   <div className="w-full min-w-0 sm:w-auto sm:min-w-[360px] sm:max-w-[600px] sm:flex-1">
    <label className="block text-xs font-bold text-[#516f81]" htmlFor="projection-session">Phiên điểm danh đang trình chiếu</label>
    <select id="projection-session" className="field mt-2 w-full" value={sessionId}
     onChange={e=>{selectedRef.current=e.target.value;setSessionId(e.target.value);
      setTicket(null);setError("");setDownloadOpen(false);}}>
     {!sessions.length&&<option value="">Chưa có phiên điểm danh</option>}
     {sessions.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
   </div>
   {session&&<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#617d8d]">
    <span><Clock3 size={14} className="mr-1 inline"/> {displayTime(session.starts_at)} – {displayTime(session.ends_at)}</span>
    <span className={"rounded-full px-3 py-1.5 font-bold "+(canScan?"bg-[#e1f7ec] text-[#167853]":"bg-[#fff4dc] text-[#946d2d]")}>
     {getWindowLabel(status)}
    </span>
   </div>}
  </div>

  <section ref={screen} className="projection-stage projection-stage--daylight relative isolate overflow-x-hidden overflow-y-auto rounded-[26px] border border-[#cbdfea] bg-[#f2f8fc] text-[#173d55] shadow-[0_24px_70px_rgba(27,72,102,.13)] fullscreen:h-dvh fullscreen:rounded-none fullscreen:border-0">
   <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_0%_5%,rgba(174,217,238,.36),transparent_42%),radial-gradient(ellipse_at_100%_75%,rgba(194,233,219,.28),transparent_46%)]"/>
   <div aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 h-1 w-full bg-gradient-to-r from-[#097ca5] via-[#1aa6a0] to-[#e0ba70]"/>
   <header className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#dce9f1] bg-white/95 px-4 py-3.5 sm:px-6 xl:px-8">
    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
     <BrandMark kind={congressKind} className="!h-[54px] !w-[54px] !flex-[0_0_54px] !rounded-2xl !border-[#d7e6ef] !bg-white !p-1.5 !shadow-sm sm:!h-[64px] sm:!w-[64px] sm:!flex-[0_0_64px]"/>
     <div className="min-w-0">
      <p className="break-words text-[10px] font-extrabold uppercase tracking-[.11em] text-[#247d95] sm:text-[12px]">{congressName}</p>
      <h2 className="mt-1 break-words text-[clamp(17px,1.8vw,26px)] font-black leading-[1.25] tracking-[-.025em] text-[#163b56]">{session?.name||"Chưa chọn phiên điểm danh"}</h2>
      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[#8ba5b4]">HỆ THỐNG ĐIỂM DANH ĐẠI HỘI</p>
     </div>
    </div>
    <div className="flex shrink-0 flex-wrap items-center gap-2">
     <span className="inline-flex items-center gap-2 rounded-full border border-[#c0e8da] bg-[#eafaf2] px-3 py-2 text-[11px] font-extrabold text-[#13785c]">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#19ae78] shadow-[0_0_0_3px_#d1f3e2]"/>
      ĐANG TRỰC TIẾP
     </span>
     <span className="hidden rounded-xl border border-[#dbe8f1] bg-[#f7fbfd] px-3 py-2 text-[14px] font-black tabular-nums text-[#2d607e] md:inline-flex" aria-label="Giờ hiện tại">
      {new Date(clock).toLocaleTimeString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",hour12:false})}
     </span>
     <button type="button" onClick={()=>void toggleFullscreen()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#cbdfe9] bg-white px-3.5 text-[12px] font-extrabold text-[#245e7b] shadow-sm transition-colors hover:border-[#7cb5ca] hover:bg-[#eff8fc]">
      {full?<Minimize2 size={16}/>:<Maximize2 size={16}/>}
      {full?"Thoát toàn màn hình":"Chiếu toàn màn hình"}
     </button>
    </div>
   </header>

   <div className="relative grid grid-cols-3 gap-2 border-b border-[#dbe9f1] bg-[#edf5f9]/75 px-3 py-3 sm:gap-3 sm:px-6 sm:py-4 xl:px-8" aria-label="Tình hình điểm danh">
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[#d9e5ed] bg-white px-3 py-3 shadow-[0_4px_18px_rgba(23,68,97,.04)] sm:px-5">
     <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#7caecb]"/>
     <p className="text-[10px] font-extrabold uppercase tracking-[.04em] text-[#657f90] sm:text-[12px]">Tổng đại biểu</p>
     <p className="mt-1 text-[clamp(25px,3vw,45px)] font-black tabular-nums tracking-[-.04em] text-[#183d5a]">{summary?.total||0}</p>
     <p className="hidden text-[11px] font-semibold text-[#8aa1ae] sm:block">Theo danh sách Đại hội</p>
    </div>
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[#c9e8df] bg-white px-3 py-3 shadow-[0_4px_18px_rgba(23,68,97,.04)] sm:px-5">
     <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#21a78b]"/>
     <p className="text-[10px] font-extrabold uppercase tracking-[.04em] text-[#567c74] sm:text-[12px]">Đã tham dự</p>
     <p className="mt-1 text-[clamp(25px,3vw,45px)] font-black tabular-nums tracking-[-.04em] text-[#0c8c74]">{summary?.present||0}</p>
     <p className="hidden text-[11px] font-semibold text-[#6a9c91] sm:block">Đã ghi nhận điểm danh</p>
    </div>
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[#d2e6f6] bg-white px-3 py-3 shadow-[0_4px_18px_rgba(23,68,97,.04)] sm:px-5">
     <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#288cc1]"/>
     <p className="text-[10px] font-extrabold uppercase tracking-[.04em] text-[#657f90] sm:text-[12px]">Tỷ lệ tham dự</p>
     <p className="mt-1 text-[clamp(25px,3vw,45px)] font-black tabular-nums tracking-[-.04em] text-[#217eb0]">{summary?.percentage||0}<span className="ml-1 text-[clamp(12px,1.5vw,21px)]">%</span></p>
     <p className="hidden text-[11px] font-semibold text-[#83a0b1] sm:block">Cập nhật theo thời gian thực</p>
    </div>
    <div className="col-span-3 mt-1 h-2 overflow-hidden rounded-full bg-[#d8e9ef]"
     role="progressbar" aria-label="Tiến độ điểm danh"
     aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary?.percentage??0}>
     <div className="h-full rounded-full bg-gradient-to-r from-[#1ca994] via-[#24a9b0] to-[#2189b8] transition-[width] duration-700 motion-reduce:transition-none"
      style={{width:(summary?.percentage??0)+"%"}}/>
    </div>
   </div>

   <div className="projection-operations relative min-h-0 min-w-0 items-stretch gap-3 p-3 sm:gap-4 sm:p-4 xl:gap-5 xl:p-5" data-projection-section="attendance-operations" data-projection-layout="welcome-qr-left-seating-right">
    <div className="flex min-w-0 flex-col gap-3 sm:gap-4" data-projection-column="welcome-and-qr">
     <div className="min-w-0" data-projection-section="latest-delegate">{welcomeView}</div>

     <div className="flex min-w-0 flex-col gap-3" data-projection-section="session-qr">
      <div className="flex min-h-0 flex-col overflow-hidden rounded-[22px] border border-[#d5e5ed] bg-white p-4 shadow-[0_12px_34px_rgba(20,74,106,.07)] sm:p-5">
       <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e4edf3] pb-3">
        <span className="flex items-center gap-2 text-[14px] font-extrabold tracking-[.03em] text-[#194f70]">
         <span className="rounded-xl bg-[#eaf6fb] p-2 text-[#1686b2]"><QrCode size={19}/></span> MÃ QR ĐIỂM DANH
        </span>
        <span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-bold "+(canScan?"border-[#caead9] bg-[#ecfaf3] text-[#128364]":"border-[#f2ddbb] bg-[#fff8ea] text-[#947137]")}>
         <span aria-hidden="true" className={"h-2 w-2 rounded-full "+(canScan?"bg-[#23b580]":"bg-[#d8a34e]")}/>
         {canScan?"Đang nhận điểm danh":"Ngoài giờ điểm danh"}
        </span>
       </div>
       <div className="flex flex-1 items-center justify-center rounded-[18px] bg-[linear-gradient(145deg,#f5fafd,#eef8f7)] px-3 py-3">
        <button type="button" disabled={!visible} onClick={()=>setDownloadOpen(true)}
         title="Nhấn mã QR để tải ảnh PNG hoặc SVG" aria-label="Mở tùy chọn tải xuống mã QR của phiên"
         className="projection-qr-clickable group flex aspect-square w-[min(72vw,310px)] shrink-0 items-center justify-center rounded-[19px] border-[6px] border-white bg-white p-2.5 shadow-[0_7px_26px_rgba(32,95,123,.13),0_0_0_1px_#d9e8ee] outline-offset-4 transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-default disabled:hover:translate-y-0 sm:w-[310px]">
         {visible&&ticket?
          <QRCodeSVG ref={qrSvg} value={ticket.url} size={256} level="M" marginSize={2}
           className="h-full w-full" title={"QR điểm danh "+session?.name}/>:
          <div className="flex max-w-[240px] flex-col items-center gap-3 text-center text-[#7c96a3]">
           <Clock3 size={42}/>
           <p className="text-sm font-bold leading-6">Đang tải mã QR hoặc phiên chưa cho phép QR theo phiên.</p>
          </div>}
        </button>
       </div>
       <p className="mt-3 text-center text-[13px] font-black tracking-[.04em] text-[#144d6a]">{visible?"ĐƯA CAMERA ĐIỆN THOẠI VÀO MÃ QR":"ĐANG CHỜ KÍCH HOẠT QR"}</p>
       <p className="mt-1 text-center text-[12px] leading-5 text-[#698899]">{visible?"Đăng nhập tài khoản đại biểu để hệ thống ghi nhận đúng phiên.":"Chọn phiên cho phép điểm danh bằng QR."}</p>
       <div className="projection-qr-actions mt-3 grid grid-cols-2 gap-2">
        <button type="button" disabled={!visible} onClick={()=>setDownloadOpen(true)}
         className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#127ea3] px-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#096a8d] disabled:opacity-50">
         <Download size={16}/> Tải mã QR
        </button>
        <button type="button" disabled={!visible} onClick={()=>void copy()}
         className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#c9dfe9] bg-[#f6fbfd] px-3 text-xs font-bold text-[#245f7c] hover:bg-[#ecf7fb] disabled:opacity-50">
         {copied?<Check size={15}/>:<Copy size={15}/>} {copied?"Đã sao chép":"Sao chép liên kết"}
        </button>
       </div>
       <div className="projection-qr-note mt-3 flex items-start gap-2 rounded-xl border border-[#dceee8] bg-[#f3faf7] px-3 py-2.5 text-[11px] leading-5 text-[#537e72]">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#1a9f7d]"/>
        QR giữ nguyên trong phiên. Chỉ tài khoản đại biểu hợp lệ mới có thể điểm danh khi phiên đang mở.
       </div>
      </div>
      {error&&<p role="alert" className="rounded-xl border border-[#f2cac7] bg-[#fff2ef] px-4 py-3 text-xs font-semibold text-[#a44b42]">{error}</p>}
      {localQr&&<p role="status" className="rounded-xl border border-[#efd9aa] bg-[#fff8e7] px-4 py-3 text-xs leading-5 text-[#906929]">
       Liên kết QR đang dùng localhost. Hãy mở trang bằng IP LAN hoặc cấu hình SESSION_QR_BASE_URL trước khi phát mã cho đại biểu.
      </p>}
     </div>

     <div data-projection-section="arrival-queue" data-has-waiting={waiting.length>0}>{queueView}</div>
    </div>

    <div className="min-w-0" data-projection-section="seat-map">
     {seatingView}
     {liveError&&<p role="status" className="mt-3 rounded-xl border border-[#efd8af] bg-[#fff7e7] px-4 py-3 text-xs font-semibold text-[#956927]">Sơ đồ chưa cập nhật: {liveError}</p>}
    </div>
   </div>

   <footer className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#dce8f0] bg-white px-5 py-3 text-center text-[11px] font-semibold text-[#5d7c8c] sm:px-7">
    <span className="inline-flex items-center gap-1.5"><Smartphone size={15}/> Đại biểu quét bằng điện thoại và đăng nhập tài khoản cá nhân</span>
    <span className="inline-flex items-center gap-2"><span aria-hidden="true" className={"h-2 w-2 rounded-full "+(connection==="realtime"?"bg-[#24ae81]":"bg-[#e9ad45]")}/>{connection==="realtime"?"Realtime đang kết nối · cập nhật tức thời":"Đang tự đồng bộ dự phòng"}</span>
   </footer>

   {downloadOpen&&visible&&<div role="presentation" onMouseDown={e=>{
    if(e.target===e.currentTarget)setDownloadOpen(false);
   }} className="fixed inset-0 z-[90] flex items-center justify-center bg-[#081f2d]/75 p-4 backdrop-blur-[3px]">
    <div role="dialog" aria-modal="true" aria-labelledby="qr-download-title"
     className="w-full max-w-[410px] rounded-[18px] border border-[#e4eef1] bg-white p-5 text-[#214a5e] shadow-[0_25px_70px_rgba(0,0,0,.24)] sm:p-6">
     <div className="flex items-start justify-between gap-4">
      <div>
       <h3 id="qr-download-title" className="text-lg font-extrabold">Tải mã QR của phiên</h3>
       <p className="mt-1 text-xs leading-5 text-[#668798]">Mã giữ nguyên trong suốt phiên, phù hợp để trình chiếu hoặc in ra giấy.</p>
      </div>
      <button type="button" aria-label="Đóng" onClick={()=>setDownloadOpen(false)}
       className="rounded-lg p-1.5 text-[#6b8997] hover:bg-[#eef4f7]"><X size={19}/></button>
     </div>
     <div className="my-5 flex justify-center rounded-xl bg-[#f3f7f8] p-4">
      {ticket&&<QRCodeSVG value={ticket.url} size={194} level="M" marginSize={2}/>}
     </div>
     <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={()=>void downloadQr("png")}
       className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0c596e] px-3 text-xs font-bold text-white hover:bg-[#0b4658]">
       <Download size={16}/> Tải PNG
      </button>
      <button type="button" onClick={()=>void downloadQr("svg")}
       className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#bdd4db] px-3 text-xs font-bold text-[#1a5c70] hover:bg-[#ecf5f7]">
       <Download size={16}/> Tải SVG
      </button>
     </div>
     {ticket&&<a href={ticket.url} target="_blank" rel="noopener noreferrer"
      className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#27819c] hover:underline">
      <ExternalLink size={14}/> Mở đường dẫn điểm danh
     </a>}
    </div>
   </div>}
  </section>
 </div>;
}