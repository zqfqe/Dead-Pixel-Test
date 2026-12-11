// Two additional real calculation/calibration cases, on disposable route candidates only.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const base='http://127.0.0.1:4321',out='study-evidence/legacy-measurement-route-candidate';mkdirSync(out,{recursive:true});
const browser=await chromium.launch(),records=[];
try{
for(const path of ['/tools/ppi-calculator','/tools/ruler'])for(const [width,height] of [[1440,900],[390,844]]){
 const mobile=width===390,id=path.slice(1).replaceAll('/','-')+'-'+width,rec={path,width,height,status:'FAIL'};
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[],remote=[];page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base){remote.push(u.origin);return route.abort()}return route.continue()});
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('Explicit overlay test'))});
 try{
  const res=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(res.status(),200);
  assert.equal(await page.locator('body.signal-page').count(),1);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://deadpixeltest.example'+path);
  assert.equal(await page.locator('h1').count(),1);await page.evaluate(()=>document.fonts.ready);
  const save=async state=>{await page.evaluate(()=>scrollTo(0,0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Page overflow');await page.screenshot({path:out+'/'+id+'-'+state+'.png',fullPage:true,animations:'disabled'})};
  if(path.endsWith('ppi-calculator')){
   const inputs=[page.getByLabel('Width (px)',{exact:true}),page.getByLabel('Height (px)',{exact:true}),page.getByLabel('Diagonal Size (inches)',{exact:true})];
   const result=page.getByTestId('signal-ppi-result');await result.waitFor();
   const expect=async expected=>page.waitForFunction(e=>document.querySelector('[data-testid=signal-ppi-result]')?.textContent?.includes(e),expected);
   await expect('91.79');assert.equal(await page.locator('.signal-ppi-presets').evaluate(e=>e.open),false);await save('default');
   await inputs[0].fill('3840');await inputs[1].fill('2160');await inputs[2].fill('32');await expect('137.68');await save('4k');
   await inputs[0].fill('-120');await page.getByText(/Enter whole-number native pixel dimensions from 1 to 20,000/).waitFor();
   assert.equal(await result.count(),0);await save('invalid');
   await page.locator('.signal-ppi-presets summary').click();
   await page.getByRole('button',{name:/27" 1440p/}).click();await expect('108.79');
   assert.equal(await inputs[0].inputValue(),'2560');assert.equal(await inputs[1].inputValue(),'1440');assert.equal(await inputs[2].inputValue(),'27');
   await save('preset');rec.validated=['91.79 PPI at 24 inch FHD','137.68 PPI at 32 inch 4K','invalid result cleared','27 inch QHD preset = 108.79 PPI','associated labels'];
  }else{
   await page.getByRole('heading',{name:'Physical Scale Calibration'}).waitFor();
   const card=page.getByTestId('ruler-reference-card'),area=page.getByTestId('ruler-calibration-area'),range=page.getByRole('slider',{name:'Reference card width calibration'});
   await page.waitForFunction(()=>{const c=document.querySelector('[data-testid=ruler-reference-card]'),a=document.querySelector('[data-testid=ruler-calibration-area]');return c&&a&&c.getBoundingClientRect().width<=a.getBoundingClientRect().width-15});
   const before=(await card.boundingBox()).width;
   await range.fill('75');
   await page.waitForFunction(v=>document.querySelector('[data-testid=ruler-reference-card]').getBoundingClientRect().width>v,before);
   const calibrated=(await card.boundingBox()).width;
   assert.ok(calibrated>before);await save('calibration');
   await page.getByRole('button',{name:'Calibrate & Measure'}).click();
   await page.getByRole('heading',{name:'1:1 Physical Scale'}).waitFor();
   const ticks=page.getByTestId('ruler-horizontal-ticks').locator(':scope > div');assert.ok(await ticks.count()>=5);
   const dx=await ticks.evaluateAll(els=>els[1].getBoundingClientRect().x-els[0].getBoundingClientRect().x);
   assert.ok(Math.abs(dx-calibrated/85.6)<0.08,'Rendered tick scale must equal calibrated CSS px/mm');
   if(!mobile)assert.ok(await page.getByTestId('ruler-vertical-ticks').locator(':scope > div').count()>=5);
   await page.screenshot({path:out+'/'+id+'-active-ruler.png',animations:'disabled'});
   await page.getByRole('button',{name:'Recalibrate'}).click();await page.getByRole('heading',{name:'Physical Scale Calibration'}).waitFor();
   await save('reset');rec.validated=['card within available width','slider actually changes card geometry','millimeter tick spacing matches card width divided by 85.60','recalibration returns setup'];rec.cssPixelsPerMillimeter=dx;
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);rec.status='PASS';
 }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{})}
 finally{records.push(rec);console.log(id,rec.status,rec.error||'');await ctx.close()}
}
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'Local study; CSS geometry checked, physical ruler accuracy and real-device fullscreen not claimed',records},null,2)+'\n')}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
