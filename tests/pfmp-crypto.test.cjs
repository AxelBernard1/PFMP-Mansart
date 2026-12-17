/* Cryptographic regression tests: actual Node WebCrypto, synthetic payload only. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=html.match(/<script src="\.\/(v\d+-organisation\.js)"><\/script>/)?.[1];
assert.ok(active);
const source=fs.readFileSync(path.join(root,active),'utf8'),start=source.indexOf('function backupCrypto()'),end=source.indexOf('\n(function organisationUI',start);
assert.ok(start>=0&&end>start,'crypto module');
const factory=vm.runInNewContext(source.slice(start,end)+';backupCrypto',{crypto:webcrypto,TextEncoder,TextDecoder,atob,btoa});
const C=factory(),password='Fictif-test-1234',payload={format:'mansart-2',state:{student:'ÉLÈVE FICTIF 02',comment:'Observation fictive — été',completed:false}};
let n=0;function check(v,label){assert.ok(v,label);n++}
async function reject(fn,re,label){await assert.rejects(fn,re,label);n++}
(async()=>{
 const a=await C.encrypt(payload,password),b=await C.encrypt(payload,password);
 check(a.format==='mansart-encrypted-1','format');
 check(a.kdf==='PBKDF2-SHA256'&&a.iterations===600000,'KDF');
 check(a.cipher==='AES-256-GCM','cipher');
 check(Buffer.from(a.salt,'base64').length===16,'salt length');
 check(Buffer.from(a.iv,'base64').length===12,'IV length');
 check(a.salt!==b.salt&&a.iv!==b.iv,'fresh randomness');
 check(a.ciphertext!==b.ciphertext,'different encrypted output');
 check(!JSON.stringify(a).includes(payload.state.student)&&!JSON.stringify(a).includes(password),'no plaintext or password in envelope');
 check(JSON.stringify(await C.decrypt(a,password))===JSON.stringify(payload),'round trip including accents');
 check(JSON.stringify(await C.decrypt(b,password))===JSON.stringify(payload),'second round trip');
 await reject(()=>C.decrypt(a,'Incorrect-test-1234'),/incorrect ou fichier altéré/,'wrong password');
 const bytes=Buffer.from(a.ciphertext,'base64');bytes[0]^=1;
 await reject(()=>C.decrypt({...a,ciphertext:bytes.toString('base64')},password),/incorrect ou fichier altéré/,'tampered ciphertext');
 const iv=Buffer.from(a.iv,'base64');iv[0]^=1;
 await reject(()=>C.decrypt({...a,iv:iv.toString('base64')},password),/incorrect ou fichier altéré/,'tampered IV');
 const salt=Buffer.from(a.salt,'base64');salt[0]^=1;
 await reject(()=>C.decrypt({...a,salt:salt.toString('base64')},password),/incorrect ou fichier altéré/,'tampered salt');
 await reject(()=>C.decrypt({...a,iterations:1},password),/non reconnu/,'weak KDF parameters');
 await reject(()=>C.decrypt({...a,cipher:'AES-CBC'},password),/non reconnu/,'unsupported cipher');
 await reject(()=>C.decrypt({...a,format:'unknown'},password),/non reconnu/,'unsupported version');
 await reject(()=>C.decrypt({...a,iv:'AAAA'},password),/invalide/,'short IV');
 await reject(()=>C.decrypt({...a,ciphertext:'%%%%'},password),/invalide/,'invalid base64');
 await reject(()=>C.encrypt(payload,'short'),/12 à 256/,'short password rejected');
 await reject(()=>C.encrypt(payload,'x'.repeat(257)),/12 à 256/,'long password rejected');
 console.log(n+' cryptographic checks passed using Node WebCrypto (not a security audit).');
})().catch(err=>{console.error(err);process.exitCode=1});
