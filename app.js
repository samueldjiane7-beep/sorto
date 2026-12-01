/* Rendu, feuilles (sheets), actions, démarrage */
{
const VIEWS={home:vHome,favs:vFavs,org:vOrg,chats:vChats,profile:vProfile};
const PAGES={act:pAct,reviews:pReviews,review:pReview,compare:pCompare,col:pCol,list:pList,outing:pOuting,newOuting:pNewOuting,agenda:pAgenda,history:pHistory,chat:pChat,compat:pCompat,newGroup:pNewGroup,prefs:pPrefs,friends:pFriends,album:pAlbum,settings:pSettings,legal:pLegal,privacy:pPrivacy};
const top=()=>S.stack[S.stack.length-1];
const NAV=[['home','Découvrir','home'],['map','Carte','map'],['favs','Favoris','heart'],['org','Sorties','cal'],['chats','Groupes','chat'],['profile','Profil','user']];
let lastKey='',lastTab='',storyT=null;

function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;$('#toast').appendChild(t);setTimeout(()=>t.remove(),2600)}
window.toast=toast;
function confetti(){const c=document.createElement('div');c.className='confetti';c.innerHTML=Array.from({length:60},()=>`<i style="left:${Math.random()*100}%;background:${['#1E6FD9','#FF8A3D','#E0457B','#2E9E5B','#FFD43B'][Math.floor(Math.random()*5)]};animation-delay:${Math.random()*.6}s;animation-duration:${2+Math.random()*1.5}s"></i>`).join('');document.body.appendChild(c);setTimeout(()=>c.remove(),3000)}
function isDark(){const t=S.settings.theme;let sys=false;try{sys=matchMedia('(prefers-color-scheme: dark)').matches}catch(e){}return t==='dark'||(t==='auto'&&sys)}
function applyTheme(){const dark=isDark();try{document.querySelector('meta[name=theme-color]').content=dark?'#0B1220':'#FFFFFF'}catch(e){}document.body.classList.toggle('dk',dark);document.body.classList.toggle('light',!dark)}
function navHTML(side){const un=S.groups.reduce((s,g)=>s+g.unread,0),pend=S.outings.filter(o=>!o.done&&o.rsvp.me===null).length;return (side?`<div class="logo">${ic('sun','l')} <span>Sort<b>o</b></span></div>`:'')+NAV.map(([k,l,i,sh])=>!side&&k==='org'?`<button class="tab tabplus ${S.tab===k?'on':''}" data-a="tab" data-v="org" aria-label="Sorties${pend?` (${pend} en attente de ta réponse)`:''}" aria-current="${S.tab===k?'page':'false'}"><span class="plusb">${ic('cal','l')}</span><span>Sorties</span>${pend?`<span class="dot" title="${pend} sortie${pend>1?'s':''} attend${pend>1?'ent':''} ta réponse">${pend}</span>`:''}</button>`:`<button class="tab ${S.tab===k?'on':''}" data-a="tab" data-v="${k}" aria-label="${l}" aria-current="${S.tab===k?'page':'false'}">${ic(i)}<span>${!side&&sh?sh:l}</span>${k==='chats'&&un?`<span class="dot">${un}</span>`:''}${k==='org'&&pend?`<span class="dot">${pend}</span>`:''}</button>`).join('')}

function render(){
 applyTheme();
 const ae=document.activeElement,fid=ae&&ae.id,sel=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
 MINIS.forEach(m=>{try{m.remove()}catch(e){}});MINIS=[];
 $('#side').innerHTML=navHTML(true);$('#tabbar').innerHTML=navHTML(false);
 if(!S.onboarded){$('#ob').classList.add('on');$('#ob').innerHTML=vOnboarding();S.ob.anim=false;obSave();renderSheet();return}
 $('#ob').classList.remove('on');$('#ob').innerHTML='';
 const isMap=S.tab==='map';
 $('#mapWrap').classList.toggle('on',isMap);$('#view').style.display=isMap?'none':'';
 if(isMap){ensureMap();renderMapUI();refreshMarkers()}
 else{const v=$('#view'),y=lastTab===S.tab?v.scrollTop:0;v.innerHTML=VIEWS[S.tab]();v.scrollTop=y}
 lastTab=S.tab;
 const t=top(),pg=$('#page');
 if(t){const key=S.stack.length+':'+t.v+':'+(t.id||'');const y=key===lastKey?pg.scrollTop:0;pg.innerHTML=PAGES[t.v](t);if(key!==lastKey){pg.classList.remove('on');void pg.offsetWidth}pg.classList.add('on');pg.scrollTop=y;lastKey=key;pg.style.overflowY=t.v==='chat'?'hidden':'auto'}
 else{pg.classList.remove('on');pg.innerHTML='';lastKey=''}
 renderSheet();renderStory();
 if(fid){const el=document.getElementById(fid);if(el){el.focus({preventScroll:true});if(sel&&el.setSelectionRange)try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}}
 after();
}
window.render=render;
function after(){
 if(S.tab==='profile'&&!top()&&$('#memmap'))miniMap('memmap',Object.entries(S.visited).map(([id,v])=>({ll:[A[id].lat,A[id].lng],a:A[id],on:()=>openSheet({t:'memory',place:id})})));
 const t=top();
 if(S.tab==='favs'&&!t&&$('#favmap'))miniMap('favmap',[...S.favs].filter(id=>!S.favView.th||A[id].theme===S.favView.th).map(id=>({ll:[A[id].lat,A[id].lng],a:A[id],on:()=>go('act',{id})})));
 if(t&&t.v==='outing'&&$('#recapmap')&&typeof L!=='undefined'){const o=O(t.id),a=A[o.act];miniMap('recapmap',[{ll:[a.lat,a.lng],a}].concat(Object.keys(o.rsvp).map(m=>({ll:person(m).home||HOME,icon:L.divIcon({className:'',iconSize:[30,30],iconAnchor:[15,15],html:avatar(person(m).avatar,30)})}))),Object.keys(o.rsvp).map(m=>({pts:[person(m).home||HOME,[a.lat,a.lng]],color:MEMCOL[m]})))}
 qrs();
 const car=$('#car');if(car){car.onscroll=()=>{const i=Math.round(car.scrollLeft/car.clientWidth);document.querySelectorAll('#dots i').forEach((d,k)=>d.classList.toggle('on',k===i))}}
 const ms=$('#msgs');if(ms&&S.chatScroll){ms.scrollTop=ms.scrollHeight;S.chatScroll=false}
}
/* Bloc de partage réutilisable : lien réel cliquable, copier, WhatsApp, partage natif du téléphone, QR code scannable */
function linkBox(link,txt){return `<div class="field"><input readonly value="${esc(shortLink(link))}" aria-label="Lien" onfocus="this.select()"><button class="btn sm soft" data-a="copy" data-v="${esc(link)}">${ic('copy','xs')} Copier</button></div><div class="row wrap" style="margin-top:10px;gap:8px"><a class="btn sm" style="background:#25D366;color:#0B1220" href="${waUrl(txt)}" target="_blank" rel="noopener">${ic('send','xs')} WhatsApp</a><button class="btn sm soft" data-a="shareNative" data-v="${esc(link)}" data-t="${esc(txt)}">${ic('share','xs')} Autres applis</button><a class="btn sm ghost" href="${esc(link)}" target="_blank" rel="noopener">${ic('link','xs')} Ouvrir</a></div><div style="text-align:center;margin-top:14px"><div class="qr" data-qr="${esc(link)}"></div><p class="xs mute b" style="margin-top:6px">Scanne avec l'appareil photo du téléphone</p></div>`}
function qrs(){document.querySelectorAll('[data-qr]').forEach(el=>{if(el.childElementCount)return;try{new QRCode(el,{text:el.dataset.qr,width:180,height:180,colorDark:'#0B1220',colorLight:'#FFFFFF',correctLevel:QRCode.CorrectLevel.M});el.title=''}catch(e){el.innerHTML=`<div style="width:160px;height:160px;display:grid;place-items:center;color:#333" class="small b">${esc(el.dataset.qr)}</div>`}})}
function go(v,o={}){S.stack.push(Object.assign({v},o));S.sheet=null;if(v==='chat')S.chatScroll=true;render()}
window.go=go;
function openSheet(o){S.sheet=o;renderSheet()}
function closeSheet(){S.sheet=null;renderSheet()}

/* ===== SHEETS ===== */
const SH={
 filter(s){const f=s.target==='map'?S.map.f:S.filters;const O={theme:[['Catégorie',Object.entries(THEMES).map(([k,t])=>[k,t.label])]],price:[['Prix',[[0,'Gratuit'],[1,'€ (moins de 10 €)'],[2,'€€ (10 à 25 €)'],[3,'€€€ (plus de 25 €)']]]],dist:[['Distance maximale',[[2,'2 km'],[5,'5 km'],[10,'10 km'],[25,'25 km'],[50,'50 km']]]],transport:[['Accessible en',TRANSPORTS.map(t=>[t[0],t[1]])]],rating:[['Note minimale',[[3.5,'3,5 ★ et plus'],[4,'4 ★ et plus'],[4.5,'4,5 ★ et plus']]]]}[s.k][0];
  return `<h2>${O[0]}</h2><div class="col" style="margin-top:14px">${O[1].map(([v,l])=>`<button class="opt ${String(f[s.k])===String(v)?'on':''}" style="min-height:48px;text-align:left" data-a="setF" data-k="${s.k}" data-v="${v}" data-target="${s.target}">${l}</button>`).join('')}<button class="btn ghost" data-a="setF" data-k="${s.k}" data-v="" data-target="${s.target}">Peu importe</button></div>`},
 invite(){const link=appLink(''),txt=`${me().first||me().name} t'invite sur Sorto pour trouver des sorties à Aix et Marseille : ${link}`;return `<h2>Invite tes potes sur Sorto</h2><p class="mute small" style="margin:6px 0 12px">Ils font le test en une minute et vous voyez vos sorties en commun.</p>${linkBox(link,txt)}`},
 shareProfile(){const u=me(),link=appLink(''),txt=`Je suis « ${PROFILES[u.profile].name} » sur Sorto ! Fais le test et on compare nos sorties idéales : ${link}`;return `<h2>Partager mon profil</h2><p class="mute small" style="margin:6px 0 12px">Tes amis font le test et vous comparez vos résultats.</p>${linkBox(link,txt)}<h3 style="margin:16px 0 8px">Comparaison avec tes amis</h3><div class="lst">${FRIENDS.map(f=>`<div>${avatar(f.avatar,40)}<div class="grow"><b>${esc(f.name)}</b><p class="xs mute b">${PROFILES[f.profile].name}</p></div><span class="pill" style="background:var(--soft2);color:var(--blueInk)">${pairCompat(u,f)} % en commun</span></div>`).join('')}</div>`},
 share(s){const a=A[s.id],link=appLink('a/'+a.id),txt=`${a.name} (${a.addr}) : on y va ? ${link}`;return `<h2>Partager ${esc(a.name)}</h2><div style="margin-top:12px">${linkBox(link,txt)}</div><h3 style="margin:16px 0 8px">Envoyer dans un groupe</h3><div class="col">${S.groups.map(g=>`<button class="row card pad" style="text-align:left" data-a="shareTo" data-g="${g.id}" data-id="${a.id}"><div class="gav" style="width:44px;height:44px;font-size:22px;background:${g.color}">${g.emoji}</div><b class="grow">${esc(g.name)}</b>${ic('send','s')}</button>`).join('')}</div>`},
 propose(s){const a=A[s.id],d=s.d||(s.d={gid:S.groups[0].id,date:dkey(sat),time:'10:00'});return `<h2>Proposer une sortie</h2><p class="mute small" style="margin-bottom:12px">${esc(a.name)} · une proposition avec boutons Oui / Non sera créée dans le chat.</p><div class="col">${S.groups.map(g=>{const gs=groupScore(a,g.members).g;return `<button class="row card pad" style="text-align:left;${d.gid===g.id?'box-shadow:inset 0 0 0 3px var(--blue)':''}" data-a="propG" data-g="${g.id}"><div class="gav" style="width:44px;height:44px;font-size:22px;background:${g.color}">${g.emoji}</div><div class="grow"><b>${esc(g.name)}</b><p class="xs mute b">${gs} % compatible avec le groupe</p></div>${d.gid===g.id?ic('check'):''}</button>`}).join('')}</div><div class="row" style="margin-top:12px"><div class="field grow"><input type="date" id="prDate" value="${d.date}" data-in="prDate" aria-label="Date"></div><div class="field" style="width:130px"><input type="time" id="prTime" value="${d.time}" data-in="prTime" aria-label="Heure"></div></div><button class="btn sun full" style="margin-top:14px" data-a="propSend">${ic('send','s')} Envoyer la proposition</button>`},
 report(s){const nm=F[s.who]?.name||s.who;return `<h2>Signaler l'avis de ${esc(nm)}</h2><div class="col" style="margin-top:12px">${['Contenu inapproprié ou offensant','Faux avis / spam','Harcèlement','Informations personnelles','Autre'].map((r,i)=>`<label class="row card pad" style="cursor:pointer"><input type="radio" name="rr" ${i===0?'checked':''} style="width:20px;height:20px;accent-color:var(--blue)"> ${r}</label>`).join('')}</div><div class="col" style="margin-top:14px"><button class="btn" data-a="reportSend">Envoyer le signalement</button><button class="btn danger" data-a="block" data-who="${esc(s.who)}">${ic('ban','s')} Bloquer ${esc(nm)}</button></div>`},
 newCol(){return `<h2>Nouvelle collection</h2><div class="field" style="margin-top:12px"><input id="colName" placeholder="Ex. Sorties d'hiver" maxlength="30"></div><button class="btn full" style="margin-top:12px" data-a="colCreate">Créer</button>`},
 addCol(s){return `<h2>Ajouter à une collection</h2><div class="col" style="margin-top:12px">${S.cols.map(c=>`<button class="row card pad" data-a="colToggle" data-c="${c.id}" data-id="${s.id}" style="text-align:left"><b class="grow">${esc(c.name)}</b><span class="switch ${c.ids.includes(s.id)?'on':''}"></span></button>`).join('')}<button class="btn ghost" data-a="sheet" data-t="newCol">${ic('plus','s')} Nouvelle collection</button></div>`},
 loc(){return `<h2>${ic('nav')} Ma position</h2><p style="margin:10px 0">Sorto utilise ta position uniquement pour calculer les distances et trajets. Elle n'est <b>jamais partagée</b> avec tes amis sauf si tu l'actives dans les paramètres.</p><p class="small mute">Dans ce prototype, la position est simulée (Vieux-Port de Marseille).</p><div class="col" style="margin-top:14px"><button class="btn" data-a="locOn">Activer la localisation</button><button class="btn ghost" data-a="closeSheet">Plus tard</button></div>`},
 mapStyle(){return `<h2>Style de la carte</h2><div class="choices" style="margin-top:12px;grid-template-columns:repeat(3,minmax(0,1fr))">${Object.entries(MSTY).map(([k,s])=>`<button class="choice ${S.map.style===k?'on':''}" data-a="mapStyle" data-v="${k}"><div style="height:70px;border-radius:12px;background:${k==='satellite'?'linear-gradient(135deg,#4F6B3E,#2B4A5E 60%,#7A7A6E)':`linear-gradient(135deg,${s.land} 0 50%,${s.sea} 50%)`};box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)"></div><b>${{clair:'Plan',sombre:'Sombre',satellite:'Satellite'}[k]||k}</b></button>`).join('')}</div>`},
 attach(s){return `<h2>Partager dans le groupe</h2><div class="col" style="margin-top:12px">${[['act','Une activité','map'],['poll','Un sondage','poll'],['prop','Une proposition de sortie','cal'],['bot','Demander à Sorto Bot','bot']].map(([k,l,i])=>`<button class="tr" style="text-align:left" data-a="attach" data-k="${k}" data-g="${s.id}"><div class="ic">${ic(i)}</div><b class="grow">${l}</b>${ic('chevR')}</button>`).join('')}</div>`},
 pickAct(s){const ids=[...new Set([...S.favs,...topFor(8).map(a=>a.id)])];return `<h2>Partager une activité</h2><div class="col" style="margin-top:12px">${ids.map(id=>{const a=A[id];return `<button class="row card" style="padding:8px;text-align:left" data-a="shareTo" data-g="${s.id}" data-id="${id}"><div class="ph" style="width:52px;height:52px;border-radius:12px;flex:none">${pic(a)}</div><div class="grow"><b>${esc(a.name)}</b><p class="xs mute b">${THEMES[a.theme].label}${S.favs.has(id)?' · favori':''}</p></div>${ic('send','s')}</button>`}).join('')}</div>`},
 newPoll(s){const d=s.d||(s.d={q:'On fait quoi ce week-end ?',ids:[]});const ids=[...new Set([...S.favs,...topFor(8).map(a=>a.id)])];return `<h2>Nouveau sondage</h2><div class="field" style="margin-top:12px"><input id="pollQ" value="${esc(d.q)}" data-in="pollQ" aria-label="Question"></div><p class="small mute b" style="margin:10px 0">Choisis 2 à 4 activités</p><div class="col">${ids.map(id=>`<button class="row card pad" style="text-align:left;${d.ids.includes(id)?'box-shadow:inset 0 0 0 3px var(--blue)':''}" data-a="pollPick" data-id="${id}"><b class="grow">${esc(A[id].name)}</b>${d.ids.includes(id)?ic('check'):''}</button>`).join('')}</div><button class="btn sun full" style="margin-top:12px" data-a="pollCreate" data-g="${s.id}" ${d.ids.length>=2?'':'disabled'}>Publier le sondage</button>`},
 addStory(s){const d=s.d||(s.d={act:Object.keys(S.visited)[0],rec:true,img:null});return `<h2>Ajouter une story</h2><p class="small mute" style="margin:6px 0 10px">Photo ou vidéo après une sortie, avec ta recommandation.</p><label class="ph" style="display:grid;place-items:center;aspect-ratio:16/9;border-radius:16px;cursor:pointer">${d.img?`<img src="${d.img}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`:pic(A[d.act],null,true)}<span class="pill" style="position:relative;background:#fff;color:#2B2D33">${ic('camera','xs')} ${d.img?'Changer':'Ajouter ma photo'}</span><input type="file" accept="image/*,video/*" data-ch="storyImg" style="position:absolute;opacity:0;width:1px;height:1px"></label><label class="lbl" style="margin-top:12px" for="stAct">Lieu</label><div class="field"><select id="stAct" data-in="stAct">${Object.keys(S.visited).map(id=>`<option value="${id}" ${d.act===id?'selected':''}>${esc(A[id].name)}</option>`).join('')}</select></div><div class="tabs2" style="margin-top:12px"><button class="${d.rec?'on':''}" data-a="stRec" data-v="1">${ic('thumb','s')} Je recommande</button><button class="${!d.rec?'on':''}" data-a="stRec" data-v="0">${ic('thumbd','s')} Je déconseille</button></div><button class="btn sun full" style="margin-top:12px" data-a="storyPost" data-g="${s.id}">Publier</button>`},
 memory(s){let a,h;if(s.place){a=A[s.place]}else{h=S.history.find(x=>x.id===s.id);a=A[h.act]}const r=S.visited[a.id];return `<div class="ph" style="aspect-ratio:16/10;border-radius:18px">${h&&h.img?`<img src="${h.img}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`:pic(a,null,true)}</div><h2 style="margin-top:12px">${esc(a.name)}</h2>${h?`<p class="mute b small">${fdate(h.date)} · avec ${h.members.filter(m=>m!=='me').map(pname).join(', ')||'toi seul'}</p>`:''}${r?`<p style="margin-top:6px">Ta note : ${stars(r,18)}</p>`:`<p class="small mute">Pas encore noté</p>`}<div class="row wrap" style="margin-top:14px"><button class="btn" data-a="open" data-id="${a.id}">Voir la fiche</button>${r?'':`<button class="btn ghost" data-a="page" data-v="review" data-id="${a.id}">Laisser un avis</button>`}</div>${h?`<h4 style="margin:16px 0 8px">${ic('share','xs')} Partager en story</h4><div class="row wrap">${S.groups.map(g=>`<button class="btn sm ghost" data-a="memStory" data-h="${h.id}" data-g="${g.id}">${g.emoji} ${esc(g.name)}</button>`).join('')}</div>`:''}`},
 avatarEdit(){return `<h2>Mon avatar</h2>${avatarEditor()}<button class="btn full" style="margin-top:14px" data-a="closeSheet">Terminé</button>`},
 rename(){const u=me();return `<h2>Mon identité</h2><label class="lbl" for="first2" style="margin-top:12px">Prénom</label><div class="field"><input id="first2" value="${esc(u.first||'')}" maxlength="30" autocomplete="given-name"></div><label class="lbl" for="last2" style="margin-top:10px">Nom <span class="mute">(facultatif)</span></label><div class="field"><input id="last2" value="${esc(u.last||'')}" maxlength="40" autocomplete="family-name"></div><label class="lbl" for="pseudo2" style="margin-top:10px">Pseudo affiché</label><div class="field"><input id="pseudo2" value="${esc(u.name)}" maxlength="20"></div><button class="btn full" style="margin-top:12px" data-a="renameOk">Enregistrer</button>`},
 groupInfo(s){const g=G(s.id),link=appLink('g/'+g.code),txt=`Rejoins « ${g.name} » sur Sorto pour organiser nos sorties : ${link}`;return `<div class="row"><div class="gav" style="background:${g.color}">${g.emoji}</div><h2>${esc(g.name)}</h2></div><button class="btn full" style="margin-top:12px" data-a="sendLoc" data-g="${g.id}">${ic('nav','s')} Envoyer ma position au groupe</button><div class="lst" style="margin-top:10px">${g.members.map(m=>`<div>${pav(m,40)}<div class="grow"><b>${m==='me'?'Toi':esc(F[m].name)}</b><p class="xs mute b">${PROFILES[person(m).profile].short}</p></div>${m!=='me'&&F[m]?(S.blocked.has(m)?`<button class="btn sm ghost" data-a="unblock" data-id="${m}">Débloquer</button>`:`<button class="btn sm ghost" data-a="blockAsk" data-id="${m}" aria-label="Bloquer ${esc(F[m].name)}">Bloquer</button>`):''}</div>`).join('')}</div><h3 style="margin:12px 0 8px">Inviter avec un lien</h3>${linkBox(link,txt)}`},
 notifs(){const L=notifs();return `<div class="row between" style="margin-right:44px"><h2>Notifications</h2>${L.length?`<button class="link small" data-a="notifAll">Tout marquer comme lu</button>`:''}</div><div class="col" style="margin-top:12px">${L.length?L.map(n=>`<button class="tr" style="text-align:left;${S.notifRead.has(n.id)?'opacity:.6':''}" data-a="notifGo" data-id="${n.id}"><div class="ic">${ic(n.ic)}</div><span class="grow small b">${esc(n.t)}</span>${S.notifRead.has(n.id)?'':'<span style="width:10px;height:10px;border-radius:50%;background:var(--sun);flex:none"></span>'}</button>`).join(''):`<div class="empty"><div class="big">${ic('bell','l')}</div><p class="mute">Rien de neuf pour l'instant.</p></div>`}</div><p class="xs mute" style="margin-top:10px">Tu choisis les notifications reçues dans Profil › Paramètres.</p>`},
 book(s){const a=A[s.id],d=s.d||(s.d={date:dkey(sat),time:'19:00',n:2});return `<h2>Réserver · ${esc(a.name)}</h2><p class="small mute" style="margin:6px 0 12px">Démo : la demande est simulée, aucun paiement ni envoi réel.</p><div class="row"><div class="field grow"><input type="date" id="bkDate" value="${d.date}" data-in="bkDate" aria-label="Date"></div><div class="field" style="width:130px"><input type="time" id="bkTime" value="${d.time}" data-in="bkTime" aria-label="Heure"></div></div><label class="lbl" style="margin-top:12px">Nombre de personnes</label><div class="opt-row">${[1,2,3,4,5,6].map(n=>`<button class="opt ${d.n===n?'on':''}" data-a="bkN" data-v="${n}">${n}</button>`).join('')}</div><p class="small" style="margin-top:12px"><b>Total estimé :</b> ${a.price?'≈ '+euro(a.price*d.n):'Gratuit'}${S.user.student&&a.student?` · ${esc(a.student)}`:''}${a.promo?` · ${esc(a.promo)}`:''}</p><button class="btn sun full" style="margin-top:12px" data-a="bkSend" data-id="${a.id}">Envoyer la demande</button>`},
 photo(s){const al=S.albums.find(x=>x.id===s.al),p=al&&al.photos[+s.i];return `<div class="ph" style="aspect-ratio:4/3;border-radius:18px">${p?alPh(p):''}</div>${p&&A[p]?`<p class="small b" style="margin-top:10px">${esc(A[p].name)}</p>`:''}`},
 alt(s){return ''}
};
function renderSheet(){const el=$('#sheet'),s=S.sheet;if(!s){el.classList.remove('on');el.innerHTML='';return}el.classList.add('on');el.innerHTML=`<div class="bd" data-a="closeSheet"></div><div class="sh" role="dialog" aria-modal="true"><div class="grab"></div><button class="ibtn flat" style="position:absolute;right:10px;top:8px" data-a="closeSheet" aria-label="Fermer">${ic('x')}</button>${SH[s.t](s)}</div>`;qrs()}
function renderStory(){const el=$('#story');clearTimeout(storyT);if(!S.story){el.innerHTML='';return}const g=G(S.story.g),i=S.story.i,s=g.stories[i];if(!s){S.story=null;el.innerHTML='';return}s.seen=true;const a=A[s.act];
 el.innerHTML=`<div class="stv" role="dialog" aria-label="Story"><div class="bars">${g.stories.map((x,k)=>`<i class="${k<i?'done':k===i?'cur':''}"><b></b></i>`).join('')}</div><div class="row" style="padding:0 12px 10px;color:#fff">${pav(s.who,36)}<b class="grow">${esc(s.who==='me'?'Toi':F[s.who].name)} · ${esc(a.name)}</b><button class="ibtn flat" style="color:#fff" data-a="storyClose" aria-label="Fermer">${ic('x')}</button></div><div class="ph" style="position:relative">${s.img?`<img src="${s.img}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`:pic(a,null,true)}<button data-a="storyNav" data-d="-1" style="position:absolute;left:0;top:0;bottom:0;width:35%" aria-label="Précédente"></button><button data-a="storyNav" data-d="1" style="position:absolute;right:0;top:0;bottom:0;width:65%" aria-label="Suivante"></button></div><div class="ov"><span class="pill" style="background:${s.rec?'#1F8A4C':'#C9353F'};color:#fff;font-size:14px">${ic(s.rec?'thumb':'thumbd','xs')} ${s.rec?'Je recommande':'Je déconseille'}</span><h2 style="margin-top:8px;text-shadow:0 2px 8px rgba(0,0,0,.5)">${esc(s.txt)}</h2><button class="btn sm" style="margin-top:10px" data-a="storyAct" data-id="${a.id}">Voir le lieu</button></div></div>`;
 storyT=setTimeout(()=>{S.story.i++;renderStory()},5000)}

/* ===== Chat helpers ===== */
let mid=1000;
function post(gid,m){const g=G(gid);m.id=++mid;m.at=Date.now();m.re=m.re||{};g.msgs.push(m);S.chatScroll=true;const t=top();if(!(t&&t.v==='chat'&&t.id===gid)&&m.from!=='me')g.unread++;return m}
const CANNED={lea:['Trop bien, je suis partante !','On regarde les horaires ?','Je ramène des gâteaux'],sami:['Tranquille, ça me va','Si ce n\'est pas trop loin je viens','Je vote pour un truc chill'],ines:['On enchaîne sur un bar après ?','Grave chaud !!','Je peux ramener des potes ?'],yanis:['Je peux conduire','On part tôt pour éviter la chaleur','Go go go'],chloe:['On mange où après ?',"J'adore l'idée",'Je réserve si vous voulez']};
function fakeReply(gid,text){const g=G(gid),others=g.members.filter(m=>m!=='me'&&F[m]);const w=others[Math.floor(Math.random()*others.length)];S.typing={g:gid,who:w};render();setTimeout(()=>{S.typing=null;const l=CANNED[w];post(gid,{t:'text',from:w,text:/\?/.test(text)?l[1]:l[Math.floor(Math.random()*l.length)]});render()},1400+Math.random()*900)}
function askBot(gid){S.typing={g:gid,who:'bot'};render();setTimeout(()=>{S.typing=null;post(gid,{t:'bot',from:'bot',reco:botReco(G(gid).members)});render()},1700)}
function createOuting(act,gid,date,time,note){const g=G(gid),o={id:'o'+Date.now(),act,date,time,gid,by:'me',rsvp:Object.fromEntries(g.members.map(m=>[m,m==='me'?'y':null])),note:note||'',exp:[]};S.outings.push(o);post(gid,{t:'prop',from:'me',oid:o.id});
 g.members.filter(m=>m!=='me').forEach((m,i)=>setTimeout(()=>{const s=score(A[o.act],F[m]);const v=s>=60?'y':s>=47?'p':'n';o.rsvp[m]=v;post(gid,{t:'text',from:m,text:v==='y'?['Je suis chaud !','Carrément, je viens','Go !'][i%3]:v==='p'?'Peut-être, je vous redis':'Pas pour moi cette fois, désolé'});if(v==='n')toast(`${F[m].name} ne peut pas venir : Sorto propose des alternatives`);render()},1800+i*1500));return o}

/* ===== ACTIONS ===== */
const ACT={
 tab:d=>{S.tab=d.v;S.stack=[];S.sheet=null;if(d.v==='map')S.map.sel=S.map.sel||null;render()},
 page:d=>go(d.v,d.id?{id:d.id}:{}),
 consent:d=>{if(d.v==='ask'){showConsent(true);return}setConsent(d.v)},
 wipeData:()=>{if(!confirmWipe())return;try{Object.keys(localStorage).filter(k=>k.startsWith('sorto')).forEach(k=>localStorage.removeItem(k))}catch(e){}location.hash='';location.reload()},
 install:async()=>{if(window.__bip){window.__bip.prompt();try{await window.__bip.userChoice}catch(e){}window.__bip=null;render()}else toast(/iPhone|iPad/.test(navigator.userAgent)?'Sur iPhone : bouton Partager puis « Sur l\'écran d\'accueil »':'Menu du navigateur › « Installer l\'application »')},
 back:()=>{S.stack.pop();S.rpick=null;render()},
 open:d=>{S.sheet=null;S.story=null;go('act',{id:d.id})},
 fav:d=>{const on=!S.favs.has(d.id);on?S.favs.add(d.id):S.favs.delete(d.id);toast(on?'Ajouté aux favoris':'Retiré des favoris');render()},
 cmpMode:()=>{S.cmp.on=!S.cmp.on;if(!S.cmp.on)S.cmp.ids=[];render()},
 cmpSel:d=>{const i=S.cmp.ids.indexOf(d.id);if(i>=0)S.cmp.ids.splice(i,1);else if(S.cmp.ids.length<3)S.cmp.ids.push(d.id);else toast('3 sorties maximum');render()},
 cmpClear:()=>{S.cmp.ids=[];S.stack.pop();render()},
 sheet:d=>openSheet(Object.assign({},d)),
 closeSheet:()=>{if(S.sheet&&S.sheet.t==='avatarEdit')render();closeSheet()},
 setF:d=>{const f=d.target==='map'?S.map.f:S.filters;f[d.k]=d.v===''?null:(isNaN(+d.v)?d.v:+d.v);S.sheet=null;render()},
 tgF:d=>{const f=d.target==='map'?S.map.f:S.filters;f[d.k]=!f[d.k];render()},
 clearF:d=>{const f=d.target==='map'?S.map.f:S.filters;Object.keys(f).forEach(k=>f[k]=typeof f[k]==='boolean'?false:null);if(d.target!=='map')S.q='';else S.map.themes.clear();render()},
 clearQ:()=>{S.q='';render()},
 retry:()=>{S.settings.offline=false;S.loaded=false;render();setTimeout(()=>{S.loaded=true;render()},700)},
 showOnMap:d=>{S.stack=[];S.tab='map';S.map.sel=d.id;S.map.strip='min';render();const a=A[d.id];setTimeout(()=>MAP&&MAP.setView([a.lat,a.lng],15),60)},
 likePh:d=>{S.likedPhotos.has(d.id)?S.likedPhotos.delete(d.id):S.likedPhotos.add(d.id);render()},
 carNav:d=>{const c=$('#car');if(c)c.scrollBy({left:c.clientWidth*+d.d,behavior:'smooth'})},
 revF:d=>{top().f=d.v;render()},
 checkin:()=>{const t=top();t.d.checking=true;render();setTimeout(()=>{t.d.checking=false;t.d.ver='geo';toast(`Position confirmée : tu es à 40 m de ${A[t.id].name}`);render()},1300)},
 rvStar:d=>{top().d.stars=+d.v;render()},
 rvCrit:d=>{top().d.c[d.k]=+d.v;render()},
 rvTag:d=>{const t=top().d.tags,i=t.indexOf(d.v);i>=0?t.splice(i,1):t.push(d.v);render()},
 rvSubmit:()=>{const t=top(),d=t.d,a=A[t.id];CRIT.forEach(([k])=>{if(!d.c[k])d.c[k]=d.stars});reviewsOf(a.id);REV[a.id].unshift({id:a.id+'-new'+Date.now(),who:'me',stars:d.stars,c:d.c,tags:d.tags,txt:d.txt||'Super sortie !',days:0,photos:0,imgs:d.imgs,verified:true,likes:0,fresh:true});S.visited[a.id]=d.stars;if(d.imgs.length){S.userPhotos[a.id]=(S.userPhotos[a.id]||[]).concat(d.imgs.map((x,i)=>({id:a.id+'me'+Date.now()+i,data:x,by:'me',likes:0})))}S.stack.pop();if(!(top()&&top().v==='act'&&top().id===a.id))S.stack.push({v:'act',id:a.id});confetti();toast('Merci ! Ton avis vérifié est publié');render()},
 favMode:d=>{S.favView.mode=d.v;render()},favTh:d=>{S.favView.th=d.v||null;render()},
 setMode:d=>{S.mode=d.v;if(d.v==='amis'&&!G(S.modeG)&&S.groups[0])S.modeG=S.groups[0].id;render();toast(d.v==='amis'?'Suggestions calculées pour ton groupe':'Suggestions rien que pour toi')},setZone:d=>{S.zone=d.v;render()},setModeG:d=>{S.modeG=d.v;render()},
 notifGo:d=>{const n=notifs().find(x=>x.id===d.id);S.notifRead.add(d.id);S.sheet=null;if(n){if(n.go.v==='chat')S.chatScroll=true;S.stack.push(Object.assign({},n.go))}render()},
 notifAll:()=>{notifs().forEach(n=>S.notifRead.add(n.id));renderSheet();render()},
 bkN:d=>{S.sheet.d.n=+d.v;renderSheet()},
 bkSend:d=>{const s=S.sheet.d;S.sheet=null;toast(`Demande envoyée pour ${s.n} pers. le ${fdate(s.date)} à ${s.time.replace(':',' h ')} (démo)`);render()},
 expAdd:d=>{const o=O(d.o),l=$('#expL').value.trim(),v=parseFloat(($('#expA').value||'').replace(',','.'));if(!l||!(v>0))return toast('Indique un libellé et un montant');o.exp.push({who:$('#expW').value,label:l,amount:Math.round(v*100)/100});render()},
 expDel:d=>{O(d.o).exp.splice(+d.i,1);render()},
 expPaid:d=>{const o=O(d.o);(o.paid=o.paid||[]).push({from:'me',to:d.to,v:+d.v});toast('Remboursement enregistré : '+euro(+d.v)+' à '+F[d.to].name);render()},
 icsCopy:d=>{const t=icsText(O(d.o));try{navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}toast('Événement copié : colle-le dans un fichier .ics')},
 memStory:d=>{const h=S.history.find(x=>x.id===d.h),g=G(d.g);g.stories.unshift({who:'me',act:h.act,rec:true,txt:`Souvenir du ${fdate(h.date)}`,seen:true});S.sheet=null;toast('Story partagée dans '+g.name);render()},
 obResume:()=>{const r=S.ob.resume;Object.assign(S.ob.a,r.a);if(r.av)me().avatar=r.av;if(r.name)me().name=r.name;if(r.first!=null){me().first=r.first;me().last=r.last||'';me().nameSet=r.nameSet}S.ob.step=r.step;S.ob.resume=null;S.ob.anim=true;render()},
 obRank:d=>{const t=S.ob.a.types,i=+d.i,j=i+ +d.d;if(j<0||j>=t.length)return;[t[i],t[j]]=[t[j],t[i]];render()},
 delCol:d=>{S.cols=S.cols.filter(c=>c.id!==d.id);S.stack.pop();toast('Collection supprimée');render()},
 colRm:d=>{const c=S.cols.find(x=>x.id===d.c);c.ids=c.ids.filter(x=>x!==d.id);render()},
 colToggle:d=>{const c=S.cols.find(x=>x.id===d.c),i=c.ids.indexOf(d.id);i>=0?c.ids.splice(i,1):c.ids.push(d.id);S.favs.add(d.id);renderSheet();render()},
 colCreate:()=>{const n=$('#colName').value.trim();if(!n)return toast('Donne un nom à ta collection');S.cols.push({id:'c'+Date.now(),name:n,ids:[]});S.sheet=null;toast('Collection créée');render()},
 /* onboarding */
 obNext:()=>{const o=S.ob,st=OB_STEPS[o.step];if(st==='avatar'){computeProfile();o.ready=false;setTimeout(()=>{o.ready=true;confetti();render()},1700)}o.step=Math.min(o.step+1,OB_STEPS.length-1);if(OB_STEPS[o.step]==='rank'&&o.a.types.length<2)o.step++;if(o.step===1)o.resume=null;o.anim=true;$('#ob').scrollTop=0;render()},
 obBack:()=>{S.ob.step=Math.max(0,S.ob.step-1);if(OB_STEPS[S.ob.step]==='rank'&&S.ob.a.types.length<2)S.ob.step--;S.ob.anim=true;render()},
 obPick:d=>{const a=S.ob.a;if(Array.isArray(a[d.k])){const i=a[d.k].indexOf(d.v);i>=0?a[d.k].splice(i,1):a[d.k].push(d.v);if(d.k==='types')a.avoid=a.avoid.filter(x=>x!==d.v)}else a[d.k]=d.v;render()},
 obTog:d=>{const a=S.ob.a,on={etudiant:'oui',pmr:'oui',crowd:'calme'}[d.k],off={etudiant:'non',pmr:'non',crowd:'any'}[d.k];a[d.k]=a[d.k]===on?off:on;render()},
 obSkip:()=>{setTimeout(()=>{try{showConsent(false)}catch(e){}},1500);const a=S.ob.a,noWith=!a.with;if(a.calme==null)a.calme='50';a.with=a.with||'amis';a.moment=a.moment||'aprem';if(!a.types.length)a.types=['plage','nature','resto','culture'];if(!a.transports.length)a.transports=['pied','tc'];computeProfile();if(noWith)S.mode='solo';S.onboarded=true;S.loaded=true;try{localStorage.removeItem(OB_KEY)}catch(e){}S.tab='home';S.stack=[];render();toast('Tu pourras faire le test plus tard depuis ton profil')},
 obCrit:d=>{S.ob.a.crit[d.t]=d.v;render()},
 obDemo:()=>{Object.assign(S.ob.a,{calme:'50',with:'amis',moment:'aprem',etudiant:'oui',spont:'mix',groupe:'petit',nouv:'new',pleinair:78,types:['plage','nature','culture','resto'],crit:{},avoid:['jeux'],transports:['pied','tc','velo'],dist:25,budget:2,pmr:'non',crowd:'any'});S.ob.step=OB_STEPS.indexOf('avatar');S.ob.anim=true;render()},
 obDone:()=>{setTimeout(()=>{try{showConsent(false)}catch(e){}},1500);document.querySelectorAll('.confetti').forEach(c=>c.remove());S.onboarded=true;try{localStorage.removeItem(OB_KEY)}catch(e){}S.tab='home';S.stack=[];S.loaded=false;render();setTimeout(()=>{S.loaded=true;render()},800)},
 retest:()=>{S.onboarded=false;S.ob.step=1;S.ob.ready=false;S.ob.anim=true;S.stack=[];render()},
 avSet:d=>{const a=me().avatar;a[d.k]=isNaN(+d.v)?d.v:+d.v;if(S.sheet)renderSheet();else render()},
 /* map */
 mapTheme:d=>{const s=S.map.themes;s.has(d.v)?s.delete(d.v):s.add(d.v);S.map.sel=null;render()},
 mapStyle:d=>{S.map.style=d.v;S.map.styleSet=true;drawBase(MAP,BASE,d.v);S.sheet=null;renderSheet()},
 mapLoc:()=>{if(S.map.loc){S.map.loc=null;toast('Localisation désactivée');render()}else openSheet({t:'loc'})},
 locOn:()=>{S.map.loc=[43.2962,5.3700];S.sheet=null;toast('Localisation activée (simulée)');render();MAP&&MAP.flyTo(S.map.loc,14)},
 mapFav:()=>{S.map.favOnly=!S.map.favOnly;render()},
 mapSel:d=>{S.map.sel=d.id;const a=A[d.id];if(S.map.strip==='full')S.map.strip='open';renderMapUI();MAP&&MAP.flyTo([a.lat,a.lng],15)},
 mapClose:()=>{S.map.sel=null;renderMapUI()},
 strip:d=>{S.map.strip=d.v;renderMapUI()},stripTh:d=>{S.map.stripTheme=d.v||null;renderMapUI()},
 zoom:d=>MAP&&MAP.setZoom(MAP.getZoom()+ +d.v),
 zone:d=>{if(!MAP)return;S.map.sel=null;if(d.v==='metropole'){const b=L.latLngBounds(ACTS.map(a=>[a.lat,a.lng]));MAP.flyToBounds(b.pad(.05),{duration:.8})}else if(d.v==='france'){MAP.flyToBounds([[42.3,-4.8],[51.1,8.3]],{duration:.8})}else{const z=ZONES.find(x=>x[0]===d.v);MAP.flyTo(z[2],z[3],{duration:.8})}},
 /* organiser */
 rsvp:d=>{const o=O(d.o);o.rsvp.me=d.v;toast({y:'Tu as répondu Oui',n:'Tu as répondu Non',p:'Tu as répondu Peut-être'}[d.v]);if(o.gid)post(o.gid,{t:'sys',text:`Tu as répondu « ${RS[d.v][0]} » pour ${A[o.act].name}`});render()},
 altPick:d=>{const o=O(d.o),old=A[o.act].name;o.act=d.id;Object.keys(o.rsvp).forEach(m=>{if(o.rsvp[m]==='n')o.rsvp[m]=null});if(o.gid){post(o.gid,{t:'text',from:'me',text:`Nouvelle idée : ${A[d.id].name} à la place de ${old} ?`});post(o.gid,{t:'prop',from:'me',oid:o.id})}toast('Alternative proposée au groupe');render();Object.keys(o.rsvp).filter(m=>m!=='me'&&o.rsvp[m]===null).forEach((m,i)=>setTimeout(()=>{o.rsvp[m]=score(A[o.act],F[m])>=50?'y':'p';if(o.gid)post(o.gid,{t:'text',from:m,text:o.rsvp[m]==='y'?'Ah ça me va mieux, je viens !':'Peut-être, je regarde'});render()},1500+i*1200))},
 mkPoll:d=>{const o=O(d.o),ms=Object.keys(o.rsvp),alts=botReco(ms,[o.act]);post(o.gid,{t:'poll',from:'me',q:'On choisit quoi finalement ?',opts:[{label:A[o.act].name,act:o.act,v:[]},...alts.map(x=>({label:A[x.id].name,act:x.id,v:[]}))]});toast('Sondage publié dans le groupe');go('chat',{id:o.gid})},
 saveRoute:d=>{const o=O(d.o),R=bestRouteFor(A[o.act],me());S.savedRoutes.push({oid:o.id,act:o.act,label:R.label,min:R.min});toast('Trajet enregistré dans Organiser')},
 shareRoute:d=>{const o=O(d.o);post(o.gid,{t:'route',from:'me',oid:o.id});toast('Trajet partagé au groupe');render()},
 outDone:d=>{const o=O(d.o);o.done=true;S.history.unshift({id:'h'+Date.now(),act:o.act,date:o.date,gid:o.gid,members:Object.keys(o.rsvp).filter(m=>o.rsvp[m]!=='n'),main:'n'+o.id,front:'f'});S.stack.pop();go('review',{id:o.act})},
 noAct:d=>{top().d.act=d.id;render()},noGroup:d=>{top().d.gid=d.id;render()},
 noCreate:()=>{const d=top().d,o=createOuting(d.act,d.gid,d.date,d.time);S.stack.pop();toast('Invitation envoyée au groupe');go('outing',{id:o.id})},
 agGroup:d=>{top().id=d.id;render()},
 agToggle:d=>{const av=availOf(d.g);av.me[+d.d][+d.s]=!av.me[+d.d][+d.s];render()},
 agUse:d=>go('newOuting',{gid:d.g,date:d.date,time:d.t}),
 /* chat */
 openChat:d=>{S.stack=S.stack.filter(x=>x.v!=='chat');go('chat',{id:d.id})},
 send:d=>{const txt=(S.draft[d.g]||'').trim();if(!txt)return;post(d.g,{t:'text',from:'me',text:txt});S.draft[d.g]='';render();if(/@?bot\b|sorto/i.test(txt))askBot(d.g);else fakeReply(d.g,txt)},
 react:d=>{if(S.rpick&&S.rpick.g===d.g&&S.rpick.m===+d.m)S.rpick=null;else S.rpick={g:d.g,m:+d.m};render()},
 reactPick:d=>{const m=G(d.g).msgs.find(x=>x.id===+d.m);m.re=m.re||{};const l=m.re[d.e]||(m.re[d.e]=[]),i=l.indexOf('me');i>=0?l.splice(i,1):l.push('me');S.rpick=null;render()},
 vote:d=>{const m=G(d.g).msgs.find(x=>x.id===+d.m);m.opts.forEach(o=>o.v=o.v.filter(x=>x!=='me'));m.opts[+d.i].v.push('me');render()},
 botAsk:d=>{if(d.back){S.stack.pop();}if(!(top()&&top().v==='chat'))go('chat',{id:d.g});askBot(d.g)},
 botProp:d=>go('newOuting',{gid:d.g,act:d.id}),
 botPoll:d=>{const m=G(d.g).msgs.find(x=>x.id===+d.m);post(d.g,{t:'poll',from:'me',q:'Laquelle des idées de Sorto Bot ?',opts:m.reco.map(x=>({label:A[x.id].name,act:x.id,v:[]}))});render()},
 attach:d=>{if(d.k==='act')openSheet({t:'pickAct',id:d.g});if(d.k==='poll')openSheet({t:'newPoll',id:d.g});if(d.k==='prop'){S.sheet=null;go('newOuting',{gid:d.g})}if(d.k==='bot'){S.sheet=null;askBot(d.g)}},
 shareTo:d=>{post(d.g,{t:'act',from:'me',act:d.id});S.sheet=null;toast('Activité partagée dans '+G(d.g).name);render()},
 pollPick:d=>{const s=S.sheet.d,i=s.ids.indexOf(d.id);i>=0?s.ids.splice(i,1):s.ids.length<4&&s.ids.push(d.id);renderSheet()},
 pollCreate:d=>{const s=S.sheet.d;post(d.g,{t:'poll',from:'me',q:s.q||'Sondage',opts:s.ids.map(id=>({label:A[id].name,act:id,v:[]}))});S.sheet=null;render()},
 propG:d=>{S.sheet.d.gid=d.g;renderSheet()},
 propSend:()=>{const s=S.sheet,d=s.d;createOuting(s.id,d.gid,d.date,d.time);S.sheet=null;toast('Proposition envoyée dans '+G(d.gid).name);go('chat',{id:d.gid})},
 story:d=>{S.story={g:d.g,i:+d.i};renderStory()},
 storyNav:d=>{S.story.i+= +d.d;if(S.story.i<0)S.story.i=0;renderStory();if(!S.story)render()},
 storyClose:()=>{S.story=null;renderStory();render()},
 storyAct:d=>{S.story=null;renderStory();go('act',{id:d.id})},
 stRec:d=>{S.sheet.d.rec=d.v==='1';renderSheet()},
 storyPost:d=>{const s=S.sheet.d;G(d.g).stories.unshift({who:'me',act:s.act,rec:s.rec,txt:s.rec?'Je recommande à fond':'Pas convaincu·e',img:s.img,seen:true});S.sheet=null;toast('Story publiée');render()},
 ngEmoji:d=>{top().d.emoji=d.v;render()},
 ngToggle:d=>{const m=top().d.members,i=m.indexOf(d.id);i>=0?m.splice(i,1):m.push(d.id);render()},
 ngCreate:()=>{const d=top().d,g={id:'g'+Date.now(),name:d.name.trim(),emoji:d.emoji,color:['#FFD9B8','#D6F2DE','#FFD3E2','#FFF0B8'][S.groups.length%4],members:['me',...d.members],unread:0,code:d.code,msgs:[],stories:[]};S.groups.unshift(g);post(g.id,{t:'sys',text:`Tu as créé le groupe avec ${d.members.map(pname).join(', ')}`});S.stack.pop();go('chat',{id:g.id});setTimeout(()=>askBot(g.id),900)},
 copy:d=>{const v=d.v,fb=()=>{try{const t=document.createElement('textarea');t.value=v;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(t);t.select();t.setSelectionRange(0,v.length);document.execCommand('copy');t.remove()}catch(e){}};try{if(navigator.clipboard&&isSecureContext)navigator.clipboard.writeText(v).catch(fb);else fb()}catch(e){fb()}toast('Lien copié')},
 shareNative:d=>{const v=d.v;try{if(navigator.share){navigator.share({title:'Sorto',text:d.t||'',url:v}).catch(()=>{});return}}catch(e){}ACT.copy({v})},
 /* profil */
 vis:d=>{me().vis[d.k]=!me().vis[d.k];toast(me().vis[d.k]?'Visible publiquement':'Visible par toi seul');render()},
 renameOk:()=>{const u=me(),f=$('#first2').value.trim(),l=$('#last2').value.trim(),v=$('#pseudo2').value.trim();u.first=f;u.last=l;u.name=v||f||u.name;u.nameSet=!!v;S.sheet=null;render();toast('Profil mis à jour')},
 follow:d=>{S.following.has(d.id)?S.following.delete(d.id):S.following.add(d.id);render()},
 frTab:d=>{top().tab=d.v;render()},
 albumPub:d=>{const al=S.albums.find(x=>x.id===d.id);al.pub=!al.pub;render()},
 albumComment:d=>{const v=$('#alC').value.trim();if(!v)return;S.albums.find(x=>x.id===d.id).comments.push({who:'me',txt:v});render()},
 prefT:d=>{const p=top().d[d.k],i=p.indexOf(d.v);i>=0?p.splice(i,1):p.push(d.v);if(d.k==='themes')top().d.avoid=top().d.avoid.filter(x=>x!==d.v);if(d.k==='avoid')top().d.themes=top().d.themes.filter(x=>x!==d.v);render()},
 prefPmr:()=>{top().d.pmr=!top().d.pmr;render()},prefCrowd:d=>{top().d.crowd=d.v;render()},
 prefSave:()=>{const d=top().d;if(!d.themes.length||!d.transports.length)return toast('Choisis au moins un type de sortie et un transport');Object.assign(me(),{themes:d.themes,avoid:d.avoid,transports:d.transports,maxDist:+d.maxDist,budget:+d.budget,pmr:d.pmr,crowd:d.crowd});S.stack.pop();toast('Préférences enregistrées : recommandations mises à jour');render()},
 tgNotif:d=>{S.settings.notif[d.k]=!S.settings.notif[d.k];render()},
 tgSet:d=>{S.settings[d.k]=!S.settings[d.k];if(d.k==='shareLoc')toast(S.settings.shareLoc?'Localisation partagée avec tes amis':'Localisation privée');render()},
 setTheme:d=>{S.settings.theme=d.v;try{localStorage.setItem('sorto.theme',d.v)}catch(e){}if(MAP){if(S.map.style!=='satellite')S.map.style=isDark()?'sombre':'clair';drawBase(MAP,BASE,S.map.style)}render();toast(d.v==='dark'?'Mode sombre activé':d.v==='light'?'Mode clair activé':'Suit le réglage de ton téléphone')},
 cat:d=>{S.filters.theme=S.filters.theme===d.t?null:d.t;render()},
 mood:d=>{S.q='';Object.keys(S.filters).forEach(k=>S.filters[k]=typeof S.filters[k]==='boolean'?false:null);if(d.q)S.q=d.q;if(d.t)S.filters.theme=d.t;if(d.p!=null&&d.p!=='')S.filters.price=+d.p;render();$('#view').scrollTop=0},
 unblock:d=>{S.blocked.delete(d.id);render()},
 reportSend:()=>{S.sheet=null;toast('Signalement envoyé, merci : notre équipe va vérifier');renderSheet()},
 block:d=>{S.blocked.add(d.who);S.sheet=null;toast(`${F[d.who]?.name||d.who} est bloqué·e`);render()},
 resetDemo:()=>{location.reload()}
};
const INP={
 q:el=>{S.q=el.value;render()},
 obRange:el=>{S.ob.a[el.dataset.k]=+el.value;render()},
 pseudo:el=>{const u=me();u.nameSet=!!el.value.trim();u.name=el.value.trim()||u.first||'Moi'},
 obFirst:el=>{const u=me();u.first=el.value.trim();if(!u.nameSet){u.name=u.first||'Moi';const p=$('#pseudo');if(p)p.value=u.first}const b=document.querySelector('.ob-foot .btn');if(b)b.disabled=!u.first},
 obLast:el=>{me().last=el.value.trim()},
 rvTxt:el=>{top().d.txt=el.value},
 draft:el=>{S.draft[el.dataset.g]=el.value},
 noQ:el=>{top().d.q=el.value;render()},noDate:el=>{top().d.date=el.value},noTime:el=>{top().d.time=el.value},
 ngName:el=>{top().d.name=el.value;const b=document.querySelector('[data-a=ngCreate]');if(b)b.disabled=!(el.value.trim()&&top().d.members.length)},
 prDate:el=>{S.sheet.d.date=el.value},bkDate:el=>{S.sheet.d.date=el.value},bkTime:el=>{S.sheet.d.time=el.value},prTime:el=>{S.sheet.d.time=el.value},
 pollQ:el=>{S.sheet.d.q=el.value},stAct:el=>{S.sheet.d.act=el.value;renderSheet()},
 frQ:el=>{top().q=el.value;render()},alC:()=>{},
 prefR:el=>{const d=top().d;d[el.dataset.k]=+el.value;$('#'+el.dataset.o).textContent=el.dataset.k==='budget'?BUDGETS[+el.value][0]:el.value}
};
const readFiles=(files,cb)=>{[...files].slice(0,6).forEach(f=>{const r=new FileReader();r.onload=()=>cb(r.result,f);r.readAsDataURL(f)})};
const CH={
 verPhoto:el=>readFiles(el.files,src=>{const d=top().d;d.ver='photo';d.imgs.push(src);toast('Photo sur place ajoutée : avis vérifié');render()}),
 rvImg:el=>readFiles(el.files,src=>{top().d.imgs.push(src);render()}),
 storyImg:el=>readFiles(el.files,src=>{S.sheet.d.img=src;renderSheet()}),
 albumAdd:el=>readFiles(el.files,src=>{toast('Photo ajoutée à l\'album (aperçu local)');const al=S.albums.find(x=>x.id===el.dataset.id);al.photos.push(src);render()})
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const f=ACT[el.dataset.a];if(!f)return;if(el.tagName==='A')e.preventDefault();e.stopPropagation();f(el.dataset,el,e)});
document.addEventListener('input',e=>{const f=INP[e.target.dataset.in];if(f)f(e.target)});
document.addEventListener('change',e=>{const f=CH[e.target.dataset.ch];if(f)f(e.target);if(e.target.dataset.in==='stAct')INP.stAct(e.target)});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='chatIn'){e.preventDefault();ACT.send({g:e.target.dataset.g});return}
 if(e.key==='Enter'&&e.target.matches('[tabindex][data-a]')){e.target.click();return}
 if(e.key==='Escape'){if(S.story)ACT.storyClose();else if(S.sheet)ACT.closeSheet();else if(S.stack.length)ACT.back()}
 if(top()&&top().v==='act'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&!/INPUT|TEXTAREA/.test(e.target.tagName))ACT.carNav({d:e.key==='ArrowRight'?1:-1})
});
new MutationObserver(()=>{applyTheme()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme)}catch(e){}
obLoad();
/* Consentement : seules les polices Google Fonts en dépendent */
function loadFonts(){if(document.getElementById('gf'))return;const l=document.createElement('link');l.id='gf';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Unbounded:wght@600;700;800&display=swap';document.head.appendChild(l)}
function getConsent(){try{return localStorage.getItem('sorto.consent')}catch(e){return null}}
function setConsent(v){try{localStorage.setItem('sorto.consent',v)}catch(e){}if(v==='yes')loadFonts();const b=document.getElementById('consent');if(b)b.remove();toast(v==='yes'?'Polices activées':'Choix enregistré')}
function confirmWipe(){return true}
function showConsent(force){if(!force&&getConsent())return;let b=document.getElementById('consent');if(!b){b=document.createElement('div');b.id='consent';document.body.appendChild(b)}
 b.innerHTML=`<div class="card pad stack" role="dialog" aria-label="Cookies et confidentialité"><p class="small"><b>Pas de pub, pas de pistage.</b> Sorto garde tes préférences dans ton navigateur. On aimerait juste charger les polices Google Fonts (ton adresse IP est alors transmise à Google).</p><div class="row wrap" style="gap:8px"><button class="btn sm" data-a="consent" data-v="yes">Accepter</button><button class="btn sm ghost" data-a="consent" data-v="no">Refuser</button><button class="btn sm flat link" data-a="page" data-v="privacy">En savoir plus</button></div></div>`}
if(getConsent()==='yes')loadFonts();
try{if(S.onboarded)showConsent(false)}catch(e){}
/* Appli installable */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.__bip=e});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
/* Liens partagés : #a/<lieu> ouvre la fiche, #o/<sortie> ouvre la sortie (après le test, ou directement en mode démo) */
function openHash(){const h=(location.hash||'').slice(1).split('/');if(h[0]==='g'&&h[1]){const g=S.groups.find(x=>x.code===h[1]);if(g&&S.onboarded){S.tab='chats';S.stack=[{v:'chat',id:g.id}]}else setTimeout(()=>toast(g?'Termine le test pour rejoindre le groupe':'Invitation reçue : fais le test, ton ami t\'ajoutera au groupe'),800)}else if(h[0]==='a'&&A[h[1]]){S.onboarded=true;S.stack=[{v:'act',id:h[1]}]}else if(h[0]==='o'&&O(h[1])){S.onboarded=true;S.stack=[{v:'outing',id:h[1]}]}}
try{openHash();addEventListener('hashchange',()=>{openHash();render()})}catch(e){}
window.ACT=ACT;window.SH=SH;
render();
}
