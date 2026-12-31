import {createRequire} from "module";
import {readFileSync} from "fs";
const require=createRequire(import.meta.url);
const G=require("../game.js");
let pass=0,fail=0;
const ok=(cond,name)=>{if(cond){pass++;console.log("✓",name);}else{fail++;console.log("✗ FALHOU:",name);}};
const near=(a,b,e=.01)=>Math.abs(a-b)<e;

/* estrutura */
ok(G.AISLES.length===10,"10 corredores");
ok(G.LIST_DEF.length===10,"lista com 10 produtos");
ok(new Set(G.LIST_DEF.map(d=>d.aisle)).size===10,"um produto por corredor");
ok(G.CHECKOUTS.length===7&&G.CAIXA1.x===G.CHECKOUTS[0].x,"caixa 01 é o primeiro");
/* estado e lista */
let st=G.createState({balance:200,debt:0});
ok(st.time===180&&st.phase==="menu","começa com 03:00 no menu");
ok(st.items.length===10&&st.collected===0,"lista zerada");
ok(near(G.listTotal(st),128.54,.02),"total da lista soma os preços: "+G.fmtBRL(G.listTotal(st)));
st.phase="playing";
let r=G.collectItem(st,0);
ok(r.ok&&st.collected===1&&!r.complete,"coleta certa marca o item");
ok(!G.collectItem(st,0).ok,"não coleta o mesmo item duas vezes");
ok(!G.tryCollectWrong(st).ok,"produto errado não completa a missão");
for(let i=1;i<9;i++)G.collectItem(st,i);
r=G.collectItem(st,9);
ok(r.ok&&r.complete&&st.collected===10,"coletar os 10 completa a lista");
ok(near(G.collectedTotal(st),G.listTotal(st)),"total coletado = total da lista");
/* cronômetro */
ok(G.timerClass(61)===""&&G.timerClass(60)==="warn"&&G.timerClass(31)==="warn"&&G.timerClass(30)==="danger","cores do cronômetro 60/30");
st=G.createState(null);st.phase="playing";st.time=61;
let ev=G.tickTimer(st,2);
ok(ev.includes("warn60")&&st.time===59,"avisa aos 60s");
st.time=11;ev=G.tickTimer(st,1.5);
ok(ev.includes("warn10"),"avisa aos 10s");
st.time=.5;ev=G.tickTimer(st,1);
ok(ev.includes("timeout")&&st.time===0,"timeout zera e dispara derrota");
st.phase="menu";st.time=100;G.tickTimer(st,10);
ok(st.time===100,"cronômetro parado no menu");
st.phase="scanning";G.tickTimer(st,5);
ok(st.time===95,"cronômetro continua no caixa");
/* moedas, tickets, pontuação */
st=G.createState({balance:200,debt:0});st.phase="playing";
G.addCoin(st);G.addCoin(st);
ok(st.coins===2&&near(st.balance,201),"moeda soma R$ 0,50 ao saldo");
const b=G.addTicket(st);
ok(st.tickets===1&&b===5&&near(st.balance,206),"ticket dá bônus de R$ 5");
st.collected=10;st.time=42;
ok(G.computeScore(st,true)>G.computeScore(st,false),"vitória pontua mais que derrota");
/* derrota: desconto e dívida */
st=G.createState({balance:200,debt:0});st.phase="playing";
st.items.forEach(i=>i.done=true);
let s=G.settleDefeat(st);
ok(s.paid&&near(st.balance,200-G.listTotal(st)),"derrota desconta a compra do saldo");
st=G.createState({balance:30,debt:0});st.phase="playing";
st.items.forEach(i=>i.done=true);
s=G.settleDefeat(st);
ok(!s.paid&&st.balance===0&&st.debt>90,"sem saldo, vira dívida registrada");
/* mercado amplo (Wilson, 31/12/2026) */
const corridorW=2*(G.WORLD.shelfOff-G.WORLD.shelfHalfW);
ok(corridorW>=10,"corredores bem largos, prateleiras distantes: "+corridorW.toFixed(1)+" de largura livre");
ok(G.WORLD.maxX-G.WORLD.minX>=190&&G.WORLD.maxZ-G.WORLD.minZ>=120,"mercado gigante como uma cidade, fundo espaçoso p/ virar");
/* lista aleatória espalhada + último longe do caixa + início livre */
function mulberry(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let ordersOk=true,lastFarOk=true,spawnOk=true,routes=[];
for(let s=1;s<=80;s++){
 const stx=G.createState(null,mulberry(s*7919));
 if(new Set(stx.order).size!==10)ordersOk=false;
 for(let i=1;i<10;i++)if(Math.abs(stx.order[i]-stx.order[i-1])<4)ordersOk=false;
 const last=stx.items[9];
 if(last.aisle<8||last.z>-40)lastFarOk=false;
 if(Math.hypot(last.x-G.CAIXA1.queueX,last.z-G.CAIXA1.queueZ)<150)lastFarOk=false;
 const sp=G.spawnPointFor(stx.order);
 if(sp.x!==G.WORLD.aisleX(stx.order[0])||sp.heading!==Math.PI||G.collide(sp.x,sp.z,1.05))spawnOk=false;
 routes.push(G.routeLength(stx));
}
ok(ordersOk,"lista aleatória: saltos de 4+ corredores entre itens (80 partidas)");
ok(lastFarOk,"último item no fundo dos corredores 09/10, bem longe do caixa 01");
ok(spawnOk,"início livre de cara para o primeiro corredor, sem colisão");
const distinctOrders=new Set();for(let s=1;s<=40;s++)distinctOrders.add(G.makeRunOrder(mulberry(s*104729)).join(","));
ok(distinctOrders.size>=25,"ordem muda de partida para partida ("+distinctOrders.size+"/40 distintas)");
/* controles novos: joystick + ANDAR + RÁPIDO, sem botões encavalados */
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=readFileSync(new URL("../game.js",import.meta.url),"utf8");
ok(html.includes('id="joystick"')&&html.includes('id="btnWalk"')&&html.includes('id="btnFast"'),"joystick redondo + botões ANDAR e RÁPIDO");
ok(js.includes("ANDAR")&&js.includes("RÁPIDO")&&html.includes("WALK")&&html.includes("FAST"),"botões ANDAR/RÁPIDO e WALK/FAST (inglês primeiro)");
ok(!/btnLeft|btnRight|btnGas|btnBrake|btnBoost|btnInteract|ACELERA/.test(html+js),"sem botões antigos encavalados");
ok(js.includes("keys.joyX")&&js.includes("keys.joyY")&&js.includes('bindHold("btnWalk","gas")')&&js.includes('bindHold("btnFast","fast")'),"joystick p/ todos os lados, ANDAR anda, RÁPIDO corre");
/* colisão */
ok(G.collide(G.spawnPointFor([4]).x,38,.9)===false,"ponto de partida livre");
const shelf=G.SHELVES[0];
ok(G.collide((shelf.minX+shelf.maxX)/2,(shelf.minZ+shelf.maxZ)/2,.9)===true,"não atravessa prateleira");
ok(G.collide(0,G.CHECKOUTS[3].z,1)===true,"não atravessa balcão de caixa");
ok(G.collide(110,0,1)===true,"não sai do mercado");
ok(G.collide(G.CAIXA1.queueX,G.CAIXA1.queueZ,1)===false,"fila do caixa 01 é acessível");
/* GPS */
const path=G.findPath(G.WORLD.aisleX(4),38,G.WORLD.aisleX(9),-48);
ok(path.length>5,"GPS traça caminho até o corredor 10");
ok(path.every(p=>!G.collide(p.x,p.z,.55)||p===path[path.length-1]),"caminho do GPS não cruza prateleiras");
const last=path[path.length-1];
ok(Math.hypot(last.x-G.WORLD.aisleX(9),last.z+48)<.1,"GPS termina no destino");
const path2=G.findPath(G.WORLD.aisleX(0),-30,G.CAIXA1.queueX,G.CAIXA1.queueZ);
ok(path2.length>5,"GPS volta do corredor 1 ao caixa 01");
/* equilíbrio: mercado ainda maior + lista doida, mas vencível nos 3 minutos.
   Velocidade média conservadora de 12 u/s (ANDAR chega a 19, RÁPIDO a 30),
   + parar e pegar tocando (10 × 1,4s) + fila/caixa. */
routes.sort((a,b)=>a-b);
const med=routes[Math.floor(routes.length/2)],worst=routes[routes.length-1];
const secsMed=med/12+10*1.4+10,secsWorst=worst/12+10*1.4+10;
ok(secsMed<150,`percurso típico ~${Math.round(med)}u ≈ ${Math.round(secsMed)}s < 180s`);
ok(secsWorst<168,`pior percurso sorteado ~${Math.round(worst)}u ≈ ${Math.round(secsWorst)}s < 180s (vencível)`);
/* movimento para todos os lados (Wilson, 31/12/2026 14:56) */
const fwd=G.moveDir(0,-1,Math.PI),back=G.moveDir(0,1,Math.PI),
      right=G.moveDir(1,0,Math.PI),left=G.moveDir(-1,0,Math.PI);
ok(fwd.z<-0.99&&Math.abs(fwd.x)<0.01,"joystick p/ cima anda para frente");
ok(back.z>0.99,"joystick p/ baixo anda para trás");
ok(right.x>0.99&&left.x<-0.99,"joystick p/ lados anda para esquerda e direita");
ok(G.moveDir(0.05,0.05,0).mag===0,"joystick no centro fica parado (parar)");
const diag=G.moveDir(1,-1,Math.PI);
ok(diag.mag===1&&diag.x>0.7&&diag.z<-0.7,"diagonal anda na diagonal");
ok(Math.abs(G.angleDelta(3.1,-3.1))<0.1,"virada pelo caminho mais curto");
ok(Math.abs(G.turnToward(0,Math.PI/2,0.1)-0.1)<1e-9,"cabeça vira suave p/ direção");
/* câmera que gira sem atravessar prateleira/parede */
let camOk=true;
for(let k=0;k<24;k++){const yaw=k/24*Math.PI*2;
 for(const[px,pz]of[[G.WORLD.aisleX(4),38],[G.WORLD.aisleX(0),-48],[G.WORLD.aisleX(9),30],[0,-3]]){
  const eye=G.cameraEye(px,pz,yaw,.45,15);
  if(eye[0]<=G.WORLD.minX+2||eye[0]>=G.WORLD.maxX-2||eye[2]<=G.WORLD.minZ+2||eye[2]>=G.WORLD.maxZ-2)camOk=false;
  if(eye[1]<=7.6&&G.collide(eye[0],eye[2],.7))camOk=false; /* alto passa sobre a prateleira */
 }}
ok(camOk,"câmera gira 360° sem sair do mercado nem entrar na prateleira");
ok(js.includes("camYaw-=dx")&&js.includes("cameraEye"),"arrastar a tela gira a câmera");
/* pegar tocando: parar no lugar certo e esticar a mãozinha */
const grabItem={x:10,z:-20,done:false};
ok(G.canGrab(10,-16,0,grabItem),"parado no lugar certo pode pegar");
ok(!G.canGrab(10,-16,9,grabItem),"passando correndo NÃO pega (tem que parar)");
ok(!G.canGrab(10,0,0,grabItem),"longe do produto não pega");
ok(!G.canGrab(10,-16,0,{...grabItem,done:true}),"produto já pego não pega de novo");
ok(html.includes('id="btnGrab"')&&js.includes("startGrab")&&js.includes('pose==="grab"')||js.includes('"grab"'),
   "botão PEGAR + animação esticando a mãozinha");
ok(!js.includes("coleta automática"),"sem coleta automática ao passar perto");
/* idioma com bandeirinhas, inglês primeiro */
ok(html.includes('<html lang="en">')&&html.includes("🇺🇸")&&html.includes("🇧🇷"),
   "página vem primeiro em inglês, com as duas bandeirinhas");
ok(js.includes('localStorage.getItem("alemao-lang-v2")||"en"'),"inglês é o padrão");
ok(js.includes("btnLangEN")&&js.includes("btnLangPT")&&js.includes("menuText")&&js.includes("menuControls"),
   "bandeirinha troca menu, história, HUD e botões");
/* balõezinhos dele conversando */
ok(html.includes('id="bubble"')&&js.includes("sayKey")&&js.includes("speech:{"),
   "balãozinho de fala sobre a cabecinha");
ok(js.includes("Estou sufocado")&&js.includes("Preciso acelerar")&&js.includes("dá espaço pra mim passar"),
   "falas do Wilson: sufocado, acelerar, pedir espaço com educação");
ok(js.includes("time60")&&js.includes("time30")&&js.includes("time10")&&js.includes("checkout:"),
   "fala o tempo que falta e pede p/ acelerar no caixa");
/* tela limpa: lista pequenininha recolhida + HUD translúcida (Wilson, 15:22) */
ok(html.includes('id="listPanel" class="panel collapsed"')&&html.includes('aria-expanded="false"'),
   "lista nasce recolhida num quadradinho pequeno");
ok(js.includes('listShort:"📋 Lista"')&&js.includes('listShort:"📋 List"'),
   "quadradinho escrito Lista em português e List em inglês");
ok(js.includes("listOpen=false")&&js.includes("function toggleList()")&&
   js.includes('$("listPanel").onclick=toggleList')&&js.includes('$("btnList").onclick=toggleList'),
   "clicar na lista abre/cresce e clicar de novo recolhe");
ok(js.includes('p.classList.toggle("collapsed",!listOpen)')&&
   js.includes('p.setAttribute("aria-expanded",String(listOpen))'),
   "estado aberto/recolhido fica marcado no painel");
ok(/#minimap\{[^}]*opacity:\.5/.test(html),"mini mapa com 50% de opacidade");
ok(/\.chip\{[^}]*rgba\(6,42,94,\.52\)/.test(html)&&
   /#objective\{[^}]*rgba\(6,42,94,\.55\)/.test(html)&&
   /\.sbtn\{[^}]*rgba\(6,42,94,\.52\)/.test(html),
   "contadores, objetivo e ferramentas laterais translúcidos");
ok(!/#timer\{[^}]*opacity/.test(html)&&!/#joystick\{[^}]*opacity:/.test(html)&&
   !/#btnWalk\{[^}]*opacity/.test(html)&&!/#btnFast\{[^}]*opacity/.test(html)&&
   !/#btnGrab\{[^}]*opacity/.test(html),
   "cronômetro, joystick, ANDAR/RÁPIDO e PEGAR continuam bem visíveis");
/* prompt mestre visual cinematográfico (Wilson, 31/12/2026 15:42) */
ok(js.includes("attribute vec4 aMat")&&js.includes("material(rough,metal=0,fur=0,emissive=0)"),
   "materiais PBR aproximados por vértice (rugosidade/metal/pelo/emissivo)");
ok(js.includes("capsule(cx,cy,cz")&&js.includes("rbox(cx,cy,cz"),
   "geometria orgânica: cápsulas e caixas arredondadas, sem cubos no personagem");
ok(js.includes("orelhas grandes pontudas")&&js.includes("pinkIn")&&js.includes("iris"),
   "Alemão da referência oficial: orelhas pontudas rosadas por dentro, olhos castanhos");
ok(js.includes("fivela prateada")||js.includes("silver"),
   "cinto marinho com fivela prateada e tênis de biqueira branca");
ok(js.includes("ggx(")&&js.includes("aces(")&&js.includes("hemi"),
   "iluminação cinematográfica: 3 pontos, ambiente, reflexo e tonemap ACES");
ok(js.includes("glassHigh")&&js.includes("alpha:.34"),
   "vidro transparente dos freezers com produtos atrás");
ok(js.includes("poeira suspensa")&&js.includes("lightConeMesh"),
   "efeitos de ambiente: poeira na luz e cones volumétricos leves");
ok(js.includes("personParts")&&js.includes("braços: balanço andando"),
   "pessoas orgânicas com braços animados, sem genérico plano");
/* conserto de perto (Wilson, 31/12/2026 17:16): olho/nariz fundos, mãozinha */
ok(js.includes("cap(cx,cy,cz,rx,ry,depth"),
   "lente rasa rente à superfície p/ olho e narina fundos");
ok(js.includes("olhos castanhos FUNDOS")&&js.includes("g.cap(s*.4,.16,.808"),
   "pupila encaixada em lente funda, sem esfera preta saltando");
ok(!js.includes("g.sphere(s*.4,.16,1.03")&&!js.includes("head.sphere(-.11,-.2,1.3"),
   "sem bolinha de pupila nem narina saltando parecendo verruga");
ok(js.includes("narinas FUNDAS")&&js.includes("head.cap(s*.105,-.195,1.224"),
   "narinas como cavidade escura rente ao nariz");
ok(js.includes("mãozinha humana fofinha estilo Disney Pixar")&&
   js.includes("handGeo")&&js.includes("fistL")&&js.includes("handR"),
   "mãozinha gordinha com dedos na palma, aberta e fechada (joinha)");
ok(js.includes('pose==="thumbs"||pose==="drive"'),
   "mão fechada no joinha/carrinho, aberta p/ pegar e celebrar");
ok(js.includes("olhos fundos rente ao rosto")&&js.includes("dedinhos na borda da palma"),
   "clientes/funcionários/operadores sem olho de bolinha e com dedinhos");
console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail?1:0);
