import { createAdminClient } from "@/lib/supabase/admin";
import { demoMode } from "./session";
import type { Person,Report } from "./community";
export async function directory(viewer:string|null,requested:string|null=null){
 if(demoMode()) return [];
 const people:Person[]=[];
 for(;;){
  const {data,error}=await createAdminClient().rpc("member_directory",{viewer,requested})
   .order("handle").range(people.length,people.length+199);
  if(error) throw new Error("Could not open the community directory. Check the community migration.");
  people.push(...data as Person[]);
  if(data.length<200) return people;
 }
}
export async function personalReports(memberId:string){
 if(demoMode()) return [];
 const {data,error}=await createAdminClient().from("emission_summary").select("*").eq("member_id",memberId)
 .order("period_end",{ascending:false,nullsFirst:false}).order("version",{ascending:false});
 if(error) throw new Error("Could not retrieve published reports.");
 return (data as Report[]).filter((r,i,a)=>a.findIndex(x=>x.fy===r.fy)===i);
}
