const assert=require("node:assert/strict"),ts=require("typescript"),fs=require("node:fs");
async function main(){
 const pdf=await import("@react-pdf/renderer");
 const mocks={
 "@react-pdf/renderer":pdf,
 "@/lib/membership/api":{memberCaller:async()=>({member:{id:"private",member_no:7},stage:"certificate"}),json:(v,status)=>new Response(JSON.stringify(v),{status})},
 "@/lib/membership/session":{demoMode:()=>false},
 "@/lib/membership/directory":{personalReports:async()=>[{fy:"test",version:1,published_at:"2026-12-01",categories:{travel:1},total:1,margin:0.1,retired:0,method_version:"test"}]},
 "@/lib/supabase/admin":{createAdminClient:()=>({from(){return this},select(){return this},eq(key,v){if(key==="member_id")assert.equal(v,"private");return this},in(){return this},maybeSingle:async()=>({data:{id:"synthetic",fy:"2026",version:1,issued_at:"2026-12-01",content_hash:"test",allocation:{tco2e:1,serial_start:"A",serial_end:"A",retirement:{registry:"Test",registry_retirement_id:"Test",retired_on:"2026-11-30",verified_at:"2026-12-01"}}}})})}
 };
 for(const name of ["report","certificate"]){
  const src=fs.readFileSync("src/app/api/membership/"+name+"/route.ts","utf8");
  const code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const exports={};new Function("exports","require",code)(exports,key=>mocks[key]??require(key));
  const result=await exports.GET(new Request("https://example.org/?fy=test&id=synthetic"));
  assert.equal(result.headers.get("Cache-Control"),"private, no-store");
  assert.equal(Buffer.from(await result.arrayBuffer()).subarray(0,5).toString(),"%PDF-");
  if(name==="report")assert.equal((await exports.GET(new Request("https://example.org/?fy=missing"))).status,404);
  console.log("PASS: private synthetic "+name+" PDF");
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
