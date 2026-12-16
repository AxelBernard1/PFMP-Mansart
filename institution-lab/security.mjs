import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
/* Laboratory only. No HTTP listener, no real identity or pupil data. */
const identities=Object.freeze({
 'teacher-a':Object.freeze({role:'teacher',classes:Object.freeze(['CAP-A'])}),
 'teacher-b':Object.freeze({role:'teacher',classes:Object.freeze(['CAP-B'])}),
 'coordinator':Object.freeze({role:'coordinator',classes:Object.freeze(['CAP-A','CAP-B'])}),
 'security-auditor':Object.freeze({role:'auditor',classes:Object.freeze([])})
});
const initial=()=>new Map([['visit-a',{id:'visit-a',class:'CAP-A',status:'draft',version:1}],['visit-b',{id:'visit-b',class:'CAP-B',status:'draft',version:1}]]);
const hash=s=>createHash('sha256').update(s).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
const safeToken=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const allowedStatus=new Set(['draft','complete']);
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export function createLab({verifyAssertion,now=()=>Date.now(),auditKey=randomBytes(32),maxAudit=10000}={}){
 if(typeof verifyAssertion!=='function')throw Error('Verified identity adapter required');
 const records=initial(),sessions=new Map(),challenges=new Map(),disabled=new Set(),log=[];let head='0'.repeat(64);
 const sessionIdle=300000,sessionAbsolute=3600000,challengeTTL=120000;
 function audit(actor,action,resource,result){
  if(log.length>=maxAudit)throw Error('Audit capacity exhausted');
  const event={seq:log.length+1,at:new Date(now()).toISOString(),actor,action,resource,result,previous:head};
  const mac=createHmac('sha256',auditKey).update(JSON.stringify(event)).digest('hex');log.push(Object.freeze({...event,mac}));head=mac;
 }
 function prune(){const t=now();for(const [k,v] of challenges)if(v.exp<=t)challenges.delete(k);for(const [k,v] of sessions)if(v.absolute<=t||v.idle<=t||disabled.has(v.actor))sessions.delete(k)}
 function reject(actor,action,resource='-'){audit(actor,action,resource,'denied');return {ok:false,status:404}}
 function begin(){prune();if(challenges.size>=100)throw Error('Challenge capacity exceeded');const challenge=token();challenges.set(hash(challenge),{exp:now()+challengeTTL});return {challenge,expiresIn:120}}
 async function authenticate({challenge,assertion}={}){
  prune();if(!safeToken(challenge))return reject('unknown','login');const key=hash(challenge),c=challenges.get(key);challenges.delete(key);
  if(!c||c.exp<=now())return reject('unknown','login');
  // Adapter is a trust boundary: production must verify signature, challenge, exact origin, RP ID, UV, credential and identity.
  let verified;try{verified=await verifyAssertion({assertion,challenge})}catch{return reject('unknown','login')}
  if(now()>=c.exp||!verified||verified.verified!==true||verified.userVerified!==true||verified.challenge!==challenge||typeof verified.subject!=='string'||!Object.hasOwn(identities,verified.subject)||disabled.has(verified.subject))return reject('unknown','login');
  prune();if(sessions.size>=100)throw Error('Session capacity exceeded');
  const secret=token(),csrf=token(),actor=verified.subject,t=now();audit(actor,'login','-','allowed');sessions.set(hash(secret),{actor,csrf:hash(csrf),idle:t+sessionIdle,absolute:t+sessionAbsolute});return {ok:true,session:secret,csrf}
 }
 function access({session,csrf,action,id,patch}={}){
  prune();const s=safeToken(session)?sessions.get(hash(session)):undefined;
  const knownAction=['list','read','update','logout','audit'].includes(action)?action:'unknown';
  if(!s)return reject('unknown',knownAction);
  const actor=s.actor,role=identities[actor],r=typeof id==='string'?records.get(id):undefined;
  const resource=r?r.id:'-';
  if(!safeToken(csrf)||!equal(hash(csrf),s.csrf))return reject(actor,knownAction,resource);
  if(action==='logout'){sessions.delete(hash(session));audit(actor,action,'-','allowed');return {ok:true}}
  const inScope=record=>role.classes.includes(record.class);
  if(action==='list'&&['teacher','coordinator'].includes(role.role)){const items=[...records.values()].filter(inScope).map(x=>({...x}));audit(actor,action,'-','allowed');s.idle=now()+sessionIdle;return {ok:true,items}}
  if(action==='read'&&r&&inScope(r)){audit(actor,action,resource,'allowed');s.idle=now()+sessionIdle;return {ok:true,record:{...r}}}
  if(action==='update'&&r&&role.role==='teacher'&&inScope(r)){
   if(!patch||Object.keys(patch).sort().join(',')!=='status,version'||!allowedStatus.has(patch.status)||!Number.isSafeInteger(patch.version))return reject(actor,action,resource);
   if(patch.version!==r.version){audit(actor,action,resource,'conflict');return {ok:false,status:409}}
   const next={...r,status:patch.status,version:r.version+1};audit(actor,action,resource,'allowed');records.set(r.id,next);s.idle=now()+sessionIdle;return {ok:true,record:{...next}}
  }
  if(action==='audit'&&role.role==='auditor'){audit(actor,action,'-','allowed');s.idle=now()+sessionIdle;return {ok:true,entries:log.map(x=>({...x})),head}}
  return reject(actor,knownAction,resource)
 }
 // Trusted administrative operation, not a user-facing endpoint.
 function revoke(actor){if(!Object.hasOwn(identities,actor))throw Error('Unknown synthetic identity');disabled.add(actor);for(const [k,v] of sessions)if(v.actor===actor)sessions.delete(k);audit(actor,'revoke','-','allowed')}
 return {begin,authenticate,access,revoke}
}
export function verifyAudit(entries,head,key){
 if(!Array.isArray(entries)||typeof head!=='string')return false;
 let previous='0'.repeat(64);
 try{for(let i=0;i<entries.length;i++){const {mac,...event}=entries[i];if(event.seq!==i+1||event.previous!==previous||!equal(mac,createHmac('sha256',key).update(JSON.stringify(event)).digest('hex')))return false;previous=mac}return equal(previous,head)}catch{return false}
}
