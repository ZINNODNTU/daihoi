"use client";

import {useEffect,useRef,useState} from "react";
import {Armchair,CheckCircle2,Clock3,Maximize2,Minimize2,Users,ScanLine} from "lucide-react";
import {DelegatePortrait} from "@/components/delegate-portrait";
import type {CongressKind} from "@/components/brand-mark";
import type {Checkin,Delegate} from "@/lib/types";
import type {SeatPlacement} from "@/lib/attendance-seating";
import {displayTime} from "@/lib/attendance-report";
import {displaySeatCode} from "@/lib/seat-display-code";

type Props={
 latest:Checkin|null;person:Delegate|null;seat:SeatPlacement|null;
 congressKind:CongressKind;sessionName:string;compact?:boolean;
};

/** Shows exactly one successfully scanned person on this desk; never populates from historical check-ins. */
export function AttendanceDeskWelcome({latest,person,seat,congressKind,sessionName,compact=false}:Props){
 const ref=useRef<HTMLElement>(null);
 const [full,setFull]=useState(false);
 useEffect(()=>{
  const listener=()=>setFull(document.fullscreenElement===ref.current);
  document.addEventListener("fullscreenchange",listener);
  return()=>document.removeEventListener("fullscreenchange",listener);
 },[]);
 async function fullscreen(){
  try{
   if(document.fullscreenElement===ref.current)await document.exitFullscreen();
   else await ref.current?.requestFullscreen();
  }catch{/* Fullscreen may be blocked on an embedded kiosk. */}
 }
 const role=person?.delegate_type==="guest"?"KHÁCH MỜI":
  person?.delegate_type==="alternate"?"ĐẠI BIỂU DỰ KHUYẾT":"ĐẠI BIỂU CHÍNH THỨC";
 return <section ref={ref} aria-label="Chào mừng đại biểu vừa quét"
  className={"desk-welcome relative isolate min-w-0 overflow-hidden rounded-[24px] border border-[#d8e6ed] bg-white text-[#193e56] shadow-[0_12px_42px_rgba(31,77,102,.08)] fullscreen:flex fullscreen:h-dvh fullscreen:w-dvw fullscreen:flex-col fullscreen:justify-center fullscreen:rounded-none fullscreen:p-[clamp(16px,4vw,62px)]"+
   (compact?" desk-welcome--compact":"")}>
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_95%_0%,rgba(193,226,235,.30),transparent_60%),linear-gradient(140deg,#fff,#fbfdfd_80%)]"/>
  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#187fb2] via-[#1ba18b] to-[#d9b76e]"/>
  <header className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#e4edf2] px-4 py-3 sm:px-6">
   <div>
    <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#2681a2]">CHÀO MỪNG ĐẠI BIỂU</p>
    <p className="mt-1 text-[12px] font-semibold text-[#5e8397]">{sessionName||"Điểm danh Đại hội"}</p>
   </div>
   <button type="button" onClick={()=>void fullscreen()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#cbdde7] bg-[#f7fafc] px-3 text-[11px] font-bold text-[#246787] hover:bg-[#ecf6fa]">
    {full?<Minimize2 size={16}/>:<Maximize2 size={16}/>}
    {full?"Thu nhỏ":"Phóng lớn"}
   </button>
  </header>
  {latest&&person?
   <div key={latest.id} className="desk-welcome-arrival projection-arrival relative grid min-w-0 items-center gap-5 px-5 py-6 sm:grid-cols-[minmax(120px,180px)_minmax(0,1fr)] sm:gap-7 sm:p-7 fullscreen:mx-auto fullscreen:w-full fullscreen:max-w-[1380px] fullscreen:gap-[clamp(20px,5vw,80px)]">
    <div className="mx-auto w-[145px] max-w-full sm:w-full">
     <div className="aspect-[3/4] overflow-hidden rounded-[19px] border-[5px] border-white bg-[#eaf2f7] shadow-[0_12px_40px_rgba(35,75,103,.16)]">
      <DelegatePortrait delegateId={person.id} fullName={person.full_name} photoPath={person.photo_path}
       kind={congressKind} width={244} height={326} priority className="h-full w-full"/>
     </div>
    </div>
    <div className="min-w-0 text-center sm:text-left">
     <div className="inline-flex items-center gap-2 rounded-full border border-[#bfe7d8] bg-[#eafaf3] px-3 py-2 text-[11px] font-black text-[#0d8568]">
      <CheckCircle2 size={18}/> ĐÃ ĐIỂM DANH THÀNH CÔNG
     </div>
     <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[.12em] text-[#397c96]">{role}</p>
     <h2 className="mt-2 break-words text-[clamp(28px,3.7vw,54px)] font-black leading-[1.1] tracking-[-.045em] text-[#123e5c] [text-wrap:balance] fullscreen:text-[clamp(39px,5vw,82px)]">{person.full_name}</h2>
     <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
      <span className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[#d9e9f0] bg-[#f4f9fc] px-3 py-2 text-[13px] font-semibold text-[#416b81]">
       <Users size={17}/><span className="min-w-0 break-words">{person.unit||"Chưa cập nhật đơn vị"}</span>
      </span>
      <span className="inline-flex items-center gap-2 rounded-xl border border-[#c5e9db] bg-[#edf9f2] px-3 py-2 text-[13px] font-black text-[#0c8264]">
       <Armchair size={17}/> Ghế {displaySeatCode(seat?.code)||"chưa phân"}
      </span>
     </div>
     <p className="mt-4 flex items-center justify-center gap-2 text-[12px] font-semibold text-[#6c8a9b] sm:justify-start">
      <Clock3 size={15}/>{displayTime(latest.checked_in_at)}
     </p>
    </div>
   </div>:
   <div className="relative flex min-h-[280px] flex-col items-center justify-center gap-4 px-6 py-12 text-center fullscreen:min-h-[65dvh]">
    <span className="inline-flex h-16 w-16 items-center justify-center rounded-[22px] border border-[#d4e9f0] bg-[#eef8fb] text-[#1883aa]"><ScanLine size={30}/></span>
    <h2 className="text-[clamp(22px,2.4vw,32px)] font-black text-[#194d69]">Sẵn sàng chào mừng đại biểu</h2>
    <p className="max-w-md text-[13px] leading-6 text-[#6e8b9b]">Đại biểu được quét và ghi nhận thành công tại bàn BTC sẽ xuất hiện tại đây. Không hiển thị lượt điểm danh cũ.</p>
   </div>}
 </section>;
}
