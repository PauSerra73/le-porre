const L=require('./logros.js');let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FALLA',m)}};
const C={inv:[{a:1,b:1,c:1,s:1},{a:1}],sobres:[12,0],ventas:[600,0],ofertas:{u1:{estado:'aceptada',from:0,to:1},u2:{estado:'rechazada',from:0,to:1}}};
const pool=[{id:'a',c:'x',r:'Titular'},{id:'b',c:'x',r:'Ídolo'},{id:'c',c:'y',r:'Titular'},{id:'s',c:'z',r:'Ídolo',k:'esp',h:1}];
const mk=(a,b)=>({pts:[a,b]});
const partidos=[mk(5,0),mk(2,0),mk(3,3),mk(5,0),mk(0,2),mk(5,5)];
const jornadas=[{done:true,pts:[10,0],ex:[1,0],mvp:[0],lvp:[1],pleno:[false,false]},{done:true,pts:[10,2],ex:[2,0],mvp:[0],lvp:[1],pleno:[true,false]}];
const bets=[{x:0,t:'r',q:5,st:'win',stake:100,pay:500},{x:0,t:'e',q:10,st:'win',stake:50,pay:500},{x:0,t:'r',q:2,st:'lose',stake:100,pay:0},{x:0,t:'r',q:2,st:'pend',stake:10,pay:0}];
pool.push({id:'esc-bar',c:'bar',k:'esc'},{id:'est-bar',c:'bar',k:'est'},{id:'ent-bar',c:'bar',k:'ent'},{id:'p-cap',c:'bar',r:'Titular',t:['Capitán']},{id:'p-otro',c:'bar',r:'Titular',t:[]});C.inv[0]['esc-bar']=1;C.inv[0]['est-bar']=1;C.inv[0]['ent-bar']=1;C.inv[0]['p-cap']=1;C.inv[1]['esc-bar']=1;C.inv[1]['p-otro']=1;
const R=L.calcular({nP:2,partidos,jornadas,bets,C,pool,cro:{'d.0.2026-12-01':[7,30,[],1],'d.0.2026-12-02':[3,30,[],2],'d.1.2026-12-01':[7,30,[],3]}});
const m=R[0].m;
t(m.exactos==3,'exactos '+m.exactos);t(m.puntos==20,'puntos');t(m.racha==4,'racha '+m.racha);t(m.exJor==2,'exJor');t(m.mvp==2&&m.mvpRacha==2,'mvp');
t(m.lider==2,'lider '+m.lider);t(R[1].m.lvp==2,'lvp');t(m.pleno==1,'pleno');
t(m.sobres==12&&m.distintos==8,'cromos básicos');t(m.equipos==2,'equipos');t(m.idolos==1,'idolos');t(m.especiales==1&&m.secretos==1,'especiales');
t(m.tratos==1&&R[1].m.tratos==1,'tratos');t(m.ventas==600,'ventas');t(m.dia7==1&&R[1].m.dia7==1,'dia7');
t(m.apuestas==3&&m.ganadas==2&&m.exactas==1&&m.cuotaAlta==1&&m.beneficio==750,'apuestas '+JSON.stringify([m.apuestas,m.ganadas,m.exactas,m.cuotaAlta,m.beneficio]));
const lg=Object.fromEntries(R[0].l.map(o=>[o.id,o]));t(lg.exactos.nivel==1&&lg.exactos.sig==10,'nivel y siguiente');t(lg.sobres.nivel==1&&lg.sobres.sig==20,'sobres bronce');t(R[1].l.find(o=>o.id=='lvp').sig===null,'completado');
t(R[0].m['club-bar']==4&&R[0].l.find(o=>o.id=='club-bar').nivel==1,'Culer completo');t(R[1].m['club-bar']==1&&R[1].l.find(o=>o.id=='club-bar').sig==4,'Culer a medias (el no capitán no cuenta)');t(L.LISTA.filter(d=>d.g=='clubes').length==20,'20 clubes');
{const pool2=[{id:'m1',c:'x',k:'leg',m:'Mito',r:'Ídolo'},{id:'m2',c:'x',k:'leg',m:'Mito',r:'Ídolo'},{id:'l1',c:'x',k:'leg',m:'Leyenda',r:'Ídolo'},{id:'o1',c:'x',k:'esp',m:'Balón de Oro',th:'oro',r:'Ídolo'},{id:'e1',c:'x',k:'esp',m:'Especial',r:'Ídolo'},{id:'v1',c:'x',k:'mvp',m:'MVP',r:'Ídolo'}];
 const R2=L.calcular({nP:1,partidos:[],jornadas:[],bets:[],C:{inv:[{m1:1,m2:2,l1:1,o1:1,e1:1,v1:1}],sobres:[0],ventas:[0],ofertas:{}},pool:pool2,cro:{}});
 const q=R2[0].m;t(q.mitos==2&&q.leyendas==1&&q.bdo==1&&q.especiales==3,'mitos/leyendas/bdo '+JSON.stringify([q.mitos,q.leyendas,q.bdo,q.especiales]));
 const g=Object.fromEntries(R2[0].l.map(o=>[o.id,o]));t(g.mito.nivel==1&&g.leyenda.nivel==1&&g.bdo.nivel==1,'niveles mito/leyenda/bdo')}
{const R3=L.calcular({nP:1,partidos:[],jornadas:[],bets:[],C:{inv:[{'esp-ranks':1,'esp-arbeloa-cono':2}],sobres:[0],ventas:[0],ofertas:{}},pool:[],cro:{}}),g3=Object.fromEntries(R3[0].l.map(o=>[o.id,o]));
 t(g3['s-ranks'].nivel==1&&g3['s-cono'].nivel==1&&g3['s-verif'].nivel==0&&g3['s-kirk'].nivel==0&&g3['s-xavi'].nivel==0&&g3['s-vini'].nivel==0,'logros secretos por carta');
 t(L.LISTA.filter(d=>d.sec).length==6&&L.LISTA.filter(d=>d.sec).every(d=>d.card),'6 secretos con carta')}
{const bs=[{x:0,t:'r',q:2,st:'win',stake:100,pay:300,bm:2},{x:0,t:'r',q:2,st:'win',stake:100,pay:1000,bm:10},{x:0,t:'r',q:2,st:'ref',stake:50,pay:50,bm:1},{x:0,t:'r',q:2,st:'win',stake:100,pay:200,bm:1}];
 const R4=L.calcular({nP:1,partidos:[],jornadas:[],bets:bs,C:{inv:[{}],sobres:[0],ventas:[0],ofertas:{}},pool:[],cro:{'m.0.a':['seguro',1,450],'m.0.b':['boost2',2,150],'m.1.c':['boost2',3,150]}}),q4=R4[0].m,g4=Object.fromEntries(R4[0].l.map(o=>[o.id,o]));
 t(q4.salvadas==1&&q4.extraBoost==100+800&&q4.boost10==1&&q4.compras==2,'objetos '+JSON.stringify([q4.salvadas,q4.extraBoost,q4.boost10,q4.compras]));
 t(g4.salvavidas.nivel==1&&g4.tipster.nivel==1&&g4.aldiez.nivel==1&&g4.cliente.nivel==1,'niveles objetos')}
{const d1={t:[1]},d2={t:[1,2]},d3={t:[1,2,3]};
 t(JSON.stringify([L.premios(d1),L.premios(d2),L.premios(d3)])=='[[100],[75,150],[50,100,200]]','premios');
 const R5=L.calcular({nP:1,partidos:[],jornadas:[],bets:[],C:{inv:[{}],sobres:[0],ventas:[0],ofertas:{}},pool:[],cro:{'m.0.a':['seguro',1,450]}});
 t(L.monedas(R5[0])>=50,'monedas por Cliente de la tienda (nivel 1 = 50)')}
console.log('ok',ok,'bad',bad);
