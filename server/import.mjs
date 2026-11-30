import {verifiedOwnerRecovery} from './security.mjs';

export async function initialImport(request,env){
  if(request.method!=='POST'||!verifiedOwnerRecovery(request,process.env.OWNER_RECOVERY_TOKEN_HASH))return Response.json({error:'Acesso restrito.'},{status:403});
  if(request.headers.get('Origin')!==new URL(request.url).origin)return Response.json({error:'Origem inválida.'},{status:403});
  const file=await env.BUCKET.get('migration/initial.json');
  if(!file)return Response.json({error:'Exportação não disponível.'},{status:409});
  const text=await new Response(file.body).text();if(text.length>3000000)throw Error('migration_size');
  const {catalog,accounts,submissions}=JSON.parse(text);
  if(!Array.isArray(catalog?.builds)||!Array.isArray(catalog?.ultras)||!Array.isArray(accounts)||!Array.isArray(submissions)||!accounts.length)throw Error('migration_data');
  await env.DB.exec(`CREATE TABLE IF NOT EXISTS site_catalog(id TEXT PRIMARY KEY NOT NULL,value TEXT NOT NULL,version INTEGER DEFAULT 1 NOT NULL);
CREATE TABLE IF NOT EXISTS admin_accounts(email TEXT PRIMARY KEY NOT NULL,password_hash TEXT NOT NULL,salt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions(token_hash TEXT PRIMARY KEY NOT NULL,email TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS auth_attempts(key TEXT PRIMARY KEY NOT NULL,count INTEGER DEFAULT 0 NOT NULL,reset_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS build_submissions(id TEXT PRIMARY KEY NOT NULL,author TEXT NOT NULL,value TEXT NOT NULL,status TEXT DEFAULT 'pending' NOT NULL,created_at INTEGER NOT NULL,reviewed_at INTEGER,reviewed_by TEXT,build_id TEXT);
CREATE INDEX IF NOT EXISTS build_submissions_status_created ON build_submissions(status,created_at);`);
  if(await env.DB.prepare('SELECT id FROM site_catalog WHERE id=?').bind('catalog').first())return Response.json({error:'Catálogo já importado.'},{status:409});
  const {version,...content}=catalog;
  const statements=[env.DB.prepare('INSERT INTO site_catalog(id,value,version) VALUES(?,?,?)').bind('catalog',JSON.stringify({...content,admins:[]}),version)];
  for(const a of accounts){if(!/^[a-f0-9]{64}$/.test(a.password_hash)||typeof a.salt!=='string')throw Error('migration_account');statements.push(env.DB.prepare('INSERT INTO admin_accounts(email,password_hash,salt) VALUES(?,?,?)').bind(a.email,a.password_hash,a.salt));}
  for(const s of submissions)statements.push(env.DB.prepare('INSERT INTO build_submissions(id,author,value,status,created_at,reviewed_at,reviewed_by,build_id) VALUES(?,?,?,?,?,?,?,?)').bind(s.id,s.author,s.value,s.status,s.created_at,s.reviewed_at??null,s.reviewed_by??null,s.build_id??null));
  await env.DB.batch(statements);
  return Response.json({ok:true,builds:content.builds.length,ultras:content.ultras.length,accounts:accounts.length,submissions:submissions.length,version},{headers:{'Cache-Control':'no-store'}});
}
