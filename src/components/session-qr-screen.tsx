"use client";

import {useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {BrandMark,type CongressKind} from "@/components/brand-mark";
import {ArrowLeft,Clock3,Maximize2,Minimize2,UserRoundCheck,Smartphone} from "lucide-react";
import type {AttendanceSession} from "@/lib/types";
import {computeLiveSummary} from "@/lib/attendance-live";
import {ProjectionWelcome,ProjectionSeatingMap} from "@/components/attendance-projection";
import {useAttendanceLive} from "@/components/use-attendance-live";
import {displayTime} from "@/lib/attendance-report";
import {getWindowStatus,getWindowLabel} from "@/lib/attendance-window";

type Props={congressId:string;sessions:AttendanceSession[];initialSessionId:string;congressName:string;congressKind?:CongressKind};

export function SessionQrScreen({congressId,sessions,initialSessionId,congressName,congressKind="doan"}:Props){
 const [sessionId,setSessionId]=useState(initialSessionId);
 const {data:liveData,featured,error:liveError,connection}=useAttendanceLive(congressId,sessionId);
 const [clock,setClock]=useState(Date.now);
 const [full,setFull]=useState(false);
 const screen=useRef<HTMLElement>(null);
 const base="/congresses/"+congressId+"/attendance";
 const session=sessions.find(s=>s.id===sessionId);
 const status=session?getWindowStatus(session,new Date(clock)):"not-configured";
 const canScan=status==="open";
 const summary=useMemo(()=>liveData?computeLiveSummary(liveData):null,[liveData]);
 const welcomeView=useMemo(()=>
  <ProjectionWelcome data={liveData} congressName={congressName} compact featured={featured} congressKind={congressKind}/>,
  [liveData,congressName,featured,congressKind]);
 const seatingView=useMemo(()=>
  <ProjectionSeatingMap data={liveData} congressId={congressId} compact featuredDelegateId={featured?.delegate_id}/>,
  [liveData,congressId,featured?.delegate_id]);
 useEffect(()=>{
  const timer=setInterval(()=>setClock(Date.now()),1000);
  return()=>clearInterval(timer);
 },[]);
 useEffect(()=>{
  const listener=()=>setFull(Boolean(document.fullscreenElement));
  document.addEventListener("fullscreenchange",listener);
  return()=>document.removeEventListener("fullscreenchange",listener);
 },[]);
 async function toggleFullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await screen.current?.requestFullscreen();
  }catch{/* Fullscreen optional on embedded projection screens. */}
 }

 return <div className="mx-auto max-w-[1780px] space-y-5">
  <div className="flex flex-wrap items-start justify-between gap-4">
   <div>
    <p className="page-kicker">TRUNG TÂM ĐIỂM DANH · MÀN HÌNH TRÌNH CHIẾU</p>
    <h1 className="page-title mt-2">Màn hình điểm danh đại biểu</h1>
    <p className="page-description mt-2">Theo dõi đại biểu vừa đến và sơ đồ hội trường theo thời gian thực. QR được quản lý tại bàn BTC.</p>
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
     onChange={e=>setSessionId(e.target.value)}>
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
     <p className="text-[10px] font-extrabold uppercase tracking-[.04em] text-[#657f90] sm:text-[12px]">Tổng đại biểu chính thức</p>
     <p className="mt-1 text-[clamp(25px,3vw,45px)] font-black tabular-nums tracking-[-.04em] text-[#183d5a]">{summary?.total||0}</p>
     <p className="hidden text-[11px] font-semibold text-[#8aa1ae] sm:block">Không tính khách mời, dự khuyết</p>
    </div>
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[#c9e8df] bg-white px-3 py-3 shadow-[0_4px_18px_rgba(23,68,97,.04)] sm:px-5">
     <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#21a78b]"/>
     <p className="text-[10px] font-extrabold uppercase tracking-[.04em] text-[#567c74] sm:text-[12px]">Đã tham dự</p>
     <p className="mt-1 text-[clamp(25px,3vw,45px)] font-black tabular-nums tracking-[-.04em] text-[#0c8c74]">{summary?.present||0}</p>
     <p className="hidden text-[11px] font-semibold text-[#6a9c91] sm:block">Đại biểu chính thức đã đến</p>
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

   <div className="projection-operations relative min-h-0 min-w-0 items-stretch gap-3 p-3 sm:gap-4 sm:p-4 xl:gap-5 xl:p-5"
    data-projection-section="attendance-operations" data-projection-layout="welcome-left-seating-right">
    <div className="flex min-w-0 flex-col justify-center gap-4" data-projection-column="welcome-only">
     <div className="min-w-0" data-projection-section="latest-delegate">{welcomeView}</div>
     <div className="flex flex-wrap items-center gap-2 rounded-[17px] border border-[#d9e9ef] bg-white/90 px-5 py-3 text-[12px] font-semibold text-[#64859a]">
      <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#28ad88]"/>
      <span>Tự động chào mừng đại biểu mới nhất khi có lượt điểm danh thành công</span>
     </div>
    </div>
    <div className="min-w-0" data-projection-section="seat-map">
     {seatingView}
     {liveError&&<p role="status" className="mt-3 rounded-xl border border-[#efd8af] bg-[#fff7e7] px-4 py-3 text-xs font-semibold text-[#956927]">Sơ đồ chưa cập nhật: {liveError}</p>}
    </div>
   </div>

   <footer className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#dce8f0] bg-white px-5 py-3 text-center text-[11px] font-semibold text-[#5d7c8c] sm:px-7">
    <span className="inline-flex items-center gap-1.5"><Smartphone size={15}/> Mã QR phiên và máy quét được quản lý tại bàn BTC</span>
    <span className="inline-flex items-center gap-2"><span aria-hidden="true" className={"h-2 w-2 rounded-full "+(connection==="realtime"?"bg-[#24ae81]":"bg-[#e9ad45]")}/>{connection==="realtime"?"Realtime đang kết nối · cập nhật tức thời":"Đang tự đồng bộ dự phòng"}</span>
   </footer>

  </section>
 </div>;
}