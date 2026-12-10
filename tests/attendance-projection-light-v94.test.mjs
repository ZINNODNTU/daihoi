import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const screen=read("../src/components/session-qr-screen.tsx");
const projection=read("../src/components/attendance-projection.tsx");
const desk=read("../src/components/attendance-client.tsx");
const styles=read("../src/app/globals.css");

test("Màn hình hội trường sáng, chữ tương phản cao và không có QR",()=>{
 assert.match(screen,/projection-stage--daylight/);
 assert.match(screen,/bg-\[#f2f8fc\]/);
 assert.match(screen,/border-\[#cbdfea\]/);
 assert.match(screen,/text-\[#163b56\]/);
 assert.doesNotMatch(screen,/bg-\[#101f33\]|bg-\[#1b3048\]|QRCodeSVG|projection-qr-clickable/);
 assert.match(projection,/projection-seating-map flex h-full.*border-\[#d2e4ed\] bg-white/);
 assert.doesNotMatch(projection,/bg-\[#152943\]|bg-\[#1b3048\]/);
});

test("Trình chiếu: thẻ chào mừng và sơ đồ, chỉ người vừa điểm danh; QR tại bàn BTC",()=>{
 const hero=screen.indexOf('data-projection-section="latest-delegate"');
 const map=screen.indexOf('data-projection-section="seat-map"');
 assert.ok(hero>0&&map>hero);
 assert.match(screen,/data-projection-layout="welcome-left-seating-right"/);
 assert.doesNotMatch(screen,/data-projection-section="session-qr"|data-projection-section="arrival-queue"/);
 assert.match(desk,/tab==="session-qr"/);
 assert.match(desk,/tab==="welcome"/);
 assert.match(styles,/\.projection-operations\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(styles,/@container \(min-width:900px\)/);
 assert.match(styles,/\.projection-stage:fullscreen \{[\s\S]*grid-template-rows:auto auto minmax\(0,1fr\) auto/);
});

test("Bàn quét có mã QR theo phiên, tải PNG/SVG, sao chép và hiển thị lượt mới",()=>{
 const qr=read("../src/components/session-entry-qr-panel.tsx");
 assert.match(qr,/QRCodeSVG ref=\{svg\} value=\{ticket.url\}/);
 assert.match(qr,/download\("png"\)/);
 assert.match(qr,/download\("svg"\)/);
 assert.match(qr,/onClick=\{\(\)=>void copy\(\)\}/);
 assert.match(desk,/setLastScanned\(inserted\)/);
 assert.match(screen,/requestFullscreen\(\)/);
 assert.match(screen,/useAttendanceLive\(congressId,sessionId\)/);
});

test("Thẻ đại biểu nổi bật ảnh, tên, ghế, đơn vị và fallback logo",()=>{
 assert.match(projection,/projection-welcome relative.*bg-white text-\[#173e57\]/);
 assert.match(projection,/key=\{latest.id\}/);
 assert.match(projection,/photoPath=\{person.photo_path\} kind=\{congressKind\}/);
 assert.match(projection,/projectedSeatCode\(seat,projectedNumbers\)/);
 assert.match(projection,/person.full_name/);
 assert.match(projection,/person.unit/);
 assert.match(projection,/displayTime\(latest.checked_in_at\)/);
 assert.match(projection,/Đã ghi nhận điểm danh/);
 assert.match(projection,/projection-delegate-name/);
 assert.match(styles,/@media\(prefers-reduced-motion:reduce\)/);
});

test("Sơ đồ vẫn có 4 trạng thái ghế, thống kê chính thức và cập nhật ghế mới đến",()=>{
 assert.match(projection,/latestSeatId===seat.id/);
 assert.match(projection,/classifySeat\(seat,assigned.get\(seat.id\),checked\)/);
 for(const key of ["present","absent","unassigned","blocked"])
  assert.match(projection,new RegExp(key+":"));
 assert.match(screen,/computeLiveSummary\(liveData\)/);
 assert.match(screen,/aria-label="Tiến độ điểm danh"/);
 assert.match(screen,/aria-valuenow=\{summary\?\.percentage\?\?0\}/);
 assert.match(projection,/đại biểu chính thức/);
});

test("Trình chiếu hỗ trợ bàn phím, tương phản và trạng thái realtime",()=>{
 assert.match(styles,/\.projection-stage--daylight button:focus-visible/);
 assert.match(styles,/@media \(prefers-contrast:more\)/);
 assert.match(screen,/aria-label="Giờ hiện tại"/);
 assert.match(screen,/connection==="realtime"/);
});
