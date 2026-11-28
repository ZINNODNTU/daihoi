import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";

function source(path){
 return readFileSync(new URL("../"+path,import.meta.url),"utf8");
}
function displayName(){
 const script=ts.transpileModule(source("src/lib/bch-display-name.ts"),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022
 }}).outputText;
 const m={exports:{}};
 new Function("module","exports",script)(m,m.exports);
 return m.exports.formatBchCandidateName;
}
test("BCH names are uppercase with all Vietnamese diacritics intact regardless of input casing",()=>{
 const format=displayName();
 const originals=[
  ["nguyễn thị liệu","NGUYỄN THỊ LIỆU"],
  ["Trần Đức Mạnh","TRẦN ĐỨC MẠNH"],
  ["đỖ vĂn hỒNg","ĐỖ VĂN HỒNG"],
  ["  phạm   thị   mỹ  duyên  ","PHẠM THỊ MỸ DUYÊN"],
  ["đặng hoàng anh","ĐẶNG HOÀNG ANH"],
  ["Nguyê\u0303n thị lý","NGUYỄN THỊ LÝ"],
  ["LÊ THỊ PHƯƠNG","LÊ THỊ PHƯƠNG"]
 ];
 for(const [raw,expected] of originals)assert.equal(format(raw),expected);
 assert.equal(format(""),"");
 assert.equal(format(null),"");
 assert.equal(format(undefined),"");
 // Formatting must not mutate the value supplied by import, edit forms or Supabase.
 const original="Nguyễn Văn An";
 assert.equal(format(original),"NGUYỄN VĂN AN");
 assert.equal(original,"Nguyễn Văn An");
});
test("Đoàn/Hội delegate and guest view share uppercase rendered BCH candidate name",()=>{
 const carousel=source("src/components/delegate-bch-carousel.tsx");
 const guest=source("src/components/guest-congress-reader.tsx");
 const delegate=source("src/app/my-card/bch/page.tsx");
 const newCommittee=source("src/app/my-card/bch-new/page.tsx");
 assert.match(carousel,/const displayName=formatBchCandidateName\(candidate\.full_name\)/);
 assert.match(carousel,/<h3[^>]*>\{displayName\}<\/h3>/);
 assert.match(carousel,/\{formatBchCandidateName\(item\.full_name\)\}<\/option>/);
 assert.match(carousel,/aria-label=\{"Hồ sơ "\+formatBchCandidateName\(candidate\.full_name\)\}/);
 assert.match(carousel,/function BchCandidateGrid/);
 assert.match(carousel,/function BchCandidateSlides/);
 assert.match(carousel,/congressKind:CongressTitleKind/);
 assert.match(guest,/DelegateBchCarousel items=\{candidates\.map/);
 assert.match(guest,/DelegateBchCarousel items=\{committee\.members\.map/);
 assert.match(delegate,/<DelegateBchCarousel items=\{candidates\}/);
 assert.match(newCommittee,/<DelegateBchCarousel/);
});
test("BCH management, ballot, and launch display uppercase without rewriting stored data",()=>{
 for(const [file,pattern] of [
  ["src/components/bch-candidates-client.tsx",/formatBchCandidateName\(item\.full_name\)/],
  ["src/components/bch-ballot-editor.tsx",/formatBchCandidateName\(item\.full_name\)/],
  ["src/components/bch-ballots-client.tsx",/formatBchCandidateName\(item\.full_name\)/],
  ["src/components/bch-new-committee-launch.tsx",/formatBchCandidateName\(candidate\.full_name\)/]
 ]){
  assert.match(source(file),pattern,file);
 }
 const manager=source("src/components/bch-candidates-client.tsx");
 assert.match(manager,/full_name:c\.full_name/);
 assert.match(manager,/makeBchWorkbookRows/);
 assert.match(manager,/full_name:delegate\.full_name/);
 const api=source("src/app/api/bch-candidates/route.ts");
 assert.doesNotMatch(api,/formatBchCandidateName/);
});
