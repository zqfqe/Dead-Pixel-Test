export type FrameStats={fps:number;mean:number;median:number;p95:number;stddev:number;long:number;count:number;min:number;max:number};
export function summarizeFrames(values:readonly number[]):FrameStats|null{
 if(!values.length||values.some(v=>!Number.isFinite(v)||v<=0))return null;
 const sorted=[...values].sort((a,b)=>a-b),count=sorted.length;
 const mean=sorted.reduce((a,b)=>a+b,0)/count,mid=Math.floor(count/2);
 const median=count%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
 const stddev=Math.sqrt(sorted.reduce((sum,v)=>sum+(v-mean)**2,0)/count);
 return {fps:1000/mean,mean,median,p95:sorted[Math.ceil(count*.95)-1],stddev,long:sorted.filter(v=>v>1.5*median).length,count,min:sorted[0],max:sorted[count-1]};
}
// Peak-preserving buckets; keep the displayed SVG bounded even at high refresh.
export function timingEnvelope(values:readonly number[],limit=360){
 const size=Math.max(1,Math.ceil(values.length/Math.max(1,Math.floor(limit))));
 const buckets:{index:number;min:number;max:number}[]=[];
 for(let i=0;i<values.length;i+=size){const block=values.slice(i,i+size);buckets.push({index:i,min:Math.min(...block),max:Math.max(...block)});}
 return buckets;
}
export function frameCsv(values:readonly number[]){
 let elapsed=0;return 'interval_index,elapsed_ms,interval_ms\n'+values.map((v,i)=>{elapsed+=v;return [i+1,elapsed.toFixed(6),v.toFixed(6)].join(',');}).join('\n')+'\n';
}

// Bounded distribution of observed intervals, preserving every sample.
export function frameHistogram(values:readonly number[]){
 const edges=[4,8,12,16,17,20,25,33.4,50];
 const bins=edges.map((edge,i)=>({label:(i?edges[i-1]:0)+'–'+edge+' ms',count:0}));bins.push({label:'≥50 ms',count:0});
 for(const value of values){if(!Number.isFinite(value)||value<=0)continue;const index=edges.findIndex(edge=>value<edge);bins[index<0?edges.length:index].count++;}return bins;
}
