import { isCompleteTwelveMonthPeriod } from "./method-factors";

export type Report = {
 fy:string; period_start:string|null; period_end:string|null; method_version:string;
 total:number; margin:number; categories:Record<string,number>|null; retired:number;
 published_at:string; version:number
};
export type Profile = {
 handle:string; display_name:string; bio:string; city:string; avatar:string|null;
 visibility:"public"|"community"|"private";
};
export type Person = Profile & {followers:number; following:number; followed:boolean; own:boolean; reports:Report[]};

export function cohort(r?:Report) {
 if(!r?.period_start || !r.period_end || !isCompleteTwelveMonthPeriod(r.period_start,r.period_end)) return "";
 return [r.period_start,r.period_end,r.method_version].join(" · ");
}
export function reduction(reports:Report[]) {
 const [now]=reports;
 if(!cohort(now)) return null;
 const before=reports.find(r=>cohort(r) && r.method_version===now.method_version &&
   Date.parse(r.period_end!)+86400000===Date.parse(now.period_start!));
 if(!before) return null;
 const tonnes=Number((before.total-now.total).toFixed(3));
 return {tonnes,percent:before.total>0?100*tonnes/before.total:null};
}
export function metric(p:Person,key:string){
 const r=p.reports[0];
 if(!cohort(r)) return null;
 if(key==="total") return r.total;
 if(key==="retired") return r.retired;
 const change=reduction(p.reports);
 return (key==="percent"?change?.percent:change?.tonnes)??null;
}
