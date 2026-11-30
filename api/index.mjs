import { createClient } from '@libsql/client/web';
import * as blob from '@vercel/blob';
import worker from '../generated/worker.mjs';
import { d1Adapter,blobAdapter } from '../server/storage.mjs';
import { platformRequest } from '../server/security.mjs';

let environment;
export function runtimeEnvironment(){
  if(!environment){
    if(!process.env.TURSO_DATABASE_URL||!process.env.TURSO_AUTH_TOKEN||!process.env.BLOB_READ_WRITE_TOKEN)throw Error('migration_configuration_missing');
    environment={DB:d1Adapter(createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN})),BUCKET:blobAdapter(blob,process.env.BLOB_READ_WRITE_TOKEN)};
  }
  return environment;
}

export default {async fetch(input){
  try{const request=platformRequest(input);const env=runtimeEnvironment();return await worker.fetch(request,env);}
  catch(error){console.error('Vercel request failed:',error.code||error.name);return Response.json({error:'Serviço temporariamente indisponível.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}};
