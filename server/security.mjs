import { createHash, timingSafeEqual } from 'node:crypto';

export function verifiedOwnerRecovery(request,expectedHash){
  const token=request.headers.get('x-owner-recovery-token')||'';
  if(!/^[a-f0-9]{64}$/.test(token)||!/^[a-f0-9]{64}$/.test(expectedHash||''))return false;
  const actual=createHash('sha256').update(token).digest();
  return timingSafeEqual(actual,Buffer.from(expectedHash,'hex'));
}

export function platformRequest(input){
  const url=new URL(input.url);
  const route=url.searchParams.get('__route');
  url.searchParams.delete('__route');
  if(route){if(!route.startsWith('/')||route.startsWith('//')||route.includes('\\'))throw Error('invalid_route');url.pathname=route;}
  const headers=new Headers(input.headers);
  for(const key of [...headers.keys()])if(key.startsWith('oai-')||key==='cf-connecting-ip')headers.delete(key);
  const ip=input.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||input.headers.get('x-real-ip')||'unknown';
  headers.set('cf-connecting-ip',ip);
  return new Request(url,{method:input.method,headers,...(!['GET','HEAD'].includes(input.method)?{body:input.body,duplex:'half'}:{})});
}
