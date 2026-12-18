import { createHash, randomInt } from 'node:crypto';
import { get, put } from '@vercel/blob';
import * as push from 'web-push';

const storage = keep => ({access:'private',addRandomSuffix:false,...(keep?{}:{ttlDays:30})});
const hash = key => createHash('sha256').update(key).digest('hex');
const valid = key => typeof key==='string' && /^[0-9a-f]{64}$/.test(key);
function validPush(sub){
  try {
    const u=new URL(sub.endpoint);
    return u.protocol==='https:' && !u.port && !u.username && !u.password &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname) &&
      /^[\w-]{87}$/.test(sub.keys.p256dh) && /^[\w-]{22}$/.test(sub.keys.auth);
  } catch {return false}
}
async function notify(sub,event){
  if(!sub)return;
  try{
    await push.sendNotification(sub,JSON.stringify({event}),{
      TTL:86400,timeout:4500,
      vapidDetails:{subject:'https://prabinkandel.github.io/wishfully/',publicKey:process.env.VAPID_PUBLIC.trim(),privateKey:process.env.VAPID_PRIVATE.trim()}
    });
  }catch{console.warn('Push unavailable; update saved to inbox')}
}
export default async function handler(req,res){
  const origin=req.headers.origin;
  if(!['https://prabinkandel.github.io','http://127.0.0.1:8127','http://localhost:8127'].includes(origin))return res.status(403).end();
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Cache-Control','no-store');
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return res.status(400).end();
  const {action,key,id,count,reply,sub}=req.body||{};
  if(!valid(id)||JSON.stringify(req.body).length>(action==='create'?8192:4096))return res.status(400).end();
  if(['create','read','subscribe'].includes(action)&&(!valid(key)||hash(key)!==id))return res.status(403).end();
  const path='inbox/'+id+'.json';
  try{
    if(action==='unwrap'){
      const letter=await get('letters/'+id+'.txt',{access:'private',useCache:false});
      if(!letter)return res.status(404).end();
      return res.json({sealed:await new Response(letter.stream).text()});
    }
    if(action==='create'){
      const keep=req.body.keep===true;
      if(!Number.isInteger(count)||count<2||count>8)return res.status(400).end();
      const {locator,sealed}=req.body;
      if(locator!==undefined){
        if(!valid(locator)||typeof sealed!=='string'||!/^[-_a-zA-Z0-9]{38,7600}$/.test(sealed))return res.status(400).end();
        await put('letters/'+locator+'.txt',sealed,storage(keep));
      }
      await put(path,JSON.stringify({count,keep}),storage(keep));
      return res.json({ok:true,keep});
    }
    for(let attempt=0;attempt<3;attempt++){
      const item=await get(path,{access:'private',useCache:false});
      if(!item)return res.status(404).end();
      const state=await new Response(item.stream).json();
      const {opened,winner,answered}=state;
      if(action==='read')return res.json({opened,winner,wonAt:state.wonAt,answered,reply:state.reply,subscribed:!!state.sub});
      if(action==='subscribe'){
        if(!validPush(sub))return res.status(400).end();
        state.sub={endpoint:sub.endpoint,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}};
        state.giftAlerts=req.body.giftAlerts===true;
      }else if(action==='open'){
        if(opened)return res.json({ok:true,winner,answered});
        state.opened=Date.now();
      }else if(action==='spin'){
        if(winner!==undefined)return res.json({winner});
        state.winner=randomInt(state.count);
        state.wonAt=Date.now();
      }else if(action==='reply'){
        if(typeof reply!=='string'||!/^[-_a-zA-Z0-9]{38,1800}$/.test(reply))return res.status(400).end();
        if(answered)return res.status(state.reply===reply?200:409).json({ok:state.reply===reply});
        state.answered=Date.now();
        state.reply=reply;
      }else return res.status(400).end();
      try{
        await put(path,JSON.stringify(state),{...storage(state.keep),allowOverwrite:true,ifMatch:item.blob.etag});
      }catch(error){if(attempt<2)continue;throw error}
      if(action==='open'||action==='reply'||(action==='spin'&&state.giftAlerts))await notify(state.sub,action);
      return res.json({ok:true,winner:state.winner,answered:state.answered});
    }
  }catch(error){console.error(error.name);return res.status(503).json({ok:false})}
}
