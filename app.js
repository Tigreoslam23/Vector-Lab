/* Vector Lab public app — no login, no analytics, no server-side user data. */
const APP_VERSION='18.2.0';
const STATS_KEY='vector-lab-v18-stats';
function readStats(){try{const data=JSON.parse(localStorage.getItem(STATS_KEY)||'[]');return Array.from({length:5},(_,i)=>({solved:Math.max(0,Number(data[i]?.solved)||0),perfect:Math.max(0,Number(data[i]?.perfect)||0)}))}catch{return Array.from({length:5},()=>({solved:0,perfect:0}))}}
function refreshStats(){const data=readStats();document.querySelectorAll('[data-stat]').forEach(node=>{const i=+node.dataset.stat,d=i===5?data.reduce((a,b)=>({solved:a.solved+b.solved,perfect:a.perfect+b.perfect}),{solved:0,perfect:0}):data[i];node.hidden=!d.solved;node.textContent=d.perfect+' / '+d.solved+' du premier coup'})}
function recordResult(category,perfect){try{let data=readStats();data[category].solved++;if(perfect)data[category].perfect++;localStorage.setItem(STATS_KEY,JSON.stringify(data))}catch{}refreshStats()}
function syncHomeTheme(){$('homeTheme').textContent=document.body.classList.contains('light')?'☾':'☀'}
function showHome(){document.body.classList.add('home-open');refreshStats();syncHomeTheme();window.scrollTo(0,0)}
function startTraining(category){
 mixedSession=category===5;document.body.classList.remove('home-open');document.body.classList.toggle('mixed',mixedSession);
 if(!mixedSession){if(seriesMode===category)reset();else switchSeries(category)}else reset();
 // Keep type and tab selectors accessible in normal mode, but do not reset a mixed series.
 updateMixedControls();window.vectorStudioRefresh?.();requestAnimationFrame(()=>window.vectorStudioRefresh?.());window.scrollTo(0,0);
}
function updateMixedControls(){document.querySelectorAll('.tabs button,#typeChoices button').forEach(b=>{b.disabled=mixedSession});$('sessionKind').hidden=!mixedSession}
$('goHome').onclick=showHome;$('homeTheme').onclick=()=>{$('themeToggle').onclick();syncHomeTheme()};
document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>startTraining(+b.dataset.category));
refreshStats();syncHomeTheme();
let installPrompt=null,registration=null,updateRequested=false,checking=false;
const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function status(message){$('pwaStatus').textContent=message}
function showReady(){if(!registration?.waiting)return;$('updateApp').dataset.ready='true';$('updateText').textContent='Mettre à jour';status('Nouvelle version disponible')}
function refreshInstall(){if(installed()){$('installApp').hidden=true}else{$('installApp').hidden=false}}
refreshInstall();
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;refreshInstall()});
window.addEventListener('appinstalled',()=>{installPrompt=null;$('installApp').hidden=true;$('installHint').hidden=true});
$('installApp').onclick=async()=>{
 if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();const result=await prompt.userChoice;if(result.outcome==='accepted'){$('installHint').hidden=true;return}}catch{}}
 $('installHint').hidden=false;
 $('installHint').textContent=/iPad|iPhone|iPod/.test(navigator.userAgent)?'Dans Safari, touche Partager puis Sur l’écran d’accueil.':'Ouvre le menu de ton navigateur puis choisis Installer l’application ou Ajouter à l’écran d’accueil. Sur ordinateur, cherche l’icône d’installation dans la barre d’adresse.';
};
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updateRequested){updateRequested=false;location.reload()}});
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
  registration=reg;
  if(reg.waiting)showReady();else status(navigator.onLine?'Version actuelle · V18.2':'Hors connexion');
  const monitor=worker=>worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showReady();if(worker.state==='activated'&&!registration.waiting)status('Disponible hors connexion')});
  monitor(reg.installing);reg.addEventListener('updatefound',()=>monitor(reg.installing));
 }).catch(()=>status('Mode en ligne · installation indisponible'));
}else status('Version locale · V18.2');
window.addEventListener('offline',()=>status('Hors connexion'));
window.addEventListener('online',()=>{status('Connexion rétablie');registration?.update().catch(()=>{})});
$('updateApp').onclick=async()=>{
 if(checking)return;
 if(!navigator.onLine){status('Connexion nécessaire pour vérifier les mises à jour');return}
 if(registration?.waiting){updateRequested=true;status('Installation de la nouvelle version…');registration.waiting.postMessage({type:'SKIP_WAITING'});return}
 checking=true;$('updateApp').disabled=true;status('Recherche d’une nouvelle version…');
 try{
  if(registration){
   await registration.update();
   const installing=registration.installing;
   if(installing)await new Promise(resolve=>{let timer=setTimeout(resolve,15000);const finish=()=>{clearTimeout(timer);resolve()};installing.addEventListener('statechange',()=>{if(['installed','activated','redundant'].includes(installing.state))finish()});if(['installed','activated','redundant'].includes(installing.state))finish()});
   if(registration.waiting){showReady();return}
  }
  const response=await fetch('./version.json',{cache:'no-store'});if(!response.ok)throw Error('version');const remote=await response.json();
  if(remote.version!==APP_VERSION){
    if(registration){status('Nouvelle version repérée. Réessaie dans un instant.');await registration.update()}else{status('Nouvelle version disponible. Recharge la page.')}
  }else status('Application à jour · V18.2');
 }catch{status('Impossible de vérifier. Réessaie plus tard.')}
 finally{checking=false;$('updateApp').disabled=false}
};
