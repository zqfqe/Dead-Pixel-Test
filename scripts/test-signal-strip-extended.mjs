// Extended test-only C rehearsal: real engine, browser compatibility, report round trip.
import {chromium,firefox,webkit} from 'playwright';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base=process.env.SMOKE_BASE||'http://127.0.0.1:4321',out='study-evidence/signal-strip-extended';
mkdirSync(out,{recursive:true});
const rows=[];
for(const [engineName,engine] of [['chromium',chromium],['firefox',firefox],['webkit',webkit]]){
 const browser=await engine.launch();
 try{
 for(const lang of ['en','pt'])for(const mobile of [false,true]){
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
  const id=engineName+'-'+lang+'-'+viewport.width;
  const record={id,engine:engineName,lang,viewport,status:'FAIL',nativeFullscreen:'NOT RUN'};
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,...(engineName!=='firefox'?{isMobile:mobile}:{}),reducedMotion:'reduce',acceptDownloads:true});
  const page=await ctx.newPage();page.setDefaultTimeout(10000);
  const errors=[],remote=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==new URL(base).origin){remote.push(u.origin);return route.abort();}return route.continue();});
  // Desktop Chromium must actually request native fullscreen without monkeypatching.
  // For other browsers/mobile explicitly test the supported denied-request path.
  const nativeCandidate=engineName==='chromium'&&!mobile;
  if(!nativeCandidate)await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('Forced overlay test'));});
  const t=(en,pt)=>lang==='pt'?pt:en;
  const btn=(en,pt)=>page.getByRole('button',{name:t(en,pt),exact:true});
  const click=async target=>mobile?target.tap():target.click();
  try{
   const response=await page.goto(base+'/signal-strip-rehearsal-'+lang,{waitUntil:'networkidle'});assert.equal(response.status(),200);
   const start=btn('Start full-screen inspection','Iniciar inspeção em tela cheia');
   const device=page.getByRole('combobox',{name:t('Device','Dispositivo'),exact:true});
   await start.waitFor();await device.selectOption('laptop');
   assert.equal(await device.inputValue(),'laptop');
   const geom=await start.evaluate(e=>{const r=e.getBoundingClientRect();return {height:r.height,bottom:r.bottom,width:innerWidth,documentWidth:document.documentElement.scrollWidth};});
   assert.ok(geom.height>=44&&geom.bottom<=viewport.height+1&&geom.documentWidth<=geom.width+2);record.entryGeometry=geom;
   await page.screenshot({path:out+'/'+id+'-entry.png',animations:'disabled'});
   await click(start);
   const dialog=page.getByRole('dialog',{name:t('Screen inspection','Inspeção de tela')});
   await dialog.waitFor();
   if(nativeCandidate){
    await page.waitForFunction(()=>!!document.fullscreenElement||document.querySelector('[role=dialog]')?.textContent?.includes('Native fullscreen was denied')||document.querySelector('[role=dialog]')?.textContent?.includes('tela cheia nativa não está disponível'));
    record.nativeFullscreen=await page.evaluate(()=>document.fullscreenElement?'ENTERED':'BROWSER_DENIED_OVERLAY');
   }else record.nativeFullscreen='FORCED_OVERLAY';
   const field=dialog.locator('[role=presentation]');
   assert.equal(await field.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)');
   await click(btn('Mark suspect spot','Marcar ponto suspeito'));
   await field.click({position:{x:Math.round(viewport.width/2),y:180}});
   await click(btn('Stop marking','Parar marcação'));
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('[role=dialog] [role=presentation]')).backgroundColor==='rgb(255, 255, 255)');
   await click(btn('Not visible on this color','Não visível nesta cor'));
   assert.equal(await btn('Not visible on this color','Não visível nesta cor').getAttribute('aria-pressed'),'true');
   await click(btn('Next color','Próxima cor'));
   await click(btn('Still visible on this color','Ainda visível nesta cor'));
   assert.equal(await btn('Still visible on this color','Ainda visível nesta cor').getAttribute('aria-pressed'),'true');
   await click(btn('Clear this color check','Limpar confirmação desta cor'));
   assert.equal(await btn('Still visible on this color','Ainda visível nesta cor').getAttribute('aria-pressed'),'false');
   await click(btn('Still visible on this color','Ainda visível nesta cor'));
   await click(btn('Hide controls','Ocultar controles'));
   const compact=dialog.locator('[data-compact-controls=true]');
   await compact.waitFor();assert.equal(await compact.getAttribute('data-corner'),'0');
   await click(btn('Move controls to next corner','Mover controles para o próximo canto'));
   assert.equal(await compact.getAttribute('data-corner'),'1');
   await page.keyboard.press('Tab');assert.ok(await dialog.evaluate(e=>e.contains(document.activeElement)));
   await click(btn('Show controls','Mostrar controles'));
   await page.screenshot({path:out+'/'+id+'-recheck.png',animations:'disabled'});
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   await page.waitForFunction(()=>!document.fullscreenElement);
   await page.waitForFunction(name=>document.activeElement?.textContent===name,t('Start full-screen inspection','Iniciar inspeção em tela cheia'));
   const obs=page.getByRole('combobox',{name:t('Observation','Observação'),exact:true}).first(),notes=page.getByRole('textbox',{name:t('Notes','Observações'),exact:true}).first();
   await obs.selectOption('stuck-color');const note='Recheck <script>test</script>';await notes.fill(note);
   const jsonPending=page.waitForEvent('download');await click(btn('Export self-check JSON','Exportar inspeção JSON'));
   const jsonFile=await jsonPending;const bytes=readFileSync(await jsonFile.path());const payload=JSON.parse(bytes.toString('utf8'));
   assert.equal(jsonFile.suggestedFilename(),'screen-self-check.json');
   assert.equal(payload.kind,'user_observed_screen_inspection');assert.equal(payload.certified,false);
   assert.equal(payload.deviceType,'laptop');assert.equal(payload.marks.length,1);assert.equal(payload.marks[0].notes,note);assert.equal(payload.marks[0].category,'stuck-color');
   assert.deepEqual(payload.marks[0].observedOn,['Black','Red']);assert.deepEqual(payload.marks[0].notObservedOn,['White']);
   const htmlPending=page.waitForEvent('download');await click(btn('Download printable HTML report','Baixar relatório HTML para impressão'));
   const htmlFile=await htmlPending;const html=readFileSync(await htmlFile.path(),'utf8');
   assert.equal(htmlFile.suggestedFilename(),'screen-self-check-report.html');assert.ok(html.includes('&lt;script&gt;test&lt;/script&gt;'));assert.ok(!html.includes('<script>test</script>'));
   await click(btn('New empty session','Nova sessão vazia'));
   await page.getByText(t('No suspect spots recorded.','Nenhum ponto suspeito registrado.'),{exact:true}).waitFor();
   const importHeading=page.getByText(t('Resume a previous self-check','Continuar uma inspeção anterior'),{exact:true});
   await importHeading.click();
   const input=page.getByLabel(t('Import previous JSON report (local only)','Importar relatório JSON anterior (somente local)'),{exact:true});
   await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"invalid":true}')});
   await page.getByText(t('This JSON is not a valid self-check report (up to 50 spots, max 128 KB).','O arquivo JSON não é um relatório de inspeção válido (até 50 pontos e 128 KB).'),{exact:true}).waitFor();
   await input.setInputFiles({name:'screen-self-check.json',mimeType:'application/json',buffer:bytes});
   await page.getByText(t('Previous self-check loaded locally. Review each marked spot before continuing.','Inspeção anterior carregada localmente. Revise os pontos antes de continuar.'),{exact:true}).waitFor();
   assert.equal(await notes.inputValue(),note);
   const matrix=page.getByText(t('Color-by-color observation matrix','Tabela de observações por cor'),{exact:true});await matrix.click();
   const table=page.getByRole('table').first();
   assert.ok(await table.getByRole('row').filter({hasText:t('White','Branco')}).filter({hasText:t('Not visible','Não visível')}).count());
   await page.screenshot({path:out+'/'+id+'-imported-report.png',fullPage:true,animations:'disabled'});
   assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
   record.task={manualRecheck:true,keyboardAndCompact:true,jsonRoundTrip:true,invalidImportRejected:true,printHtmlEscaped:true,focusRestored:true,devicePreserved:true};
   record.status='PASS';
  }catch(e){record.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{});}
  finally{rows.push(record);console.log(id,record.status,record.nativeFullscreen,record.error||'');await ctx.close();}
 }
 }finally{await browser.close();}
}
writeFileSync(out+'/report.json',JSON.stringify({status:rows.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'Disposable C rehearsal, not canonical implementation or physical device validation',records:rows},null,2)+'\n');
if(rows.some(x=>x.status!=='PASS'))process.exitCode=1;
