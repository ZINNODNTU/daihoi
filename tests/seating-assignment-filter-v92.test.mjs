import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const client=readFileSync(new URL("../src/components/seating-client.tsx",import.meta.url),"utf8");
const between=(start,end)=>{
  const first=client.indexOf(start);
  assert.notEqual(first,-1,"Cannot find "+start);
  const last=client.indexOf(end,first);
  assert.ok(last>first,"Cannot find "+end);
  return client.slice(first,last);
};

test("Bộ chọn chỉ hiện đại biểu còn trống ghế thuộc đúng sơ đồ đang xem",()=>{
  const state=between("const activeAssignments=useMemo(","function ensureCanChange()");
  assert.match(state,/data\?\.layout\?\.id===layoutId\?data\.assignments:\[\]/);
  assert.match(state,/const occupiedByDelegate=useMemo\(\(\)=>new Map\(activeAssignments\.map/);
  assert.match(state,/const unassignedCandidates=/);
  assert.match(state,/d\.is_active\s*&&\s*!occupiedByDelegate\.has\(d\.id\)/);
  assert.match(state,/selectedSeat\.seatType==="guest"/);
  assert.match(state,/d\.delegate_type==="guest"/);
  assert.match(state,/const filteredDelegates=unassignedCandidates\.filter/);
  assert.match(state,/cleanSearch\(d\.code\+" "\+d\.full_name\+" "\+d\.unit\)/);
  assert.match(state,/\.slice\(0,60\)/);
});

test("Danh sách trống giải thích người đã phân ghế bị ẩn; vẫn cho bỏ phân công",()=>{
  const picker=between('Chọn {selectedSeat.seatType',"</aside>");
  assert.match(picker,/unassignedCandidates\.length/);
  assert.match(picker,/Người đã phân công sẽ không xuất hiện trong danh sách/);
  assert.match(picker,/filteredDelegates\.map\(d=>/);
  assert.doesNotMatch(picker,/Đã có ghế<\/span>/);
  assert.match(picker,/Bỏ phân công ghế này/);
  assert.match(picker,/min-h-52 max-h-52/);
});

test("Chặn click cũ vào đại biểu đã có ghế, không âm thầm chuyển ghế",()=>{
  const assignOne=between("async function assignOne(","function pointerDown(");
  assert.match(assignOne,/if\(personId&&occupiedByDelegate\.has\(personId\)\)/);
  assert.match(assignOne,/Hãy bỏ phân công ghế cũ trước khi chọn lại/);
});

test("Sau khi gán hoặc bỏ ghế, danh sách làm mới tại chỗ, không tải lại sơ đồ",()=>{
  const apply=between("async function applyAssignments(","async function assignOne(");
  assert.match(apply,/setData\(current=>/);
  assert.match(apply,/reconcileSeatAssignments\(current\.assignments,items,assignMode/);
  assert.doesNotMatch(apply,/await load\(/);
  assert.doesNotMatch(apply,/setLoading\(/);
});
