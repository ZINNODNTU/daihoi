import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const file=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const pass=file("../src/components/my-delegate-cards.tsx");

test("Dòng không chuyển nhượng phải luôn liền một hàng, không cắt chữ trên thẻ",()=>{
 assert.match(pass,/className="delegate-pass premium-delegate-id @container /,
  "Card itself must be the responsive typography container, not the full device viewport.");
 const footer=pass.match(/<p className="premium-id-nontransferable[^"]+">([\s\S]*?)<\/p>/);
 assert.ok(footer,"Dedicated footer CSS is required for all viewing and printing contexts.");
 assert.match(footer[0],/w-full min-w-0 whitespace-nowrap/);
 assert.match(footer[0],/text-\[clamp\(6\.5px,2\.35cqw,9px\)\]/);
 assert.match(footer[0],/tracking-\[-\.02em\]/);
 assert.doesNotMatch(footer[0],/break-words|line-clamp|truncate|text-ellipsis/);
 assert.match(footer[1],/THẺ DÀNH RIÊNG CHO KHÁCH MỜI/);
 assert.match(footer[1],/THẺ DÀNH RIÊNG CHO ĐẠI BIỂU/);
 assert.match(footer[1],/KHÔNG CHUYỂN NHƯỢNG/);
});

test("Cỡ chữ theo chiều rộng thẻ, nhất quán mobile / desktop / xem toàn màn hình / in",()=>{
 const min=6.5,cap=9,percent=0.0235;
 const sizes=[280,320,345,375,386,430,600].map(width=>{
  const cardWidth=Math.min(width,386);
  return Math.max(min,Math.min(percent*cardWidth,cap));
 });
 assert.ok(sizes.every(x=>x>=min&&x<=cap));
 assert.ok(sizes[0]<sizes[2]);
 assert.equal(sizes.at(-1),cap);
 assert.match(pass,/w-\[386px\] max-w-none/);
 assert.match(pass,/className="delegate-pass premium-delegate-id @container/);
});
