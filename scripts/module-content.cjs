const ts = require('typescript');
const crypto = require('node:crypto');
const editableProperties = new Set(['title','subtitle','description','summary','name','shortName','shortDesc','label','headline','eyebrow','kicker','detail','question','answer','text','image','poster','video','href','ctaHref','ctaLabel','email','address','whatsapp','whatsappRaw','whatsappUrl','src','alt','date','languages','duration','reference','status','application']);
const editableAttributes = new Set(['href','src','alt','date','languages','duration','reference','status','application','title','placeholder','aria-label','poster','title','subtitle','description','eyebrow','kicker']);
const elementName = n => (n.tagName || n.openingElement?.tagName)?.getText();
const section = n => ts.isJsxElement(n) && elementName(n)==='section';
function analyze(source, filename, values) {
 const file=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const fields=[]; const edits=[]; let sectionIndex=0;
 const fingerprint=crypto.createHash('sha256').update(source).digest('hex').slice(0,20);
 if(values && values.__source!==fingerprint) throw new Error(`CMS source changed: ${filename}. Withdraw old module snapshot, refresh schema and re-publish.`);
 function field(node,label,value,type='text',mode='string') {
  const key=`${mode}:${node.getStart(file)}`;
  fields.push({key,label,value,type});
  if(values && Object.hasOwn(values,key) && values[key]!==value) {
   const text=values[key];
   if(mode==='jsx') edits.push([node.getStart(file),node.end,`{${JSON.stringify(text)}}`]);
   else edits.push([node.getStart(file),node.end,JSON.stringify(text)]);
  }
 }
 function visit(node) {
  if(ts.isJsxText(node) && node.text.trim()) field(node,node.text.trim().replace(/\s+/g,' ').slice(0,70),node.text,'text','jsx');
  if(ts.isStringLiteral(node)) {
   const parent=node.parent;
   let label;
   if(ts.isJsxAttribute(parent) && editableAttributes.has(parent.name.getText(file)))label=parent.name.getText(file);
   if(ts.isPropertyAssignment(parent) && editableProperties.has(parent.name.getText(file).replace(/['"]/g,'')))label=parent.name.getText(file);
   if(ts.isJsxExpression(parent) && (ts.isJsxElement(parent.parent)||ts.isJsxFragment(parent.parent)))label='文字';
   if ((ts.isBindingElement(parent) || ts.isParameter(parent) || ts.isVariableDeclaration(parent)) && editableProperties.has(parent.name?.getText(file))) label=parent.name.getText(file);
   if(ts.isArrayLiteralExpression(parent) && filename==='src/data/catalog.ts') label='列表内容';
   if(label)field(node,`${label} · ${node.text.slice(0,60)}`,node.text,/href|url|src|image|poster|video/i.test(label)?'url':'text');
  }
  if(section(node)) {
   const key=`section:${node.getStart(file)}`;
   const label=node.getText(file).match(/<h[12][^>]*>([^<{]+)/)?.[1]?.trim() || `内容区块 ${++sectionIndex}`;
   fields.push({key:`${key}:visible`,label:`显示模块 · ${label}`,value:true,type:'boolean'});
   // Layout order is only meaningful between direct sibling sections.
   const siblings=node.parent.children;
   if(siblings){ const sections=siblings.filter(section); fields.push({key:`${key}:order`,label:`模块顺序 · ${label}`,value:sections.indexOf(node),type:'number'}); }
  }
  ts.forEachChild(node,visit);
 }
 visit(file);
 if(!values)return {fingerprint,fields};
 const transformer=context=>root=>{
  function change(node){
   const edit=edits.find(([a,b])=>a===node.getStart(file)&&b===node.end);
   if(edit && ts.isJsxText(node)) return ts.factory.createJsxExpression(undefined,ts.factory.createStringLiteral(values[`jsx:${node.getStart(file)}`]));
   if(edit && ts.isStringLiteral(node)) return ts.factory.createStringLiteral(values[`string:${node.getStart(file)}`]);
   if(section(node)&&values[`section:${node.getStart(file)}:visible`]===false)return (ts.isJsxElement(node.parent)||ts.isJsxFragment(node.parent)) ? ts.factory.createJsxExpression(undefined,ts.factory.createNull()) : ts.factory.createNull();
   let updated=ts.visitEachChild(node,change,context);
   if(ts.isJsxFragment(node)||ts.isJsxElement(node)){
    const slots=[],blocks=[];node.children.forEach((c,i)=>{if(section(c)){slots.push(i);blocks.push({node:updated.children[i],order:values[`section:${c.getStart(file)}:order`]??blocks.length})}});blocks.sort((a,b)=>a.order-b.order);
    const next=[...updated.children];slots.forEach((slot,i)=>{next[slot]=blocks[i].node});
    updated=ts.isJsxFragment(updated)?ts.factory.updateJsxFragment(updated,updated.openingFragment,next,updated.closingFragment):ts.factory.updateJsxElement(updated,updated.openingElement,next,updated.closingElement);
   }
   return updated;
  }return ts.visitNode(root,change);
 };
 const transformed=ts.transform(file,[transformer]);
 const output=ts.createPrinter().printFile(transformed.transformed[0]);transformed.dispose();return output;
}
module.exports={analyze};
