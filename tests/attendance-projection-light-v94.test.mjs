import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const screen=read("../src/components/session-qr-screen.tsx");
const projection=read("../src/components/attendance-projection.tsx");
const styles=read("../src/app/globals.css");

test("Màn hình trình chiếu dùng nền sáng và màu chữ tương phản, không dùng sân khấu navy cũ",()=>{
 assert.match(screen,/projection-stage--daylight/);
 assert.match(screen,/bg-\[#f2f8fc\]/);
 assert.match(screen,/border-\[#cbdfea\]/);
 assert.match(screen,/text-\[#163b56\]/);
 assert.doesNotMatch(screen,/bg-\[#101f33\]|bg-\[#1b3048\]/);
 assert.match(projection,/projection-seating-map flex h-full.*border-\[#d2e4ed\] bg-white/);
 assert.doesNotMatch(projection,/bg-\[#152943\]|bg-\[#1b3048\]/);
});

test("Bố cục chiếu lễ: phía trái chào mừng rồi QR, sơ đồ bên phải; hàng chờ sau QR",()=>{
 const hero=screen.indexOf('data-projection-section="latest-delegate"');
 const qr=screen.indexOf('data-projection-section="session-qr"');
 const queue=screen.indexOf('data-projection-section="arrival-queue"');
 const map=screen.indexOf('data-projection-section="seat-map"');
 assert.ok(hero>0&&qr>hero&&queue>qr&&map>queue);
 assert.match(screen,/data-projection-layout="welcome-qr-left-seating-right"/);
 assert.match(styles,/\.projection-operations\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(styles,/@container \(min-width:900px\)/);
 assert.match(styles,/\.projection-stage:fullscreen \{[\s\S]*grid-template-rows:auto auto minmax\(0,1fr\) auto/);
});

test("QR to, nền trắng, giữ QR cố định và tải PNG/SVG/copy, Fullscreen và realtime",()=>{
 assert.match(screen,/className="projection-qr-clickable .*border-white bg-white/);
 assert.match(screen,/QRCodeSVG ref=\{qrSvg\} value=\{ticket.url\}/);
 assert.match(screen,/downloadQr\("png"\)/);
 assert.match(screen,/downloadQr\("svg"\)/);
 assert.match(screen,/onClick=\{\(\)=>void copy\(\)\}/);
 assert.match(screen,/requestFullscreen\(\)/);
 assert.match(screen,/useAttendanceLive\(congressId,sessionId\)/);
 assert.match(styles,/width:clamp\(158px,22vh,238px\)!important/);
 assert.match(styles,/\.projection-stage--daylight:fullscreen \.projection-qr-note\{display:none;\}/);
});

test("Thẻ đại biểu tươi sáng có ảnh, họ tên, ghế, đơn vị, đồng bộ lượt điểm danh và fallback logo",()=>{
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

test("Hàng chờ FIFO, sơ đồ 4 trạng thái và cập nhật ghế vừa đến vẫn còn nguyên",()=>{
 assert.match(projection,/waiting\.slice\(0,3\)\.map/);
 assert.match(projection,/ProjectionArrivalQueue/);
 assert.match(projection,/latestSeatId===seat.id/);
 assert.match(projection,/classifySeat\(seat,assigned.get\(seat.id\),checked\)/);
 for(const key of ["present","absent","unassigned","blocked"])
  assert.match(projection,new RegExp(key+":"));
 assert.match(screen,/computeLiveSummary\(liveData\)/);
 assert.match(screen,/aria-label="Tiến độ điểm danh"/);
 assert.match(screen,/aria-valuenow=\{summary\?\.percentage\?\?0\}/);
});

test("Chế độ trình chiếu giữ bàn điều khiển gọn, hỗ trợ tương phản và bàn phím",()=>{
 assert.match(styles,/\.projection-stage--daylight button:focus-visible/);
 assert.match(styles,/@media \(prefers-contrast:more\)/);
 assert.match(screen,/data-has-waiting=\{waiting.length>0\}/);
 assert.match(styles,/data-has-waiting="false"\]\{display:none;\}/);
 assert.match(styles,/\.projection-qr-actions\{display:none;\}/);
 assert.match(screen,/aria-label="Giờ hiện tại"/);
});
