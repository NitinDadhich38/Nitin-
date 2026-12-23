// Read-only. Never print keys, addresses, status tokens or customer records.
require("@next/env").loadEnvConfig(process.cwd());
const {createClient}=require("@supabase/supabase-js");
const e=process.env;
const db=createClient(e.NEXT_PUBLIC_SUPABASE_URL,e.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
function check(name,ok){
 console.log(ok?"PASS":"CHECK",name);
 if(!ok)process.exitCode=1;
}
async function main(){
 const {data,error}=await db.storage.getBucket("membership");
 check("Private membership bucket",!error&&data?.public===false);
 const {data:owners}=await db.from("staff").select("user_id,email").eq("active",true).eq("role","owner");
 const owner=owners?.length===1 && owners[0].user_id ? (await db.auth.admin.getUserById(owners[0].user_id)).data.user : null;
 check("One confirmed active owner",Boolean(owner?.email_confirmed_at && owner.email===owners?.[0].email));
 const r=await fetch(e.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/",{headers:{apikey:e.SUPABASE_SERVICE_ROLE_KEY,Authorization:"Bearer "+e.SUPABASE_SERVICE_ROLE_KEY}});
 if(!r.ok)throw Error("Schema unavailable");
 const {paths}=await r.json();
 for(const path of ["member_request","member","payment","ledger","ledger_line","intake","social_profile","social_follow","document_version","contact_enquiries","mail_log","operations_summary","certificate_candidates","rpc/issue_pran_certificate","emission_summary","rpc/save_worksheet","rpc/member_directory","rpc/open_paid_member","rpc/approve_stage","rpc/get_request_status"])check(path,!!paths["/"+path]);
 check("HTTPS canonical domain",e.NEXT_PUBLIC_SITE_URL==="https://www.pranglobal.com");
 check("Session secret configured",(e.MEMBERSHIP_SESSION_SECRET||"").length>=32);
 for(const k of ["PRAN_FROM_EMAIL","PRAN_TEAM_EMAIL","RESEND_API_KEY"])check(k+" present",!!e[k]);
 console.log("This check does not send email, verify DNS or verify backups.");
}
main().catch(()=>{console.error("Could not complete provider checks.");process.exitCode=1});
