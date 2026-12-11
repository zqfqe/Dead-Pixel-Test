// Real-engine UI rehearsal. Captures original production logic in test-only generated route.
import {chromium} from 'playwright';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base=process.env.SMOKE_BASE||'http://127.0.0.1:4321';
const out='study-evidence/signal-strip';
mkdirSync(out,{recursive:true});
const patterns=['Black','White','Red','Green','Blue','Cyan','Magenta','Yellow'];
const colors=['rgb(0, 0, 0)','rgb(255, 255, 255)','rgb(255, 0, 0)','rgb(0, 255, 0)','rgb(0, 0, 255)','rgb(0, 255, 255)','rgb(255, 0, 255)','rgb(255, 255, 0)'];
const pt=['Preto','Branco','Vermelho','Verde','Azul','Ciano','Magenta','Amarelo'];
const browser=await chromium.launch();
const records=[];
try{
for(const lang of ['en','pt'])for(const [width,height] of [[1440,900],[390,844]])for(const motion of ['no-preference','reduce']){
 const mobile=width===390,labels=lang==='pt'?pt:patterns;
 const key=lang+'-'+width+'-'+motion;
 const rec={lang,width,height,motion,commit:process.env.GITHUB_SHA||'local',status:'FAIL'};
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion,acceptDownloads:true});
 const page=await ctx.newPage();page.setDefaultTimeout(10000);
 const errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==new URL(base).origin){remote.push(u.origin);return route.abort();}return route.continue();});
 // Explicitly exercise browser fullscreen fallback; native fullscreen requires separate check.
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('Rehearsal forced fallback'));});
 const click=async locator=>mobile?locator.tap():locator.click();
 const url=base+'/signal-strip-rehearsal-'+lang;
 const localized=(en,p)=>lang==='pt'?p:en;
 const startName=localized('Start full-screen inspection','Iniciar inspeção em tela cheia');
 const start=page.getByRole('button',{name:startName,exact:true});
 const dialog=page.getByRole('dialog',{name:localized('Screen inspection','Inspeção de tela')});
 const preview=page.getByTestId('signal-preview');
 try{
  const res=await page.goto(url,{waitUntil:'networkidle'});
  assert.equal(res.status(),200);
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
  assert.equal(await page.locator('link[rel=canonical]').count(),0);
  await start.waitFor();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>scrollTo(0,0));
  rec.geometry=await start.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {x:r.x,y:r.y,bottom:r.bottom,width:r.width,height:r.height,viewportWidth:innerWidth,documentWidth:document.documentElement.scrollWidth,unoccluded:e===hit||e.contains(hit)};});
  const g=rec.geometry;
  assert.ok(g.x>=0&&g.x+g.width<=width+1&&g.y>=0&&g.bottom<=height+1&&g.height>=44&&g.unoccluded,'Start control must be visible');
  assert.ok(g.documentWidth<=g.viewportWidth+2,'Horizontal overflow');
  await page.screenshot({path:out+'/'+key+'-entry.png',animations:'disabled'});
  for(let i=0;i<labels.length;i++){
   const btn=page.getByRole('group',{name:localized('Color previews','Amostras de cor')}).getByRole('button',{name:labels[i],exact:true});
   await click(btn);assert.equal(await btn.getAttribute('aria-pressed'),'true');
   assert.equal(await preview.evaluate(e=>getComputedStyle(e).backgroundColor),colors[i]);
  }
  await click(start);await dialog.waitFor();
  const field=dialog.locator('[role=presentation]');
  const next=dialog.getByRole('button',{name:localized('Next color','Próxima cor'),exact:true});
  for(let i=0;i<colors.length;i++){
   await page.waitForFunction(expected=>getComputedStyle(document.querySelector('[role=dialog] [role=presentation]')).backgroundColor===expected,colors[i]);
   assert.equal(await field.evaluate(e=>getComputedStyle(e).backgroundImage),'none');
   if(i===0||i===2)await page.screenshot({path:out+'/'+key+'-pattern-'+i+'.png',animations:'disabled'});
   if(i<colors.length-1)await click(next);
  }
  await click(dialog.getByRole('button',{name:localized('Mark suspect spot','Marcar ponto suspeito'),exact:true}));
  await field.click({position:{x:Math.round(width/2),y:Math.round(height/3)}});
  await click(dialog.getByRole('button',{name:localized(/Exit test/,/Sair do teste/)}));
  await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(name=>document.activeElement?.textContent===name,startName);
  const observation=page.getByRole('combobox',{name:localized('Observation','Observação'),exact:true}).first();
  await observation.selectOption('stuck-color');
  await page.getByRole('textbox',{name:localized('Notes','Observações'),exact:true}).first().fill('Signal Strip rehearsal');
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:localized('Export self-check JSON','Exportar inspeção JSON'),exact:true}).click();
  const d=await pending;const payload=JSON.parse(readFileSync(await d.path(),'utf8'));
  assert.equal(payload.kind,'user_observed_screen_inspection');assert.equal(payload.certified,false);assert.equal(payload.marks.length,1);assert.equal(payload.marks[0].notes,'Signal Strip rehearsal');assert.equal(payload.marks[0].category,'stuck-color');
  assert.equal(payload.observedCount,8);assert.deepEqual(payload.observedPatterns,patterns);assert.ok(payload.marks[0].xRatio>=0&&payload.marks[0].xRatio<=1);
  rec.reportSurface=await page.evaluate(()=>({root:getComputedStyle(document.documentElement).backgroundColor,body:getComputedStyle(document.body).backgroundColor,bodyHeight:document.body.getBoundingClientRect().height,documentHeight:document.documentElement.scrollHeight,documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth}));
  assert.equal(rec.reportSurface.root,'rgb(250, 249, 245)');
  assert.equal(rec.reportSurface.body,'rgb(250, 249, 245)');
  assert.ok(rec.reportSurface.bodyHeight>=rec.reportSurface.documentHeight-2,'Report extends past body surface');
  assert.ok(rec.reportSurface.documentWidth<=rec.reportSurface.viewportWidth+2,'Report overflows viewport');
  await page.screenshot({path:out+'/'+key+'-report.png',fullPage:true,animations:'disabled'});
  await page.reload({waitUntil:'networkidle'});await page.getByRole('textbox',{name:localized('Notes','Observações'),exact:true}).first().waitFor();
  assert.equal(await page.getByRole('textbox',{name:localized('Notes','Observações'),exact:true}).first().inputValue(),'Signal Strip rehearsal');
  await click(page.getByRole('button',{name:localized('New empty session','Nova sessão vazia'),exact:true}));
  await page.getByText(localized('No suspect spots recorded.','Nenhum ponto suspeito registrado.'),{exact:true}).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  rec.task={previewColors:8,inspectionColors:8,marks:1,jsonVerified:true,draftRestored:true,reset:true,focusRestored:true,nativeFullscreen:'NOT RUN'};
  rec.status='PASS';
 }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+key+'-failure.png'}).catch(()=>{});}
 finally{records.push(rec);await ctx.close();console.log(key,rec.status,JSON.stringify(rec.geometry||{}),rec.error||'');}
}
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(r=>r.status==='PASS')?'PASS':'FAIL',scope:'Test-only C design rehearsal using actual original engine with temporary entry markup. No production route implementation, no deployment or independent review.',records},null,2)+'\n');}
if(records.some(r=>r.status!=='PASS'))process.exitCode=1;
