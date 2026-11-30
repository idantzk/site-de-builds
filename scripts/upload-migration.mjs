import fs from 'node:fs';
import {put,get} from '@vercel/blob';
const root='.migration-private',read=n=>JSON.parse(fs.readFileSync(root+'/'+n+'.json','utf8'));
const initial={catalog:read('catalog'),accounts:read('accounts'),submissions:read('submissions')};
const media=read('media').map(m=>({key:m.key,file:root+'/media/'+m.key,type:m.type}));
const cutouts=fs.readdirSync(root+'/cutouts').map(name=>({key:'class-cutouts/v6/'+name,file:root+'/cutouts/'+name,type:'image/png'}));
let count=0;
for(const item of [...media,...cutouts]){await put('dantzk/'+item.key,fs.readFileSync(item.file),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:item.type});count++;if(count%10===0)console.log(count+' imagens transferidas');}
await put('dantzk/migration/initial.json',JSON.stringify(initial),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json'});
console.log(JSON.stringify({uploaded:count,privateExportReady:true}));
