// Compare production-source baseline and proposed SSR candidate on a local, ad-free build.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const out='first-paint-evidence';mkdirSync(out,{recursive:true});
const rows=[],browser=await chromium.launch();
try{
for(const [path,lang] of [['/','en'],['/pt-br','pt'],['/dead-pixel-line-test','en'],['/pt-br/reparar-pixel-preso','pt']])for(const [width,height] of [[1440,900],[390,844]])for(const [name,base] of [['baseline','http://127.0.0.1:4321'],['candidate','http://127.0.0.1:4322']]){
 const id=(path==='/'?'home':path.slice(1).replaceAll('/','-'))+'-'+width+'-'+name;
 const context=await browser.newContext({viewport:{width,height},hasTouch:width===390,isMobile:width===390,reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.__shifts=[];new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__shifts.push({value:e.value,time:e.startTime,sources:e.sources?.map(s=>({tag:s.node?.nodeName,id:s.node?.id,cls:typeof s.node?.className==='string'?s.node.className.slice(0,120):''}))})}).observe({type:'layout-shift',buffered:true});Element.prototype.requestFullscreen=()=>Promise.reject(Error('Explicit overlay fallback'));});
 await context.route('**/*',async route=>{const url=new URL(route.request().url());if(['http:','https:'].includes(url.protocol)&&url.origin!==base)return route.abort();if(route.request().resourceType()==='script')await new Promise(r=>setTimeout(r,400));return route.continue()});
 try{
 const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);
 const start=page.getByRole('button',{name:lang==='pt'?'Iniciar inspeção em tela cheia':'Start full-screen inspection',exact:true});
 await start.waitFor();await page.waitForFunction(()=>!document.querySelector('.signal-start')?.disabled);await page.waitForLoadState('networkidle');await page.waitForTimeout(600);
 const measurements=await page.evaluate(()=>{let total=0,largest=0,first=-Infinity,last=-Infinity;for(const s of window.__shifts){if(s.time-last>1000||s.time-first>5000){total=0;first=s.time;}total+=s.value;largest=Math.max(largest,total);last=s.time;}return {cls:largest,shifts:window.__shifts,overflow:document.documentElement.scrollWidth-innerWidth}});
 assert.ok(measurements.overflow<=2);await page.screenshot({path:out+'/'+id+'.png',animations:'disabled'});
 await start.click();const dialog=page.getByRole('dialog',{name:lang==='pt'?'Inspeção de tela':'Screen inspection'});await dialog.waitFor();await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.deepEqual(errors,[]);
 rows.push({path,width,name,...measurements});console.log(id,'CLS',measurements.cls);
 }finally{await context.close()}
}
for(const [path,lang] of [['/','en'],['/pt-br','pt']]){
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});try{const page=await context.newPage();await page.goto('http://127.0.0.1:4322'+path);assert.equal(await page.locator('.signal-start').count(),1);assert.ok(await page.locator('.signal-start').isDisabled());assert.equal(await page.locator('.signal-swatch:enabled').count(),0);await page.getByText(lang==='pt'?'JavaScript está desativado.':'JavaScript is disabled.',{exact:true}).waitFor();}finally{await context.close()}
}
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify(rows,null,2)+'\n')}
for(const row of rows.filter(x=>x.name==='candidate')){const old=rows.find(x=>x.name==='baseline'&&x.path===row.path&&x.width===row.width);assert.ok(row.cls<=0.1&&row.cls<=old.cls+0.01,'Candidate CLS not acceptable: '+JSON.stringify({path:row.path,width:row.width,old:old.cls,new:row.cls}));}
console.log('PASS eight paired lab scenarios: candidate CLS <= 0.10; no-JS disabled controls, launch and exit.');
