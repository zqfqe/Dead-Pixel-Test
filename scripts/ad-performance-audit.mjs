// Manual, passive QA. Never clicks ads, generates synthetic ad interactions, or runs on a schedule.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const live=process.argv.includes('--live');
const origin=live?'https://deadpixeltest.cc':(process.env.SMOKE_BASE||'http://127.0.0.1:4321');
if(live&&process.env.ALLOW_LIVE_AD_AUDIT!=='1')throw Error('Explicit opt-in required: ALLOW_LIVE_AD_AUDIT=1');
const route=process.env.AUDIT_PATH||'/';
if(!['/','/tests/refresh-rate','/screen-contrast-test','/tests/uniformity'].includes(route))throw Error('Unsupported audit path');
const size=process.env.AUDIT_MOBILE==='1'?{width:390,height:844}:{width:1440,height:900};
mkdirSync('smoke-screenshots',{recursive:true});
const browser=await chromium.launch({headless:true});
const results=[];
try{
 // One isolated load per condition, no reload loops. No ad clicks or interaction.
 for(const block of [true,false]){
  const context=await browser.newContext({viewport:size,serviceWorkers:'block'});
  const page=await context.newPage();
  if(block)await context.route('**/*',r=>{const url=new URL(r.request().url());return url.protocol.startsWith('http')&&url.origin!==new URL(origin).origin?r.abort():r.continue()});
  await page.addInitScript(()=>{
   const m={shifts:[],tasks:[],supported:PerformanceObserver.supportedEntryTypes||[]};
   window.__labAudit=m;
   for(const [type,target] of [['layout-shift','shifts'],['longtask','tasks']]){
    if(!m.supported.includes(type))continue;
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(type!=='layout-shift'||!e.hadRecentInput)m[target].push({start:e.startTime,value:type==='layout-shift'?e.value:e.duration});}).observe({type,buffered:true});
   }
  });
  const thirdParty=new Set();
  page.on('request',req=>{try{const u=new URL(req.url());if(u.protocol.startsWith('http')&&u.origin!==new URL(origin).origin)thirdParty.add(u.hostname)}catch{}});
  try{
   const res=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:20000});
   if(res?.status()!==200)throw Error('HTTP '+res?.status());
   await page.waitForTimeout(2500);
   // A neutral rAF sample, not a physical refresh-rate measurement. No test/ad actions.
   const sample=await page.evaluate(async()=>{
    const times=[];const start=performance.now();
    await new Promise(resolve=>{let last=null;function tick(now){if(last!==null)times.push(now-last);last=now;if(now-start>=5000)resolve();else requestAnimationFrame(tick)}requestAnimationFrame(tick)});
    const sorted=times.slice().sort((a,b)=>a-b),mean=times.reduce((a,b)=>a+b,0)/Math.max(1,times.length);
    const m=window.__labAudit;let maxSession=0,total=0,first=-1,last=-1;
    for(const s of m.shifts){if(first<0||s.start-last>1000||s.start-first>5000){first=s.start;total=0;}total+=s.value;last=s.start;maxSession=Math.max(maxSession,total);}
    const startButtons=[...document.querySelectorAll('button,a')].filter(el=>/Start full-screen inspection|Start frame skipping test|Start test|View full-screen pattern|Show HDR PQ pattern/.test(el.textContent||'')).map(el=>{const r=el.getBoundingClientRect();const inView=r.width>0&&r.height>0&&r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;const hit=inView?document.elementFromPoint(r.x+r.width/2,r.y+r.height/2):null;return {text:el.textContent.trim().slice(0,100),inView,centerReachable:inView?Boolean(hit&&el.contains(hit)):null};});
    return {samples:times.length,meanFrameMs:mean,p95FrameMs:sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]??null,intervalsOver50ms:times.filter(x=>x>50).length,cls:m.supported.includes('layout-shift')?maxSession:null,longTasks:m.supported.includes('longtask')?m.tasks.length:null,longTaskTotalMs:m.supported.includes('longtask')?m.tasks.reduce((s,t)=>s+t.value,0):null,visibility:document.visibilityState,controls:startButtons};
   });
   const adTag=await page.locator('script[src*="bauval.org"]').count();
   const screenshot='smoke-screenshots/ad-audit-'+(block?'blocked':'normal')+'.png';
   await page.screenshot({path:screenshot,animations:'disabled'});
   results.push({condition:block?'third-party blocked':'normal',adTag,thirdPartyHosts:[...thirdParty],screenshot,...sample});
  }finally{await context.close()}
 }
}finally{await browser.close()}
const report={created:new Date().toISOString(),origin,route,size,live,results,limitations:['Passive headless browser comparison only; no ad click or actual hardware measurement.','Ad fill, geography, network and random timing differ. A script tag or request does not establish a visible ad.','One load per condition; not a causal or statistically representative performance estimate.','No automated pass for physical HDR, advertising visibility or real-device performance.']};
writeFileSync('smoke-screenshots/ad-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
