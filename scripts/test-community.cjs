const assert=require("node:assert/strict");
const ts=require("typescript"),fs=require("node:fs");
function load(name){
 const mod={exports:{}};
 const source=fs.readFileSync("src/lib/membership/"+name+".ts","utf8");
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function("exports","require",code)(mod.exports,x=>load(x.replace("./","")));
 return mod.exports;
}
const {reduction,metric,cohort}=load("community");
const {calculateActivity,methodFactor}=load("method-factors");
const {byCategory,computeMargin}=load("ledger");
const current={period_start:"2025-04-01",period_end:"2026-03-31",method_version:"m",total:3,retired:2};
const old={period_start:"2024-04-01",period_end:"2025-03-31",method_version:"m",total:4};
assert.deepEqual(reduction([current,old]),{tonnes:1,percent:25});
assert.equal(reduction([current,{...old,total:0}]).percent,null);
assert.equal(reduction([current,{...old,method_version:"v2"}]),null);
assert.equal(cohort({...current,period_end:"2026-02-28"}),"");
assert.equal(metric({reports:[current]},"total"),3);
assert.equal(metric({reports:[current]},"retired"),2);
assert.equal(calculateActivity(1000,methodFactor("petrol_combustion")),2.354);
assert.throws(()=>calculateActivity(-1,methodFactor("diesel_combustion")));
const lines=[{category:"travel",tco2e:2,uncertainty_pct:10},{category:"home",tco2e:1,is_excluded:true}];
assert.deepEqual(byCategory(lines),[{category:"travel",tco2e:2}]);
assert.equal(computeMargin(lines),0.2);
console.log("PASS: units, exclusions, uncertainty, comparisons, zero baseline, methods, periods and separate retirements");
