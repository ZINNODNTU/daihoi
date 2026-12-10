import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bulkUnassignmentChanges,reconcileSeatAssignments} from "../src/lib/seating.ts";

const seating=readFileSync(new URL("../src/components/seating-client.tsx",import.meta.url),"utf8");
const grid=readFileSync(new URL("../src/components/seat-grid-canvas.tsx",import.meta.url),"utf8");
const brush=readFileSync(new URL("../src/components/use-seat-bulk-sweep.ts",import.meta.url),"utf8");
const api=readFileSync(new URL("../src/app/api/seating/route.ts",import.meta.url),"utf8");

const layoutId="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const oldAssignments=[
  {seat_id:"A1",layout_id:layoutId,delegate_id:"D1",assigned_at:"2026-01-01"},
  {seat_id:"A2",layout_id:layoutId,delegate_id:"D2",assigned_at:"2026-01-01"},
  {seat_id:"B1",layout_id:layoutId,delegate_id:"D3",assigned_at:"2026-01-01"}
];

test("Bỏ phân công hàng loạt chỉ tạo lệnh null cho ghế được chọn và đang có người",()=>{
  const changes=bulkUnassignmentChanges(oldAssignments,new Set(["A1","B1","NONE"]));
  assert.deepEqual(changes,[
    {seatId:"A1",delegateId:null},
    {seatId:"B1",delegateId:null}
  ]);
  const next=reconcileSeatAssignments(oldAssignments,changes,"merge",layoutId,"2026-12-10");
  assert.equal(next.length,1);
  assert.equal(next[0].seat_id,"A2");
  assert.equal(next[0].delegate_id,"D2");
});

test("Bỏ chọn hoặc lựa chọn không còn hợp lệ không gửi lệnh",()=>{
  assert.deepEqual(bulkUnassignmentChanges(oldAssignments,new Set()),[]);
  assert.deepEqual(bulkUnassignmentChanges(oldAssignments,new Set(["INVALID"])),[]);
  assert.deepEqual(bulkUnassignmentChanges([],new Set(["A1"])),[]);
});

test("500 ghế đã phân công dùng đúng giới hạn API và giữ nguyên tất cả ghế không chọn",()=>{
  const entries=Array.from({length:500},(_,i)=>({
    seat_id:String(i),layout_id:layoutId,delegate_id:"delegate"+i,assigned_at:"2026-01-01"
  }));
  const selection=new Set(entries.filter((_,i)=>i%3===0).map(a=>a.seat_id));
  const changes=bulkUnassignmentChanges(entries,selection);
  assert.equal(changes.length,167);
  const next=reconcileSeatAssignments(entries,changes,"merge",layoutId,"2026-12-10");
  assert.equal(next.length,333);
  assert.ok(next.every(a=>!selection.has(a.seat_id)));
  assert.match(api,/items\.length>500/);
});

test("Quét chọn giữ pointer capture, quét nhanh lấy mẫu, chỉ tô ghế đã phân công",()=>{
  assert.match(brush,/setPointerCapture\(event\.pointerId\)/);
  assert.match(brush,/document\.elementFromPoint/);
  assert.match(brush,/Math\.hypot\(dx,dy\)\/10/);
  assert.match(brush,/assignedSeatIds\.has\(id\)/);
  assert.match(brush,/!selectedSeatIds\.has\(firstId\)/);
  assert.match(brush,/gesture\.visited\.has\(id\)/);
  assert.match(brush,/surface\.contains\(element\)/);
  assert.match(brush,/onPointerCancel:end/);
});

test("Cả lưới và canvas tự do đều quét được bằng chuột/vuốt; ghế trống chỉ để cuộn",()=>{
  assert.match(seating,/bulkMode=\{canManage&&mode==="bulk"\}/);
  assert.match(seating,/bulkSelectedSeatIds=\{bulkSelectedSeatIds\}/);
  assert.match(seating,/onBulkPaint=\{bulkPaintSeat\}/);
  assert.match(grid,/useSeatBulkSweep\(bulkMode&&bulkEnabled/);
  assert.match(grid,/data-bulk-seat-id=\{bulkMode&&occupied\?seat\?\.id:undefined\}/);
  assert.match(grid,/style=\{bulkMode&&occupied\?\{touchAction:"none"\}:undefined\}/);
  assert.match(seating,/\{\.\.\.freeBulkSweep\}/);
  assert.match(seating,/data-bulk-seat-id=\{mode==="bulk"&&!!personId\?s\.id:undefined\}/);
  assert.match(seating,/touchAction:mode==="bulk"&&!!personId\?"none":undefined/);
  assert.match(seating,/event\.detail===0&&personId/);
  assert.match(grid,/event\.detail===0&&seat&&occupied/);
});

test("Bỏ phân công chỉ dùng merge, xác nhận trước khi ghi, cập nhật tại chỗ và không xóa ghế",()=>{
  const begin=seating.indexOf("async function clearBulkAssignments()");
  const end=seating.indexOf("function ensureCanChange()",begin);
  assert.ok(begin>=0&&end>begin);
  const action=seating.slice(begin,end);
  assert.match(action,/bulkUnassignmentChanges\(activeAssignments,bulkSelectedSeatIds\)/);
  assert.match(action,/window\.confirm\(/);
  assert.match(action,/applyAssignments\(changes,"merge"\)/);
  assert.match(action,/if\(await applyAssignments\(changes,"merge"\)\)setBulkSelectedSeatIds\(new Set\(\)\)/);
  assert.doesNotMatch(action,/replace|saveLayout|setSeats\(|await load\(/);
  assert.match(seating,/data\.layout\.id!==layoutId\|\|!assignedSeatIds\.has\(seatId\)/);
  assert.match(seating,/dirty\|\|!data\?\.layout\|\|!bulkSelectedAssignments\.length/);
  assert.match(seating,/Đã chọn \{bulkSelectedAssignments\.length\}\/\{assignedCount\} ghế/);
});

test("Thoát chế độ hoặc đổi sơ đồ hủy chọn; không cần migration",()=>{
  assert.match(seating,/setMode\(next\);setSelectedSeatId\("".*setBulkSelectedSeatIds\(new Set\(\)\)/);
  assert.match(seating,/setData\(next\);setLayoutId\(next\.layout\?\.id\|\|"".*setBulkSelectedSeatIds\(new Set\(\)\)/);
  assert.match(seating,/setBulkSelectedSeatIds\(new Set\(activeAssignments\.map\(item=>item\.seat_id\)\)\)/);
});
