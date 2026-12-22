import {AdminPage} from "@/components/admin/admin-page";
import {Operation} from "@/components/admin/operation";
import {getStaffContext} from "@/lib/membership/access";
import {createAdminClient} from "@/lib/supabase/admin";
import {demoMode} from "@/lib/membership/session";
export default async function Certificates(){
 const ctx=await getStaffContext();
 if(demoMode())return <p>Certificate issue requires verified records in Supabase.</p>;
 const db=createAdminClient();
 const [pending,records]=await Promise.all([db.from("certificate_candidates").select("*"),db.from("certificate").select("id,fy,status,issued_at,member(full_name,member_no)").order("issued_at",{ascending:false})]);
 return <AdminPage ctx={ctx} title="Certificates" active="/admin/certificates">
 <section className="space-y-4 rounded-xl border bg-white p-6"><h2 className="font-display text-xl">Ready for issue</h2>
 <p>Confirm the invoice, registry evidence and serial range before issuing. The recorded three-way match must pass.</p>
 {pending.error?<p>Unable to check allocations.</p>:!pending.data.length?<p>No verified allocations awaiting issue.</p>:pending.data.map(x=><article key={x.id} className="border-t pt-3">
 <p>{x.fy} · Member {x.member_id} · {x.tco2e} tCO₂e</p><p>{x.registry} · {x.registry_retirement_id} · {x.serial_start} – {x.serial_end}</p>
 <Operation action="issue" id={x.id}/></article>)}</section>
 <section className="mt-5 space-y-3 rounded-xl border bg-white p-6"><h2 className="font-display text-xl">Certificate register</h2>
 {records.error?<p>Unable to load register.</p>:!records.data.length?<p>No certificates recorded.</p>:records.data.map((x:any)=><p key={x.id}>{x.fy} · {x.member?.full_name} · {x.status} · {x.id}</p>)}</section>
 </AdminPage>
}
