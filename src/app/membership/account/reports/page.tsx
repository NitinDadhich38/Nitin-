import {getMemberContext} from "@/lib/membership/access";
import {payments} from "@/lib/membership/store";
import {personalReports} from "@/lib/membership/directory";
import {MemberPage} from "@/components/membership/member-page";
import {Breakdown} from "@/components/membership/social";
import {Estimate} from "@/components/membership/estimate";
export default async function Page(){
 const ctx=await getMemberContext();
 const [reports,records]=await Promise.all([personalReports(ctx.member.id),payments(ctx.member.id)]);
 return <MemberPage ctx={ctx} active="/membership/account/reports" title="Reports & transfers">
 <div className="space-y-5">
 <Breakdown reports={reports}/>
 {reports.map(r=><a className="block underline" key={r.fy} href={"/api/membership/report?fy="+encodeURIComponent(r.fy)}>Download {r.fy} report · PDF</a>)}
 <Estimate/>
 <section className="rounded-2xl border bg-white p-6">
 <h2 className="font-display text-2xl">Bank transfers</h2><p className="my-3 text-sm">PRAN staff confirm bank transfers manually. Contact your manager by WhatsApp or email for questions about a transfer.</p>
 {!records.length&&<p>No transfers recorded.</p>}
 {records.map(p=><div className="flex flex-wrap justify-between gap-2 border-t py-4 text-sm" key={p.id}>
 <span>{p.received_on} · {p.method.toUpperCase()} · {p.kind}</span>
 <span>Ref ending {p.reference.slice(-4)}</span><strong>₹{Number(p.amount_inr).toLocaleString("en-IN")}</strong></div>)}</section></div>
 </MemberPage>
}
