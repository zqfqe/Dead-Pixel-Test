export function specialistSchema(origin:string|undefined,path:string,title:string,description:string,source:string,image:string){
 const identity=origin?{'@type':'Organization',name:'DeadPixelTest','@id':origin+'/#organization',url:origin+'/'}:{'@type':'Organization',name:'DeadPixelTest'};
 const url=origin?origin+path:undefined;
 return {'@context':'https://schema.org','@graph':[
 {'@type':'WebPage',name:title,description,inLanguage:'en',author:identity,publisher:identity,dateModified:'2026-12-08',citation:source,...(url?{url,'@id':url+'#webpage',isPartOf:{'@id':origin+'/#website'},mainEntity:{'@id':url+'#application'},image:origin+image}: {})},
 {'@type':'WebApplication',name:title,description,inLanguage:'en',creator:identity,applicationCategory:'UtilitiesApplication',operatingSystem:'Web Browser',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},...(url?{url,'@id':url+'#application'}:{})},
 ...(url?[{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},{'@type':'ListItem',position:2,name:title,item:url}]}]:[])
 ]};
}
