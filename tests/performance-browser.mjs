import {createServer} from 'node:http';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
const names=['index.html','mansart.js','pdf.js','app.js','classes.js','organisation.js','journey.js','interface.js'];
const files=new Map(names.map(n=>['/'+n,readFileSync(new URL('../'+n,import.meta.url))]));
const harness="(async function measureRender(){\nconst q=id=>document.getElementById(id);\ntry{\n q('homeNew').click();q('quickLevel').value='cap';q('quickLevel').dispatchEvent(new Event('change'));q('quickClass').value='1C-MEN';q('quickClass').dispatchEvent(new Event('change'));q('quickStudent').value='Élève fictif performance';q('quickStudent').dispatchEvent(new Event('input'));q('quickForm').requestSubmit();\n if(q('visitView').hidden)throw Error('Création non effectuée');\n for(let n=0;n<10;n++){updateProgress();void document.documentElement.offsetHeight}\n const timings=[];\n for(let n=0;n<50;n++){const begin=performance.now();changeData('company','Entreprise fictive '+n);void document.documentElement.offsetHeight;timings.push(performance.now()-begin)}\n timings.sort((a,b)=>a-b);\n document.body.dataset.smokeResult='PASS';document.body.dataset.smokeChecks=JSON.stringify({samples:timings.length,medianMs:timings[24],p95Ms:timings[47],maxMs:timings[49],viewport:innerWidth+'x'+innerHeight});\n}catch(e){document.body.dataset.smokeResult='FAIL';document.body.dataset.smokeError=String(e.message).slice(0,200)}\n})();";
const server=createServer((req,res)=>{const path=new URL(req.url,'http://127.0.0.1').pathname;if(path==='/test-harness.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end(harness);return}const f=files.get(path);if(!f){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(path.endsWith('.html')?f.toString('utf8').replace('</body>','<script src="./test-harness.js"></script></body>'):f)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=mkdtempSync(join(tmpdir(),'pfmp-browser-test-'));
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let child,ws;
try{
 const url='http://127.0.0.1:'+server.address().port+'/index.html';
 child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--window-size='+(process.env.PFMP_TABLET==='1'?'1100,820':'390,844'),'--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,url],{stdio:['ignore','ignore','pipe']});
 let err='',failure=null;child.stderr.on('data',d=>{if(err.length<12000)err+=d});child.on('error',e=>failure=e);
 let target;
 for(let i=0;i<100&&!target;i++){if(failure)throw failure;try{const port=readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1000)})).json();target=pages.find(p=>p.type==='page'&&p.url===url)}catch{}if(!target)await pause(100)}
 if(!target)throw Error('CDP page unavailable');
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('CDP connection timeout')),5000);ws.addEventListener('open',()=>{clearTimeout(t);resolve()},{once:true});ws.addEventListener('error',()=>{clearTimeout(t);reject(Error('CDP connection failed'))},{once:true})});
 let seq=0;
 function evaluate(expression){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{ws.removeEventListener('message',onMessage);reject(Error('CDP evaluation timeout'))},3000);function onMessage(e){const data=JSON.parse(e.data);if(data.id!==id)return;clearTimeout(t);ws.removeEventListener('message',onMessage);if(data.error||data.result?.exceptionDetails)reject(Error('CDP evaluation error'));else resolve(data.result?.result?.value)}ws.addEventListener('message',onMessage);ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true}}))})}
 let result;for(let i=0;i<300;i++){result=await evaluate("JSON.stringify({result:document.body?.dataset.smokeResult,error:document.body?.dataset.smokeError,status:document.getElementById('status')?.textContent,checks:document.body?.dataset.smokeChecks})");result=JSON.parse(result||'{}');if(result.result)break;await pause(100)}
 if(result?.result!=='PASS')throw Error('Benchmark browser: '+JSON.stringify(result));const measurements=JSON.parse(result.checks);if(measurements.samples!==50||!Number.isFinite(measurements.p95Ms))throw Error('Invalid measurement');console.log('MEASURE '+JSON.stringify(measurements));
}finally{ws?.close();if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),pause(1500)]);if(child.exitCode===null)child.kill('SIGKILL')}server.close();rmSync(profile,{recursive:true,force:true})}
