import fs from 'node:fs';
import {createHash} from 'node:crypto';
const base=process.argv[2];if(!base||!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(base))throw Error('Use o endereço HTTPS da implantação Vercel.');
const token=fs.readFileSync('.migration-private/owner-recovery-token.txt','utf8').trim();
const response=await fetch(base+'/api/migration/import',{method:'POST',headers:{Origin:base,'x-owner-recovery-token':token}});
const result=await response.json();if(!response.ok)throw Error('Importação: '+response.status+' '+JSON.stringify(result));
console.log('Importação:',JSON.stringify(result));
const saved=await (await fetch(base+'/api/builds')).json();const original=JSON.parse(fs.readFileSync('.migration-private/catalog.json','utf8'));
if(JSON.stringify(saved.builds)!==JSON.stringify(original.builds)||JSON.stringify(saved.ultras)!==JSON.stringify(original.ultras))throw Error('A cópia publicada difere da exportação.');
let checked=0;for(const item of JSON.parse(fs.readFileSync('.migration-private/media.json','utf8'))){const r=await fetch(base+'/media/'+item.key);if(!r.ok)throw Error('Imagem indisponível '+item.key);const data=Buffer.from(await r.arrayBuffer()),source=fs.readFileSync('.migration-private/media/'+item.key);if(!data.equals(source))throw Error('Imagem divergente '+item.key);checked++;}
console.log(JSON.stringify({verified:true,builds:saved.builds.length,ultras:saved.ultras.length,images:checked,version:saved.version}));
