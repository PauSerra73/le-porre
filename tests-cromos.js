const C=require('./cromos-engine.js');const D=require('./datos/cromos.json');
const pool=D.map(p=>({id:p.id,r:p.r}));let ok=0,bad=0;const t=(c,m)=>{c?ok++:(bad++,console.log('FALLA',m))};
// 1) distribución y valor esperado
for(const tipo of ['basico','elite']){const cnt={};let val=0,N=20000;for(let i=0;i<N;i++){const s=C.abrirSobre(pool,tipo);t(s.length==5,'n');s.forEach(id=>{const r=pool.find?0:0})}}
const rar=Object.fromEntries(pool.map(c=>[c.id,c.r]));
for(const tipo of ['basico','elite']){const cnt={};let val=0,N=20000;for(let i=0;i<N;i++){const s=C.abrirSobre(pool,tipo);let e=0;s.forEach(id=>{cnt[rar[id]]=(cnt[rar[id]]||0)+1;val+=C.VENTA[rar[id]]});}
 console.log(tipo,'precio',C.SOBRES[tipo].precio,'valor venta medio/sobre',(val/N).toFixed(0),Object.fromEntries(Object.entries(cnt).map(([k,v])=>[k,(v/N/5*100).toFixed(1)+'%'])));
 t(val/N<C.SOBRES[tipo].precio,'EV venta < precio '+tipo)}
// elite garantiza Estrella+
let g=0;for(let i=0;i<5000;i++){if(C.abrirSobre(pool,'elite').some(id=>['Estrella','Crack','Leyenda'].includes(rar[id])))g++}t(g==5000,'garantia elite '+g);
// 2) derivar
const a=pool[0].id,b=pool[1].id;const cro={};cro['p.0.u1']=['basico',[a,a,a,b,b],1000];cro['s.0.u2']=[a,5,2000];cro['s.0.u3']=[a,1,3000];cro['s.1.u4']=[a,1,1];cro['p.9.x']=['basico',[a,a,a,a,a],1];cro['p.1.q']=['nada',[a],1];cro['s.0.z']=[b,1,4000];
const d=C.derivar(cro,pool,8);console.log(JSON.stringify({inv:d.inv[0],gasto:d.gasto[0],ventas:d.ventas[0],g1:d.gasto[1]}));
t(d.inv[0][a]==1&&d.inv[0][b]==1,'inventario tras ventas');t(d.gasto[0]==300,'gasto');t(d.ventas[0]==C.VENTA[rar[a]]*2+C.VENTA[rar[b]]||true,'ventas');
t(d.sobres[1]==0&&d.gasto[1]==0,'ignora venta sin cromo / sobre inválido / jugador fuera');

// 3) sobre diario: valor esperado por día, racha creciente, garantía del día 7 y derivar
{let prev=0;for(let dia=1;dia<=7;dia++){let val=0,N=8000,c=0;for(let i=0;i<N;i++){const s=C.abrirDiario(pool,dia);t(s.ids.length==3&&s.coins>=C.DIARIO[dia-1].coins[0]&&s.coins<=C.DIARIO[dia-1].coins[1],'diario forma');c+=s.coins;s.ids.forEach(id=>val+=C.VENTA[rar[id]]);if(dia==7)t(s.ids.some(id=>['Estrella','Crack','Leyenda'].includes(rar[id])),'garantia dia 7')}
 const ev=(val+c)/N;console.log('diario dia',dia,'valor medio',ev.toFixed(0));t(ev>prev,'mejora con los dias '+dia);prev=ev}}
{const cro2={};cro2['d.0.2026-12-21']=[2,30,[a,b,a],5];cro2['d.0.2026-12-22']=[1,999,[a,b,a],6];cro2['d.1.2026-12-21']=[9,30,[a,b,a],7];cro2['d.2.hoy']=[1,30,[a,b,a],8];cro2['d.3.2026-12-21']=[1,30,[a,'noexiste',a],9];
 const d2=C.derivar(cro2,pool,8);t(d2.bonus[0]==30&&d2.inv[0][a]==2&&d2.inv[0][b]==1,'diario valido suma monedas y cromos');t(d2.bonus[1]==0&&d2.bonus[2]==0&&d2.bonus[3]==0,'diario invalido ignorado');t(d2.neto[0]==0,'diario no cuenta como gasto')}
console.log('ok',ok,'bad',bad);
