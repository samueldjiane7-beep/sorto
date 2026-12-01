/* ===== Fonctions réelles : notifications, position, profil public, blocage =====
   Sorto n'a pas de serveur : tout fonctionne sur le téléphone de l'utilisateur.
   - Notifications : vraies notifications du navigateur, vérifiées à l'ouverture de Sorto puis chaque minute tant qu'il est ouvert.
   - Position : vraie géolocalisation du téléphone (après autorisation), envoyée au groupe et par WhatsApp quand tu le décides.
   - Profil public : ton profil est inclus dans le lien de partage ; ton ami le voit et compare avec le sien.
   - Blocage : les messages, stories et invitations de la personne bloquée sont masqués. */

const PREFS_KEY='sorto.prefs.v1';
function savePrefs(){try{localStorage.setItem(PREFS_KEY,JSON.stringify({notif:S.settings.notif,shareLoc:S.settings.shareLoc,public:S.settings.public,blocked:[...S.blocked],sent:NOTIF_SENT,loc:S.settings.shareLoc?S.map.loc:null}))}catch(e){}}
let NOTIF_SENT={};
(function loadPrefs(){try{const p=JSON.parse(localStorage.getItem(PREFS_KEY)||'null');if(!p)return;Object.assign(S.settings.notif,p.notif||{});S.settings.shareLoc=!!p.shareLoc;S.settings.public=p.public!==false;S.blocked=new Set(p.blocked||[]);NOTIF_SENT=p.sent||{};if(p.loc&&p.shareLoc)S.map.loc=p.loc}catch(e){}})();
/* Par défaut : notifications désactivées tant que l'utilisateur ne les a pas autorisées */
if(!('notifOn' in S.settings.notif))S.settings.notif.notifOn=false;

/* ---------- Notifications ---------- */
const canNotify=()=>'Notification' in window;
function notifPerm(){return canNotify()?Notification.permission:'unsupported'}
async function notify(title,body,hash){
 const opt={body,icon:'icons/icon-192.png',badge:'icons/favicon-64.png',tag:hash||title,data:{hash:hash||''}};
 try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg&&reg.showNotification){await reg.showNotification(title,opt);return true}}catch(e){}
 try{const n=new Notification(title,opt);n.onclick=()=>{window.focus();if(hash)location.hash=hash;n.close()};return true}catch(e){return false}
}
function outingDate(o){const[y,m,d]=o.date.split('-').map(Number),[h,mi]=o.time.split(':').map(Number);return new Date(y,m-1,d,h,mi)}
function checkNotifs(){
 const n=S.settings.notif;if(!n.notifOn||notifPerm()!=='granted')return;
 const now=Date.now();let changed=false;
 if(n.rappels)S.outings.forEach(o=>{if(o.done||o.rsvp.me==='n')return;const t=outingDate(o).getTime()-now,a=A[o.act];if(!a||t<0)return;
  const send=(key,title,body)=>{if(NOTIF_SENT[key])return;NOTIF_SENT[key]=now;changed=true;notify(title,body,'o/'+o.id)};
  if(t<=2*3600e3)send(o.id+':2h','Sortie dans moins de 2 h',`${a.name} à ${o.time.replace(':',' h ')}. Pense au trajet !`);
  else if(t<=24*3600e3)send(o.id+':veille','Sortie demain',`${a.name}, ${fdate(o.date)} à ${o.time.replace(':',' h ')}.`)});
 if(n.events){let c=0;ACTS.filter(a=>a.ev&&!a.season).forEach(a=>{const k='ev:'+a.id;if(NOTIF_SENT[k]||c>=2)return;if(km(here(),[a.lat,a.lng])>(me().maxDist||30))return;NOTIF_SENT[k]=now;changed=true;c++;notify('Événement près de toi',`${a.name} · ${a.city}`,'a/'+a.id)})}
 if(changed)savePrefs();
}
setInterval(checkNotifs,60e3);setTimeout(checkNotifs,4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkNotifs()});

/* ---------- Position ---------- */
function getPosition(){return new Promise((ok,ko)=>{if(!navigator.geolocation)return ko(new Error('nogeo'));navigator.geolocation.getCurrentPosition(p=>ok([+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5)]),ko,{enableHighAccuracy:true,timeout:12000,maximumAge:60000})})}
function geoError(e){toast(e&&e.code===1?'Localisation refusée : autorise-la dans les réglages de ton navigateur':'Position introuvable pour l\'instant, réessaie dehors ou avec le GPS activé')}
async function sendMyPosition(gid){
 if(!S.settings.shareLoc){openSheet({t:'locAsk',g:gid});return}
 toast('Recherche de ta position…');
 try{const p=await getPosition();S.map.loc=p;savePrefs();const url=`https://www.google.com/maps/search/?api=1&query=${p[0]},${p[1]}`;
  if(gid&&G(gid)){post(gid,{t:'text',from:'me',text:`📍 Ma position : ${url}`});render()}
  openSheet({t:'locSent',url,g:gid})}catch(e){geoError(e)}
}

/* ---------- Profil public : lien qui contient le profil ---------- */
function b64e(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64d(s){s=s.replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(s))))}
function profileLink(){const u=me();if(!S.settings.public)return appLink('');return appLink('p/'+b64e({n:u.first||(u.name!=='Moi'?u.name:''),p:u.profile,t:u.traits,th:u.themes,b:u.budget}))}
let SHARED_PROFILE=null;
function readProfileHash(){const h=(location.hash||'').slice(1);if(!h.startsWith('p/'))return;try{const d=b64d(h.slice(2));if(d&&PROFILES[d.p]){SHARED_PROFILE=d;setTimeout(()=>{openSheet({t:'sharedProfile'})},S.onboarded?300:1200)}}catch(e){}}
window.addEventListener('hashchange',readProfileHash);readProfileHash();

/* ---------- Fenêtres ---------- */
Object.assign(window.SH,{
 shareProfile(){const u=me(),link=profileLink(),txt=S.settings.public?`Voici mon profil Sorto (« ${PROFILES[u.profile].name} ») ! Ouvre le lien pour voir si on est compatibles : ${link}`:`Je suis sur Sorto pour trouver des sorties à Aix et Marseille. Fais le test : ${link}`;
  return `<h2>Partager mon profil</h2><p class="mute small" style="margin:6px 0 12px">${S.settings.public?'Le lien contient ton profil (prénom, type de sorteur, goûts, budget) : ton ami le voit et compare avec le sien.':'Ton profil est privé : le lien invite seulement à faire le test, sans tes infos.'} <button class="link" data-a="page" data-v="settings">Changer</button></p>${linkBox(link,txt)}`},
 sharedProfile(){const d=SHARED_PROFILE;if(!d)return '<p>Profil introuvable.</p>';const P=PROFILES[d.p],u=me(),c=S.onboarded&&u.traits?pairCompat({traits:d.t,themes:d.th||[]},{traits:u.traits,themes:u.themes||[]}):null;
  return `<h2>${d.n?'Profil de '+esc(d.n):'Profil partagé'}</h2><div class="card pad row" style="margin-top:12px;gap:12px;background:${P.color}18;border:1.5px solid ${P.color}55"><span class="pill" style="background:${P.color};color:${textOn(P.color)}">${esc(P.name)}</span><span class="small b grow">${esc(P.desc||'')}</span></div>
  ${d.th&&d.th.length?`<div class="row wrap" style="margin-top:10px">${d.th.filter(t=>THEMES[t]).map(themePill).join('')}</div>`:''}
  ${c!=null?`<p style="margin-top:14px;font-size:18px"><b>${c} %</b> de compatibilité avec toi</p>`:`<p class="small mute" style="margin-top:12px">Fais le test pour voir votre compatibilité.</p>`}
  <div class="col" style="margin-top:14px">${S.onboarded?`<button class="btn" data-a="closeSheet">Super !</button>`:`<button class="btn" data-a="closeSheet">Faire le test moi aussi</button>`}</div>`},
 locAsk(s){return `<h2>${ic('nav')} Partager ta position ?</h2><p style="margin:10px 0">Ta position n'est envoyée que quand tu appuies sur « Envoyer ma position », au groupe que tu choisis. Rien n'est partagé en continu.</p><div class="col" style="margin-top:12px"><button class="btn" data-a="locEnable" data-g="${s.g||''}">Activer et envoyer</button><button class="btn ghost" data-a="closeSheet">Pas maintenant</button></div>`},
 locSent(s){return `<h2>${ic('check')} Position prête</h2><p class="small mute" style="margin:6px 0 12px">${s.g&&G(s.g)?`Envoyée dans « ${esc(G(s.g).name)} ». `:''}Tu peux aussi l'envoyer ailleurs :</p>${linkBox(s.url,'Je suis ici : '+s.url)}`},
 loc(){return `<h2>${ic('nav')} Ma position</h2><p style="margin:10px 0">Sorto utilise ta position pour calculer les distances et les trajets. Elle reste sur ton téléphone et n'est envoyée à personne, sauf si tu choisis « Envoyer ma position ».</p><div class="col" style="margin-top:14px"><button class="btn" data-a="locOn">Utiliser ma position</button><button class="btn ghost" data-a="closeSheet">Plus tard</button></div>`},
 blockAsk(s){const f=F[s.id];return `<h2>Bloquer ${esc(f.name)} ?</h2><p style="margin:10px 0">Tu ne verras plus ses messages, ses stories ni ses invitations. Personne n'est prévenu. Tu pourras annuler dans Paramètres, « Utilisateurs bloqués ».</p><div class="col" style="margin-top:12px"><button class="btn danger" data-a="blockDo" data-id="${s.id}">Bloquer ${esc(f.name)}</button><button class="btn ghost" data-a="closeSheet">Annuler</button></div>`}
});

/* ---------- Actions ---------- */
Object.assign(window.ACT,{
 tgNotifOn:async()=>{const n=S.settings.notif;if(n.notifOn){n.notifOn=false;savePrefs();render();toast('Notifications désactivées');return}
  if(!canNotify()){toast('Ton navigateur ne gère pas les notifications. Sur iPhone : ajoute Sorto à l\'écran d\'accueil d\'abord');return}
  let p=Notification.permission;if(p==='default')p=await Notification.requestPermission();
  if(p!=='granted'){toast('Notifications bloquées : autorise-les dans les réglages du navigateur');render();return}
  n.notifOn=true;savePrefs();render();notify('Notifications activées','Sorto te préviendra avant tes sorties.','');checkNotifs()},
 tgNotif:d=>{S.settings.notif[d.k]=!S.settings.notif[d.k];savePrefs();render()},
 notifTest:()=>{notify('Test Sorto','Les notifications fonctionnent 🎉','')},
 tgSet:d=>{S.settings[d.k]=!S.settings[d.k];if(d.k==='shareLoc'){if(!S.settings.shareLoc)S.map.loc=null;toast(S.settings.shareLoc?'Tu pourras envoyer ta position à tes groupes':'Partage de position désactivé')}if(d.k==='public')toast(S.settings.public?'Profil public : tes liens de partage montrent ton profil':'Profil privé : tes liens ne montrent plus ton profil');savePrefs();render()},
 locOn:async()=>{S.sheet=null;renderSheet();toast('Recherche de ta position…');try{S.map.loc=await getPosition();savePrefs();toast('Position trouvée');render();typeof MAP!=='undefined'&&MAP&&MAP.flyTo(S.map.loc,14)}catch(e){geoError(e)}},
 locEnable:d=>{S.settings.shareLoc=true;savePrefs();S.sheet=null;renderSheet();sendMyPosition(d.g)},
 sendLoc:d=>sendMyPosition(d.g||d.id),
 blockAsk:d=>openSheet({t:'blockAsk',id:d.id}),
 blockDo:d=>{S.blocked.add(d.id);S.following.delete(d.id);savePrefs();S.sheet=null;renderSheet();render();toast(`${F[d.id].name} est bloqué·e`)},
 unblock:d=>{S.blocked.delete(d.id);savePrefs();render();toast(`${F[d.id]?F[d.id].name:''} est débloqué·e`)}
});
