import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reconcileSeatAssignments} from "../src/lib/seating.ts";

const source=readFileSync(new URL("../src/components/seating-client.tsx",import.meta.url),"utf8");
const layoutId="layout-1";
const original=[
  {seat_id:"s1",layout_id:layoutId,delegate_id:"d1",assigned_at:"2026-01-01"},
  {seat_id:"s2",layout_id:layoutId,delegate_id:"d2",assigned_at:"2026-01-02"},
  {seat_id:"s3",layout_id:layoutId,delegate_id:"d3",assigned_at:"2026-01-03"}
];

test("Phân ghế mới giữ các ghế khác nguyên vẹn, chỉ cập nhật ghế đã chọn",()=>{
  const next=reconcileSeatAssignments(original,[{seatId:"s4",delegateId:"d4"}],"merge",layoutId,"now");
  assert.deepEqual(next.slice(0,3),original);
  assert.deepEqual(next[3],{seat_id:"s4",layout_id:layoutId,delegate_id:"d4",assigned_at:"now"});
  assert.equal(new Set(next.map(a=>a.seat_id)).size,next.length);
});

test("Chuyển người sang ghế khác tự động giải phóng ghế cũ",()=>{
  const next=reconcileSeatAssignments(original,[{seatId:"s2",delegateId:"d1"}],"merge",layoutId,"now");
  assert.deepEqual(next.map(a=>[a.seat_id,a.delegate_id]),[["s3","d3"],["s2","d1"]]);
});

test("Thay người, bỏ phân công và thay toàn bộ đúng ngữ nghĩa RPC Supabase",()=>{
  const replacedOccupant=reconcileSeatAssignments(original,[{seatId:"s1",delegateId:"d2"}],"merge",layoutId,"now");
  assert.deepEqual(replacedOccupant.map(a=>[a.seat_id,a.delegate_id]),[["s3","d3"],["s1","d2"]]);
  const removed=reconcileSeatAssignments(original,[{seatId:"s2",delegateId:null}],"merge",layoutId,"now");
  assert.deepEqual(removed,[original[0],original[2]]);
  const imported=reconcileSeatAssignments(original,[
    {seatId:"s5",delegateId:"d5"},{seatId:"s1",delegateId:null}
  ],"replace",layoutId,"now");
  assert.deepEqual(imported.map(a=>[a.seat_id,a.delegate_id]),[["s5","d5"]]);
});

test("Phân ghế không tải lại / unmount canvas; giữ chọn ghế và từ khóa tìm kiếm",()=>{
  const start=source.indexOf("async function applyAssignments(");
  const finish=source.indexOf("async function assignOne(",start);
  assert.ok(start>0&&finish>start);
  const commit=source.slice(start,finish);
  assert.match(commit,/await postSeat\(\{action:"assign"/);
  assert.match(commit,/setData\(current=>/);
  assert.match(commit,/reconcileSeatAssignments\(current\.assignments/);
  assert.match(commit,/layout:\{\.\.\.current\.layout,version\}/);
  assert.doesNotMatch(commit,/\bload\(layoutId,sessionId\)/);
  assert.doesNotMatch(commit,/setLoading\(/);
  assert.doesNotMatch(commit,/setSelectedSeatId\(/);
  assert.match(source,/assignmentInFlight\.current=true/);
  assert.match(source,/if\(working\|\|assignmentInFlight\.current\)return;/);
  const choose=source.slice(source.indexOf("function chooseSeat("),source.indexOf("async function exportExcel("));
  assert.doesNotMatch(choose,/setNotice\(/);
  assert.match(source,/fixed right-4 top-20/,"Feedback should not shift the layout");
  const single=source.slice(finish,source.indexOf("function pointerDown(",finish));
  assert.doesNotMatch(single,/setDelegateQuery\(/,"Search filter should not reset after each assignment");
});
