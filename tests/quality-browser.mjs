import {createServer} from 'node:http';
import {readFileSync,writeFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
const names=['index.html','mansart.js','pdf.js','app.js','classes.js','organisation.js','journey.js','interface.js'];
const files=new Map(names.map(n=>['/'+n,readFileSync(new URL('../'+n,import.meta.url))]));
const harness="(async function qualityStart(){const q=id=>document.getElementById(id);try{if(q('homeView').hidden)throw Error('Accueil indisponible');document.body.dataset.smokeResult='PASS'}catch(e){document.body.dataset.smokeResult='FAIL';document.body.dataset.smokeError=e.message}})()";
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
 function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{ws.removeEventListener('message',onMessage);reject(Error('CDP timeout: '+method))},15000);function onMessage(e){const data=JSON.parse(e.data);if(data.id!==id)return;clearTimeout(t);ws.removeEventListener('message',onMessage);if(data.error||data.result?.exceptionDetails)reject(Error('CDP error: '+method+' '+JSON.stringify(data.error||data.result.exceptionDetails).slice(0,300)));else resolve(data.result)}ws.addEventListener('message',onMessage);ws.send(JSON.stringify({id,method,params}))})}
 async function evaluate(expression){return (await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.value}
 function check(name,value){if(!value)throw Error(name);console.log('PASS '+name)}
 async function viewport(width,height){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await pause(100);check('Viewport CSS '+width+'×'+height,await evaluate('innerWidth==='+width+'&&innerHeight==='+height))}
 async function keyboard(key,code,vk){await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});if(key==='Enter')await send('Input.dispatchKeyEvent',{type:'char',key,code,text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});await pause(100)}
 let result;for(let i=0;i<300;i++){result=await evaluate("JSON.stringify({result:document.body?.dataset.smokeResult,error:document.body?.dataset.smokeError,status:document.getElementById('status')?.textContent,checks:document.body?.dataset.smokeChecks})");result=JSON.parse(result||'{}');if(result.result)break;await pause(100)}
 if(result?.result!=='PASS')throw Error('Quality startup: '+JSON.stringify(result));
 for(const [width,height] of [[320,568],[390,844],[820,1180],[1180,820]]){await viewport(width,height);check('Accueil sans débordement '+width,await evaluate('document.documentElement.scrollWidth<=innerWidth'));check('Action principale visible '+width,await evaluate("document.getElementById('homeNew').getBoundingClientRect().width>0&&document.getElementById('homeNew').getBoundingClientRect().bottom<=innerHeight"))}
 await viewport(390,844);
 await evaluate("document.getElementById('homeNew').click();document.getElementById('quickLevel').value='cap';document.getElementById('quickLevel').dispatchEvent(new Event('change'));document.getElementById('quickClass').value='1C-MEN';document.getElementById('quickClass').dispatchEvent(new Event('change'));document.getElementById('quickStudent').value='Élève fictif qualité';document.getElementById('quickStudent').dispatchEvent(new Event('input'));document.getElementById('quickForm').requestSubmit()");
 check('Ouverture des huit rubriques repliées',await evaluate("viewMode==='overview'&&document.querySelectorAll('.section').length===8&&document.querySelectorAll('.section[open]').length===0"));
 await pause(150);await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true});await evaluate("document.querySelector('.section>summary').focus()");check('Focus clavier sur la rubrique',await evaluate("document.activeElement===document.querySelector('.section>summary')"));
 await keyboard('Enter','Enter',13);check('Ouverture au clavier',await evaluate("document.querySelector('.section').open"));
 await keyboard('Enter','Enter',13);check('Repli au clavier',await evaluate("!document.querySelector('.section').open"));
 for(const [width,height] of [[320,568],[390,844],[820,1180],[1180,820]]){await viewport(width,height);check('Vue d’ensemble sans débordement '+width,await evaluate('document.documentElement.scrollWidth<=innerWidth'));await evaluate("document.querySelector('.section').open=true;document.body.classList.add('reading-large')");check('Identification agrandie sans débordement '+width,await evaluate('document.documentElement.scrollWidth<=innerWidth'));await evaluate("document.body.classList.remove('reading-large');document.querySelector('.section').open=false")}
 await viewport(390,844);
 const base64=await evaluate("(async()=>{changeData('company','Entreprise fictive');changeData('summary',('Appréciation fictive : travail soigné, sécurité et autonomie. ').repeat(100));const blob=await makePDF(),bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary)})()");
 const pdf=join(profile,'quality.pdf');writeFileSync(pdf,Buffer.from(base64,'base64'));
 const info=execFileSync('pdfinfo',[pdf],{encoding:'utf8'}),pageCount=Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);check('PDF A4 multipage lisible',pageCount>1&&/Page size:\s+595\.28 x 841\.89 pts/.test(info));
 const extracted=execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'}),pages=extracted.split('\f').filter(p=>p.trim());check('Avertissement sur toutes les pages',pages.length===pageCount&&pages.every(p=>p.includes('DÉMONSTRATION')&&p.includes('NE PAS UTILISER POUR UN DOSSIER RÉEL')));check('Texte et accents préservés',extracted.includes('Élève fictif qualité')&&extracted.includes('Appréciation fictive'));
 execFileSync('pdftoppm',['-r','72','-png',pdf,join(profile,'quality-page')],{maxBuffer:10*1024*1024});
 const rendered=readdirSync(profile).filter(n=>/^quality-page-\d+\.png$/.test(n));check('Toutes les pages PDF rasterisées',rendered.length===pageCount&&rendered.every(n=>{const b=readFileSync(join(profile,n));return b.length>1000&&b.readUInt32BE(16)>=595&&b.readUInt32BE(20)>=841}));
 console.log('QUALITY '+JSON.stringify({pageCount,renderedPages:rendered.length,viewports:[320,390,820,1180],keyboard:true}));
}finally{ws?.close();if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),pause(1500)]);if(child.exitCode===null)child.kill('SIGKILL')}server.close();rmSync(profile,{recursive:true,force:true})}
