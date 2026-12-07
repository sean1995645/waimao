const fs=require('node:fs');const path=require('node:path');const {analyze}=require('./module-content.cjs');
const root=path.resolve(__dirname,'..');
const files=fs.readdirSync(path.join(root,'src/components')).filter(f=>f.endsWith('.tsx')).map(f=>`src/components/${f}`).concat(['src/config/site.ts','src/data/catalog.ts']);
const names={B2BCollaborationMatrix:'合作流程',B2BSections:'B2B 合作与询盘引导',B2BShortlist:'选品清单',BackgroundVideo:'背景视频',BlogSections:'文章列表与详情',BrandVisual:'品牌视觉',CompanySections:'关于我们、优势、招聘与联系',FloatingContact:'悬浮联系入口',Footer:'页脚',Header:'页头导航',HeroBanner:'首页轮播与页面横幅',HomeSections:'首页内容区块',InquiryForm:'询盘表单',Interactive:'交互提示',LayoutPrimitives:'面包屑与公共布局',ProductDetailView:'产品详情',ProductsCatalog:'产品目录',SearchView:'站内搜索',SolutionsSections:'应用方案列表与详情',SupportSections:'支持中心、FAQ、下载与视频',TailorMadeSections:'定制服务与ODM案例',catalog:'产品、分类、轮播、服务、方案、文章与资源数据',site:'品牌与联系方式'};
const modules=files.map(key=>{
 const {fingerprint,fields}=analyze(fs.readFileSync(path.join(root,key),'utf8'),key);
 return {kind:'module',key,title:names[key.split('/').pop().replace(/\.(tsx?|jsx?)$/,'')] || key.split('/').pop(),summary:'页面模块：文字、媒体、链接、显示与顺序',body:JSON.stringify(Object.fromEntries([['__source',fingerprint],...fields.map(f=>[f.key,f.value])])),schema:JSON.stringify(fields)};
}).filter(x=>JSON.parse(x.schema).length);
fs.writeFileSync(path.join(root,'../backend/internal/database/content/waimao-modules.json'),JSON.stringify(modules,null,2)+'\n');
console.log(`${modules.length} modules, ${modules.reduce((n,m)=>n+JSON.parse(m.schema).length,0)} editable fields`);
const crypto=require('node:crypto');
const mime={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif','.gif':'image/gif','.mp4':'video/mp4','.webm':'video/webm','.pdf':'application/pdf','.ico':'image/x-icon'};
function inventory(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{const file=path.join(dir,entry.name);if(entry.isDirectory())return inventory(file);const ext=path.extname(entry.name).toLowerCase();if(!mime[ext])return [];const data=fs.readFileSync(file);return [{path:'/'+path.relative(path.join(root,'public'),file).split(path.sep).join('/'),name:entry.name,mime:mime[ext],size:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')}];});}
const assets=inventory(path.join(root,'public'));
fs.writeFileSync(path.join(root,'../backend/internal/database/content/waimao-assets.json'),JSON.stringify(assets,null,2)+'\n');
console.log(`${assets.length} default static resources`);
