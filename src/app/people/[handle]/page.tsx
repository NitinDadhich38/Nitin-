import {notFound} from "next/navigation";
import Link from "next/link";
import {directory,personalReports} from "@/lib/membership/directory";
import {memberCaller} from "@/lib/membership/api";
import {ProfileView} from "@/components/membership/social";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{handle:string}>}){
 const {handle}=await params;
 if(!/^[a-z0-9_]{3,30}$/.test(handle))return notFound();
 const caller=await memberCaller();
 const id=caller instanceof Response?null:caller.member.id;
 const [person]=await directory(id,handle);
 if(!person)return notFound();
 return <main className="mx-auto min-h-screen max-w-3xl px-5 py-24 text-pran-forest">
 <Link className="mb-6 inline-block underline" href={id?"/membership/account/community":"/membership/sign-in"}>{id?"← Community":"Sign in to PRAN"}</Link>
 <ProfileView person={person} mine={id?await personalReports(id):[]} signedIn={!!id}/>
 </main>
}
