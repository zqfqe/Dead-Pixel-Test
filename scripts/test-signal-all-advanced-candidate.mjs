// Real remaining advanced routes; not a publication or independent visual acceptance.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const base='http://127.0.0.1:4321',out='study-evidence/all-advanced-route-candidate';
mkdirSync(out,{recursive:true});
const fullscreen=['/tests/brightness','/tests/color-distance','/tests/color-gradient','/tests/contrast','/tests/gamma','/tests/matrix','/tests/test-patterns','/tests/text-clarity','/tests/uniformity','/tests/viewing-angle'];
const cases=[...fullscreen,'/tests/local-dimming','/tools/burn-in-wiper','/tools/color-blindness','/monitor-color-calibration','/oled-screen-test','/hdr-test'];
const browser=await chromium.launch(),records=[];
try{
 for(const path of cases)for(const [width,height] of [[1440,900],[390,844]]){
  const mobile=width===390,id=path.slice(1).replaceAll('/','-')+'-'+width,rec={path,width,height,status:'FAIL'};
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',deviceScaleFactor:1,acceptDownloads:true});
  const page=await ctx.newPage(),errors=[],remote=[];page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base){remote.push(u.origin);return route.abort()}return route.continue()});
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('Forced overlay test'))});
  const shot=async state=>{await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/'+id+'-'+state+'.png',animations:'disabled'})};
  const checkOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal overflow');
  const ready=async el=>{await el.waitFor();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>scrollTo(0,0));await checkOverflow();rec.entry=await el.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {bottom:r.bottom,top:r.y,height:r.height,unoccluded:e===hit||e.contains(hit)}});await shot('entry')};
  const report=async name=>{const p=page.waitForEvent('download');await page.getByRole('button',{name,exact:true}).click();const d=await p;return JSON.parse(readFileSync(await d.path(),'utf8'))};
  try{
   const res=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(res.status(),200);
   assert.equal(await page.locator('body.signal-page').count(),1);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://deadpixeltest.example'+path);
   if(fullscreen.includes(path)){
    const start=page.getByRole('button',{name:/^(Start test|Enter The Matrix)$/});await ready(start);
    assert.ok(rec.entry.top>=0&&rec.entry.bottom<=height+1&&rec.entry.height>=44&&rec.entry.unoccluded,'Primary action not reachable in first viewport');
    await start.click();const exit=page.locator('[data-fullscreen-test-exit]');await exit.waitFor();
    const close=page.getByRole('button',{name:'Close test settings'}),open=page.getByRole('button',{name:'Open test settings'});
    await close.waitFor();await close.click();await open.click();await close.waitFor();
    const exitReachable=await exit.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.x>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight&&!!hit&&e.contains(hit)});
    assert.ok(exitReachable,'Exit control obscured by settings');await shot('settings');
    await close.click();await shot('pattern');await exit.click();await start.waitFor();
    await start.click();await exit.waitFor();await page.keyboard.press('Escape');await start.waitFor();
    await page.waitForFunction(()=>document.body.style.overflow!=='hidden');
    rec.validated=['actual tool start','close and reopen settings','unobstructed exit','Escape exits and restores scrolling'];
   }else if(path==='/tests/local-dimming'){
    const start=page.getByRole('button',{name:'Start local dimming test',exact:true});await ready(start);await start.click();await page.locator('canvas').waitFor();
    await page.getByRole('button',{name:'H-Sweep',exact:true}).click();await shot('sweep');
    await page.getByRole('button',{name:'Exit Test',exact:true}).click();await start.waitFor();rec.validated=['canvas','horizontal sweep','exit'];
   }else if(path==='/tools/burn-in-wiper'){
    const start=page.getByRole('button',{name:'Launch Pattern Demo'});await ready(start);
    await page.getByRole('button',{name:/Static Noise/}).click();await start.click();
    await page.getByText(/Time Remaining:/).waitFor();await page.locator('canvas').waitFor();await shot('static-noise');
    await page.keyboard.press('Escape');await start.waitFor();
    await start.click();await page.getByText(/Time Remaining:/).waitFor();
    await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))});await start.waitFor();rec.validated=['static noise demo','Escape stops demo','hidden tab stops demo'];
   }else if(path==='/tools/color-blindness'){
    const file=page.getByLabel('Upload local image');await ready(page.getByRole('button',{name:/Use Camera/}));
    await file.setInputFiles({name:'unsafe.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')});
    await page.getByText(/Choose a PNG, JPEG, WebP, GIF or AVIF/).waitFor();
    const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4YWQDAAL8ATdGk8MjAAAAAElFTkSuQmCC','base64');
    await file.setInputFiles({name:'tiny.png',mimeType:'image/png',buffer:pixel});
    const layer=page.getByTestId('cvd-filtered-layer');await layer.waitFor();
    const mode=page.getByRole('button',{name:'Protanopia (Red-Blind)'});await mode.click();
    await page.waitForFunction(()=>document.querySelector('[data-testid=cvd-filtered-layer]')?.getAttribute('style')?.includes('#protanopia'));
    assert.equal(await mode.getAttribute('aria-pressed'),'true');await shot('filtered');
    await page.getByRole('button',{name:'Change Source'}).click();await page.getByText('Upload Image',{exact:true}).waitFor();
    rec.validated=['SVG rejected','local PNG accepted','selected SVG filter','reset source']; 
   }else if(path==='/hdr-test'){
    const wb=page.locator('[data-workbench=hdr]'),start=wb.getByRole('button',{name:'Show HDR PQ pattern (15 seconds)',exact:true});await ready(start);
    await start.click();await wb.getByTestId('hdr-decode').getByText('AVIF decoded; output HDR not verified',{exact:true}).waitFor();
    await shot('pq');await wb.getByRole('button',{name:'Hide HDR pattern',exact:true}).click();
    await wb.getByRole('button',{name:'Gamut reference',exact:true}).click();
    await wb.getByRole('button',{name:'Show gamut reference (15 seconds)',exact:true}).click();
    await wb.getByRole('button',{name:'Hide HDR pattern',exact:true}).click();
    await wb.getByLabel('Visual observations').fill('Local QA observation');
    const d=await report('Export HDR observations JSON');assert.equal(d.kind,'browser_hdr_visual_observations');assert.equal(d.certified,false);assert.deepEqual(d.referenceModesOpened,['pq','gamut']);assert.equal(d.observations.gamut,'Local QA observation');
    rec.validated=['actual encoded PQ AVIF decoded','gamut mode','JSON export','no hardware certification'];
   }else{
    const wb=page.locator('#specialist-workbench [data-workbench=visual]'),start=wb.getByRole('button',{name:'View full-screen pattern',exact:true});await ready(start);
    const step=wb.getByLabel('Step observation');assert.equal(await step.locator('option[value=clear]').isDisabled(),true);
    if(path==='/oled-screen-test')await wb.getByRole('button',{name:'5%',exact:true}).click();
    await start.click();const dialog=page.getByRole('dialog',{name:'Visual comparison pattern'});await dialog.waitFor();
    await shot('pattern');await dialog.getByRole('button',{name:'Exit pattern'}).click();await dialog.waitFor({state:'hidden'});
    await step.selectOption('clear');await wb.getByRole('button',{name:'Next pattern',exact:true}).click();
    assert.equal(await step.inputValue(),'unrecorded');await wb.getByRole('button',{name:'Previous pattern',exact:true}).click();assert.equal(await step.inputValue(),'clear');
    const d=await report('Export visual observations JSON');assert.equal(d.kind,'visual_display_observations');assert.equal(d.certified,false);assert.equal(d.mode,path==='/oled-screen-test'?'oled':'calibration');assert.equal(d.viewed.length,1);assert.equal(d.outcomes[d.viewed[0]],'clear');
    await shot('observations');rec.validated=['observation gated until pattern opened','actual fullscreen pattern','step navigation','retained observation','real JSON export'];
   }
   await checkOverflow();assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);rec.status='PASS';
  }catch(e){rec.error=String(e);await page.screenshot({path:out+'/'+id+'-failure.png',fullPage:true}).catch(()=>{})}
  finally{records.push(rec);console.log(id,rec.status,JSON.stringify(rec.entry||{}),rec.error||'');await ctx.close()}
 }
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify({status:records.every(x=>x.status==='PASS')?'PASS':'FAIL',scope:'Disposable full advanced route study; forced fullscreen fallback and emulated mobile; no physical or independent visual certification',records},null,2)+'\n')}
if(records.some(x=>x.status!=='PASS'))process.exitCode=1;
