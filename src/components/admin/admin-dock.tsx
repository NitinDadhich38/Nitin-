"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, Inbox, Users, ClipboardCheck, Menu, X, Download } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void> };
export function InstallAdmin(){
  const [event,setEvent]=useState<InstallEvent>();
  const [installed,setInstalled]=useState(false);
  useEffect(()=>{
    function ready(e:Event){e.preventDefault();setEvent(e as InstallEvent)}
    function done(){setInstalled(true)}
    if(matchMedia("(display-mode: standalone)").matches) done();
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("appinstalled",done);
    return ()=>{window.removeEventListener("beforeinstallprompt",ready);window.removeEventListener("appinstalled",done)};
  },[]);
  if(installed) return null;
  return <div className="mt-5 text-sm leading-6">
    {event ? <button type="button" className="flex min-h-11 items-center gap-2 underline" onClick={async()=>{setEvent(undefined); await event.prompt()}}><Download size={17}/>Install PRAN Admin</button> :
    <details><summary className="cursor-pointer py-3 font-medium">Add PRAN Admin to your phone</summary>
      <p>In Android Chrome, open the menu and choose Add to Home screen, then Install. On iPhone, use Safari → Share → Add to Home Screen.</p>
      <p className="mt-2">Use the HTTPS site and open your email link in the same browser you used to request it. An internet connection is required.</p>
    </details>}
  </div>
}
const tabs = [
  ["operations","Home",LayoutDashboard],["requests","Requests",Inbox],
  ["members","Members",Users],["approvals","Approvals",ClipboardCheck]
] as const;

export function AdminDock({active,items}:{active:string;items:{href:string;label:string}[]}){
  const dialog=useRef<HTMLDialogElement>(null);
  return <>
    <nav aria-label="Quick access" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-white px-1 pt-1 text-[11px] font-medium text-pran-forest shadow-lg lg:hidden" style={{paddingBottom:"max(6px, env(safe-area-inset-bottom))"}}>
      {tabs.map(([slug,label,Icon])=>{
        const href="/admin/"+slug;
        const selected=active===href || active.startsWith(href+"/");
        return <Link key={slug} href={href} aria-current={selected?"page":undefined} className={"flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl "+(selected?"bg-pran-forest text-white":"")}><Icon size={20}/>{label}</Link>
      })}
      <button type="button" onClick={()=>dialog.current?.showModal()} className="flex flex-col items-center justify-center gap-1"><Menu size={20}/>More</button>
    </nav>
    <dialog ref={dialog} aria-label="All admin tools" className="m-auto max-h-[85dvh] w-[92vw] max-w-md rounded-3xl bg-white p-5 text-pran-forest backdrop:bg-black/50">
      <div className="mb-3 flex items-center justify-between"><strong>All admin tools</strong><button className="p-3" aria-label="Close" onClick={()=>dialog.current?.close()}><X size={20}/></button></div>
      <div className="grid grid-cols-2 gap-2">{items.map(i=><Link key={i.href} href={i.href} onClick={()=>dialog.current?.close()} className="rounded-xl bg-pran-paper p-3 text-sm font-medium">{i.label}</Link>)}</div>
      <InstallAdmin/>
    </dialog>
  </>
}
