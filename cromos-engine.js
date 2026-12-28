/* Motor de cromos de Le Porré: sobres, inventario y ventas. Sin DOM, funciona en navegador y en Node.
   Igual que las apuestas, NADA se guarda como "inventario": se guardan solo los EVENTOS en S.cro
   y el inventario / gasto se calcula siempre a partir de ellos (así nunca se descuadra entre móviles).
   Claves de S.cro (x = posición del jugador en P):
     "p.<x>.<uid>" = [sobre, [id cromo, ...], ts]   → x abre un sobre (paga el precio del sobre)
     "s.<x>.<uid>" = [id cromo, cantidad, ts]       → x vende repetidos (cobra cantidad × valor de su rareza)
     "d.<x>.<AAAA-MM-DD>" = [día de racha 1-7, monedas, [3 ids de cromo], ts]   → sobre diario gratis de x (una clave por día: no se puede cobrar dos veces)
     "w.<x>.<AAAA-MM-DD>.<n>" = [premio, valor, [ids de cromo], ts]   → tirada de la ruleta diaria. n="0" es la gratis del día (una por día); n que empieza por «c» es una tirada comprada con monedas (5.º dato del evento = precio, que se resta del saldo); cualquier otro n es una tirada extra que gasta 1 ticket (si no tiene, se ignora). Premios: nada, monedas (valor = monedas), ticket (+1 ticket), cromo (1 jugador), sobre (valor = tipo de sobre, gratis).
     "fo.<x>.<idFuente>" = [ts, precio]   → x compra una tipografía de perfil (id = letras minúsculas, cifras y guiones); paga el precio que figura en el evento (FUENTE_PRECIO por defecto).
     "m.<x>.<uid>" = [objeto, ts, precio]   → x compra en la tienda de Apuestas un objeto ("seguro" o "boost<N>", p. ej. "boost2"); paga el precio que figura en el evento.
     "t.<x>.<uid>" = [tipo, y, id que da x, id que pide x | precio, ts]   → x ofrece a y (tipo: "dar" regala, "cambio" intercambia 1 por 1, "venta" cobra el precio que ponga x, incluso 0)
     "u.<z>.<uid>" = [acción, ts, x]   → z responde a la oferta t.x.uid: "ok" (acepta y), "no" (rechaza y) o "x" (cancela x). Al aceptar se comprueba EN ESE MOMENTO que quien da tiene el cromo repetido (≥2); si no, la oferta queda "fallida".
   uid = identificador único del evento. Un evento que no cuadra (vender un cromo que no tiene repetido, sobre que no existe…) se ignora. */
(function(root){
  // Recompensa con la que EMPIEZA cada sobre (se ve antes que las cartas): monedas, tickets, cupón seguro o boost (de cualquier equipo).
  // Se guarda en el 4.º dato del evento del sobre. Cada fila es {k, valor | mult, peso}; el peso es la probabilidad relativa.
  function recM(a,p,b){return a.map(function(v,i){return{k:'monedas',valor:v,peso:p[i]}}).concat(b)}
  var REC={
    basico:recM([5,10,20,50],[35,25,10,3],[{k:'ticket',valor:2,peso:2},{k:'seguro',peso:3},{k:'boost',mult:2,peso:4}]),
    elite:recM([20,40,80,150],[35,25,10,3],[{k:'ticket',valor:2,peso:4},{k:'seguro',peso:4},{k:'boost',mult:2,peso:5},{k:'boost',mult:5,peso:1}]),
    especial:recM([40,80,150,300],[35,25,10,3],[{k:'ticket',valor:2,peso:6},{k:'seguro',peso:5},{k:'boost',mult:2,peso:6},{k:'boost',mult:5,peso:2}]),
    mitos:recM([30,60,120,250],[35,25,10,3],[{k:'ticket',valor:2,peso:5},{k:'seguro',peso:5},{k:'boost',mult:2,peso:6},{k:'boost',mult:5,peso:2}])};
  function recOk(r){if(!Array.isArray(r))return false;var k=r[0],v=r[1];
    switch(k){case'monedas':return v>=1&&v<=100000&&v%1===0;case'ticket':return v>=1&&v<=99&&v%1===0;case'seguro':return v===0;case'boost':return v>=2&&v<=100&&v%1===0}return false}
  function premioPack(tipo){var t=REC[tipo];if(!t)return null;var T=0,i;t.forEach(function(q){T+=q.peso});var r=rnd()*T,q=t[t.length-1];for(i=0;i<t.length;i++){r-=t[i].peso;if(r<0){q=t[i];break}}
    return q.k==='boost'?['boost',q.mult]:q.k==='seguro'?['seguro',0]:[q.k,q.valor]}
  // Tienda de Apuestas: precios por defecto (el admin puede cambiarlos). boost<N> = boost ×N para cualquier equipo.
  var FUENTE_PRECIO=100;
  var TIENDA=[['seguro',450],['boost2',150],['boost5',300],['boost10',400]];
  function objetoOk(o){return o==='seguro'||/^boost([2-9]|[1-9]\d)$/.test(o)}
  var RAREZAS=['Rotación','Titular','Estrella','Crack','Ídolo'];
  // Todo ajustable aquí. pesos = probabilidad relativa de cada rareza para cada cromo del sobre. min = rareza mínima garantizada en 1 cromo.
  var SOBRES={
    // n = cartas por sobre: n-1 jugadores (k vacío, con rareza) + 1 carta del combo Entrenador/Estadio/Escudo (COMBO; sin rareza, todas valen lo mismo).
    // Las colecciones de jugadores especiales (k mvp/esp/ido…) no tienen sobre propio: ver ESPJ.
    basico:{nombre:'Sobre básico',precio:120,n:10,pesos:{Rotación:26,Titular:58,Estrella:12,Crack:3.5,Ídolo:.25},min:null},
    elite:{nombre:'Sobre élite',precio:450,n:10,pesos:{Rotación:8,Titular:52,Estrella:28,Crack:10,Ídolo:2},min:'Crack',leg:.005},   // leg = probabilidad por cada carta de jugador de que sea un Histórico (k leg); solo en este sobre
    // Sobre especial: 10 cartas = 8 jugadores (1 Crack o mejor) + 1 carta de club + 1 carta garantizada al azar entre mvp, esp, leg y los jugadores de rareza Ídolo.
    especial:{nombre:'Sobre especial',precio:750,n:10,pesos:{Rotación:8,Titular:52,Estrella:28,Crack:10,Ídolo:2},min:'Crack',esp:1},
    // Sobre Mitos y Leyendas: 5 cartas = 4 jugadores normales (mismas probabilidades que el básico, sin cartas especiales) + 1 carta garantizada Mito, que con probabilidad ley es una Leyenda. Sin carta de club.
    mitos:{nombre:'Mitos y Leyendas',precio:600,n:5,pesos:{Rotación:26,Titular:58,Estrella:12,Crack:3.5,Ídolo:.25},min:null,mito:1,ley:.12}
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
  var VENTA={Rotación:3,Titular:7,Estrella:24,Crack:75,Ídolo:300,Especial:7};
  // Peso de cada carta especial al repartir (cuanto más pequeño, más rara). Orden de menos a más rara: Mito, Ídolo o MVP, Leyenda, Balón de Oro y, la más rara, Fundadores y secretas.
  var PESO={mito:14,idolo:3,leyenda:6,bdo:1.1,raro:.4};
  function pesoEsp(c){if(c.k==='leg')return c.m==='Mito'?PESO.mito:PESO.leyenda;if(c.k==='esp')return c.th==='oro'?PESO.bdo:PESO.raro;return PESO.idolo}
  function wsel(l){var t=0,i,w=l.map(pesoEsp);for(i=0;i<w.length;i++)t+=w[i];var u=rnd()*t;for(i=0;i<l.length;i++){u-=w[i];if(u<0)return l[i]}return l[l.length-1]}
  function rnd(){if(typeof crypto!=='undefined'&&crypto.getRandomValues){return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296}return Math.random()}
  function pick(pesos,min){var rs=RAREZAS.slice(Math.max(0,RAREZAS.indexOf(min||'Rotación')));var t=0,i;for(i=0;i<rs.length;i++)t+=pesos[rs[i]]||0;var u=rnd()*t;for(i=0;i<rs.length;i++){u-=pesos[rs[i]]||0;if(u<0)return rs[i]}return rs[rs.length-1]}
  // pool: lista de cromos {id,r}. Devuelve los ids de un sobre nuevo.
  function abrirSobre(pool,tipo){var s=SOBRES[tipo];if(!s)return null;
var poolAll=pool,ext=pool.filter(function(c){return COMBO.indexOf(c.k)>=0});pool=pool.filter(s.mito?function(c){return !c.k||c.k==='jug'}:esJug);var por={};pool.forEach(function(c){(por[c.r]=por[c.r]||[]).push(c)});
    var esp=s.esp?poolAll.filter(function(c){return ESPECIALES.indexOf(c.k)>=0||((!c.k||c.k==='jug')&&c.r==='Ídolo')}):[],legs=s.leg?poolAll.filter(function(c){return c.k==='leg'}):[];
    if(s.mito)ext=[];var MY=s.mito?poolAll.filter(function(c){return c.k==='leg'&&c.m==='Mito'}):[],LY=s.mito?poolAll.filter(function(c){return c.k==='leg'&&c.m!=='Mito'}):[];
    var nj=s.n-(ext.length?1:0)-(esp.length?1:0)-(s.mito?1:0),out=[],g=s.min?Math.floor(rnd()*nj):-1;
    for(var i=0;i<nj;i++){if(legs.length&&rnd()<s.leg){out.push(wsel(legs).id);continue}
      var r=pick(s.pesos,i===g?s.min:null);var l=por[r];if(!l||!l.length){l=pool}out.push((r==='Ídolo'?wsel(l):l[Math.floor(rnd()*l.length)]).id)}
    if(s.mito){var pm=(LY.length&&rnd()<s.ley)?LY:(MY.length?MY:LY);if(pm.length)out.push(pm[Math.floor(rnd()*pm.length)].id)}
    if(ext.length)out.push(ext[Math.floor(rnd()*ext.length)].id);
    if(esp.length)out.push(wsel(esp).id);
    return out}
  function abrirDiario(pool,dia){var d=DIARIO[dia-1];if(!d)return null;pool=pool.filter(esJug);var por={};pool.forEach(function(c){(por[c.r]=por[c.r]||[]).push(c)});
    var out=[],g=d.min?Math.floor(rnd()*3):-1;
    for(var i=0;i<3;i++){var r=pick(d.pesos,i===g?d.min:null);var l=por[r];if(!l||!l.length){l=pool}out.push((r==='Ídolo'?wsel(l):l[Math.floor(rnd()*l.length)]).id)}
    return{coins:d.coins[0]+Math.floor(rnd()*(d.coins[1]-d.coins[0]+1)),ids:out}}
  // REGALOS: paquetes únicos por jugador (una clave g.<x>.<nombre>). Contenido: monedas + 1 carta de club + jug jugadores + his históricos (Mito o Leyenda) + 1 Fundador al final.
  // desde/hasta = días (AAAA-MM-DD, hora de Madrid) en los que se puede abrir. Cambiando estos números se ajusta el regalo sin tocar nada más.
  var REGALOS={navidad26:{nombre:'Paquete de Navidad',coins:1000,jug:[5,7],his:[2,3],desde:'2026-12-24',hasta:'2027-01-06',pesos:{Rotación:8,Titular:52,Estrella:28,Crack:10,Ídolo:2},min:'Crack'}};
  function esFun(c){return c.th==='fun'||/^fun-/.test(c.id)}
  function aleat(a,b){return a+Math.floor(rnd()*(b-a+1))}
  // tengo: {id:n} lo que ya tiene el jugador (el Fundador sale entre los que le faltan, si le faltan).
  function abrirRegalo(pool,nombre,tengo){var g=REGALOS[nombre];if(!g)return null;tengo=tengo||{};
    var club=pool.filter(function(c){return COMBO.indexOf(c.k)>=0}),jug=pool.filter(function(c){return !c.k||c.k==='jug'}),his=pool.filter(function(c){return c.k==='leg'}),fun=pool.filter(esFun);
    if(!club.length||!jug.length||!his.length||!fun.length)return null;
    var por={};jug.forEach(function(c){(por[c.r]=por[c.r]||[]).push(c)});
    var nj=aleat(g.jug[0],g.jug[1]),nh=aleat(g.his[0],g.his[1]),out=[],gi=Math.floor(rnd()*nj),i,l;
    out.push(club[Math.floor(rnd()*club.length)].id);
    for(i=0;i<nj;i++){var r=pick(g.pesos,i===gi?g.min:null);l=por[r];if(!l||!l.length)l=jug;out.push((r==='Ídolo'?wsel(l):l[Math.floor(rnd()*l.length)]).id)}
    var hh=his.slice();for(i=0;i<nh&&hh.length;i++){var h=wsel(hh);out.push(h.id);hh.splice(hh.indexOf(h),1)}
    var nuevos=fun.filter(function(c){return !tengo[c.id]});l=nuevos.length?nuevos:fun;out.push(l[Math.floor(rnd()*l.length)].id);
    return{coins:g.coins,ids:out}}
  // RULETA: cada entrada es una casilla de la rueda (mismo tamaño en pantalla) y peso = probabilidad relativa de caer en ella.
  // Tipos: nada · monedas(valor) · ticket(valor = nº de tickets) · cromo · sobre(valor = tipo de sobre) · boost(mult, equipo: '' = cualquiera, 'azar' = un equipo al azar al tirar, o el código de un equipo) · seguro.
  // El admin puede cambiar las casillas desde la app (se guardan en S.cro['ru.cfg']); esto es lo que hay si no ha tocado nada.
  var RULETA=[
    {k:'nada',peso:14},
    {k:'monedas',valor:25,peso:12},{k:'monedas',valor:50,peso:11},{k:'monedas',valor:100,peso:8},{k:'monedas',valor:250,peso:4},{k:'monedas',valor:500,peso:1.5},
    {k:'ticket',valor:2,peso:7},{k:'ticket',valor:3,peso:2},
    {k:'cromo',peso:9},
    {k:'sobre',valor:'basico',peso:6},{k:'sobre',valor:'elite',peso:1.5},
    {k:'boost',mult:2,equipo:'azar',peso:4},{k:'boost',mult:2,equipo:'',peso:3},{k:'boost',mult:5,equipo:'azar',peso:1.5},{k:'boost',mult:10,equipo:'azar',peso:.5},
    {k:'seguro',peso:4}];
  // Tipos de cromo que puede dar una casilla 'cromo' (valor): azar = un jugador con las probabilidades del sobre básico.
  var TIPOS_CROMO=['azar','Rotación','Titular','Estrella','Crack','Ídolo','mvp','mito','leyenda','oro','fundador','club'];
  var RULETA_PRECIO=75;   // lo que cuesta una tirada con monedas si el admin no ha puesto otro precio (≈ valor medio de una tirada con las casillas de por defecto)
  function precioOk(p){return p>=0&&p<=100000&&p%1===0}
  function casillaOk(q){if(!q||typeof q!=='object'||!(q.peso>=0)||q.peso>1000)return false;var v=q.valor;
    switch(q.k){case'nada':case'seguro':return true;case'cromo':return v===undefined||TIPOS_CROMO.indexOf(v)>=0;
      case'monedas':return v>=1&&v<=1000000&&v%1===0;case'ticket':return v>=1&&v<=99&&v%1===0;
      case'sobre':return !!SOBRES[v];case'boost':return q.mult>=2&&q.mult<=100&&q.mult%1===0&&/^[A-Za-z0-9]{0,8}$/.test(q.equipo||'');}return false}
  // casillas válidas (de 2 a 24 con algún peso > 0) o las de por defecto
  function casillas(cfg){if(Array.isArray(cfg)&&cfg.length>=2&&cfg.length<=24&&cfg.every(casillaOk)&&cfg.some(function(q){return q.peso>0}))return cfg;return RULETA}
  function premioOk(v,rar){var k=v[0],val=v[1],ids=v[2];if(!Array.isArray(ids)||!ids.every(function(i){return rar[i]}))return false;
    switch(k){case'nada':case'seguro':return ids.length===0&&val===0;case'monedas':return ids.length===0&&val>=1&&val<=1000000&&val%1===0;
      case'ticket':return ids.length===0&&val>=1&&val<=99&&val%1===0;case'cromo':return ids.length===1;
      case'sobre':return !!SOBRES[val]&&ids.length===SOBRES[val].n;
      case'boost':{var b=/^(\d+)\|([A-Za-z0-9]{0,8})$/.exec(val);return ids.length===0&&!!b&&+b[1]>=2&&+b[1]<=100}}return false}
  // Devuelve {i: casilla, k, valor, ids}. Los cromos salen con las probabilidades del sobre básico; el sobre, como al abrirlo en la tienda (pero gratis).
  // equipos: códigos de equipo entre los que elegir cuando el boost es «al azar».
  function cromosDeTipo(pool,t){switch(t){case'azar':return[];case'mvp':return pool.filter(function(c){return c.k==='mvp'});case'mito':return pool.filter(function(c){return c.k==='leg'&&c.m==='Mito'});
      case'leyenda':return pool.filter(function(c){return c.k==='leg'&&c.m!=='Mito'});case'oro':return pool.filter(function(c){return c.k==='esp'&&c.th==='oro'});
      case'fundador':return pool.filter(esFun);case'club':return pool.filter(function(c){return COMBO.indexOf(c.k)>=0});
      default:return pool.filter(function(c){return esJug(c)&&c.r===t&&(!c.k||c.k==='jug')})}}
  function abrirRuleta(pool,cas,equipos){cas=casillas(cas);var tot=0,i;cas.forEach(function(q){tot+=q.peso});var r=rnd()*tot,idx=0;for(i=0;i<cas.length;i++){r-=cas[i].peso;if(r<0){idx=i;break}}
    var q=cas[idx],ids=[],valor=q.valor===undefined?0:q.valor;
    if(q.k==='cromo'){var tp=q.valor||'azar',lst=cromosDeTipo(pool,tp);valor=0;
      if(lst.length)ids=[lst[Math.floor(rnd()*lst.length)].id];
      else{var jug=pool.filter(esJug),por={};jug.forEach(function(c){(por[c.r]=por[c.r]||[]).push(c)});var rr=pick(SOBRES.basico.pesos,null),l=por[rr];if(!l||!l.length)l=jug;ids=[(rr==='Ídolo'?wsel(l):l[Math.floor(rnd()*l.length)]).id]}}
    else if(q.k==='sobre')ids=abrirSobre(pool,q.valor);
    else if(q.k==='boost'){var eq=q.equipo||'';if(eq==='azar')eq=equipos&&equipos.length?equipos[Math.floor(rnd()*equipos.length)]:'';valor=q.mult+'|'+eq}
    return{i:idx,k:q.k,valor:valor,ids:ids}}
  function uid(){return Date.now().toString(36)+Math.floor(rnd()*46656).toString(36)}
  // cro: el objeto S.cro. pool: lista de cromos. nJug: nº de jugadores. Devuelve {inv[x]={id:n}, gasto[x], ventas[x], sobres[x]}.
  function derivar(cro,pool,nJug){var rar={},fun={};pool.forEach(function(c){rar[c.id]=c.r;if(esFun(c))fun[c.id]=1});
    var ev=[],ofe={};for(var k in (cro||{})){var p=k.split('.'),v=cro[k],x=+p[1];if(!(x>=0&&x<nJug)||!Array.isArray(v))continue;
      if(p[0]==='p'&&SOBRES[v[0]]&&Array.isArray(v[1])&&(v[1].length===SOBRES[v[0]].n||(v[1].length===5&&ANTIGUO[v[0]]))&&v[1].every(function(i){return rar[i]}))ev.push({t:'p',x:x,v:v,ts:+v[2]||0,k:k});
      else if(p[0]==='m'&&p[2]&&objetoOk(v[0])&&v[2]>=0&&v[2]<=1000000&&v[2]%1===0)ev.push({t:'m',x:x,v:v,ts:+v[1]||0,k:k});
      else if(p[0]==='fo'&&/^[a-z0-9-]{1,30}$/.test(p[2]||'')&&precioOk(v[1]))ev.push({t:'f',x:x,v:v,ts:+v[0]||0,k:k,n:p[2]});
      else if(p[0]==='s'&&rar[v[0]]&&v[1]>0&&v[1]%1===0)ev.push({t:'s',x:x,v:v,ts:+v[2]||0,k:k});
      else if(p[0]==='t'&&p[2]&&(v[0]==='dar'||v[0]==='cambio'||v[0]==='venta')&&v[1]>=0&&v[1]<nJug&&v[1]%1===0&&v[1]!==x&&rar[v[2]]&&(v[0]==='dar'||(v[0]==='cambio'?!!rar[v[3]]:v[3]>=0&&v[3]<=1000000&&v[3]%1===0)))ev.push({t:'t',x:x,v:v,ts:+v[4]||0,k:k,uid:p[2]});
      else if(p[0]==='u'&&p[2]&&(v[0]==='ok'||v[0]==='no'||v[0]==='x')&&v[2]>=0&&v[2]<nJug)ev.push({t:'u',x:x,v:v,ts:+v[1]||0,k:k,uid:p[2]});
      else if(p[0]==='g'&&REGALOS[p[2]]&&v[0]===REGALOS[p[2]].coins&&Array.isArray(v[1])&&v[1].length>=REGALOS[p[2]].jug[0]+REGALOS[p[2]].his[0]+2&&v[1].length<=REGALOS[p[2]].jug[1]+REGALOS[p[2]].his[1]+2&&v[1].every(function(i){return rar[i]})&&fun[v[1][v[1].length-1]])ev.push({t:'g',x:x,v:v,ts:+v[2]||0,k:k});
      else if(p[0]==='w'&&/^\d{4}-\d\d-\d\d$/.test(p[2])&&/^[0-9a-z]{1,12}$/.test(p[3]||'')&&premioOk(v,rar)&&(p[3].charAt(0)!=='c'||precioOk(v[4])))ev.push({t:'w',x:x,v:v,ts:+v[3]||0,k:k,n:p[3]});
      else if(p[0]==='d'&&/^\d{4}-\d\d-\d\d$/.test(p[2])&&DIARIO[v[0]-1]&&v[1]>=DIARIO[v[0]-1].coins[0]&&v[1]<=DIARIO[v[0]-1].coins[1]&&Array.isArray(v[2])&&v[2].length===3&&v[2].every(function(i){return rar[i]}))ev.push({t:'d',x:x,v:v,ts:+v[3]||0,k:k})}
    ev.sort(function(a,b){return a.ts-b.ts||(a.k<b.k?-1:1)});
    var inv=[],gasto=[],ventas=[],sobres=[],bonus=[],trato=[],tickets=[],items=[],fuentes=[];for(var i=0;i<nJug;i++){fuentes.push([]);tickets.push(0);items.push([]);inv.push({});gasto.push(0);ventas.push(0);sobres.push(0);bonus.push(0);trato.push(0)}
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
      if(e.t==='w'){if(e.n[0]==='c'&&e.n!=='0'){bonus[e.x]-=e.v[4]}else if(e.n!=='0'){if(tickets[e.x]<=0)return;tickets[e.x]--}
        if(e.v[0]==='monedas')bonus[e.x]+=e.v[1];else if(e.v[0]==='ticket')tickets[e.x]+=e.v[1];
        else if(e.v[0]==='boost'){var bb=e.v[1].split('|');items[e.x].push({id:e.k,k:'boost',m:+bb[0],eq:bb[1]})}else if(e.v[0]==='seguro')items[e.x].push({id:e.k,k:'seguro'});e.v[2].forEach(function(id){I[id]=(I[id]||0)+1});return}
      if(e.t==='m'){bonus[e.x]-=e.v[2];if(e.v[0]==='seguro')items[e.x].push({id:e.k,k:'seguro'});else items[e.x].push({id:e.k,k:'boost',m:+e.v[0].slice(5),eq:''});return}
      if(e.t==='f'){if(fuentes[e.x].indexOf(e.n)<0){fuentes[e.x].push(e.n);bonus[e.x]-=e.v[1]}return}
      if(e.t==='g'){bonus[e.x]+=e.v[0];e.v[1].forEach(function(id){I[id]=(I[id]||0)+1});return}
      if(e.t==='d'){bonus[e.x]+=e.v[1];e.v[2].forEach(function(id){I[id]=(I[id]||0)+1});return}
      if(e.t==='p'&&recOk(e.v[3])){var rw=e.v[3];if(rw[0]==='monedas')bonus[e.x]+=rw[1];else if(rw[0]==='ticket')tickets[e.x]+=rw[1];else if(rw[0]==='seguro')items[e.x].push({id:e.k+'#r',k:'seguro'});else items[e.x].push({id:e.k+'#r',k:'boost',m:rw[1],eq:''})}
      if(e.t==='p'){gasto[e.x]+=(e.v[1].length===5&&ANTIGUO[e.v[0]])?ANTIGUO[e.v[0]]:SOBRES[e.v[0]].precio;sobres[e.x]++;e.v[1].forEach(function(id){I[id]=(I[id]||0)+1})}
      else{var id=e.v[0],n=Math.min(e.v[1],(I[id]||0)-1);if(n<=0)return;I[id]-=n;ventas[e.x]+=n*VENTA[rar[id]]}});
    return{inv:inv,tickets:tickets,items:items,fuentes:fuentes,gasto:gasto,ventas:ventas,sobres:sobres,bonus:bonus,trato:trato,ofertas:ofe,neto:gasto.map(function(g,i){return g-ventas[i]})}}
  root.Cromos={RAREZAS:RAREZAS,SOBRES:SOBRES,DIARIO:DIARIO,abrirDiario:abrirDiario,REGALOS:REGALOS,RULETA:RULETA,REC:REC,premioPack:premioPack,recOk:recOk,TIENDA:TIENDA,FUENTE_PRECIO:FUENTE_PRECIO,objetoOk:objetoOk,claveCompra:function(x,u){return'm.'+x+'.'+u},casillas:casillas,TIPOS_CROMO:TIPOS_CROMO,RULETA_PRECIO:RULETA_PRECIO,precioOk:precioOk,casillaOk:casillaOk,abrirRuleta:abrirRuleta,claveRuleta:function(x,fecha,n){return'w.'+x+'.'+fecha+'.'+(n||'0')},abrirRegalo:abrirRegalo,claveRegalo:function(x,n){return'g.'+x+'.'+n},claveDiario:function(x,fecha){return'd.'+x+'.'+fecha},VENTA:VENTA,abrirSobre:abrirSobre,derivar:derivar,uid:uid,
    claveSobre:function(x,id){return'p.'+x+'.'+id},claveVenta:function(x,id){return's.'+x+'.'+id},claveOferta:function(x,id){return't.'+x+'.'+id},claveResp:function(z,id){return'u.'+z+'.'+id},
    repetidos:function(inv){var o=[];for(var id in inv)if(inv[id]>1)o.push([id,inv[id]-1]);return o}};
  if(typeof module!=='undefined')module.exports=root.Cromos;
})(typeof window!=='undefined'?window:globalThis);
