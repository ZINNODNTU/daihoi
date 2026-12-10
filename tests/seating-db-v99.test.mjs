import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {generateSection,setSeatGridCells,renumberGridSeats,validateImport} from "../src/lib/seating.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const makeId=(()=>{let n=0;return ()=>"seat-"+(++n);})();
const base={zone:"G",startRow:"A",rowCount:2,seatsPerRow:3,startX:100,startY:180,aisleAfter:0};

test("Mã ghế trong dữ liệu mới chỉ còn HÀNG-SỐ; zone vẫn là metadata",()=>{
 const generated=generateSection(base,[],makeId);
 assert.deepEqual(generated.map(s=>s.code),["A-01","A-02","A-03","B-01","B-02","B-03"]);
 assert.ok(generated.every(s=>s.zone==="G"));
 const draft=setSeatGridCells([],new Set([0,2,22]),new Set(),makeId);
 assert.equal(draft.error,null);
 assert.deepEqual(draft.seats.map(s=>s.code),["A-01","A-02","B-01"]);
 assert.deepEqual(renumberGridSeats(draft.seats),draft.seats);
});
test("Excel cũ có mã G-A-01 vẫn nhập đúng ghế A-01, trùng alias bị phát hiện",()=>{
 const seats=generateSection(base,[],makeId);
 const delegates=[{id:"delegate-1",code:"DB01",full_name:"Test",unit:"",is_active:true}];
 assert.equal(validateImport([{seatCode:"G-A-01",delegateCode:"DB01"}],seats,delegates).length,0);
 const problems=validateImport([
  {seatCode:"G-A-01",delegateCode:"DB01"},
  {seatCode:"A-01",delegateCode:""}
 ],seats,delegates);
 assert.ok(problems.some(p=>p.message.includes("nhiều lần")));
});
test("Migration SQL bảo vệ tính duy nhất, ID ghế và phân công; không phá bảng",()=>{
 const sql=read("supabase/upgrade-seating-seat-codes-v99.sql");
 assert.match(sql,/BEGIN;/);
 assert.match(sql,/COMMIT;/);
 assert.match(sql,/ON COMMIT DROP/);
 assert.match(sql,/HAVING count\(\*\)>1/);
 assert.match(sql,/UPDATE public\.seats AS s SET code=m\.new_code/);
 assert.match(sql,/UPDATE public\.seating_layouts AS l/);
 assert.match(sql,/UPDATE public\.seating_templates AS t/);
 assert.doesNotMatch(sql,/DELETE FROM public\.seat_assignments|TRUNCATE |DROP TABLE public\.|UPDATE public\.checkins/i);
 assert.match(sql,/SEATING_CODE_V99_DUPLICATE/);
});
test("Migration production được khóa đúng Supabase, có backup, RPC nguyên tử, kiểm tra hậu điều kiện",()=>{
 const code=read("scripts/seat-code-migrate-v99.mjs");
 for(const signature of [
  "pnxdxdagpeyqarucdphk",'"--audit"','"seating_save_layout_v6"',
  "backupPath","versionError","beforeAssigned","afterAssigned",
  "POST MIGRATION INVARIANT FAILED","templatesToNormalize",
  "seats.length!==98","assigned.length!==75"
 ])assert.ok(code.includes(signature),signature);
 assert.doesNotMatch(code,/console\.log\(secret\)|console\.log\(key\)/);
 assert.match(code,/p_expected_version:layout\.version/);
});
