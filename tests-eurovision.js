const E=require('./eurovision.js');let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FALLA',m)}};
// 20 equipos t0..t19 con puntos descendentes; real = orden natural
const N=20,real=Array.from({length:N},(_,i)=>({c:'t'+i,pts:60-i*3}));
const same=real.map(o=>({...o}));
// jugador 0: tabla igual que la real; jugador 1: intercambia 5.º y 6.º puestos (Europa), y 19.º y 20.º (descenso); jugador 2: invierte la tabla
const sw=real.map(o=>({...o}));[sw[4],sw[5]]=[sw[5],sw[4]];[sw[18],sw[19]]=[sw[19],sw[18]];
const inv=real.map(o=>({...o})).reverse();
const R=E.gala(real,[same,sw,inv],[10,20,30]);
t(R.steps.length==20&&R.steps[0].c=='t19'&&R.steps[0].n==20&&R.steps[19].c=='t0','orden: de abajo arriba');
const s0=R.steps[0];// equipo 20.º: jugador 0 clavado, jugador 1 lo puso 19.º (a un puesto), jugador 2 lo puso 1.º (nada)
t(s0.tier[0]=='clavado'&&s0.tier[1]=='cerca'&&s0.tier[2]=='','tiers del 20.º '+s0.tier);
t(s0.pts[0]==100&&s0.bonus[0]&&s0.pts[1]==50&&!s0.bonus[1]&&s0.pts[2]==0,'puntos del 20.º con plus al más cercano '+s0.pts);
// un equipo de mitad de tabla (10.º): jugador 2 lo puso en el puesto 11 (20-9=... inv): real idx 9 -> inv idx 10 => a un puesto => 50
const s9=R.steps.find(s=>s.c=='t9');t(s9.pts[0]==100&&s9.tier[2]=='cerca'&&s9.pts[2]==50,'mitad de tabla: sin zona, 50 a un puesto');
// zona sin acertar posición: equipo t1 (2.º) con jugador 2: lo puso 19.º => 0; con una tabla desplazada 2 puestos dentro de Champions => 20
const sh=real.map(o=>({...o}));[sh[0],sh[2]]=[sh[2],sh[0]];const R2=E.gala(real,[sh],[0]);
const a=R2.steps.find(s=>s.c=='t0'),b=R2.steps.find(s=>s.c=='t2');t(a.tier[0]=='zona'&&a.pts[0]==40&&a.bonus[0],'t0 en zona Champions + plus (único que puntúa)');t(b.tier[0]=='zona','t2 también en zona');
// empate en el plus: dos jugadores igual de cerca, ambos lo cobran
const R3=E.gala(real,[same,same],[0,0]);t(R3.steps.every(s=>s.pts[0]==100&&s.pts[1]==100),'empate: ambos cobran el plus');
// el plus desempata por puntos cuando hay dos clavados
const p1=real.map(o=>({...o})),p2=real.map(o=>({...o}));p1[19].pts+=5;p2[19].pts+=1;const R4=E.gala(real,[p1,p2],[0,0]);t(R4.steps[0].bonus[0]===false&&R4.steps[0].bonus[1]===true&&R4.steps[0].pts[0]==80&&R4.steps[0].pts[1]==100,'desempate por puntos de la tabla');
t(R.total.every((v,i)=>v==[10,20,30][i]+R.ev[i])&&R.steps[19].tot.join()==R.total.join(),'totales cuadran');
t(E.grupo(0,20)=='ucl'&&E.grupo(3,20)=='ucl'&&E.grupo(4,20)=='eur'&&E.grupo(5,20)=='eur'&&E.grupo(6,20)==''&&E.grupo(16,20)==''&&E.grupo(17,20)=='rel','zonas');
console.log('ok',ok,'bad',bad);
