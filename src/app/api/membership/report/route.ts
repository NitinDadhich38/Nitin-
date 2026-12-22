import {createElement as h} from "react";
import {Document,Page,Text,renderToBuffer} from "@react-pdf/renderer";
import {memberCaller,json} from "@/lib/membership/api";
import {personalReports} from "@/lib/membership/directory";
export async function GET(req:Request){
 const caller=await memberCaller();
 if(caller instanceof Response)return caller;
 const fy=new URL(req.url).searchParams.get("fy");
 const r=(await personalReports(caller.member.id)).find(x=>x.fy===fy);
 if(!r)return json({error:"Report unavailable."},404);
 const line=(s:string,fontSize=12)=>h(Text,{style:{fontSize,marginBottom:16}},s);
 const bytes=await renderToBuffer(h(Document,{},h(Page,{size:"A4",style:{padding:54,color:"#123d32"}},
 line("PRAN    /    PERSONAL FOOTPRINT                                      "+r.fy,11),
 line("Annual emissions report",28),line("Member "+caller.member.member_no+"    /    Version "+r.version+"    /    Published "+r.published_at.slice(0,10)),
 line((r.period_start??"")+" to "+(r.period_end??"")),
 line(r.total.toFixed(3)+" tCO2e",32),line("Working allowance +/- "+r.margin.toFixed(3)+" tCO2e"),
 ...Object.entries(r.categories??{}).map(([k,v])=>line(k.toUpperCase()+"     "+v.toFixed(3)+" tCO2e")),
 line("Verified credits retired separately: "+r.retired.toFixed(3)+" tCO2e"),
 line(r.method_version,10),line("See your private ledger for evidence, exclusions and assumptions. This report is an estimate and does not certify carbon neutrality.",10))));
 return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=PRAN-report.pdf","Cache-Control":"private, no-store"}});
}
