/* Motor de cromos de Le Porré: sobres, inventario y ventas. Sin DOM, funciona en navegador y en Node.
   Igual que las apuestas, NADA se guarda como "inventario": se guardan solo los EVENTOS en S.cro
   y el inventario / gasto se calcula siempre a partir de ellos (así nunca se descuadra entre móviles).
   Claves de S.cro (x = posición del jugador en P):
     "p.<x>.<uid>" = [sobre, [id cromo, ...], ts]   → x abre un sobre (paga el precio del sobre)
     "s.<x>.<uid>" = [id cromo, cantidad, ts]       → x vende repetidos (cobra cantidad × valor de su rareza)
     "d.<x>.<AAAA-MM-DD>" = [día de racha 1-7, monedas, [3 ids de cromo], ts]   → sobre diario gratis de x (una clave por día: no se puede cobrar dos veces)
     "t.<x>.<uid>" = [tipo, y, id que da x, id que pide x | precio, ts]   → x ofrece a y (tipo: "dar" regala, "cambio" intercambia 1 por 1, "venta" cobra el precio que ponga x, incluso 0)
     "u.<z>.<uid>" = [acción, ts, x]   → z responde a la oferta t.x.uid: "ok" (acepta y), "no" (rechaza y) o "x" (cancela x). Al aceptar se comprueba EN ESE MOMENTO que quien da tiene el cromo repetido (≥2); si no, la oferta queda "fallida".
   uid = identificador único del evento. Un evento que no cuadra (vender un cromo que no tiene repetido, sobre que no existe…) se ignora. */
(function(root){
  var RAREZAS=['Rotación','Titular','Estrella','Crack','Ídolo'];
  // Todo ajustable aquí. pesos = probabilidad relativa de cada rareza para cada cromo del sobre. min = rareza mínima garantizada en 1 cromo.
  var SOBRES={
    // n = cartas por sobre: n-1 jugadores (k vacío, con rareza) + 1 carta del combo Entrenador/Estadio/Escudo (COMBO; sin rareza, todas valen lo mismo).
    // Las colecciones de jugadores especiales (k mvp/esp/ido…) no tienen sobre propio: ver ESPJ.
    basico:{nombre:'Sobre básico',precio:120,n:10,pesos:{Rotación:26,Titular:58,Estrella:12,Crack:3.5,Ídolo:.25},min:null},
    elite:{nombre:'Sobre élite',precio:450,n:10,pesos:{Rotación:8,Titular:52,Estrella:28,Crack:10,Ídolo:2},min:'Crack',leg:.005},   // leg = probabilidad por cada carta de jugador de que sea un Histórico (k leg); solo en este sobre
    // Sobre especial: 10 cartas = 8 jugadores (1 Crack o mejor) + 1 carta de club + 1 carta garantizada al azar entre mvp, esp, leg y los jugadores de rareza Ídolo.
    especial:{nombre:'Sobre especial',precio:750,n:10,pesos:{Rotación:8,Titular:52,Estrella:28,Crack:10,Ídolo:2},min:'Crack',esp:1},
    // Sobre Mitos y Leyendas: 5 cartas, todas Mito o Leyenda (k leg). Cada carta es Leyenda con probabilidad ley (si no, Mito) y siempre hay al menos 1 Mito. Sin cartas de club ni otras especiales.
    mitos:{nombre:'Mitos y Leyendas',precio:1100,n:5,solo:'leg',ley:.3,minMito:1}
  };
  // Los sobres de 5 cartas que ya se abrieron antes del cambio siguen valiendo (con su precio de entonces).
  var ANTIGUO={basico:90,elite:300},COMBO=['esc','est','ent'];
  // Cartas de jugador de colecciones especiales (MVP del mes, especiales…): no tienen sobre propio, entran en la ranura de rareza Ídolo de cualquier sobre y pesan igual que cada Ídolo.
  // Umar Sadiq (id ido-sadiq) es ahora un especial más (k esp), oculto como el Vinícius: sale en los sobres y en el álbum aparece como ??? hasta conseguirlo.
  // ESPECIALES: de donde sale la carta garantizada del sobre especial (mvp, esp o leg) y, además, cualquier jugador de rareza Ídolo. Todas pesan igual.
  var ESPJ=['mvp','esp'],ESPECIALES=['mvp','esp','leg'];function esJug(c){return !c.k||c.k==='jug'||ESPJ.indexOf(c.k)>=0}
  // SOBRE DIARIO (gratis, una vez al día). dia = día de la racha (1-7; si faltas un día vuelve al 1). Da monedas (entre min y max) + 3 cromos; cuanto más larga la racha, mejores.
  // El día 7 garantiza 1 cromo Estrella o mejor.
  var DIARIO=[
    {coins:[20,40],pesos:{Rotación:55,Titular:38,Estrella:6.5,Crack:.5,Ídolo:0}},
    {coins:[25,50],pesos:{Rotación:50,Titular:40,Estrella:9,Crack:1,Ídolo:0}},
    {coins:[30,60],pesos:{Rotación:40,Titular:45,Estrella:13,Crack:2,Ídolo:0}},
    {coins:[40,80],pesos:{Rotación:30,Titular:45,Estrella:20,Crack:4.5,Ídolo:.5}},
    {coins:[50,100],pesos:{Rotación:20,Titular:45,Estrella:27,Crack:7,Ídolo:1}},
    {coins:[75,150],pesos:{Rotación:12,Titular:45,Estrella:33,Crack:9,Ídolo:1}},
    {coins:[100,250],pesos:{Rotación:5,Titular:40,Estrella:40,Crack:13,Ídolo:2},min:'Estrella'}];
  // Lo que se cobra por vender un repetido (siempre queda al menos 1 de cada cromo). Más bajo que el coste esperado del sobre: no se puede "fabricar" monedas.
  var VENTA={Rotación:3,Titular:7,Estrella:24,Crack:75,Ídolo:300,Mito:150,Especial:7};
  // Rareza a efectos de venta: los Mitos valen menos que el resto de Ídolos (Leyendas, MVP, especiales).
  function rarVenta(c){return c.k==='leg'&&c.m==='Mito'?'Mito':c.r}
  function rnd(){if(typeof crypto!=='undefined'&&crypto.getRandomValues){return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296}return Math.random()}
  function pick(pesos,min){var rs=RAREZAS.slice(Math.max(0,RAREZAS.indexOf(min||'Rotación')));var t=0,i;for(i=0;i<rs.length;i++)t+=pesos[rs[i]]||0;var u=rnd()*t;for(i=0;i<rs.length;i++){u-=pesos[rs[i]]||0;if(u<0)return rs[i]}return rs[rs.length-1]}
  // pool: lista de cromos {id,r}. Devuelve los ids de un sobre nuevo.
  function abrirSobre(pool,tipo){var s=SOBRES[tipo];if(!s)return null;
    if(s.solo){var L=pool.filter(function(c){return c.k===s.solo}),M=L.filter(function(c){return c.m==='Mito'}),Y=L.filter(function(c){return c.m!=='Mito'});if(!L.length)return null;if(!M.length||!Y.length){M=Y=L}
      var o=[],i;for(i=0;i<s.n;i++){var a=rnd()<s.ley?Y:M;o.push(a[Math.floor(rnd()*a.length)].id)}
      if(M!==Y&&!o.some(function(id){return M.some(function(c){return c.id===id})}))o[Math.floor(rnd()*s.n)]=M[Math.floor(rnd()*M.length)].id;
      return o}
var poolAll=pool,ext=pool.filter(function(c){return COMBO.indexOf(c.k)>=0});pool=pool.filter(esJug);var por={};pool.forEach(function(c){(por[c.r]=por[c.r]||[]).push(c.id)});
    var esp=s.esp?poolAll.filter(function(c){return ESPECIALES.indexOf(c.k)>=0||((!c.k||c.k==='jug')&&c.r==='Ídolo')}):[],legs=s.leg?poolAll.filter(function(c){return c.k==='leg'}):[];
    var nj=s.n-(ext.length?1:0)-(esp.length?1:0),out=[],g=s.min?Math.floor(rnd()*nj):-1;
    for(var i=0;i<nj;i++){if(legs.length&&rnd()<s.leg){out.push(legs[Math.floor(rnd()*legs.length)].id);continue}
      var r=pick(s.pesos,i===g?s.min:null);var l=por[r];if(!l||!l.length){l=pool.map(function(c){return c.id})}out.push(l[Math.floor(rnd()*l.length)])}
    if(ext.length)out.push(ext[Math.floor(rnd()*ext.length)].id);
    if(esp.length)out.push(esp[Math.floor(rnd()*esp.length)].id);
    return out}
  function abrirDiario(pool,dia){var d=DIARIO[dia-1];if(!d)return null;pool=pool.filter(esJug);var por={};pool.forEach(function(c){(por[c.r]=por[c.r]||[]).push(c.id)});
    var out=[],g=d.min?Math.floor(rnd()*3):-1;
    for(var i=0;i<3;i++){var r=pick(d.pesos,i===g?d.min:null);var l=por[r];if(!l||!l.length){l=pool.map(function(c){return c.id})}out.push(l[Math.floor(rnd()*l.length)])}
    return{coins:d.coins[0]+Math.floor(rnd()*(d.coins[1]-d.coins[0]+1)),ids:out}}
  function uid(){return Date.now().toString(36)+Math.floor(rnd()*46656).toString(36)}
  // cro: el objeto S.cro. pool: lista de cromos. nJug: nº de jugadores. Devuelve {inv[x]={id:n}, gasto[x], ventas[x], sobres[x]}.
  function derivar(cro,pool,nJug){var rar={};pool.forEach(function(c){rar[c.id]=rarVenta(c)});
    var ev=[],ofe={};for(var k in (cro||{})){var p=k.split('.'),v=cro[k],x=+p[1];if(!(x>=0&&x<nJug)||!Array.isArray(v))continue;
      if(p[0]==='p'&&SOBRES[v[0]]&&Array.isArray(v[1])&&(v[1].length===SOBRES[v[0]].n||(v[1].length===5&&ANTIGUO[v[0]]))&&v[1].every(function(i){return rar[i]}))ev.push({t:'p',x:x,v:v,ts:+v[2]||0,k:k});
      else if(p[0]==='s'&&rar[v[0]]&&v[1]>0&&v[1]%1===0)ev.push({t:'s',x:x,v:v,ts:+v[2]||0,k:k});
      else if(p[0]==='t'&&p[2]&&(v[0]==='dar'||v[0]==='cambio'||v[0]==='venta')&&v[1]>=0&&v[1]<nJug&&v[1]%1===0&&v[1]!==x&&rar[v[2]]&&(v[0]==='dar'||(v[0]==='cambio'?!!rar[v[3]]:v[3]>=0&&v[3]<=1000000&&v[3]%1===0)))ev.push({t:'t',x:x,v:v,ts:+v[4]||0,k:k,uid:p[2]});
      else if(p[0]==='u'&&p[2]&&(v[0]==='ok'||v[0]==='no'||v[0]==='x')&&v[2]>=0&&v[2]<nJug)ev.push({t:'u',x:x,v:v,ts:+v[1]||0,k:k,uid:p[2]});
      else if(p[0]==='d'&&/^\d{4}-\d\d-\d\d$/.test(p[2])&&DIARIO[v[0]-1]&&v[1]>=DIARIO[v[0]-1].coins[0]&&v[1]<=DIARIO[v[0]-1].coins[1]&&Array.isArray(v[2])&&v[2].length===3&&v[2].every(function(i){return rar[i]}))ev.push({t:'d',x:x,v:v,ts:+v[3]||0,k:k})}
    ev.sort(function(a,b){return a.ts-b.ts||(a.k<b.k?-1:1)});
    var inv=[],gasto=[],ventas=[],sobres=[],bonus=[],trato=[];for(var i=0;i<nJug;i++){inv.push({});gasto.push(0);ventas.push(0);sobres.push(0);bonus.push(0);trato.push(0)}
    ev.forEach(function(e){var I=inv[e.x];
      if(e.t==='t'){ofe[e.x+'.'+e.uid]={uid:e.uid,from:e.x,to:e.v[1],tipo:e.v[0],give:e.v[2],extra:e.v[3],ts:e.ts,estado:'abierta'};return}
      if(e.t==='u'){var o=ofe[e.v[2]+'.'+e.uid];if(!o||o.estado!=='abierta')return;
        if(e.v[0]==='x'){if(e.x===o.from){o.estado='cancelada';o.fin=e.ts}return}
        if(e.x!==o.to)return;
        if(e.v[0]==='no'){o.estado='rechazada';o.fin=e.ts;return}
        var A=inv[o.from],B=inv[o.to];o.fin=e.ts;
        if((A[o.give]||0)<2||(o.tipo==='cambio'&&(B[o.extra]||0)<2)){o.estado='fallida';return}
        A[o.give]--;B[o.give]=(B[o.give]||0)+1;
        if(o.tipo==='cambio'){B[o.extra]--;A[o.extra]=(A[o.extra]||0)+1}
        if(o.tipo==='venta'){trato[o.to]-=o.extra;trato[o.from]+=o.extra}
        o.estado='aceptada';return}
      if(e.t==='d'){bonus[e.x]+=e.v[1];e.v[2].forEach(function(id){I[id]=(I[id]||0)+1});return}
      if(e.t==='p'){gasto[e.x]+=(e.v[1].length===5&&ANTIGUO[e.v[0]])?ANTIGUO[e.v[0]]:SOBRES[e.v[0]].precio;sobres[e.x]++;e.v[1].forEach(function(id){I[id]=(I[id]||0)+1})}
      else{var id=e.v[0],n=Math.min(e.v[1],(I[id]||0)-1);if(n<=0)return;I[id]-=n;ventas[e.x]+=n*VENTA[rar[id]]}});
    return{inv:inv,gasto:gasto,ventas:ventas,sobres:sobres,bonus:bonus,trato:trato,ofertas:ofe,neto:gasto.map(function(g,i){return g-ventas[i]})}}
  root.Cromos={RAREZAS:RAREZAS,SOBRES:SOBRES,DIARIO:DIARIO,abrirDiario:abrirDiario,claveDiario:function(x,fecha){return'd.'+x+'.'+fecha},VENTA:VENTA,abrirSobre:abrirSobre,derivar:derivar,uid:uid,
    claveSobre:function(x,id){return'p.'+x+'.'+id},claveVenta:function(x,id){return's.'+x+'.'+id},claveOferta:function(x,id){return't.'+x+'.'+id},claveResp:function(z,id){return'u.'+z+'.'+id},
    repetidos:function(inv){var o=[];for(var id in inv)if(inv[id]>1)o.push([id,inv[id]-1]);return o}};
  if(typeof module!=='undefined')module.exports=root.Cromos;
})(typeof window!=='undefined'?window:globalThis);
