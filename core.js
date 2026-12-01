/* Sorto — état, logique métier (compatibilité, trajets, fréquentation), données de démo */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rad=x=>x*Math.PI/180;
function km(p,q){const R=6371,dl=rad(q[0]-p[0]),dg=rad(q[1]-p[1]);const h=Math.sin(dl/2)**2+Math.cos(rad(p[0]))*Math.cos(rad(q[0]))*Math.sin(dg/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const here=()=>S.map.loc?S.map.loc:HOME;
const distA=a=>km(here(),[a.lat,a.lng]);
const fmtKm=d=>d<1?Math.round(d*1000/10)*10+' m':(d<10?d.toFixed(1):Math.round(d)+'').replace('.',',')+' km';
const fmtMin=m=>m<60?Math.max(1,Math.round(m))+' min':Math.floor(m/60)+' h '+String(Math.round(m%60)).padStart(2,'0');
const euro=p=>p===0?'Gratuit':(Number.isInteger(p)?p:p.toFixed(2).replace('.',','))+' €';
const plvl=p=>p===0?0:p<=10?1:p<=25?2:3;const PL=['Gratuit','€','€€','€€€'];
const DAYS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MONTHS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const dkey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pdate=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const fdate=s=>{const d=typeof s==='string'?pdate(s):s;return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const NOW=new Date();const TODAY=new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate());
const nextDow=(dow)=>{let d=addDays(TODAY,1);while(d.getDay()!==dow)d=addDays(d,1);return d};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function isOpen(a,d=new Date()){if(a.season)return false;if(a.ev){const s=pdate(a.ev[0]),e=pdate(a.ev[1]||a.ev[0]);if(TODAY<s||TODAY>e)return false}if(a.closed.includes(d.getDay()))return false;const h=d.getHours()+d.getMinutes()/60,[o,c]=a.hours;if(o===0&&c===24)return true;return c>o?h>=o&&h<c:h>=o||h<c}
const hh=h=>{h=h%24;const m=Math.round(h%1*60);return Math.floor(h)+' h'+(m?' '+String(m).padStart(2,'0'):'')};
const hoursTxt=a=>a.season?a.season:(a.hours[0]===0&&a.hours[1]===24?'Accès libre 24 h/24':`${hh(a.hours[0])} – ${hh(a.hours[1])}`)+(a.closed.length?` · fermé le ${DAYS[a.closed[0]]}`:'');
function crowdNow(a){if(!isOpen(a))return 4;const d=new Date(),h=d.getHours(),we=[0,6].includes(d.getDay());let c=a.crowd+(we?12:-6);if(['nightlife','event'].includes(a.theme))c+=h>=21||h<2?12:-15;else c+=h>=14&&h<=18?8:h<10?-14:0;return clamp(Math.round(c),5,97)}
const crowdLbl=c=>c<8?'Fermé':c<30?'Calme':c<55?'Modéré':c<78?'Animé':'Bondé';

/* ---- État ---- */
const S={
 onboarded:false,ob:{step:0,a:{calme:null,with:null,moment:null,etudiant:null,spont:null,groupe:null,nouv:null,pleinair:55,types:[],crit:{},avoid:[],transports:['pied','tc'],dist:20,budget:2,pmr:null,crowd:null},anim:false},
 user:{id:'me',name:'Moi',first:'',last:'',avatar:AV({face:'rond',skin:1,hair:'frange',hairC:1,eyes:'rieurs',outfit:'mariniere',outfitC:0,acc:'solaires',bg:0}),profile:'explorateur',traits:{ambiance:55,spontane:60,social:60,curiosite:70,pleinair:70},themes:[],crit:{},avoid:[],transports:['pied','tc'],maxDist:20,budget:2,pmr:false,crowd:'modere',home:HOME,vis:{traits:true,prefs:false,map:true,stats:true},with:'amis',moment:'aprem',student:false},
 mode:'solo',modeG:'g1',favView:{mode:'list',th:null},notifRead:new Set(),
 tab:'home',stack:[],sheet:null,story:null,
 favs:new Set(['sugiton','caumont','rooftop-joliette','terre-mistral','vallon-auffes']),
 cols:[{id:'c1',name:"Sorties d'été",ids:['sugiton','vallon-auffes']},{id:'c2',name:'Avec les potes',ids:['rooftop-joliette','terre-mistral']}],
 visited:{mucem:5,ndg:4,'chateau-if':5,'cours-julien':4,'sainte-victoire':5,catalans:4,friche:4,panier:4,pinede:5},
 likedPhotos:new Set(),userPhotos:{},
 filters:{theme:null,price:null,dist:null,transport:null,rating:null,open:false,safe:false,pmr:false},q:'',
 cmp:{on:false,ids:[]},loaded:false,
 map:{style:'clair',themes:new Set(),f:{price:null,dist:null,rating:null,open:false,safe:false,pmr:false},sel:null,strip:'open',stripTheme:null,loc:null,favOnly:false},
 settings:{notif:{events:true,promos:true,rappels:true},shareLoc:false,theme:(()=>{try{return localStorage.getItem('sorto.theme')||'light'}catch(e){return 'light'}})(),offline:false,public:true},
 following:new Set(['lea','sami','ines','yanis','chloe']),blocked:new Set(),
 savedRoutes:[],draft:{},chatScroll:true,typing:null
};
const me=()=>S.user;
const person=id=>id==='me'?S.user:F[id];
const pname=id=>id==='me'?'toi':F[id]?F[id].name:id;
const pav=(id,sz)=>avatar(person(id)?.avatar,sz);

/* ---- Compatibilité ---- */
function score(a,p){
 let s=56;const t=p.traits;const ti=p.themes.indexOf(a.theme);
 if(ti>=0)s+=[27,23,20,17,15,13,12,11,10,10][ti];else if(a.theme==='event'&&p.themes.includes('nightlife'))s+=10;
 if(p.crit&&p.crit[a.theme]&&p.crit[a.theme]===a.sub)s+=7;
 if(p.avoid.includes(a.theme))s-=26;
 const mp=BUDGETS[p.budget][1];if(a.price<=mp)s+=6;else s-=Math.min(18,(a.price-mp)/2+4);
 const d=km(p.home||HOME,[a.lat,a.lng]);if(d<=p.maxDist)s+=5;else s-=Math.min(18,(d-p.maxDist)/2+3);
 if(p.pmr&&!a.pmr)s-=22;
 s+=a.indoor?(50-t.pleinair)/10:(t.pleinair-50)/10;
 if(['nightlife','event'].includes(a.theme))s+=(t.ambiance-50)/10;
 if(p.crowd==='calme'&&a.crowd>70)s-=7;
 s+=(a.rating-4.3)*10;if(a.rating<2)s-=30;
 const W={seul:{culture:4,nature:4,detente:4,creatif:4,jeux:-8},couple:{resto:4,detente:4,nightlife:3},famille:{nature:4,plage:4,culture:3,nightlife:-10},amis:{jeux:4,nightlife:4,resto:3,event:3}}[p.with];if(W&&W[a.theme])s+=W[a.theme];
 if(p.moment)s+=moments(a).includes(p.moment)?5:-5;
 if(p.student&&a.student)s+=4;
 if(!p.transports.some(x=>x==='voiture'||x==='covoit')&&d>8&&!(a.tc&&p.transports.includes('tc')))s-=10;
 return clamp(Math.round(s),18,98);
}
const MOMENTS=[['matin','Matin',10.5],['aprem','Après-midi',15.5],['soir','Soirée',20.5],['nuit','Nuit',23.5]];
function moments(a){if(a.season)return[];const[o,c]=a.hours;return MOMENTS.filter(([k,l,h])=>{if(o===0&&c===24)return k!=='nuit'||['nightlife','event','plage'].includes(a.theme);return c>o?h>=o&&h<c:h>=o||h<c}).map(m=>m[0])}
const userEff=()=>{const u=S.user;return Object.assign({},u,{with:S.mode==='solo'?'seul':(u.with==='seul'?'amis':u.with)})};
const compat=a=>score(a,userEff());
const modeScore=a=>S.mode==='amis'&&G(S.modeG)?groupScore(a,G(S.modeG).members).g:compat(a);
function groupScore(a,members){const sc=members.map(m=>({m,s:score(a,m==='me'?Object.assign({},S.user,{with:'amis'}):person(m))}));const avg=sc.reduce((x,y)=>x+y.s,0)/sc.length,mn=Math.min(...sc.map(x=>x.s));return{g:Math.round(avg*.7+mn*.3),sc}}
function botReco(members,exclude=[]){
 const cands=ACTS.filter(a=>a.rating>=3&&!a.season&&!exclude.includes(a.id)).map(a=>({a,...groupScore(a,members)})).sort((x,y)=>y.g-x.g);
 const out=[],themes=new Set();for(const c of cands){if(themes.has(c.a.theme))continue;themes.add(c.a.theme);out.push(c);if(out.length===3)break}
 return out.map(c=>{const likes=c.sc.filter(x=>x.s>=68).map(x=>`${x.m==='me'?'toi':F[x.m].name} (${PROFILES[person(x.m).profile].short})`);const minB=Math.min(...members.map(m=>BUDGETS[person(m).budget][1]));const poor=members.find(m=>BUDGETS[person(m).budget][1]===minB);const nocar=members.filter(m=>!person(m).transports.some(x=>x==='voiture'||x==='covoit')).map(pname);const avgD=members.reduce((s,m)=>s+km(person(m).home||HOME,[c.a.lat,c.a.lng]),0)/members.length;
  const why=[likes.length?`plaît à ${likes.join(', ').replace(/, ([^,]*)$/,' et $1')}`:'bon compromis pour tout le monde',c.a.price<=minB?`dans le budget de tout le monde (${minB===0?'gratuit':'≤ '+minB+' €'} pour ${pname(poor)})`:`${euro(c.a.price)} : un peu au-dessus du budget de ${pname(poor)}`,c.a.tc&&nocar.length?`accessible en ${c.a.tc[1]} pour ${nocar.join(' et ')} (sans voiture)`:`${fmtKm(avgD)} en moyenne depuis chez vous`];
  return{id:c.a.id,g:c.g,sc:c.sc,why}});
}
function pairCompat(p,q){const d=TRAITS.reduce((s,[k])=>s+Math.abs(p.traits[k]-q.traits[k]),0)/TRAITS.length;const shared=p.themes.filter(t=>q.themes.includes(t)).length;return clamp(Math.round(100-d+shared*6-8),20,99)}

/* ---- Trajets ---- */
function routes(a,from=here()){
 const d=km(from,[a.lat,a.lng]),R=[];
 if(d<=6)R.push({k:'pied',ic:'walk',label:'À pied',min:d*1.3/4.8*60,price:0,line:'Itinéraire piéton, trottoirs larges'});
 if(d<=30)R.push({k:'velo',ic:'bike',label:'Vélo',min:d*1.25/15*60+3,price:0,line:d<8?'Pistes cyclables · station Le Vélo à 200 m':'Itinéraire cyclable, dénivelé modéré'});
 if(d<=10)R.push({k:'trott',ic:'scooter',label:'Trottinette',min:d*1.25/14*60+2,price:+(1+.25*(d*1.25/14*60)).toFixed(2),line:'Trottinette en libre-service'});
 if(a.tc){const[m,l,s,extra,pr]=a.tc;R.push({k:'tc',ic:{metro:'metro',tram:'tram',train:'train',boat:'boat'}[m]||'bus',label:{metro:'Métro RTM',tram:'Tram RTM',train:'TER',boat:'Navette maritime'}[m]||(/Car 50|110/.test(l)?'Car Aix-Marseille':'Bus RTM'),min:d*1.35/22*60+8+extra,price:pr,line:`${l} · arrêt ${s}`})}
 R.push({k:'voiture',ic:'car',label:d>15?'Voiture sans péage':'Voiture',min:d*1.3/40*60+7,price:+(d*.14+(a.city==='Marseille'?3:2)).toFixed(2),line:`Parking : ${a.park}`});
 if(d>15)R.push({k:'voiture',ic:'car',label:'Voiture avec péage',min:d*1.15/72*60+7,price:+(d*.2+2).toFixed(2),line:'Par autoroute (A51 / A50), péage inclus'});
 if(d>8)R.push({k:'covoit',ic:'carpool',label:'Covoiturage',min:d*1.3/45*60+12,price:+(d*.07).toFixed(2),line:`${2+Math.round(d)%3} trajets proposés aujourd'hui`});
 const minT=Math.min(...R.map(r=>r.min)),paid=R.filter(r=>r.price>0),minP=paid.length?Math.min(...paid.map(r=>r.price)):null;
 R.forEach(r=>{r.b=[];if(r.min===minT)r.b.push('fast');if(r.price===0)r.b.push('free');else if(r.price===minP)r.b.push('cheap')});
 return R.sort((x,y)=>x.min-y.min);
}
function bestRouteFor(a,p){const R=routes(a,p.home||HOME);const ok=R.filter(r=>p.transports.includes(r.k));return(ok.length?ok:R)[0]}

/* ---- Avis générés ---- */
const CRIT=[['ambiance','Ambiance'],['prix','Rapport qualité/prix'],['acces','Accessibilité / transport'],['secu','Sécurité'],['proprete','Propreté'],['accueil','Accueil']];
const RTAGS=['Idéal entre amis','En couple','Bon plan','Instagrammable','En famille','Au calme','Coucher de soleil','Sportif'];
const RTXT={good:["Super moment, on a adoré l'ambiance !","Exactement ce qu'on cherchait, on reviendra.","Une vraie pépite, mention spéciale pour la vue.","Accueil top et lieu magnifique.","Parfait pour une après-midi entre potes."],mid:["Sympa mais beaucoup de monde le week-end.","Bien, mais un peu cher pour ce que c'est.","Agréable, prévoir d'y aller tôt.","Correct, sans plus ce jour-là."],bad:["Accueil froid et endroit pas très propre.","Déçu, on ne s'est pas sentis très à l'aise.","Trop bruyant et service très long."]};
function genReviews(a){
 const r=rng('rev'+a.id),n=3+Math.floor(r()*4),out=[];const ppl=[...OTHERS,'lea','sami','ines','yanis','chloe'];
 for(let i=0;i<n;i++){const who=ppl[Math.floor(r()*ppl.length)];let st=clamp(Math.round(a.rating+(r()-.55)*2),1,5);const c={};CRIT.forEach(([k])=>c[k]=clamp(st+Math.round((r()-.5)*2),1,5));if(a.rating<2)st=Math.min(st,2);
  out.push({id:a.id+'-r'+i,who,stars:st,c,tags:[RTAGS[Math.floor(r()*RTAGS.length)]].concat(r()>.6?[RTAGS[Math.floor(r()*RTAGS.length)]]:[]).filter((x,j,arr)=>arr.indexOf(x)===j),txt:(st>=4?RTXT.good:st>=3?RTXT.mid:RTXT.bad)[Math.floor(r()*5)%(st>=4?5:st>=3?4:3)],days:1+Math.floor(r()*80),photos:r()>.55?1+Math.floor(r()*2):0,verified:r()>.15,likes:Math.floor(r()*40)})}
 if(S.visited[a.id]){const st=S.visited[a.id];out.unshift({id:a.id+'-me',who:'me',stars:st,c:Object.fromEntries(CRIT.map(([k])=>[k,st])),tags:['Idéal entre amis'],txt:st>=5?'Incroyable, je recommande à 100 % !':'Très chouette sortie, à refaire.',days:20+Math.floor(r()*90),photos:1,verified:true,likes:5})}
 return out;
}
const REV={};const reviewsOf=id=>(REV[id]||(REV[id]=genReviews(A[id]))).filter(x=>!S.blocked.has(x.who));
function ratingOf(id){const a=A[id],mine=(REV[id]||[]).filter(x=>x.fresh);if(!mine.length)return a.rating;const t=a.rating*a.nRev+mine.reduce((s,x)=>s+x.stars,0);return Math.round(t/(a.nRev+mine.length)*10)/10}
function photosOf(a){
 const list=(S.userPhotos[a.id]||[]).map(p=>Object.assign(p,{l:p.likes+(S.likedPhotos.has(p.id)?1:0)}));list.sort((x,y)=>y.l-x.l);
 const d0={id:a.id+'d0',seed:'d0',by:null,likes:0,l:0};
 const more=(PHOTOS[a.id]&&PHOTOS[a.id].more||[]).map((m,i)=>({id:a.id+'m'+i,seed:'m'+i,by:null,real:m,l:0}));
 return PHOTOS[a.id]?[d0].concat(more,list):list.length?list:[d0];
}

/* ---- Groupes, messages, sorties ---- */
const t0=Date.now();const ago=m=>t0-m*60000;
const sat=nextDow(6),sun=nextDow(0),fri=nextDow(5);
const S_OUT=[
 {id:'o1',act:'sugiton',date:dkey(sat),time:'09:00',gid:'g1',by:'lea',rsvp:{me:null,lea:'y',sami:'n',yanis:'y'},note:'RDV arrêt Luminy, prévoir 2 L d\'eau',exp:[{who:'yanis',label:'Essence (voiture depuis Aubagne)',amount:18},{who:'lea',label:'Pique-nique',amount:24}]},
 {id:'o2',act:'caumont',date:dkey(addDays(fri,7)),time:'15:00',gid:'g2',by:'chloe',rsvp:{me:'y',ines:'p',chloe:'y',lea:'y'},note:'Puis café aux Deux Garçons ?',exp:[]}
];
S.outings=S_OUT;
S.groups=[
 {id:'g1',name:'Les Calanquais',emoji:'🌊',color:'#CFE3FF',members:['me','lea','sami','yanis'],unread:0,code:'ab12cd',
  msgs:[
   {id:1,t:'text',from:'lea',text:'Qui est chaud pour Sugiton ce week-end ?',at:ago(1500),re:{'🔥':['yanis','sami']}},
   {id:2,t:'text',from:'sami',text:"Moi si on ne part pas à 6 h du mat'",at:ago(1490),re:{'😂':['lea']}},
   {id:3,t:'act',from:'yanis',act:'sugiton',at:ago(1480),re:{}},
   {id:4,t:'poll',from:'lea',q:'Samedi on fait quoi ?',opts:[{label:'Calanque de Sugiton',act:'sugiton',v:['lea','yanis']},{label:'Calanque de Sormiou',act:'sormiou',v:['sami']},{label:'Calanque de Marseilleveyre',act:'kayak-pr',v:[]}],at:ago(1470),re:{}},
   {id:5,t:'prop',from:'lea',oid:'o1',at:ago(1400),re:{'👍':['yanis']}},
   {id:6,t:'text',from:'sami',text:"Finalement je bosse samedi matin, je dis non pour cette fois",at:ago(300),re:{'😢':['lea']}},
   {id:7,t:'text',from:'yanis',text:'Je peux prendre 3 personnes en voiture depuis Aubagne',at:ago(42),re:{}}
  ],
  stories:[{who:'yanis',act:'sugiton',rec:true,txt:'Vue de dingue au lever du soleil',seen:false},{who:'sami',act:'borely',rec:true,txt:'Sieste validée',seen:false},{who:'lea',act:'bar-vins-aix',rec:true,txt:'Super sélection de vins, on y retourne',seen:true}]},
 {id:'g2',name:'Aix by Night',emoji:'🌙',color:'#E8DBFF',members:['me','ines','chloe','lea'],unread:2,code:'xk93pz',
  msgs:[
   {id:1,t:'text',from:'ines',text:"Soirée vendredi à La Caravelle ?",at:ago(900),re:{'🎉':['lea']}},
   {id:2,t:'text',from:'chloe',text:"Je préfère d'abord un resto, j'ai repéré un aïoli de compétition",at:ago(880),re:{'😋':['ines','lea']}},
   {id:3,t:'act',from:'chloe',act:'meme-aioli',at:ago(870),re:{}},
   {id:4,t:'prop',from:'chloe',oid:'o2',at:ago(600),re:{}},
   {id:5,t:'text',from:'ines',text:'Je vous dis pour Caumont, peut-être',at:ago(25),re:{}},
   {id:6,t:'text',from:'lea',text:"Après on file au Château de la Gaude !",at:ago(12),re:{}}
  ],
  stories:[{who:'ines',act:'rooftop-joliette',rec:true,txt:'Coucher de soleil + spritz',seen:false},{who:'chloe',act:'meme-aioli',rec:true,txt:'Café en terrasse sur le cours Mirabeau',seen:false}]}
];
const G=id=>S.groups.find(g=>g.id===id);
const O=id=>S.outings.find(o=>o.id===id);
/* Agenda commun : 7 jours × 3 créneaux */
const SLOTS=[['matin','Matin','10:00'],['aprem','Après-midi','15:00'],['soir','Soir','20:00']];
const MEMCOL={me:'#1E6FD9',lea:'#7B4FD6',sami:'#3BA7E0',ines:'#E0457B',yanis:'#2E9E5B',chloe:'#E8702A'};
S.avail={};
function availOf(gid){if(S.avail[gid])return S.avail[gid];const g=G(gid),r=rng('av'+gid),av={};g.members.forEach(m=>{av[m]=[];for(let d=0;d<7;d++){av[m][d]=SLOTS.map((s,k)=>{const day=addDays(TODAY,d).getDay();const we=day===0||day===6;return r()<(we?.78:k===2?.6:.3)})}});
 const iS=(6-TODAY.getDay()+7)%7||7,iD=(7-TODAY.getDay())%7||7;g.members.forEach(m=>{if(iS<7)av[m][iS][0]=true;if(iD<7)av[m][iD][1]=true});return S.avail[gid]=av}
/* Souvenirs */
S.history=[
 {id:'h0',act:'enigme-panier',date:dkey(addDays(TODAY,-3)),gid:'g1',members:['me','lea','yanis','sami'],main:'s0',front:'f0'},
 {id:'h1',act:'chateau-if',date:dkey(addDays(TODAY,-24)),gid:'g1',members:['me','lea','yanis'],main:'s1',front:'f1'},
 {id:'h2',act:'cours-julien',date:dkey(addDays(TODAY,-33)),gid:'g2',members:['me','ines','chloe'],main:'s2',front:'f2'},
 {id:'h3',act:'sainte-victoire',date:dkey(addDays(TODAY,-61)),gid:'g1',members:['me','yanis','sami'],main:'s3',front:'f3'},
 {id:'h4',act:'catalans',date:dkey(addDays(TODAY,-98)),gid:'g1',members:['me','sami','lea','yanis'],main:'s4',front:'f4'},
 {id:'h5',act:'friche',date:dkey(addDays(TODAY,-130)),gid:'g2',members:['me','lea','ines'],main:'s5',front:'f5'},
 {id:'h6',act:'mucem',date:dkey(addDays(TODAY,-150)),gid:null,members:['me','lea'],main:'s6',front:'f6'}
];
S.albums=[{id:'al1',name:'Calanques 2026',pub:true,photos:['sormiou','morgiou','envau','kayak-pr','niolon'],comments:[{who:'lea',txt:'La 2e photo !!'},{who:'yanis',txt:'On y retourne quand ?'}]},{id:'al2',name:'Balades à Aix',pub:false,photos:['mirabeau','aix-yoga','saint-sauveur'],comments:[]},{id:'al3',name:'Expos & musées',pub:true,photos:['mucem','vasarely','caumont','granet'],comments:[{who:'chloe',txt:'Vasarely ça rend trop bien'}]}];
/* Photo d'album : id de lieu (photo libre de droits créditée) ou image importée par l'utilisateur (data URL) */
function alPh(p){return typeof p==='string'&&p.startsWith('data:')?`<img src="${p}" alt="" style="width:100%;height:100%;object-fit:cover">`:A[p]?pic(A[p]):''}
S.stats={outings:14,base:{calanques:7,museums:6,nights:2,restos:3}};

/* Notifications (cloche) */
function notifs(){const n=[],st=S.settings.notif;
 S.outings.filter(o=>!o.done&&o.rsvp.me!=='n').forEach(o=>{const d=Math.round((pdate(o.date)-TODAY)/864e5);if(st.rappels&&d>=0&&d<=3)n.push({id:'r'+o.id,ic:'clock',t:`Rappel : ${A[o.act].name} ${d===0?"aujourd'hui":d===1?'demain':fdate(o.date)} à ${o.time.replace(':',' h ')}`,go:{v:'outing',id:o.id}})});
 S.history.filter(h=>!S.visited[h.act]).forEach(h=>n.push({id:'v'+h.id,ic:'star',t:`Comment c'était, ${A[h.act].name} ? Laisse ton avis vérifié`,go:{v:'review',id:h.act}}));
 S.outings.forEach(o=>Object.entries(o.rsvp).filter(([m,v])=>m!=='me'&&v==='n').forEach(([m])=>n.push({id:'n'+o.id+m,ic:'users',t:`${F[m].name} ne peut pas venir à ${A[o.act].name} : 3 alternatives t'attendent`,go:{v:'outing',id:o.id}})));
 S.groups.filter(g=>g.unread).forEach(g=>n.push({id:'m'+g.id+g.unread,ic:'chat',t:`${g.unread} nouveau${g.unread>1?'x':''} message${g.unread>1?'s':''} dans ${g.name}`,go:{v:'chat',id:g.id}}));
 if(st.events){const e=ACTS.filter(a=>a.ev).sort((x,y)=>compat(y)-compat(x))[0];if(e)n.push({id:'e'+e.id,ic:'music',t:`${e.name} (${evLabel(e)}) : ${compat(e)} % compatible avec toi`,go:{v:'act',id:e.id}})}
 if(st.promos){const p=ACTS.filter(a=>(S.user.student&&a.student)||a.partner).sort((x,y)=>compat(y)-compat(x))[0];if(p)n.push({id:'p'+p.id,ic:'tag',t:`Bon plan : ${p.name} · ${S.user.student&&p.student?p.student:p.promo}`,go:{v:'act',id:p.id}})}
 return n}
function splitExp(o){const ms=Object.keys(o.rsvp).filter(m=>o.rsvp[m]!=='n');const tot=o.exp.reduce((s,e)=>s+e.amount,0),share=ms.length?tot/ms.length:0;const P=o.paid||[];const bal=ms.map(m=>({m,v:o.exp.filter(e=>e.who===m).reduce((s,e)=>s+e.amount,0)-share+P.filter(p=>p.from===m).reduce((s,p)=>s+p.v,0)-P.filter(p=>p.to===m).reduce((s,p)=>s+p.v,0)}));const pos=bal.filter(b=>b.v>.005).map(b=>({...b})),neg=bal.filter(b=>b.v<-.005).map(b=>({...b})),tr=[];
 neg.forEach(d=>{let owe=-d.v;pos.forEach(c=>{if(owe<.005||c.v<.005)return;const x=Math.min(owe,c.v);tr.push({from:d.m,to:c.m,v:x});owe-=x;c.v-=x})});return{tot,share,ms,tr}}
/* Itinéraires et liens de partage */
function gmapsUrl(a){return `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}&travelmode=transit`}
function cmUrl(a){return `https://citymapper.com/directions?endcoord=${a.lat}%2C${a.lng}&endname=${encodeURIComponent(a.name)}&endaddress=${encodeURIComponent(a.addr)}`}

/* Contraste lisible (WCAG AA 4,5:1) : couleur de texte adaptée à un fond donné */
function _lum(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const c=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function _cr(a,b){const x=_lum(a),y=_lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function _mix(h,t,k){h=h.replace('#','');t=t.replace('#','');const r=[0,2,4].map(i=>Math.round(parseInt(h.substr(i,2),16)*(1-k)+parseInt(t.substr(i,2),16)*k));return '#'+r.map(v=>v.toString(16).padStart(2,'0')).join('')}
function inkOn(col,bg){bg=bg||(typeof isDark==='function'&&isDark()?'#121C2E':'#FFFFFF');const to=_lum(bg)>.4?'#000000':'#FFFFFF';let c=col;for(let k=0;k<=1&&_cr(c,bg)<4.6;k+=.05)c=_mix(col,to,k);return c}
function textOn(bg){return _cr('#FFFFFF',bg)>=_cr('#0B1220',bg)?'#FFFFFF':'#0B1220'}
/* Adresse publique de Sorto. Sur Netlify (ou tout vrai domaine), on prend l'adresse du site ; dans l'aperçu Claude, l'adresse de partage de l'artefact. */
const SITE_URL='https://samueldjiane7-beep.github.io/sorto/';
function appBase(){try{const h=location.hostname;if(/^https?:$/.test(location.protocol)&&h&&!/claude|anthropic|usercontent|^localhost$|^127\.|^0\.0\.0\.0$/.test(h))return location.origin+location.pathname}catch(e){}return SITE_URL}
function appLink(hash){const b=appBase();return hash&&b!==SITE_URL?b+'#'+hash:b}
function shortLink(u){return u.replace(/^https?:\/\//,'')}
function waUrl(text){return 'https://wa.me/?text='+encodeURIComponent(text)}
