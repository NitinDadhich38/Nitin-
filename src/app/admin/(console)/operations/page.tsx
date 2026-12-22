import Link from "next/link";
import {AdminPage} from "@/components/admin/admin-page";
import {getStaffContext} from "@/lib/membership/access";
import {createAdminClient} from "@/lib/supabase/admin";
import {demoMode} from "@/lib/membership/session";
import {Operation} from "@/components/admin/operation";
const tabs=["Enquiries","Email","Profiles","Staff"];
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string;page?:string}>}){
 const ctx=await getStaffContext();
 if(demoMode())return <p>Operations requires a Supabase connection.</p>;
 const params=await searchParams,tab=tabs.find(t=>t===params.tab)??tabs[0],page=Math.max(0,parseInt(params.page??"")||0);
 const db=createAdminClient();
 const start=page*25;
 const [stats,rows]=await Promise.all([db.from("operations_summary").select("*").single(),
 (tab==="Email"?db.from("mail_log").select("id,recipient,subject,state,attempts,created_at").order("created_at",{ascending:false})
 :tab==="Profiles"?db.from("social_profile").select("member_id,display_name,handle,visibility,hidden").order("handle")
 :tab==="Staff"?db.from("staff").select("id,name,role,active,user_id").order("name")
 :db.from("contact_enquiries").select("*").order("created_at",{ascending:false})).range(start,start+25)]);
 const s=stats.data;
 return <AdminPage ctx={ctx} active="/admin/operations" title="Operations">
 {s?<div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{[
 ["Applications",s.applications],["Pending review",s.pending],["Awaiting transfer",s.awaiting],["Members",s.members],
 ["Bank records · INR",Number(s.received).toLocaleString("en-IN")],["Open enquiries",s.enquiries],["Reports published",s.reports],["Mail errors",s.failed],["Review needed",s.review]
 ].map(([name,value])=><div key={name} className="rounded-xl border bg-white p-4"><p className="text-xs">{name}</p><strong className="mt-2 block font-display text-2xl">{value}</strong></div>)}</div>:<p>Apply the operations migration to view totals.</p>}
 <div className="my-6 flex flex-wrap gap-4 text-sm underline"><Link href="/admin/requests">Manage applications</Link><a href="/api/admin/operations">Export applications CSV</a></div>
 <nav className="flex flex-wrap gap-2">{tabs.map(t=><Link className={"rounded-full border px-4 py-2 text-sm "+(tab===t?"bg-pran-forest text-white":"bg-white")} key={t} href={"?tab="+t}>{t}</Link>)}</nav>
 {tab==="Email"&&<p className="my-4 text-sm">Accepted means the provider took the message. Check Resend for delivery or uncertain results before resending.</p>}
 {rows.error?<p>Records unavailable. Check database configuration.</p>:!rows.data?.length?<p className="py-6">No records here yet.</p>:null}
 <div className="my-4 divide-y rounded-xl border bg-white">
 {rows.data?.slice(0,25).map((r:Record<string,any>)=><article className="space-y-2 break-words p-4 text-sm" key={r.id??r.member_id}>
 {r.created_at&&<time className="text-xs opacity-70">{new Date(r.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</time>}
 {tab==="Email"?<><p>{r.subject} · {r.recipient}</p><p>{r.state} · {r.attempts} attempts</p>{r.state==="failed"&&<Operation action="retry" id={r.id}/>}</>
 :tab==="Profiles"?<><p>{r.display_name} · @{r.handle} · {r.visibility}</p><Operation action={r.hidden?"restore":"hide"} id={r.member_id}/></>
 :tab==="Staff"?<p>{r.name} · {r.role} · {r.active&&r.user_id?"Linked and active":"Inactive or unlinked"}</p>
 :<><p><strong>{r.name}</strong> · {r.company} · {r.interest}</p><p>{r.email} · {r.phone}</p><p className="whitespace-pre-wrap">{r.message}</p><Operation action={r.handled_by?"reopen":"resolve"} id={r.id}/></>}
 </article>)}</div>
 <div className="flex gap-6 underline">{page>0&&<Link href={"?tab="+tab+"&page="+(page-1)}>Previous</Link>}{(rows.data?.length??0)>25&&<Link href={"?tab="+tab+"&page="+(page+1)}>Next</Link>}</div>
 </AdminPage>
}
