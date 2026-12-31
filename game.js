"use strict";
/* ALEMÃO — A CORRIDA DAS COMPRAS
   Jogo 3D de navegador (WebGL próprio, sem bibliotecas).
   Sistemas separados: dados/lógica pura (testável em Node), renderizador,
   supermercado, personagem, controles, GPS, áudio, HUD e fluxo de partida.
   Desenhado e dirigido por Wilson de Jesus (Ludwil Unity) — Rigas Supermercados. */

/* ============================ DADOS E LÓGICA PURA ============================ */
const AISLES=[
 {pt:"Mercearia e Cereais",en:"Grocery & Cereals",color:"#f9a825",items:[["Arroz 5kg","Rice 5kg",24.9],["Feijão 1kg","Beans 1kg",8.49],["Macarrão","Pasta",5.99],["Farinha","Flour",6.49],["Açúcar","Sugar",4.99],["Aveia","Oats",7.99]]},
 {pt:"Biscoitos e Doces",en:"Cookies & Sweets",color:"#ec407a",items:[["Biscoito Recheado","Filled Cookies",3.99],["Chocolate","Chocolate",6.99],["Balas","Candies",2.99],["Salgadinho","Chips",7.49],["Bolacha","Crackers",4.49]]},
 {pt:"Bebidas",en:"Drinks",color:"#29b6f6",items:[["Refrigerante 2L","Soda 2L",9.99],["Suco","Juice",8.99],["Água Mineral","Mineral Water",2.49],["Energético","Energy Drink",11.99]]},
 {pt:"Laticínios",en:"Dairy",color:"#90caf9",items:[["Leite 1L","Milk 1L",5.49],["Queijo","Cheese",18.9],["Manteiga","Butter",12.99],["Iogurte","Yogurt",4.99],["Requeijão","Cream Cheese",9.49]]},
 {pt:"Açougue",en:"Butcher",color:"#e53935",items:[["Frango Inteiro","Whole Chicken",22.9],["Carne Moída","Ground Beef",34.9],["Linguiça","Sausage",16.9]]},
 {pt:"Hortifrúti",en:"Produce",color:"#43a047",items:[["Bandeja de Frutas","Fruit Tray",14.9],["Banana","Bananas",6.99],["Tomate","Tomatoes",8.99],["Alface","Lettuce",3.99],["Cenoura","Carrots",5.99]]},
 {pt:"Congelados",en:"Frozen",color:"#26c6da",items:[["Pizza Congelada","Frozen Pizza",19.9],["Hambúrguer","Burger Patties",24.9],["Batata Congelada","Frozen Fries",13.99],["Sorvete","Ice Cream",21.9]]},
 {pt:"Higiene Pessoal",en:"Personal Care",color:"#ab47bc",items:[["Sabonete","Soap",3.49],["Shampoo","Shampoo",16.99],["Creme Dental","Toothpaste",7.99],["Papel Higiênico","Toilet Paper",18.99],["Desodorante","Deodorant",14.99]]},
 {pt:"Limpeza",en:"Cleaning",color:"#26a69a",items:[["Detergente","Dish Soap",2.99],["Sabão em Pó","Laundry Soap",21.9],["Amaciante","Softener",13.49],["Desinfetante","Disinfectant",8.99],["Esponja","Sponge",1.99]]},
 {pt:"Padaria e Café",en:"Bakery & Coffee",color:"#8d6e63",items:[["Café 500g","Coffee 500g",19.99],["Pão de Forma","Bread Loaf",8.49],["Bolo","Cake",24.9],["Torrada","Toast",6.99]]}
];
/* Lista da fase 1: 10 produtos, um por corredor. A ORDEM de busca é sorteada a
   cada partida (pedido do Wilson em 31/12/2026): bem aleatória e espalhada,
   com saltos grandes entre corredores, e o último item bem longe do caixa 01
   para ele vir rasgando até o caixa no final. */
const LIST_DEF=[0,1,2,3,4,5,6,7,8,9].map(aisle=>({aisle,item:0}));
/* Mercado bem amplo, "como uma cidade" (Wilson, 31/12/2026) e ainda maior no
   feedback das 14:56: prateleiras bem distantes uma da outra e muito espaço
   livre no fundo e na frente dos corredores para virar p/ esquerda/direita. */
const WORLD={minX:-96,maxX:96,minZ:-62,maxZ:62,aisleX:i=>-81+i*18,shelfOff:6.2,shelfHalfW:0.95};
const SHELF_SEGMENTS=[[-52,-9],[3,32]]; /* trechos de prateleira (vão no meio p/ travessia) */
const CHECKOUTS=[-75,-50,-25,0,25,50,75].map((x,i)=>({n:i+1,x,z:52}));
const CAIXA1={x:-75,z:52,queueX:-75,queueZ:42.5};
/* Sorteia a ordem dos corredores: saltos de pelo menos 4 corredores entre um
   item e o próximo, último item nos corredores 09/10 (longe do caixa 01). */
function makeRunOrder(rng){
 rng=rng||Math.random;
 const order=[],used=new Array(10).fill(false);
 function bt(){
  if(order.length===10)return order[9]>=8;
  const cands=[0,1,2,3,4,5,6,7,8,9].filter(i=>!used[i]);
  for(let i=cands.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[cands[i],cands[j]]=[cands[j],cands[i]];}
  for(const c of cands){
   if(order.length&&Math.abs(c-order[order.length-1])<4)continue;
   if(order.length===9&&c<8)continue;
   order.push(c);used[c]=true;
   if(bt())return true;
   order.pop();used[c]=false;
  }
  return false;
 }
 bt();
 return order;
}
/* Início livre, de cara para o primeiro corredor da lista (Wilson, 31/12/2026);
   o caixa fica no mapa, bem no finalzinho. */
function spawnPointFor(order){
 return{x:WORLD.aisleX(order[0]),z:38,heading:Math.PI};
}
function shelfAABBs(){const out=[];for(let i=0;i<10;i++){const c=WORLD.aisleX(i);for(const s of[-1,1])for(const seg of SHELF_SEGMENTS)out.push({minX:c+s*WORLD.shelfOff-WORLD.shelfHalfW,maxX:c+s*WORLD.shelfOff+WORLD.shelfHalfW,minZ:seg[0],maxZ:seg[1],aisle:i});}return out;}
const SHELVES=shelfAABBs();
const COUNTER_AABBs=CHECKOUTS.map(c=>({minX:c.x-5.2,maxX:c.x+5.2,minZ:49.4,maxZ:55.2}));
function circleHitsAABB(x,z,r,b){const cx=Math.max(b.minX,Math.min(x,b.maxX)),cz=Math.max(b.minZ,Math.min(z,b.maxZ));const dx=x-cx,dz=z-cz;return dx*dx+dz*dz<r*r;}
function collide(x,z,r){
 if(x<WORLD.minX+1.4+r||x>WORLD.maxX-1.4-r||z<WORLD.minZ+1.4+r||z>WORLD.maxZ-1.4-r)return true;
 for(const b of SHELVES)if(circleHitsAABB(x,z,r,b))return true;
 for(const b of COUNTER_AABBs)if(circleHitsAABB(x,z,r,b))return true;
 return false;
}
/* GPS: A* numa grade de 2 unidades */
function findPath(sx,sz,tx,tz){
 const cell=2,gx=v=>Math.round((v-WORLD.minX)/cell),gz=v=>Math.round((v-WORLD.minZ)/cell);
 const W=gx(WORLD.maxX)+1,H=gz(WORLD.maxZ)+1;
 const blocked=(i,j)=>{const x=WORLD.minX+i*cell,z=WORLD.minZ+j*cell;return collide(x,z,1.05);};
 let si=gx(sx),sj=gz(sz),ti=gx(tx),tj=gz(tz);
 const clamp=(v,m)=>Math.max(0,Math.min(m,v));si=clamp(si,W-1);sj=clamp(sj,H-1);ti=clamp(ti,W-1);tj=clamp(tj,H-1);
 if(blocked(ti,tj)){let best=null,bd=1e9;for(let i=0;i<W;i++)for(let j=0;j<H;j++){if(blocked(i,j))continue;const d=(i-ti)**2+(j-tj)**2;if(d<bd){bd=d;best=[i,j];}}if(best)[ti,tj]=best;}
 const key=(i,j)=>j*W+i,open=new Map(),came=new Map(),gs=new Map();
 const h=(i,j)=>Math.abs(i-ti)+Math.abs(j-tj);
 gs.set(key(si,sj),0);open.set(key(si,sj),[si,sj,h(si,sj)]);
 let guard=0;
 while(open.size&&guard++<30000){
  let bk=null,bv=null;for(const[k,v]of open)if(!bv||v[2]<bv[2]){bk=k;bv=v;}
  const[i,j]=bv;open.delete(bk);
  if(i===ti&&j===tj){const path=[];let k=bk;while(k!==undefined){const pi=k%W,pj=(k-pi)/W;path.push({x:WORLD.minX+pi*cell,z:WORLD.minZ+pj*cell});k=came.get(k);}path.reverse();path.push({x:tx,z:tz});return path;}
  for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){
   const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H||blocked(ni,nj))continue;
   const nk=key(ni,nj),ng=(gs.get(bk)??1e9)+1;
   if(ng<(gs.get(nk)??1e9)){gs.set(nk,ng);came.set(nk,bk);open.set(nk,[ni,nj,ng+h(ni,nj)]);}
  }
 }
 return[{x:sx,z:sz},{x:tx,z:tz}];
}
function fmtBRL(v){return"R$ "+v.toFixed(2).replace(".",",");}
function timerClass(t){return t<=30?"danger":t<=60?"warn":"";}
const ITEM_Z_SLOTS=[-48,-38,-28,-18,10,20,28];
function createState(profile,rng){
 rng=rng||Math.random;
 const order=makeRunOrder(rng);
 return{phase:"menu",time:180,coins:0,tickets:0,bonus:0,order,
  balance:profile?profile.balance:200,debt:profile?profile.debt:0,
  items:order.map((aisle,i)=>{const a=AISLES[aisle],it=a.items[0];
   const side=rng()<.5?-1:1;
   /* último item no fundo do corredor, bem longe do caixa 01 */
   const z=i===order.length-1?-48:ITEM_Z_SLOTS[Math.floor(rng()*ITEM_Z_SLOTS.length)];
   return{id:i,aisle,pt:it[0],en:it[1],price:it[2],z,side,
    x:WORLD.aisleX(aisle)+side*3.9,done:false};}),
  collected:0,total:0,score:0,checkoutStage:"none",scanned:0,charged:0};
}
/* Comprimento do percurso completo pelo GPS: início → itens na ordem → caixa 01 */
function routeLength(st){
 const sp=spawnPointFor(st.order);
 let total=0,px=sp.x,pz=sp.z;
 const leg=(tx,tz)=>{const p=findPath(px,pz,tx,tz);
  for(let i=1;i<p.length;i++)total+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);
  px=tx;pz=tz;};
 for(const it of st.items)leg(it.x,it.z);
 leg(CAIXA1.queueX,CAIXA1.queueZ);
 return total;
}
function listTotal(st){return st.items.reduce((s,i)=>s+i.price,0);}
function collectedTotal(st){return st.items.filter(i=>i.done).reduce((s,i)=>s+i.price,0);}
function collectItem(st,id){
 const it=st.items[id];if(!it||it.done||st.phase!=="playing")return{ok:false,reason:"invalid"};
 it.done=true;st.collected++;st.total=collectedTotal(st);
 return{ok:true,complete:st.collected===st.items.length,item:it};
}
function tryCollectWrong(st){return{ok:false,reason:"wrong",message:"Esse não está na lista!"};}
function addCoin(st){st.coins++;st.balance+=0.5;return st.coins;}
function addTicket(st){st.tickets++;const b=5;st.bonus+=b;st.balance+=b;return b;}
function computeScore(st,won){
 return Math.round(st.collected*100+st.coins*10+st.tickets*150+(won?Math.max(0,st.time)*15+1000:0));
}
function settleDefeat(st){
 const total=collectedTotal(st);st.charged=total;
 if(st.balance>=total){st.balance-=total;return{total,paid:true,debt:st.debt};}
 const missing=total-st.balance;st.balance=0;st.debt+=missing;
 return{total,paid:false,debt:st.debt,missing};
}
function tickTimer(st,dt){
 if(!["playing","queue","scanning"].includes(st.phase))return[];
 const before=st.time;st.time=Math.max(0,st.time-dt);const ev=[];
 for(const mark of[60,30,10])if(before>mark&&st.time<=mark)ev.push("warn"+mark);
 if(st.time<=0&&before>0)ev.push("timeout");
 return ev;
}
/* Movimento para todos os lados (Wilson, 31/12/2026 14:56): o joystick aponta
   a direção (frente, trás, esquerda, direita) relativa à câmera; ANDAR/RÁPIDO
   são a velocidade. joyX: direita +; joyY: para baixo + (tela). */
function moveDir(joyX,joyY,camYaw){
 const fx=Math.sin(camYaw),fz=Math.cos(camYaw);      /* frente da câmera */
 const rx=-fz,rz=fx;                                  /* direita da câmera */
 let dx=fx*(-joyY)+rx*joyX,dz=fz*(-joyY)+rz*joyX;
 const len=Math.hypot(dx,dz);
 if(len<.12)return{x:0,z:0,mag:0,heading:null};
 const mag=Math.min(1,len);
 return{x:dx/len,z:dz/len,mag,heading:Math.atan2(dx,dz)};
}
function angleDelta(a,b){let d=(b-a)%(Math.PI*2);
 if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;}
function turnToward(cur,target,maxStep){
 const d=angleDelta(cur,target);
 return cur+Math.max(-maxStep,Math.min(maxStep,d));
}
/* Câmera que gira sem atravessar prateleira/parede de forma feia: encurta a
   distância até o olho ficar livre e dentro do mercado. */
function cameraEye(px,pz,camYaw,pitch,dist){
 const fx=Math.sin(camYaw),fz=Math.cos(camYaw);
 let d=dist;
 for(let k=0;k<14;k++){
  const ex=px-fx*d*Math.cos(pitch),ez=pz-fz*d*Math.cos(pitch);
  const ey=Math.min(15,3.2+d*Math.sin(pitch));
  const inside=ex>WORLD.minX+2.2&&ex<WORLD.maxX-2.2&&ez>WORLD.minZ+2.2&&ez<WORLD.maxZ-2.2;
  if(inside&&(ey>7.6||!collide(ex,ez,.7)))return[ex,ey,ez]; /* alto passa sobre prateleira/balcão */
  d*=.82;
 }
 return[px-fx*3.5,7.5,pz-fz*3.5];
}
/* Pegar tocando (Wilson, 14:56): só no lugar certo e parado, esticando a mão. */
function canGrab(px,pz,speed,item){
 return !!item&&!item.done&&Math.hypot(px-item.x,pz-item.z)<6.4&&speed<3;
}
if(typeof module!=="undefined"&&module.exports){
 module.exports={AISLES,LIST_DEF,WORLD,SHELF_SEGMENTS,SHELVES,CHECKOUTS,CAIXA1,collide,findPath,fmtBRL,timerClass,
  makeRunOrder,spawnPointFor,routeLength,moveDir,angleDelta,turnToward,cameraEye,canGrab,
  createState,listTotal,collectedTotal,collectItem,tryCollectWrong,addCoin,addTicket,computeScore,settleDefeat,tickTimer};
}

/* ============================ NAVEGADOR ============================ */
if(typeof document!=="undefined"){
const $=id=>document.getElementById(id);
const canvas=$("game"),gl=canvas.getContext("webgl",{antialias:true,alpha:false});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const rand=(()=>{let s=1234567;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};})();
function hex(c){const n=parseInt(c.slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}
function shade(c,f){return[c[0]*f,c[1]*f,c[2]*f];}

/* ---- matrizes ---- */
function mIdent(){return[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}
function mMul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function mPersp(fov,asp,n,f){const t=1/Math.tan(fov/2);return[t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];}
function mTrans(x,y,z){const m=mIdent();m[12]=x;m[13]=y;m[14]=z;return m;}
function mScale(x,y,z){return[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];}
function mRotX(a){const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];}
function mRotY(a){const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];}
function mRotZ(a){const c=Math.cos(a),s=Math.sin(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];}
function mLook(eye,at,up){
 let zx=eye[0]-at[0],zy=eye[1]-at[1],zz=eye[2]-at[2];let l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
 let xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;
 const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
 return[xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*eye[0]+xy*eye[1]+xz*eye[2]),-(yx*eye[0]+yy*eye[1]+yz*eye[2]),-(zx*eye[0]+zy*eye[1]+zz*eye[2]),1];
}
function xform(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
function xdir(m,p){const v=[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l];}

/* ---- geometria ---- */
class Geo{
 constructor(){this.pos=[];this.nor=[];this.col=[];this.uv=[];this.idx=[];this.mat=[];
  this.curMat=[.85,0,0,0];}
 /* Material PBR aproximado por vértice (prompt mestre visual, 31/12/2026):
    [rugosidade, metalicidade, pelo/tecido orgânico, emissivo] */
 material(rough,metal=0,fur=0,emissive=0){this.curMat=[rough,metal,fur,emissive];return this;}
 xf(m,cx,cy,cz,p){
  if(!m)return p;
  if(m[12]||m[13]||m[14])return xform(m,p);
  const t=xform(m,[p[0]-cx,p[1]-cy,p[2]-cz]);
  return[cx+t[0],cy+t[1],cz+t[2]];
 }
 vert(p,n,c,u,v){this.pos.push(...p);this.nor.push(...n);this.col.push(...c);this.uv.push(u,v);
  this.mat.push(...this.curMat);return this.pos.length/3-1;}
 quad(a,b,c,d,n,col,uvs){const i0=this.vert(a,n,col,uvs?uvs[0][0]:0,uvs?uvs[0][1]:0),
   i1=this.vert(b,n,col,uvs?uvs[1][0]:1,uvs?uvs[1][1]:0),
   i2=this.vert(c,n,col,uvs?uvs[2][0]:1,uvs?uvs[2][1]:1),
   i3=this.vert(d,n,col,uvs?uvs[3][0]:0,uvs?uvs[3][1]:1);
  this.idx.push(i0,i1,i2,i0,i2,i3);}
 /* quad com normais por vértice: superfícies orgânicas lisinhas, sem faixas */
 quadN(a,b,c,d,na,nb,nc,nd,col){
  const i0=this.vert(a,na,col,0,0),i1=this.vert(b,nb,col,1,0),
        i2=this.vert(c,nc,col,1,1),i3=this.vert(d,nd,col,0,1);
  this.idx.push(i0,i1,i2,i0,i2,i3);}
 box(cx,cy,cz,sx,sy,sz,col,m){
  const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
  const F=[[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],1],
           [[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],.82],
           [[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],.9],
           [[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],.9],
           [[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],1.08],
           [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],.6]];
  for(const[a,b,c,d,n,f]of F){
   const cc=shade(col,Math.min(1.15,f));
   if(m)this.quad(this.xf(m,cx,cy,cz,a),this.xf(m,cx,cy,cz,b),this.xf(m,cx,cy,cz,c),this.xf(m,cx,cy,cz,d),xdir(m,n),cc);
   else this.quad(a,b,c,d,n,cc);
  }
 }
 plane(cx,cy,cz,w,h,col,m,flip){
  const a=[cx-w/2,cy-h/2,cz],b=[cx+w/2,cy-h/2,cz],c=[cx+w/2,cy+h/2,cz],d=[cx-w/2,cy+h/2,cz];
  const uv=flip?[[1,0],[0,0],[0,1],[1,1]]:[[0,0],[1,0],[1,1],[0,1]];
  if(m)this.quad(this.xf(m,cx,cy,cz,a),this.xf(m,cx,cy,cz,b),this.xf(m,cx,cy,cz,c),this.xf(m,cx,cy,cz,d),xdir(m,[0,0,1]),col,uv);
  else this.quad(a,b,c,d,[0,0,1],col,uv);
 }
 /* lente rasa rente à superfície (olho/narina fundos, Wilson 31/12 17:16):
    disco levemente abaulado, borda em cz e centro só `depth` à frente —
    nada de esfera saltando para fora parecendo verruga de perto/de perfil */
 cap(cx,cy,cz,rx,ry,depth,col,m,seg=20,rings=4){
  const P=(f,t)=>{
   const x=cx+Math.cos(t)*rx*f,y=cy+Math.sin(t)*ry*f;
   const z=cz+depth*(1-f*f);
   let nx=2*depth*(x-cx)/(rx*rx),ny=2*depth*(y-cy)/(ry*ry),nz=1;
   const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   return{pos:[x,y,z],n:[nx,ny,nz]};};
  for(let j=0;j<rings;j++){const f0=j/rings,f1=(j+1)/rings;
   for(let i=0;i<seg;i++){const t0=i/seg*2*Math.PI,t1=(i+1)/seg*2*Math.PI;
    const a=P(f0,t0),b=P(f1,t0),c=P(f1,t1),d=P(f0,t1);
    if(m)this.quadN(this.xf(m,cx,cy,cz,a.pos),this.xf(m,cx,cy,cz,b.pos),
      this.xf(m,cx,cy,cz,c.pos),this.xf(m,cx,cy,cz,d.pos),
      xdir(m,a.n),xdir(m,b.n),xdir(m,c.n),xdir(m,d.n),col);
    else this.quadN(a.pos,b.pos,c.pos,d.pos,a.n,b.n,c.n,d.n,col);
   }}
 }
 sphere(cx,cy,cz,r,col,m,sx=1,sy=1,sz=1,seg=16,rings=12){
  for(let j=0;j<rings;j++){const p0=j/rings*Math.PI,p1=(j+1)/rings*Math.PI;
   for(let i=0;i<seg;i++){const t0=i/seg*2*Math.PI,t1=(i+1)/seg*2*Math.PI;
    const P=(p,t)=>{const n=[Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)];
     const nn=[n[0]/sx,n[1]/sy,n[2]/sz],l=Math.hypot(...nn)||1;
     return{pos:[cx+n[0]*r*sx,cy+n[1]*r*sy,cz+n[2]*r*sz],n:[nn[0]/l,nn[1]/l,nn[2]/l]};};
    const a=P(p0,t0),b=P(p0,t1),c=P(p1,t1),d=P(p1,t0);
    if(m)this.quadN(this.xf(m,cx,cy,cz,a.pos),this.xf(m,cx,cy,cz,b.pos),this.xf(m,cx,cy,cz,c.pos),this.xf(m,cx,cy,cz,d.pos),
      xdir(m,a.n),xdir(m,b.n),xdir(m,c.n),xdir(m,d.n),col);
    else this.quadN(a.pos,b.pos,c.pos,d.pos,a.n,b.n,c.n,d.n,col);
   }}
 }
 cone(cx,cy,cz,r,h,col,m,sx=1,sz=1){
  const seg=10,apex=[cx,cy+h/2,cz];
  for(let i=0;i<seg;i++){const t0=i/seg*2*Math.PI,t1=(i+1)/seg*2*Math.PI;
   const a=[cx+Math.cos(t0)*r*sx,cy-h/2,cz+Math.sin(t0)*r*sz],
         b=[cx+Math.cos(t1)*r*sx,cy-h/2,cz+Math.sin(t1)*r*sz];
   const n=xdir(mRotY(-(t0+t1)/2),[0,.45,1]);
   if(m)this.quad(this.xf(m,cx,cy,cz,a),this.xf(m,cx,cy,cz,b),this.xf(m,cx,cy,cz,apex),this.xf(m,cx,cy,cz,apex),xdir(m,n),col);
   else this.quad(a,b,apex,apex,n,col);
  }
 }
 cyl(cx,cy,cz,r,h,col,m,seg=12){
  for(let i=0;i<seg;i++){const t0=i/seg*2*Math.PI,t1=(i+1)/seg*2*Math.PI;
   const a=[cx+Math.cos(t0)*r,cy-h/2,cz+Math.sin(t0)*r],b=[cx+Math.cos(t1)*r,cy-h/2,cz+Math.sin(t1)*r],
         c=[cx+Math.cos(t1)*r,cy+h/2,cz+Math.sin(t1)*r],d=[cx+Math.cos(t0)*r,cy+h/2,cz+Math.sin(t0)*r];
   const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
   if(m)this.quadN(this.xf(m,cx,cy,cz,a),this.xf(m,cx,cy,cz,b),this.xf(m,cx,cy,cz,c),this.xf(m,cx,cy,cz,d),
     xdir(m,n0),xdir(m,n1),xdir(m,n1),xdir(m,n0),col);
   else this.quadN(a,b,c,d,n0,n1,n1,n0,col);
   const top=[cx,cy+h/2,cz],bot=[cx,cy-h/2,cz];
   if(m){this.quad(this.xf(m,cx,cy,cz,d),this.xf(m,cx,cy,cz,c),this.xf(m,cx,cy,cz,top),this.xf(m,cx,cy,cz,top),xdir(m,[0,1,0]),shade(col,1.05));
         this.quad(this.xf(m,cx,cy,cz,b),this.xf(m,cx,cy,cz,a),this.xf(m,cx,cy,cz,bot),this.xf(m,cx,cy,cz,bot),xdir(m,[0,-1,0]),shade(col,.7));}
   else{this.quad(d,c,top,top,[0,1,0],shade(col,1.05));this.quad(b,a,bot,bot,[0,-1,0],shade(col,.7));}
  }
 }
 /* cápsula orgânica (membros, alças, garrafas): cilindro + esferas nas pontas */
 capsule(cx,cy,cz,r,len,col,m,seg=12){
  this.cyl(cx,cy,cz,r,len,col,m,seg);
  const top=[cx,cy+len/2,cz],bot=[cx,cy-len/2,cz];
  const off=(p)=>m?this.xf(m,cx,cy,cz,p):p;
  const t2=off(top),b2=off(bot);
  const rm=m?m.map((v,i)=>i>=12&&i<=14?0:v):null; /* só rotação nas pontas */
  this.sphere(t2[0],t2[1],t2[2],r,col,rm,1,1,1,seg,Math.max(6,seg-4));
  this.sphere(b2[0],b2[1],b2[2],r,col,rm,1,1,1,seg,Math.max(6,seg-4));
 }
 /* caixa arredondada orgânica (superelipsoide): sem cantos de cubo */
 rbox(cx,cy,cz,sx,sy,sz,col,m,exp=.52,seg=14,rings=10){
  const shape=v=>Math.sign(v)*Math.pow(Math.abs(v),exp);
  for(let j=0;j<rings;j++){const p0=j/rings*Math.PI,p1=(j+1)/rings*Math.PI;
   for(let i=0;i<seg;i++){const t0=i/seg*2*Math.PI,t1=(i+1)/seg*2*Math.PI;
    const P=(p,t)=>{const n=[Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)];
     const s=[shape(n[0]),shape(n[1]),shape(n[2])];
     const pos=[cx+s[0]*sx/2,cy+s[1]*sy/2,cz+s[2]*sz/2];
     const nn=[s[0]/(sx*sx),s[1]/(sy*sy),s[2]/(sz*sz)],l=Math.hypot(...nn)||1;
     return{pos,n:[nn[0]/l,nn[1]/l,nn[2]/l]};};
    const a=P(p0,t0),b=P(p0,t1),c=P(p1,t1),d=P(p1,t0);
    if(m)this.quadN(this.xf(m,cx,cy,cz,a.pos),this.xf(m,cx,cy,cz,b.pos),this.xf(m,cx,cy,cz,c.pos),this.xf(m,cx,cy,cz,d.pos),
      xdir(m,a.n),xdir(m,b.n),xdir(m,c.n),xdir(m,d.n),col);
    else this.quadN(a.pos,b.pos,c.pos,d.pos,a.n,b.n,c.n,d.n,col);
   }}
 }
 build(){
  const mk=(arr)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return b;};
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.idx),gl.STATIC_DRAW);
  return{pos:mk(this.pos),nor:mk(this.nor),col:mk(this.col),uv:mk(this.uv),mat:mk(this.mat),idx:ib,count:this.idx.length};
 }
}

/* ---- shaders ---- */
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s;}
const prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
attribute vec3 aPos;attribute vec3 aNor;attribute vec3 aCol;attribute vec2 aUv;attribute vec4 aMat;
uniform mat4 uMvp;uniform mat4 uModel;
varying vec3 vCol;varying vec3 vNor;varying vec3 vWorld;varying vec2 vUv;varying vec4 vMat;varying vec2 vScreen;
void main(){vec4 w=uModel*vec4(aPos,1.0);vWorld=w.xyz;vNor=normalize(mat3(uModel)*aNor);
vCol=aCol;vUv=aUv;vMat=aMat;gl_Position=uMvp*vec4(aPos,1.0);
vScreen=gl_Position.xy/max(gl_Position.w,0.001);}`));
/* Iluminação cinematográfica (prompt mestre visual, 31/12/2026): luz principal
   quente + preenchimento frio + recorte, ambiente hemisférico, materiais PBR
   aproximados (rugosidade/metalicidade), pelo/tecido orgânico com sheen e
   detalhe procedural, reflexo de ambiente, oclusão de contato aproximada,
   névoa do ambiente, tonemap ACES e vinheta suave. Teto honesto: é o motor
   WebGL próprio do jogo, sem ray tracing nem sombras dinâmicas de verdade. */
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
precision mediump float;
varying vec3 vCol;varying vec3 vNor;varying vec3 vWorld;varying vec2 vUv;varying vec4 vMat;varying vec2 vScreen;
uniform sampler2D uTex;uniform float uUseTex;uniform float uEmissive;uniform float uAlpha;
uniform vec3 uCam;uniform float uShiny;uniform float uTime;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){p=mod(p,64.0);vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}
float ggx(vec3 n,vec3 h,float rough){float a=rough*rough;float a2=a*a;
 float ndh=max(dot(n,h),0.0);float d=ndh*ndh*(a2-1.0)+1.0;
 return a2/(3.14159*d*d+0.0001);}
void main(){
 vec3 base=vCol;float texA=1.0;
 if(uUseTex>0.5){vec4 t=texture2D(uTex,vUv);if(t.a<0.03)discard;base*=t.rgb;texA=t.a;}
 float rough=clamp(vMat.x,0.05,1.0);
 float metal=clamp(vMat.y,0.0,1.0);
 float fur=clamp(vMat.z,0.0,1.0);
 float emissive=vMat.w+uEmissive;
 /* detalhe procedural de superfície: quebra o "plástico liso" */
 float det=noise(vWorld*5.0)*0.6+noise(vWorld*23.0)*0.4;
 base*=0.93+0.14*det;
 if(fur>0.01){ /* fios/camadas de pelo ou trama de tecido, técnica leve */
  float strand=noise(vec3(vWorld.x*46.0,vWorld.y*7.0,vWorld.z*46.0));
  float strand2=noise(vec3(vWorld.x*90.0,vWorld.y*14.0,vWorld.z*90.0));
  base*=1.0+fur*((strand-0.5)*0.13+(strand2-0.5)*0.07);
  rough=clamp(rough+fur*(strand-0.5)*0.25,0.05,1.0);
 }
 vec3 albedo=pow(base,vec3(2.2));
 vec3 n=normalize(vNor);
 vec3 V=normalize(uCam-vWorld);
 if(dot(n,V)<0.0&&uAlpha<0.999)n=-n;
 float wrap=mix(0.12,0.55,fur); /* difuso macio orgânico (pele/pelo/tecido) */
 vec3 F0=mix(vec3(0.04),albedo,metal);
 /* ambiente hemisférico + oclusão de contato aproximada perto do piso */
 vec3 hemi=mix(vec3(0.34,0.40,0.42),vec3(0.78,0.88,0.98),n.y*0.5+0.5);
 float ao=mix(1.0,0.72+0.28*smoothstep(0.0,2.4,vWorld.y),1.0-abs(n.y));
 vec3 col=albedo*hemi*ao*1.45;
 /* luz principal quente (teto do mercado) */
 vec3 L1=normalize(vec3(0.42,0.88,0.30));
 float d1=pow(clamp((dot(n,L1)+wrap)/(1.0+wrap),0.0,1.0),1.35);
 col+=albedo*d1*vec3(1.30,1.16,0.96)*(1.0-metal*0.85);
 vec3 H1=normalize(L1+V);
 float fres1=pow(1.0-max(dot(H1,V),0.0),5.0);
 col+=ggx(n,H1,rough)*(F0+(1.0-F0)*fres1)*d1*vec3(1.30,1.16,0.96)*0.55;
 /* preenchimento frio do outro lado */
 vec3 L2=normalize(vec3(-0.62,0.42,-0.34));
 float d2=pow(clamp((dot(n,L2)+wrap)/(1.0+wrap),0.0,1.0),1.35);
 col+=albedo*d2*vec3(0.34,0.46,0.62)*(1.0-metal*0.85);
 vec3 H2=normalize(L2+V);
 col+=ggx(n,H2,rough)*F0*d2*vec3(0.34,0.46,0.62)*0.4;
 /* reflexo de ambiente (fresnel): piso polido, vidro, metal, olhos */
 vec3 R=reflect(-V,n);
 vec3 env=mix(vec3(0.20,0.30,0.36),vec3(0.85,0.93,1.0),smoothstep(-0.4,0.9,R.y));
 env+=pow(max(R.y,0.0),10.0)*vec3(0.9,0.95,1.0)*0.9; /* luminárias do teto */
 float fres=pow(1.0-max(dot(n,V),0.0),5.0);
 float envAmt=(0.04+0.96*fres)*pow(1.0-rough,2.0);
 col+=env*envAmt*mix(vec3(1.0),albedo*2.2,metal)*(0.35+uShiny);
 /* recorte/sheen de pelo e tecido nas bordas */
 col+=fur*pow(1.0-max(dot(n,V),0.0),2.6)*vec3(0.55,0.62,0.72)*(0.35+0.65*d1);
 col+=albedo*emissive;
 float dist=length(uCam-vWorld);
 float fog=smoothstep(80.0,190.0,dist);
 col=mix(col,vec3(0.62,0.74,0.85),fog*0.5);
 col=aces(col*1.38);
 col=pow(col,vec3(0.4545));
 float lum=dot(col,vec3(0.299,0.587,0.114));
 col=mix(vec3(lum),col,1.16); /* saturação viva de mercado */
 col*=1.0-0.16*dot(vScreen,vScreen); /* vinheta suave de cinema */
 gl_FragColor=vec4(col,uAlpha*texA);
}`));
gl.linkProgram(prog);gl.useProgram(prog);
gl.getExtension("OES_element_index_uint");
const A={pos:gl.getAttribLocation(prog,"aPos"),nor:gl.getAttribLocation(prog,"aNor"),
 col:gl.getAttribLocation(prog,"aCol"),uv:gl.getAttribLocation(prog,"aUv"),mat:gl.getAttribLocation(prog,"aMat")};
const U={};for(const n of["uMvp","uModel","uTex","uUseTex","uEmissive","uAlpha","uCam","uShiny","uTime"])U[n]=gl.getUniformLocation(prog,n);
let VP=mIdent(),camPos=[0,8,30];
function draw(mesh,model,opt={}){
 const mvp=mMul(VP,model);
 gl.uniformMatrix4fv(U.uMvp,false,mvp);gl.uniformMatrix4fv(U.uModel,false,model);
 gl.uniform3fv(U.uCam,camPos);
 gl.uniform1f(U.uUseTex,opt.tex?1:0);gl.uniform1f(U.uEmissive,opt.emissive||0);
 gl.uniform1f(U.uAlpha,opt.alpha===undefined?1:opt.alpha);gl.uniform1f(U.uShiny,opt.shiny||0);
 gl.uniform1f(U.uTime,performance.now()/1000);
 if(opt.tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,opt.tex);gl.uniform1i(U.uTex,0);}
 if(opt.alpha!==undefined&&opt.alpha<1){gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,opt.additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
 if(opt.doubleSide)gl.disable(gl.CULL_FACE);
 const bind=(buf,loc,size)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);};
 bind(mesh.pos,A.pos,3);bind(mesh.nor,A.nor,3);bind(mesh.col,A.col,3);bind(mesh.uv,A.uv,2);bind(mesh.mat,A.mat,4);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.idx);
 gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);
 if(opt.doubleSide)gl.enable(gl.CULL_FACE);
 if(opt.alpha!==undefined&&opt.alpha<1){gl.disable(gl.BLEND);gl.depthMask(true);}
}
function makeTexture(drawFn,w=512,h=256){
 const c=document.createElement("canvas");c.width=w;c.height=h;
 drawFn(c.getContext("2d"),w,h);
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
 const pot=v=>(v&(v-1))===0;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 if(pot(w)&&pot(h)){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);}
 else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 return t;
}

/* ---- texturas (placas, logo, rótulos) ---- */
/* Inglês primeiro, bandeirinhas 🇺🇸/🇧🇷 trocam tudo (Wilson, 31/12/2026 14:56) */
let lang=localStorage.getItem("alemao-lang-v2")||"en";
const T={
 pt:{objective:"🛒 Pegue os produtos da lista!",list:"📋 Lista de compras",listShort:"📋 Lista",progress:(a,b)=>`COMPRAS CONCLUÍDAS: ${a}/${b}`,
  aisle:"Corredor",goCheckout:"🧾 DIRIJA-SE AO CAIXA 01!",near:"🛒 Pegando…",wrong:"Esse não está na lista! 🙈",
  got:(n)=>`✅ ${n} no carrinho!`,coin:"🪙 +R$ 0,50",ticket:"🎟️ Ticket! Bônus +R$ 5,00",
  queue:"🧾 Na fila do caixa 01…",scanning:"LENDO PRODUTOS…",registered:"COMPRA REGISTRADA!",
  total:(v)=>`TOTAL DA COMPRA: ${v}`,winTitle:"PARABÉNS! 🏆",
  winText:"VOCÊ CONSEGUIU! COMPRA CONCLUÍDA COM SUCESSO!<br><b>VOCÊ GANHOU SUA COMPRA!</b> 🎉",
  loseTitle:"QUE PENA, ALEMÃO! 😢",
  loseText:(v,paid)=>`O TEMPO ACABOU! VOCÊ NÃO CONSEGUIU TERMINAR SUA COMPRA.<br><b>A COMPRA AGORA É POR SUA CONTA!</b><br>${paid?`Foram descontados ${v} do seu saldo.`:`Saldo insuficiente: ${v} ficaram como dívida.`}`,
  next:"PRÓXIMA FASE ▶",retry:"↻ TENTAR NOVAMENTE",home:"🏠 VOLTAR AO INÍCIO",
  soon:"🚧 A próxima fase está chegando! Por enquanto, tente bater seu recorde. 🐶",
  rTime:"⏱️ Tempo restante",rItems:"🛒 Produtos",rCoins:"🪙 Moedas",rTickets:"🎟️ Tickets",
  rValue:"🧾 Valor da compra",rScore:"⭐ Pontuação",rBalance:"💰 Saldo",rDebt:"📒 Dívida",
  half:"METADE DO PREÇO!",promo:"OFERTA!",welcome:"Bem-vindo à Rigas!",checkout:"CAIXA",
  hurry:"⏰ Corre, Alemão!",last10:"🔥 ÚLTIMOS 10 SEGUNDOS!",
  subtitle:"A CORRIDA DAS COMPRAS",play:"▶ JOGAR",quality:"Qualidade",high:"ALTO",light:"LEVE",
  grab:"PEGAR!",support:"💚 Apoie o criador",
  menuText:"O Alemão, mascote da <b>Rigas Supermercados</b>, tem <b>3 minutos</b> para pegar os <b>10 produtos da lista</b> nos 10 corredores, coletar moedas e tickets e finalizar no <b>caixa 01</b>. Se conseguir, <b>ganha a compra</b>! Se o tempo acabar… a compra é por conta dele. 😬",
  menuControls:"🎮 <b>Joystick</b> anda para frente, para trás e para os lados; botões <b>ANDAR</b> e <b>RÁPIDO</b> são a velocidade — ou WASD/setas + Shift. Arraste a tela para girar a câmera. Pare no produto brilhando e toque <b>PEGAR!</b> Siga a linha do GPS no chão!",
  credit:"Feito com assistência de IA · desenhado e dirigido por Wilson de Jesus (Ludwil Unity) · Rigas Supermercados",
  speech:{start:["Au au! Bora às compras! 🐶","3 minutos... eu consigo! 💪"],
   near:["Achei! Tá brilhando ali! ✨","É esse! Vou pegar! 🐾"],
   got:["Peguei! Próximo! 🛒","Isso! Um a menos! 🎉"],
   time60:t=>`Ai, ai... faltam ${t}! Preciso acelerar! ⏰`,
   time30:t=>`Estou sufocado! Só faltam ${t}! 😰`,
   time10:t=>`Corre, corre! Só ${t}! 🔥`,
   checkout:["Acelera por favor? Tô no relógio! 🙏","Passa rapidinho, por favor! ⏰"],
   excuse:["Com licença, dá espaço pra mim passar? 🙏","Licencinha, tô com pressa! 🐶"],
   goCheckout:["Agora pro caixa 01, rasgando! 🧾💨"],
   win:["GANHEI A COMPRA! 🎉🐶"],lose:["Ai... a compra é por minha conta 😢"],
   wrong:["Esse não tá na lista! 🙈"]}},
 en:{objective:"🛒 Grab the items on the list!",list:"📋 Shopping list",listShort:"📋 List",progress:(a,b)=>`SHOPPING DONE: ${a}/${b}`,
  aisle:"Aisle",goCheckout:"🧾 HEAD TO CHECKOUT 01!",near:"🛒 Grabbing…",wrong:"That's not on the list! 🙈",
  got:(n)=>`✅ ${n} in the cart!`,coin:"🪙 +R$ 0.50",ticket:"🎟️ Ticket! Bonus +R$ 5.00",
  queue:"🧾 In line at checkout 01…",scanning:"SCANNING ITEMS…",registered:"PURCHASE REGISTERED!",
  total:(v)=>`TOTAL: ${v}`,winTitle:"CONGRATULATIONS! 🏆",
  winText:"YOU DID IT! SHOPPING COMPLETED!<br><b>YOU WON YOUR GROCERIES!</b> 🎉",
  loseTitle:"OH NO, ALEMÃO! 😢",
  loseText:(v,paid)=>`TIME'S UP! YOU DIDN'T FINISH YOUR SHOPPING.<br><b>THE GROCERIES ARE ON YOU NOW!</b><br>${paid?`${v} was charged to your balance.`:`Not enough balance: ${v} became debt.`}`,
  next:"NEXT LEVEL ▶",retry:"↻ TRY AGAIN",home:"🏠 BACK TO START",
  soon:"🚧 The next level is coming soon! Beat your record meanwhile. 🐶",
  rTime:"⏱️ Time left",rItems:"🛒 Items",rCoins:"🪙 Coins",rTickets:"🎟️ Tickets",
  rValue:"🧾 Purchase total",rScore:"⭐ Score",rBalance:"💰 Balance",rDebt:"📒 Debt",
  half:"HALF PRICE!",promo:"SALE!",welcome:"Welcome to Rigas!",checkout:"CHECKOUT",
  hurry:"⏰ Hurry, Alemão!",last10:"🔥 LAST 10 SECONDS!",
  subtitle:"THE SHOPPING RACE",play:"▶ PLAY",quality:"Quality",high:"HIGH",light:"LIGHT",
  grab:"GRAB!",support:"💚 Support the creator",
  menuText:"Alemão, the <b>Rigas Supermercados</b> mascot, has <b>3 minutes</b> to grab the <b>10 items on the list</b> across the 10 aisles, collect coins and tickets and finish at <b>checkout 01</b>. Make it in time and he <b>wins the groceries</b>! Run out of time… and the groceries are on him. 😬",
  menuControls:"🎮 <b>Joystick</b> moves forward, back, left and right; <b>WALK</b> and <b>FAST</b> buttons set the speed — or WASD/arrows + Shift. Drag the screen to spin the camera. Stop by the glowing item and tap <b>GRAB!</b> Follow the GPS line on the floor!",
  credit:"Made with AI assistance · designed and directed by Wilson de Jesus (Ludwil Unity) · Rigas Supermercados",
  speech:{start:["Woof! Let's go shopping! 🐶","3 minutes... I can do it! 💪"],
   near:["Found it! It's glowing! ✨","That's the one! 🐾"],
   got:["Got it! Next one! 🛒","Yes! One less! 🎉"],
   time60:t=>`Oh no... ${t} left! I need to hurry! ⏰`,
   time30:t=>`I'm running out of breath! Only ${t} left! 😰`,
   time10:t=>`Run, run! Only ${t}! 🔥`,
   checkout:["Please hurry? I'm on the clock! 🙏","Scan fast, please! ⏰"],
   excuse:["Excuse me, could you let me through, please? 🙏","Excuse me, I'm in a hurry! 🐶"],
   goCheckout:["Now to checkout 01, full speed! 🧾💨"],
   win:["I WON THE GROCERIES! 🎉🐶"],lose:["Oh no... the groceries are on me 😢"],
   wrong:["That's not on the list! 🙈"]}}
};
const t=()=>T[lang];
function textTex(lines,bg,fg,accent){
 return makeTexture((g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.strokeStyle=accent||fg;g.lineWidth=10;g.strokeRect(8,8,w-16,h-16);
  g.fillStyle=fg;g.textAlign="center";g.textBaseline="middle";
  const n=lines.length;
  lines.forEach((ln,i)=>{g.font=`900 ${ln.size||54}px Arial`;
   g.fillText(ln.text,w/2,h*(i+1)/(n+1)+4);});
 });
}
let signTex=[],promoTex=[],checkoutTex=[],bannerTex=null,logoTex=null,coinTex=null,ticketTex=null;
function buildTextures(){
 signTex=AISLES.map((a,i)=>textTex([
   {text:`${t().aisle.toUpperCase()} ${String(i+1).padStart(2,"0")}`,size:44},
   {text:(lang==="pt"?a.pt:a.en).toUpperCase(),size:52}],a.color,"#ffffff","#ffffff"));
 promoTex=[textTex([{text:t().half,size:72}],"#d32f2f","#ffeb3b","#ffeb3b"),
           textTex([{text:t().promo,size:84}],"#f9a825","#b71c1c","#ffffff")];
 checkoutTex=CHECKOUTS.map(c=>textTex([{text:`${t().checkout} ${String(c.n).padStart(2,"0")}`,size:64}],
   c.n===1?"#2e7d32":"#0d47a1","#ffffff","#ffd600"));
 bannerTex=textTex([{text:"Rigas",size:110},{text:"Supermercados",size:56},{text:t().welcome,size:40}],
   "#29b6f6","#0d2a6b","#ffd600");
 logoTex=makeTexture((g,w,h)=>{
  g.clearRect(0,0,w,h);g.textAlign="center"; /* fundo transparente: assenta na polo */
  g.strokeStyle="#ffc400";g.lineWidth=13;g.lineCap="round";
  g.beginPath();g.moveTo(w*.52,h*.30);g.quadraticCurveTo(w*.72,h*.12,w*.9,h*.16);g.stroke();
  g.beginPath();g.moveTo(w*.14,h*.86);g.quadraticCurveTo(w*.42,h*.98,w*.66,h*.9);g.stroke();
  g.fillStyle="#0d2a6b";g.font="900 118px Arial";g.fillText("Rigas",w/2,h*.58);
  g.font="900 52px Arial";g.fillText("Supermercados",w/2,h*.80);
 },512,320);
 coinTex=makeTexture((g,w,h)=>{g.fillStyle="#ffd54f";g.fillRect(0,0,w,h);
  g.strokeStyle="#f9a825";g.lineWidth=18;g.beginPath();g.arc(w/2,h/2,w*.38,0,7);g.stroke();
  g.fillStyle="#e65100";g.font="900 150px Arial";g.textAlign="center";g.textBaseline="middle";g.fillText("$",w/2,h/2+6);},256,256);
 ticketTex=makeTexture((g,w,h)=>{g.fillStyle="#ec407a";g.fillRect(0,0,w,h);
  g.strokeStyle="#fff";g.setLineDash([14,10]);g.lineWidth=7;g.strokeRect(14,14,w-28,h-28);
  g.fillStyle="#fff";g.font="900 92px Arial";g.textAlign="center";g.textBaseline="middle";g.fillText("-10%",w/2,h/2);},384,192);
}

/* ---- supermercado (geometria estática fundida) ---- */
const C={white:hex("#ffffff"),cream:hex("#fff8e1"),navy:hex("#0d2a6b"),blue:hex("#1565c0"),
 sky:hex("#29b6f6"),skyLight:hex("#4fc3f7"),yellow:hex("#ffd600"),orange:hex("#fb8c00"),
 red:hex("#e53935"),green:hex("#43a047"),gray:hex("#90a4ae"),dark:hex("#37474f"),
 metal:hex("#b0bec5"),cardboard:hex("#c8a165"),pink:hex("#f8bbd0"),brown:hex("#6d4c41")};
let marketHigh=null,marketLow=null,glassHigh=null,glassLow=null,lightConeMesh=null,floorMesh=null,signMeshes=[],promoMeshes=[],checkoutSignMeshes=[],bannerMesh=null;
function buildMarket(detail){
 const g=new Geo(),glass=new Geo();
 glass.material(.08,.1,0,.06);
 const MW=WORLD.maxX-WORLD.minX,MD=WORLD.maxZ-WORLD.minZ;
 /* paredes amarelo-mostarda + faixa azul Rigas */
 const wall=hex("#e8b93c"),wallLow=hex("#0d47a1");
 g.material(.96,0,0,.05);
 for(let x=-90;x<=90;x+=18){g.box(x,8,WORLD.minZ-1,18.2,16,2,wall);
  g.box(x,8,WORLD.maxZ+1,18.2,16,2,wall);}
 for(let z=-54;z<=54;z+=18){g.box(WORLD.minX-1,8,z,2,16,18.2,wall);
  g.box(WORLD.maxX+1,8,z,2,16,18.2,wall);}
 g.box(0,1.1,WORLD.minZ-.4,MW+6,2.2,.8,wallLow);g.box(0,1.1,WORLD.maxZ+.4,MW+6,2.2,.8,wallLow);
 g.box(WORLD.minX-.4,1.1,0,.8,2.2,MD+6,wallLow);g.box(WORLD.maxX+.4,1.1,0,.8,2.2,MD+6,wallLow);
 /* janelões altos arredondados nas paredes laterais (luz de cidade) */
 g.material(.18,.1,0,.5);
 for(const sx of[WORLD.minX+.15,WORLD.maxX-.15])for(let z=-45;z<=45;z+=18){
  g.cyl(sx,11.5,z,3.4,.25,hex("#cfeefc"),mMul(mRotZ(Math.PI/2),mRotY(0)),20);
 }
 g.material(.92,0,0,0);
 /* teto, vigas e luminárias LED */
 g.material(.92,0,0,.5);
 for(let x=-90;x<=90;x+=18)for(let z=-54;z<=54;z+=18)
  g.box(x,16.4,z,18.2,.8,18.2,hex("#d7e6ee"));
 g.material(.7,.35,0,.28);
 for(let x=-90;x<=90;x+=18)for(let z=-54;z<=54;z+=18)g.box(x,15.6,z,1,1,18.2,hex("#78909c"));
 for(let z=-50;z<=50;z+=25)for(let x=-90;x<=90;x+=18)g.box(x,15.7,z,18.2,.7,1,hex("#78909c"));
 g.material(.4,0,0,1.6); /* luminárias LED emissivas */
 for(let i=0;i<10;i++)for(let z=-45;z<=45;z+=18){
  g.rbox(WORLD.aisleX(i),15.02,z,7.5,.3,2.4,hex("#ffffff"),null,.6,10,7);
  g.material(.5,.6,0,.05);
  g.box(WORLD.aisleX(i),15.2,z,7.9,.22,2.8,C.metal);
  g.material(.4,0,0,1.6);
 }
 /* prateleiras dos 10 corredores */
 const palettes=[["#ef5350","#ffb300","#66bb6a","#42a5f5","#ab47bc","#ff7043","#26a69a","#ec407a"],
  ["#ec407a","#ffee58","#8e24aa","#fb8c00"],["#29b6f6","#ef5350","#66bb6a","#ffb300"],
  ["#e3f2fd","#fff59d","#f8bbd0","#c8e6c9"],["#ef9a9a","#e53935","#ffccbc","#ffffff"],
  ["#66bb6a","#ffee58","#ff7043","#e53935","#ab47bc"],["#4fc3f7","#fff","#f48fb1","#a5d6a7"],
  ["#ce93d8","#90caf9","#f8bbd0","#ffffff"],["#80cbc4","#4db6ac","#fff9c4","#90caf9"],
  ["#bcaaa4","#8d6e63","#ffe0b2","#fff3e0"]];
 for(let i=0;i<10;i++){
  const cx=WORLD.aisleX(i),accent=hex(AISLES[i].color),pal=palettes[i].map(hex);
  for(const side of[-1,1]){
   const sx=cx+side*WORLD.shelfOff,face=-side;
   for(const seg of SHELF_SEGMENTS){
    const z0=seg[0],z1=seg[1],len=z1-z0,zc=(z0+z1)/2;
    g.material(.78,.15,0,0);
    g.box(sx,3.1,zc,1.9,6.2,len,shade(accent,.62));               /* fundo da gôndola */
    g.material(.55,.1,0,.05);
    g.box(sx,6.45,zc,2.3,.5,len,accent);                          /* topo colorido do corredor */
    g.material(.6,.1,0,0);
    /* pontas de gôndola arredondadas, sem cara de cubo (Wilson, 31/12/2026) */
    for(const zz of[z0,z1]){
     g.cyl(sx,3.1,zz,1.12,6.2,shade(accent,.78),null,18);
     g.sphere(sx,6.55,zz,1.12,accent,null,1,.42,1,14,10);
    }
    g.material(.32,.88,0,0);
    for(const zz of[z0+.4,zc,z1-.4])g.cyl(sx+face*.95,3.1,zz,.16,6.2,C.metal,null,10);
    for(let lvl=0;lvl<4;lvl++){
     const y=.75+lvl*1.5;
     g.material(.3,.9,0,0);
     g.box(sx+face*.55,y-.32,zc,1.15,.14,len,C.metal);           /* prateleira */
     const step=detail?1.9:3.8;
     for(let z=z0+.9;z<z1-.7;z+=step){
      if(rand()<.05)continue;
      const col=pal[Math.floor(rand()*pal.length)];
      const bw=.8+rand()*.5,bh=.85+rand()*.6,kind=rand();
      const px=sx+face*.62;
      if(kind<.34){ /* garrafas/latas redondas brilhantes */
       g.material(.26,.25,0,0);
       g.capsule(px,y+bh/2-.25,z,bw*.42,bh*.72,col,null,10);
       g.cyl(px,y+bh-.12,z,bw*.2,.28,shade(col,.8),null,10);
       g.material(.7,0,.2,0);
       g.cyl(px,y+bh*.55-.25,z,bw*.44,bh*.34,C.white,null,12);
      }else if(kind<.52){ /* potes/frutas arredondados */
       g.material(.42,0,.15,0);
       g.sphere(px,y+bh/2-.18,z,bw*.55,col,null,1,bh/(bw*1.1),1,9,7);
       g.material(.25,0,0,0);
       g.sphere(px+face*.34,y+bh*.72-.18,z,.16,C.white,null,.6,.6,.6,8,6);
      }else{ /* caixas arredondadas orgânicas com rótulo */
       g.material(.82,0,.25,0);
       g.rbox(px,y+bh/2-.25,z,bw,bh,.98,col,null,.5,10,7);
       g.material(.68,0,.2,0);
       g.box(px+face*(bw/2+.03),y+bh*.62-.25,z,.06,bh*.34,.62,C.white); /* rótulo */
      }
      if(detail&&rand()<.4){g.material(.4,0,.1,0);
       g.sphere(px,y+bh+.22-.25,z,bw*.34,shade(col,1.18),null,1,.8,1,9,7);}
     }
     g.material(.6,0,0,.14);
     for(let z=z0+1.6;z<z1-1;z+=5)                               /* etiquetas de preço */
      g.box(sx+face*1.16,y-.12,z,.05,.3,.8,rand()<.4?C.yellow:C.white);
    }
   }
  }
 }
 /* freezers/refrigerados no fundo e laterais */
 for(let x=-81;x<=81;x+=16.2){
  g.material(.45,.2,0,0);
  g.rbox(x,2.2,WORLD.minZ+2.6,15,4.4,2.6,hex("#eceff1"),null,.62,12,8);
  g.material(.5,0,0,.55);
  g.box(x,4.15,WORLD.minZ+3.6,14,.22,.5,hex("#e1f5fe"));          /* luz interna */
  g.material(.5,0,.1,.12);
  for(let k=0;k<9;k++)g.rbox(x-6.4+k*1.6,2.1+((k*7)%3)*.8,WORLD.minZ+3.35,1.25,1.05,.7,
   [C.red,C.sky,C.green,C.orange,C.pink][k%5],null,.5,8,6);      /* produtos atrás do vidro */
  glass.box(x,2.5,WORLD.minZ+3.95,14.2,3.2,.15,hex("#b3e5fc"));
  g.material(.5,.1,0,0);
  g.cyl(x,4.65,WORLD.minZ+2.6,1.45,15.2,C.sky,mRotZ(Math.PI/2),14);
 }
 for(const sx of[WORLD.minX+2.4,WORLD.maxX-2.4])for(let z=-45;z<=15;z+=15){
  g.material(.45,.2,0,0);
  g.rbox(sx,2.2,z,2.6,4.4,10.5,hex("#eceff1"),null,.62,12,8);
  g.material(.5,0,.1,.12);
  for(let k=0;k<6;k++)g.rbox(sx+(sx<0?.9:-.9),2.1+((k*5)%3)*.8,z-4+k*1.6,.7,1.05,1.25,
   [C.sky,C.pink,C.green,C.orange][k%4],null,.5,8,6);
  glass.box(sx+(sx<0?1.35:-1.35),2.5,z,.15,3.2,9.8,hex("#b3e5fc"));
  g.material(.5,.1,0,0);
  g.cyl(sx,4.65,z,1.45,10.7,C.sky,mRotX(Math.PI/2),14);
 }
 /* mesas de hortifrúti / balcões decorativos no fundo */
 for(const[x,z,col]of[[-45,-57.5,"#43a047"],[45,-57.5,"#fb8c00"],[0,-57.5,"#e53935"]]){
  g.material(.92,0,.3,0);
  g.rbox(x,1,z,16,2,3.6,C.cardboard,null,.66,12,8);
  g.material(.48,0,.2,0);
  for(let k=0;k<20;k++)g.sphere(x-7+rand()*14,2.3,z-1.1+rand()*2.2,.46,hex(col),null,1,1,1,12,9);
 }
 /* caixas registradoras */
 for(const c of CHECKOUTS){
  g.material(.48,.15,0,0);
  g.rbox(c.x,1.15,c.z,9.6,2.3,5,hex("#eceff1"),null,.6,12,8);
  g.material(.42,.1,0,0);
  g.box(c.x,2.42,c.z,9.8,.28,5.2,C.blue);
  g.material(.48,.15,0,0);
  g.cyl(c.x-4.8,1.15,c.z,1.15,2.3,hex("#eceff1"),null,16);
  g.cyl(c.x+4.8,1.15,c.z,1.15,2.3,hex("#eceff1"),null,16);
  g.material(.95,0,.2,0);
  g.box(c.x-1.8,2.62,c.z-.6,5.2,.18,1.8,C.dark);                 /* esteira */
  g.material(.4,.3,0,0);
  g.rbox(c.x+2.9,3.1,c.z-1,1.5,1.5,.35,C.dark,null,.6);           /* monitor */
  g.material(.3,0,0,.95);
  g.box(c.x+2.9,3.12,c.z-1.2,1.3,1.25,.06,hex("#a5d6a7"));       /* tela acesa */
  g.material(.4,0,0,.85);
  g.box(c.x+2.9,2.55,c.z+.4,1.1,.16,1.1,C.red);                   /* leitor */
  g.material(.32,.88,0,0);
  g.cyl(c.x,5.9,c.z,.18,7.6,C.metal,mRotZ(Math.PI/2),10);
  g.cyl(c.x-3.7,4.4,c.z,.16,2.9,C.metal,null,10);g.cyl(c.x+3.7,4.4,c.z,.16,2.9,C.metal,null,10);
 }
 /* carrinhos espalhados, paletes e caixas de papelão (longe dos corredores) */
 const cartSpots=[[-36,36],[36,35],[-72,-3],[72,-3],[0,-57],[-18,35.5],[-72,44]];
 for(const[x,z]of cartSpots)addCartGeo(g,x,0,z,rand()*6.28,false);
 for(const[x,z]of[[-90,24],[90,-20],[-90,-30],[90,30],[27,-57.5],[-36,44]]){
  g.material(.92,0,.35,0);
  g.box(x,.25,z,3.6,.5,3.6,hex("#a1887f"));
  for(let k=0;k<5;k++){const bx=x-1+rand()*2,by=.95+(k>2?1.15:0),bz=z-1+rand()*2;
   g.rbox(bx,by,bz,1.5,1.1,1.5,C.cardboard,null,.62,8,6);
   g.material(.85,0,.3,0);g.box(bx,by+.56,bz,1.52,.06,.34,hex("#a87f4f"));g.material(.92,0,.35,0);}
 }
 /* pilares redondos */
 for(const x of[-54,0,54])for(const z of[-3,36]){
  g.material(.55,.1,0,0);
  g.cyl(x,8,z,.95,16,hex("#eceff1"),null,20);
  g.material(.5,.1,0,.04);
  g.cyl(x,2,z,1.08,4,C.blue,null,20);
  g.material(.55,.1,0,0);
  g.sphere(x,16,z,.95,hex("#eceff1"),null,1,.5,1);
 }
 /* decoração cinematográfica: bandeirinhas, balões, plantas e pontas de
    gôndola promocionais — sem espaço vazio sem justificativa */
 if(detail){
  const flagCols=[C.red,C.yellow,C.sky,C.green,C.pink,C.orange];
  for(const z of[40,-3]){
   g.material(.8,0,.3,0);
   for(let x=-84;x<84;x+=4){
    const sag=Math.sin((x+84)/168*Math.PI*6)*1.1;
    const fc=flagCols[Math.abs(Math.round(x/4))%6];
    g.plane(x+2,13.9-sag,z,2.5,1.35,fc,mRotZ(.12));
    g.plane(x+2,13.9-sag,z-.04,2.5,1.35,fc,mRotZ(.12),true);
   }
  }
  for(const[bx,bz]of[[-84,44],[84,44],[-84,-56],[84,-56]]){
   for(let k=0;k<5;k++){
    g.material(.32,0,0,.06);
    g.sphere(bx+(rand()-.5)*2.4,6.4+rand()*1.8,bz+(rand()-.5)*2.4,.85,
     flagCols[k%6],null,.92,1.12,.92,14,11);
    g.material(.8,0,0,0);
    g.cyl(bx,3.4,bz,.03,5.4,C.gray,null,5);
   }
  }
  for(const x of[-63,-27,9,45,81])for(const z of[-3,36]){
   g.material(.85,0,.3,0);
   g.cyl(x,12.6,z,.85,.9,hex("#8d6e63"),null,12);
   g.material(.95,0,.7,0);
   g.sphere(x,13.6,z,1.5,hex("#43a047"),null,1.15,.8,1.15,12,9);
   g.sphere(x+.9,13.1,z+.5,.95,hex("#66bb6a"),null,1,.85,1,10,8);
   g.sphere(x-.9,13.2,z-.4,.9,hex("#2e7d32"),null,1,.85,1,10,8);
   g.material(.8,0,0,0);
   g.cyl(x,14.8,z,.05,2.2,C.dark,null,6);
  }
 }
 /* pontas promocionais empilhadas na entrada dos corredores */
 for(let i=0;i<10;i++){
  const cx=WORLD.aisleX(i),accent=hex(AISLES[i].color);
  g.material(.5,0,.1,.05);
  g.cyl(cx,.06,36.5,2.5,.12,shade(accent,.9),null,22);            /* círculo no chão */
  if(detail)for(let lvl=0;lvl<3;lvl++)for(let k=0;k<3-lvl;k++){
   g.material(.6,0,.2,0);
   g.rbox(cx-1.3+k*1.3+lvl*.65,.65+lvl*1.15,34.6,1.15,1.1,1.15,
    lvl===2?C.yellow:accent,null,.55,8,6);
  }
 }
 return{mesh:g.build(),glass:glass.build()};
}
function buildFloor(){
 const g=new Geo(),tile=6;
 g.material(.9,0,0,0);
 g.quad([WORLD.minX,-.02,WORLD.maxZ],[WORLD.maxX,-.02,WORLD.maxZ],[WORLD.maxX,-.02,WORLD.minZ],[WORLD.minX,-.02,WORLD.minZ],[0,1,0],hex("#0f6d7d"));
 g.material(.16,.06,0,0); /* porcelanato polido: reflexo das luminárias */
 for(let x=WORLD.minX;x<WORLD.maxX;x+=tile)for(let z=WORLD.minZ-2;z<WORLD.maxZ;z+=tile){
  const even=((Math.round(x/tile)+Math.round(z/tile))%2+2)%2===0;
  const col=even?hex("#23a9bf"):hex("#1b93a9");
  g.quad([x+.05,0,z+tile-.05],[x+tile-.05,0,z+tile-.05],[x+tile-.05,0,z+.05],[x+.05,0,z+.05],[0,1,0],col);
 }
 /* faixas de cor no chão por corredor, bem largas como ruas */
 g.material(.5,0,0,.04);
 for(let i=0;i<10;i++){const cx=WORLD.aisleX(i),col=hex(AISLES[i].color);
  g.quad([cx-.5,.02,34],[cx+.5,.02,34],[cx+.5,.02,-54],[cx-.5,.02,-54],[0,1,0],shade(col,.92));}
 /* avenida da frente, em direção aos caixas */
 g.material(.6,0,0,.1);
 g.quad([WORLD.minX+2,.015,46.5],[WORLD.maxX-2,.015,46.5],[WORLD.maxX-2,.015,45.6],[WORLD.minX+2,.015,45.6],[0,1,0],hex("#ffd600"));
 return g.build();
}
function buildSigns(){
 signMeshes=[];promoMeshes=[];checkoutSignMeshes=[];
 for(let i=0;i<10;i++){
  const cx=WORLD.aisleX(i);
  for(const z of[36.5,-56.5]){
   const g=new Geo();g.material(.55,.1,0,.12);
   g.box(cx,11.4,z,11,3,.35,hex(AISLES[i].color));
   g.cyl(cx-5.5,11.4,z,1.5,.35,hex(AISLES[i].color),mRotX(Math.PI/2),16);
   g.cyl(cx+5.5,11.4,z,1.5,.35,hex(AISLES[i].color),mRotX(Math.PI/2),16);
   g.cyl(cx-4.2,14.2,z,.1,2.8,C.metal,null,8);g.cyl(cx+4.2,14.2,z,.1,2.8,C.metal,null,8);
   g.plane(cx,11.4,z+.2,10.6,2.7,C.white);
   g.plane(cx,11.4,z-.2,10.6,2.7,C.white,null,true);
   signMeshes.push({mesh:g.build(),tex:signTex[i]});
  }
 }
 const promos=[[-45,-3,0],[27,-3,1],[-63,-30,1],[45,-30,0],[-9,-30,0],[63,-3,1]];
 for(const[x,z,ti]of promos){
  const g=new Geo();g.material(.55,.1,0,.12);
  g.box(x,12.6,z,7,2.6,.3,ti?C.yellow:C.red);
  g.cyl(x-3.5,12.6,z,1.3,.3,ti?C.yellow:C.red,mRotX(Math.PI/2),16);
  g.cyl(x+3.5,12.6,z,1.3,.3,ti?C.yellow:C.red,mRotX(Math.PI/2),16);
  g.cyl(x-3,14.4,z,.09,2.6,C.metal,null,8);g.cyl(x+3,14.4,z,.09,2.6,C.metal,null,8);
  g.plane(x,12.6,z+.18,6.6,2.3,C.white);
  g.plane(x,12.6,z-.18,6.6,2.3,C.white,null,true);
  promoMeshes.push({mesh:g.build(),tex:promoTex[ti]});
 }
 for(const c of CHECKOUTS){
  const g=new Geo();
  g.plane(c.x,10.8,c.z-1.2,8,2.5,C.white,null,true);
  checkoutSignMeshes.push({mesh:g.build(),tex:checkoutTex[c.n-1]});
 }
 const bg=new Geo();
 bg.plane(0,10.5,WORLD.minZ+.15,66,11,C.white);
 bg.plane(0,10.5,WORLD.maxZ-.15,66,11,C.white,null,true);
 bannerMesh=bg.build();
}

/* ---- carrinho de compras (azul-royal, base amarela, como a referência) ---- */
function addCartGeo(g,x,y,z,rot,filled){
 const m=mMul(mTrans(x,y,z),mRotY(rot));
 const royal=hex("#3565e8"),yel=hex("#ffc400");
 g.material(.38,.62,0,0); /* grade de metal pintado */
 /* cesto de grade: barras horizontais e verticais em trapézio */
 const topY=2.15,botY=1.15,topW=1.15,botW=.82,topL=1.55,botL=1.1;
 for(let lvl=0;lvl<4;lvl++){
  const f=lvl/3,yy=lerp(botY,topY,f),w=lerp(botW,topW,f),l=lerp(botL,topL,f);
  g.box(-w,yy,0,.09,.09,l*2,royal,m);g.box(w,yy,0,.09,.09,l*2,royal,m);
  g.box(0,yy,l,w*2,.09,.09,royal,m);g.box(0,yy,-l,w*2,.09,.09,royal,m);
 }
 for(let k=-3;k<=3;k++){
  const zz=k/3*topL;
  g.box(-topW+.12,1.65,zz*.82,.07,1.05,.07,royal,m);
  g.box(topW-.12,1.65,zz*.82,.07,1.05,.07,royal,m);
 }
 for(let k=-2;k<=2;k++){
  g.box(k/2*topW*.8,1.65,topL-.14,.07,1.05,.07,royal,m);
  g.box(k/2*topW*.8,1.65,-topL+.14,.07,1.05,.07,royal,m);
 }
 g.box(0,1.08,0,botW*2,.12,botL*2,royal,m);                       /* fundo do cesto */
 g.box(0,topY+.06,topL,topW*2+.15,.16,.16,royal,m);
 g.box(0,topY+.06,-topL,topW*2+.15,.16,.16,royal,m);
 g.box(-topW,topY+.06,0,.16,.16,topL*2,royal,m);
 g.box(topW,topY+.06,0,.16,.16,topL*2,royal,m);
 g.material(.45,.05,0,0);
 g.capsule(0,2.32,-topL-.28,.1,1.55,hex("#e53935"),mMul(m,mRotZ(Math.PI/2)),10); /* alça vermelha */
 g.material(.38,.62,0,0);
 g.box(-.8,2.2,-topL-.14,.12,.3,.3,royal,m);g.box(.8,2.2,-topL-.14,.12,.3,.3,royal,m);
 /* base amarela motorizada + rodas */
 g.material(.48,.08,0,0);
 g.rbox(0,.62,0,1.7,.55,2.7,yel,m,.58);                            /* base amarela motorizada */
 g.rbox(0,.95,1.15,1.5,.3,.7,shade(yel,.9),m,.58);
 g.material(.3,0,0,.9);
 g.sphere(0,.78,1.48,.3,hex("#fff9c4"),m,1,.7,.5);                /* farol aceso */
 g.material(.92,0,.1,0);
 for(const[wx,wz]of[[-.85,1.05],[.85,1.05],[-.85,-1.05],[.85,-1.05]]){
  const wm=mMul(m,mMul(mTrans(wx,.34,wz),mRotZ(Math.PI/2)));
  g.cyl(0,0,0,.34,.22,C.dark,wm,14);
  g.material(.3,.85,0,0);
  g.cyl(0,0,0,.15,.26,C.metal,wm,12);
  g.material(.92,0,.1,0);
 }
 if(filled){g.material(.65,0,.2,0);
  for(let k=0;k<5;k++)
   g.rbox(-.6+rand()*1.2,1.75,-1+rand()*2,.62,.7,.62,[C.red,C.green,C.sky,C.orange,C.pink][k],m,.55,10,8);}
}
/* ---- Alemão do prompt mestre visual (Wilson, 31/12/2026 15:42): referência
   oficial reenviada por ele — cachorro branco, orelhas grandes pontudas com
   interior rosado, olhos castanhos expressivos, focinho rosado, cabeça
   levemente inclinada, joinha, polo azul-celeste com mangas/gola azul-marinho
   e logotipo Rigas Supermercados, calça azul-celeste, cinto marinho com
   fivela prateada, tênis marinho de biqueira branca. Visual natural e
   orgânico (cápsulas/esferas lisas, pelo e tecido com material próprio),
   sem cubos. Substitui o cachorrinho fofo de orelhas caídas/jardineira do
   pedido anterior, mantendo o estilo arredondado. ---- */
const mouthTex={};
function buildMouths(){
 const mk=(draw)=>makeTexture((g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle="#4a3436";
  g.lineWidth=13;g.lineCap="round";draw(g,w,h);},256,128);
 mouthTex.happy=mk((g,w,h)=>{g.beginPath();g.arc(w/2,h*.25,w*.3,.25*Math.PI,.75*Math.PI);g.stroke();});
 mouthTex.open=mk((g,w,h)=>{g.fillStyle="#6d2c2c";g.beginPath();g.ellipse(w/2,h*.55,w*.24,h*.34,0,0,7);g.fill();
  g.fillStyle="#ef9a9a";g.beginPath();g.ellipse(w/2,h*.72,w*.15,h*.16,0,0,7);g.fill();});
 mouthTex.sad=mk((g,w,h)=>{g.beginPath();g.arc(w/2,h*1.05,w*.3,1.25*Math.PI,1.75*Math.PI);g.stroke();});
 mouthTex.flat=mk((g,w,h)=>{g.beginPath();g.moveTo(w*.32,h*.55);g.quadraticCurveTo(w/2,h*.62,w*.68,h*.5);g.stroke();});
 mouthTex.wow=mk((g,w,h)=>{g.fillStyle="#6d2c2c";g.beginPath();g.ellipse(w/2,h*.55,w*.13,h*.3,0,0,7);g.fill();});
}
function alemaoParts(){
 const white=hex("#ffffff"),softWhite=hex("#f4f8fc"),cream=hex("#fdf3e7"),
  pinkIn=hex("#f2b8c1"),pinkDeep=hex("#e58ba0"),nose=hex("#a85f52"),noseDark=hex("#7c4038"),
  iris=hex("#7a4416"),black=hex("#17130f"),cheek=hex("#f6cdd2"),
  polo=hex("#35b6f2"),poloLight=hex("#5cc6f7"),navy=hex("#123a9e"),navyDark=hex("#0d2a6b"),
  pants=hex("#2fb3f0"),silver=hex("#cfd8dc");
 const FUR=[.94,0,1,0],FABRIC=[.9,0,.45,0],GLOSS=[.22,0,0,0];
 /* tronco: polo azul-celeste orgânica, gola/mangas azul-marinho, cinto e calça */
 const body=new Geo();
 body.material(...FABRIC);
 body.sphere(0,2.42,0,.88,polo,null,1.04,1.12,.86);              /* tronco da polo */
 body.sphere(0,2.18,.34,.68,poloLight,null,.98,.92,.66);          /* barriguinha */
 body.sphere(0,3.06,.02,.7,polo,null,1.08,.58,.86);               /* ombros/peito */
 body.material(.55,0,.2,0);
 body.cyl(0,3.24,.05,.52,.3,navy,null,18);                        /* gola polo */
 body.rbox(-.3,3.16,.48,.42,.34,.14,navy,mRotX(.5));              /* lapelas da gola */
 body.rbox(.3,3.16,.48,.42,.34,.14,navy,mRotX(.5));
 body.rbox(0,2.92,.66,.3,.62,.12,navyDark,mRotX(.12));            /* carcela */
 body.material(.35,0,0,0);
 body.sphere(0,3.04,.74,.075,hex("#4fc3f7"));                     /* botões */
 body.sphere(0,2.82,.76,.075,hex("#4fc3f7"));
 body.material(...FUR);
 body.capsule(0,3.42,0,.34,.34,white);                           /* pescoço peludo */
 /* cinto azul-marinho com fivela prateada */
 body.material(.6,0,.15,0);
 body.cyl(0,1.72,0,.82,.34,navyDark,mScale(1,1,.84),20);
 body.material(.28,.9,0,0);
 body.rbox(0,1.72,.7,.52,.4,.14,silver);
 body.material(.7,0,0,0);
 body.rbox(0,1.72,.76,.34,.24,.06,navyDark);
 /* quadril da calça azul-celeste + bolsos marinho */
 body.material(...FABRIC);
 body.sphere(0,1.42,0,.8,pants,null,1.02,.78,.86);
 body.rbox(-.62,1.42,.42,.34,.5,.16,navy,mRotZ(.25));
 body.rbox(.62,1.42,.42,.34,.5,.16,navy,mRotZ(-.25));
 /* pernas separadas (passada ao andar) com tênis marinho de biqueira branca */
 const legL=new Geo(),legR=new Geo();
 for(const[g,s]of[[legL,-1],[legR,1]]){
  g.material(...FABRIC);
  g.capsule(s*.42,-.55,0,.36,.72,pants);                          /* perna da calça */
  g.sphere(s*.42,-1.02,.02,.37,pants,null,1,.72,1);               /* barra */
  g.material(.55,0,.1,0);
  g.rbox(s*.42,-1.3,.14,.62,.34,1.05,navy);                       /* tênis */
  g.material(.5,0,0,0);
  g.sphere(s*.42,-1.34,.58,.3,white,null,1,.72,.85);              /* biqueira branca */
  g.rbox(s*.42,-1.48,.16,.66,.16,1.12,white);                     /* sola branca */
  g.rbox(s*.42,-1.58,.16,.68,.08,1.14,navyDark);                  /* faixa da sola */
  g.material(.85,0,.3,0);
  for(let k=0;k<3;k++)                                            /* cadarços brancos */
   g.capsule(s*.42,-1.16+k*.02,.34-k*.17,.045,.34,white,mRotZ(Math.PI/2),8);
 }
 /* cabeça: focinho rosado modelado, olhos castanhos, orelhas pontudas */
 const head=new Geo();
 head.material(...FUR);
 head.sphere(0,0,0,.94,white,null,1.0,.96,.96);                  /* crânio */
 head.sphere(-.52,-.34,.42,.42,softWhite,null,.9,.85,.9);         /* bochechas */
 head.sphere(.52,-.34,.42,.42,softWhite,null,.9,.85,.9);
 head.sphere(0,.34,.3,.72,white,null,1.02,.8,.9);                 /* testa */
 head.material(.92,0,.8,0);
 head.sphere(0,-.34,.66,.52,cream,null,1.02,.8,.95);              /* focinho */
 head.sphere(0,-.62,.52,.36,cream,null,1.05,.62,.8);              /* queixo */
 head.material(...GLOSS);
 head.sphere(0,-.14,1.08,.24,nose,null,1.15,.8,.72);             /* nariz rosado */
 /* narinas FUNDAS (Wilson, 31/12 17:16): lente escura rente à superfície
    do nariz, com miolo ainda mais escuro — cavidade, não bolinha p/ fora */
 for(const s of[-1,1]){
  const tilt=mMul(mRotY(s*.38),mRotX(.32));
  head.material(.55,0,0,0);
  head.cap(s*.105,-.195,1.224,.058,.044,.006,noseDark,tilt);
  head.material(.7,0,0,0);
  head.cap(s*.105,-.195,1.228,.034,.026,.004,shade(noseDark,.55),tilt);
 }
 head.material(.15,0,0,.18);
 head.cap(-.08,-.02,1.2,.05,.032,.005,C.white,mMul(mRotY(-.3),mRotX(-.38))); /* brilho rente */
 head.material(.95,0,.7,0);
 head.sphere(-.66,-.42,.58,.2,cheek,null,.9,.62,.4);              /* rosado discreto */
 head.sphere(.66,-.42,.58,.2,cheek,null,.9,.62,.4);
 /* sobrancelhas clarinhas */
 head.material(...FUR);
 head.capsule(-.4,.44,.82,.05,.3,cream,mRotZ(1.25),8);
 head.capsule(.4,.44,.82,.05,.3,cream,mRotZ(-1.25),8);
 /* olhos castanhos FUNDOS e encaixados (Wilson, 31/12 17:16): órbita com
    sombra, branco, íris, pupila e brilho como lentes rasas rente à cabeça,
    inclinadas seguindo a curvatura — de perfil/de perto lê como olho de
    verdade, sem esfera preta saltando parecendo verruga */
 const eyeL=new Geo(),eyeR=new Geo();
 for(const[g,s]of[[eyeL,-1],[eyeR,1]]){
  const tilt=mMul(mRotY(s*.4),mRotX(-.14));
  g.material(.95,0,.7,0);
  g.cap(s*.4,.16,.766,.2,.22,.02,shade(softWhite,.86),tilt);       /* órbita */
  g.material(.2,0,0,0);
  g.cap(s*.4,.16,.778,.168,.188,.028,white,tilt);                  /* branco */
  g.material(.12,0,0,0);
  g.cap(s*.4,.16,.798,.108,.124,.016,iris,tilt);                   /* íris castanha */
  g.cap(s*.4,.16,.808,.056,.066,.009,black,tilt);                  /* pupila */
  g.material(.05,0,0,.4);
  g.cap(s*.362,.228,.814,.03,.036,.004,C.white,tilt);              /* brilho */
  g.cap(s*.448,.095,.812,.016,.019,.003,C.white,tilt);
 }
 /* orelhas grandes pontudas, interior rosado (referência oficial) */
 const earL=new Geo(),earR=new Geo();
 for(const[g,s]of[[earL,-1],[earR,1]]){
  g.material(...FUR);
  g.cone(s*.58,.72,-.06,.44,1.3,white,mMul(mRotZ(-s*.3),mScale(1,1,.52)));
  g.material(.9,0,.6,0);
  g.cone(s*.56,.66,.1,.3,1.02,pinkIn,mMul(mRotZ(-s*.3),mScale(1,1,.34)));
  g.material(.92,0,.6,0);
  g.cone(s*.55,.6,.17,.19,.72,pinkDeep,mMul(mRotZ(-s*.3),mScale(1,1,.3)));
 }
 /* bracinhos: manga marinho + antebraço peludo + pulso (a mão é peça
    separada, aberta ou fechada conforme a pose) */
 const armL=new Geo(),armR=new Geo();
 for(const[g,s]of[[armL,-1],[armR,1]]){
  g.material(...FABRIC);
  g.capsule(s*.2,-.32,0,.34,.42,navy,mRotZ(s*.55));               /* manga azul-marinho */
  g.material(...FUR);
  g.capsule(s*.44,-.82,.04,.26,.5,white,mRotZ(s*.35));            /* antebraço */
  g.sphere(s*.5,-1.14,.1,.23,white,null,1,1.05,.85);              /* pulso gordinho */
 }
 /* mãozinha humana fofinha estilo Disney Pixar (Wilson, 31/12 17:16):
    palma gordinha, 4 dedos proporcionais saindo da borda da palma e
    polegar na lateral interna da palma — nada de dedo solto perto do
    cotovelo. Aberta p/ pegar/celebrar; fechada p/ joinha e segurar o
    carrinho, com o polegar esticado para cima no joinha. */
 const handGeo=(s,fist)=>{
  const g=new Geo(),px=s*.45,py=-1.36,pz=.14;
  g.material(...FUR);
  g.sphere(px,py,pz,.27,white,null,.98,1.1,.74);                  /* palma gordinha */
  g.material(.92,0,.7,0);
  g.sphere(px,py-.02,pz+.15,.19,softWhite,null,.88,1,.42);        /* almofadinha da palma */
  const dxs=[-.165,-.055,.055,.165],lens=[.2,.26,.24,.17],rs=[.072,.078,.076,.066];
  g.material(...FUR);
  for(let i=0;i<4;i++){
   if(fist){ /* dedos dobrados em fileira na frente da palma */
    g.capsule(px+dxs[i],py-.17,pz+.2,rs[i]+.004,.1,shade(white,.92),mRotZ(Math.PI/2),10);
    g.sphere(px+dxs[i],py-.26,pz+.16,rs[i],softWhite);
   }else{ /* dedos esticados, levemente abertos em leque */
    g.capsule(px+dxs[i]*1.06,py-.24-lens[i]/2,pz+.03,rs[i],lens[i],white,
     mMul(mRotZ(-dxs[i]*1.15),mRotX(.14)),10);
    g.sphere(px+dxs[i],py-.22,pz+.13,rs[i]*.92,softWhite);        /* nós dos dedos */
   }
  }
  if(fist){ /* polegar esticado além dos dedos dobrados (joinha legível
               quando o braço levanta; p/ frente segurando o carrinho) */
   g.capsule(px-s*.24,py-.38,pz+.18,.095,.42,white,mRotZ(-s*.14),10);
   g.sphere(px-s*.29,py-.66,pz+.18,.1,white);
  }else{ /* polegar diagonal na lateral interna da palma */
   g.capsule(px-s*.28,py-.06,pz+.1,.085,.24,white,
    mMul(mRotZ(s*.78),mRotX(.35)),10);
   g.sphere(px-s*.38,py-.2,pz+.16,.082,white);
  }
  return g;
 };
 const handL=handGeo(-1,false),handR=handGeo(1,false);
 const fistL=handGeo(-1,true),fistR=handGeo(1,true);
 /* rabinho branco peludo */
 const tail=new Geo();
 tail.material(...FUR);
 tail.capsule(0,.28,-.18,.2,.55,white,mRotX(.7));
 tail.sphere(0,.62,-.42,.24,softWhite);
 const mouth=new Geo();mouth.material(.9,0,0,0);mouth.plane(0,-.58,1.02,.46,.23,C.white);
 const logoF=new Geo();logoF.material(.9,0,.2,0);logoF.plane(0,2.58,.76,1.18,.74,C.white);
 const logoB=new Geo();logoB.material(.9,0,.2,0);logoB.plane(0,2.55,-.76,1.3,.82,C.white,null,true);
 const buildAll=o=>Object.fromEntries(Object.entries(o).map(([k,g])=>[k,g.build()]));
 return buildAll({body,head,eyeL,eyeR,earL,earR,armL,armR,handL,handR,fistL,fistR,legL,legR,tail,mouth,logoF,logoB});
}
let ALE=null;
function drawAlemao(x,z,heading,expr,time,pose,grabP=0,speed=0){
 /* pose: drive | thumbs | celebrate | sad | grab | idle — animação orgânica:
    respiração, passada, balanço das orelhas, rabinho, cabeça inclinada */
 const moving=pose==="drive"&&speed>.6;
 const stepPh=time*(3.2+speed*.5),stepAmp=clamp(speed/19,0,1)*.6;
 const bounce=pose==="celebrate"?Math.abs(Math.sin(time*7))*.42:
  moving?Math.abs(Math.sin(stepPh))*.09:Math.sin(time*2.2)*.025;
 const lean=moving?clamp(speed*.004,0,.12):0;
 const breathe=1+Math.sin(time*2.2)*.012;
 const base=mMul(mTrans(x,bounce,z),mMul(mRotY(heading),
  mMul(mRotX(lean),mScale(1.1,1.1*breathe,1.1))));
 const sad=expr==="sad";
 draw(ALE.body,base);
 draw(ALE.logoF,base,{tex:logoTex,emissive:.06,doubleSide:true});
 draw(ALE.logoB,base,{tex:logoTex,emissive:.06,doubleSide:true});
 /* pernas com passada (pivô no quadril) */
 const legSwing=moving?Math.sin(stepPh)*stepAmp:0;
 const legM=(s,sw)=>mMul(base,mMul(mTrans(0,1.62,0),mRotX(sw)));
 draw(ALE.legL,legM(-1,legSwing));draw(ALE.legR,legM(1,-legSwing));
 /* rabinho abanando */
 draw(ALE.tail,mMul(base,mMul(mTrans(0,1.55,-.68),
  mRotY(Math.sin(time*(moving?11:6))*.45))));
 /* cabeça inclinada simpática (referência), balanço suave */
 const headBob=moving?Math.sin(stepPh*2)*.04:Math.sin(time*2.2)*.03;
 const tilt=sad?.26:(expr==="happy"?.1:expr==="excited"?.06:.045)+Math.sin(time*1.7)*.02;
 const headYaw=moving?Math.sin(stepPh)*.05:Math.sin(time*.9)*.08;
 const headM=mMul(base,mMul(mTrans(0,3.86+headBob,0),
  mMul(mRotY(headYaw),mRotZ(tilt))));
 draw(ALE.head,headM);
 /* olhos: piscada + expressão */
 const blink=(time%3.4)<.13?.15:1;
 const eyeSy=expr==="excited"||expr==="celebrate"?.5:expr==="surprised"?1.3:sad?.72:1;
 const eyeM=mMul(headM,mMul(mTrans(0,.16,.82),mMul(mScale(1,eyeSy*blink,1),mTrans(0,-.16,-.82))));
 draw(ALE.eyeL,eyeM);draw(ALE.eyeR,eyeM);
 /* orelhas pontudas: caem na tristeza, levantam na surpresa, balançam andando */
 const earFlop=moving?Math.sin(stepPh*2)*.09:Math.sin(time*2.6)*.03;
 const earRot=sad?.55:expr==="surprised"?-.22:expr==="excited"||expr==="celebrate"?-.14:0;
 draw(ALE.earL,mMul(headM,mMul(mTrans(-.5,.55,-.05),
  mMul(mRotZ(earRot+earFlop),mTrans(.5,-.55,.05)))));
 draw(ALE.earR,mMul(headM,mMul(mTrans(.5,.55,-.05),
  mMul(mRotZ(-earRot-earFlop),mTrans(-.5,-.55,.05)))));
 const mouth=expr==="sad"?"sad":expr==="surprised"?"wow":expr==="excited"||expr==="celebrate"?"open":
   expr==="focused"||expr==="anxious"?"flat":"happy";
 draw(ALE.mouth,headM,{tex:mouthTex[mouth],emissive:.05,doubleSide:true});
 /* bracinhos por pose (pivô no ombro) */
 const swing=moving?Math.sin(stepPh)*.1:Math.sin(time*2.2)*.05;
 let aL,aR,zL=0,zR=0;
 if(pose==="drive"){aL=-1.12+swing*.4;aR=-1.12-swing*.4;zL=.18;zR=-.18;}
 else if(pose==="celebrate"){aL=-2.75+Math.sin(time*7)*.3;aR=-2.75-Math.sin(time*7)*.3;zL=.55;zR=-.55;}
 else if(pose==="grab"){aL=-.7;zL=.3;aR=lerp(-.8,-1.95,grabP);zR=lerp(-.15,-.4,grabP);}
 else if(pose==="thumbs"){aL=.12;zL=.42;aR=-.45;zR=2.55;} /* joinha da referência */
 else if(pose==="sad"){aL=.35;zL=.16;aR=.35;zR=-.16;}
 else{aL=swing;zL=.34;aR=-swing;zR=-.34;}
 const shoulder=(s,a,zz)=>mMul(base,mMul(mTrans(s*.55,3.02,0),
  mMul(mRotZ(zz),mRotX(a))));
 draw(ALE.armL,shoulder(-1,aL,zL));draw(ALE.armR,shoulder(1,aR,zR));
 /* mão fechada no joinha e segurando o carrinho; aberta nas outras poses */
 const fist=pose==="thumbs"||pose==="drive";
 draw(fist?ALE.fistL:ALE.handL,shoulder(-1,aL,zL));
 draw(fist?ALE.fistR:ALE.handR,shoulder(1,aR,zR));
 /* sombra de contato suave */
 drawBlob(x,z,1.7);
}
let blobMesh=null,blobTex=null;
function drawBlob(x,z,r){
 if(!blobMesh){const g=new Geo();g.material(1,0,0,0);
  g.quad([-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1],[0,1,0],hex("#ffffff"));blobMesh=g.build();
  blobTex=makeTexture((c,w,h)=>{const gr=c.createRadialGradient(w/2,h/2,8,w/2,h/2,w/2);
   gr.addColorStop(0,"rgba(4,26,38,0.85)");gr.addColorStop(.62,"rgba(4,26,38,0.42)");
   gr.addColorStop(1,"rgba(4,26,38,0)");c.fillStyle=gr;c.fillRect(0,0,w,h);},256,256);}
 draw(blobMesh,mMul(mTrans(x,.035,z),mScale(r,1,r)),{tex:blobTex,alpha:.5});
}
/* ---- pessoas (clientes, funcionários e operadores) — orgânicas, sem
   genérico plano (prompt mestre visual): tronco arredondado, braços com
   balanço, cabelos variados, olhos e sorriso ---- */
function personParts(shirt,pants,skin,hair,style,employee){
 const g=new Geo();
 g.material(.9,0,.4,0);
 for(const s of[-1,1]){
  g.capsule(s*.3,.85,0,.24,.95,pants);                            /* pernas */
  g.material(.55,0,.1,0);
  g.rbox(s*.3,.14,.1,.4,.26,.78,C.dark);                          /* sapatos */
  g.material(.9,0,.4,0);
 }
 g.sphere(0,1.62,0,.58,pants,null,1.05,.72,.88);                  /* quadril */
 g.sphere(0,2.3,0,.66,shirt,null,1.08,1.12,.84);                 /* tronco */
 g.sphere(0,2.78,0,.56,shirt,null,1.12,.6,.86);                  /* ombros */
 if(employee){ /* polo Rigas: gola marinho + logo no peito */
  g.material(.6,0,.2,0);g.cyl(0,3.02,.02,.34,.22,C.navy,null,14);
 }
 g.material(.75,0,.55,0);                                         /* pele */
 g.capsule(0,3.08,0,.2,.22,skin);                                 /* pescoço */
 g.sphere(0,3.58,0,.54,skin,null,.92,1.04,.96);                   /* cabeça */
 g.sphere(0,3.44,.46,.2,skin,null,.8,.7,.7);                      /* rosto/bochechas */
 g.material(.45,0,.3,0);
 g.sphere(0,3.5,.5,.085,shade(skin,.94),null,.85,.95,.75);        /* nariz embutido no rosto */
 for(const s of[-1,1]){ /* olhos fundos rente ao rosto, sem bolinha saltando */
  const tilt=mMul(mRotY(s*.42),mRotX(-.1));
  g.material(.2,0,0,0);
  g.cap(s*.2,3.66,.462,.062,.075,.012,hex("#241a12"),tilt);
  g.material(.05,0,0,.35);
  g.cap(s*.182,3.7,.472,.02,.024,.003,C.white,tilt);
 }
 g.material(.9,0,.5,0);
 if(style===0){g.sphere(0,3.86,-.08,.56,hair,null,.98,.72,.98);}  /* cabelo curto */
 else if(style===1){g.sphere(0,3.9,-.14,.55,hair,null,.98,.78,1);
  g.sphere(0,4.14,-.42,.26,hair);}                                /* coque */
 else if(style===2){g.rbox(0,3.94,-.04,.92,.42,.92,hair);}        /* topete */
 else if(style===3){g.sphere(0,3.72,-.2,.57,hair,null,1,.95,1);
  g.sphere(-.5,3.3,-.15,.26,hair,null,.7,1.5,.8);
  g.sphere(.5,3.3,-.15,.26,hair,null,.7,1.5,.8);}                 /* cabelo comprido */
 /* style 4 = careca */
 const logo=new Geo();
 if(employee){logo.material(.9,0,.2,0);logo.plane(0,2.42,.56,.78,.5,C.white);}
 const armL=new Geo(),armR=new Geo();
 for(const[ag,s]of[[armL,-1],[armR,1]]){
  ag.material(.9,0,.4,0);
  ag.capsule(s*.16,-.3,0,.21,.4,shirt,mRotZ(s*.4));               /* manga */
  ag.material(.75,0,.55,0);
  ag.capsule(s*.34,-.78,.02,.16,.5,skin,mRotZ(s*.22));            /* antebraço */
  ag.sphere(s*.44,-1.16,.08,.18,skin,null,.95,1.12,.72);          /* palma */
  for(const dx of[-.09,0,.09])                                    /* dedinhos na borda da palma */
   ag.capsule(s*.44+dx,-1.38,.1,.05,.12,skin,mRotZ(-dx*1.2),8);
  ag.capsule(s*.44-s*.17,-1.2,.13,.055,.15,skin,mRotZ(s*.75),8);  /* polegar lateral */
 }
 return{body:g.build(),armL:armL.build(),armR:armR.build(),
  logo:employee?logo.build():null};
}
let people=[];
function buildPeople(){
 const skins=[hex("#ffcc9e"),hex("#c68642"),hex("#8d5524"),hex("#ffe0bd"),hex("#a0663a")];
 const shirts=["#ef5350","#42a5f5","#66bb6a","#ffb300","#ab47bc","#26a69a","#ff7043","#5c6bc0"].map(hex);
 const pants=["#37474f","#1565c0","#6d4c41","#263238","#455a64"].map(hex);
 const hairs=["#212121","#5d4037","#f9a825","#757575","#3e2723","#8e24aa"].map(hex);
 people=[];
 for(let k=0;k<16;k++){
  const aisle=Math.floor(rand()*10),x=WORLD.aisleX(aisle)+(rand()<.5?-2.2:2.2);
  people.push({parts:personParts(shirts[k%8],pants[k%5],skins[k%5],hairs[k%6],k%5,false),
   x,z:-48+rand()*76,dir:rand()<.5?1:-1,speed:.9+rand()*1.1,cart:k%2===0,phase:rand()*9,employee:false});
 }
 for(let k=0;k<5;k++){ /* funcionários Rigas repondo */
  const aisle=[1,3,5,7,8][k];
  people.push({parts:personParts(C.sky,C.sky,skins[k%5],hairs[(k+2)%6],(k+1)%5,true),
   x:WORLD.aisleX(aisle)+3.1,z:-38+k*16,dir:0,speed:0,cart:false,phase:rand()*9,employee:true});
 }
 for(const c of CHECKOUTS) /* operadores */
  people.push({parts:personParts(C.sky,C.sky,skins[c.n%5],hairs[c.n%6],c.n%5,true),
   x:c.x+2.9,z:c.z+2.4,dir:0,speed:0,cart:false,phase:c.n,employee:true,operator:true});
 /* cliente na fila do caixa 1, à frente do Alemão */
 people.push({parts:personParts(hex("#ef5350"),hex("#37474f"),skins[1],hairs[1],0,false),
  x:CAIXA1.queueX,z:CAIXA1.queueZ+4.6,dir:0,speed:0,cart:true,phase:2,employee:false,queue:true});
}

/* ---- produtos da lista, moedas e tickets ---- */
function itemMeshFor(it){
 const g=new Geo(),col=hex(AISLES[it.aisle].color);
 g.material(.5,0,.1,.05);
 const kind=it.aisle;
 if(kind===2||kind===3){g.cyl(0,.75,0,.42,1.5,col);g.cyl(0,1.62,0,.16,.3,C.red);
  g.box(0,.8,.43,.55,.6,.05,C.white);}
 else if(kind===5){g.box(0,.35,0,1.5,.5,1.1,C.cardboard);
  for(let k=0;k<6;k++)g.sphere(-.5+(k%3)*.5,.85,-.25+Math.floor(k/3)*.5,.3,[C.red,C.orange,C.green][k%3]);}
 else if(kind===6){g.cyl(0,.22,0,.85,.44,hex("#fff3e0"));g.cyl(0,.48,0,.78,.1,hex("#ffcc80"));
  for(let k=0;k<5;k++)g.sphere(Math.cos(k*2.2)*.45,.56,Math.sin(k*2.2)*.45,.13,C.red);}
 else if(kind===4){g.box(0,.4,0,1.4,.6,1,hex("#eceff1"));g.sphere(0,.85,0,.5,hex("#ffccbc"),null,1.25,.75,.9);}
 else if(kind===9){g.box(0,.7,0,.95,1.4,.7,hex("#6d4c41"));g.box(0,.85,.37,.7,.7,.05,C.cream);
  g.sphere(0,.9,.42,.2,hex("#3e2723"),null,1,.75,.4);}
 else{g.material(.75,0,.25,.05);g.rbox(0,.75,0,1.05,1.5,.75,col,null,.52);
  g.material(.65,0,.2,.05);g.box(0,.95,.4,.8,.75,.05,C.white);
  g.material(.6,0,.15,0);g.rbox(0,1.58,0,1.1,.16,.8,shade(col,.75),null,.6);}
 return g.build();
}
let coinMesh=null,ticketMesh=null,arrowMesh=null,beamMesh=null,ringMesh=null;
function buildPickups(){
 const cg=new Geo();cg.material(.22,.95,0,.3); /* ouro metálico */
 const m=mRotX(Math.PI/2);
 cg.cyl(0,0,0,.55,.14,hex("#ffd54f"),m,20);
 cg.plane(0,0,.09,.95,.95,C.white);
 cg.plane(0,0,-.09,.95,.95,C.white,null,true);
 coinMesh=cg.build();
 const tg=new Geo();tg.material(.8,0,.25,.18);tg.box(0,0,0,1.25,.75,.06,C.white);
 tg.plane(0,0,.05,1.2,.7,C.white);tg.plane(0,0,-.05,1.2,.7,C.white,null,true);
 ticketMesh=tg.build();
 const ag=new Geo();ag.material(.5,0,0,.9);ag.cone(0,0,0,.55,1.2,C.yellow,mRotX(Math.PI));
 arrowMesh=ag.build();
 const bg=new Geo();bg.material(.6,0,0,1);bg.cyl(0,4,0,.8,8,hex("#ffee58"),null,14);beamMesh=bg.build();
 const rg=new Geo();rg.material(.5,0,0,.9);
 for(let k=0;k<20;k++){const a=k/20*2*Math.PI;
  rg.box(Math.cos(a)*1.5,.12,Math.sin(a)*1.5,.42,.24,.42,C.yellow,mRotY(-a));}
 ringMesh=rg.build();
}
let coins=[],tickets=[];
function buildCoinsTickets(){
 coins=[];tickets=[];
 for(let i=0;i<10;i++){const cx=WORLD.aisleX(i);
  for(let z=-48;z<=28;z+=7)if(Math.abs(z+3)>4)coins.push({x:cx+(i%2?2:-2),z,taken:false});
  for(let z=-42;z<=24;z+=14)tickets.push({x:cx,z:z+3,taken:false});
 }
 for(let x=-72;x<=72;x+=12)coins.push({x,z:36.5,taken:false});
 for(let x=-72;x<=72;x+=12)coins.push({x,z:-3,taken:false});
}

/* ---- áudio sintetizado ---- */
const AudioSys={ctx:null,master:null,vol:.8,muted:false,musicTimer:0,note:0,rollGain:null,
 init(){if(this.ctx)return;try{
  this.ctx=new(window.AudioContext||window.webkitAudioContext)();
  this.master=this.ctx.createGain();this.master.gain.value=this.vol;this.master.connect(this.ctx.destination);
  const len=this.ctx.sampleRate*1.2,buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
  const d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*.5;
  const src=this.ctx.createBufferSource();src.buffer=buf;src.loop=true;
  const f=this.ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=420;
  this.rollGain=this.ctx.createGain();this.rollGain.gain.value=0;
  src.connect(f);f.connect(this.rollGain);this.rollGain.connect(this.master);src.start();
 }catch(e){}},
 tone(fr,dur=.15,type="sine",vol=.25,slide=0,delay=0){if(!this.ctx||this.muted)return;
  const t0=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),g=this.ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(fr,t0);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,fr+slide),t0+dur);
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+dur);
  o.connect(g);g.connect(this.master);o.start(t0);o.stop(t0+dur+.02);},
 coin(){this.tone(1320,.12,"sine",.22);this.tone(1760,.2,"sine",.2,0,.07);},
 ticket(){[880,1175,1568].forEach((f,i)=>this.tone(f,.16,"triangle",.22,0,i*.08));},
 collect(){this.tone(660,.14,"triangle",.28,320);this.tone(990,.22,"triangle",.24,0,.1);},
 error(){this.tone(220,.25,"square",.14,-70);},
 beep(){this.tone(1568,.09,"square",.16);},
 bark(){this.tone(420,.11,"sawtooth",.2,-190);this.tone(460,.11,"sawtooth",.18,-210,.15);},
 gps(){this.tone(1047,.12,"sine",.16);this.tone(1319,.16,"sine",.16,0,.12);},
 warn(){this.tone(880,.18,"square",.18);this.tone(880,.18,"square",.18,0,.24);},
 victory(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>this.tone(f,.34,"triangle",.26,0,i*.17));},
 defeat(){[392,370,349,311].forEach((f,i)=>this.tone(f,.42,"triangle",.24,-25,i*.3));},
 music(dt,intense){if(!this.ctx||this.muted)return;this.musicTimer-=dt;
  if(this.musicTimer>0)return;this.musicTimer=intense?.21:.3;
  const scale=[523,587,659,784,880,784,659,587,523,587,659,587,523,440,523,587];
  const f=scale[this.note++%scale.length];
  this.tone(f,.24,"triangle",.1);if(this.note%4===1)this.tone(f/2,.5,"sine",.09);
  if(intense&&this.note%2===0)this.tone(1568,.08,"square",.045);},
 setRoll(v){if(this.rollGain)this.rollGain.gain.value=this.muted?0:clamp(v,0,.2);}
};

/* ---- estado da partida ---- */
const profile=JSON.parse(localStorage.getItem("alemao-profile")||"null")||{balance:200,debt:0,best:0};
let st=createState(profile);
const player={x:WORLD.aisleX(4),z:38,heading:0,speed:0,vx:0,vz:0,steer:0,boost:.6,expr:"happy",exprT:0,wheel:0};
let itemMeshes=[],path=[],pathT=0,cameraPos=[0,8,52],shake=0,particles=[],flyItems=[],shotCam=null;
let camYaw=Math.PI,camPitch=.45,camDragT=0;              /* câmera que gira (Wilson 14:56) */
let grabT=-1,grabItem=null,grabTouched=false;            /* pegar tocando, esticando a mãozinha */
let bubbleT=0,excuseCd=0,nearSaidFor=-1,checkoutSaid=false;
let checkoutT=0,scannedShown=0,endShown=false,quality=localStorage.getItem("alemao-quality")||"auto";
let fpsAcc=0,fpsN=0,fpsT=0,pixelCap=2,detailHigh=true,mapBig=false,listOpen=false,elapsed=0;
const keys={};
function saveProfile(){profile.balance=st.balance;profile.debt=st.debt;
 localStorage.setItem("alemao-profile",JSON.stringify(profile));}
function currentTarget(){
 const it=st.items.find(i=>!i.done);
 if(it)return{x:it.x,z:it.z,item:it,label:`${lang==="pt"?it.pt:it.en} · ${t().aisle} ${String(it.aisle+1).padStart(2,"0")}`};
 return{x:CAIXA1.queueX,z:CAIXA1.queueZ,item:null,label:t().goCheckout};
}
function refreshPath(){const tg=currentTarget();path=findPath(player.x,player.z,tg.x,tg.z);}
function toast(msg,ms=2200){const el=$("toast");el.textContent=msg;el.style.opacity=1;
 clearTimeout(toast._h);toast._h=setTimeout(()=>el.style.opacity=0,ms);}
function setExpr(e,secs=2.2){player.expr=e;player.exprT=secs;}
/* Balãozinho dele conversando/reclamando (Wilson, 31/12/2026 14:56) */
function say(text,secs=2.8){const el=$("bubble");el.textContent=text;
 el.style.opacity=1;bubbleT=secs;AudioSys.bark();}
function sayKey(key,secs=2.8){const v=t().speech[key];
 say(Array.isArray(v)?v[Math.floor(Math.random()*v.length)]:v,secs);}
function sayTime(key){say(t().speech[key](fmtTime(st.time)),3.2);}
function startRun(){
 st=createState(profile);itemMeshes=st.items.map(itemMeshFor);
 buildCoinsTickets();particles=[];flyItems=[];endShown=false;checkoutT=0;scannedShown=0;
 /* início livre, de cara para o primeiro corredor da lista (Wilson) */
 const sp=spawnPointFor(st.order);
 player.x=sp.x;player.z=sp.z;player.heading=sp.heading;player.speed=0;
 player.vx=0;player.vz=0;player.boost=.7;
 camYaw=sp.heading;camPitch=.45;camDragT=0;grabT=-1;grabItem=null;
 listOpen=false;mapBig=false;$("minimap").style.width="";$("minimap").style.height="";
 nearSaidFor=-1;checkoutSaid=false;excuseCd=0;
 cameraPos=cameraEye(player.x,player.z,camYaw,camPitch,15);
 st.phase="playing";setExpr("happy",3);
 $("menu").classList.add("hidden");$("endScreen").classList.add("hidden");
 $("hud").classList.remove("hidden");
 AudioSys.init();if(AudioSys.ctx&&AudioSys.ctx.state==="suspended")AudioSys.ctx.resume();
 refreshPath();updateHUD(true);sayKey("start",3.2);
}
function endRun(won){
 st.phase=won?"victory":"defeat";st.score=computeScore(st,won);
 if(won){profile.best=Math.max(profile.best||0,st.score);AudioSys.victory();setExpr("celebrate",99);
  confetti();sayKey("win",4);}
 else{AudioSys.defeat();setExpr("sad",99);sayKey("lose",4);}
 saveProfile();AudioSys.setRoll(0);
 setTimeout(()=>showEnd(won),won?1600:900);
}
function showEnd(won){
 if(endShown)return;endShown=true;
 $("endEmoji").textContent=won?"🏆🐶🎉":"😢🐶";
 $("endTitle").textContent=won?t().winTitle:t().loseTitle;
 const total=listTotal(st);
 $("endText").innerHTML=won?t().winText:t().loseText(fmtBRL(st.charged),st.charged<=profile.balance+st.charged&&st.debt===0||st._paid);
 $("endResults").innerHTML=
  `<span>${t().rTime}</span><b>${fmtTime(st.time)}</b>
   <span>${t().rItems}</span><b>${st.collected}/${st.items.length}</b>
   <span>${t().rCoins}</span><b>${st.coins}</b>
   <span>${t().rTickets}</span><b>${st.tickets}</b>
   <span>${t().rValue}</span><b>${fmtBRL(total)}</b>
   <span>${t().rScore}</span><b>${st.score}</b>
   <span>${t().rBalance}</span><b>${fmtBRL(st.balance)}</b>
   ${st.debt>0?`<span>${t().rDebt}</span><b>${fmtBRL(st.debt)}</b>`:""}`;
 $("btnNext").textContent=t().next;$("btnRetry").textContent=t().retry;$("btnHome").textContent=t().home;
 $("btnNext").classList.toggle("hidden",!won);
 $("endScreen").classList.remove("hidden");
}
function fmtTime(s){s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function confetti(){for(let k=0;k<130;k++)particles.push({
 x:player.x+(Math.random()-.5)*7,y:5+Math.random()*4,z:player.z+(Math.random()-.5)*7,
 vx:(Math.random()-.5)*3,vy:-1-Math.random()*2,vz:(Math.random()-.5)*3,life:2.6,
 col:[C.red,C.yellow,C.sky,C.green,C.pink][k%5],size:.22});}
function burst(x,y,z,col,n=16){for(let k=0;k<n;k++)particles.push({
 x,y,z,vx:(Math.random()-.5)*5,vy:2+Math.random()*3.5,vz:(Math.random()-.5)*5,
 life:.8,col,size:.16});}

/* ---- entrada: joystick p/ todos os lados + ANDAR/RÁPIDO + câmera que gira
   arrastando a tela (Wilson, 31/12/2026 14:56) ---- */
keys.joyX=0;keys.joyY=0;
function bindHold(id,key){const el=$(id);
 const on=e=>{e.preventDefault();keys[key]=true;el.classList.add("on");};
 const off=e=>{e.preventDefault();keys[key]=false;el.classList.remove("on");};
 el.addEventListener("pointerdown",on);el.addEventListener("pointerup",off);
 el.addEventListener("pointerleave",off);el.addEventListener("pointercancel",off);}
bindHold("btnWalk","gas");       /* ANDAR */
bindHold("btnFast","fast");      /* RÁPIDO, em cima do ANDAR */
{ /* joystick redondo: frente, trás, esquerda e direita */
 const joy=$("joystick"),knob=$("joyKnob");let joyId=null;
 const move=e=>{
  const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=e.clientX-cx,dy=e.clientY-cy;
  const max=r.width/2-10,len=Math.hypot(dx,dy);
  if(len>max){dx*=max/len;dy*=max/len;}
  keys.joyX=dx/max;keys.joyY=dy/max;
  knob.style.transform=`translate(${dx}px,${dy}px)`;
 };
 joy.addEventListener("pointerdown",e=>{e.preventDefault();joyId=e.pointerId;
  try{joy.setPointerCapture(joyId);}catch(err){}move(e);});
 joy.addEventListener("pointermove",e=>{if(e.pointerId===joyId)move(e);});
 const end=e=>{if(e.pointerId!==joyId)return;joyId=null;
  keys.joyX=0;keys.joyY=0;knob.style.transform="";};
 joy.addEventListener("pointerup",end);joy.addEventListener("pointercancel",end);
}
{ /* arrastar a tela gira a câmera: ver o mercado, o rostinho dele, as prateleiras.
     Toque curto no produto brilhando também pega. */
 let dragId=null,lx=0,ly=0,moved=0;
 canvas.addEventListener("pointerdown",e=>{dragId=e.pointerId;lx=e.clientX;ly=e.clientY;moved=0;});
 canvas.addEventListener("pointermove",e=>{
  if(e.pointerId!==dragId)return;
  const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;
  moved+=Math.abs(dx)+Math.abs(dy);
  if(moved>6){camYaw-=dx*.0055;camPitch=clamp(camPitch+dy*.004,.12,1.05);camDragT=2.8;}
 });
 const end=e=>{
  if(e.pointerId!==dragId)return;dragId=null;
  if(moved<=6&&st.phase==="playing"){ /* toque: pegou no produto brilhando? */
   const tg=currentTarget();
   if(tg.item){const pr=project(tg.item.x,2.2,tg.item.z);
    if(pr&&Math.hypot(pr[0]-e.clientX,pr[1]-e.clientY)<80)startGrab();}
  }
 };
 canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
}
function project(x,y,z){
 const m=VP,cw=m[3]*x+m[7]*y+m[11]*z+m[15];
 if(cw<=0)return null;
 const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13];
 return[(cx/cw*.5+.5)*innerWidth,(.5-cy/cw*.5)*innerHeight];
}
addEventListener("keydown",e=>{
 const k=e.key.toLowerCase();
 if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();
 if(k==="arrowup"||k==="w")keys.fwd=true;
 if(k==="arrowdown"||k==="s")keys.back=true;
 if(k==="arrowleft"||k==="a")keys.left=true;
 if(k==="arrowright"||k==="d")keys.right=true;
 if(k==="shift")keys.fast=true;
 if(k==="e"||k===" ")startGrab();
 if(k==="q")camYaw+=.35;if(k==="e"&&e.altKey)camYaw-=.35;
 if(k==="m")toggleMap();if(k==="l")toggleList();
});
addEventListener("keyup",e=>{const k=e.key.toLowerCase();
 if(k==="arrowup"||k==="w")keys.fwd=false;
 if(k==="arrowdown"||k==="s")keys.back=false;
 if(k==="arrowleft"||k==="a")keys.left=false;
 if(k==="arrowright"||k==="d")keys.right=false;
 if(k==="shift")keys.fast=false;});
function toggleMap(){mapBig=!mapBig;const m=$("minimap");
 m.style.width=mapBig?"min(78vw,430px)":"";m.style.height=mapBig?"auto":"";}
function renderListState(){
 const p=$("listPanel");
 p.classList.toggle("collapsed",!listOpen);
 p.setAttribute("aria-expanded",String(listOpen));
 p.title=listOpen?t().list:t().listShort;
 $("listCart").classList.toggle("hidden",!listOpen);
 $("listTitle").textContent=listOpen?t().list:t().listShort;
 $("btnList").title=`${t().listShort} (L)`;
 positionMinimap();setTimeout(positionMinimap,240);
}
function toggleList(){listOpen=!listOpen;renderListState();}
$("btnMap").onclick=toggleMap;$("btnList").onclick=toggleList;
$("listPanel").onclick=toggleList;
$("listPanel").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();toggleList();}};
$("btnSound").onclick=()=>{AudioSys.muted=!AudioSys.muted;$("btnSound").textContent=AudioSys.muted?"🔇":"🔊";};
function setLang(l){lang=l;localStorage.setItem("alemao-lang-v2",l);
 document.documentElement.lang=lang==="pt"?"pt-BR":"en";
 $("btnLangEN").classList.toggle("active",lang==="en");
 $("btnLangPT").classList.toggle("active",lang==="pt");
 $("walkLabel").textContent=lang==="pt"?"ANDAR":"WALK";
 $("fastLabel").textContent=lang==="pt"?"RÁPIDO":"FAST";
 $("grabLabel").textContent=t().grab;
 $("boostLabel").textContent=lang==="pt"?"⚡ RÁPIDO":"⚡ FAST";
 $("menuSubtitle").textContent=t().subtitle;
 $("menuText").innerHTML=t().menuText;
 $("menuControls").innerHTML=t().menuControls;
 $("btnPlay").textContent=t().play;
 $("qualityLabel").textContent=t().quality;
 $("optAlto").textContent=t().high;$("optLeve").textContent=t().light;
 $("menuCredit").textContent=t().credit;
 $("support").textContent=t().support;
 $("btnNext").textContent=t().next;$("btnRetry").textContent=t().retry;
 $("btnHome").textContent=t().home;
 buildTextures();buildSigns();updateHUD(true);}
$("btnLang").onclick=()=>setLang(lang==="pt"?"en":"pt");
$("btnLangEN").onclick=()=>setLang("en");
$("btnLangPT").onclick=()=>setLang("pt");
$("btnPlay").onclick=startRun;
$("btnRetry").onclick=startRun;
$("btnHome").onclick=()=>{st.phase="menu";$("endScreen").classList.add("hidden");
 $("hud").classList.add("hidden");$("menu").classList.remove("hidden");
 player.x=WORLD.aisleX(4);player.z=38;player.heading=0;player.speed=0;player.vx=0;player.vz=0;setExpr("happy",99);};
$("btnNext").onclick=()=>toast(t().soon,3200);
$("quality").value=quality;
$("quality").onchange=e=>{quality=e.target.value;localStorage.setItem("alemao-quality",quality);applyQuality();};
$("volume").oninput=e=>{AudioSys.vol=e.target.value/100;
 if(AudioSys.master)AudioSys.master.gain.value=AudioSys.vol;};
function applyQuality(){
 if(quality==="ultra"){pixelCap=2;detailHigh=true;}
 else if(quality==="alto"){pixelCap=1.5;detailHigh=true;}
 else if(quality==="leve"){pixelCap=1;detailHigh=false;}
 resize();
}
function startGrab(){
 if(st.phase!=="playing"||grabT>=0)return false;
 const tg=currentTarget();
 if(!tg.item)return false;
 if(canGrab(player.x,player.z,Math.hypot(player.vx,player.vz),tg.item)){
  grabT=0;grabItem=tg.item;grabTouched=false;
  player.vx=0;player.vz=0;setExpr("excited",1.8);
  return true;
 }
 const nearShelf=SHELVES.some(b=>circleHitsAABB(player.x,player.z,3.4,b));
 if(nearShelf){toast(t().wrong);sayKey("wrong",1.8);AudioSys.error();setExpr("surprised",1.2);}
 return false;
}
function touchGrabbed(){
 const it=grabItem;if(!it)return;
 const r=collectItem(st,it.id);
 if(r.ok){
  flyItems.push({mesh:itemMeshes[it.id],x:it.x,y:2.2,z:it.z,t:0});
  burst(it.x,2.6,it.z,C.yellow,22);
  AudioSys.collect();setExpr("excited",2.4);
  toast(t().got(lang==="pt"?it.pt:it.en));
  if(r.complete){toast(t().goCheckout,3000);AudioSys.gps();sayKey("goCheckout",3.2);}
  else sayKey("got",2.2);
  refreshPath();updateHUD(true);
 }
}
const tryInteract=startGrab;
$("btnGrab").onclick=()=>startGrab();

/* ---- HUD ---- */
function positionMinimap(){
 const list=$("listPanel"),mm=$("minimap");
 const top=list.offsetTop+list.offsetHeight+8;
 mm.style.top=`calc(${top}px + env(safe-area-inset-top))`;
}
function updateHUD(rebuildList){
 $("coins").textContent=st.coins;$("tickets").textContent=st.tickets;
 $("balance").textContent=fmtBRL(st.balance);
 $("progress").textContent=t().progress(st.collected,st.items.length);
 renderListState();
 if(rebuildList){
  $("listItems").innerHTML=st.items.map(it=>
   `<li class="${it.done?"done":""}">${it.done?"✅":"⬜"} ${lang==="pt"?it.pt:it.en}
    <span class="aisle">${String(it.aisle+1).padStart(2,"0")}</span></li>`).join("");
  positionMinimap();
 }
 const tg=currentTarget();
 const dist=Math.round(Math.hypot(player.x-tg.x,player.z-tg.z));
 $("objective").textContent=st.phase==="queue"||st.phase==="scanning"?t().queue:
   `${tg.item?"🎯":"🧾"} ${tg.label} · ${dist}m`;
 $("boostFill").style.width=Math.round(player.boost*100)+"%";
}
function drawMinimap(){
 const mm=$("minimap"),g=mm.getContext("2d"),W=mm.width,H=mm.height;
 const sx=x=>(x-WORLD.minX)/(WORLD.maxX-WORLD.minX)*W;
 const sz=z=>(z-WORLD.minZ)/(WORLD.maxZ-WORLD.minZ)*H;
 g.fillStyle="#08305e";g.fillRect(0,0,W,H);
 for(let i=0;i<10;i++){g.fillStyle=AISLES[i].color;
  g.fillRect(sx(WORLD.aisleX(i)-5.2),sz(-52),sx(WORLD.aisleX(i)+5.2)-sx(WORLD.aisleX(i)-5.2),sz(32)-sz(-52));}
 g.fillStyle="#2e7d32";g.fillRect(sx(-88),sz(47),sx(88)-sx(-88),sz(56)-sz(47));
 g.fillStyle="#fff";g.font="900 17px Arial";g.textAlign="center";
 g.fillText("01",sx(CAIXA1.x),sz(CAIXA1.z)+6);
 if(path.length>1){g.strokeStyle="#ffee58";g.lineWidth=4;g.beginPath();
  path.forEach((p,i)=>i?g.lineTo(sx(p.x),sz(p.z)):g.moveTo(sx(p.x),sz(p.z)));g.stroke();}
 const tg=currentTarget();
 g.fillStyle="#ffeb3b";g.beginPath();g.arc(sx(tg.x),sz(tg.z),8+Math.sin(elapsed*6)*2,0,7);g.fill();
 g.strokeStyle="#e65100";g.lineWidth=3;g.stroke();
 g.save();g.translate(sx(player.x),sz(player.z));g.rotate(Math.atan2(Math.sin(player.heading),-Math.cos(player.heading))+Math.PI);
 g.fillStyle="#fff";g.beginPath();g.moveTo(0,-11);g.lineTo(8,9);g.lineTo(-8,9);g.closePath();g.fill();
 g.strokeStyle="#0d47a1";g.stroke();g.restore();
}

/* ---- atualização da partida ---- */
function update(dt){
 elapsed+=dt;
 if(player.exprT>0){player.exprT-=dt;
  if(player.exprT<=0&&!["victory","defeat"].includes(st.phase))
   player.expr=st.time<=30&&st.phase==="playing"?"surprised":"focused";}
 /* pessoas circulando */
 for(const p of people){
  if(p.queue&&st.phase==="queue"){p.z=lerp(p.z,CAIXA1.queueZ+5.4,dt*.7);}
  else if(p.dir!==0&&!p.employee){
   p.z+=p.dir*p.speed*dt;
   if(p.z>30){p.dir=-1;}if(p.z<-50){p.dir=1;}
   p.x+=Math.sin(elapsed*.7+p.phase)*dt*.25;
  }
 }
 if(!["playing","queue","scanning"].includes(st.phase)){AudioSys.setRoll(0);return;}
 const events=tickTimer(st,dt);
 for(const ev of events){
  if(ev==="warn60"){toast(t().hurry);AudioSys.warn();setExpr("surprised",2);sayTime("time60");}
  if(ev==="warn30"){toast(t().hurry);AudioSys.warn();setExpr("surprised",2.5);sayTime("time30");}
  if(ev==="warn10"){toast(t().last10);AudioSys.warn();setExpr("surprised",3);sayTime("time10");}
  if(ev==="timeout"){
   const r=settleDefeat(st);st._paid=r.paid;endRun(false);return;
  }
 }
 AudioSys.music(dt,st.time<=45);
 if(st.phase==="queue"||st.phase==="scanning"){
  player.speed=lerp(player.speed,0,dt*4);player.vx=player.vz=0;AudioSys.setRoll(0);
  if(!checkoutSaid){checkoutSaid=true;sayKey("checkout",3);}
  checkoutT+=dt;setExpr("anxious",.5);
  const msg=$("checkoutMsg");msg.classList.remove("hidden");
  if(st.phase==="queue"){
   msg.textContent=checkoutT<2.2?t().queue:t().scanning;
   if(checkoutT>2.2&&Math.floor(checkoutT*3)!==scannedShown){scannedShown=Math.floor(checkoutT*3);AudioSys.beep();}
   if(checkoutT>=4.2){st.phase="scanning";checkoutT=0;scannedShown=0;sayKey("checkout",2.6);}
  }else{
   const per=.42,should=Math.min(st.items.length,Math.floor(checkoutT/per));
   while(scannedShown<should){scannedShown++;AudioSys.beep();
    burst(CAIXA1.x+2.9,3.4,CAIXA1.z-1,C.green,6);}
   msg.innerHTML=scannedShown<st.items.length?
    `${t().scanning} ${scannedShown}/${st.items.length}`:
    `${t().registered}<br>${t().total(fmtBRL(listTotal(st)))}`;
   if(checkoutT>=per*st.items.length+1.1){
    msg.classList.add("hidden");endRun(true);return;
   }
  }
  updateHUD(false);return;
 }
 /* movimento para TODOS os lados (Wilson, 14:56): joystick/teclas apontam a
    direção relativa à câmera; ANDAR/RÁPIDO são a velocidade; soltar tudo
    para com freio suave (o "parar" dele). */
 excuseCd-=dt;camDragT-=dt;
 const approach=(v,tg,step)=>v+clamp(tg-v,-step,step);
 if(grabT>=0){
  /* esticando a mãozinha até tocar no produto brilhando */
  if(!window.__shotFreeze)grabT+=dt/.85;player.vx=0;player.vz=0;player.speed=0;
  if(grabItem)player.heading=turnToward(player.heading,
   Math.atan2(grabItem.x-player.x,grabItem.z-player.z),dt*9);
  if(grabT>=.55&&!grabTouched){grabTouched=true;touchGrabbed();}
  if(grabT>=1){grabT=-1;grabItem=null;}
  AudioSys.setRoll(0);
 }else{
  const boosting=keys.fast&&player.boost>0;
  const maxSpeed=boosting?30:19;
  let joyX=keys.joyX||0,joyY=keys.joyY||0;
  const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.back?1:0)-(keys.fwd?1:0);
  if(kx||ky){joyX=kx;joyY=ky;}
  let dir=moveDir(joyX,joyY,camYaw);
  if(dir.mag===0&&(keys.gas||keys.fast)) /* só ANDAR/RÁPIDO: segue para onde ele olha */
   dir={x:Math.sin(player.heading),z:Math.cos(player.heading),mag:1,heading:player.heading};
  const targetSpeed=dir.mag*maxSpeed;
  const accel=dir.mag===0?30:(boosting?36:27); /* soltar = parar com freio suave */
  player.vx=approach(player.vx,dir.x*targetSpeed,accel*dt);
  player.vz=approach(player.vz,dir.z*targetSpeed,accel*dt);
  if(dir.heading!==null){
   player.steer=clamp(angleDelta(player.heading,dir.heading),-1,1);
   player.heading=turnToward(player.heading,dir.heading,dt*7.5);
  }else player.steer=lerp(player.steer,0,dt*8);
  player.speed=Math.hypot(player.vx,player.vz);
  if(boosting&&player.speed>4){player.boost=Math.max(0,player.boost-dt*.2);
   if(Math.random()<.75)particles.push({x:player.x-Math.sin(player.heading)*1.4+(Math.random()-.5),
    y:.35,z:player.z-Math.cos(player.heading)*1.4+(Math.random()-.5),
    vx:-Math.sin(player.heading)*4,vy:.6,vz:-Math.cos(player.heading)*4,life:.55,
    col:Math.random()<.5?hex("#ff9800"):hex("#ec407a"),size:.3});}
  else player.boost=Math.min(1,player.boost+dt*.1);
  const fx=Math.sin(player.heading),fz=Math.cos(player.heading);
  const nx=player.x+player.vx*dt,nz=player.z+player.vz*dt;
  const hit=(x,z)=>collide(x,z,1.05)||collide(x+fx*2.6,z+fz*2.6,1.15);
  if(!hit(nx,nz)){player.x=nx;player.z=nz;}
  else if(!hit(nx,player.z)){player.x=nx;player.vz*=-.15;shake=.25;}
  else if(!hit(player.x,nz)){player.z=nz;player.vx*=-.15;shake=.25;}
  else{if(player.speed>6){AudioSys.error();shake=.5;}player.vx*=-.15;player.vz*=-.15;}
  player.speed=Math.hypot(player.vx,player.vz);
  player.wheel+=player.speed*dt*2.4;
  AudioSys.setRoll(player.speed/maxSpeed*.16);
  /* câmera volta a acompanhar atrás só andando p/ frente, sem brigar:
     segurar o joystick p/ o lado/trás não gira a câmera junto */
  const camDot=dir.mag>0?dir.x*Math.sin(camYaw)+dir.z*Math.cos(camYaw):0;
  if(player.speed>4&&camDragT<=0&&camDot>.65)
   camYaw=turnToward(camYaw,player.heading,dt*1.7);
 }
 const fx=Math.sin(player.heading),fz=Math.cos(player.heading);
 const cartX=player.x+fx*2.6,cartZ=player.z+fz*2.6;
 /* clientes: desvio suave / colisão macia */
 for(const p of people){
  if(p.employee)continue;
  const d=Math.hypot(player.x-p.x,player.z-p.z);
  if(d<3.4&&player.speed>6&&excuseCd<=0){excuseCd=7;sayKey("excuse",2.6);}
  if(d<2.1&&d>0){p.x+=(p.x-player.x)/d*dt*2.4;p.z+=(p.z-player.z)/d*dt*2.4;
   if(player.speed>8){player.vx*=.94;player.vz*=.94;}}
 }
 /* moedas e tickets */
 for(const c of coins)if(!c.taken&&Math.hypot(cartX-c.x,cartZ-c.z)<1.9){
  c.taken=true;addCoin(st);player.boost=Math.min(1,player.boost+.07);
  AudioSys.coin();setExpr("excited",1.1);burst(c.x,1.6,c.z,C.yellow,10);updateHUD(false);}
 for(const tk of tickets)if(!tk.taken&&Math.hypot(cartX-tk.x,cartZ-tk.z)<2){
  tk.taken=true;addTicket(st);AudioSys.ticket();toast(t().ticket);
  burst(tk.x,1.8,tk.z,C.pink,16);updateHUD(false);}
 /* pegar TOCANDO (Wilson, 14:56): parar no lugar certo, botão PEGAR aparece,
    ele estica a mãozinha, toca e o produto vai para o carrinho */
 const tg=currentTarget();
 const grabReady=canGrab(player.x,player.z,player.speed,tg.item)&&grabT<0;
 $("btnGrab").classList.toggle("hidden",!grabReady);
 if(tg.item&&nearSaidFor!==tg.item.id&&
    Math.hypot(player.x-tg.item.x,player.z-tg.item.z)<10){
  nearSaidFor=tg.item.id;sayKey("near",2.4);setExpr("excited",1.6);
 }
 /* chegou ao caixa 1 com a lista completa */
 if(!tg.item&&Math.hypot(player.x-CAIXA1.queueX,player.z-CAIXA1.queueZ)<3.6){
  st.phase="queue";checkoutT=0;scannedShown=0;player.heading=0;player.vx=player.vz=0;
  $("btnGrab").classList.add("hidden");
  toast(t().queue,2600);AudioSys.gps();updateHUD(true);
 }
 pathT-=dt;if(pathT<=0){pathT=1.1;refreshPath();}
 updateHUD(false);
}

/* ---- renderização ---- */
let cartMesh=null,cartMeshFilled=null,streakMesh=null;
function disposeMesh(m){for(const k of["pos","nor","col","uv","mat","idx"])gl.deleteBuffer(m[k]);}
function resize(){
 const dpr=Math.min(devicePixelRatio||1,pixelCap);
 canvas.width=Math.floor(innerWidth*dpr);canvas.height=Math.floor(innerHeight*dpr);
 gl.viewport(0,0,canvas.width,canvas.height);
}
addEventListener("resize",()=>{resize();positionMinimap();});
function render(dt){
 const asp=canvas.width/canvas.height;
 const fov=1.08+clamp(player.speed/30,0,1)*.07;
 const proj=mPersp(fov,asp,.1,340);
 let eye,at;
 const fx=Math.sin(player.heading),fz=Math.cos(player.heading);
 if(st.phase==="menu"){
  const a=elapsed*.25;
  eye=[player.x+Math.sin(a)*10.5,4.6,player.z+Math.cos(a)*10.5];
  at=[player.x,2.7,player.z];
 }else if(st.phase==="victory"||st.phase==="defeat"){
  eye=[player.x+fx*9.5,4.4,player.z+fz*9.5];at=[player.x,2.6,player.z];
 }else if(st.phase==="queue"||st.phase==="scanning"){
  eye=[player.x-7.5,8.2,player.z+11];at=[player.x+2.5,2.1,player.z+1];cameraPos=eye;
 }else{
  /* câmera orbital: arrastar gira ao redor dele (ver o mercado, o rostinho,
     os materiais nas prateleiras); sem atravessar prateleira/parede */
  const back=15+player.speed*.16;
  const want=cameraEye(player.x,player.z,camYaw,camPitch,back);
  const k=1-Math.pow(.0006,dt);
  cameraPos=[lerp(cameraPos[0],want[0],k),lerp(cameraPos[1],want[1],k),lerp(cameraPos[2],want[2],k)];
  eye=[...cameraPos];
  if(shake>0){eye[0]+=(Math.random()-.5)*shake;eye[1]+=(Math.random()-.5)*shake;shake-=dt*1.6;}
  at=[player.x+Math.sin(camYaw)*3.2,2.1,player.z+Math.cos(camYaw)*3.2];
 }
 if(shotCam){eye=shotCam[0];at=shotCam[1];}
 if(st.phase==="menu"||st.phase==="victory"||st.phase==="defeat")cameraPos=eye;
 camPos=eye;
 VP=mMul(proj,mLook(eye,at,[0,1,0]));
 gl.clearColor(.62,.8,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
 draw(floorMesh,mIdent(),{shiny:.3,emissive:.02});
 draw(streakMesh,mIdent(),{alpha:.13,emissive:.5});
 draw(detailHigh?marketHigh:marketLow,mIdent(),{shiny:.16});
 draw(detailHigh?glassHigh:glassLow,mIdent(),{alpha:.34,shiny:.9,doubleSide:true});
 if(detailHigh)draw(lightConeMesh,mIdent(),{alpha:.045,emissive:.7,additive:true,doubleSide:true});
 draw(bannerMesh,mIdent(),{tex:bannerTex,emissive:.22,doubleSide:true});
 for(const s of signMeshes)draw(s.mesh,mIdent(),{tex:s.tex,emissive:.28,doubleSide:true});
 for(const s of promoMeshes)draw(s.mesh,mIdent(),{tex:s.tex,emissive:.3,doubleSide:true});
 for(const s of checkoutSignMeshes)draw(s.mesh,mIdent(),{tex:s.tex,emissive:.3,doubleSide:true});
 /* linha GPS no chão */
 if(st.phase==="playing"&&path.length>1){
  const g=new Geo();g.material(.6,0,0,1);
  for(let i=0;i<path.length-1;i++){
   const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   if(len<.1)continue;
   const steps=Math.max(1,Math.floor(len/1.7));
   for(let k=0;k<steps;k++){
    const f=(k+.5)/steps,x=lerp(a.x,b.x,f),z=lerp(a.z,b.z,f);
    const pulse=.8+.35*Math.sin(elapsed*7-(i*steps+k)*.8);
    g.box(x,.1,z,.85*pulse,.12,.85*pulse,hex("#ffea00"),mRotY(Math.atan2(dx,dz)+Math.PI/4));
   }
  }
  const gm=g.build();draw(gm,mIdent(),{emissive:.75,alpha:.92});disposeMesh(gm);
 }
 /* produto alvo destacado */
 const tg=currentTarget();
 if(st.phase==="playing"&&tg.item){
  const it=tg.item,pulse=1+Math.sin(elapsed*6)*.13;
  draw(itemMeshes[it.id],mMul(mTrans(it.x,1.55+Math.sin(elapsed*3)*.14,it.z),
   mMul(mRotY(elapsed*1.4),mScale(pulse,pulse,pulse))),{emissive:.38,shiny:.4});
  draw(ringMesh,mMul(mTrans(it.x,0,it.z),mRotY(elapsed*2)),{emissive:.8});
  draw(arrowMesh,mTrans(it.x,4.7+Math.sin(elapsed*5)*.4,it.z),{emissive:.85});
  draw(beamMesh,mTrans(it.x,0,it.z),{emissive:.8,alpha:.16,doubleSide:true});
 }
 if(st.phase==="playing"&&!tg.item){
  draw(ringMesh,mMul(mTrans(CAIXA1.queueX,0,CAIXA1.queueZ),mScale(1.7,1,1.7)),{emissive:.8});
  draw(arrowMesh,mTrans(CAIXA1.queueX,5.4+Math.sin(elapsed*5)*.4,CAIXA1.queueZ),{emissive:.85});
  draw(beamMesh,mTrans(CAIXA1.queueX,0,CAIXA1.queueZ),{emissive:.8,alpha:.16,doubleSide:true});
 }
 /* itens voando para o carrinho */
 for(const f of flyItems){
  f.t+=dt*1.7;
  const cx=player.x+fx*2.6,cz=player.z+fz*2.6;
  const x=lerp(f.x,cx,f.t),z=lerp(f.z,cz,f.t),y=lerp(f.y,2.1,f.t)+Math.sin(f.t*Math.PI)*2.2;
  draw(f.mesh,mMul(mTrans(x,y,z),mRotY(elapsed*9)),{emissive:.3});
 }
 flyItems=flyItems.filter(f=>f.t<1);
 /* moedas e tickets */
 for(const c of coins)if(!c.taken&&Math.hypot(c.x-player.x,c.z-player.z)<58)
  draw(coinMesh,mMul(mTrans(c.x,1.25+Math.sin(elapsed*3+c.z)*.18,c.z),mRotY(elapsed*3.4+c.x)),
   {tex:coinTex,emissive:.45,shiny:.7,doubleSide:true});
 for(const tk of tickets)if(!tk.taken&&Math.hypot(tk.x-player.x,tk.z-player.z)<58)
  draw(ticketMesh,mMul(mTrans(tk.x,1.5+Math.sin(elapsed*2.6+tk.z)*.22,tk.z),
   mMul(mRotY(elapsed*2.6),mRotZ(Math.sin(elapsed*3)*.18))),
   {tex:ticketTex,emissive:.4,doubleSide:true});
 /* pessoas */
 for(const p of people){
  if(Math.hypot(p.x-player.x,p.z-player.z)>82)continue;
  const moving=p.dir!==0&&!p.employee;
  const bob=moving?Math.abs(Math.sin(elapsed*7+p.phase))*.13:Math.sin(elapsed*2+p.phase)*.035;
  const heading=p.operator?Math.PI:(p.queue?Math.PI:(p.dir>0?0:Math.PI));
  const sway=moving?Math.sin(elapsed*7+p.phase)*.05:0;
  const pm=mMul(mTrans(p.x,bob,p.z),mMul(mRotY(heading),mRotZ(sway)));
  draw(p.parts.body,pm);
  if(p.parts.logo)draw(p.parts.logo,pm,{tex:logoTex,emissive:.05,doubleSide:true});
  /* braços: balanço andando, funcionário repondo, operador passando produto */
  let aL,aR;
  if(p.cart){aL=aR=-.95+Math.sin(elapsed*7+p.phase)*.04;}
  else if(p.operator){aL=-.8+Math.sin(elapsed*3.2+p.phase)*.35;aR=-.8-Math.sin(elapsed*3.2+p.phase)*.35;}
  else if(p.employee&&!p.queue){aL=.15;aR=-2.2+Math.sin(elapsed*1.8+p.phase)*.45;}
  else if(moving){aL=Math.sin(elapsed*7+p.phase)*.55;aR=-aL;}
  else{aL=Math.sin(elapsed*2+p.phase)*.07;aR=-aL;}
  const sh=(s,a)=>mMul(pm,mMul(mTrans(s*.58,2.82,0),mRotX(a)));
  draw(p.parts.armL,sh(-1,aL));draw(p.parts.armR,sh(1,aR));
  drawBlob(p.x,p.z,1.2);
  if(p.cart)draw(p.queue?cartMeshFilled:cartMesh,
   mMul(mTrans(p.x+Math.sin(heading)*2.1,0,p.z+Math.cos(heading)*2.1),mRotY(heading)));
 }
 /* carrinho do Alemão + Alemão */
 const cartX=player.x+fx*2.75,cartZ=player.z+fz*2.75;
 const lean=clamp(-player.steer*player.speed*.012,-.16,.16);
 const cartM=mMul(mTrans(cartX,Math.abs(Math.sin(player.wheel))*.05,cartZ),
  mMul(mRotY(player.heading),mMul(mRotZ(lean),mScale(1.12,1.12,1.12))));
 draw(cartMesh,cartM,{shiny:.35});
 /* produtos já pegos aparecem no cesto */
 const doneItems=st.items.filter(i=>i.done).slice(0,8);
 if(doneItems.length){const cg=new Geo();cg.material(.65,0,.2,0);
  doneItems.forEach((it,k)=>cg.rbox(-.55+(k%3)*.55,1.85,-.8+Math.floor(k/3)*.75,.55,.62,.55,hex(AISLES[it.aisle].color),null,.55,10,8));
  const cm=cg.build();draw(cm,cartM);disposeMesh(cm);}
 drawBlob(cartX,cartZ,1.8);
 const pose=st.phase==="menu"?"thumbs":st.phase==="victory"?"celebrate":
  st.phase==="defeat"?"sad":grabT>=0?"grab":"drive";
 const grabP=grabT<0?0:grabT<.55?grabT/.55:1-(grabT-.55)/.45;
 drawAlemao(player.x,player.z,player.heading,player.expr,elapsed,pose,grabP,player.speed);
 /* balãozinho sobre a cabecinha */
 if(bubbleT>0){
  bubbleT-=dt;
  const pr=project(player.x,6.1,player.z),el=$("bubble");
  if(pr&&bubbleT>0){el.style.left=clamp(pr[0],90,innerWidth-90)+"px";
   el.style.top=Math.max(70,pr[1])+"px";el.style.opacity=1;}
  else el.style.opacity=0;
 }
 /* partículas */
 if(detailHigh&&st.phase!=="menu"){ /* poeira suspensa brilhando na luz */
  const g=new Geo();g.material(.8,0,0,.8);
  for(let k=0;k<90;k++){
   const seed=k*37.7;
   const px=player.x+((seed*13.3+elapsed*.55)%44)-22;
   const py=1+((seed*7.1+elapsed*.22)%9);
   const pz=player.z+((seed*17.9)%44)-22;
   g.box(px,py,pz,.055,.055,.055,hex("#fff8e1"));
  }
  const dm=g.build();draw(dm,mIdent(),{alpha:.4,additive:true});disposeMesh(dm);
 }
 if(particles.length){
  const g=new Geo();g.material(.7,0,0,.7);
  for(const p of particles){
   p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=6.5*dt;
   if(p.y<.15){p.y=.15;p.vy*=-.35;}
   g.box(p.x,p.y,p.z,p.size,p.size,p.size,p.col,mRotY(elapsed*6+p.x));
  }
  particles=particles.filter(p=>p.life>0);
  const pm=g.build();draw(pm,mIdent(),{emissive:.55});disposeMesh(pm);
 }
 /* cronômetro */
 if(!["menu"].includes(st.phase)){
  const tel=$("timer");tel.textContent=fmtTime(st.time);
  tel.className=timerClass(st.time);
  if(st.time<=10&&st.phase==="playing"&&Math.ceil(st.time)!==render._lastSec){
   render._lastSec=Math.ceil(st.time);AudioSys.tone(1175,.1,"square",.14);}
  drawMinimap();
 }
}
/* ---- laço principal + qualidade adaptativa ---- */
let lastTs=performance.now();
function frame(ts){
 requestAnimationFrame(frame);
 let dt=Math.min(.05,(ts-lastTs)/1000);lastTs=ts;
 if(quality==="auto"){
  fpsAcc+=dt;fpsN++;fpsT+=dt;
  if(fpsT>2.5){const avg=fpsAcc/fpsN;fpsAcc=0;fpsN=0;fpsT=0;
   if(avg>.026&&pixelCap>1){pixelCap=Math.max(1,pixelCap-.5);resize();}
   else if(avg<.015&&pixelCap<2){pixelCap=Math.min(2,pixelCap+.5);resize();}
   detailHigh=avg<.034;
  }
 }
 update(dt);render(dt);
}
/* ---- inicialização ---- */
buildTextures();buildMouths();ALE=alemaoParts();buildPickups();
{const mh=buildMarket(true),ml=buildMarket(false);
 marketHigh=mh.mesh;glassHigh=mh.glass;marketLow=ml.mesh;glassLow=ml.glass;
 const cg=new Geo();cg.material(.7,0,0,1);
 for(let i=0;i<10;i+=2)for(let z=-45;z<=45;z+=36)
  cg.cone(WORLD.aisleX(i),10.6,z,4.6,9,hex("#fff6d8"),mRotX(Math.PI));
 lightConeMesh=cg.build();}
floorMesh=buildFloor();buildSigns();buildPeople();buildCoinsTickets();
{const cg=new Geo();addCartGeo(cg,0,0,0,0,false);cartMesh=cg.build();
 const cf=new Geo();addCartGeo(cf,0,0,0,0,true);cartMeshFilled=cf.build();
 const sg=new Geo();
 for(let i=0;i<10;i++)for(let z=-45;z<=45;z+=18){const x=WORLD.aisleX(i);
  sg.quad([x-3.4,.04,z+5.5],[x+3.4,.04,z+5.5],[x+4.6,.04,z-5.5],[x-4.6,.04,z-5.5],[0,1,0],hex("#dff6ff"));}
 streakMesh=sg.build();}
itemMeshes=st.items.map(itemMeshFor);
player.heading=0;setExpr("happy",99);
setLang(lang);
applyQuality();updateHUD(true);
/* cenas de conferência visual: ?shot=menu|start|aisle|product|dog|checkout|victory|defeat|hudclean|hudlist */
const shot=new URLSearchParams(location.search).get("shot");
if(shot){
 startRun();
 if(shot==="menu"){$("btnHome").click();}
 if(shot==="start"){people.forEach(p=>{if(!p.queue)p.z-=36;});}
 if(shot==="hudclean"||shot==="hudlist"){ /* tela limpa x lista aberta (Wilson 15:22) */
  setLang("pt");st.items[0].done=true;st.items[1].done=true;st.collected=2;
  st.coins=23;st.tickets=14;st.balance=281.5;st.time=80;bubbleT=0;$("bubble").style.opacity=0;
  player.x=WORLD.aisleX(2);player.z=18;player.heading=Math.PI;camYaw=Math.PI;
  cameraPos=cameraEye(player.x,player.z,camYaw,camPitch,15);people.forEach(p=>p.z-=32);
  updateHUD(true);if(shot==="hudlist")toggleList();
 }
 if(shot==="aisle"){player.x=WORLD.aisleX(2);player.z=18;player.heading=Math.PI;camYaw=Math.PI;
  cameraPos=cameraEye(player.x,player.z,camYaw,camPitch,15);people.forEach(p=>p.z-=32);}
 if(shot==="product"){st.items[0].done=true;st.items[1].done=true;st.collected=2;
  const it=st.items[2];updateHUD(true);
  player.x=WORLD.aisleX(it.aisle);player.z=it.z+8;player.heading=Math.PI;camYaw=Math.PI;
  cameraPos=cameraEye(player.x,player.z,camYaw,camPitch,15);people.forEach(p=>p.z-=32);}
 if(shot==="face"||shot==="bubble"){ /* câmera girada vendo o rostinho + balãozinho */
  player.x=WORLD.aisleX(4);player.z=38;player.heading=Math.PI;setExpr("happy",99);
  camYaw=0;camPitch=.22;camDragT=99;
  cameraPos=cameraEye(player.x,player.z,camYaw,camPitch,12.5);
  people.forEach(p=>p.z-=44);
  if(shot==="bubble")sayKey("excuse",99);else sayKey("start",99);
 }
 if(shot==="grab"){ /* esticando a mãozinha para o produto brilhando */
  st.items[0].done=true;st.items[1].done=true;st.collected=2;updateHUD(true);
  const it=st.items[2];
  player.x=WORLD.aisleX(it.aisle);player.z=it.z+3.2;
  player.heading=Math.atan2(it.x-player.x,it.z-player.z);
  startGrab();grabT=.48;window.__shotFreeze=true;
  camYaw=Math.PI;camPitch=.32;camDragT=99;
  shotCam=[[WORLD.aisleX(it.aisle)-it.side*4.8,5.6,it.z+14],[(player.x+it.x)/2,2.3,(player.z+it.z)/2]];
  cameraPos=shotCam[0];
  people.forEach(p=>p.z-=44);
 }
 if(shot==="dog"){player.x=WORLD.aisleX(4);player.z=38;player.heading=.35;setExpr("happy",99);
  shotCam=[[player.x+3.4,3.6,player.z+8.5],[player.x,2.9,player.z]];people.forEach(p=>p.z-=48);bubbleT=0;$("bubble").style.opacity=0;}
 if(shot==="dogback"){player.x=WORLD.aisleX(4);player.z=38;player.heading=Math.PI;setExpr("happy",99);
  shotCam=[[player.x+2.6,4.6,player.z+10.5],[player.x,2.6,player.z-4]];people.forEach(p=>p.z-=48);bubbleT=0;$("bubble").style.opacity=0;}
 if(shot==="thumbs"){player.x=WORLD.aisleX(4);player.z=38;player.heading=.3;setExpr("happy",99);
  st.phase="menu";$("menu").classList.add("hidden");$("hud").classList.add("hidden");
  shotCam=[[player.x+2.2,3.4,player.z+9],[player.x,2.8,player.z]];people.forEach(p=>p.z-=48);bubbleT=0;$("bubble").style.opacity=0;}
 if(shot==="closeup"||shot==="profile"||shot==="hand"){
  /* conferência de perto (Wilson, 31/12 17:16): olho/nariz fundos e mãozinha */
  player.x=WORLD.aisleX(4);player.z=38;setExpr("happy",99);
  st.phase="menu";$("menu").classList.add("hidden");$("hud").classList.add("hidden");
  people.forEach(p=>p.z-=48);bubbleT=0;$("bubble").style.opacity=0;
  if(shot==="closeup"){player.heading=.18;
   shotCam=[[player.x+1.1,4.5,player.z+5.4],[player.x,4.1,player.z]];}
  if(shot==="profile"){player.heading=Math.PI/2;
   shotCam=[[player.x+1.6,4.5,player.z+6.2],[player.x+.4,4.1,player.z]];}
  if(shot==="hand"){player.heading=.3;
   shotCam=[[player.x+3.4,4.8,player.z+5.6],[player.x+.7,3.9,player.z]];}
 }
 if(shot==="checkout"){st.items.forEach(i=>i.done=true);st.collected=10;
  player.x=CAIXA1.queueX;player.z=CAIXA1.queueZ;player.heading=0;
  st.phase="queue";checkoutT=3;updateHUD(true);}
 if(shot==="victory"){st.items.forEach(i=>i.done=true);st.collected=10;st.coins=24;st.tickets=3;
  player.x=CAIXA1.queueX;player.z=CAIXA1.queueZ-2;player.heading=0;endRun(true);showEnd(true);}
 if(shot==="defeat"){st.items.slice(0,6).forEach(i=>i.done=true);st.collected=6;st.time=0;
  const r=settleDefeat(st);st._paid=r.paid;player.heading=0;endRun(false);showEnd(false);}
 refreshPath();
}
requestAnimationFrame(frame);
window.__alemao={st:()=>st,player,startRun,tryInteract,startGrab,sayKey,setLang,keys,toggleList,listOpen:()=>listOpen,
 cam:()=>({camYaw,camPitch}),setCam:(y,p)=>{camYaw=y;camPitch=p;camDragT=99;},
 grab:()=>grabT,lang:()=>lang,step:(dt=.033)=>{update(dt);render(dt);},sim:(dt=.033)=>update(dt)};
}
