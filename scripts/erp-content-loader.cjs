const fs=require('node:fs');
const path=require('node:path');
const {analyze}=require('./module-content.cjs');
module.exports=function(source){
 const root=this.rootContext;
 const snapshotPath=path.join(root,'src/data/erp-content.json');
 this.addDependency(snapshotPath);
 const snapshot=JSON.parse(fs.readFileSync(snapshotPath,'utf8'));
 const key=path.relative(root,this.resourcePath).split(path.sep).join('/');
 const item=snapshot.items.find(i=>i.kind==='module'&&i.key===key);
 return item?analyze(source,key,JSON.parse(item.body)):source;
};
