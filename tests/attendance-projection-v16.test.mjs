import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const text=path=>readFileSync(new URL(path,import.meta.url),"utf8");

test("Desktop: chỉ chào mừng phía trái, sơ đồ phía phải; không phát QR lên máy chiếu",()=>{
 const source=text("../src/components/session-qr-screen.tsx");
 const left=source.indexOf('data-projection-column="welcome-only"');
 const hero=source.indexOf('data-projection-section="latest-delegate"');
 const seat=source.indexOf('data-projection-section="seat-map"');
 assert.ok(left>0&&hero>left&&seat>hero);
 assert.match(source,/data-projection-layout="welcome-left-seating-right"/);
 assert.doesNotMatch(source,/data-projection-section="session-qr"|QRCodeSVG|loadTicket|downloadQr/);
 assert.equal((source.match(/<ProjectionWelcome /g)||[]).length,1);
 assert.equal((source.match(/<ProjectionSeatingMap /g)||[]).length,1);
 assert.match(source,/fullscreen:h-dvh/);
 assert.match(source,/BrandMark/);
 const css=text("../src/app/globals.css");
 assert.match(css,/\.projection-stage\{container-type:inline-size;/);
 assert.match(css,/\.projection-operations\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/@container \(min-width:900px\)/);
});

test("QR phiên thuộc bàn quét BTC, vẫn xuất PNG SVG, không thay đổi API xác thực",()=>{
 const desk=text("../src/components/attendance-client.tsx");
 const qr=text("../src/components/session-entry-qr-panel.tsx");
 assert.match(desk,/tab==="session-qr"/);
 assert.match(desk,/<SessionEntryQrPanel congressId=\{congressId\} session=\{session\|\|null\}/);
 assert.match(qr,/QRCodeSVG ref=\{svg\} value=\{ticket.url\}/);
 assert.match(qr,/download\("png"\)/);
 assert.match(qr,/download\("svg"\)/);
 assert.match(qr,/clipboard\.writeText\(ticket.url\)/);
 assert.match(qr,/\/api\/attendance\/session-qr\?/);
 assert.match(qr,/session\?\.qr_policy==="session"\|\|session\?\.qr_policy==="both"/);
 const source=text("../src/components/session-qr-screen.tsx");
 assert.match(source,/useAttendanceLive\(congressId,sessionId\)/);
 assert.match(source,/setSessionId\(e.target.value\)/);
 assert.match(source,/requestFullscreen\(\)/);
 assert.match(source,/getWindowStatus\(session,new Date\(clock\)\)/);
 assert.match(source,/role="progressbar"/);
});

test("Flashcard có ảnh, tên, đơn vị, ghế, chỉ chào mừng khi có lượt mới",()=>{
 const source=text("../src/components/attendance-projection.tsx");
 assert.match(source,/projection-arrival/);
 assert.match(source,/key=\{latest.id\}/);
 assert.match(source,/person.photo_path/);
 assert.match(source,/person.full_name/);
 assert.match(source,/person.unit/);
 assert.match(source,/projectedSeatCode\(seat,projectedNumbers\)/);
 assert.match(source,/latest.checked_in_at/);
 assert.match(source,/latestSeatId===seat.id/);
 assert.match(source,/ring-\[2px\] ring-\[#d39c37\]/);
 assert.match(source,/projection-welcome--compact/);
 assert.match(source,/projection-delegate-name/);
 assert.match(source,/projection-seating-map flex h-full/);
 assert.match(source,/minWidth:"100%"/);
 const live=text("../src/components/use-attendance-live.ts");
 assert.match(live,/setFeatured\(null\); \/\/ Initial snapshot/);
 assert.match(live,/queue\.push\(\.\.\.ordered\)/);
 const css=text("../src/app/globals.css");
 assert.match(css,/@keyframes projection-arrival-enter/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/\.projection-arrival\{animation:none!important\}/);
});
