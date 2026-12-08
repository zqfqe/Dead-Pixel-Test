export const codeGray=(percent:number)=>Math.round(Math.max(0,Math.min(100,percent))*255/100);
export const gray=(code:number)=>{const n=Math.round(Math.max(0,Math.min(255,code)));return 'rgb('+n+', '+n+', '+n+')';};
export const graySteps=Array.from({length:21},(_,i)=>codeGray(i*5));
export const nearBlack=[0,2,4,8,12,16,20,24,32];
export const nearWhite=[223,231,239,243,247,251,253,255];
export function gammaReference(gamma:number){return Math.round(255*Math.pow(.5,1/gamma));}
export const lowGray=[0,1,2,5,10,20,50];
