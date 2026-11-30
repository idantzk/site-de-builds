function validateCommunityBuild(value,data){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Build inválida.');
 const build={...classFields(value)};for(const key of ['name','ultraId','role','description','weapon','armor','helm','cape','gear','combo']){const v=value[key]??'';if(typeof v!=='string'||v.length>(['description','gear','combo'].includes(key)?15000:500))throw Error('Campo inválido: '+key);build[key]=v.trim()}
 if(!build.name||build.name.length>120||!['DPS','SUP','TAUNTER'].includes(build.role)||!data.ultras.some(u=>u.id===build.ultraId))throw Error('Informe a classe, um Ultra cadastrado e a função.');
 if(['weapon','armor','helm','cape'].some(key=>!build[key])||(!build.combo&&!build.skillSequence.length&&!build.skillPhases?.some(p=>p.steps.length||p.notes)))throw Error('Preencha os quatro enhancements e o combo ou orientações da build.');
 if(!Array.isArray(value.consumables)||value.consumables.length>20||value.consumables.some(v=>!v||!['tonic','elixir','potion','potion-purple','scroll'].includes(v.type)||typeof v.name!=='string'||!v.name.trim()||v.name.length>160))throw Error('Confira os nomes dos consumíveis.');
 build.consumables=value.consumables.map(v=>({type:v.type,name:v.name.trim()}));build.image='';build.primary=false;return build;
}
async function communityRoute(request,env,path){
 const admin=await sessionUser(request,env);
 if(request.method!=='GET'&&!sameOrigin(request))return json({error:'Origem inválida.'},403);
 if(path==='/api/submissions'&&request.method==='POST'){
  if(Number(request.headers.get('Content-Length')||0)>3000000)return json({error:'Envio muito grande.'},413);
  const text=await request.text();if(text.length>3000000)return json({error:'Envio muito grande.'},413);
  let body;try{body=JSON.parse(text)}catch{return json({error:'Envio inválido.'},400)}
  if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Envio inválido.'},400);
  if(body.website)return json({error:'Não foi possível enviar.'},400);
  const now=Date.now(),key='community:'+await digest(request.headers.get('CF-Connecting-IP')||'unknown');
  await env.DB.prepare('INSERT INTO auth_attempts (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at < ? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at < ? THEN excluded.reset_at ELSE reset_at END').bind(key,now+3600000,now,now).run();
  const attempts=await env.DB.prepare('SELECT count FROM auth_attempts WHERE key = ?').bind(key).first();
  if(attempts.count>5)return json({error:'Limite de 5 envios por hora. Aguarde para enviar outra build.'},429);
  const queued=await env.DB.prepare("SELECT COUNT(*) AS total FROM build_submissions WHERE status = 'pending'").first();if(queued.total>=1000)return json({error:'A fila está cheia. Tente novamente mais tarde.'},429);
  const data=await catalog(env);let build;try{build=validateCommunityBuild(body.build,data)}catch(e){return json({error:e.message},400)}
  const author=body.author===undefined?'':body.author;if(typeof author!=='string'||author.length>60)return json({error:'Use um apelido de até 60 caracteres.'},400);
  if(body.imageData)return json({error:'Imagens são adicionadas apenas pelo ADM.'},400);
  build.description='';build.gear='';delete build.secondaryRoles;delete build.researchSources;
  const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO build_submissions (id,author,value,status,created_at) VALUES (?,?,?,?,?)').bind(id,author.trim()||'Comunidade',JSON.stringify(build),'pending',now).run();
  return json({ok:true,id,message:'Build enviada! Ela ficará aguardando aprovação do ADM.'},201);
 }
 if(!admin)return json({error:'Acesso restrito aos administradores.'},403);
 if(path==='/api/submissions'&&request.method==='GET'){
  const rows=await env.DB.prepare("SELECT id,author,value,status,created_at,reviewed_at,build_id FROM build_submissions ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END,created_at DESC LIMIT 100").all();
  return json({submissions:rows.results.map(r=>({...r,build:JSON.parse(r.value),value:undefined}))});
 }
 const match=path.match(/^\/api\/submissions\/([a-f0-9-]{36})\/review$/);if(!match||request.method!=='POST')return json({error:'Rota não encontrada.'},404);
 const text=await request.text();if(text.length>4096)return json({error:'Pedido inválido.'},400);let body;try{body=JSON.parse(text)}catch{return json({error:'Pedido inválido.'},400)}
 if(!['approve','reject'].includes(body.action))return json({error:'Selecione aprovar ou recusar.'},400);
 const row=await env.DB.prepare('SELECT * FROM build_submissions WHERE id = ?').bind(match[1]).first();if(!row)return json({error:'Envio não encontrado.'},404);if(row.status!=='pending')return json({error:'Este envio já foi analisado. Atualize a lista.'},409);
 if(body.action==='reject'){const result=await env.DB.prepare("UPDATE build_submissions SET status = 'rejected', reviewed_at = ?, reviewed_by = ? WHERE id = ? AND status = 'pending'").bind(Date.now(),admin,row.id).run();return result.meta.changes?json({ok:true}):json({error:'Este envio já foi analisado.'},409)}
 const data=await catalog(env);if(data.builds.length>=300)return json({error:'O catálogo atingiu o limite de 300 builds.'},400);
 const stored=JSON.parse(row.value);let build;try{build=validateCommunityBuild(stored,data)}catch(e){return json({error:e.message},400)}
 build={...build,id:'community-'+row.id,image:'',primary:body.primary===true};
 const next=[...data.builds.map(b=>build.primary&&b.ultraId===build.ultraId&&b.role===build.role?{...b,primary:false}:b),build];
 const results=await env.DB.batch([
  env.DB.prepare("UPDATE site_catalog SET value = ?, version = version + 1 WHERE id = ? AND version = ? AND EXISTS (SELECT 1 FROM build_submissions WHERE id = ? AND status = 'pending')").bind(catalogPayload(data,{builds:next}),'catalog',data.version,row.id),
  env.DB.prepare("UPDATE build_submissions SET status = 'approved', reviewed_at = ?, reviewed_by = ?, build_id = ? WHERE id = ? AND status = 'pending' AND EXISTS (SELECT 1 FROM site_catalog WHERE id = ? AND version = ? AND instr(value,?) > 0)").bind(Date.now(),admin,build.id,row.id,'catalog',data.version+1,build.id)
 ]);
 if(!results[0].meta.changes||!results[1].meta.changes)return json({error:'Outra edição foi salva. Atualize e tente novamente.'},409);
 return json({ok:true,build,builds:next,ultras:data.ultras,version:data.version+1});
}
