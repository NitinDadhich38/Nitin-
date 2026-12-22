import { getMemberContext } from "@/lib/membership/access";
import { MemberPage } from "@/components/membership/member-page";
import { ProfileEditor } from "@/components/membership/social";
import { createAdminClient } from "@/lib/supabase/admin";
import { demoMode } from "@/lib/membership/session";
export default async function Page(){
 const ctx=await getMemberContext();
 const {data,error}=demoMode()?{data:null,error:null}:await createAdminClient().from("social_profile")
 .select("handle,display_name,city,bio,avatar,visibility,hidden").eq("member_id",ctx.member.id).maybeSingle();
 return <MemberPage ctx={ctx} active="/membership/account/profile" title="My profile">
 {error?<p>Profile settings unavailable. Your preferences have not changed.</p>:<>
 {data?.hidden&&<p>PRAN has paused sharing for this profile.</p>}
 <ProfileEditor initial={data?{display_name:data.display_name,handle:data.handle,city:data.city,bio:data.bio,avatar:data.avatar,visibility:data.visibility}:{display_name:"",handle:"",city:"",bio:"",avatar:null,visibility:"private"}}/></>}
 </MemberPage>
}
