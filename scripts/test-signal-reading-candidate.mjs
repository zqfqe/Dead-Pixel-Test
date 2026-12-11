// Reading and trust pages remain meaningful without JavaScript.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const base='http://127.0.0.1:4321',out='study-evidence/reading-route-candidate';mkdirSync(out,{recursive:true});
const routes=['/about','/blog','/blog/dead-pixel-vs-stuck-pixel-ultimate-guide','/blog/ips-glow-vs-backlight-bleed-guide','/blog/monitor-calibration-guide-no-hardware','/contact','/privacy-policy','/pt-br/o-que-e-dead-pixel','/terms-of-service','/what-is-a-dead-pixel'];
const browser=await chromium.launch(),records=[];
try{for(const path of routes)for(const [width,height] of [[1440,900],[390,844]]){
 const id=path.slice(1).replaceAll('/','-')+'-'+width,rec={path,width,height,status:'FAIL'};
 const ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width,height},hasTouch:width===390,isMobile:width===390,reducedMotion:'reduce'});
 const page=await ctx.newPage(),remote=[];page.setDefaultTimeout(12000);
 await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base){remote.push(u.origin);return route.abort()}return route.continue()});
 try{
  const response=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(response.status(),200);
  assert.equal(await page.locator('body.signal-page').count(),1);
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://deadpixeltest.example'+path);
  assert.equal(await page.locator('html').getAttribute('lang'),path.startsWith('/pt-br')?'pt-BR':'en');
  const main=page.locator('main#main-content');assert.ok((await main.innerText()).trim().length>=150);
  assert.ok(await main.locator('h2').count()>=1);assert.ok(await main.locator('a[href]').count()>=1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal overflow');
  if(path==='/privacy-policy'){await page.getByRole('heading',{name:'Privacy Policy',exact:true}).waitFor();await page.getByText(/uses Adsterra Social Bar to display ads/i).waitFor();await page.getByRole('link',{name:/Adsterra's privacy policy/i}).waitFor();}
  if(path==='/contact')await page.getByRole('link',{name:/Open GitHub Issues/i}).waitFor();
  if(path==='/terms-of-service')await page.getByRole('heading',{name:'Visual sensitivity and display care',exact:true}).waitFor();
  if(path==='/about')await page.locator('#reference-method-heading').waitFor();
  if(path==='/blog')assert.equal(await main.locator('a[href^="/blog/"]').count(),3);
  if(path.startsWith('/blog/')){assert.ok(await main.locator('.blog-article').innerText().then(s=>s.length>250));assert.ok(await main.locator('a[rel=author]').count());}
  if(path==='/what-is-a-dead-pixel')await page.getByRole('heading',{name:'Compare what you see',exact:true}).waitFor();
  if(path==='/pt-br/o-que-e-dead-pixel')await page.getByRole('heading',{name:'Compare o que você observa',exact:true}).waitFor();
  await page.screenshot({path:out+'/'+id+'-entry.png',animations:'disabled'});
  await page.screenshot({path:out+'/'+id+'-full.png',fullPage:true,animations:'disabled'});
  assert.deepEqual(remote,[]);rec.status='PASS';rec.validated='Meaningful no-JS static text, semantic heading, correct canonical and locale, no overflow, source/legal/trust checks';
 }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{})}
 finally{records.push(rec);console.log(id,rec.status,rec.error||'');await ctx.close()}
}}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'No-JS reading and trust page local study only',records},null,2)+'\n')}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
