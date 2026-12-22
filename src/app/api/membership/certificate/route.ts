import {createElement as h} from "react";
import {Document,Page,Text,renderToBuffer} from "@react-pdf/renderer";
import {memberCaller,json} from "@/lib/membership/api";
import {createAdminClient} from "@/lib/supabase/admin";
import {demoMode} from "@/lib/membership/session";
export async function GET(req:Request){
 const caller=await memberCaller();
 if(caller instanceof Response)return caller;
 if(demoMode()||caller.stage!=="certificate")return json({error:"Unavailable"},403);
 const id=new URL(req.url).searchParams.get("id");
 const {data:c}=await createAdminClient().from("certificate")
 .select("id,fy,version,issued_at,content_hash,allocation!inner(tco2e,serial_start,serial_end,retirement!inner(registry,registry_retirement_id,retired_on,verified_at))")
 .eq("id",id).eq("member_id",caller.member.id).in("status",["issued","reissued"]).maybeSingle();
 const a=c?.allocation as any;
 const r=a?.retirement;
 if(!c||!r?.verified_at)return json({error:"Certificate unavailable."},404);
 const line=(s:string,fontSize=12)=>h(Text,{style:{fontSize,marginBottom:18}},s);
 const bytes=await renderToBuffer(h(Document,{},h(Page,{size:"A4",style:{padding:54,color:"#123d32"}},
 line("PRAN GLOBAL    /    "+c.fy),line("Retirement certificate",28),
 line("PRAN member "+caller.member.member_no+"    /    Version "+c.version),
 line(a.tco2e+" tCO2e retired",24),line("Registry: "+r.registry+"    /    "+r.registry_retirement_id),
 line("Retired on "+r.retired_on),line("Serial range: "+a.serial_start+" - "+a.serial_end),
 line("Issued "+c.issued_at?.slice(0,10)),line("Certificate ID: "+c.id,10),
 line("Record hash: "+c.content_hash,9),line("This record documents an allocation of retired credits. It does not certify carbon neutrality.",10))));
 return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=PRAN-certificate.pdf","Cache-Control":"private, no-store"}});
}
