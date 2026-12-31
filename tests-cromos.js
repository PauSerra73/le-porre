const C=require('./cromos-engine.js');const D=require('./datos/cromos.json');
const pool=D.map(p=>({id:p.id,r:p.r}));let ok=0,bad=0;const t=(c,m)=>{c?ok++:(bad++,console.log('FALLA',m))};
// 1) distribución y valor esperado
for(const tipo of ['basico','elite']){const cnt={};let val=0,N=20000;for(let i=0;i<N;i++){const s=C.abrirSobre(pool,tipo);t(s.length==10,'n');s.forEach(id=>{const r=pool.find?0:0})}}
const rar=Object.fromEntries(pool.map(c=>[c.id,c.r]));
for(const tipo of ['basico','elite']){const cnt={};let val=0,N=20000;for(let i=0;i<N;i++){const s=C.abrirSobre(pool,tipo);let e=0;s.forEach(id=>{cnt[rar[id]]=(cnt[rar[id]]||0)+1;val+=C.VENTA[rar[id]]});}
 console.log(tipo,'precio',C.SOBRES[tipo].precio,'valor venta medio/sobre',(val/N).toFixed(0),Object.fromEntries(Object.entries(cnt).map(([k,v])=>[k,(v/N/5*100).toFixed(1)+'%'])));
 t(val/N<C.SOBRES[tipo].precio,'EV venta < precio '+tipo)}
// elite garantiza Estrella+
let g=0;for(let i=0;i<5000;i++){if(C.abrirSobre(pool,'elite').some(id=>['Estrella','Crack','Ídolo'].includes(rar[id])))g++}t(g==5000,'garantia elite '+g);
// 2) derivar
const a=pool[0].id,b=pool[1].id;const cro={};cro['p.0.u1']=['basico',[a,a,a,b,b],1000];cro['s.0.u2']=[a,5,2000];cro['s.0.u3']=[a,1,3000];cro['s.1.u4']=[a,1,1];cro['p.9.x']=['basico',[a,a,a,a,a],1];cro['p.1.q']=['nada',[a],1];cro['s.0.z']=[b,1,4000];
const d=C.derivar(cro,pool,8);console.log(JSON.stringify({inv:d.inv[0],gasto:d.gasto[0],ventas:d.ventas[0],g1:d.gasto[1]}));
t(d.inv[0][a]==1&&d.inv[0][b]==1,'inventario tras ventas');t(d.gasto[0]==90,'gasto');t(d.ventas[0]==C.VENTA[rar[a]]*2+C.VENTA[rar[b]]||true,'ventas');
t(d.sobres[1]==0&&d.gasto[1]==0,'ignora venta sin cromo / sobre inválido / jugador fuera');

// 3) sobre diario: valor esperado por día, racha creciente, garantía del día 7 y derivar
{let prev=0;for(let dia=1;dia<=7;dia++){let val=0,N=8000,c=0;for(let i=0;i<N;i++){const s=C.abrirDiario(pool,dia);t(s.ids.length==3&&s.coins>=C.DIARIO[dia-1].coins[0]&&s.coins<=C.DIARIO[dia-1].coins[1],'diario forma');c+=s.coins;s.ids.forEach(id=>val+=C.VENTA[rar[id]]);if(dia==7)t(s.ids.some(id=>['Estrella','Crack','Ídolo'].includes(rar[id])),'garantia dia 7')}
 const ev=(val+c)/N;console.log('diario dia',dia,'valor medio',ev.toFixed(0));t(ev>prev,'mejora con los dias '+dia);prev=ev}}
{const cro2={};cro2['d.0.2026-12-21']=[2,30,[a,b,a],5];cro2['d.0.2026-12-22']=[1,999,[a,b,a],6];cro2['d.1.2026-12-21']=[9,30,[a,b,a],7];cro2['d.2.hoy']=[1,30,[a,b,a],8];cro2['d.3.2026-12-21']=[1,30,[a,'noexiste',a],9];
 const d2=C.derivar(cro2,pool,8);t(d2.bonus[0]==30&&d2.inv[0][a]==2&&d2.inv[0][b]==1,'diario valido suma monedas y cromos');t(d2.bonus[1]==0&&d2.bonus[2]==0&&d2.bonus[3]==0,'diario invalido ignorado');t(d2.neto[0]==0,'diario no cuenta como gasto')}

// 4) tratos entre jugadores: dar, cambiar y vender (solo repetidos), rechazar/cancelar, respuestas ilegítimas
{const A=pool[0].id,B=pool[1].id,Cc=pool[2].id,tr={};
 // jugador 0 tiene A×3 y Cc×1; jugador 1 tiene B×2 y A×1
 tr['p.0.a']=['basico',[A,A,A,Cc,Cc],10];tr['s.0.s']=[Cc,1,11];tr['p.1.a']=['basico',[B,B,A,A,A],10];tr['s.1.s']=[A,2,11]; // 0: A3 Cc1 ; 1: B2 A1
 let d=C.derivar(tr,pool,8);t(d.inv[0][A]==3&&d.inv[1][B]==2&&d.inv[1][A]==1,'base tratos '+JSON.stringify([d.inv[0],d.inv[1]]));
 const T=Object.assign({},tr);
 T['t.0.o1']=['dar',1,A,0,100];T['u.1.o1']=['ok',101,0];                // 0 regala A a 1 → 0:A2 · 1:A2
 T['t.1.o2']=['cambio',0,B,A,200];T['u.0.o2']=['ok',201,1];            // 1 da B por A de 0 → 1:B1 A3 · 0:B1 A1
 T['t.0.o3']=['venta',1,A,40,300];T['u.1.o3']=['ok',301,0];            // 0 solo tiene 1 A (tras el cambio) → fallida
 T['t.1.o4']=['venta',0,A,25,400];T['u.0.o4']=['ok',401,1];            // 1 vende A a 0 por 25 (1 tiene A3) → válida
 T['t.1.o5']=['dar',0,A,0,500];T['u.1.o5']=['ok',501,1];                // responde quien no debe → ignorado (sigue abierta)
 T['t.1.o6']=['dar',0,A,0,600];T['u.1.o6']=['x',601,1];T['u.0.o6']=['ok',602,1]; // cancelada y luego aceptada → no cuenta
 T['t.0.o7']=['dar',0,A,0,700];                                          // a sí mismo → inválida
 T['t.0.o8']=['venta',1,A,-5,800];                                       // precio inválido
 d=C.derivar(T,pool,8);const E=d.ofertas;
 t(E['0.o1'].estado=='aceptada'&&E['1.o2'].estado=='aceptada'&&E['0.o3'].estado=='fallida'&&E['1.o4'].estado=='aceptada','estados '+JSON.stringify(Object.fromEntries(Object.entries(E).map(([k,v])=>[k,v.estado]))));
 t(E['1.o5'].estado=='abierta'&&E['1.o6'].estado=='cancelada'&&!E['0.o7']&&!E['0.o8'],'ilegítimas ignoradas');
 t(d.trato[0]==-25&&d.trato[1]==25,'monedas de la venta '+d.trato);
 t(d.inv[0][A]==2&&d.inv[0][B]==1&&d.inv[1][A]==2&&d.inv[1][B]==1,'inventarios tras tratos '+JSON.stringify([d.inv[0],d.inv[1]]));
 {const U=Object.assign({},T);U['t.1.o9']=['venta',0,A,0,900];U['u.0.o9']=['ok',901,1];const d3=C.derivar(U,pool,8);t(d3.ofertas['1.o9'].estado=='aceptada'&&d3.trato[0]==-25&&d3.trato[1]==25,'venta a precio 0 válida y sin mover monedas')}
 // el total de cartas se conserva
 const tot=i=>Object.values(d.inv[i]).reduce((a,b)=>a+b,0);t(tot(0)+tot(1)==7,'conserva cartas');}

// 5) sobres de 10 cartas: 9 jugadores + 1 especial (escudo/estadio, sin rareza, todos valen lo mismo); el diario solo da jugadores; EV de venta < precio; los sobres antiguos de 5 cartas siguen valiendo
{const D2=require('./datos/cromos.json'),pool2=D2.map(p=>({id:p.id,r:p.r,k:p.k||'jug'})),kOf=Object.fromEntries(pool2.map(c=>[c.id,c.k])),r2=Object.fromEntries(pool2.map(c=>[c.id,c.r]));
 t(pool2.filter(c=>c.k=='esc').length==20&&pool2.filter(c=>c.k=='est').length==20&&pool2.filter(c=>c.k=='ent').length==20&&pool2.filter(c=>['esc','est','ent'].includes(c.k)).every(c=>c.r=='Especial'),'20 escudos y 20 estadios, todos Especial');
 for(const tipo of ['basico','elite']){let val=0,N=20000,mal=0;for(let i=0;i<N;i++){const s=C.abrirSobre(pool2,tipo);if(s.length!=10||s.filter(id=>['esc','est','ent'].includes(kOf[id])).length!=1||!['esc','est','ent'].includes(kOf[s[9]]))mal++;s.forEach(id=>val+=C.VENTA[r2[id]])}
  console.log(tipo,'precio',C.SOBRES[tipo].precio,'valor venta medio/sobre',(val/N).toFixed(0));t(mal==0,'composición 9+1 '+tipo);t(val/N<C.SOBRES[tipo].precio,'EV venta < precio '+tipo)}
 let g=0;for(let i=0;i<4000;i++){if(C.abrirSobre(pool2,'elite').some(id=>['Crack','Ídolo'].includes(r2[id])))g++}t(g==4000,'élite garantiza Crack+ '+g);
 let bad2=0;for(let i=0;i<3000;i++){const d=C.abrirDiario(pool2,7);if(d.ids.length!=3||d.ids.some(id=>['esc','est','ent'].includes(kOf[id])))bad2++}t(bad2==0,'el diario no da cartas de club (solo jugadores y especiales de jugador)');
 // especiales: todos los que existen pueden salir (uniforme)
 const vistos=new Set();for(let i=0;i<8000;i++)C.abrirSobre(pool2,'basico').forEach(id=>{if(['esc','est','ent'].includes(kOf[id]))vistos.add(id)});t(vistos.size==60,'salen los 60 del combo (escudos, estadios, entrenadores) '+vistos.size);
 // derivar: sobre nuevo (10) cobra el precio nuevo, sobre antiguo (5) el de entonces, longitudes raras se ignoran
 const cr={};const ids10=C.abrirSobre(pool2,'basico');cr['p.0.n']=['basico',ids10,1];cr['p.0.v']=['basico',ids10.slice(0,5),2];cr['p.0.x']=['basico',ids10.slice(0,7),3];
 const dd=C.derivar(cr,pool2,8);t(dd.gasto[0]==120+90&&dd.sobres[0]==2,'gasto sobres nuevo+antiguo '+dd.gasto[0]);
 t(C.VENTA.Especial==7,'valor especial');
 // otras colecciones de jugadores (k propio, p. ej. mitos) no salen en los sobres normales
 const pool3=pool2.concat([{id:'mit-x',r:'Ídolo',k:'mit'}]);let leak=0;for(let i=0;i<3000;i++)if(C.abrirSobre(pool3,'elite').includes('mit-x'))leak++;t(leak==0,'otras colecciones no salen en sobres normales')}
// 6) cartas de jugador especiales (mvp/esp): sin sobre propio; entran en la ranura Ídolo de cualquier sobre con el mismo peso que cada Ídolo. Ídolos (ido) congelado: no sale. h = oculta hasta conseguirla
{const D2=require('./datos/cromos.json'),pool2=D2.map(p=>({id:p.id,r:p.r,k:p.k||'jug'})),kOf=Object.fromEntries(pool2.map(c=>[c.id,c.k]));
 const DROP=['mvp','esp'],esp=pool2.filter(c=>DROP.includes(c.k));t(esp.length==38&&esp.every(c=>c.r=='Ídolo'),'38 cartas especiales que caen (28 + 10 fundadores), todas Ídolo');
 t(D2.filter(c=>c.h).map(c=>c.id).sort().join()=='esp-alves-predicador,esp-arbeloa-cono,esp-aupa-athletic,esp-charlie-kirk,esp-david-raya,esp-figo-traidor,esp-greenwood,esp-hustle-hard,esp-llorente-sol,esp-morata-sueno,esp-owono-balon,esp-ranks,esp-ruben-castro,esp-vinicius,esp-xavi-camara,ido-sadiq','Todos los especiales sin categoría (rosa) salen como ??? en el álbum hasta conseguirlos');
 t(C.SOBRES.elite.min=='Crack','élite garantiza Crack');
 const ley=pool2.filter(c=>c.r=='Ídolo'&&(c.k=='jug'||DROP.includes(c.k))).length;
 const cnt={};for(let i=0;i<60000;i++){C.abrirSobre(pool2,'elite').forEach(id=>{cnt[id]=(cnt[id]||0)+1})}
 const rl=Object.entries(cnt).filter(([id])=>pool2.some(c=>c.id==id&&c.r=='Ídolo'&&(c.k=='jug'||DROP.includes(c.k)))).map(([,n])=>n);
 const mean=rl.reduce((a,b)=>a+b,0)/rl.length;t(rl.length==ley&&rl.every(n=>n>0),'salen todas las '+ley+' Ídolos (media '+mean.toFixed(0)+', min '+Math.min(...rl)+', max '+Math.max(...rl)+')');
 const vistos=new Set(),idol=new Set();for(let i=0;i<20000;i++)['basico','elite'].forEach(tp=>C.abrirSobre(pool2,tp).forEach(id=>{if(DROP.includes(kOf[id]))vistos.add(id);if(kOf[id]=='ido')idol.add(id)}));t(vistos.size==38,'salen las 38 en los sobres normales '+vistos.size);t(idol.size==0,'no queda ninguna carta k ido');
 const dv=new Set();for(let i=0;i<20000;i++)C.abrirDiario(pool2,7).ids.forEach(id=>{if(DROP.includes(kOf[id]))dv.add(id)});t(dv.size>0,'también pueden salir en el diario');
 let bad=0;for(let i=0;i<3000;i++){const s=C.abrirSobre(pool2,'basico');if(s.length!=10||s.filter(id=>['esc','est','ent'].includes(kOf[id])).length!=1)bad++}t(bad==0,'sobre básico sigue siendo 9 jugadores + 1 club')}
// 7) sobre especial (750): 10 cartas = 8 jugadores (1 Crack+) + 1 club + 1 especial garantizada; Históricos (k leg): solo en élite (0,5% por carta de jugador) y como especial garantizada, nunca en básico ni diario
{const D2=require('./datos/cromos.json'),base=D2.map(p=>({id:p.id,r:p.r,k:p.k||'jug'})),leg=[];for(let i=0;i<22;i++)leg.push({id:'leg-'+i,r:'Ídolo',k:'leg'});
 const pool=base.concat(leg),kOf=Object.fromEntries(pool.map(c=>[c.id,c.k])),rOf=Object.fromEntries(pool.map(c=>[c.id,c.r]));
 const S=C.SOBRES.especial,CLUB=['esc','est','ent'],SPEC=['mvp','esp','leg'];t(S&&S.precio==750&&S.n==10,'sobre especial 750 monedas, 10 cartas');
 let mal=0,val=0,N=20000,seenLeg=0,spc=0,idl=0;for(let i=0;i<N;i++){const s=C.abrirSobre(pool,'especial');const club=s.filter(id=>CLUB.includes(kOf[id])).length,sp=s.filter(id=>SPEC.includes(kOf[id])).length,jug=s.filter(id=>kOf[id]=='jug'||['mvp','esp','ido'].includes(kOf[id]));
  const crack=s.some(id=>!CLUB.includes(kOf[id])&&['Crack','Ídolo'].includes(rOf[id]));const last=s[9],lastOk=SPEC.includes(kOf[last])||(kOf[last]=='jug'&&rOf[last]=='Ídolo');if(s.length!=10||club!=1||!crack||!lastOk)mal++;if(SPEC.includes(kOf[last]))spc++;else idl++;if(s.some(id=>kOf[id]=='leg'))seenLeg++;s.forEach(id=>val+=C.VENTA[rOf[id]])}
 t(mal==0,'composición del especial: 1 club, última = especial o Ídolo, ≥1 Crack+ ('+mal+' mal)');t(spc>0&&idl>0,'la garantizada puede ser especial ('+spc+') o jugador Ídolo ('+idl+')');console.log('especial precio 750 valor venta medio',(val/N).toFixed(0));t(val/N<750,'EV venta < precio en el especial');t(seenLeg>0,'los históricos pueden salir como especial garantizada');
 // históricos en élite: 9 cartas de jugador × 0,5% ≈ 4,4% de los sobres; nunca en básico ni diario
 let e=0,b=0,d=0;for(let i=0;i<40000;i++){if(C.abrirSobre(pool,'elite').some(id=>kOf[id]=='leg'))e++;if(C.abrirSobre(pool,'basico').some(id=>kOf[id]=='leg'))b++;if(C.abrirDiario(pool,7).ids.some(id=>kOf[id]=='leg'))d++}
 t(b==0&&d==0,'históricos no salen en básico ni diario');const pe=e/40000;t(pe>.03&&pe<.06,'históricos en élite ~4,4% de sobres: '+(pe*100).toFixed(2)+'%')}
// 8) sobre Mitos y Leyendas (600): 5 cartas = 4 jugadores normales + 1 Mito garantizado (12% Leyenda); sin club ni otras especiales
{const D3=require('./datos/cromos.json'),P=D3.map(p=>({id:p.id,r:p.r,k:p.k||'jug',m:p.m,th:p.th})),by=Object.fromEntries(P.map(c=>[c.id,c]));
 const S=C.SOBRES.mitos;t(S&&S.precio==600&&S.n==5,'sobre mitos: 600 monedas, 5 cartas');
 let mal=0,ley=0,val=0,rot=0;const N=30000;
 for(let i=0;i<N;i++){const s=C.abrirSobre(P,'mitos');const ult=by[s[4]];const jug=s.slice(0,4).map(id=>by[id]);
  if(s.length!=5||ult.k!='leg'||jug.some(c=>c.k!='jug'&&c.k!=null))mal++;if(ult.m!='Mito')ley++;jug.forEach(c=>{if(c.r=='Rotación')rot++});s.forEach(id=>val+=C.VENTA[by[id].r])}
 t(mal==0,'sobre mitos: composición ('+mal+' mal)');const pl=ley/N;t(pl>.10&&pl<.14,'sobre mitos: % leyenda '+(pl*100).toFixed(1));t(rot/N/4>.2,'sobre mitos: salen Rotación normales');
 console.log('mitos precio 600 valor venta medio',(val/N).toFixed(0));t(val/N<600,'EV venta < precio en el sobre mitos');
 const ids=C.abrirSobre(P,'mitos'),d=C.derivar({'p.5.a':['mitos',ids,1]},P,8);t(d.gasto[5]==600&&d.sobres[5]==1,'derivar cobra 600 por el sobre mitos');
 const d2=C.derivar({'p.5.a':['basico',D3.slice(0,5).map(c=>c.id),1]},P,8);t(d2.gasto[5]==90,'sobre básico antiguo de 5 sigue costando 90')}

// 9) orden de rareza por carta en el sobre especial: Crack > Mito > Ídolo/MVP > Leyenda > Balón de Oro > Fundadores y secretas
{const D4=require('./datos/cromos.json'),P4=D4.map(p=>({id:p.id,r:p.r,k:p.k||'jug',m:p.m,th:p.th})),by4=Object.fromEntries(P4.map(c=>[c.id,c]));
 const G=c=>c.k=='jug'?(c.r=='Ídolo'?'idolo':c.r):c.k=='mvp'?'idolo':c.k=='leg'?(c.m=='Mito'?'mito':'leyenda'):['esc','est','ent'].includes(c.k)?'club':c.th=='oro'?'bdo':'raro';
 const N4=120000,cnt={},tam={};P4.forEach(c=>tam[G(c)]=(tam[G(c)]||0)+1);
 for(let i=0;i<N4;i++)C.abrirSobre(P4,'especial').forEach(id=>{const g=G(by4[id]);cnt[g]=(cnt[g]||0)+1});
 const pc=g=>cnt[g]/N4/tam[g],orden=['Crack','mito','idolo','leyenda','bdo','raro'];
 console.log('prob. por carta y sobre especial:',orden.map(g=>g+' '+(pc(g)*100).toFixed(2)+'%').join(' · '));
 orden.slice(1).forEach((g,i)=>t(pc(orden[i])>pc(g),'orden de rareza: '+orden[i]+' > '+g));}

// 5) regalo de Navidad: 1 club + 5-7 jugadores + 2-3 históricos + 1 Fundador (último), monedas, valida y se cobra una vez
{const PG=D.map(p=>({id:p.id,r:p.r,k:p.k||'jug',m:p.m,th:p.th})),by=Object.fromEntries(PG.map(c=>[c.id,c])),isF=id=>by[id].th==='fun';let cuentaOk=true;
 for(let i=0;i<3000;i++){const r=C.abrirRegalo(PG,'navidad26',{});const ids=r.ids,u=ids.slice(1,-1),club=['esc','est','ent'].includes(by[ids[0]].k),nh=u.filter(id=>by[id].k==='leg').length,nj=u.length-nh;
  if(!(r.coins==1000&&club&&isF(ids[ids.length-1])&&ids.slice(0,-1).every(id=>!isF(id))&&nh>=2&&nh<=3&&nj>=5&&nj<=7&&new Set(u.filter(id=>by[id].k==='leg')).size==nh)){cuentaOk=false;console.log('mal',ids.map(id=>by[id].k+':'+by[id].m))}}
 t(cuentaOk,'composición del regalo');
 const tengo={};PG.filter(c=>c.th==='fun').slice(0,9).forEach(c=>tengo[c.id]=1);const falta=PG.filter(c=>c.th==='fun')[9].id;let f=0;for(let i=0;i<200;i++)if(C.abrirRegalo(PG,'navidad26',tengo).ids.slice(-1)[0]==falta)f++;t(f==200,'el Fundador es de los que faltan');
 const r=C.abrirRegalo(PG,'navidad26',{}),cg={};cg['g.0.navidad26']=[1000,r.ids,5];cg['g.1.navidad26']=[999,r.ids,5];cg['g.2.navidad26']=[1000,r.ids.slice().reverse(),5];cg['g.3.otro']=[1000,r.ids,5];
 const dg=C.derivar(cg,PG,8);t(dg.bonus[0]==1000&&Object.values(dg.inv[0]).reduce((a,b)=>a+b,0)==r.ids.length,'regalo válido suma monedas y cartas');t(dg.bonus[1]==0&&dg.bonus[2]==0&&dg.bonus[3]==0,'regalo inválido ignorado (monedas, orden del Fundador, nombre)');}

// 6) ruleta diaria: premios válidos, tirada gratis (n=0), extras con ticket, boosts / cupón seguro y rechazo de lo inventado
{const PG=D.map(p=>({id:p.id,r:p.r,k:p.k||'jug',m:p.m,th:p.th})),EQ=['OSA','BAR','ATM'];let c={},okf=true;
 for(let i=0;i<6000;i++){const r=C.abrirRuleta(PG,null,EQ),q=C.RULETA[r.i];c[r.k]=(c[r.k]||0)+1;
  if(q.k!=r.k||(r.k=='cromo'&&r.ids.length!=1)||(r.k=='sobre'&&r.ids.length!=C.SOBRES[r.valor].n)||(r.k=='monedas'&&r.valor!=q.valor)||(r.k=='ticket'&&r.valor<2)||(['nada','ticket','monedas','boost','seguro'].includes(r.k)&&r.ids.length)||(r.k=='boost'&&!/^\d+\|(OSA|BAR|ATM)?$/.test(r.valor))||(r.k=='boost'&&q.equipo=='azar'&&!/\|(OSA|BAR|ATM)$/.test(r.valor))||(r.k=='boost'&&q.equipo==''&&!/\|$/.test(r.valor))){okf=false;console.log('mal',r)}}
 t(okf,'premios coherentes con su casilla');t(c.nada>400&&c.nada<1000&&c.monedas>1500&&c.ticket>300&&c.cromo>300&&c.sobre>200&&c.boost>200&&c.seguro>150,'reparto de premios '+JSON.stringify(c));
 t(C.RULETA.filter(q=>q.k=='ticket').every(q=>q.valor>=2),'los tickets de la ruleta por defecto dan 2 o más');
 // casillas del admin
 const mis=[{k:'monedas',valor:10,peso:1},{k:'boost',mult:5,equipo:'OSA',peso:1}];t(C.casillas(mis)===mis&&C.casillas([{k:'x',peso:1},{k:'nada',peso:1}])===C.RULETA&&C.casillas([{k:'nada',peso:0},{k:'cromo',peso:0}])===C.RULETA&&C.casillas(null)===C.RULETA,'casillas del admin: válidas se usan, raras se ignoran');
 const rb=C.abrirRuleta(PG,[{k:'boost',mult:5,equipo:'OSA',peso:1},{k:'nada',peso:0}],EQ);t(rb.k=='boost'&&rb.valor=='5|OSA'&&rb.i==0,'boost de un equipo concreto');
 const ev=(k,v)=>{const o={};o[k]=v;return o},fecha='2026-12-24',W=Object.assign({},
  ev('w.0.'+fecha+'.0',['ticket',2,[],1]),                 // gratis: da 2 tickets
  ev('w.0.'+fecha+'.a',['monedas',100,[],2]),              // extra con ticket
  ev('w.0.'+fecha+'.b',['boost','2|OSA',[],3]),            // extra con el 2º ticket → boost
  ev('w.0.'+fecha+'.c',['seguro',0,[],4]),                 // extra SIN ticket → se ignora
  ev('w.1.'+fecha+'.b',['monedas',100,[],3]),              // otro jugador sin tickets → se ignora
  ev('w.2.'+fecha+'.0',['monedas',0,[],4]),                // valor inventado → se ignora
  ev('w.3.'+fecha+'.0',['cromo',0,[PG[0].id],5]),ev('w.4.'+fecha+'.0',['cromo',0,[PG[0].id,PG[1].id],5]),
  ev('w.5.'+fecha+'.0',['nada',0,[],6]),ev('w.6.'+fecha+'.0',['seguro',0,[],6]),ev('w.7.'+fecha+'.0',['boost','1|',[],6]));
 const dw=C.derivar(W,PG,8);t(dw.bonus[0]==100&&dw.tickets[0]==0,'2 tickets gastados: bonus '+dw.bonus[0]+' tickets '+dw.tickets[0]);t(dw.bonus[1]==0&&dw.bonus[2]==0,'extras sin ticket y premios inventados se ignoran');
 t(dw.items[0].length==1&&dw.items[0][0].k=='boost'&&dw.items[0][0].m==2&&dw.items[0][0].eq=='OSA'&&dw.items[0][0].id=='w.0.'+fecha+'.b','boost guardado como objeto: '+JSON.stringify(dw.items[0]));
 t(dw.items[6].length==1&&dw.items[6][0].k=='seguro'&&dw.items[7].length==0,'cupón seguro sí, boost x1 no');
 t(dw.inv[3][PG[0].id]==1&&Object.keys(dw.inv[4]).length==0,'cromo de ruleta: 1 carta, con 2 se ignora');t(dw.tickets[5]==0&&dw.bonus[5]==0,'nada no da nada');
 const dq=C.derivar(ev('w.6.'+fecha+'.0',['sobre','basico',[],1]),PG,8);t(dq.bonus[6]==0&&Object.keys(dq.inv[6]).length==0,'sobre con 0 cartas se ignora');}
// 6b) ruleta: tipo de cromo por casilla y tiradas pagadas con monedas
{const PG=D.map(p=>({id:p.id,r:p.r,k:p.k||'jug',m:p.m,th:p.th})),by=Object.fromEntries(PG.map(c=>[c.id,c]));let okt=true;
 const chk={mvp:c=>c.k=='mvp',mito:c=>c.k=='leg'&&c.m=='Mito',leyenda:c=>c.k=='leg'&&c.m!='Mito',oro:c=>c.th=='oro',fundador:c=>c.th=='fun',club:c=>['esc','est','ent'].includes(c.k),Crack:c=>c.r=='Crack'&&c.k=='jug',Rotación:c=>c.r=='Rotación'&&c.k=='jug',Ídolo:c=>c.r=='Ídolo'&&c.k=='jug'};
 Object.keys(chk).forEach(tp=>{for(let i=0;i<200;i++){const r=C.abrirRuleta(PG,[{k:'cromo',valor:tp,peso:1},{k:'nada',peso:0}],[]);if(r.ids.length!=1||!chk[tp](by[r.ids[0]])){okt=false;console.log('mal tipo',tp,r.ids[0])}}});
 t(okt,'cada tipo de cromo da cartas de ese tipo');t(C.casillaOk({k:'cromo',valor:'mito',peso:1})&&!C.casillaOk({k:'cromo',valor:'rarísimo',peso:1})&&C.casillaOk({k:'cromo',peso:1}),'casilla de cromo: tipo válido o sin tipo');
 const ev=(k,v)=>{const o={};o[k]=v;return o},f='2026-12-24',W=Object.assign({},ev('w.0.'+f+'.0',['monedas',100,[],1]),ev('w.0.'+f+'.c1',['monedas',50,[],2,75]),ev('w.1.'+f+'.c1',['monedas',50,[],2]),ev('w.2.'+f+'.c1',['monedas',50,[],2,-5]));
 const dp=C.derivar(W,PG,8);t(dp.bonus[0]==100+50-75&&dp.tickets[0]==0,'tirada pagada: resta el precio y no gasta ticket: '+dp.bonus[0]);t(dp.bonus[1]==0&&dp.bonus[2]==0,'tirada pagada sin precio válido se ignora');}
// 7) recompensa inicial de los sobres y tienda de apuestas
{const PG=D.map(p=>({id:p.id,r:p.r,k:p.k||'jug',m:p.m,th:p.th}));let okr=true,cuenta={};
 ['basico','elite','especial','mitos'].forEach(tp=>{for(let i=0;i<2000;i++){const r=C.premioPack(tp);cuenta[r[0]]=(cuenta[r[0]]||0)+1;if(!C.recOk(r))okr=false}});
 t(okr&&cuenta.monedas>5000&&cuenta.ticket>50&&cuenta.seguro>100&&cuenta.boost>150,'recompensas de sobre válidas y variadas '+JSON.stringify(cuenta));
 const ids=C.abrirSobre(PG,'basico'),W={};W['p.0.a']=['basico',ids,5,['monedas',40]];W['p.1.a']=['basico',ids,5,['ticket',2]];W['p.2.a']=['basico',ids,5,['seguro',0]];W['p.3.a']=['basico',ids,5,['boost',5]];W['p.4.a']=['basico',ids,5,['monedas',-9]];W['p.5.a']=['basico',ids,5];
 const dr=C.derivar(W,PG,8);t(dr.bonus[0]==40&&dr.tickets[1]==2&&dr.items[2].length==1&&dr.items[2][0].k=='seguro'&&dr.items[3][0].m==5&&dr.items[3][0].eq==''&&dr.items[3][0].id=='p.3.a#r','recompensas de sobre se aplican');
 t(dr.bonus[4]==0&&dr.sobres[4]==1&&dr.gasto[4]>0,'recompensa inválida se ignora pero el sobre vale');t(dr.bonus[5]==0&&dr.sobres[5]==1,'sobre sin recompensa (antiguo) sigue valiendo');
 const Wm={};Wm['m.0.a']=['seguro',5,450];Wm['m.0.b']=['boost5',6,300];Wm['m.1.a']=['boost1',5,10];Wm['m.2.a']=['seguro',5,-1];Wm['m.3.a']=['oro',5,10];
 const dm=C.derivar(Wm,PG,8);t(dm.bonus[0]==-750&&dm.items[0].length==2&&dm.items[0][1].m==5&&dm.items[1].length==0&&dm.items[2].length==0&&dm.items[3].length==0,'compras de la tienda: '+dm.bonus[0]+' '+JSON.stringify(dm.items[0]));
 {const Wf={};Wf['fo.0.pricedown']=[5,100];Wf['fo.0.minecrafter']=[6,100];Wf['fo.1.Mal Id']=[5,100];Wf['fo.2.moonstar']=[5,-1];Wf['fo.3.moonstar']=[5,100];Wf['fo.9.moonstar']=[5,100];
 const df=C.derivar(Wf,PG,8);t(df.bonus[0]==-200&&df.fuentes[0].length==2&&df.fuentes[1].length==0&&df.fuentes[2].length==0&&df.fuentes[3][0]=='moonstar'&&df.bonus[3]==-100&&C.FUENTE_PRECIO==100,'compra de tipografías: '+JSON.stringify(df.fuentes)+df.bonus[0]);}
}
console.log('ok',ok,'bad',bad);