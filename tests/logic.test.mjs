import {createRequire} from "module";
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
/* colisão */
ok(G.collide(0,23,.9)===false,"ponto de partida livre");
const shelf=G.SHELVES[0];
ok(G.collide((shelf.minX+shelf.maxX)/2,(shelf.minZ+shelf.maxZ)/2,.9)===true,"não atravessa prateleira");
ok(G.collide(0,31,1)===true,"não atravessa balcão de caixa");
ok(G.collide(60,0,1)===true,"não sai do mercado");
ok(G.collide(G.CAIXA1.queueX,G.CAIXA1.queueZ,1)===false,"fila do caixa 01 é acessível");
/* GPS */
const path=G.findPath(0,23,G.WORLD.aisleX(9),-26);
ok(path.length>5,"GPS traça caminho até o corredor 10");
ok(path.every(p=>!G.collide(p.x,p.z,.55)||p===path[path.length-1]),"caminho do GPS não cruza prateleiras");
const last=path[path.length-1];
ok(Math.hypot(last.x-G.WORLD.aisleX(9),last.z+26)<.1,"GPS termina no destino");
const path2=G.findPath(G.WORLD.aisleX(0),-20,G.CAIXA1.queueX,G.CAIXA1.queueZ);
ok(path2.length>5,"GPS volta do corredor 1 ao caixa 01");
/* percurso completo cabe nos 3 minutos (velocidade média conservadora 8 u/s) */
let total=0,px=0,pz=23;
const st2=G.createState(null);
for(const it of st2.items){const p=G.findPath(px,pz,it.x,it.z);
 for(let i=1;i<p.length;i++)total+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);
 px=it.x;pz=it.z;}
const pEnd=G.findPath(px,pz,G.CAIXA1.queueX,G.CAIXA1.queueZ);
for(let i=1;i<pEnd.length;i++)total+=Math.hypot(pEnd[i].x-pEnd[i-1].x,pEnd[i].z-pEnd[i-1].z);
const secs=total/8+10*1.2+8; /* dirigir + coletas + fila/caixa */
ok(secs<165,`percurso completo ~${Math.round(total)}u ≈ ${Math.round(secs)}s < 180s (equilibrado)`);
console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail?1:0);
