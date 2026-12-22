const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
process.chdir(root);
const standalone=path.join(root,".next","standalone");
if(!fs.existsSync(path.join(standalone,"server.js")))throw Error("Run the production build first.");
for(const folder of ["public",".next/static"]){
 fs.cpSync(path.join(root,folder),path.join(standalone,folder),{recursive:true,force:false});
}
require("../server.js");
