import { z } from "zod";
import { memberCaller,json,readJson } from "@/lib/membership/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { demoMode } from "@/lib/membership/session";

const handle=z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/);
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("save"),handle,display_name:z.string().trim().min(1).max(60),
 bio:z.string().trim().max(180),city:z.string().trim().max(60),
 avatar:z.string().max(90000).regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/).nullable(),
 visibility:z.enum(["private","community","public"])}),
 z.object({action:z.literal("follow"),handle,enabled:z.boolean()})
]);

export async function POST(req:Request){
 const caller=await memberCaller();
 if(caller instanceof Response) return caller;
 if(demoMode())return json({error:"Community changes require Supabase."},503);
 const parsed=schema.safeParse(await readJson(req));
 if(!parsed.success) return json({error:"Check your handle, photo and profile fields."},400);
 const db=createAdminClient(), id=caller.member.id;
 if(parsed.data.action==="save"){
  const {action,...fields}=parsed.data;
  const {error}=await db.from("social_profile").upsert({...fields,member_id:id,updated_at:new Date().toISOString()},{onConflict:"member_id",defaultToNull:false});
  if(error) return json({error:error.code==="23505"?"That handle is already taken.":"Could not save this profile."},409);
 }else{
  const {data}=await db.from("social_profile").select("member_id").eq("handle",parsed.data.handle).eq("hidden",false).neq("visibility","private").maybeSingle();
  if(!data||data.member_id===id)return json({error:"Profile unavailable."},404);
  const pair={follower:id,target:data.member_id};
  const {error}=parsed.data.enabled?await db.from("social_follow").upsert(pair):await db.from("social_follow").delete().match(pair);
  if(error)return json({error:"Could not change following."},409);
 }
 return json({ok:true});
}
