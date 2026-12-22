"use client";
import {useState} from "react";
import {METHOD_FACTORS,calculateActivity} from "@/lib/membership/method-factors";
const factors=METHOD_FACTORS.filter(f=>["grid_in_2025_26","petrol_combustion","diesel_combustion","lpg_combustion","hotel_india"].includes(f.key));
export function Estimate(){
 const [values,set]=useState<Record<string,string>>({});
 const lines=factors.map(f=>({f,value:calculateActivity(Math.min(1e9,Math.max(0,Number(values[f.key])||0)),f)})).sort((a,b)=>b.value-a.value);
 const top=lines[0];
 return <details className="rounded-2xl border bg-white p-6"><summary className="cursor-pointer font-display text-xl">Estimate selected activities</summary>
 <p className="my-4 text-sm">Enter annual quantities. This private preview uses provisional factors and excludes upstream fuel emissions. Nothing here is saved or ranked.</p>
 {factors.map(f=><label className="my-2 flex flex-wrap items-center justify-between gap-2 text-sm" key={f.key}>{f.name} ({f.unit.split("/")[1]})<input className="w-32 rounded-lg border p-2" type="number" min="0" max="1000000000" step="any" placeholder="0" value={values[f.key]??""} onChange={e=>set({...values,[f.key]:e.target.value})}/></label>)}
 <p className="mt-5 text-xl">{lines.reduce((a,b)=>a+b.value,0).toFixed(3)} tCO₂e · selected activities</p>
 {top.value>0&&<p className="mt-3 text-sm">Your largest source here is {top.f.name.toLowerCase()}. Reducing that activity by 10% would save about {(top.value*100).toFixed(1)} kg CO₂e a year.</p>}</details>
}
