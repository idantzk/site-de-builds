import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createHash,pbkdf2Sync} from 'node:crypto';
import {d1Adapter,blobAdapter} from '../server/storage.mjs';
import {platformRequest,verifiedOwnerRecovery} from '../server/security.mjs';
import worker from '../generated/worker.mjs';
import {initialImport} from '../server/import.mjs';

function sqliteClient(){
  const db=new DatabaseSync(':memory:');
  db.exec(fs.readFileSync('server/schema.sql','utf8'));
  const execute=async({sql,args=[]})=>{
    const s=db.prepare(sql);
    if(/^\s*SELECT/i.test(sql))return {rows:s.all(...args),rowsAffected:0};
    const r=s.run(...args);return {rows:[],rowsAffected:Number(r.changes)};
  };
  return {db,execute,async executeMultiple(sql){db.exec(sql);},async batch(statements){db.exec('BEGIN IMMEDIATE');try{const results=[];for(const s of statements)results.push(await execute(s));db.exec('COMMIT');return results;}catch(error){db.exec('ROLLBACK');throw error;}}};
}
const origin='https://dantzk.example';
test('Vercel request strips forged platform identity and maps rewrites safely',()=>{
  const r=platformRequest(new Request(origin+'/api?__route=/api/builds&q=abc',{headers:{'oai-authenticated-user-email':'danieljuca1183@gmail.com','CF-Connecting-IP':'forged','x-vercel-forwarded-for':'203.0.113.1'}}));
  assert.equal(new URL(r.url).pathname,'/api/builds');assert.equal(new URL(r.url).searchParams.get('q'),'abc');
  assert.equal(r.headers.get('oai-authenticated-user-email'),null);assert.equal(r.headers.get('cf-connecting-ip'),'203.0.113.1');
  assert.throws(()=>platformRequest(new Request(origin+'/api?__route=//attacker.example')));
});
test('D1 compatibility preserves atomic batches and affected-row checks',async()=>{
  const client=sqliteClient(),db=d1Adapter(client);
  await db.prepare('INSERT INTO auth_attempts VALUES(?,?,?)').bind('a',1,10).run();
  await assert.rejects(db.batch([db.prepare('UPDATE auth_attempts SET count=2 WHERE key=?').bind('a'),db.prepare('INSERT INTO auth_attempts VALUES(?,?,?)').bind('a',2,10)]));
  assert.equal((await db.prepare('SELECT count FROM auth_attempts WHERE key=?').bind('a').first()).count,1);
  assert.equal((await db.prepare('UPDATE auth_attempts SET count=2 WHERE key=?').bind('missing').run()).meta.changes,0);
  client.db.close();
});
test('private Blob adapter forwards type and requests fresh content',async()=>{
  let getOptions,putOptions;
  const storage=blobAdapter({async get(key,options){getOptions=options;assert.equal(key,'dantzk/test');return {statusCode:200,stream:new Blob(['image']).stream(),blob:{contentType:'image/png'}};},async put(key,data,options){putOptions=options;}},'test-only-token');
  const item=await storage.get('test');assert.equal(await new Response(item.body).text(),'image');assert.equal(item.httpMetadata.contentType,'image/png');assert.equal(getOptions.useCache,false);
  await storage.put('test',new Uint8Array([1]),{httpMetadata:{contentType:'image/png'}});assert.equal(putOptions.access,'private');assert.equal(putOptions.addRandomSuffix,false);
});
test('migrated API: catalogue, protected ADM, login, save, conflict, and rate limits',async()=>{
  const client=sqliteClient(),DB=d1Adapter(client),objects=new Map();
  const BUCKET={async get(key){return objects.get(key)||null;},async put(key,data,options){objects.set(key,{body:data,httpMetadata:options.httpMetadata});}};
  const env={DB,BUCKET};
  const snapshot=JSON.parse(fs.readFileSync('.migration-private/catalog.json','utf8'));
  const {version,...content}=snapshot;
  await DB.prepare('INSERT INTO site_catalog VALUES(?,?,?)').bind('catalog',JSON.stringify({...content,admins:[]}),version).run();
  const password='test-password-12345',salt='only-test-salt';
  await DB.prepare('INSERT INTO admin_accounts VALUES(?,?,?)').bind('danieljuca1183@gmail.com',pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex'),salt).run();
  async function request(path,options={}){return worker.fetch(platformRequest(new Request(origin+path,options)),env);}
  let response=await request('/api?__route=/api/builds');let current=await response.json();
  assert.equal(current.builds.length,snapshot.builds.length);assert.equal(current.ultras.length,snapshot.ultras.length);
  response=await request('/admin.html',{headers:{'oai-authenticated-user-email':'danieljuca1183@gmail.com'}});assert.equal(response.status,302);
  response=await request('/api/builds',{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({version,builds:[]})});assert.equal(response.status,403);
  response=await request('/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:'danieljuca1183@gmail.com',password})});assert.equal(response.status,200);
  const cookie=response.headers.get('set-cookie').split(';')[0];assert.match(response.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/);
  response=await request('/admin.html',{headers:{Cookie:cookie}});assert.equal(response.status,200);
  const headers={Origin:origin,'Content-Type':'application/json',Cookie:cookie};
  const builds=structuredClone(current.builds);builds[0].combo+='\nMigration integration test';
  response=await request('/api/builds',{method:'PUT',headers,body:JSON.stringify({version,builds})});assert.equal(response.status,200);
  response=await request('/api/builds');current=await response.json();assert.equal(current.version,version+1);assert.match(current.builds[0].combo,/Migration integration test/);
  response=await request('/api/builds',{method:'PUT',headers,body:JSON.stringify({version,builds})});assert.equal(response.status,409);
  const submission={...current.builds[0],name:'Migration community test',combo:'2 3 4 5',primary:false,consumables:current.builds[0].consumables||[]};
  response=await request('/api/submissions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({author:'Test',build:submission})});
  assert.equal(response.status,201);const sent=await response.json();
  response=await request('/api/submissions');assert.equal(response.status,403);
  response=await request('/api/submissions/'+sent.id+'/review',{method:'POST',headers,body:JSON.stringify({action:'approve',primary:true})});assert.equal(response.status,200);
  const approved=await response.json();assert.equal(approved.build.primary,true);assert.equal(approved.builds.length,snapshot.builds.length+1);
  response=await request('/api/submissions/'+sent.id+'/review',{method:'POST',headers,body:JSON.stringify({action:'approve'})});assert.equal(response.status,409);
  const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0,1]);
  response=await request('/api/upload',{method:'POST',headers:{...headers,'Content-Type':'image/png'},body:png});assert.equal(response.status,200);
  const uploaded=await response.json();response=await request(uploaded.image);assert.equal(response.status,200);assert.equal(response.headers.get('Content-Type'),'image/png');assert.deepEqual(new Uint8Array(await response.arrayBuffer()),png);
  response=await request('/api/upload',{method:'POST',headers:{...headers,Origin:'https://attacker.example','Content-Type':'image/png'},body:new Uint8Array([1])});assert.equal(response.status,403);
  for(let i=0;i<9;i++)response=await request('/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:'not-an-admin@example.com',password:'bad'})});
  assert.equal(response.status,429);
  assert.equal(fs.existsSync('site/admin.html'),false);assert.equal(fs.existsSync('site/recover.html'),false);
  client.db.close();
});
test('owner recovery requires the secret token, never an identity header',()=>{
  const token='a'.repeat(64),hash=createHash('sha256').update(token).digest('hex');
  assert.equal(verifiedOwnerRecovery(new Request(origin,{headers:{'oai-authenticated-user-email':'danieljuca1183@gmail.com'}}),hash),false);
  assert.equal(verifiedOwnerRecovery(new Request(origin,{headers:{'x-owner-recovery-token':token}}),hash),true);
  assert.equal(verifiedOwnerRecovery(new Request(origin,{headers:{'x-owner-recovery-token':'b'.repeat(64)}}),hash),false);
});
test('initial import is private, atomic and refuses to overwrite a populated catalogue',async()=>{
  const client=sqliteClient(),DB=d1Adapter(client),token='d'.repeat(64);
  const old=process.env.OWNER_RECOVERY_TOKEN_HASH;process.env.OWNER_RECOVERY_TOKEN_HASH=createHash('sha256').update(token).digest('hex');
  try{
    const payload={catalog:JSON.parse(fs.readFileSync('.migration-private/catalog.json','utf8')),accounts:JSON.parse(fs.readFileSync('.migration-private/accounts.json','utf8')),submissions:JSON.parse(fs.readFileSync('.migration-private/submissions.json','utf8'))};
    const env={DB,BUCKET:{async get(){return {body:JSON.stringify(payload)}}}};
    assert.equal((await initialImport(new Request(origin+'/api/migration/import',{method:'POST'}),env)).status,403);
    const make=()=>new Request(origin+'/api/migration/import',{method:'POST',headers:{Origin:origin,'x-owner-recovery-token':token}});
    let result=await initialImport(make(),env);assert.equal(result.status,200);const saved=await result.json();assert.equal(saved.builds,payload.catalog.builds.length);assert.equal(saved.ultras,payload.catalog.ultras.length);
    result=await initialImport(make(),env);assert.equal(result.status,409);
    assert.equal((await DB.prepare('SELECT COUNT(*) AS count FROM admin_sessions').first()).count,0);
  }finally{if(old===undefined)delete process.env.OWNER_RECOVERY_TOKEN_HASH;else process.env.OWNER_RECOVERY_TOKEN_HASH=old;client.db.close();}
});
