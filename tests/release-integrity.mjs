import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const manifest=JSON.parse(readFileSync(new URL('../release/demo-manifest.json',import.meta.url),'utf8'));
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const safePath=p=>typeof p==='string'&&/^[a-zA-Z0-9._/-]+$/.test(p)&&!p.split('/').includes('..')&&!p.startsWith('/');
assert.equal(manifest.format,1);
const expected=['index.html','mansart.js','pdf.js','app.js','classes.js','organisation.js','journey.js','interface.js','vault/index.html','vault/vault-core.js','vault/vault-ui.js','vault/vault.css'];assert.deepEqual(manifest.files.map(f=>f.source).sort(),expected.sort());assert.equal(new Set(manifest.files.map(f=>f.public)).size,expected.length);
const published=process.argv.includes('--published');
for(const f of manifest.files){
 assert.ok(safePath(f.source)&&safePath(f.public)&&f.public.startsWith('preview/'));
 const bytes=readFileSync(new URL('../'+f.source,import.meta.url));assert.equal(gitBlob(bytes),f.sourceBlob,'Source changed: '+f.source);
 if(!f.transform)assert.equal(f.sourceBlob,f.publicBlob);
 if(published){const actual=execFileSync('git',['show','FETCH_HEAD:'+f.public],{maxBuffer:10*1024*1024});assert.equal(gitBlob(actual),f.publicBlob,'Published blob changed: '+f.public);console.log('PUBLIC SHA256 '+sha256(actual)+' '+f.public)}
 console.log('SOURCE SHA256 '+sha256(bytes)+' '+f.source);
}
console.log('PASS release manifest '+manifest.files.length+' entries');
