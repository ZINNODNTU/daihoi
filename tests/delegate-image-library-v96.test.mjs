import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const scanner=readFileSync(new URL("../src/components/delegate-checkin-scanner.tsx",import.meta.url),"utf8");

test("Từ ảnh đã chụp mở thư viện tệp ảnh, không cưỡng bức khởi chạy camera trên mobile",()=>{
 const input=scanner.split("\n").find(line=>line.includes("<input ref={photoPickerRef}"));
 assert.ok(input,"Ảnh QR phải được chọn qua file input có tham chiếu riêng");
 assert.match(input,/type="file"/);
 assert.match(input,/accept="image\/\*"/);
 assert.doesNotMatch(input,/\bcapture(?:=|\s|>)/i,
  "capture=environment khiến điện thoại mở camera thay vì thư viện ảnh");
 assert.match(scanner,/onClick=\{\(\)=>photoPickerRef\.current\?\.click\(\)\}/);
 assert.match(scanner,/Chọn ảnh QR từ thư viện/);
});

test("Đọc QR trực tiếp từ ảnh đã chọn mà không xin quyền camera",()=>{
 const start=scanner.indexOf("async function scanSelectedPhoto(");
 const end=scanner.indexOf("const refreshCameras=",start);
 assert.ok(start>0&&end>start);
 const body=scanner.slice(start,end);
 assert.match(body,/event\.currentTarget\.files\?\.\[0\]/);
 assert.match(body,/!file\.type\.startsWith\("image\/"\)/);
 assert.match(body,/file\.size>10\*1024\*1024/);
 assert.match(body,/decodeFromImageUrl\(photoUrl\)/);
 assert.match(body,/receive\(decoded\.getText\(\)\)/);
 assert.match(body,/URL\.revokeObjectURL\(photoUrl\)/);
 assert.match(body,/photoPickerRef\.current\.value=""/);
 assert.doesNotMatch(body,/getUserMedia|openCamera\(/);
});

test("Quét camera trực tiếp là thao tác riêng, không ảnh hưởng lựa chọn ảnh",()=>{
 assert.match(scanner,/onClick=\{\(\)=>camera\?stopCamera\(\):openCamera\(\)\}/);
 assert.match(scanner,/Mở camera quét QR/);
 assert.match(scanner,/type="file"/);
 assert.match(scanner,/fetch\("\/api\/attendance\/self-checkin"/);
});
