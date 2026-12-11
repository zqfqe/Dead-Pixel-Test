// Real numeric result and invalid-input checks for two measurement routes.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const base='http://127.0.0.1:4321',out='study-evidence/measurement-route-candidate';mkdirSync(out,{recursive:true});
const browser=await chromium.launch(),records=[];
try{
for(const path of ['/display-size-planner','/screen-resolution-test'])for(const [width,height] of [[1440,900],[390,844]]){
 const id=path.slice(1)+'-'+width,rec={path,width,height,status:'FAIL'},ctx=await browser.newContext({viewport:{width,height},hasTouch:width===390,isMobile:width===390,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[],remote=[];page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base){remote.push(u.origin);return route.abort()}return route.continue()});
 try{
  const res=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(res.status(),200);
  assert.equal(await page.locator('body.signal-page').count(),1);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://deadpixeltest.example'+path);
  assert.equal(await page.locator('h1').count(),1);await page.evaluate(()=>document.fonts.ready);
  const expectText=async(selector,expected)=>page.waitForFunction(({s,e})=>document.querySelector(s)?.textContent?.includes(e),{s:selector,e:expected});
  const save=async state=>{await page.evaluate(()=>scrollTo(0,0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Page overflow');await page.screenshot({path:out+'/'+id+'-'+state+'.png',fullPage:true,animations:'disabled'})};
  if(path==='/display-size-planner'){
   await expectText('#dimensions-a','121.8 × 68.5 cm');await expectText('#dimensions-b','143.9 × 80.9 cm');await expectText('#area-change','+39.7%');
   await save('default');
   const details=page.locator('#installation-details');if(!await details.evaluate(e=>e.open))await details.locator('summary').click();
   await page.locator('#opening-w').fill('140');await expectText('#fit-status','Insufficient space');
   await page.locator('#opening-w').fill('150');await page.locator('#body-w').fill('145');
   assert.ok(await page.locator('#form-error').isVisible());await expectText('#dimensions-a','—');
   await page.locator('#body-h').fill('83');await expectText('#fit-status','Fits geometry estimate');
   await page.locator('#diag-a').fill('0');assert.ok(await page.locator('#form-error').isVisible());await save('invalid');
   await page.getByRole('button',{name:'Reset defaults',exact:true}).click();await expectText('#dimensions-a','121.8 × 68.5 cm');
   await page.locator('#ratio-a').selectOption('1:1');await expectText('#dimensions-a','98.8 × 98.8 cm');await save('result');
   rec.validated=['55/65 inch default dimensions','39.7% area change','insufficient space','outer dimensions pair validation','zero input rejected','reset','square dimensions'];
  }else{
   await page.getByText('Screen width (CSS px)',{exact:true}).waitFor();await page.getByText('Device pixel ratio (DPR)',{exact:true}).waitFor();
   await save('entry');
   await page.locator('#native-width').fill('1920');await page.locator('#native-height').fill('1080');await page.locator('#native-diagonal').fill('24');
   await page.getByRole('button',{name:'Calculate PPI',exact:true}).click();
   assert.ok(!(await page.locator('#ppi-result').textContent()).includes('91.79'));
   await page.locator('#native-confirmed').check();await page.getByRole('button',{name:'Calculate PPI',exact:true}).click();
   await expectText('#ppi-result','91.79');await save('result');
   await page.locator('#native-width').fill('0');await page.getByRole('button',{name:'Calculate PPI',exact:true}).click();
   assert.ok(!(await page.locator('#ppi-result').textContent()).includes('91.79'));await save('invalid');
   rec.validated=['browser CSS dimensions','DPR','manual native resolution confirmation','1920×1080 at 24 inches = 91.79 PPI','invalid input clears previous result'];
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);rec.status='PASS';
 }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{})}
 finally{records.push(rec);console.log(id,rec.status,rec.error||'');await ctx.close()}
}
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'Measurement candidate only, unchanged calculators, simulated mobile',records},null,2)+'\n')}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
