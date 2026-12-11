// Actual page-shell rehearsal; no new public routes, no ad execution.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const base='http://127.0.0.1:4321',out='study-evidence/actual-route-candidate';
mkdirSync(out,{recursive:true});
const cases=[['/','en','monitor'],['/laptop-screen-dead-pixel-test','en','laptop'],['/phone-screen-dead-pixel-test','en','phone'],['/pt-br','pt','monitor'],['/pt-br/pixel-morto-notebook','pt','laptop'],['/pt-br/pixel-morto-iphone','pt','phone']];
const records=[],browser=await chromium.launch();
try{
 for(const [path,lang,device] of cases)for(const [width,height] of [[1440,900],[390,844]]){
  const mobile=width===390,id=(path==='/'?'home':path.slice(1).replaceAll('/','-'))+'-'+width;
  const rec={path,lang,device,width,height,status:'FAIL'};
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage(),errors=[],remote=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base){remote.push(u.origin);return route.abort();}return route.continue();});
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('Explicit overlay test'));});
  const t=(a,b)=>lang==='pt'?b:a;
  const click=async target=>mobile?target.tap():target.click();
  try{
   const response=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(response.status(),200);
   assert.equal(await page.locator('html').getAttribute('lang'),t('en','pt-BR'));
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://deadpixeltest.example'+path);
   assert.equal(await page.locator('body.signal-page').count(),1);
   const start=page.getByRole('button',{name:t('Start full-screen inspection','Iniciar inspeção em tela cheia'),exact:true}).first();
   await start.waitFor();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>scrollTo(0,0));
   assert.equal(await page.getByRole('combobox',{name:t('Device','Dispositivo'),exact:true}).first().inputValue(),device);
   rec.geometry=await start.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {x:r.x,y:r.y,bottom:r.bottom,width:r.width,height:r.height,documentWidth:document.documentElement.scrollWidth,viewport:innerWidth,unoccluded:e===hit||e.contains(hit)};});
   const g=rec.geometry;assert.ok(g.y>=0&&g.bottom<=height+1&&g.height>=44&&g.unoccluded&&g.documentWidth<=g.viewport+2,'Primary launch/overflow');
   const skip=page.locator('.skip-link');
   assert.equal(await skip.evaluate(e=>getComputedStyle(e).clipPath),'inset(50%)');
   await page.keyboard.press('Tab');assert.equal(await skip.evaluate(e=>e===document.activeElement),true);
   assert.equal(await skip.evaluate(e=>getComputedStyle(e).clipPath),'none');
   await page.keyboard.press('Tab');await page.evaluate(()=>scrollTo(0,0));
   rec.palette=await page.locator('.signal-palette').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,swatches:e.querySelectorAll('button').length}));
   assert.equal(rec.palette.swatches,8);
   if(mobile&&(path==='/'||path==='/pt-br'))assert.ok(rec.palette.bottom<=height+1,'Complete homepage palette must fit first viewport');
   await page.screenshot({path:out+'/'+id+'-entry.png',animations:'disabled'});
   await click(page.getByRole('group',{name:t('Color previews','Amostras de cor')}).getByRole('button',{name:t('Red','Vermelho'),exact:true}));
   assert.equal(await page.getByTestId('signal-preview').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 0, 0)');
   await click(start);
   const dialog=page.getByRole('dialog',{name:t('Screen inspection','Inspeção de tela')});await dialog.waitFor();
   const field=dialog.locator('[role=presentation]');
   assert.equal(await field.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)');
   await click(dialog.getByRole('button',{name:t('Next color','Próxima cor'),exact:true}));
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('[role=dialog] [role=presentation]')).backgroundColor==='rgb(255, 255, 255)');
   await click(dialog.getByRole('button',{name:t('Mark suspect spot','Marcar ponto suspeito'),exact:true}));
   await field.click({position:{x:Math.floor(width/2),y:180}});
   await click(dialog.getByRole('button',{name:t(/Exit test/,/Sair do teste/)}));await dialog.waitFor({state:'hidden'});
   await page.waitForFunction(text=>document.activeElement?.textContent===text,t('Start full-screen inspection','Iniciar inspeção em tela cheia'));
   const pending=page.waitForEvent('download');await click(page.getByRole('button',{name:t('Export self-check JSON','Exportar inspeção JSON'),exact:true}).first());
   const d=await pending,payload=JSON.parse(readFileSync(await d.path(),'utf8'));
   assert.equal(payload.kind,'user_observed_screen_inspection');assert.equal(payload.certified,false);assert.equal(payload.marks.length,1);assert.equal(payload.deviceType,device);assert.deepEqual(payload.marks[0].observedOn,['White']);
   await page.evaluate(()=>scrollTo(0,0));
   await page.screenshot({path:out+'/'+id+'-report.png',fullPage:true,animations:'disabled'});
   assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);rec.status='PASS';
  }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{});}
  finally{records.push(rec);console.log(id,rec.status,JSON.stringify(rec.geometry||{}),rec.error||'');await ctx.close();}
 }
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'Local full-site route-shell candidate only, native fullscreen not run, not a deployed build',records},null,2)+'\n');}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
