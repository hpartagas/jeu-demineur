// Décors animés : accueil sous l'eau, passage vers la mer, mouette, vitre qui se fend.
'use strict';
const $=i=>document.getElementById(i);
// Les animations font partie du jeu : elles restent actives même si le téléphone réduit les siennes
const calme=false;
const alea=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
let HH=844,DP=2; // hauteur de l'écran (pour 390 de large) et finesse du dessin
// ----- images
const im={},noms=['eau','rayon0','rayon1','mer-gris','mer-bleue','mine0','mine1','mine2','chaine','mouette'];
const image1=(n,essai)=>new Promise(r=>{const i=new Image;im[n]=i;i.onload=()=>r();i.onerror=()=>essai<3?setTimeout(()=>image1(n,essai+1).then(r),400):r();i.src=n+'.webp'+(essai?'?'+essai:'')});
const pret=Promise.all(noms.map(n=>image1(n,0)));
let c=null; // toile sur laquelle dessinent les décors
// x,y : centre de la mine à l'accueil ; t : largeur ; p : profondeur (la caméra recule)
const mines=[{i:'mine2',x:222,y:150,t:62,p:3.4,a:.022,v:.55,f:2},{i:'mine2',x:58,y:235,t:78,p:2.8,a:.02,v:.62,f:4},{i:'mine1',x:312,y:262,t:126,p:1.9,a:.018,v:.5,f:1},{i:'mine0',x:132,y:440,t:262,p:1,a:.014,v:.42,f:0}];
// chaîne dessinée maillon par maillon, de l'anneau de la mine jusqu'au bas de l'écran
function chaine(x,y,w){if(!im.chaine.naturalWidth)return;for(let k=0;k<1000/(w*2);k++)c.drawImage(im.chaine,x,y+k*w*2,w,w*2+.3)}
const src=[[70,.5],[205,.8],[345,.6]];
const bulles=Array.from({length:70},(_,i)=>{const s=src[i%3];return{s:s[0],d:(i*.6180339)%1,r:.9+3.6*Math.pow((i*.7548)%1,3),v:.05+.035*((i*.37)%1),o:(i*1.7)%6.28,e:((i*.569)%1-.5)*26}});
function bulle(x,y,r){
  const g=c.createRadialGradient(x,y,r*.35,x,y,r);g.addColorStop(0,'rgba(190,240,255,.04)');g.addColorStop(.8,'rgba(190,240,255,.16)');g.addColorStop(1,'rgba(225,250,255,.7)');
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,r*1.06,r*.94,0,0,7);c.fill();
  if(r>1.6){c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.arc(x-r*.36,y-r*.4,r*.17,0,7);c.fill()}
}
const lisse=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function eau(t,z,m){ // z : recul, m : montée de la caméra
  const e=1.28-.24*z;c.save();c.translate(195,300);c.scale(e,e);c.translate(-195,-300);
  c.drawImage(im.eau,-60,-60+m*.25,510,1000);
  c.globalCompositeOperation='screen';
  c.globalAlpha=.55+.3*Math.sin(t*.35);c.drawImage(im.rayon0,-70+10*Math.sin(t*.13),-60+m*.25,530,1000);
  c.globalAlpha=.5+.3*Math.sin(t*.27+2);c.drawImage(im.rayon1,-70-10*Math.sin(t*.11),-60+m*.25,530,1000);c.restore();
  const b=q=>{for(const u of bulles)if((u.r>2.6)===q){const k=(u.d+t*u.v)%1,s=1-.35*z,y=(900-k*980)*s+150*z+m*.7,r=u.r*(.65+.5*k)*s;bulle(195+(u.s+u.e*(.4+k)+Math.sin(t*1.9+u.o+k*9)*(2+u.r)-195)*s,y,r)}};
  b(false);
  for(const n of mines){
    const s=n.p/(n.p+z*2.2),L=n.t*s,x=195+(n.x-195)*s,y=430+(n.y-430)*s+m*(.5+.5*s),h=L*im[n.i].height/im[n.i].width,w=L*.066;
    const an=n.a*Math.sin(t*n.v*1.6+n.f)+n.a*.4*Math.sin(t*n.v*2.7+n.f*2),P=y+h*3.2;
    c.save();c.translate(x,P);c.rotate(an);c.translate(0,y-P);
    c.save();c.globalAlpha=n.p>2?.75:1;chaine(-w/2,h*.43,w);c.restore();
    c.rotate(an*1.3);c.drawImage(im[n.i],-L/2,-h/2,L,h);c.restore();
  }
  b(true);
  const v=c.createLinearGradient(0,560,0,844);v.addColorStop(0,'rgba(0,30,55,0)');v.addColorStop(1,'rgba(0,30,55,.45)');c.fillStyle=v;c.fillRect(0,0,390,844);
}
const vague=(x,t,a)=>a*(Math.sin(x*.017+t*2.1)*.6+Math.sin(x*.041-t*2.9)*.28+Math.sin(x*.09+t*4.3)*.12);
function sortie(t,k){ // k de 0 à 1 : la caméra recule, puis l'eau se fond dans la mer et le ciel
  eau(t,lisse(0,.95,k)*1.15,90*lisse(.15,1,k));
  c.fillStyle=`rgba(149,178,194,${.55*lisse(.22,.62,k)})`;c.fillRect(0,0,390,844);
  const e=1.16-.16*lisse(.3,1,k);c.globalAlpha=lisse(.38,.97,k);c.drawImage(im['mer-gris'],195-195*e,371-371*e,390*e,844*e);c.globalAlpha=1;
}
// pose de la mouette : profil, visage vers le spectateur, bec ouvert, retour
// [début, images, durée de chaque image] : le cou plonge, puis se déroule en relevant la tête
const GESTES=[[.8,[0,24,25,25,24,0],.17],[2.1,[0,29,30,29,0,29,30,31,30,29,0],.08],[3,[0,1,2,2,1,0],.15],[4,[0,1,2,3,4,4,5,6,7,8,9,10,11,12,13],.075],[6,[13,14,15,16,16,15,14,13],.08],[6.9,[13,14,15,16,16,15,14,13],.08],[7.8,[13,14,15,16,16,16,15,14,13],.08],[9,[13,17,18,19,20,21,22,23,0],.085],[10.1,[0,29,30,31,30,29,0],.09],[10.9,[0,24,26,27,28,28,27,26,24,0],.085],[12.5,[0,29,30,31,30,29,30,31,30,29,0],.09]];
function pose(t){ // rend deux images voisines et leur mélange
  const u=t%14;let k=0;for(const [d,l,p] of GESTES){if(u<d)break;const i=(u-d)/p;if(i<l.length-1)return[l[Math.round(i)],0,0];k=l[l.length-1]}return[k,k,0];
}
function mouette(t){
  const M=im['mer-bleue'],hz=370;c.drawImage(M,0,0,390,844);
  for(let y=hz+4;y<844;y+=2){const p=(y-hz)/474,dx=Math.sin(y*.05/(p+.2)+t*.45)*(.3+3*p),dy=Math.sin(y*.022/(p+.3)-t*.62)*9*p;c.drawImage(M,0,Math.min(1684,Math.max(748,(y+dy)*2)),780,4,dx-7,y,404,2)}
  const [f,f2,mix]=calme?[0,0,0]:pose(t),SX=k=>k%6*440,SY=k=>(k/6|0)*195,sx=SX(f),sy=SY(f),L=256,h=L*195/440,b=Math.sin(t*.62)*17,r=Math.cos(t*.62)*.035,x=196+Math.sin(t*.23)*7,E=413+b; // E : ligne d'eau
  const g=x-L*.03;
  // dos arrondi de la houle, qui porte la mouette
  for(const [w,z,k] of [[E+30,58,-1],[E+118,70,1]]){const v=c.createLinearGradient(0,w-z,0,w+z),a=(.13+.05*Math.sin(t*.62)*k).toFixed(3);v.addColorStop(0,'rgba(190,218,238,0)');v.addColorStop(.42,`rgba(190,218,238,${k<0?a:a*.6})`);v.addColorStop(.62,`rgba(10,45,85,${a*.9})`);v.addColorStop(1,'rgba(10,45,85,0)');c.fillStyle=v;c.beginPath();c.moveTo(0,Math.max(hz+2,w-z));c.lineTo(390,Math.max(hz+2,w-z));c.lineTo(390,w+z+10);c.quadraticCurveTo(195,w+z-24,0,w+z+10);c.fill()}
  // ombre douce sous le corps, puis reflet déformé par les vagues
  c.save();c.translate(g,E+3);c.scale(1,.13);const o=c.createRadialGradient(0,0,10,0,0,112);o.addColorStop(0,'rgba(6,30,58,.7)');o.addColorStop(.65,'rgba(6,30,58,.4)');o.addColorStop(1,'rgba(6,30,58,0)');c.fillStyle=o;c.beginPath();c.arc(0,0,112,0,7);c.fill();c.restore();
  for(let i=0;i<62;i+=1.5){const v=i/62,q=191-i*1.42/h*195;if(q<0)break;c.globalAlpha=.34*Math.pow(1-v,1.3)*(.72+.28*Math.sin(i*.9-t*3.1));c.drawImage(im.mouette,sx,sy+q,440,2.6,x-5-L/2+Math.sin(i*.42-t*2.7)*(1+i*.10)+Math.sin(i*.17+t*1.6)*(1+i*.05),E-2+i,L,1.7)}
  c.globalAlpha=1;
  // corps, enfoncé sous une ligne d'eau qui ondule
  const ligne=q=>{const a=Math.max(0,1-Math.pow((q-g)/106,2));return E-5+6*Math.sqrt(a)+Math.sin(q*.11+t*2.3)*1.1+Math.sin(q*.23-t*3.1)*.7};
  c.save();c.beginPath();c.moveTo(0,0);c.lineTo(390,0);for(let q=390;q>=0;q-=3)c.lineTo(q,ligne(q));c.closePath();c.clip();
  c.translate(x,E+7);c.rotate(r);c.drawImage(im.mouette,sx,sy,440,195,-5-L/2,-h*.989+Math.sin(t*1.25)*.8,L,h);if(mix>.02&&f2!==f){c.globalAlpha=mix;c.drawImage(im.mouette,SX(f2),SY(f2),440,195,-5-L/2,-h*.989+Math.sin(t*1.25)*.8,L,h);c.globalAlpha=1}c.restore();
  // plumes mouillées : l'eau remonte un peu sur le ventre
  c.save();c.beginPath();for(let q=g-97;q<=g+92;q+=3)c.lineTo(q,ligne(q)-1);for(let q=g+92;q>=g-97;q-=3)c.lineTo(q,ligne(q)-9);c.closePath();c.clip();const w=c.createLinearGradient(0,E-12,0,E+2);w.addColorStop(0,'rgba(28,72,112,0)');w.addColorStop(1,'rgba(28,72,112,.32)');c.globalCompositeOperation='source-atop';c.fillStyle=w;c.fillRect(g-78,E-14,168,18);c.restore();
  // liseré clair et rides
  c.lineCap='round';for(let q=g-104;q<g+100;q+=6){c.strokeStyle=`rgba(214,232,244,${Math.max(0,.34+.34*Math.sin(q*.21+t*2.2))})`;c.lineWidth=1.1;c.beginPath();c.moveTo(q,ligne(q)+.8);c.lineTo(q+6,ligne(q+6)+.8);c.stroke()}
  for(let i=0;i<3;i++){const k=(t*.2+i/3)%1;for(let j=0;j<16;j++){const a=.12+j*.185;c.strokeStyle=`rgba(205,226,240,${.32*(1-k)*Math.min(1,k*6)*(.5+.5*Math.sin(j*2.1+i*3+t))})`;c.lineWidth=1;c.beginPath();c.ellipse(g,E+2,104+62*k,8+15*k,0,a,a+.17);c.stroke()}}
}
// éclats : cassures presque droites, serrées près du point touché, larges au loin
function casse(cx,cy){
  const N=22,A=[0,11,27,52,90,145,225,335,490,700,1000],ang=Array.from({length:N},(_,j)=>(j+.75*(alea(j*7.7)-.5))/N*6.2832);
  const P=(i,j)=>{j=(j+N)%N;if(!i)return[cx,cy];const a=ang[j]+.05*(alea(j*3+i)-.5)*i*.5,r=A[i]*(1+.5*(alea(i*17+j*5)-.5));return[cx+r*Math.cos(a),cy+r*Math.sin(a)]};
  const L=[],E=[],K={};
  const arete=(a,b,t)=>{const k=[a,b].map(p=>p.map(v=>v.toFixed(1)).join()).sort().join('|');if(!K[k]){const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=Math.max(1,Math.round(d/14)),c=(alea(a[0]*1.3+b[1])-.5)*d*.07,q=[a];for(let i=1;i<n;i++){const u=i/n,o=c*4*u*(1-u)+(alea(a[0]+b[1]*3+i*9.7)-.5)*.9;q.push([a[0]+(b[0]-a[0])*u-(b[1]-a[1])/d*o,a[1]+(b[1]-a[1])*u+(b[0]-a[0])/d*o])}q.push(b);K[k]={q,a};E.push({q,t,o:.35+.6*alea(d+a[0]),w:.45+.7*alea(d*3+a[1])})}const e=K[k];return e.a[0]===a[0]&&e.a[1]===a[1]?e.q:e.q.slice().reverse()};
  const poly=(pts,ts)=>{let q=[];pts.forEach((p,i)=>{q=q.concat(arete(p,pts[(i+1)%pts.length],ts[i]).slice(0,-1))});const x=q.map(p=>p[0]),y=q.map(p=>p[1]),b=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];if(b[2]<0||b[0]>390||b[3]<0||b[1]>HH)return;const s=L.length+1;L.push({q,b,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,s:alea(s)-.5,v:alea(s*3.3)-.5,l:alea(s*5.1)-.5,d:.04+.5*alea(s*9.4)})};
  for(let i=1;i<A.length;i++){const pas=i>5?2:1;for(let j=0;j<N;j+=pas){
    const a=P(i-1,j),b=P(i,j),c2=P(i,j+pas),d=P(i-1,j+pas),r=(.02+i*.1)*(.7+.6*alea(j*3)),g=.3+i*.12+.45*alea(i*9+j);
    if(i===1){poly([a,b,c2],[r,g,r]);continue}
    if(i===6){poly([a,b,c2,d,P(5,j+1)],[r,g,r,g,g]);continue}
    const h=alea(i*13+j*3),m=1.05+.5*alea(j+i*2);
    if(h>.66)poly([a,b,c2],[r,g,m]),poly([a,c2,d],[m,r,g]);else if(h>.33)poly([a,b,d],[r,m,g]),poly([b,c2,d],[g,r,m]);else poly([a,b,c2,d],[r,g,r,g]);
  }}
  // fines fêlures secondaires
  const F=Array.from({length:46},(_,n)=>{const j=n*5%N,i=1+Math.floor(alea(n*2.3)*6),p=P(i,j),w=ang[j]+(alea(n*4.1)-.5)*2.1,l=10+alea(n*6.7)*A[i]*.42;return{q:[p,[p[0]+Math.cos(w)*l*.5+alea(n)*2,p[1]+Math.sin(w)*l*.5],[p[0]+Math.cos(w+.12)*l,p[1]+Math.sin(w+.12)*l]],t:.5+i*.12+alea(n)*.6,o:.4,w:.4}});
  return{L,E:E.concat(F),x:cx,y:cy};
}
const trace=(g,q)=>{g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]))};
// une vitre fêlée : chaque éclat décale l'image et reçoit son propre reflet
function eclat(g,e,o){
  trace(g,e.q);g.closePath();g.save();g.clip();const k=1+e.l*.03;g.drawImage(o,e.x-e.x*k+e.s*7,e.y-e.y*k+e.v*7,390*k,HH*k);
  const a=e.s*6.28,r=Math.max(12,Math.hypot(e.b[2]-e.b[0],e.b[3]-e.b[1])/2),v=g.createLinearGradient(e.x-r*Math.cos(a),e.y-r*Math.sin(a),e.x+r*Math.cos(a),e.y+r*Math.sin(a)),f=e.l>.36?.6:.10+.22*Math.abs(e.v);
  v.addColorStop(0,`rgba(255,255,255,${f})`);v.addColorStop(.45,'rgba(255,255,255,0)');v.addColorStop(1,`rgba(20,48,58,${.06+.2*Math.abs(e.l)})`);g.fillStyle=v;g.fillRect(e.b[0]-2,e.b[1]-2,e.b[2]-e.b[0]+4,e.b[3]-e.b[1]+4);
  // tranche du verre, légèrement verte
  trace(g,e.q);g.closePath();g.lineWidth=2.6;g.strokeStyle='rgba(168,208,200,.42)';g.stroke();g.lineWidth=.8;g.strokeStyle='rgba(255,255,255,.8)';g.stroke();g.restore();
}
// verre : { o : copie de l'écran, L : éclats, E : fentes, x, y } ; renvoie vrai quand tout est tombé
// Prépare l'image d'un éclat ; quelques-uns à chaque image, pour que la chute soit prête à temps
function preparer(verre,n){
  const D=Math.min(DP,2);
  for(;n>0&&(verre.pret||0)<verre.L.length;n--){const e=verre.L[verre.pret=(verre.pret||0)],w=Math.min(e.b[2],440)-Math.max(e.b[0],-50),h=Math.min(e.b[3],HH+60)-Math.max(e.b[1],-60);verre.pret++;e.ox=Math.max(e.b[0],-50);e.oy=Math.max(e.b[1],-60);e.w=w;e.h=h;const o=document.createElement('canvas');o.width=Math.ceil(w*D)+4;o.height=Math.ceil(h*D)+4;const q=o.getContext('2d');q.scale(D,D);q.translate(1-e.ox,1-e.oy);eclat(q,e,verre.o);e.i=o;e.cx=e.ox+w/2;e.cy=e.oy+h/2;e.sw=o.width/D;e.sh=o.height/D}
  return verre.pret>=verre.L.length;
}
function boum(g,verre,now){
  // horloge propre à l'animation : si l'appareil ralentit, elle ralentit aussi au lieu de sauter la chute
  const CH0=1.95,FIN=3.15;verre.t=(verre.t||0)+Math.min(.09,verre.d?(now-verre.d)/1000:0);verre.d=now;
  if(!preparer(verre,3)&&verre.t>=CH0){verre.t=CH0-.001;preparer(verre,6)}
  const t=verre.t;if(t>=FIN)return true;
  const f=calme?0:Math.max(0,t-CH0);g.setTransform(DP,0,0,DP,0,0);g.clearRect(0,0,390,HH);
  if(!verre.fele){const o=document.createElement('canvas');o.width=390*DP;o.height=HH*DP;const q=o.getContext('2d');q.scale(DP,DP);for(const e of verre.L)eclat(q,e,verre.o);verre.fele=o}
  if(!f){
    g.drawImage(verre.o,0,0,390,HH);
    // la vitre se décale là où les fentes sont passées
    const R=1100*Math.pow(lisse(.25,CH0,t),1.6);if(R>1){g.save();g.beginPath();g.arc(verre.x,verre.y,R,0,7);g.clip();g.globalAlpha=.9;g.drawImage(verre.fele,0,0,390,HH);g.restore()}
    g.lineJoin='round';g.lineCap='round';
    for(const e of verre.E){const u=Math.min(1,(t-e.t)/.09);if(u<=0)continue;const q=e.q.slice(0,Math.max(2,Math.ceil(e.q.length*u)));g.save();g.translate(.7,.9);trace(g,q);g.strokeStyle=`rgba(14,36,44,${e.o*.75})`;g.lineWidth=e.w+.5;g.stroke();g.restore();trace(g,q);g.strokeStyle=`rgba(255,255,255,${e.o})`;g.lineWidth=e.w;g.stroke()}
    return false;
  }
  g.fillStyle=`rgba(8,24,36,${.5*(1-lisse(.35,1.1,f))})`;g.fillRect(0,0,390,HH);
  for(const e of verre.L){const u=Math.max(0,f-e.d*.9);const y=1250*u*u,x=e.v*80*u;if(e.cy+y-e.h>HH+60)continue;
    const an=e.l*9*u,c=Math.cos(an),dessine=(dx,dy)=>{g.setTransform(DP,0,0,DP,0,0);g.translate(e.cx+x+dx,e.cy+y+dy);g.rotate(e.s*2.6*u);g.scale(1,Math.max(.06,Math.abs(c)));g.drawImage(e.i,-e.w/2-1,-e.h/2-1,e.sw,e.sh)};
    dessine(0,0);const ec=Math.pow(Math.abs(Math.sin(an*1.7+e.s*4)),14)*Math.min(1,u*5);if(ec>.05){g.globalCompositeOperation='lighter';g.globalAlpha=ec*.6;dessine(0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
  }
  return false;
}
