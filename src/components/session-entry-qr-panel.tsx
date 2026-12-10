"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import {QRCodeSVG} from "qrcode.react";
import {Check,Clock3,Copy,Download,ExternalLink,QrCode,ShieldCheck,Smartphone} from "lucide-react";
import type {AttendanceSession} from "@/lib/types";
import {getWindowLabel,getWindowStatus} from "@/lib/attendance-window";

type Ticket={url:string;sessionName:string;refreshedAt:string;sessionId:string};
type Props={congressId:string;session:AttendanceSession|null};

/** Scoped to the BTC desk; the public-facing auditorium screen never renders a session QR. */
export function SessionEntryQrPanel({congressId,session}:Props){
 const [ticket,setTicket]=useState<Ticket|null>(null);
 const [error,setError]=useState("");
 const [copied,setCopied]=useState(false);
 const [working,setWorking]=useState(false);
 const svg=useRef<SVGSVGElement|null>(null);
 const sessionId=session?.id||"";
 const allowed=session?.qr_policy==="session"||session?.qr_policy==="both";

 const load=useCallback(async(signal:AbortSignal)=>{
  if(!sessionId||!allowed)return;
  try{
   const params=new URLSearchParams({congressId,sessionId});
   const response=await fetch("/api/attendance/session-qr?"+params.toString(),{
    cache:"no-store",credentials:"same-origin",signal
   });
   const body=await response.json() as Ticket & {error?:string};
   if(!response.ok)throw new Error(body.error||"Không tải được mã QR của phiên.");
   if(signal.aborted)return;
   setTicket({...body,sessionId});setError("");
  }catch(reason){
   if(signal.aborted)return;
   setTicket(null);
   setError(reason instanceof Error?reason.message:"Không cấp được QR của phiên.");
  }
 },[congressId,sessionId,allowed]);

 useEffect(()=>{
  const controller=new AbortController();
  // Reset immediately on a session change: never expose a QR from the previous session.
  queueMicrotask(()=>{
   if(controller.signal.aborted)return;
   setTicket(null);setError("");setCopied(false);
   if(sessionId&&allowed)void load(controller.signal);
  });
  return()=>controller.abort();
 },[sessionId,allowed,load]);

 async function copy(){
  if(!ticket||ticket.sessionId!==sessionId)return;
  try{
   await navigator.clipboard.writeText(ticket.url);
   setCopied(true);setTimeout(()=>setCopied(false),1900);
  }catch{
   window.prompt("Sao chép đường dẫn điểm danh:",ticket.url);
  }
 }

 function save(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const node=document.createElement("a");
  node.href=url;node.download=name;node.style.display="none";
  document.body.appendChild(node);node.click();node.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1200);
 }

 async function download(format:"png"|"svg"){
  if(!ticket||ticket.sessionId!==sessionId||!svg.current||working)return;
  setWorking(true);setError("");
  try{
   const clone=svg.current.cloneNode(true) as SVGSVGElement;
   clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
   clone.setAttribute("width","1200");clone.setAttribute("height","1200");
   const xml=new XMLSerializer().serializeToString(clone);
   const name="qr-diem-danh-"+sessionId.slice(0,8);
   if(format==="svg"){
    save(new Blob([xml],{type:"image/svg+xml;charset=utf-8"}),name+".svg");
    return;
   }
   const canvas=document.createElement("canvas");
   canvas.width=1200;canvas.height=1200;
   const ctx=canvas.getContext("2d");
   if(!ctx)throw new Error("Không thể tạo PNG.");
   const blobUrl=URL.createObjectURL(new Blob([xml],{type:"image/svg+xml"}));
   try{
    const image=new Image();
    await new Promise<void>((resolve,reject)=>{
     image.onload=()=>resolve();
     image.onerror=()=>reject(new Error("Không đọc được mã QR."));
     image.src=blobUrl;
    });
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,1200,1200);
    ctx.drawImage(image,0,0,1200,1200);
   }finally{URL.revokeObjectURL(blobUrl);}
   const blob=await new Promise<Blob>((resolve,reject)=>
    canvas.toBlob(value=>value?resolve(value):reject(new Error("Không tạo được ảnh QR.")),"image/png"));
   save(blob,name+".png");
  }catch(reason){
   setError(reason instanceof Error?reason.message:"Không xuất được mã QR.");
  }finally{setWorking(false);}
 }

 const valid=Boolean(ticket&&ticket.sessionId===sessionId&&allowed);
 const windowStatus=session?getWindowStatus(session):"not-configured";
 return <section aria-label="Mã QR điểm danh theo phiên tại bàn BTC" className="overflow-hidden rounded-[22px] border border-[#d7e5ed] bg-white shadow-[0_9px_28px_rgba(22,72,99,.06)]">
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5edf2] bg-[#f8fbfd] px-5 py-4">
   <div className="min-w-0">
    <h2 className="flex items-center gap-2 text-[18px] font-black text-[#174d69]"><QrCode size={20} className="text-[#0d8aaf]"/> Mã QR điểm danh phiên</h2>
    <p className="mt-1 text-[12px] text-[#678698]">Mã dành cho đại biểu tự quét bằng điện thoại; chỉ hiển thị tại bàn BTC.</p>
   </div>
   <span className={"rounded-full px-3 py-2 text-xs font-extrabold "+(windowStatus==="open"?"bg-[#e7f8ef] text-[#128268]":"bg-[#fff5e4] text-[#946a27]")}>
    {getWindowLabel(windowStatus)}
   </span>
  </div>
  {!session?<p className="px-6 py-10 text-center text-sm text-[#658398]">Chọn một phiên điểm danh để hiển thị mã QR.</p>:
  !allowed?<div className="mx-5 my-5 rounded-xl border border-[#efd8ae] bg-[#fff9ec] px-4 py-5 text-[13px] leading-6 text-[#8d692f]">
   Phiên này chỉ chấp nhận QR cá nhân. Nếu cần QR theo phiên, BTC hãy chuyển cấu hình sang “QR theo phiên” hoặc “Cả hai”.
  </div>:
  <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-center">
   <div className="mx-auto flex w-full max-w-[340px] items-center justify-center rounded-[22px] border border-[#d7e7ed] bg-[#f4f9fb] p-4">
    {valid&&ticket?<div className="aspect-square w-full rounded-[15px] bg-white p-3 shadow-[0_4px_25px_rgba(29,76,99,.09)]">
     <QRCodeSVG ref={svg} value={ticket.url} size={280} level="M" marginSize={2}
      className="h-full w-full" title={"Mã QR điểm danh "+session.name}/>
    </div>:
    <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-[15px] bg-white p-6 text-center text-[#7491a0]">
     <Clock3 size={35}/><span className="text-sm font-semibold">Đang tải mã QR của phiên…</span>
    </div>}
   </div>
   <div className="space-y-4">
    <div>
     <span className="inline-flex items-center gap-2 rounded-full border border-[#c5e8dd] bg-[#effaf5] px-3 py-1.5 text-[11px] font-extrabold text-[#127a60]"><Smartphone size={15}/> HƯỚNG DẪN ĐẠI BIỂU</span>
     <h3 className="mt-3 text-[clamp(19px,2.3vw,29px)] font-black leading-tight text-[#16445f]">Quét mã để điểm danh</h3>
     <p className="mt-2 max-w-md text-[13px] leading-6 text-[#5f7e91]">Mở camera điện thoại, quét mã QR, đăng nhập tài khoản đại biểu và xác nhận điểm danh đúng phiên.</p>
    </div>
    <div className="grid gap-2 sm:grid-cols-2">
     <button type="button" disabled={!valid||working} onClick={()=>void download("png")}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#147da2] px-3 text-xs font-extrabold text-white hover:bg-[#0a6283] disabled:opacity-45">
      <Download size={16}/> Tải ảnh PNG
     </button>
     <button type="button" disabled={!valid||working} onClick={()=>void download("svg")}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#bcd9e5] bg-[#f3f9fc] px-3 text-xs font-extrabold text-[#1c6e90] hover:bg-[#e8f4fa] disabled:opacity-45">
      <Download size={16}/> Tải SVG
     </button>
     <button type="button" disabled={!valid} onClick={()=>void copy()}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#cbdee9] bg-white px-3 text-xs font-bold text-[#245e78] hover:bg-[#f2f8fb] disabled:opacity-45">
      {copied?<Check size={16}/>:<Copy size={16}/>} {copied?"Đã sao chép":"Sao chép đường dẫn"}
     </button>
     {valid&&ticket?<a href={ticket.url} target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#cbdee9] bg-white px-3 text-xs font-bold text-[#245e78] hover:bg-[#f2f8fb]">
      <ExternalLink size={16}/> Mở trang điểm danh
     </a>:<span aria-hidden="true"/>}
    </div>
    <p className="flex items-start gap-2 rounded-xl border border-[#d8ece2] bg-[#f1faf6] px-3 py-3 text-[11px] leading-5 text-[#578074]">
     <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#159575]"/> Mã QR giữ nguyên trong phiên. Máy chủ chỉ ghi nhận khi đúng giờ, đúng phiên và tài khoản hợp lệ.
    </p>
   </div>
  </div>}
  {error&&<p role="alert" className="mx-5 mb-5 rounded-xl border border-[#f2cccc] bg-[#fff0ed] px-4 py-3 text-xs font-semibold text-[#9b433a]">{error}</p>}
  {ticket&&/https?:\/\/(?:localhost|127\.0\.0\.1)(?::|\/)/.test(ticket.url)&&<p className="mx-5 mb-5 rounded-xl border border-[#efdcb1] bg-[#fff9ea] px-4 py-3 text-xs text-[#906529]">QR đang sử dụng localhost. Hãy dùng địa chỉ LAN hoặc cấu hình SESSION_QR_BASE_URL trước khi phát mã.</p>}
 </section>;
}
