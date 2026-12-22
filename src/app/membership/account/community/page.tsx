import { getMemberContext } from "@/lib/membership/access";
import { MemberPage } from "@/components/membership/member-page";
import { Community } from "@/components/membership/social";
import { directory,personalReports } from "@/lib/membership/directory";
export default async function Page(){
 const ctx=await getMemberContext();
 const [people,mine]=await Promise.all([directory(ctx.member.id),personalReports(ctx.member.id)]);
 return <MemberPage ctx={ctx} active="/membership/account/community" title="Community">
 <Community people={people} mine={mine}/></MemberPage>
}
