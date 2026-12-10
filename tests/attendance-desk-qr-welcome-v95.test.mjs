import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {computeLiveSummary} from "../src/lib/attendance-live.ts";

const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const screen=read("../src/components/session-qr-screen.tsx");
const desk=read("../src/components/attendance-client.tsx");
const qr=read("../src/components/session-entry-qr-panel.tsx");
const welcome=read("../src/components/attendance-desk-welcome.tsx");
const hook=read("../src/components/use-attendance-live.ts");
const legacy=read("../src/app/congresses/[id]/attendance/qr/page.tsx");

test("Tổng số, đã đến, % và thống kê phương thức chỉ tính đại biểu chính thức",()=>{
 const delegates=[
  {id:"a",delegate_type:"official",is_active:true},
  {id:"b",delegate_type:"official",is_active:true},
  {id:"c",delegate_type:"guest",is_active:true},
  {id:"d",delegate_type:"alternate",is_active:true},
  {id:"e",delegate_type:"official",is_active:false}
 ];
 const checkins=[
  {id:"1",delegate_id:"a",method:"qr"},
  {id:"2",delegate_id:"c",method:"manual"},
  {id:"3",delegate_id:"d",method:"barcode"},
  {id:"4",delegate_id:"e",method:"qr"}
 ];
 const data={
  delegates,checkins,
  assignments:[{seat_id:"sa",delegate_id:"a"},{seat_id:"sc",delegate_id:"c"},{seat_id:"sd",delegate_id:"d"}],
  seats:[
   {id:"sa",blocked:false,seat_type:"delegate"},
   {id:"sc",blocked:false,seat_type:"guest"},
   {id:"sd",blocked:false,seat_type:"delegate"},
   {id:"free",blocked:false,seat_type:"delegate"},
   {id:"locked",blocked:true,seat_type:"delegate"}
  ]
 };
 const result=computeLiveSummary(data);
 assert.equal(result.total,2);
 assert.equal(result.present,1);
 assert.equal(result.absent,1);
 assert.equal(result.percentage,50);
 assert.equal(result.qr,1);
 assert.equal(result.manual,0);
 assert.equal(result.barcode,0);
 assert.deepEqual(result.seats,{present:3,absent:0,unassigned:1,blocked:1},
  "Khách mời và dự khuyết vẫn làm ghế đổi màu khi tới");
});

test("Không có đại biểu chính thức thì tổng và tỷ lệ đều bằng 0, không chia cho 0",()=>{
 const result=computeLiveSummary({
  delegates:[{id:"guest",delegate_type:"guest",is_active:true}],
  checkins:[{id:"x",delegate_id:"guest",method:"qr"}],
  assignments:[],seats:[]
 });
 assert.equal(result.total,0);
 assert.equal(result.present,0);
 assert.equal(result.percentage,0);
});

test("Màn hình hội trường không chứa QR, chỉ chào mừng mới nhất và sơ đồ",()=>{
 assert.doesNotMatch(screen,/QRCodeSVG|\/api\/attendance\/session-qr|downloadQr|data-projection-section="session-qr"/);
 assert.match(screen,/data-projection-layout="welcome-left-seating-right"/);
 assert.match(screen,/data-projection-section="latest-delegate"/);
 assert.match(screen,/data-projection-section="seat-map"/);
 assert.doesNotMatch(screen,/data-projection-section="arrival-queue"/);
 assert.match(hook,/setFeatured\(null\); \/\/ Initial snapshot/);
 assert.match(hook,/queue\.push\(\.\.\.ordered\)/);
});

test("Bàn BTC có các mục riêng: quét, QR theo phiên, chào mừng, lịch sử",()=>{
 for(const tab of ['qr','manual','session-qr','welcome','history'])
  assert.match(desk,new RegExp('tab==="'+tab+'"'));
 assert.match(desk,/<SessionEntryQrPanel congressId=\{congressId\} session=\{session\|\|null\}/);
 assert.match(desk,/<AttendanceDeskWelcome key=\{sessionId\} latest=\{lastScanned\}/);
 assert.match(desk,/const \[lastScanned,setLastScanned\]=useState<Checkin\|null>\(null\)/);
 assert.match(desk,/setLastScanned\(inserted\)/);
 assert.match(desk,/setLastScanned\(null\)/);
 assert.match(desk,/officials=useMemo\(\(\)=>eligible.filter\(d=>d.delegate_type==="official"\)/);
 assert.match(desk,/officialIds.has\(c.delegate_id\)/);
 assert.match(desk,/Chỉ đại biểu chính thức được tính vào tổng số/);
});

test("Chào mừng bàn quét chỉ hiển thị một lượt thành công của phiên đang chọn",()=>{
 assert.match(welcome,/latest&&person\?/);
 assert.match(welcome,/key=\{latest.id\}/);
 assert.match(welcome,/photoPath=\{person.photo_path\}/);
 assert.match(welcome,/displaySeatCode\(seat\?\.code\)\|\|"chưa phân"/);
 assert.match(welcome,/ĐÃ ĐIỂM DANH THÀNH CÔNG/);
 assert.match(welcome,/Không hiển thị lượt điểm danh cũ/);
 assert.doesNotMatch(welcome,/recent\.slice|\.map\(\(checkin/);
 assert.match(desk,/const inserted:Checkin=/);
 const inserted=desk.indexOf("setLastScanned(inserted)");
 const validated=desk.indexOf('if(!res.ok)throw new Error(');
 assert.ok(validated>=0&&inserted>validated,"Chỉ điểm danh thành công mới thay đổi thẻ chào mừng");
 assert.match(welcome,/requestFullscreen\(\)/);
});

test("QR phiên chuyển đúng quyền/phiên, tải PNG SVG và không làm lộ QR cũ",()=>{
 const source=read("../src/app/api/attendance/session-qr/route.ts");
 assert.match(source,/hasCongressAbility\(supabase,user.id,congressId,"attendance.scan"\)/);
 assert.match(qr,/\/api\/attendance\/session-qr\?/);
 assert.match(qr,/new URLSearchParams\(\{congressId,sessionId\}\)/);
 assert.match(qr,/controller\.abort\(\)/);
 assert.match(qr,/ticket\.sessionId===sessionId/);
 assert.match(qr,/session\?\.qr_policy==="session"\|\|session\?\.qr_policy==="both"/);
 assert.match(qr,/download\("png"\)/);
 assert.match(qr,/download\("svg"\)/);
 assert.match(qr,/clipboard\.writeText/);
 assert.match(legacy,/attendance\/desk\?tab=session-qr/);
 assert.doesNotMatch(legacy,/attendance\/live/);
});

test("Nghiệp vụ điểm danh, phê duyệt thủ công và nhật ký vẫn nguyên",()=>{
 const api=read("../src/app/api/checkins/route.ts");
 assert.match(api,/hasCongressAbility\(supabase,user.id,congressId,"attendance.scan"\)/);
 assert.match(api,/method==="qr"/);
 assert.match(api,/method==="manual"/);
 assert.match(api,/method==="barcode"/);
 assert.match(api,/confirmedIdentity!==true/);
 assert.match(desk,/startTrackedScanner/);
 assert.match(desk,/setCheckins\(previous=>\[inserted/);
 assert.match(desk,/tab==="history"/);
});
