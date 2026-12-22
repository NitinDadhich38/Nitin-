import {sendMemberEmail} from "@/lib/membership-mail";
import {staffCaller,readJson,json} from "@/lib/membership/api";
import {createAdminClient} from "@/lib/supabase/admin";
import {demoMode} from "@/lib/membership/session";
import {requests} from "@/lib/membership/store";
import {retry} from "@/lib/mail-outbox";
import {z} from "zod";
export async function POST(req:Request){
 const caller=await staffCaller();
 if(caller instanceof Response)return caller;
 if(demoMode())return json({error:"Unavailable"},503);
 const parsed=z.object({id:z.uuid(),action:z.enum(["issue","retry","hide","restore","resolve","reopen"])}).safeParse(await readJson(req));
 if(!parsed.success)return json({error:"Check record."},400);
 const {action,id}=parsed.data,db=createAdminClient();
 if(action==="issue"){
  const {data,error}=await db.rpc("issue_pran_certificate",{p_id:id,p_staff:caller.staff.id});
  if(error||!data)return json({error:"Check the allocation and verification status."},409);
  const {data:member}=await db.from("member").select("email").eq("id",data).single();
  if(member)await sendMemberEmail(member.email,"Your PRAN certificate is ready","Sign in to your private PRAN account and open Certificate to view your record.\n\nSign in at https://www.pranglobal.com/membership/sign-in");
  return json({ok:true});
 }
 if(action==="retry")return await retry(id)?json({ok:true}):json({error:"Check delivery."},409);
 const profile=action==="hide"||action==="restore";
 const {error}=profile?await db.from("social_profile").update({hidden:action==="hide"}).eq("member_id",id).select("member_id").single()
 :await db.from("contact_enquiries").update({handled_by:action==="resolve"?caller.staff.id:null}).eq("id",id).select("id").single();
 if(error)return json({error:"Could not update record."},409);
 await db.from("audit_log").insert({actor:caller.staff.id,action,detail:id,member_id:profile?id:null});
 return json({ok:true});
}
export async function GET(){
 const caller=await staffCaller();
 if(caller instanceof Response)return caller;
 const rows=(await requests()).map(r=>["REQ-"+r.id.slice(-6),r.created_at,r.name,r.email,r.phone,r.city,r.decision,r.plan_interest]);
 const cell=(value:string|null)=>'"'+String(value??"").replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
 return new Response(["Reference,Date,Name,Email,Phone,City,Decision,Plan",...rows.map(r=>r.map(cell).join(","))].join("\r\n"),{headers:{"Content-Type":"text/csv;charset=utf-8","Content-Disposition":"attachment; filename=PRAN-applications.csv","Cache-Control":"private, no-store"}});
}
