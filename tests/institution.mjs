import assert from 'node:assert/strict';
import {createLab,verifyAudit} from '../institution-lab/security.mjs';
let time=1000000000000;const key=Buffer.alloc(32,7);
const lab=createLab({now:()=>time,auditKey:key,verifyAssertion:async({assertion,challenge})=>({verified:assertion?.proof==='synthetic-test-proof',userVerified:assertion?.uv===true,subject:assertion?.subject,challenge:assertion?.wrong?'invalid':challenge})});
async function login(subject){const {challenge}=lab.begin();return lab.authenticate({challenge,assertion:{proof:'synthetic-test-proof',uv:true,subject}})}
function req(s,action,id,patch){return lab.access({session:s.session,csrf:s.csrf,action,id,patch})}
assert.throws(()=>createLab());
let a=await login('teacher-a'),b=await login('teacher-b'),co=await login('coordinator'),aud=await login('security-auditor');
assert.ok(a.ok&&b.ok&&co.ok&&aud.ok);
assert.deepEqual(req(a,'list').items.map(x=>x.id),['visit-a']);assert.deepEqual(req(b,'list').items.map(x=>x.id),['visit-b']);
assert.equal(req(a,'read','visit-b').status,404);assert.equal(req(a,'read','unknown').status,404);
assert.equal(req(a,'update','visit-b',{status:'complete',version:1}).ok,false);
assert.equal(req(co,'list').items.length,2);assert.equal(req(co,'update','visit-a',{status:'complete',version:1}).ok,false);
assert.equal(req(aud,'read','visit-a').ok,false);assert.equal(req(a,'audit').ok,false);
assert.equal(lab.access({session:a.session,csrf:b.csrf,action:'read',id:'visit-a'}).ok,false);
assert.equal(lab.access({session:a.session,csrf:a.csrf,actor:'coordinator',role:'coordinator',action:'read',id:'visit-b'}).ok,false);
assert.equal(req(a,'update','visit-a',{status:'complete',version:1,class:'CAP-B'}).ok,false);
assert.equal(req(a,'update','visit-a',{status:'complete',version:1}).record.version,2);
assert.equal(req(a,'update','visit-a',{status:'draft',version:1}).status,409);
const c=lab.begin();const assertion={proof:'synthetic-test-proof',uv:true,subject:'teacher-a'};
assert.equal((await lab.authenticate({...c,assertion:{...assertion,wrong:true}})).ok,false);
assert.equal((await lab.authenticate({...c,assertion})).ok,false);
let c2=lab.begin();assert.equal((await lab.authenticate({...c2,assertion:{...assertion,uv:false}})).ok,false);
c2=lab.begin();assert.equal((await lab.authenticate({...c2,assertion:{...assertion,proof:'bad'}})).ok,false);
c2=lab.begin();time+=120000;assert.equal((await lab.authenticate({...c2,assertion})).ok,false);
assert.equal(req(b,'logout').ok,true);assert.equal(req(b,'list').ok,false);
lab.revoke('teacher-a');assert.equal(req(a,'list').ok,false);assert.equal((await login('teacher-a')).ok,false);
const snapshot=req(aud,'audit');assert.ok(snapshot.ok&&verifyAudit(snapshot.entries,snapshot.head,key));
const altered=snapshot.entries.map(x=>({...x}));altered[0].actor='teacher-b';assert.equal(verifyAudit(altered,snapshot.head,key),false);
assert.equal(verifyAudit(snapshot.entries.slice(0,-1),snapshot.head,key),false);
const serialized=JSON.stringify(snapshot.entries);for(const secret of [a.session,a.csrf,assertion.proof])assert.ok(!serialized.includes(secret));
time+=300000;assert.equal(req(co,'list').ok,false);
let fresh=await login('teacher-b');for(let i=0;i<11;i++){time+=299000;assert.equal(req(fresh,'list').ok,true)}time+=299000;assert.equal(req(fresh,'list').ok,true);time+=12000;assert.equal(req(fresh,'list').ok,false);
const saturated=createLab({maxAudit:1,verifyAssertion:async({challenge})=>({verified:true,userVerified:true,challenge,subject:'teacher-b'})});const sc=saturated.begin(),ss=await saturated.authenticate({...sc,assertion:{}});assert.throws(()=>saturated.access({...ss,action:'list'}));
console.log('PASS institutional lab: scoped access, deny by default, forged roles, CSRF, challenge expiry and replay, UV, revocation, session expiry, concurrent version checks, audit integrity and fail closed');

let finish;const concurrent=createLab({verifyAssertion:({challenge})=>new Promise(r=>finish=()=>r({verified:true,userVerified:true,challenge,subject:'teacher-a'}))});const challenge=concurrent.begin();const pending=concurrent.authenticate({...challenge,assertion:{}});assert.equal((await concurrent.authenticate({...challenge,assertion:{}})).ok,false);finish();assert.ok((await pending).ok);console.log('PASS challenge concurrent à usage unique et expiration absolue indépendante de l’inactivité');
