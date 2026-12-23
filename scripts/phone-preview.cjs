const fs=require("node:fs"),http=require("node:http"),os=require("node:os"),ts=require("typescript");
const React=require("react"),{renderToStaticMarkup:render}=require("react-dom/server");
const {AdminDock}=loadDock();
function loadDock(){
 const src=fs.readFileSync("src/components/admin/admin-dock.tsx","utf8");
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const exports={};
 new Function("exports","require",js)(exports,n=>n==="next/link"?{default:({href,...props})=>React.createElement("a",{...props,href:"#"+href.split("/").pop()})}:require(n));
 return exports;
}
const dock=render(React.createElement(AdminDock,{active:"/admin/operations",items:["Documents","Enquiries","Email","Activity"].map(label=>({label,href:label.toLowerCase()}))}));
const icon=fs.readFileSync("public/admin-192.png").toString("base64");
const page=`<!doctype html><html lang=en><meta charset=utf-8><title>PRAN Admin · Test</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#f4f6f1;color:#123e33;font:15px system-ui}header,article,nav,dialog>div:first-child{display:flex;align-items:center;justify-content:space-between;gap:8px}
header{background:#103f35;color:white;padding:18px}img{border-radius:12px}header b{margin-right:auto;font-size:18px}main{max-width:560px;margin:auto;padding:20px 16px 110px}h1{font-size:29px;letter-spacing:-1px;margin:8px 0 16px}
small{letter-spacing:1.6px;font-weight:600;color:#527467}section,dialog>div:nth-child(2){display:grid;grid-template-columns:1fr 1fr;gap:10px}
article,section a,dialog a{background:white;border-radius:16px;border:1px solid #dae4dc;padding:16px;line-height:1.6}article{margin:10px 0;flex-wrap:wrap}
section strong{display:block;font-size:32px;line-height:1.25}button,a{color:inherit;text-decoration:none;font:inherit;cursor:pointer}button{border:0;background:#124939;color:white;border-radius:12px;padding:12px 15px}header button{background:#ffffff1f}
nav{position:fixed;bottom:0;width:100%;left:0;background:white;border-top:1px solid #eee;padding:6px;gap:2px}nav>*{flex:1;display:grid;justify-items:center;gap:5px;font-size:11px;padding:10px 0;border-radius:12px;color:#103f35;background:white}nav [aria-current]{background:#103f35;color:white}
dialog{border:0;border-radius:20px;color:inherit;width:min(94%,440px)}dialog::backdrop{background:#001f1880}dialog>div:first-child{margin-bottom:16px}details{display:none}p{line-height:1.55}h2{font-size:18px;margin-top:26px}
</style><header><img width=38 src="data:image/png;base64,${icon}" alt=""><b>PRAN Admin</b><button onclick="location.reload()">Reset</button></header>
<main><small>TEST MODE · SAMPLE DATA ONLY</small><div id="screen"></div></main>${dock}
<script>
const dialog=document.querySelector("dialog"),screenView=document.querySelector("#screen");
document.querySelector("nav button").onclick=()=>dialog.showModal();
dialog.querySelector("button").onclick=()=>dialog.close();
dialog.querySelectorAll("a").forEach(a=>a.onclick=()=>dialog.close());
let state=0,signed=false,answered=false,log=[];
function act(n){
 if(n===5) signed=true;else if(n===6) answered=true;else state=n;
 log.unshift(["","Application accepted","Sample payment recorded","Application declined","","Estimate signed","Enquiry resolved"][n]);draw()
}
function draw(){
const key=location.hash.slice(1)||"operations";
document.querySelectorAll("nav a").forEach(a=>{a.removeAttribute("aria-current");if(a.hash==="#"+key)a.setAttribute("aria-current","page")});
const btn=(label,n)=>'<button onclick="act('+n+')">'+label+'</button>';
const card=(name,detail,action="")=>'<article><div><b>'+name+'</b><br>'+detail+'</div>'+action+'</article>';
const tile=(href,label,value)=>'<a href="#'+href+'">'+label+'<strong>'+value+'</strong></a>';
const request=card("Meera Shah",["New application · Plan One","Awaiting transfer","Member activated","Declined"][state],state===0?btn("Approve",1)+btn("Decline",3):state===1?btn("Simulate verified payment",2):"");
const enquiry=card("Karan Rao",answered?"Resolved":"How can I join PRAN?",answered?"":btn("Resolve",6));
const views={
operations:["Operations","<section>"+tile("requests","Pending requests",+(!state))+tile("members","Members",1+(state===2))+tile("approvals","To sign",+(!signed))+tile("enquiries","Open enquiries",+(!answered))+"</section><h2>Applications</h2>"+request+"<h2>Enquiries</h2>"+enquiry],
requests:["Requests",request],
members:["Members",card("Aarav Joshi","Plan One · Active")+(state===2?card("Meera Shah","Plan One · Active"):"")],
approvals:["Approvals",card("Aarav Joshi","Apr 2025 – Mar 2026 · 3.4 tCO₂e<br>Evidence checked · No open assumptions",signed?"Signed by owner":btn("Sign estimate",5))],
documents:["Documents",card("Aarav Joshi","12 electricity bills · Checked")],
enquiries:["Enquiries",enquiry],email:["Email","<p>Test mode sends no messages.</p>"],activity:["Activity",log.map(x=>card(x,"Sample action")).join("")||"No actions yet."]};
const v=views[key]||views.operations;screenView.innerHTML="<h1>"+v[0]+"</h1>"+v[1]+"<p>Changes stay on this screen and reset on reload. No live accounts or payments are connected.</p>";
window.scrollTo(0,0)
}
window.onhashchange=draw;draw()
</script></html>`;
const host=Object.values(os.networkInterfaces()).flat().find(i=>!i.internal&&i.family==="IPv4"&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)&&!i.address.startsWith("172.26.240."))?.address;
if(!host)throw Error("Connect to a private network");
const server=http.createServer((req,res)=>{
 if(req.url!=="/"||req.method!=="GET"){res.writeHead(404);return res.end()}
 res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","Cache-Control":"no-store"});res.end(page);
});
server.listen(4187,host,async()=>{
 const url="http://"+host+":4187/";
 const response=await fetch(url);
 if(await response.text()!==page||(await fetch(url+".env.local")).status!==404)throw Error("Preview failed");
 console.log("Test preview",url);
});
setTimeout(()=>server.close(),4*3600*1000).unref();
