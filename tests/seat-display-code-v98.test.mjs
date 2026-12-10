import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {displaySeatCode} from "../src/lib/seat-display-code.ts";

const source=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("Không hiển thị mã khu ghế trên thẻ: G-G-01 trở thành G-01",()=>{
 const fixtures=[
  ["G-G-01","G-01"],["G-A-05","A-05"],
  ["VIP-B-12","B-12"],["KHU-1-AA-100","AA-100"],
  ["G-A-01-2","A-01-2"],["G-Z-09","Z-09"],
  ["A-01","A-01"],["GHẾ 01","GHẾ 01"],["",""],
  [null,""],[undefined,""]
 ];
 for(const [raw,label] of fixtures)
  assert.equal(displaySeatCode(raw),label,String(raw));
});

test("Chỉ rút gọn nhãn khi mã có cấu trúc khu–hàng–số; mã tùy chỉnh được giữ nguyên",()=>{
 for(const code of ["VIP","C-1","Khu A / ghế 3","ABC-001","VIP-X1-01","B-00-EXTRA"]){
  assert.equal(displaySeatCode(code),code);
 }
});

test("Tất cả giao diện đọc được mã ngắn, giữ nguyên mã gốc ở biểu mẫu và DB",()=>{
 const card=source("src/components/my-delegate-cards.tsx");
 const myMap=source("src/components/delegate-seat-hall.tsx");
 const desk=source("src/components/attendance-desk-welcome.tsx");
 const recent=source("src/components/recent-checkin-card.tsx");
 const checkin=source("src/app/my-card/checkin/page.tsx");
 const live=source("src/components/attendance-live-board.tsx");
 const projection=source("src/lib/attendance-seat-projection.ts");
 const admin=source("src/components/seating-client.tsx");
 const seating=source("src/lib/seating.ts");
 for(const [name,ui] of Object.entries({card,myMap,desk,recent,checkin,live,projection,admin})){
  assert.match(ui,/displaySeatCode/,"missing display format in "+name);
 }
 assert.match(card,/displaySeatCode\(seat\?\.code\)/);
 assert.match(desk,/displaySeatCode\(seat\?\.code\)/);
 assert.match(myMap,/displaySeatCode\(map\?\.session\.seat\?\.code\)/);
 assert.doesNotMatch(myMap,/found\.zone\+"-"/);
 assert.match(projection,/number===undefined\?displaySeatCode\(seat\.code\)/);
 assert.match(projection,/seat\.row_label\+"-"\+String\(number\)/);
 assert.doesNotMatch(projection,/seat\.zone\+"-"/);
 assert.match(admin,/value=\{selectedSeat\.code\}/);
 assert.match(admin,/seat\.code!==next\.seats\[index\]\.code/);
 assert.match(seating,/const baseCode=rowLabel\+"-"\+String\(seatNumber\)/);
 assert.match(seating,/zone:"G",rowLabel,seatNumber/);
});
