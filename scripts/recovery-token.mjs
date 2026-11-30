import {randomBytes,createHash} from 'node:crypto';
import fs from 'node:fs';
const token=randomBytes(32).toString('hex');
const hash=createHash('sha256').update(token).digest('hex');
fs.mkdirSync('.migration-private',{recursive:true});
fs.writeFileSync('.migration-private/owner-recovery-token.txt',token+'\n',{mode:0o600});
fs.writeFileSync('.migration-private/owner-recovery-hash.txt',hash+'\n',{mode:0o600});
console.log('Token e hash guardados em .migration-private. Configure OWNER_RECOVERY_TOKEN_HASH na Vercel usando o arquivo de hash. Guarde o token fora do site.');
