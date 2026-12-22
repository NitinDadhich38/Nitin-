import {createAdminClient} from "@/lib/supabase/admin";
import {sender,pranEmail} from "@/lib/pran-email";
type Payload={text:string;internal:boolean;replyTo:string};
type Mail={id:string;recipient:string;subject:string;payload:Payload};
async function dispatch(mail:Mail){
 const db=createAdminClient();
 const {recipient,subject,payload:{text,internal,replyTo}}=mail;
 let state="unknown",provider_id:string|null=null;
 try{
  const {Resend}=await import("resend");
  const result=await new Resend(process.env.RESEND_API_KEY).emails.send({
   from:sender,to:recipient,replyTo,...pranEmail(subject,text,internal)
  },{idempotencyKey:"pran/"+mail.id});
  provider_id=result.data?.id??null;
  state=provider_id?"accepted":result.error?.statusCode?"failed":"unknown";
 }catch{console.warn("[PRAN] Mail delivery could not be confirmed.")}
 const {error}=await db.from("mail_log").update({state,provider_id,...(provider_id?{payload:null}:{})}).eq("id",mail.id);
 if(error) console.warn("[PRAN] Check mail provider before retry.");
 return !!provider_id;
}
export async function enqueue(recipient:string,subject:string,payload:Payload){
 const db=createAdminClient();
 const {data,error}=await db.from("mail_log").insert({recipient,subject,payload}).select("id").single();
 if(error)return false;
 return dispatch({id:data.id,recipient,subject,payload});
}
export async function retry(id:string){
 const db=createAdminClient();
 const {data}=await db.from("mail_log").select("attempts").eq("id",id).eq("state","failed").maybeSingle();
 if(!data)return false;
 const {data:mail}=await db.from("mail_log").update({state:"sending",attempts:data.attempts+1,last_attempt:new Date().toISOString()})
 .eq("id",id).eq("state","failed").eq("attempts",data.attempts).select("id,recipient,subject,payload").maybeSingle();
 return mail?dispatch(mail):false;
}
