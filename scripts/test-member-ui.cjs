// Render against synthetic records without contacting customer services.
const fs=require("node:fs"),ts=require("typescript"),assert=require("node:assert/strict");
const React=require("react"),{renderToStaticMarkup:render}=require("react-dom/server");
const mock={
 "next/navigation":{useRouter:()=>({refresh(){}})},
 "next/link":{default:({href,children})=>React.createElement("a",{href},children)},
};
function load(name){
 if(mock[name])return mock[name];
 if(name.startsWith("@/")||name.startsWith("./")){
  const file=name.startsWith("@/")?"src/"+name.slice(2):"src/lib/membership/"+name.slice(2);
  const src=fs.readFileSync(file+(fs.existsSync(file+".tsx")?".tsx":".ts"),"utf8");
  const code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const exports={};new Function("exports","require",code)(exports,load);return exports;
 }
 return require(name);
}
const {Community,ProfileEditor,ProfileView,Breakdown}=load("@/components/membership/social");
const {Estimate}=load("@/components/membership/estimate");
const report={fy:"FY2025-26",period_start:"2025-04-01",period_end:"2026-03-31",total:2.7,margin:0.2,method_version:"test",categories:{travel:2.7},retired:1,version:1};
const person={handle:"example",display_name:"Example <user>",city:"Jodhpur",bio:"<script>test</script>",reports:[report],visibility:"community",followers:1,following:0};
const html=(component,props)=>render(React.createElement(component,props));
assert.match(html(Community,{people:[person],mine:[]}),/people\/example/);
assert.match(html(Community,{people:[],mine:[]}),/No shared profiles/);
assert.match(html(ProfileEditor,{initial:person}),/Save profile/);
assert.match(html(Breakdown,{reports:[report],mine:[{...report,total:3}]}),/0.300/);
assert.match(html(Breakdown,{reports:[report],mine:[{...report,method_version:"other"}]}),/No matching period/);
const profile=html(ProfileView,{person,signedIn:false,mine:[]});
assert(!profile.includes("<script>"));
assert(!profile.includes(">Follow<"));
assert.match(html(Estimate,{}),/0.000/);
console.log("PASS: directory, empty state, profile editor, comparison, escaped biography, guest permissions and estimator");
