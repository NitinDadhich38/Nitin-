"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";
export function Operation({action,id}:{action:string;id:string}){
 const router=useRouter(),[busy,set]=useState(false),[error,msg]=useState("");
 return <div><button className="rounded-lg border px-3 py-2 capitalize" disabled={busy} onClick={async()=>{
 if(action==="issue"&&!confirm("Issue this verified certificate and notify the member?"))return;
 set(true);msg("");
 try{const res=await fetch("/api/admin/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,id})});
 if(!res.ok)msg("Could not complete this action. Check the record and provider status.");router.refresh()}
 catch{msg("Connection interrupted. Refresh to check the result.")}finally{set(false)}
 }}>{busy?"Working…":action==="retry"?"Retry email":action}</button><span role="status">{error}</span></div>
}
