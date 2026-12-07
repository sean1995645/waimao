import { readFile, writeFile } from 'node:fs/promises';
const configured = JSON.parse(await readFile(new URL('../config/erp.json', import.meta.url), 'utf8'));
const endpoint = process.env.ERP_CONTENT_URL ?? configured.contentUrl;
// Always clear previous build's snapshot when integration is disabled.
let snapshot = { version: 1, items: [] };
if (endpoint) {
 const url = new URL(endpoint);
 if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('ERP_CONTENT_URL must be an HTTP(S) public snapshot URL');
 const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
 if (!response.ok) throw new Error(`ERP content unavailable (${response.status}); build stopped`);
 const text = await response.text();
 if (text.length > 5000000) throw new Error('ERP snapshot exceeds size limit');
 const input = JSON.parse(text);
 if (input.version !== 1 || !Array.isArray(input.items) || input.items.length > 10000) throw new Error('Invalid ERP snapshot');
 const seen = new Set();
 snapshot.items = input.items.map(item => {
  if (!['page','product','article','module'].includes(item.kind) || ['key','title','summary','body'].some(k => typeof item[k] !== 'string') || !item.title.trim() || item.title.length > 480 || item.body.length > 1000000) throw new Error('Invalid ERP content entry');
  const id = `${item.kind}:${item.key}`;
  if (seen.has(id)) throw new Error('Duplicate ERP content entry');
  seen.add(id);
  return { kind:item.kind, key:item.key, title:item.title, summary:item.summary, body:item.body };
 });
}
await writeFile(new URL('../src/data/erp-content.json', import.meta.url), `${JSON.stringify(snapshot,null,2)}\n`);
console.log(`ERP published content: ${snapshot.items.length} entries`);
