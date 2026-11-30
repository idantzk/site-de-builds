import fs from 'node:fs';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
const db=new DatabaseSync(':memory:');
for(const file of ['0000_site_catalog.sql','0001_admin_login.sql']) db.exec(fs.readFileSync('drizzle/'+file,'utf8'));
const DB={
  prepare(sql){
    let args=[];
    return {
      bind(...values){args=values;return this;},
      async first(){return db.prepare(sql).get(...args)||null;},
      async run(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}};}
    };
  },
  async batch(statements){
    db.exec('BEGIN');
    try { const result=[];for(const statement of statements) result.push(await statement.run());db.exec('COMMIT');return result; }
    catch(error){db.exec('ROLLBACK');throw error;}
  }
};
const env={DB};
const source=fs.readFileSync('worker/index.js','utf8');
const module=await import('data:text/javascript;base64,'+Buffer.from('const ASSETS={"/recover.html":{type:"text/html",data:"T0s="}};\n'+source+'\nexport {passwordHash,digest};').toString('base64'));
const worker=module.default,owner='danieljuca1183@gmail.com',oldPassword='test-old-password-only',newPassword='test-new-password-only',salt='test-salt';
db.prepare('INSERT INTO admin_accounts VALUES (?,?,?)').run(owner,await module.passwordHash(oldPassword,salt),salt);
db.prepare('INSERT INTO admin_accounts VALUES (?,?,?)').run('other@example.com','untouched-hash','untouched-salt');
const token='b'.repeat(64);
db.prepare('INSERT INTO admin_sessions VALUES (?,?,?)').run(await module.digest(token),owner,Date.now()+1000000);
const req=(path,method='GET',body,identity='',origin='https://site.test')=>new Request('https://site.test'+path,{
  method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-cricus_session='+token,'CF-Connecting-IP':'test-ip',...(identity?{'oai-authenticated-user-email':identity}:{})},...(body?{body:JSON.stringify(body)}:{})
});
let response=await worker.fetch(req('/recover.html'),env);
assert.equal(response.status,302);
assert(response.headers.get('Location').startsWith('/signin-with-chatgpt?'));
assert.equal((await worker.fetch(req('/recover.html','GET',null,'other@example.com'),env)).status,403);
assert.equal((await worker.fetch(req('/recover.html','GET',null,owner),env)).status,200);
assert.equal((await worker.fetch(req('/api/auth/reset-owner','POST',{password:newPassword,email:owner}),env)).status,403);
assert.equal((await worker.fetch(req('/api/auth/reset-owner','POST',{password:newPassword},'other@example.com'),env)).status,403);
assert.equal((await worker.fetch(req('/api/auth/reset-owner','POST',{password:newPassword},owner,'https://evil.test'),env)).status,403);
assert.equal((await worker.fetch(req('/api/auth/reset-owner','POST',{password:'short'},owner),env)).status,400);
response=await worker.fetch(req('/api/auth/reset-owner','POST',{password:newPassword,email:'other@example.com'},owner),env);
assert.equal(response.status,200);
assert(response.headers.get('Set-Cookie').includes('Max-Age=0'));
assert.equal(db.prepare('SELECT count(*) AS count FROM admin_sessions WHERE email=?').get(owner).count,0);
assert.equal(db.prepare('SELECT password_hash FROM admin_accounts WHERE email=?').get('other@example.com').password_hash,'untouched-hash');
let failed=await worker.fetch(req('/api/auth/login','POST',{email:owner,password:oldPassword}),env);
assert.equal(failed.status,401);
const knownError=await failed.json();
failed=await worker.fetch(req('/api/auth/login','POST',{email:'not-found@example.com',password:oldPassword}),env);
assert.equal(failed.status,401);
assert.deepEqual(await failed.json(),knownError);
assert.equal(knownError.error,'Gmail ou senha deve estar errado.');
response=await worker.fetch(req('/api/auth/login','POST',{email:owner,password:newPassword}),env);
assert.equal(response.status,200);
for(let i=0;i<8;i++) assert.equal((await worker.fetch(req('/api/auth/login','POST',{email:'rate@example.com',password:'bad'}),env)).status,401);
response=await worker.fetch(req('/api/auth/login','POST',{email:'rate@example.com',password:'bad'}),env);
assert.equal(response.status,429);
assert.equal(response.headers.get('Retry-After'),'900');
assert.equal(db.prepare('SELECT count(*) AS count FROM site_catalog').get().count,0);
console.log('OK: acesso do proprietário, CSRF, redefinição, revogação de sessões, erros genéricos e bloqueio de tentativas.');
