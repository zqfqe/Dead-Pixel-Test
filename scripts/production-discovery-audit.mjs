// Public discovery audit: ordinary HTTP fetches, not verified-crawler requests.
import assert from 'node:assert/strict';
const origin='https://deadpixeltest.cc';
const bots=['Googlebot','bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot'];
function parseRobots(text){
 const groups=[];let group=null;
 for(const raw of text.split(/\r?\n/)){
  const pair=raw.replace(/#.*$/,'').trim().match(/^([^:]+):\s*(.*)$/);
  if(!pair)continue;
  const key=pair[1].trim().toLowerCase(),value=pair[2].trim();
  if(key==='user-agent'){
   if(!group||group.rules.length){group={agents:[],rules:[]};groups.push(group)}
   if(value)group.agents.push(value.toLowerCase().split(/[/*\s]/)[0]||'*');
  }else if(group&&(key==='allow'||key==='disallow')){
   group.rules.push({key,value});
  }
 }
 return groups;
}
function permitted(groups,bot,path){
 const token=bot.toLowerCase();
 const ranked=groups.map(g=>({g,score:Math.max(-1,...g.agents.map(a=>a==='*'?0:token.startsWith(a)?a.length:-1))}));
 const best=Math.max(-1,...ranked.map(x=>x.score));
 if(best<0)return true;
 let chosen=null;
 for(const {g,score} of ranked){
  if(score!==best)continue;
  for(const rule of g.rules){
   if(!rule.value||!rule.value.startsWith('/'))continue;
   const end=rule.value.endsWith('$'),body=end?rule.value.slice(0,-1):rule.value;
   const pattern=body.split('*').map(part=>part.replace(/[-[\]{}()+?.,\\^$|#\s]/g,'\\$&')).join('.*');
   if(!new RegExp('^'+pattern+(end?'$':'')).test(path))continue;
   const specificity=body.replace(/\*/g,'').length;
   if(!chosen||specificity>chosen.specificity||(specificity===chosen.specificity&&rule.key==='allow'))
    chosen={key:rule.key,specificity};
  }
 }
 return chosen?.key!=='disallow';
}
const sample=parseRobots('User-agent: *\nAllow: /\nUser-agent: GPTBot\nDisallow: /\nUser-agent: OAI-SearchBot\nDisallow: /\nAllow: /tools/\nUser-agent: Googlebot\nDisallow: /*.pdf$\nAllow: /');
assert.equal(permitted(sample,'GPTBot','/'),false);
assert.equal(permitted(sample,'OAI-SearchBot','/'),false);
assert.equal(permitted(sample,'OAI-SearchBot','/tools/keyboard'),true);
assert.equal(permitted(sample,'bingbot','/'),true);
assert.equal(permitted(sample,'Googlebot','/sample.pdf'),false);
assert.equal(permitted(sample,'Googlebot','/sample.pdf/'),true);
assert.equal(permitted(parseRobots('User-agent: *\nDisallow: /\nAllow: /'),'Googlebot','/'),true);
if(process.argv.includes('--self-test')){console.log('PASS search crawler group precedence and rule matching fixtures');process.exit(0);}
const fail=[];
const request=async(path)=>fetch(origin+path,{redirect:'manual',cache:'no-store',
 headers:{'User-Agent':'DeadPixelTest-Discovery-Audit/1.0','Cache-Control':'no-cache'},signal:AbortSignal.timeout(15000)});
const [rr,sr]=await Promise.all([request('/robots.txt'),request('/sitemap.xml')]);
if(rr.status!==200||sr.status!==200)throw Error('robots/sitemap HTTP '+rr.status+'/'+sr.status);
const robotsText=await rr.text(),sitemap=await sr.text();
const groups=parseRobots(robotsText);
if(!groups.length)fail.push('robots.txt has no parseable user-agent group');
const locs=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
if(locs.length!==50||new Set(locs).size!==50)fail.push('Expected 50 distinct sitemap URLs; found '+locs.length);
const pages=locs.map(x=>new URL(x));
for(const url of pages)if(url.origin!==origin||url.hash||url.search)throw Error('Unexpected sitemap origin/query: '+url.href);
const attr=(tag,key)=>tag.match(new RegExp('\\b'+key+'\\s*=\\s*["\']([^"\']*)["\']','i'))?.[1];
const titles=new Map(),descriptions=new Map(),inbound=new Map(pages.map(u=>[u.pathname,0]));
for(const bot of bots){
 const blocked=pages.filter(u=>!permitted(groups,bot,u.pathname)).map(u=>u.pathname);
 if(blocked.length)fail.push(bot+' blocked by robots.txt: '+blocked.join(', '));
 else console.log('PASS robots policy '+bot+' '+pages.length+'/'+pages.length);
}
const inspect=async(url)=>{
 try{
  const r=await request(url.pathname);
  if(r.status!==200){fail.push(url.pathname+' expected HTTP 200, got '+r.status);return}
  const html=await r.text();
  const meta=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
  const robotsMeta=meta.filter(m=>['robots',...bots.map(x=>x.toLowerCase())].includes((attr(m,'name')||'').toLowerCase())).map(m=>attr(m,'content')||'').join(' ');
  if(/\b(noindex|nosnippet|none)\b|max-snippet\s*:\s*0\b/i.test((r.headers.get('x-robots-tag')||'')+' '+robotsMeta))
   fail.push(url.pathname+' has indexing/snippet restrictions');
  const canon=[...html.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0]).filter(x=>attr(x,'rel')==='canonical');
  if(canon.length!==1||attr(canon[0],'href')!==url.href)fail.push(url.pathname+' invalid canonical');
  const title=html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const desc=meta.find(x=>attr(x,'name')==='description');
  const description=desc?attr(desc,'content'):null;
  for(const [label,value,store] of [['title',title,titles],['description',description,descriptions]]){
   if(!value){fail.push(url.pathname+' missing '+label);continue}
   if(store.has(value))fail.push(url.pathname+' duplicate '+label+' with '+store.get(value));
   else store.set(value,url.pathname);
  }
  const main=html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||'';
  if(!main||(main.match(/<h1(?:\s|>)/gi)||[]).length!==1)fail.push(url.pathname+' lacks one static main H1');
  for(const image of html.matchAll(/<img\b[^>]*>/gi))if(!/\balt\s*=/i.test(image[0]))fail.push(url.pathname+' image missing alt attribute');
  for(const a of html.matchAll(/<a\b[^>]*>/gi)){
   const href=attr(a[0],'href');if(!href)continue;
   try{
    const target=new URL(href,url),path=target.pathname.replace(/\/+$/,'')||'/';
    if(target.origin===origin&&path!==url.pathname&&inbound.has(path))inbound.set(path,inbound.get(path)+1);
   }catch{}
  }
  console.log('CHECK sitemap '+url.pathname+' HTTP 200');
 }catch(error){fail.push(url.pathname+' request failed: '+String(error))}
};
for(let i=0;i<pages.length;i+=5)await Promise.all(pages.slice(i,i+5).map(inspect));
for(const [path,count] of inbound)if(path!=='/'&&!count)fail.push(path+' lacks an inbound link from another sitemap page');
if(fail.length){for(const problem of fail)console.error('FAIL '+problem);process.exit(1)}
console.log('PASS all '+pages.length+' sitemap pages: robots admission, HTTP, unique metadata, canonical, main heading, image alt and inbound links.');
console.log('LIMIT: robots policy and ordinary HTTP do not prove verified-bot firewall access, indexing or AI citations.');
