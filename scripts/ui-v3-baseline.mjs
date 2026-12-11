// Actual existing app, isolated test-only origin. No preview fixture and no external calls.
import {chromium} from 'playwright';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base=process.env.SMOKE_BASE||'http://127.0.0.1:4321';
const origin=new URL(base).origin;
const out='study-evidence/baseline';
mkdirSync(out,{recursive:true});
const cases=[
 ['home','/', 'en',true],['portuguese','/pt-br','pt-BR',true],
 ['phone','/phone-screen-dead-pixel-test','en',true],
 ['notebook','/pt-br/pixel-morto-notebook','pt-BR',true],
 ['contrast','/screen-contrast-test','en',false],
 ['hdr','/hdr-test','en',false],['calibration','/monitor-color-calibration','en',false],
 ['size','/display-size-planner','en',false],['resolution','/screen-resolution-test','en',false],
 ['refresh','/tests/refresh-rate','en',false],['privacy','/privacy-policy','en',false]
];
const rgb=['rgb(0, 0, 0)','rgb(255, 255, 255)','rgb(255, 0, 0)','rgb(0, 255, 0)','rgb(0, 0, 255)','rgb(0, 255, 255)','rgb(255, 0, 255)','rgb(255, 255, 0)'];
const browser=await chromium.launch();
const records=[];
try{
for(const [id,path,lang,pixels] of cases)for(const [width,height] of [[1440,900],[390,844]]){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width===390,isMobile:width===390,deviceScaleFactor:1,acceptDownloads:true,reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(10000);
 const errors=[],remote=[];
 await context.route('**/*',route=>{const url=new URL(route.request().url());if(['http:','https:'].includes(url.protocol)&&url.origin!==origin){remote.push(url.origin);return route.abort();}return route.continue();});
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('forced overlay for test'));});
 page.on('pageerror',e=>errors.push(e.message));
 const key=id+'-'+width;const rec={id,path,lang,width,height,commit:process.env.GITHUB_SHA||'local',state:'entry',status:'FAIL',visualReview:'NOT RUN'};
 try{
  const res=await page.goto(base+path,{waitUntil:'networkidle',timeout:30000});
  assert.equal(res?.status(),200);
  await page.evaluate(()=>document.fonts.ready);
  const pt=lang==='pt-BR';
  const start=page.getByRole('button',{name:pt?'Iniciar inspeção em tela cheia':'Start full-screen inspection',exact:true}).first();
  if(pixels)await start.waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));
  rec.metadata=await page.evaluate(()=>({title:document.title,lang:document.documentElement.lang,h1:[...document.querySelectorAll('h1')].map(e=>e.textContent?.trim()),canonical:document.querySelector('link[rel=canonical]')?.href||null,robots:document.querySelector('meta[name=robots]')?.content||null,hreflang:[...document.querySelectorAll('link[hreflang]')].map(e=>[e.hreflang,e.href]),documentWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
  assert.equal(rec.metadata.lang,lang);
  assert.equal(rec.metadata.h1.length,1);
  assert.ok(rec.metadata.documentWidth<=rec.metadata.viewport+2,'page overflow');
  if(pixels){
   rec.start=await start.evaluate(e=>{const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,unoccluded:!!hit&&(e===hit||e.contains(hit))};});
   rec.primaryActionInFold=rec.start.x>=-1&&rec.start.y>=0&&rec.start.x+rec.start.width<=width+1&&rec.start.bottom<=height+1&&rec.start.height>=44&&rec.start.unoccluded;
  }
  await page.screenshot({path:out+'/'+key+'-entry.png',animations:'disabled'});
  if(pixels){
   if(width===390)await start.tap();else await start.click();
   const dialog=page.getByRole('dialog',{name:pt?'Inspeção de tela':'Screen inspection'});
   await dialog.waitFor();
   const field=dialog.locator('[role=presentation]');
   const next=dialog.getByRole('button',{name:pt?'Próxima cor':'Next color',exact:true});
   for(const [i,color] of rgb.entries()){
    await page.waitForFunction(expected=>getComputedStyle(document.querySelector('[role=dialog] [role=presentation]')).backgroundColor===expected,color);
    assert.equal(await field.evaluate(e=>getComputedStyle(e).backgroundImage),'none');
    if(i===0||i===2)await page.screenshot({path:out+'/'+key+'-pattern-'+i+'.png',animations:'disabled'});
    if(i<rgb.length-1){if(width===390)await next.tap();else await next.click();}
   }
   await dialog.getByRole('button',{name:pt?'Marcar ponto suspeito':'Mark suspect spot',exact:true}).click();
   await field.click({position:{x:Math.floor(width/2),y:Math.floor(height/3)}});
   await dialog.getByRole('button',{name:pt?/Sair do teste/:/Exit test/}).click();
   await dialog.waitFor({state:'hidden'});
   const download=page.waitForEvent('download');
   await page.getByRole('button',{name:pt?'Exportar inspeção JSON':'Export self-check JSON',exact:true}).click();
   const d=await download;const payload=JSON.parse(readFileSync(await d.path(),'utf8'));
   assert.equal(payload.kind,'user_observed_screen_inspection');
   assert.equal(payload.certified,false);assert.equal(payload.marks.length,1);
   assert.ok(payload.marks[0].xRatio>=0&&payload.marks[0].xRatio<=1);
   rec.task={patterns:8,marks:1,report:d.suggestedFilename(),certified:false,mode:'forced-overlay'};
   await page.screenshot({path:out+'/'+key+'-report.png',fullPage:true,animations:'disabled'});
  }
  assert.deepEqual(errors,[],'page errors');
  assert.deepEqual(remote,[],'external network requests');
  rec.status='PASS';
 }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+key+'-failure.png'}).catch(()=>{});}
 finally{records.push(rec);await context.close();console.log(key,rec.status,rec.primaryActionInFold??'N/A',rec.error||'');}
}
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',meaning:'Existing-site baseline browser rehearsal; not visual approval, not live deployment. Fold result recorded separately.',records},null,2)+'\n');}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
