import fs from 'node:fs';
import path from 'node:path';
const output=path.resolve('site');
if(path.dirname(output)!==process.cwd())throw Error('Unsafe build output');
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});
fs.cpSync('public',output,{recursive:true,filter:p=>!['admin.html','recover.html','class-assets'].includes(path.basename(p))});
const assets={};
for(const file of ['admin.html','recover.html'])assets['/'+file]={type:'text/html; charset=utf-8',data:fs.readFileSync('public/'+file).toString('base64')};
for(const file of fs.readdirSync('public/prepared-classes')){
  if(!file.endsWith('.png'))continue;
  assets['/prepared-classes/'+file]={type:'image/png',data:fs.readFileSync('public/prepared-classes/'+file).toString('base64')};
}
const classData=fs.readFileSync('public/classes-catalog.json','utf8');
const source=fs.readFileSync('worker/index.js','utf8');
// One-time content imports belong to the old deployment. Keep the exact migrated catalogue.
const start=source.slice(0,source.indexOf('const seed='));
const json="const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});\n";
const catalog=`function catalogPayload(data,changes={}){const {version,...content}=data;return JSON.stringify({...content,...changes})}
async function catalog(env){const row=await env.DB.prepare('SELECT value, version FROM site_catalog WHERE id = ?').bind('catalog').first();if(!row)throw Error('migration_required');return {...JSON.parse(row.value),version:row.version};}
`;
let routes=source.slice(source.indexOf('function identity(request)'));
routes=routes.replace("function identity(request){return (request.headers.get('oai-authenticated-user-email')||'').toLowerCase()}","function identity(request){return verifiedOwnerRecovery(request,process.env.OWNER_RECOVERY_TOKEN_HASH)?OWNER:''}");
const guardStart=routes.indexOf("if(resolved==='/recover.html'&&identity(request)!==OWNER)");
const guardEnd=routes.indexOf('\nconst asset=ASSETS[resolved]',guardStart);
routes=routes.slice(0,guardStart)+`if(resolved==='/recover.html')return new Response(Uint8Array.from(atob(ASSETS['/recover.html'].data),c=>c.charCodeAt(0)),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});`+routes.slice(guardEnd);
fs.mkdirSync('generated',{recursive:true});
fs.writeFileSync('generated/worker.mjs',"import {verifiedOwnerRecovery} from '../server/security.mjs';\nconst CLASS_DATA="+classData+';\nconst ASSETS='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/class-library.js','utf8')+';\n'+fs.readFileSync('worker/community.js','utf8')+';\n'+start+json+catalog+routes);
console.log('Vercel build prepared: static assets, protected admin routes and portable API.');
