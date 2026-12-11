// Exercise actual specialist route candidates, including non-solid pattern geometry and static patch.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const base='http://127.0.0.1:4321',out='study-evidence/advanced-route-candidate';mkdirSync(out,{recursive:true});
const cases=[
 ['/dead-pixel-fixer','en','fixer',8,'Red',2],
 ['/pt-br/reparar-pixel-preso','pt','fixer',8,'Vermelho',2],
 ['/dead-pixel-line-test','en','lines',10,'Horizontal fine',7],
 ['/image-retention-test','en','retention',8,'Near black',1],
 ['/screen-contrast-test','en','contrast',14,'Color bars',10],
 ['/pt-br/teste-de-cores','pt','contrast',14,'Barras de cores',10]
];
const records=[],browser=await chromium.launch();
try{
for(const [path,lang,mode,count,pattern,index] of cases)for(const [width,height] of [[1440,900],[390,844]]){
 const mobile=width===390,id=path.slice(1).replaceAll('/','-')+'-'+width,rec={path,mode,lang,width,height,status:'FAIL'};
 const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true});
 const page=await ctx.newPage(),errors=[],remote=[];page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base){remote.push(u.origin);return route.abort()}return route.continue()});
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('Explicit overlay test'))});
 const t=(a,b)=>lang==='pt'?b:a,click=async target=>mobile?target.tap():target.click();
 try{
  const res=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(res.status(),200);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://deadpixeltest.example'+path);
  assert.equal(await page.locator('h1').count(),1);
  const entry=page.locator('.signal-specialist[data-inspection-mode="'+mode+'"]');await entry.waitFor();
  const start=entry.getByRole('button',{name:t('Start full-screen inspection','Iniciar inspeção em tela cheia'),exact:true});
  await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>scrollTo(0,0));
  const geometry=await start.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {bottom:r.bottom,y:r.y,height:r.height,unoccluded:e===h||e.contains(h),overflow:document.documentElement.scrollWidth-innerWidth}});
  rec.geometry=geometry;assert.ok(geometry.bottom<=height+1&&geometry.y>=0&&geometry.height>=44&&geometry.unoccluded&&geometry.overflow<=2,'Primary launch/overflow');
  const picker=entry.locator('.signal-pattern-controls select');assert.equal(await picker.locator('option').count(),count);
  rec.pickerGeometry=await picker.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {top:r.y,bottom:r.bottom,height:r.height,unoccluded:e===hit||e.contains(hit)}});
  assert.ok(rec.pickerGeometry.top>=0&&rec.pickerGeometry.bottom<=height+1&&rec.pickerGeometry.height>=44&&rec.pickerGeometry.unoccluded,'Pattern selector must be reachable in first viewport');
  await picker.selectOption(String(index));assert.equal(await picker.locator('option:checked').textContent(),pattern);
  const preview=entry.getByTestId('signal-preview');
  const previewStyle=await preview.evaluate(e=>{const s=getComputedStyle(e);return {color:s.backgroundColor,image:s.backgroundImage,size:s.backgroundSize}});
  rec.preview=previewStyle;
  if(mode==='fixer')assert.equal(previewStyle.color,'rgb(255, 0, 0)');else assert.notEqual(previewStyle.image,'none');
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/'+id+'-entry.png',animations:'disabled'});
  await click(start);
  const dialog=page.getByRole('dialog',{name:t('Screen inspection','Inspeção de tela')});await dialog.waitFor();
  await click(dialog.getByRole('button',{name:t('Jump to ','Ir para ')+pattern,exact:true}));
  const field=dialog.locator('[role=presentation]');
  // Wait for React's committed selected pattern, not just the input event.
  await page.waitForFunction(({label,style})=>{const d=document.querySelector('[role=dialog]');const selected=[...(d?.querySelectorAll('[aria-current="step"]')||[])].find(e=>e.getAttribute('aria-label')===label);const el=d?.querySelector('[role=presentation]');if(!el||!selected)return false;const s=getComputedStyle(el);return s.backgroundColor===style.color&&s.backgroundImage===style.image&&s.backgroundSize===style.size},{label:t('Jump to ','Ir para ')+pattern,style:previewStyle});
  const actualStyle=await field.evaluate(e=>{const s=getComputedStyle(e);return {color:s.backgroundColor,image:s.backgroundImage,size:s.backgroundSize}});
  rec.actual=actualStyle;
  assert.deepEqual(actualStyle,previewStyle,'Preview and real fullscreen CSS pattern differ');
  if(mode==='fixer'){
   const patch=field.locator('div[aria-hidden="true"]').first();await patch.waitFor();
   assert.ok(await patch.evaluate(e=>{const s=getComputedStyle(e);return s.backgroundColor!=='rgba(0, 0, 0, 0)'&&e.getBoundingClientRect().width>0}));
   rec.staticPatch=true;
  }
  await click(dialog.getByRole('button',{name:t('Mark suspect spot','Marcar ponto suspeito'),exact:true}));
  await field.click({position:{x:Math.floor(width/2),y:180}});
  await page.screenshot({path:out+'/'+id+'-pattern.png',animations:'disabled'});
  await click(dialog.getByRole('button',{name:t(/Exit test/,/Sair do teste/)}));await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(text=>document.activeElement?.textContent===text,t('Start full-screen inspection','Iniciar inspeção em tela cheia'));
  const pending=page.waitForEvent('download');await click(page.getByRole('button',{name:t('Export self-check JSON','Exportar inspeção JSON'),exact:true}).first());
  const d=await pending,payload=JSON.parse(readFileSync(await d.path(),'utf8'));
  assert.equal(payload.kind,'user_observed_screen_inspection');assert.equal(payload.certified,false);assert.equal(payload.testMode,mode);assert.equal(payload.marks.length,1);assert.equal(payload.totalPatterns,count);
  const expected=lang==='pt'?(mode==='fixer'?'Red':'Color bars'):pattern;
  assert.deepEqual(payload.marks[0].observedOn,[expected]);
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/'+id+'-report.png',fullPage:true,animations:'disabled'});
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);rec.status='PASS';
 }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{})}
 finally{records.push(rec);console.log(id,rec.status,JSON.stringify(rec.geometry||{}),rec.error||'');await ctx.close()}
}
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'Disposable advanced route study, not release; emulated mobile, forced overlay',records},null,2)+'\n')}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
