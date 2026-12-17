// Same registration call as the legacy root index.html of Cap Stage 0.5.1.
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
