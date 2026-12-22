"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {cohort,metric,reduction,type Person,type Profile,type Report} from "@/lib/membership/community";

const box="rounded-2xl border border-pran-forest/15 bg-white p-5 sm:p-7";
const field="block w-full rounded-xl border border-pran-forest/20 bg-white p-3 text-sm text-pran-forest";
const button="inline-flex items-center justify-center rounded-full bg-pran-forest px-5 py-2.5 text-sm text-white disabled:opacity-50";
const label="text-[11px] font-semibold uppercase tracking-[.16em] opacity-75";
async function send(body:object){
 const res=await fetch("/api/membership/community",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 if(!res.ok)throw new Error((await res.json()).error||"Please try again.");
}
export function ProfileEditor({initial}:{initial:Profile}){
 const [form,set]=useState(initial),[message,msg]=useState(""),[busy,wait]=useState(false);
 const [saved,save]=useState(initial);
 const router=useRouter();
 async function photo(file:File){
  wait(true);msg("");
  try{
   if(file.size>5000000||!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error();
   const img=await createImageBitmap(file);
   const canvas=document.createElement("canvas");canvas.width=canvas.height=192;
   const s=Math.min(img.width,img.height);
   canvas.getContext("2d")!.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,192,192);
   img.close();set(f=>({...f,avatar:canvas.toDataURL("image/jpeg",0.85)}));
  }catch{msg("Choose a JPG, PNG or WebP up to 5 MB.")}finally{wait(false)}
 }
 return <form className={box+" space-y-5 text-sm"} onSubmit={async e=>{
  e.preventDefault();wait(true);msg("");
  try{await send({...form,action:"save"});msg("Profile saved.");save(form);router.refresh()}
  catch(e){msg((e as Error).message)}finally{wait(false)}
 }}>
 <div className="flex flex-wrap items-center gap-4">
 {form.avatar&&<><img alt="Profile" className="h-20 w-20 rounded-full" src={form.avatar}/><button type="button" onClick={()=>set({...form,avatar:null})}>Remove photo</button></>}
 <label>Photo · optional<input className="block max-w-full" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>e.target.files?.[0]&&photo(e.target.files[0])}/></label></div>
 <div className="grid gap-4 sm:grid-cols-2">
 <label>Display name<input required maxLength={60} className={field} value={form.display_name} onChange={e=>set({...form,display_name:e.target.value})}/></label>
 <label>Handle · 3–30 letters, digits or underscores<input className={field} required pattern="[a-z0-9_]{3,30}" value={form.handle} onChange={e=>set({...form,handle:e.target.value.toLowerCase()})}/></label>
 <label>City · optional<input className={field} maxLength={60} value={form.city} onChange={e=>set({...form,city:e.target.value})}/></label>
 <label>Who can see my profile?<select className={field} value={form.visibility} onChange={e=>set({...form,visibility:e.target.value as Profile["visibility"]})}>
 <option value="private">Private</option><option value="community">PRAN members</option><option value="public">Anyone with the link</option></select></label></div>
 <label className="block">Bio<textarea className={field} maxLength={180} value={form.bio} onChange={e=>set({...form,bio:e.target.value})}/></label>
 <p>Sharing includes these fields, follow counts, all past and future published annual summaries, category totals and verified retirement amounts. Keep contact and bank details out of your bio. Switch to private to remove your page from view.</p>
 <div className="flex flex-wrap items-center gap-4"><button className={button} disabled={busy}>Save profile</button>
 {saved.visibility!=="private"&&<Link className="underline" href={"/people/"+saved.handle}>View my page</Link>}
 <span role="status">{message}</span></div></form>
}

export function Breakdown({reports,mine=[]}:{reports:Report[];mine?:Report[]}){
 const [index,set]=useState(0),r=reports[index]??reports[0];
 if(!r)return <p className={box}>No published reports yet.</p>;
 const match=cohort(r)?mine.find(x=>cohort(x)===cohort(r)):undefined;
 const change=reduction(reports.slice(index));
 return <section className={box+" space-y-5"}>
 <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl">Annual footprint</h2>
 <select aria-label="Reporting year" className="rounded-lg border p-2" value={index} onChange={e=>set(Number(e.target.value))}>{reports.map((x,i)=><option key={x.fy} value={i}>{x.fy} · v{x.version}</option>)}</select></div>
 <div><strong className="font-display text-4xl">{r.total.toFixed(3)}</strong> tCO₂e
 <p className="mt-1 text-sm">Working allowance ±{r.margin.toFixed(3)} · {(r.total/12).toFixed(3)} tCO₂e monthly average</p></div>
 {change&&<p>{change.tonnes>0?"Reduced":change.tonnes<0?"Increased":"Unchanged"} by {Math.abs(change.tonnes).toFixed(3)} tCO₂e year on year {change.percent!==null&&"("+Math.abs(change.percent).toFixed(1)+"%)"}</p>}
 {match?<p className="rounded-xl bg-pran-forest/5 p-3">Your footprint for the same period was {match.total.toFixed(3)} tCO₂e. Difference of {Math.abs(match.total-r.total).toFixed(3)} tCO₂e.</p>:mine.length>0&&<p>No matching period and method for comparison.</p>}
 {Object.entries(r.categories??{}).sort((a,b)=>b[1]-a[1]).map(([k,v])=><div key={k}>
 <div className="flex justify-between gap-2 text-sm"><span className="capitalize">{k}</span><span>{v.toFixed(3)} t {match&&" · You "+(match.categories?.[k]?.toFixed(3)??"—")}</span></div>
 <div className="mt-2 h-2 rounded-full bg-pran-forest/10"><div className="h-full rounded-full bg-pran-forest" style={{width:Math.max(0,Math.min(100,100*v/(r.total||1)))+"%"}}/></div></div>)}
 <p className="border-t pt-4 text-sm">Verified credits retired separately · {r.retired.toFixed(3)} tCO₂e</p>
 <p className="text-xs opacity-75">{r.period_start} — {r.period_end} · {r.method_version}</p></section>
}
export function ProfileView({person:p,mine,signedIn}:{person:Person;mine:Report[];signedIn:boolean}){
 const router=useRouter(),[busy,wait]=useState(false),[message,msg]=useState("");
 return <div className="space-y-5">
 <section className="overflow-hidden rounded-2xl bg-pran-forest p-7 text-white">
 <p className={label}>PRAN member · {p.visibility}</p>
 <div className="my-6 flex items-center gap-4">
 {p.avatar&&<img className="h-16 w-16 rounded-full" src={p.avatar} alt=""/>}
 <div className="min-w-0 break-words"><h1 className="font-display text-3xl">{p.display_name}</h1>@{p.handle} {p.city&&" · "+p.city}</div></div>
 <p className="break-words">{p.bio}</p><p className="my-4 text-sm">{p.followers} followers · {p.following} following</p>
 <div className="flex flex-wrap items-center gap-4">
 {signedIn&&!p.own&&<button className="rounded-full bg-white px-5 py-2 text-pran-forest" disabled={busy} onClick={async()=>{
 wait(true);try{await send({action:"follow",handle:p.handle,enabled:!p.followed});router.refresh()}catch{msg("Could not update following.")}finally{wait(false)}
 }}>{p.followed?"Unfollow":"Follow"}</button>}
 {p.own&&<Link href="/membership/account/profile">Edit profile</Link>}
 <button className="underline" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);msg("Link copied")}catch{msg(location.href)}}}>Copy {p.visibility==="community"?"members-only ":""}link</button>
 <span role="status">{message}</span></div></section>
 <Breakdown reports={p.reports} mine={p.own?[]:mine}/></div>
}
const modes:Record<string,string>={latest:"Recent reports",following:"Following",total:"Lowest footprint",percent:"Most improved (%)",tonnes:"Largest reduction",retired:"Credits retired"};
export function Community({people,mine}:{people:Person[];mine:Report[]}){
 const [q,search]=useState(""),[mode,sort]=useState("latest"),[city,filter]=useState(""),[period,select]=useState(""),[limit,more]=useState(20);
 const groups=Array.from(new Set(people.map(p=>cohort(p.reports[0])).filter(Boolean))).sort().reverse();
 const group=period||groups[0], ranked=mode!=="latest"&&mode!=="following";
 const list=people.filter(p=>(!city||p.city===city)&&(mode!=="following"||p.followed)&&(!ranked||(cohort(p.reports[0])===group&&metric(p,mode)!==null)))
 .sort((a,b)=>ranked?(mode==="total"?1:-1)*(metric(a,mode)!-metric(b,mode)!):(b.reports[0]?.published_at??"").localeCompare(a.reports[0]?.published_at??""));
 const rows=list.filter(p=>(p.handle+" "+p.display_name).toLowerCase().includes(q.trim().toLowerCase().replace(/^@/,"")));
 const rank=(p:Person)=>list.findIndex(x=>metric(x,mode)===metric(p,mode))+1;
 const me=list.find(p=>p.own);
 return <div className="space-y-5"><section className="rounded-2xl bg-pran-forest p-6 text-white">
 <p className={label}>PRAN · Member directory</p><h2 className="my-3 font-display text-3xl">{ranked&&me?"You rank #"+rank(me)+" of "+list.length:people.length+" shared profiles"}</h2>
 <p className="mb-4 text-sm">{ranked?"Rankings use the latest complete reports with matching dates and methods.":"Open a profile to compare published years. Sharing is optional."}</p>
 <Link className="underline" href="/membership/account/profile">Manage my profile →</Link></section>
 <div className="grid gap-3 sm:grid-cols-3">
 <input className={field} aria-label="Search members" placeholder="Name or @handle" value={q} onChange={e=>search(e.target.value)}/>
 <select aria-label="Sort members" className={field} value={mode} onChange={e=>sort(e.target.value)}>{Object.entries(modes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <select className={field} aria-label="City" value={city} onChange={e=>filter(e.target.value)}><option value="">All cities</option>{Array.from(new Set(people.map(p=>p.city).filter(Boolean))).sort().map(c=><option key={c}>{c}</option>)}</select></div>
 {ranked&&<select className={field} aria-label="Reporting group" value={group??""} onChange={e=>select(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</select>}
 {!rows.length&&<p className={box}>No shared profiles match this view yet.</p>}
 {rows.slice(0,limit).map(p=><Link key={p.handle} href={"/people/"+p.handle} className={box+" flex flex-wrap items-center gap-4 hover:border-pran-forest"}>
 <span className="grid h-12 w-12 place-items-center rounded-full bg-pran-forest/10 font-display text-xl">{ranked?"#"+rank(p):p.display_name[0]}</span>
 <div className="min-w-0 flex-1 break-words"><strong>{p.display_name}</strong><p className="text-sm">@{p.handle} {p.city&&" · "+p.city}</p></div>
 <div className="text-right">{ranked?metric(p,mode)?.toFixed(mode==="percent"?1:3)+(mode==="percent"?"%":" tCO₂e"):p.reports[0]?.total.toFixed(3)?p.reports[0].total.toFixed(3)+" tCO₂e":"Awaiting report"}
 <p className="text-xs opacity-70">{p.reports[0]?.fy} {p.followed&&" · Following"}</p></div></Link>)}
 {rows.length>limit&&<button className={button} onClick={()=>more(limit+20)}>Show more</button>}
 {mine.length>0&&<Link className="block underline" href="/membership/account/reports">View my own reports</Link>}</div>
}
