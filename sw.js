/* PFMP Mansart — retrait du service worker hérité de Cap Stage 0.5.1.
   Ce fichier remplace l'ancien sw.js pour que les appareils qui l'avaient installé le désinscrivent
   à la prochaine visite en ligne (racine ou /preview/). Aucun gestionnaire fetch : toutes les
   requêtes vont au réseau. Les pages ouvertes ne sont jamais rechargées, pour ne pas perdre une
   saisie en mémoire. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key.startsWith('cap-stage-static-')).map(key=>caches.delete(key)));
 await self.registration.unregister();
})()));
