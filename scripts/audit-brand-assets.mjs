// Verify exact static brand exports and locale-specific metadata. No extra dependency.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const live=process.argv.includes('--live');
const origin=live?'https://deadpixeltest.cc':process.env.CF_PAGES==='1'&&process.env.CF_PAGES_BRANCH&&process.env.CF_PAGES_BRANCH!=='main'?'':process.env.PUBLIC_SITE_URL?.trim()?new URL(process.env.PUBLIC_SITE_URL).origin:'';
const manifest=JSON.parse(readFileSync('data/brand-assets.json','utf8'));
const dims={'favicon-16.png':[16,16],'favicon-32.png':[32,32],'favicon-48.png':[48,48],'apple-touch-icon.png':[180,180],'logo-512.png':[512,512],'social-card.png':[1200,630],'social-card-pt-br.png':[1200,630]};
async function load(path){if(!live)return readFileSync(join('dist',path));const res=await fetch(origin+'/'+path,{cache:'no-store',signal:AbortSignal.timeout(15000)});assert.ok(res.ok,'Brand asset HTTP '+res.status+' '+path);return Buffer.from(await res.arrayBuffer())}
for(const asset of manifest.assets){
 const bytes=await load(asset.file);
 assert.equal(bytes.length,asset.bytes,asset.file+' size');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,asset.file+' exact bytes');
 if(dims[asset.file]){assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],dims[asset.file]);}
 if(asset.file==='favicon.ico'){assert.equal(bytes.readUInt16LE(2),1);assert.equal(bytes.readUInt16LE(4),3);const sizes=Array.from({length:3},(_,i)=>[bytes[6+16*i],bytes[7+16*i]]).sort((a,b)=>a[0]-b[0]);assert.deepEqual(sizes,[[16,16],[32,32],[48,48]]);}
}
const expectedFavicon=['/favicon-16.png','/favicon-32.png','/favicon-48.png','/logo.svg','/apple-touch-icon.png'];
function auditHtml(html,label){
 const head=html.split('</head>')[0],pt=/<html\b[^>]*lang="pt-BR"/.test(head);
 for(const icon of expectedFavicon)assert.ok(head.includes('href="'+icon+'"'),label+' missing '+icon);
 const image=pt?'/social-card-pt-br.png':'/social-card.png';
 if(origin){
  assert.ok(head.includes('property="og:image" content="'+origin+image+'"'),label+' social image');
  assert.ok(head.includes('name="twitter:image" content="'+origin+image+'"'),label+' twitter image');
  assert.ok(head.includes('property="og:image:width" content="1200"')&&head.includes('property="og:image:height" content="630"'),label+' dimensions');
 }else assert.ok(!head.includes('property="og:image"'),label+' domainless social URL');
}
if(live){
 const xml=(await load('sitemap.xml')).toString();
 const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1]));
 assert.equal(urls.length,54);
 for(const u of urls){assert.equal(u.origin,origin);const html=(await load(u.pathname.replace(/^\//,''))).toString();auditHtml(html,u.pathname);}
 const home=(await load('')).toString();assert.ok(home.includes(origin+'/logo-512.png'),'Live organization logo missing');
 console.log('PASS live brand: 9 exact assets and 54 locale-specific page metadata checks');
}else{
 const files=readdirSync('dist',{recursive:true}).filter(x=>x.endsWith('.html'));
 assert.equal(files.length,56);
 for(const f of files)auditHtml(readFileSync(join('dist',f),'utf8'),f);
 if(origin)assert.ok(readFileSync('dist/index.html','utf8').includes(origin+'/logo-512.png'),'Organization logo missing');
 console.log('PASS static brand: 9 exact assets, 56 generated HTML files, favicon and sharing metadata');
}
