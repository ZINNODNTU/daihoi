 "use client";


 import Link from "next/link";
 import {Armchair,CheckCircle2,Clock3,MapPin,Users,UserRound,LayoutGrid} from "lucide-react";
 import {classifySeat,computeLiveSummary,type LiveDashboardData,type LiveCheckin,type LiveSeatState} from "@/lib/attendance-live";
 import {rowLabelAt,seatGridSizeValid} from "@/lib/seating";
import {projectAttendanceSeats,projectedSeatCode} from "@/lib/attendance-seat-projection";
 import {displayTime} from "@/lib/attendance-report";
import {DelegatePortrait} from "@/components/delegate-portrait";
import type {CongressKind} from "@/components/brand-mark";
 import {useMemo} from "react";

 const colors:Record<LiveSeatState,string>={
  present:"border-[#62cb9e] bg-[#b9ecd5] text-[#0b644b]",
  absent:"border-[#f0c075] bg-[#ffefce] text-[#8b622e]",
  unassigned:"border-[#cfdde4] bg-[#e7eef2] text-[#647e8e]",
  blocked:"border-[#536e7a] bg-[#42606a] text-[#a8c2cb]"
 };

export function ProjectionWelcome({data,congressName,compact=false,featured,congressKind="doan"}:{
 data:LiveDashboardData|null;congressName:string;compact?:boolean;featured?:LiveCheckin|null;congressKind?:CongressKind
}){
 const latest=featured||null; // Never greet a historical visitor when a projector first opens.
 const person=latest?data?.delegates.find(x=>x.id===latest.delegate_id):null;
 const seat=person?data?.seats.find(s=>data.assignments.some(a=>a.seat_id===s.id&&a.delegate_id===person.id)):null;
 const projectedNumbers=projectAttendanceSeats(data?.layout,data?.seats||[]).seatNumbers;
 const role=person?.delegate_type==="official"?"ĐẠI BIỂU CHÍNH THỨC":
  person?.delegate_type==="alternate"?"ĐẠI BIỂU DỰ KHUYẾT":"KHÁCH MỜI";
 return <section aria-label="Đại biểu vừa điểm danh"
  className={"projection-welcome relative isolate min-w-0 overflow-hidden rounded-[22px] border border-[#d4e5ed] bg-white text-[#173e57] shadow-[0_12px_35px_rgba(25,85,118,.08)]"+(compact?" projection-welcome--compact":"")}>
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_5%,rgba(187,227,238,.30),transparent_53%),linear-gradient(115deg,#ffffff_0%,#f8fcff_62%,#f1faf8_100%)]"/>
  <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-[310px] w-[310px] rounded-full border-[39px] border-[#d4e9ed]/40"/>
  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#1387b4] via-[#2bb3aa] to-[#e5c17c]"/>
  <header className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[#e1edf2] px-5 py-3 sm:px-6">
   <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.1em] text-[#176b8f]">
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#cde6f1] bg-[#e6f5fb] text-[#1285b0]">
     <CheckCircle2 size={17} strokeWidth={2.3}/>
    </span> CHÀO MỪNG ĐẠI BIỂU
   </span>
   <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bdebd9] bg-[#edfaf4] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.04em] text-[#0c8768]">
    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#21b586]"/> ĐIỂM DANH TRỰC TIẾP
   </span>
  </header>
  {!person||!latest?
   <div className="relative flex min-h-[220px] flex-col items-center justify-center gap-3 px-6 py-8 text-center sm:min-h-[230px]">
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#c9e4ef] bg-[#eaf6fb] text-[#1886ae] shadow-sm">
     <Users size={30} strokeWidth={1.7}/>
    </div>
    <h3 className="mt-1 text-[clamp(20px,2.3vw,29px)] font-black tracking-[-.025em] text-[#194969]">
     Trân trọng chào mừng đại biểu đến dự Đại hội
    </h3>
    <p className="max-w-[520px] text-[12px] leading-6 text-[#61869b]">
     Màn hình sẽ tự động hiển thị ảnh, họ tên, đơn vị và vị trí ghế ngay khi đại biểu điểm danh.
    </p>
   </div>:
   <div key={latest.id} className="projection-arrival relative grid min-h-[245px] items-center gap-5 px-5 py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-6 sm:px-6 xl:grid-cols-[168px_minmax(0,1fr)] xl:gap-8">
    <div className="projection-portrait relative mx-auto w-[132px] sm:w-[150px] xl:w-[168px]">
     <div aria-hidden="true" className="absolute -inset-2 rounded-[23px] border border-[#acd9e9]"/>
     <div className="relative aspect-[3/4] overflow-hidden rounded-[16px] border-[5px] border-white bg-[#e8f1f6] shadow-[0_12px_28px_rgba(27,83,112,.18)]">
      <DelegatePortrait delegateId={person.id} fullName={person.full_name}
       photoPath={person.photo_path} kind={congressKind} width={172} height={228}
       priority className="h-full w-full"/>
     </div>
    </div>
    <div className="min-w-0 text-center sm:text-left">
     <span className="inline-flex items-center gap-2 rounded-full border border-[#cae4f0] bg-[#e7f4fb] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.11em] text-[#227c9f]">{role}</span>
     <h3 className="projection-delegate-name mt-3 break-words text-[clamp(28px,3.9vw,55px)] font-black leading-[1.1] tracking-[-.04em] text-[#123e5e] [text-wrap:balance]">
      {person.full_name}
     </h3>
     <p className="mt-2 text-[12px] font-semibold leading-6 text-[#597d93] sm:text-[14px]">
      Trân trọng chào mừng đến dự {congressName}
     </p>
     <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
      <span className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[#d6e6ee] bg-white px-3 py-2 text-[12px] font-semibold text-[#345f78] shadow-sm">
       <Users size={16} className="shrink-0 text-[#208db4]"/>
       <span className="min-w-0 break-words">{person.unit||"Chưa cập nhật đơn vị"}</span>
      </span>
      <span className="inline-flex items-center gap-2 rounded-xl border border-[#bbe9d5] bg-[#eaf9f2] px-3 py-2 text-[12px] font-extrabold text-[#0d7e61]">
       <MapPin size={16}/> Ghế {seat?projectedSeatCode(seat,projectedNumbers):"chưa phân"}
      </span>
     </div>
     <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-[#608297] sm:justify-start">
      <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0d9572]"><CheckCircle2 size={16}/> Đã ghi nhận điểm danh</span>
      <span className="inline-flex items-center gap-1.5"><Clock3 size={14}/> {displayTime(latest.checked_in_at)}</span>
     </div>
    </div>
   </div>}
 </section>;
}

// FIFO queue is visible even while the projector is greeting an earlier arrival.
export function ProjectionArrivalQueue({data,waiting,congressKind="doan"}:{
 data:LiveDashboardData|null;waiting:LiveCheckin[];congressKind?:CongressKind
}){
 const delegates=new Map((data?.delegates||[]).map(person=>[person.id,person]));
 const assigned=new Map((data?.assignments||[]).map(row=>[row.delegate_id,row.seat_id]));
 const projectedNumbers=projectAttendanceSeats(data?.layout,data?.seats||[]).seatNumbers;
 const seats=new Map((data?.seats||[]).map(seat=>[seat.id,projectedSeatCode(seat,projectedNumbers)]));
 return <section aria-label="Hàng chờ chào mừng đại biểu" className="rounded-[18px] border border-[#d7e6ee] bg-white px-4 py-3 shadow-[0_6px_20px_rgba(24,85,112,.045)] sm:px-5" aria-live="polite">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h3 className="text-[12px] font-extrabold uppercase tracking-[.07em] text-[#2d6481]">ĐẠI BIỂU TIẾP THEO</h3>
   <span className="rounded-full border border-[#d7eaf1] bg-[#f2f9fb] px-3 py-1 text-[11px] font-extrabold text-[#38738d]">{waiting.length} đang chờ</span>
  </div>
  {!waiting.length?<p className="mt-2 text-[11px] leading-5 text-[#7692a2]">Hệ thống chào đón lần lượt khi có nhiều đại biểu điểm danh cùng lúc.</p>:
   <div className="mt-3 grid gap-2">
    {waiting.slice(0,3).map((checkin,i)=>{
     const person=delegates.get(checkin.delegate_id);
     const seat=seats.get(assigned.get(checkin.delegate_id)||"")||"Chưa phân";
     return <div key={checkin.id} className="flex items-center gap-3 rounded-xl border border-[#e0ebf0] bg-[#f7fbfd] p-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#e3f2f8] text-[12px] font-black text-[#197ca4]">{i+1}</span>
      {person?<DelegatePortrait delegateId={person.id} fullName={person.full_name}
       photoPath={person.photo_path} kind={congressKind} width={48} height={64}
       className="h-14 w-11 rounded-lg border border-[#d3e4ed]"/>:
       <span className="flex h-14 w-11 shrink-0 items-center justify-center rounded-lg bg-[#e8f1f6] text-[#668ba0]"><UserRound size={21}/></span>}
      <div className="min-w-0 flex-1">
       <p className="break-words text-[13px] font-extrabold leading-5 text-[#214f6b]">{person?.full_name||"Đại biểu"}</p>
       <p className="mt-0.5 break-words text-[11px] leading-4 text-[#68889a]">{person?.unit||"Chưa cập nhật đơn vị"}</p>
       <p className="mt-1 text-[10px] font-bold text-[#147d83]">{person?.delegate_type==="guest"?"Khách mời":person?.delegate_type==="alternate"?"Dự khuyết":"Chính thức"} · Ghế {seat} · {displayTime(checkin.checked_in_at)}</p>
      </div>
     </div>;
    })}
    {waiting.length>3&&<p className="text-center text-[11px] font-semibold text-[#408297]">Còn {waiting.length-3} đại biểu tiếp theo trong hàng chờ</p>}
   </div>}
 </section>;
}

export function ProjectionSeatingMap({data,congressId,compact=false,featuredDelegateId}:{
   data:LiveDashboardData|null;congressId:string;compact?:boolean;featuredDelegateId?:string
  }){  const summary=data?computeLiveSummary(data):null;
  const layout=data?.layout;
  const projected=useMemo(()=>projectAttendanceSeats(layout,data?.seats||[]),[layout,data?.seats]);
  const {size,cells,seatNumbers}=projected;
  const valid=seatGridSizeValid(size);
  const assigned=new Map((data?.assignments||[]).map(a=>[a.seat_id,a.delegate_id]));
  const checked=new Set((data?.checkins||[]).map(c=>c.delegate_id));
  const lastDelegateId=featuredDelegateId||data?.checkins[0]?.delegate_id||"";
  const latestSeatId=data?.assignments.find(a=>a.delegate_id===lastDelegateId)?.seat_id||"";
  const people=new Map((data?.delegates||[]).map(d=>[d.id,d]));
  const seated=new Set((data?.assignments||[]).map(a=>a.delegate_id));
  const missingSeat=(data?.checkins||[]).filter(c=>people.has(c.delegate_id)&&!seated.has(c.delegate_id)).length;
  return <section className="projection-seating-map flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-[#d2e4ed] bg-white shadow-[0_12px_36px_rgba(22,84,112,.07)]">
   <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dfebf1] bg-[#fbfdff] px-4 py-4 sm:px-6">
    <div>
     <h3 className="flex items-center gap-2 text-[16px] font-extrabold tracking-[.01em] text-[#194d6b]"><LayoutGrid size={19} className="text-[#1488b4]"/> SƠ ĐỒ HỘI TRƯỜNG</h3>
     <p className="mt-1 text-[12px] font-medium text-[#6f8ca0]">{layout?layout.title:"Chưa chọn sơ đồ ghế riêng cho phiên này"}</p>
    </div>
    <div className="flex flex-wrap items-center gap-3">
     <span className="rounded-full border border-[#c6eadb] bg-[#ebfaf2] px-3 py-1.5 text-[12px] font-extrabold text-[#0e8463]">
      {summary?.present||0} / {summary?.total||0} đại biểu chính thức
     </span>
     <span className="rounded-full border border-[#cde4f1] bg-[#eaf5fb] px-3 py-1.5 text-[12px] font-extrabold text-[#2277a2]">{summary?.percentage||0}%</span>
    </div>
   </div>
   <div className="flex flex-wrap gap-x-4 gap-y-2 border-b border-[#e7f0f3] bg-[#f8fbfd] px-4 py-3 sm:px-6">
    {([
     ["present","Đã đến"],["absent","Chưa đến"],
     ["unassigned","Ghế trống"],["blocked","Không sử dụng"]
    ] as [LiveSeatState,string][]).map(([key,label])=>
     <span key={key} className="flex items-center gap-1.5 text-[12px] font-semibold text-[#4b7186]">
      <span className={"h-3.5 w-3.5 rounded-[4px] border "+colors[key]}/>{label}
     </span>)}
    <span className="text-[11px] font-semibold text-[#6f8fa2]">Viền tím: khách mời</span>
   </div>
   {missingSeat>0&&<div role="status" className="mx-4 mb-3 rounded-xl border border-[#f0ddaf] bg-[#fff7e7] px-3 py-2 text-[11px] font-semibold leading-5 text-[#875f20] sm:mx-6">
    {missingSeat} đại biểu đã điểm danh nhưng chưa được gán ghế trong sơ đồ phiên này. Ghế chỉ đổi màu khi có phân công hợp lệ.
    <Link href={"/congresses/"+congressId+"/seating"} className="ml-2 font-extrabold underline underline-offset-2">Xếp ghế trong quản trị</Link>
   </div>}
   {!layout?<div className="flex flex-col items-center justify-center gap-3 px-5 py-12 text-center text-[#53788f]">
    <Armchair size={34}/>
    <p className="text-[13px] font-semibold">Phiên này chưa được gắn sơ đồ hội trường.</p>
    <Link className="rounded-lg bg-[#1684a9] px-4 py-2 text-xs font-bold text-white hover:bg-[#0d6b8f]"
     href={"/congresses/"+congressId+"/attendance"}>Gắn sơ đồ trong Quản lý phiên →</Link>
   </div>:!valid?<p className="px-6 py-7 text-sm font-semibold text-[#a35e37]">Kích thước sơ đồ không hợp lệ. Kiểm tra trong mục Sơ đồ ghế.</p>:
   <div className="flex min-h-0 flex-1 flex-col justify-center overflow-x-auto bg-white px-3 pb-5 pt-1 sm:px-6" tabIndex={0}
    aria-label="Lưới sơ đồ ghế theo lượt điểm danh">
    <div className="mx-auto rounded-[16px] border border-[#d3e4ed] bg-[#f7fbfd] p-3 shadow-[0_6px_24px_rgba(18,72,100,.06)] sm:p-5"
     style={{width:"max-content",minWidth:"100%"}}>
     <p className="mx-auto mb-4 max-w-[320px] rounded-b-xl border-x border-b border-[#b5d8e7] bg-[#e2f3fb] px-5 py-2 text-center text-[11px] font-extrabold tracking-[.14em] text-[#256c90]">
      {layout.stage_label||"SÂN KHẤU"}
     </p>
     <div className={compact?"grid gap-[3px]":"grid gap-1"} style={{
      gridTemplateColumns:"28px repeat("+size.columns+", minmax("+(compact?"20px":"26px")+", 1fr))"
     }}>

      {Array.from({length:size.rows},(_,r)=><div key={"row"+r} className="contents">
       <span className="self-center text-center text-[10px] font-bold text-[#7192a2]">{rowLabelAt("A",r)}</span>
       {Array.from({length:size.columns},(_,c)=>{
        const seat=cells.get(r*size.columns+c);
        if(!seat)return <span key={c} className={(compact?"h-6 xl:h-7 2xl:h-8":"h-7 2xl:h-8")+" rounded-[4px] bg-[#ecf1f4]"} aria-label="Lối đi"/>;
        const d=people.get(assigned.get(seat.id)||"");
        const state=classifySeat(seat,assigned.get(seat.id),checked);
        return <span key={c} title={"Hàng "+rowLabelAt("A",r)+" · Ghế "+seatNumbers.get(seat.id)+" · "+(d?.full_name||"Chưa phân")+
         " · "+(state==="present"?"Đã điểm danh":"Chưa điểm danh")}
         className={"flex items-center justify-center rounded-[4px] border font-extrabold "+
           (compact?"h-6 xl:h-7 2xl:h-8 text-[8px] xl:text-[9px] ":"h-7 2xl:h-8 text-[9px] ")+
          colors[state]+(seat.seat_type==="guest"?" ring-1 ring-inset ring-[#9066b8]":"")+
             (latestSeatId===seat.id?" relative z-[2] ring-[2px] ring-[#d39c37] shadow-[0_0_0_3px_rgba(222,165,74,.45)]":"")}>
         {seat.blocked?"×":seatNumbers.get(seat.id)}
        </span>;
       })}
      </div>)}
     </div>
    </div>
   </div>}
   <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e0ecf2] bg-[#f8fbfd] px-5 py-3 text-[11px] font-semibold text-[#57798d] sm:px-7">
    <span className="text-[#0f8d6c]">Đã đến: {summary?.seats.present||0} ghế</span>
    <span className="text-[#a87929]">Chưa đến: {summary?.seats.absent||0} ghế</span>
    <span className="text-[#64859b]">Ghế viền vàng: đại biểu vừa điểm danh.</span>
   </div>
  </section>;
 }
