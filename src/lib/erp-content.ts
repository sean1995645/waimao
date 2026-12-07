import snapshot from '@/data/erp-content.json';
interface Content { kind: string; key: string; title: string; summary: string; body: string }
const items = snapshot.items as Content[];
export function applyProductContent<T extends { slug: string; name: string; description: string; highlights: string[] }>(rows: T[]) {
 for (const row of rows) { const item=items.find(i=>i.kind==='product'&&i.key===row.slug); if(item) {row.name=item.title;row.description=item.summary;row.highlights=item.body.split('\n').filter(Boolean);} }
}
export function applyArticleContent<T extends { slug: string; title: string; excerpt: string; body: string[] }>(rows: T[]) {
 for (const row of rows) { const item=items.find(i=>i.kind==='article'&&i.key===row.slug); if(item) {row.title=item.title;row.excerpt=item.summary;row.body=item.body.split(/\n\s*\n/).filter(Boolean);} }
}
export function applyPageContent<T extends { path: string; title: string; description: string }>(rows: T[]) {
 for (const row of rows) { const item=items.find(i=>i.kind==='page'&&i.key===row.path); if(item) {row.title=item.title;row.description=item.summary;} }
}
