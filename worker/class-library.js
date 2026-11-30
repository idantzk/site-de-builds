function researchBuildFields(value){
 const result={};if(value.secondaryRoles!==undefined){if(!Array.isArray(value.secondaryRoles)||value.secondaryRoles.length>2||value.secondaryRoles.some(r=>!['DPS','SUP','TAUNTER'].includes(r))||new Set(value.secondaryRoles).size!==value.secondaryRoles.length)throw Error('Funções adicionais inválidas.');result.secondaryRoles=value.secondaryRoles.filter(r=>r!==value.role)}
 if(value.enhancementTierNotes!==undefined){const notes=value.enhancementTierNotes;if(!notes||typeof notes!=='object'||Array.isArray(notes)||Object.keys(notes).some(k=>!['starter','early','mid','endgame'].includes(k)))throw Error('Notas de etapas inválidas.');result.enhancementTierNotes={};for(const [key,text]of Object.entries(notes)){if(typeof text!=='string'||text.length>1500)throw Error('Nota de etapa inválida.');result.enhancementTierNotes[key]=text.trim()}}
 if(value.researchSources!==undefined){if(!Array.isArray(value.researchSources)||value.researchSources.length>12)throw Error('Fontes inválidas.');for(const text of value.researchSources){if(typeof text!=='string'||text.length>1000)throw Error('Fonte inválida.');let url;try{url=new URL(text)}catch{throw Error('Fonte inválida.')}if(url.protocol!=='https:'||url.username||url.password)throw Error('Fonte inválida.')}result.researchSources=[...new Set(value.researchSources)]}
 return result;
}
function enhancementFields(value){
 if(value.enhancementTiers===undefined)return {};
 const ids=['starter','early','mid','endgame'],slots=['weapon','armor','helm','cape'],tiers=value.enhancementTiers,clean={};
 if(!tiers||typeof tiers!=='object'||Array.isArray(tiers)||Object.keys(tiers).some(k=>!ids.includes(k)))throw Error('Etapas de enhancements inválidas.');
 for(const [id,tier]of Object.entries(tiers)){if(!tier||typeof tier!=='object'||Array.isArray(tier)||Object.keys(tier).some(k=>!slots.includes(k)))throw Error('Configuração de enhancements inválida.');const item={};for(const key of slots){const v=tier[key]??'';if(typeof v!=='string'||v.length>500)throw Error('Enhancement inválido.');item[key]=v.trim()}if(slots.some(k=>item[k])){if(slots.some(k=>!item[k]))throw Error('Preencha os quatro enhancements da etapa '+id+'.');clean[id]=item}}
 const selected=value.enhancementTier??Object.keys(clean)[0]??'starter';if(!ids.includes(selected))throw Error('Etapa inválida.');
 return {enhancementTiers:clean,enhancementTier:clean[selected]?selected:Object.keys(clean)[0]||selected};
}
function classFields(value){
 const id=value.classId??'',steps=value.skillSequence??[];const isScroll=slot=>['scroll','scroll-infinite','scroll-loop'].includes(slot);
 if(typeof id!=='string'||id.length>200)throw Error('Classe inválida.');
 const known=typeof CLASS_DATA!=='undefined'&&CLASS_DATA.classes?.find(c=>c.id===id);
 if(id&&!known)throw Error('Selecione uma classe cadastrada.');
 if(!Array.isArray(steps)||steps.length>100||steps.some(slot=>!isScroll(slot)&&(!Number.isInteger(slot)||slot<1||slot>5)))throw Error('Combo inválido. Use até 100 passos com skills de 1 a 5 ou scroll.');
 if(steps.length&&!id)throw Error('Selecione uma classe para usar o combo visual.');
 if(known&&steps.some(slot=>!isScroll(slot)&&!known.skills?.some(skill=>skill.slot===slot)))throw Error('O combo contém uma skill não cadastrada para esta classe.');
 const phaseFields={};let phaseSteps=[];
 if(value.skillPhases!==undefined){if(!Array.isArray(value.skillPhases)||value.skillPhases.length>12)throw Error('Use até 12 etapas de combo.');phaseFields.skillPhases=value.skillPhases.map(p=>{if(!p||typeof p!=='object'||typeof p.title!=='string'||!p.title.trim()||p.title.length>80||typeof (p.notes??'')!=='string'||(p.notes||'').length>3000||typeof (p.repeat??false)!=='boolean'||!Array.isArray(p.steps)||p.steps.length>100||p.steps.some(slot=>!isScroll(slot)&&(!Number.isInteger(slot)||slot<1||slot>5)))throw Error('Etapa de combo inválida.');phaseSteps.push(...p.steps);return{title:p.title.trim(),steps:[...p.steps],notes:(p.notes||'').trim(),repeat:p.repeat??false}});if(phaseSteps.length&&!known)throw Error('Selecione uma classe para usar o combo visual.');if(known&&phaseSteps.some(slot=>!isScroll(slot)&&!known.skills?.some(skill=>skill.slot===slot)))throw Error('A etapa contém uma skill não cadastrada para esta classe.');}
 const allSteps=[...steps,...phaseSteps];const scroll=value.comboScroll??'Scroll of Enrage';if(typeof scroll!=='string'||scroll.length>160||(allSteps.some(isScroll)&&!scroll.trim()))throw Error('Informe o nome do scroll do combo.');
 return{...phaseFields,...researchBuildFields(value),...enhancementFields(value),classId:id,skillSequence:[...steps],...(allSteps.some(isScroll)?{comboScroll:scroll.trim()}:{})};
}
async function classAsset(request,env,path){
 const source=typeof CLASS_DATA!=='undefined'?CLASS_DATA.assetSources?.[path]:null;if(!source)return new Response('Imagem não encontrada',{status:404});
 const sourceURL=new URL(source);if(sourceURL.protocol!=='https:'||!['aqwwiki.wdfiles.com','i.imgur.com','imgur.com'].includes(sourceURL.hostname))return new Response('Origem de imagem inválida',{status:502});
 const key='class-library/'+path.split('/').at(-1),cached=await env.BUCKET.get(key);
 const headers={'Cache-Control':'public, max-age=604800','X-Content-Type-Options':'nosniff'};
 if(cached)return new Response(cached.body,{headers:{...headers,'Content-Type':cached.httpMetadata?.contentType||'image/png'}});
 const response=await fetch(source,{headers:{'User-Agent':'DantzkBuilds-ClassArt/1.0'},signal:AbortSignal.timeout(12000)});if(!response.ok)return new Response('Imagem temporariamente indisponível',{status:502});
 const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>5000000||bytes.length<12)return new Response('Imagem inválida',{status:502});
 const type=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'image/png':bytes[0]===255&&bytes[1]===216?'image/jpeg':String.fromCharCode(...bytes.slice(0,3))==='GIF'?'image/gif':String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'image/webp':null;
 if(!type)return new Response('Imagem inválida',{status:502});
 await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:type}});return new Response(bytes,{headers:{...headers,'Content-Type':type}});
}

async function classCutout(request,env,path){
 const match=/^\/class-cutouts\/v6\/([a-f0-9]{24})\.png$/.exec(path);
 const known=match&&CLASS_DATA.classes.some(c=>c.image?.split('/').pop()?.split('.')[0]===match[1]);
 if(!known)return new Response('Imagem não encontrada',{status:404,headers:{'Cache-Control':'no-store'}});
 const key='class-cutouts/v6/'+match[1]+'.png';
 if(request.method==='GET'||request.method==='HEAD'){
  let saved=await env.BUCKET.get(key);
  const prepared=typeof ASSETS!=='undefined'?ASSETS['/prepared-classes/'+match[1]+'.png']:null;
  if(!saved&&prepared){const bytes=Uint8Array.from(atob(prepared.data),c=>c.charCodeAt(0));await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:'image/png'}});saved={body:bytes}}
  if(!saved)return new Response('Ainda não preparada',{status:404,headers:{'Cache-Control':'no-store'}});
  return new Response(request.method==='HEAD'?null:saved.body,{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
 }
 if(request.method!=='PUT')return new Response('Método inválido',{status:405});
 if(!await sessionUser(request,env))return new Response('Acesso restrito',{status:403});
 if(!sameOrigin(request))return new Response('Origem inválida',{status:403});
 if(request.headers.get('Content-Type')!=='image/png')return new Response('Formato inválido',{status:400});
 if(Number(request.headers.get('Content-Length')||0)>2000000)return new Response('Imagem muito grande',{status:413});
 const bytes=new Uint8Array(await request.arrayBuffer());
 if(bytes.length>2000000)return new Response('Imagem muito grande',{status:413});
 if(bytes.length<45||!bytes.slice(0,8).every((b,i)=>b===[137,80,78,71,13,10,26,10][i])||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')return new Response('PNG inválido',{status:400});
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=view.getUint32(16),height=view.getUint32(20);
 if(!width||!height||width>4096||height>4096||width*height>6000000||bytes[24]!==8||bytes[25]!==6)return new Response('Recorte inválido',{status:400});
 // Only authenticated administrators publish shared artwork. Visitors cannot replace it.
 if(!await env.BUCKET.get(key))await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:'image/png'}});
 return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
}
