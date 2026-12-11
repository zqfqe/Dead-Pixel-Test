// Private local visual research only. Never run on public CI or upload third-party assets.
import {chromium} from 'playwright';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline/promises';
import process from 'node:process';

const sources={
 excalidraw:{url:'https://excalidraw.com/',task:'Draw one rectangle, select it, inspect export controls.'},
 squoosh:{url:'https://squoosh.app/',task:'Choose a supplied sample image, compare original and compressed view.'},
 desmos:{url:'https://www.desmos.com/calculator',task:'Enter y=x^2, inspect graph and input focus.'},
 musicca:{url:'https://www.musicca.com/piano',task:'Mark two notes; inspect visible selection and reset.'},
 mapchart:{url:'https://www.mapchart.net/world.html',task:'Choose a color and select one region; inspect legend/export.'},
 eizo:{url:'https://www.eizo.eu/monitor-test/',task:'Inspect test setup, static pixel pattern and visible exit/hide controls.'},
 screentester:{url:'https://screentester.io/',task:'Inspect color picker and static color test; do not activate third-party links or ads.'}
};
const args=process.argv.slice(2),ids=[...new Set(args.filter(a=>!a.startsWith('--')))];
if(process.env.CI||!process.stdin.isTTY||!args.includes('--permitted-local-review')||!ids.length||ids.some(id=>!Object.hasOwn(sources,id))){
 console.error('Interactive local use only: confirm source permission, then node scripts/capture-ui-references-local.mjs --permitted-local-review '+Object.keys(sources).join(' '));
 process.exit(2);
}
const output=await mkdtemp(join(tmpdir(),'deadpixel-ui-private-references-'));
const rl=createInterface({input:process.stdin,output:process.stdout});
const browser=await chromium.launch({headless:false});
const records=[];
try{
 for(const id of ids){
  const source=sources[id];
  console.log('\n'+source.url+'\n'+source.task);
  const allowed=(await rl.question('Confirm applicable source terms/permission for private screenshots, no login or personal data. Type YES or skip: ')).trim();
  if(allowed!=='YES'){records.push({id,status:'SKIPPED_PERMISSION_UNCONFIRMED'});continue;}
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:viewport.width===390,hasTouch:viewport.width===390,reducedMotion:'reduce'});
   const page=await context.newPage();
   const record={id,url:source.url,viewport,capturedAt:new Date().toISOString(),status:'NOT CAPTURED',review:'NOT RUN',screenshots:[]};
   try{
    const response=await page.goto(source.url,{waitUntil:'domcontentloaded',timeout:30000});
    record.http=response?.status()??null;record.finalUrl=page.url();
    if(!response?.ok()||new URL(page.url()).hostname!==new URL(source.url).hostname){record.status='BLOCKED_OR_REDIRECT';continue;}
    const body=(await page.locator('body').innerText({timeout:5000})).slice(0,3000);
    if(/verify you are human|access denied|captcha|sign in to continue|checking your browser/i.test(body)){record.status='BLOCKED_OR_RESTRICTED';continue;}
    for(const state of ['entry','task']){
     if(state==='task')console.log(source.task);
     const answer=(await rl.question(id+' '+viewport.width+' '+state+' — visually verify the current real page; type CAPTURE if permitted, or skip: ')).trim();
     if(answer!=='CAPTURE')continue;
     if(page.isClosed()||new URL(page.url()).hostname!==new URL(source.url).hostname)throw Error('Browser closed or navigated off allowed source');
     const file=id+'-'+viewport.width+'-'+state+'.png';
     await page.screenshot({path:join(output,file),animations:'disabled',fullPage:false});
     record.screenshots.push({state,file});
    }
    record.status=record.screenshots.length===2?'CAPTURED_UNREVIEWED':record.screenshots.length?'PARTIAL_UNREVIEWED':'SKIPPED';
   }catch(error){record.error=String(error).slice(0,300);record.status='ERROR';}
   finally{records.push(record);await context.close();}
  }
 }
}finally{
 await browser.close();rl.close();
 await writeFile(join(output,'capture-log.json'),JSON.stringify({scope:'Private local review; no approval or reuse rights inferred; do not upload to public repository or public workflow artifacts.',records},null,2)+'\n');
 console.log('Private evidence directory: '+output);
}
