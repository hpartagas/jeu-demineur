// Règles du jeu, écrans, sauvegarde. Les décors sont dans decors.js.
'use strict';
const VERSION='2.2';
// Deux formats, même proportion de mines (18 %)
const FORMATS={rapide:{w:11,h:22,mines:43},longue:{w:15,h:32,mines:85}};
// tailles possibles d'une partie enregistrée, y compris celles d'avant la version 1.7
const TAILLES={242:[11,22],480:[15,32],364:[13,28],702:[18,39]};
let W,H,N,MINES,CW,K,autour; // K : taille d'une case par rapport à la partie longue
let CH=21,HAUT=0,ech=1; // HAUT : espace au-dessus de la première ligne
const OVALE=86; // hauteur occupée en bas par l’ovale des deux boutons

// ----- sauvegarde sur le téléphone
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('demineur.'+k))??d}catch{return d}};
const ecrire=(k,v)=>{try{v===null?localStorage.removeItem('demineur.'+k):localStorage.setItem('demineur.'+k,JSON.stringify(v))}catch{}};

// ----- partie : mines, cases ouvertes, mines placées par le joueur
let P=null; // {type, mine:[0|1], ouvert:[0|1], place:[0|1], ms, mode}
let nb=[];  // nombre de mines autour de chaque case
function format(t,n){
  const f=FORMATS[t];[W,H]=n?TAILLES[n]:[f.w,f.h];N=W*H;MINES=f.mines;CW=390/W;K=CW/(390/18);
  autour=Array.from({length:N},(_,i)=>{const x=i%W,y=i/W|0,o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&x+a>=0&&x+a<W&&y+b>=0&&y+b<H)o.push((y+b)*W+x+a);return o});
  hauteur();
}
// Taille de départ : une case entière d'espace à gauche, à droite et en haut, et tout le terrain visible au-dessus de l'ovale
let Z0=.9;
const hauteur=()=>{
  Z0=W/(W+2);const e=$('encoche').offsetHeight/ech,bas=HH-OVALE;
  CH=Math.min(24.5*K,Math.max(16*K,(bas-e)/(H+1.5)/Z0));HAUT=e+Math.max(CH*Z0,(bas-e-H*CH*Z0)/2);
};
const compter=m=>autour.map(v=>v.reduce((t,j)=>t+m[j],0));

// Une partie est gardée seulement si elle se termine par le raisonnement, sans jamais deviner, depuis la zone de départ.
// Deux raisonnements suffisent : regarder un chiffre seul, ou comparer deux chiffres proches.
function resoluble(m,n,zone){
  const etat=new Uint8Array(N),liste=[]; // 0 inconnue, 1 ouverte, 2 mine trouvée
  let reste=N-MINES;const ouvre=i=>{if(!etat[i]){etat[i]=1;reste--;liste.push(i)}};
  for(const i of zone)ouvre(i);
  for(let avance=true;avance&&reste;){
    avance=false;const vue=new Map;
    for(let k=0;k<liste.length;k++){
      const i=liste[k],u=[];let r=n[i];for(const j of autour[i])if(etat[j]===2)r--;else if(!etat[j])u.push(j);
      if(!u.length)continue;
      if(!r){u.forEach(ouvre);avance=true}else if(r===u.length){for(const j of u)etat[j]=2;avance=true}else vue.set(i,[u,r]);
    }
    if(avance)continue;
    for(const[i,[u,r]]of vue){
      for(let dy=-2;dy<3;dy++)for(let dx=-2;dx<3;dx++){
        const x=i%W+dx,y=(i/W|0)+dy;if(x<0||y<0||x>=W||y>=H||!(dx||dy))continue;
        const v=vue.get(y*W+x);if(!v)continue;
        const seul=u.filter(j=>!v[0].includes(j));if(r-v[1]!==seul.length)continue;
        const sur=v[0].filter(j=>!u.includes(j));if(!seul.length&&!sur.length)continue;
        for(const j of seul)etat[j]=2;sur.forEach(ouvre);avance=true;break;
      }
      if(avance)break;
    }
  }
  return !reste;
}

// Tirage au hasard jusqu'à trouver une seule zone de 16 à 20 cases, qui ne soit pas un simple rectangle
function creer(type){
  format(type);
  let secours=null;
  for(let essai=0;essai<20000;essai++){
    const m=new Array(N).fill(0);for(let k=0;k<MINES;){const i=Math.random()*N|0;if(!m[i]){m[i]=1;k++}}
    const n=compter(m),vu=new Set,zones=[];
    for(let i=0;i<N;i++){
      if(m[i]||n[i]||vu.has(i))continue;
      const z=new Set([i]),pile=[i];while(pile.length){const q=pile.pop();vu.add(q);if(!n[q])for(const j of autour[q])if(!z.has(j)){z.add(j);pile.push(j)}}
      if(z.size<16||z.size>20)continue;
      const X=[...z].map(q=>q%W),Y=[...z].map(q=>q/W|0),h=Math.min(...Y),b=Math.max(...Y);
      if(!resoluble(m,n,z))continue;
      if(h<3||b>H-5){secours=secours||[m,z];continue}
      if((Math.max(...X)-Math.min(...X)+1)*(b-h+1)>z.size)zones.push(z);else secours=[m,z];
    }
    if(zones.length)return partie(type,m,zones[Math.random()*zones.length|0]);
  }
  return secours?partie(type,...secours):creer(type);
}
const partie=(type,mine,z)=>({type,mine,ouvert:mine.map((_,i)=>z.has(i)?1:0),place:new Array(N).fill(0),ms:0,mode:1});

function ouvrir(i){const pile=[i];while(pile.length){const q=pile.pop();if(P.ouvert[q]||P.place[q]||P.mine[q])continue;P.ouvert[q]=1;if(!nb[q])pile.push(...autour[q])}}
const gagne=()=>P.ouvert.every((o,i)=>o||P.mine[i]);

// Un appui sur une case. Renvoie 'erreur' si une mine allait s'ouvrir : rien ne change alors.
function jouer(i){
  if(P.ouvert[i]){
    if(!nb[i])return;
    const v=autour[i].filter(j=>!P.ouvert[j]),libres=v.filter(j=>!P.place[j]);
    if(v.length-libres.length!==nb[i])return;
    if(libres.some(j=>P.mine[j])||v.some(j=>P.place[j]&&!P.mine[j]))return'erreur';
    if(!libres.length)return;
    libres.forEach(ouvrir);
  }else if(P.mode)P.place[i]^=1;
  else if(P.place[i])return;
  else if(P.mine[i])return'erreur';
  else ouvrir(i);
  garder();
  return gagne()?'gagne':'ok';
}

// ----- chronomètre : ne tourne que pendant le jeu, écran allumé
let depuis=0;
const chrono=()=>{if(!depuis&&P&&ecran==='partie'&&!document.hidden)depuis=performance.now()};
const pause=()=>{if(depuis){P.ms+=performance.now()-depuis;depuis=0}};
function garder(){if(!P||ecran==='victoire'||ecran==='fini')return;if(depuis){pause();chrono()}ecrire('partie',{t:P.type,m:P.mine.join(''),o:P.ouvert.join(''),p:P.place.join(''),ms:Math.round(P.ms),mode:P.mode})}
function charger(){const s=lire('partie',null);if(!s)return null;const type=FORMATS[s.t]?s.t:'longue',n=String(s.m).length,t=q=>typeof q==='string'&&q.length===n?[...q].map(Number):null;if(!TAILLES[n]||!t(s.m)||!t(s.o)||!t(s.p))return null;return{type,mine:t(s.m),ouvert:t(s.o),place:t(s.p),ms:+s.ms||0,mode:s.mode?1:0}}
const heure=ms=>{const s=Math.round(ms/1000),h=s/3600|0,m=(s/60|0)%60,r=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${r}`:`${m}:${r}`};

// ----- dessin du terrain
const toile=$('terrain'),g=toile.getContext('2d');
let Z=Z0,ZX=0,ZY=0;
function dessiner(){
  g.setTransform(DP,0,0,DP,0,0);g.clearRect(0,0,390,HH);if(!P)return;
  g.setTransform(DP*Z,0,0,DP*Z,DP*ZX,DP*ZY);
  const x0=Math.max(0,Math.floor(-ZX/Z/CW)),x1=Math.min(W-1,Math.floor((390-ZX)/Z/CW)),y0=Math.max(0,Math.floor(-ZY/Z/CH)),y1=Math.min(H-1,Math.floor((HH-ZY)/Z/CH));
  g.font=15*K+'px Roboto,system-ui,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
  g.fillStyle='#fcf9ef';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(P.ouvert[y*W+x])g.fillRect(x*CW,y*CH,CW+.35,CH+.35);
  g.fillStyle='#000';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if(P.ouvert[i]&&nb[i])g.fillText(nb[i],(x+.5)*CW,(y+.5)*CH+5.2*K)}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(P.place[y*W+x])mine(x,y);
  const t=1/Z;g.strokeStyle='#000';g.lineWidth=t;g.strokeRect(-t/2,-t/2,W*CW+t,H*CH+t); // trait noir fin : les limites du terrain
}
function mine(x,y){
  g.fillStyle='#8cc0e2';g.fillRect(x*CW+.4,y*CH+.4,CW-.8,CH-.8);
  g.save();g.translate((x+.5)*CW,(y+.5)*CH);g.scale(K,K);
  g.strokeStyle='#1b2024';g.lineWidth=1.5;g.lineCap='round';g.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/4,c=Math.cos(a)*7,s=Math.sin(a)*7;g.moveTo(-c,-s);g.lineTo(c,s)}g.stroke();
  const d=g.createRadialGradient(-1.2,-2.4,0,-1.2,-2.4,7.5);d.addColorStop(0,'#aab4bb');d.addColorStop(.28,'#59636b');d.addColorStop(.7,'#23292e');d.addColorStop(1,'#101315');g.fillStyle=d;g.beginPath();g.arc(0,0,5,0,7);g.fill();
  g.rotate(-.42);g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-.3,-3,1.6,.9,0,0,7);g.fill();g.restore();
}

// ----- doigts : toucher, déplacer, zoomer à deux doigts (molette sur PC)
const ZMAX=3.5;
function zoom(z,x,y){
  Z=Math.min(ZMAX,Math.max(Z0,z));
  const m=3*CW*Z*Math.min(1,(Z-Z0)/.25),bas=HH-OVALE-CH*Z0/2-H*CH*Z; // agrandi : 3 cases de marge tout autour du terrain
  const l=390-390*Z,c0=Math.max(0,l)/2;ZX=Math.min(c0+m,Math.max((l<0?l:c0)-m,x));ZY=Math.min(HAUT+m,Math.max(Math.min(bas,HAUT)-m,y));
  if(!dem)dem=requestAnimationFrame(()=>{dem=0;dessiner()});
}
let dem=0;const doigts=new Map;let glisse=0;
const lieu=e=>{const r=$('tel').getBoundingClientRect();return[(e.clientX-r.left)/ech,(e.clientY-r.top)/ech]};
const loin=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])||1;
toile.onpointerdown=e=>{if(e.button)return;if(!doigts.size)glisse=0;const p=lieu(e);doigts.set(e.pointerId,{p,d:p});if(doigts.size>1)glisse=99;try{toile.setPointerCapture(e.pointerId)}catch{}};
toile.onpointermove=e=>{
  const u=doigts.get(e.pointerId);if(!u||vitre)return;const a=u.p,b=lieu(e);
  if(doigts.size===2){const o=[...doigts].find(q=>q[0]!==e.pointerId)[1].p,k=Math.min(ZMAX,Math.max(Z0,Z*loin(b,o)/loin(a,o)))/Z,m=[(a[0]+o[0])/2,(a[1]+o[1])/2],n=[(b[0]+o[0])/2,(b[1]+o[1])/2];zoom(Z*k,n[0]-(m[0]-ZX)*k,n[1]-(m[1]-ZY)*k)}
  else if(doigts.size===1){if(glisse<10){glisse=Math.max(glisse,loin(b,u.d));if(glisse<10)return}zoom(Z,ZX+b[0]-a[0],ZY+b[1]-a[1])}
  u.p=b;
};
toile.onpointerup=toile.onpointercancel=e=>{
  const u=doigts.get(e.pointerId);if(!u)return;const seul=doigts.size===1;doigts.delete(e.pointerId);
  if(!seul||e.type!=='pointerup'||glisse>=10||vitre||ecran!=='partie')return;
  const x=Math.floor((u.d[0]-ZX)/Z/CW),y=Math.floor((u.d[1]-ZY)/Z/CH);if(x<0||y<0||x>=W||y>=H)return;
  const r=jouer(y*W+x);dessiner();
  if(r==='erreur')briser(...u.d);else if(r==='gagne')victoire();
};
toile.addEventListener('wheel',e=>{e.preventDefault();if(vitre)return;const p=lieu(e),k=Math.min(ZMAX,Math.max(Z0,Z*Math.exp(-e.deltaY*.0015)))/Z;zoom(Z*k,p[0]-(p[0]-ZX)*k,p[1]-(p[1]-ZY)*k)},{passive:false});
function mode(m){if(P){P.mode=m;garder()}$('bPelle').setAttribute('aria-pressed',m===0);$('bMine').setAttribute('aria-pressed',m===1)}
$('bPelle').onclick=()=>mode(0);$('bMine').onclick=()=>mode(1);

// ----- erreur : l'écran se fend, tombe, et le jeu réapparaît
let vitre=null;
function briser(x,y){
  const o=document.createElement('canvas');o.width=toile.width;o.height=toile.height;const q=o.getContext('2d');q.drawImage($('fond'),0,0,o.width,o.height);q.drawImage(toile,0,0);
  // l'ovale et ses deux boutons font partie de la vitre
  q.scale(DP,DP);const h=HH-53;q.fillStyle='rgba(255,255,255,.9)';q.beginPath();q.roundRect(124,HH-86,142,66,33);q.fill();
  [['#85c268',161,0],[P.mode?'#5598c9':'#7db4dc',229,1]].forEach(([c,cx,m])=>{const on=P.mode===m;q.save();q.globalAlpha=on?1:.35;q.translate(cx,h);if(!on)q.scale(.86,.86);q.fillStyle=c;q.beginPath();q.arc(0,0,25,0,7);q.fill();q.translate(-16,-16);q.scale(32/24,32/24);
    for(const p of document.querySelectorAll(m?'#bMine path':'#bPelle path')){const t=new Path2D(p.getAttribute('d'));if(p.getAttribute('stroke')){q.strokeStyle='#fff';q.lineCap='round';q.lineWidth=+p.getAttribute('stroke-width');q.stroke(t)}else{q.fillStyle='#fff';q.fill(t)}}q.restore()});
  vitre={o,...casse(x,y)};$('vitre').hidden=false;lancer();
}
function finVitre(){vitre=null;$('vitre').hidden=true;$('vitre').getContext('2d').clearRect(0,0,9999,9999)}

// ----- écrans
// couleur de la barre de l'heure, prise en haut de chaque décor pour s'y fondre
const HAUTS={accueil:[55,191,231],passage:[55,191,231],partie:[148,175,191],fini:[148,175,191],victoire:[125,175,229]};
let haut=''; // couleur actuelle de cette barre
function barre(e,k=0){ // k : avancée du passage de l'eau vers le ciel, par petits paliers
  k=Math.round(lisse(.35,.95,k)*12)/12;const q=HAUTS[e].map((v,i)=>Math.round(v+(HAUTS.partie[i]-v)*k)).join();
  if(q!==haut){haut=q;document.querySelector('meta[name=theme-color]').content='#'+q.split(',').map(v=>(+v).toString(16).padStart(2,'0')).join('')}
}
// Le haut du décor part exactement de la couleur de la barre, puis s'en éloigne peu à peu : aucune limite visible
function fondre(){const d=cf.createLinearGradient(0,0,0,110);d.addColorStop(0,`rgb(${haut})`);d.addColorStop(.06,`rgb(${haut})`);d.addColorStop(.45,`rgba(${haut},.5)`);d.addColorStop(1,`rgba(${haut},0)`);cf.fillStyle=d;cf.fillRect(-400,0,1200,110)}
let ecran='accueil',t0=0,boucle=0;const DUREE=calme?10:3600;
const cf=$('fond').getContext('2d');c=cf;
function va(e){
  if(ecran==='partie'&&e!=='partie'){garder();pause()}
  if(ecran==='fini')P=null;
  ecran=e;t0=performance.now();barre(e);if(vitre&&e!=='partie')finVitre();doigts.clear();
  $('menu').classList.toggle('off',e!=='accueil');$('panneau').hidden=e!=='victoire';
  for(const k of['terrain','ovale'])$(k).classList.toggle('off',e!=='partie');
  if(e==='accueil'){$('reprendre').hidden=!charger();demander(null)}
  if(e==='partie'){dessiner();chrono()}
  lancer();
}
function lancer(){if(!boucle)boucle=requestAnimationFrame(image)}
function image(now){
  boucle=0;const t=calme?1:now/1000,s=Math.max(1,HH/844);
  if(vitre&&boum($('vitre').getContext('2d'),vitre,now))finVitre();
  cf.setTransform(DP*s,0,0,DP*s,DP*195*(1-s),0);
  try{
  if(ecran==='accueil')eau(t,0,0);
  else if(ecran==='passage'){const k=(now-t0)/DUREE;if(k>=1){va('partie');return image(now)}barre('passage',k);sortie(t,k)}
  else if(ecran==='victoire')mouette(t);
  }catch(e){console.warn(e);cf.restore()} // un décor en défaut ne doit jamais figer le jeu
  if(!['accueil','passage','victoire'].includes(ecran)){cf.drawImage(im['mer-gris'],0,0,390,844);fondre();if(!vitre)return} // pendant le jeu, rien ne tourne : la batterie est ménagée
  fondre();
  lancer();
}
function victoire(){
  pause();const cle='temps.'+N, // on ne compare que des parties de même taille
    ms=P.ms,avant=lire(cle,[]).filter(v=>v>0).slice(0,7);ecrire(cle,[Math.round(ms),...avant]);ecrire('partie',null);
  P.mine.forEach((m,i)=>P.place[i]=m);dessiner();ecran='fini';$('ovale').classList.add('off');
  const l=[ms,...avant],max=Math.max(...l);$('duree').textContent=heure(ms);$('temps').innerHTML=l.map(v=>`<div class="l"><i style="width:${Math.max(3,v/max*100)}%"></i><span>${heure(v)}</span></div>`).join('');
  setTimeout(()=>{if(ecran==='fini'){P=null;va('victoire')}},1200); // le temps de voir le terrain terminé
}
// Le geste « Retour » du téléphone ramène à l'accueil
const entrer=()=>{if(history.state?.jeu!==1)history.pushState({jeu:1},'')};
addEventListener('popstate',()=>{if(ecran!=='accueil')va('accueil')});
function commencer(p){format(p.type,p.mine.length);P=p;dernier=p.type;nb=compter(P.mine);mode(P.mode);zoom(Z0,0,HAUT);garder();entrer();va('passage')}
// Une partie est en cours : il faut toucher deux fois le même rond pour l'abandonner
let sur=null,dernier='longue';
function demander(t){sur=t;$('sur').textContent=t?'Abandonner la partie en cours ? Touche encore pour confirmer.':'';for(const k in FORMATS)$(k).classList.toggle('pale',!!t&&t!==k)}
$('reprendre').onclick=()=>{const p=charger();if(p)commencer(p)};
for(const k in FORMATS)$(k).onclick=()=>{if(charger()&&sur!==k)demander(k);else commencer(creer(k))};
$('encore').onclick=()=>commencer(creer(dernier));

// Installations d'avant la version 1.7 (affichage « fullscreen ») : la page demande elle-même le plein écran.
// Les nouvelles gardent l'heure et les boutons du téléphone : rien à demander, donc aucun message de Chrome.
const installe=matchMedia('(display-mode:fullscreen)').matches;
let plein=false;
if(installe&&document.documentElement.requestFullscreen){
  document.addEventListener('click',()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})},true);
  document.addEventListener('fullscreenchange',()=>{
    const avant=plein;plein=!!document.fullscreenElement;taille();setTimeout(taille,300);
    // le geste « Retour » quitte d'abord le plein écran : on revient alors à l'accueil, comme d'habitude
    if(avant&&!plein&&!document.hidden&&ecran!=='accueil'){if(history.state?.jeu===1)history.back();else va('accueil')}
  });
}

// Sortie du jeu ou écran éteint : le temps s'arrête et la partie est enregistrée
document.addEventListener('visibilitychange',()=>{if(document.hidden){garder();pause()}else{chrono();lancer()}});
addEventListener('pagehide',()=>{garder();pause()});addEventListener('pageshow',chrono);
setInterval(()=>{if(depuis)garder()},5000);

function taille(){
  const l=innerWidth,h=innerHeight,larg=Math.min(l,h*390/700);ech=(larg+(larg<l?0:1.6))/390;HH=Math.ceil(h/ech)+1; // dépasse d'un cheveu, pour ne jamais laisser voir un trait en bas
  document.body.style.background=larg<l-1?'#0b2c40':'#577688'; // sur le téléphone : couleur de la bande des boutons du bas
  const depart=Z===Z0;hauteur();if(depart)Z=Z0;DP=Math.min(3,Math.max(1,ech*(devicePixelRatio||1)));
  const s=$('tel').style;s.height=HH+'px';s.transform=`scale(${ech}) translateX(-50%)`;
  for(const k of['fond','terrain','vitre']){$(k).width=Math.round(390*DP);$(k).height=Math.round(HH*DP)}
  if(vitre)finVitre();zoom(Z,ZX,Z===Z0?HAUT:ZY);dessiner();lancer();
}
addEventListener('resize',taille);
$('version').textContent='version '+VERSION;
format('longue');
pret.then(()=>{taille();va('accueil')});
try{navigator.storage?.persist?.()}catch{}

// ----- fonctionnement sans connexion et mises à jour
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
  const deja=!!navigator.serviceWorker.controller;let recharge=false;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{});
  // une nouvelle version s'installe seule ; elle s'affiche tout de suite si on est à l'accueil, sinon à la prochaine ouverture
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(deja&&!recharge&&ecran==='accueil'){recharge=true;location.reload()}});
}
