import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function adapter(items) {
 const exports = {};
 const source = readFileSync(new URL('../src/lib/erp-content.ts', import.meta.url), 'utf8');
 const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
 vm.runInNewContext(code, { exports, require: () => ({ items }) });
 return exports;
}
test('only matched product text changes, route and specifications remain intact', () => {
 const cms = adapter([{kind:'product',key:'thermostat',title:'Published name',summary:'Published description',body:'First point\nSecond point'}]);
 const product = {slug:'thermostat',name:'Original',description:'Original',highlights:[],specifications:[['Voltage','Verified value']]};
 cms.applyProductContent([product]);
 assert.equal(product.name,'Published name');
 assert.equal(product.slug,'thermostat');
 assert.equal(product.highlights.join('|'),'First point|Second point');
 assert.equal(product.specifications[0][1],'Verified value');
});
test('article body splits into paragraphs and page metadata has its own override', () => {
 const cms = adapter([{kind:'article',key:'guide',title:'New guide',summary:'New excerpt',body:'Paragraph A\n\nParagraph B'},{kind:'page',key:'/blog/guide',title:'SEO title',summary:'SEO description',body:''}]);
 const article = {slug:'guide',title:'Old',excerpt:'Old',body:[]};
 cms.applyArticleContent([article]);
 assert.equal(article.body.join('|'),'Paragraph A|Paragraph B');
 const page = {path:'/blog/guide',title:article.title,description:article.excerpt};
 cms.applyPageContent([page]);
 assert.equal(page.title,'SEO title');
});
test('empty or unrelated snapshots preserve repository fallback content', () => {
 const product = {slug:'thermostat',name:'Original',description:'Original',highlights:['Original']};
 adapter([]).applyProductContent([product]);
 assert.equal(product.name,'Original');
 adapter([{kind:'product',key:'another',title:'Other',summary:'Other',body:''}]).applyProductContent([product]);
 assert.equal(product.name,'Original');
});
