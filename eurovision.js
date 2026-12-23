/* Le Porré · EUROVISIÓN. Módulo puro (sin DOM): funciona en el navegador y en Node (tests-eurovision.js).
   Reparte los puntos de la "gala" de fin de temporada comparando la tabla REAL con la tabla personal de cada jugador (la que sale de sus porras).
   Se recorre la tabla real de abajo arriba (del 20.º al 1.º). Para cada equipo y cada jugador:
     · 80 puntos si clavó la posición · 50 si falló por un puesto · 20 si lo dejó en la misma zona (descenso, Champions o resto de Europa).
     · +20 extra SIEMPRE para quien más se acercó (puntúe o no): menos puestos de diferencia, luego menos puntos de diferencia en la tabla, luego menos diferencia de goles y por último menos diferencia de goles a favor. Si sigue habiendo empate, todos los empatados lo cobran.
   Zonas: 1.º-5.º Champions · 6.º-8.º resto de Europa (Europa League y Conference) · 3 últimos, descenso.
   Los valores 80/50/20/+20 se pueden cambiar pasando cfg={clavado,cerca,zona,plus}.
   Entrada: real = [{c,pts,gd,gf}] en orden de tabla real; pers = por jugador, [{c,pts}] en orden de su tabla; base = puntos de partida de cada jugador (los de la porra).
   Salida: {steps:[{c,n,rpts,q:[puesto de cada jugador],pts:[…],tier:[…],bonus:[bool…],tot:[total acumulado tras el equipo]}], total:[…], ev:[puntos solo de la gala]} */
(function(root){
  var PTS={clavado:80,cerca:50,zona:20,plus:20};
  function grupo(n,len){return n<5?'ucl':n<8?'eur':n>=len-3?'rel':''}
  function menor(a,b){for(var i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]<b[i]}return false}
  function igual(a,b){return !!b&&a.join()===b.join()}
  function gala(real,pers,base,cfg){
    var C={};for(var q0 in PTS)C[q0]=cfg&&cfg[q0]>=0?+cfg[q0]:PTS[q0];
    var nP=pers.length,len=real.length,pr={},pp=[],steps=[],tot=base.slice(),ev=[];
    real.forEach(function(o,n){pr[o.c]={n:n,pts:o.pts,gd:o.gd,gf:o.gf}});
    pers.forEach(function(rows){var m={};rows.forEach(function(o,n){m[o.c]={n:n,pts:o.pts,gd:o.gd,gf:o.gf}});pp.push(m)});
    for(var x=0;x<nP;x++)ev.push(0);
    for(var n=len-1;n>=0;n--){var c=real[n].c,r=pr[c],q=[],pts=[],tier=[],key=[],best=null,bonus=[];
      for(var x=0;x<nP;x++){var o=pp[x][c],d=Math.abs(o.n-r.n),dp=Math.abs(o.pts-r.pts),k=[d,dp,Math.abs((o.gd||0)-(r.gd||0)),Math.abs((o.gf||0)-(r.gf||0))],g=grupo(o.n,len),p=0,t='';
        if(d===0){p=C.clavado;t='clavado'}else if(d===1){p=C.cerca;t='cerca'}else if(g&&g===grupo(r.n,len)){p=C.zona;t='zona'}
        q.push(o.n+1);pts.push(p);tier.push(t);key.push(k);if(!best||menor(k,best))best=k}
      for(var x=0;x<nP;x++){var b=igual(key[x],best);bonus.push(b);if(b)pts[x]+=C.plus;tot[x]+=pts[x];ev[x]+=pts[x]}
      steps.push({c:c,n:n+1,rpts:r.pts,q:q,pts:pts,tier:tier,bonus:bonus,tot:tot.slice()})}
    return{steps:steps,total:tot,ev:ev}}
  root.Eurovision={PTS:PTS,grupo:grupo,gala:gala}
  if(typeof module!=='undefined')module.exports=root.Eurovision
})(typeof window!=='undefined'?window:this);
