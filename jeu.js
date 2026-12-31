// Règles du jeu, écrans, sauvegarde. Les décors sont dans decors.js.
'use strict';
const VERSION='1.4';
const W=18,H=39,N=W*H,MINES=128,CW=390/W;
let CH=844/H,HAUT=0; // HAUT : place laissée à la caméra du téléphone, au-dessus de la première ligne

// ----- sauvegarde sur le téléphone
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('demineur.'+k))??d}catch{return d}};
const ecrire=(k,v)=>{try{v===null?localStorage.removeItem('demineur.'+k):localStorage.setItem('demineur.'+k,JSON.stringify(v))}catch{}};

// ----- partie : mines, cases ouvertes, mines placées par le joueur
let P=null; // {mine:[0|1], ouvert:[0|1], place:[0|1], ms, mode}
let nb=[];  // nombre de mines autour de chaque case
const autour=Array.from({length:N},(_,i)=>{const x=i%W,y=i/W|0,o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&x+a>=0&&x+a<W&&y+b>=0&&y+b<H)o.push((y+b)*W+x+a);return o});
const compter=m=>autour.map(v=>v.reduce((t,j)=>t+m[j],0));

// Tirage au hasard jusqu'à trouver une seule zone de 16 à 20 cases, qui ne soit pas un simple rectangle
function creer(){
  let secours=null;
  for(let essai=0;essai<3000;essai++){
    const m=new Array(N).fill(0);for(let k=0;k<MINES;){const i=Math.random()*N|0;if(!m[i]){m[i]=1;k++}}
    const n=compter(m),vu=new Set,zones=[];
    for(let i=0;i<N;i++){
      if(m[i]||n[i]||vu.has(i))continue;
      const z=new Set([i]),pile=[i];while(pile.length){const q=pile.pop();vu.add(q);if(!n[q])for(const j of autour[q])if(!z.has(j)){z.add(j);pile.push(j)}}
      if(z.size<16||z.size>20)continue;
      const X=[...z].map(q=>q%W),Y=[...z].map(q=>q/W|0),h=Math.min(...Y),b=Math.max(...Y);
      if(h<4||b>33){secours=secours||[m,z];continue}
      if((Math.max(...X)-Math.min(...X)+1)*(b-h+1)>z.size)zones.push(z);else secours=[m,z];
    }
    if(zones.length)return partie(m,zones[Math.random()*zones.length|0]);
  }
  return partie(...secours);
}
const partie=(mine,z)=>({mine,ouvert:mine.map((_,i)=>z.has(i)?1:0),place:new Array(N).fill(0),ms:0,mode:1});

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
function garder(){if(!P||ecran==='victoire'||ecran==='fini')return;if(depuis){pause();chrono()}ecrire('partie',{m:P.mine.join(''),o:P.ouvert.join(''),p:P.place.join(''),ms:Math.round(P.ms),mode:P.mode})}
function charger(){const s=lire('partie',null),t=q=>typeof q==='string'&&q.length===N?[...q].map(Number):null;if(!s||!t(s.m)||!t(s.o)||!t(s.p))return null;return{mine:t(s.m),ouvert:t(s.o),place:t(s.p),ms:+s.ms||0,mode:s.mode?1:0}}
const heure=ms=>{const s=Math.round(ms/1000),h=s/3600|0,m=(s/60|0)%60,r=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${r}`:`${m}:${r}`};

// ----- dessin du terrain
const toile=$('terrain'),g=toile.getContext('2d');
let Z=1,ZX=0,ZY=0;
function dessiner(){
  g.setTransform(DP,0,0,DP,0,0);g.clearRect(0,0,390,HH);if(!P)return;
  g.setTransform(DP*Z,0,0,DP*Z,DP*ZX,DP*ZY);
  const x0=Math.max(0,Math.floor(-ZX/Z/CW)),x1=Math.min(W-1,Math.floor((390-ZX)/Z/CW)),y0=Math.max(0,Math.floor(-ZY/Z/CH)),y1=Math.min(H-1,Math.floor((HH-ZY)/Z/CH));
  g.font='15px Roboto,system-ui,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
  g.fillStyle='#fcf9ef';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(P.ouvert[y*W+x])g.fillRect(x*CW,y*CH,CW+.35,CH+.35);
  g.fillStyle='#000';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if(P.ouvert[i]&&nb[i])g.fillText(nb[i],(x+.5)*CW,(y+.5)*CH+5.2)}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(P.place[y*W+x])mine(x,y);
}
function mine(x,y){
  g.fillStyle='#8cc0e2';g.fillRect(x*CW+.4,y*CH+.4,CW-.8,CH-.8);
  g.save();g.translate((x+.5)*CW,(y+.5)*CH);
  g.strokeStyle='#1b2024';g.lineWidth=1.5;g.lineCap='round';g.beginPath();for(let k=0;k<4;k++){const a=k*Math.PI/4,c=Math.cos(a)*7,s=Math.sin(a)*7;g.moveTo(-c,-s);g.lineTo(c,s)}g.stroke();
  const d=g.createRadialGradient(-1.2,-2.4,0,-1.2,-2.4,7.5);d.addColorStop(0,'#aab4bb');d.addColorStop(.28,'#59636b');d.addColorStop(.7,'#23292e');d.addColorStop(1,'#101315');g.fillStyle=d;g.beginPath();g.arc(0,0,5,0,7);g.fill();
  g.rotate(-.42);g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-.3,-3,1.6,.9,0,0,7);g.fill();g.restore();
}

// ----- doigts : toucher, déplacer, zoomer à deux doigts (molette sur PC)
const ZMAX=3.5,MARGE=96; // la marge permet de remonter les dernières lignes au-dessus de l'ovale
function zoom(z,x,y){
  Z=Math.min(ZMAX,Math.max(1,z));
  const m=3*CW*Z*Math.min(1,(Z-1)/.25),bas=HH-H*CH*Z; // agrandi : 3 cases de marge tout autour du terrain
  ZX=Math.min(m,Math.max(390-390*Z-m,x));ZY=Math.min(Math.max(HAUT,bas)+m,Math.max(Math.min(bas,HAUT)-MARGE-m,y));
  if(!dem)dem=requestAnimationFrame(()=>{dem=0;dessiner()});
}
let dem=0;const doigts=new Map;let glisse=0,ech=1;
const lieu=e=>{const r=$('tel').getBoundingClientRect();return[(e.clientX-r.left)/ech,(e.clientY-r.top)/ech]};
const loin=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])||1;
toile.onpointerdown=e=>{if(e.button)return;if(!doigts.size)glisse=0;const p=lieu(e);doigts.set(e.pointerId,{p,d:p});if(doigts.size>1)glisse=99;try{toile.setPointerCapture(e.pointerId)}catch{}};
toile.onpointermove=e=>{
  const u=doigts.get(e.pointerId);if(!u||vitre)return;const a=u.p,b=lieu(e);
  if(doigts.size===2){const o=[...doigts].find(q=>q[0]!==e.pointerId)[1].p,k=Math.min(ZMAX,Math.max(1,Z*loin(b,o)/loin(a,o)))/Z,m=[(a[0]+o[0])/2,(a[1]+o[1])/2],n=[(b[0]+o[0])/2,(b[1]+o[1])/2];zoom(Z*k,n[0]-(m[0]-ZX)*k,n[1]-(m[1]-ZY)*k)}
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
toile.addEventListener('wheel',e=>{e.preventDefault();if(vitre)return;const p=lieu(e),k=Math.min(ZMAX,Math.max(1,Z*Math.exp(-e.deltaY*.0015)))/Z;zoom(Z*k,p[0]-(p[0]-ZX)*k,p[1]-(p[1]-ZY)*k)},{passive:false});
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
let ecran='accueil',t0=0,boucle=0;const DUREE=calme?10:3600;
const cf=$('fond').getContext('2d');c=cf;
function va(e){
  if(ecran==='partie'&&e!=='partie'){garder();pause()}
  if(ecran==='fini')P=null;
  ecran=e;t0=performance.now();if(vitre&&e!=='partie')finVitre();doigts.clear();
  $('menu').classList.toggle('off',e!=='accueil');$('panneau').hidden=e!=='victoire';
  for(const k of['terrain','ovale'])$(k).classList.toggle('off',e!=='partie');
  if(e==='accueil'){$('reprendre').hidden=!charger();sur=false;$('nouvelle').textContent='Nouvelle partie'}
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
  else if(ecran==='passage'){const k=(now-t0)/DUREE;if(k>=1){va('partie');return image(now)}sortie(t,k)}
  else if(ecran==='victoire')mouette(t);
  }catch(e){console.warn(e);cf.restore()} // un décor en défaut ne doit jamais figer le jeu
  if(!['accueil','passage','victoire'].includes(ecran)){cf.drawImage(im['mer-gris'],0,0,390,844);if(!vitre)return} // pendant le jeu, rien ne tourne : la batterie est ménagée
  lancer();
}
function victoire(){
  pause();const ms=P.ms,avant=lire('temps',[]).filter(v=>v>0).slice(0,7);ecrire('temps',[Math.round(ms),...avant]);ecrire('partie',null);
  P.mine.forEach((m,i)=>P.place[i]=m);dessiner();ecran='fini';$('ovale').classList.add('off');
  const l=[ms,...avant],max=Math.max(...l);$('duree').textContent=heure(ms);$('temps').innerHTML=l.map(v=>`<div class="l"><i style="width:${Math.max(3,v/max*100)}%"></i><span>${heure(v)}</span></div>`).join('');
  setTimeout(()=>{if(ecran==='fini'){P=null;va('victoire')}},1200); // le temps de voir le terrain terminé
}
// Le geste « Retour » du téléphone ramène à l'accueil
const entrer=()=>{if(history.state?.jeu!==1)history.pushState({jeu:1},'')};
addEventListener('popstate',()=>{if(ecran!=='accueil')va('accueil')});
function commencer(p){P=p;nb=compter(P.mine);mode(P.mode);zoom(1,0,HAUT);garder();entrer();va('passage')}
let sur=false;
$('reprendre').onclick=()=>{const p=charger();if(p)commencer(p)};
$('nouvelle').onclick=()=>{if(charger()&&!sur){sur=true;$('nouvelle').textContent='Abandonner la partie en cours ?';return}commencer(creer())};
$('encore').onclick=()=>commencer(creer());

// Sortie du jeu ou écran éteint : le temps s'arrête et la partie est enregistrée
document.addEventListener('visibilitychange',()=>{if(document.hidden){garder();pause()}else{chrono();lancer()}});
addEventListener('pagehide',()=>{garder();pause()});addEventListener('pageshow',chrono);
setInterval(()=>{if(depuis)garder()},5000);

function taille(){
  const l=innerWidth,h=innerHeight,larg=Math.min(l,h*390/700);ech=larg/390;HH=Math.round(h/ech);HAUT=$('encoche').offsetHeight/ech;CH=Math.min(24.5,Math.max(20,(HH-HAUT)/H));DP=Math.min(3,Math.max(1,ech*(devicePixelRatio||1)));
  const s=$('tel').style;s.height=HH+'px';s.transform=`scale(${ech}) translateX(-50%)`;
  for(const k of['fond','terrain','vitre']){$(k).width=Math.round(390*DP);$(k).height=Math.round(HH*DP)}
  if(vitre)finVitre();zoom(Z,ZX,Z===1?HAUT:ZY);dessiner();lancer();
}
addEventListener('resize',taille);
$('version').textContent='version '+VERSION;
pret.then(()=>{taille();va('accueil')});
try{navigator.storage?.persist?.()}catch{}

// ----- fonctionnement sans connexion et mises à jour
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
  const deja=!!navigator.serviceWorker.controller;let recharge=false;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{});
  // une nouvelle version s'installe seule ; elle s'affiche tout de suite si on est à l'accueil, sinon à la prochaine ouverture
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(deja&&!recharge&&ecran==='accueil'){recharge=true;location.reload()}});
}
