/* Le Porré · LOGROS. Módulo puro (sin DOM): funciona en el navegador y en Node (tests-logros.js).
   Nada se guarda: los logros se CALCULAN siempre a partir de los datos de la porra, las apuestas y los cromos, así nunca se descuadran entre móviles.
   Cada logro tiene hasta 3 niveles (bronce, plata, oro) según una métrica. Si solo hay un umbral, es un logro de un solo nivel.
   Entrada (ctx):
     nP         nº de jugadores
     partidos   [{pts:[puntos de cada jugador en ese partido]}] en orden cronológico, solo partidos con resultado
     jornadas   [{done, pts:[…], ex:[…], mvp:[x…], lvp:[x…]}] en orden (done = jornada completa; mvp/lvp solo si done)
     bets       [{x, t:'r'|'e', q, st:'win'|'lose'|'pend', stake, pay}]
     C          resultado de Cromos.derivar (inv, sobres, ventas, ofertas…)
     pool       cromos [{id, c, k, r, h}]
     cro        S.cro tal cual (para el sobre diario del día 7)
   Salida: Logros.calcular(ctx) → [ por jugador: {m:{métrica:valor}, l:[{id, nivel, valor, sig}] } ] */
(function(root){
  // Un logro por club: consigue su escudo, su estadio, su entrenador y a su capitán (4 cromos). [código del club, mote, nombre]
  var CLUBES=[['ala','Babazorro','Alavés'],['ath','León','Athletic'],['atm','Colchonero','Atlético'],['bar','Culer','Barcelona'],['bet','Bético','Betis'],['cel','Celeste','Celta'],['dep','Blanquiazul','Deportivo'],['elc','Franjiverde','Elche'],['esp','Perico','Espanyol'],['get','Azulón','Getafe'],['lev','Granota','Levante'],['mga','Boquerón','Málaga'],['osa','Rojillo','Osasuna'],['rac','Racinguista','Racing'],['ray','Franjirrojo','Rayo'],['rma','Merengue','Real Madrid'],['rso','Txuri-urdin','Real Sociedad'],['sev','Sevillista','Sevilla'],['val','Che','Valencia'],['vil','Groguet','Villarreal']];
  var LISTA=[
    // ---- Porra
    {id:'exactos',g:'porra',n:'Francotirador',d:'Marcadores exactos acertados',m:'exactos',t:[1,10,30]},
    {id:'puntos',g:'porra',n:'Máquina de puntos',d:'Puntos totales en la porra',m:'puntos',t:[100,300,600]},
    {id:'trio',g:'porra',n:'Trío de ases',d:'Exactos en una misma jornada',m:'exJor',t:[2,3,4]},
    {id:'racha',g:'porra',n:'En racha',d:'Partidos seguidos puntuando',m:'racha',t:[5,10,20]},
    {id:'pleno',g:'porra',n:'Pleno de signos',d:'Jornadas puntuando en todos los partidos',m:'pleno',t:[1,3,6]},
    {id:'mvp',g:'porra',n:'MVP',d:'Veces MVP de la jornada',m:'mvp',t:[1,3,6]},
    {id:'mvp2',g:'porra',n:'Doblete',d:'MVP en jornadas seguidas',m:'mvpRacha',t:[2,3]},
    {id:'lider',g:'porra',n:'Líder',d:'Jornadas terminadas como líder en solitario',m:'lider',t:[1,3,8]},
    {id:'lvp',g:'porra',n:'Farolillo rojo',d:'Veces último de la jornada (un honor discutible)',m:'lvp',t:[1]},
    // ---- Cromos
    {id:'sobres',g:'cromos',n:'Abre sobres',d:'Sobres de pago abiertos',m:'sobres',t:[1,20,75]},
    {id:'album',g:'cromos',n:'Coleccionista',d:'Cromos distintos en el álbum',m:'distintos',t:[100,300,550]},
    {id:'equipo',g:'cromos',n:'Equipo completo',d:'Clubes con todos los jugadores',m:'equipos',t:[1,3,8]},
    {id:'idolo',g:'cromos',n:'Un ídolo',d:'Jugadores Ídolo conseguidos',m:'idolos',t:[1,5,10]},
    {id:'especial',g:'cromos',n:'Edición especial',d:'Cartas especiales y MVP conseguidas',m:'especiales',t:[1,8,20]},
    {id:'mito',g:'cromos',n:'Mito viviente',d:'Mitos conseguidos',m:'mitos',t:[1,10,25]},
    {id:'leyenda',g:'cromos',n:'Leyenda',d:'Leyendas conseguidas',m:'leyendas',t:[1,8,20]},
    {id:'bdo',g:'cromos',n:'Balón de Oro',d:'Balones de Oro conseguidos',m:'bdo',t:[1,3,6]},
    {id:'secreto',g:'cromos',n:'Lo has encontrado',d:'Cromos secretos conseguidos',m:'secretos',t:[1,5,10]},
    {id:'trato',g:'cromos',n:'Tratante',d:'Tratos aceptados con otros jugadores',m:'tratos',t:[1,5,15]},
    {id:'ventas',g:'cromos',n:'Vendedor',d:'Monedas ganadas vendiendo repetidos',m:'ventas',t:[500,3000,8000]},
    {id:'dia7',g:'cromos',n:'Siete de siete',d:'Veces que has llegado al día 7 de racha del sobre diario',m:'dia7',t:[1,4]},
    // ---- Apuestas
    {id:'apostador',g:'apuestas',n:'Apostador',d:'Apuestas resueltas',m:'apuestas',t:[1,15,50]},
    {id:'ganadas',g:'apuestas',n:'Buen ojo',d:'Apuestas ganadas',m:'ganadas',t:[1,8,25]},
    {id:'exacta',g:'apuestas',n:'Marcador clavado',d:'Apuestas ganadas al marcador exacto',m:'exactas',t:[1,3]},
    {id:'cuota',g:'apuestas',n:'Sorpresa',d:'Apuestas ganadas con cuota de 4,00 o más',m:'cuotaAlta',t:[1,3]},
    {id:'tiburon',g:'apuestas',n:'Tiburón',d:'Beneficio total en apuestas (monedas)',m:'beneficio',t:[300,1500,6000]},
    {id:'salvavidas',g:'apuestas',n:'Salvavidas',d:'Apuestas perdidas que un cupón seguro te ha devuelto',m:'salvadas',t:[1,3,8]},
    {id:'tipster',g:'apuestas',n:'Tipster',d:'Monedas extra ganadas en apuestas gracias a los boosts',m:'extraBoost',t:[200,1000,4000]},
    {id:'aldiez',g:'apuestas',n:'Todo al diez',d:'Apuestas ganadas con un Boost x10',m:'boost10',t:[1,3]},
    {id:'cliente',g:'apuestas',n:'Cliente de la tienda',d:'Objetos comprados en la tienda de Apuestas',m:'compras',t:[1,5,15]},
    {id:'s-kirk',g:'secretos',sec:1,n:'Kirkified',d:'Has conseguido la carta de Charlie Kirk',m:'s-kirk',card:'esp-charlie-kirk',t:[1]},
    {id:'s-xavi',g:'secretos',sec:1,n:'Maybe its my person',d:'Has conseguido a Xavi mirando a cámara',m:'s-xavi',card:'esp-xavi-camara',t:[1]},
    {id:'s-vini',g:'secretos',sec:1,n:'Eu farei x20',d:'Has conseguido a Vinícius con el balón de playa',m:'s-vini',card:'esp-vinicius',t:[1]},
    {id:'s-ranks',g:'secretos',sec:1,n:'Noelia quiere chatear contigo',d:'Has conseguido la carta de Ranks',m:'s-ranks',card:'esp-ranks',t:[1]},
    {id:'s-cono',g:'secretos',sec:1,n:'Carta I-cono',d:'Has conseguido la carta de Arbeloa',m:'s-cono',card:'esp-arbeloa-cono',t:[1]},
    {id:'s-verif',g:'secretos',sec:1,n:'Verificado',d:'Has conseguido la carta de David Raya',m:'s-verif',card:'esp-david-raya',t:[1]}
  ].concat(CLUBES.map(function(c){return{id:'club-'+c[0],g:'clubes',n:c[1],d:'Escudo, estadio, entrenador y capitán del '+c[2],m:'club-'+c[0],t:[4]}}));
  var NIV=['','Bronce','Plata','Oro'];
  function nivelDe(def,v){var n=0;def.t.forEach(function(u){if(v>=u)n++});
    // un logro de 1 o 2 umbrales cuenta el último como "oro" visualmente (se muestra con el mismo nº de niveles que umbrales)
    return n}
  function calcular(ctx){var nP=ctx.nP,out=[],C=ctx.C,pool=ctx.pool||[];
    // clubes: jugadores "normales" de cada club (sin especiales ni cartas de club)
    var porClub={};pool.forEach(function(c){if(c.k&&c.k!=='jug')return;(porClub[c.c]=porClub[c.c]||[]).push(c.id)});
    // piezas de cada club: escudo, estadio, entrenador y capitán
    var piezas={};pool.forEach(function(c){if(c.k==='esc'||c.k==='est'||c.k==='ent'||(c.t&&c.t.indexOf('Capitán')>=0&&(!c.k||c.k==='jug')))(piezas[c.c]=piezas[c.c]||[]).push(c.id)});
    var rarOf={},kOf={},hOf={},mOf={},oroOf={};pool.forEach(function(c){rarOf[c.id]=c.r;kOf[c.id]=c.k||'jug';hOf[c.id]=!!c.h;mOf[c.id]=c.m;oroOf[c.id]=c.th==='oro'});
    for(var x=0;x<nP;x++){var m={exactos:0,puntos:0,exJor:0,racha:0,pleno:0,mvp:0,mvpRacha:0,lider:0,lvp:0,
        sobres:0,distintos:0,equipos:0,idolos:0,especiales:0,mitos:0,leyendas:0,bdo:0,secretos:0,tratos:0,ventas:0,dia7:0,apuestas:0,ganadas:0,exactas:0,cuotaAlta:0,beneficio:0,salvadas:0,extraBoost:0,boost10:0,compras:0};
      // porra
      var rc=0;(ctx.partidos||[]).forEach(function(p){var v=p.pts[x];m.puntos+=v;if(v===5)m.exactos++;if(v>0){rc++;if(rc>m.racha)m.racha=rc}else rc=0});
      var cum=[];for(var i=0;i<nP;i++)cum.push(0);var mr=0;
      (ctx.jornadas||[]).forEach(function(jr){m.exJor=Math.max(m.exJor,jr.ex[x]);
        for(var i=0;i<nP;i++)cum[i]+=jr.pts[i];
        if(jr.done){if(jr.pleno&&jr.pleno[x])m.pleno++;
          if(jr.mvp.indexOf(x)>=0){m.mvp++;mr++;if(mr>m.mvpRacha)m.mvpRacha=mr}else mr=0;
          if(jr.lvp.indexOf(x)>=0)m.lvp++;
          var top=Math.max.apply(null,cum),n=cum.filter(function(v){return v===top}).length;if(cum[x]===top&&n===1&&top>0)m.lider++}});
      // cromos
      var inv=C.inv[x]||{},ids=Object.keys(inv).filter(function(id){return inv[id]>0});
      m.sobres=C.sobres[x]||0;m.distintos=ids.filter(function(id){return !hOf[id]||true}).length;
      for(var c in porClub){var l=porClub[c];if(l.length&&l.every(function(id){return inv[id]>0}))m.equipos++}
      ids.forEach(function(id){var k=kOf[id];if(rarOf[id]==='Ídolo'&&(k==='jug'||k==='ido'))m.idolos++;if(k==='mvp'||k==='esp')m.especiales++;if(k==='leg'){if(mOf[id]==='Mito')m.mitos++;else m.leyendas++}if(k==='esp'&&oroOf[id])m.bdo++;if(hOf[id])m.secretos++});
      for(var u in (C.ofertas||{})){var o=C.ofertas[u];if(o.estado==='aceptada'&&(o.from===x||o.to===x))m.tratos++}
      m.ventas=C.ventas[x]||0;
      for(var k in (ctx.cro||{})){var p=k.split('.');if(p[0]==='d'&&+p[1]===x&&Array.isArray(ctx.cro[k])&&ctx.cro[k][0]===7)m.dia7++}
      // apuestas
      (ctx.bets||[]).forEach(function(b){if(b.x!==x||b.st==='pend')return;m.apuestas++;m.beneficio+=b.pay-b.stake;
        if(b.st==='ref')m.salvadas++;if(b.st==='win'&&b.bm>1){m.extraBoost+=b.pay-Math.floor(b.stake*b.q);if(b.bm>=10)m.boost10++}
        if(b.st==='win'){m.ganadas++;if(b.t==='e')m.exactas++;if(b.t==='r'&&b.q>=4)m.cuotaAlta++}});
      for(var k2 in (ctx.cro||{})){var p2=k2.split('.');if(p2[0]==='m'&&+p2[1]===x&&Array.isArray(ctx.cro[k2]))m.compras++}
      LISTA.forEach(function(d){if(d.card)m[d.m]=inv[d.card]>0?1:0});
      CLUBES.forEach(function(c){var inv2=inv;m['club-'+c[0]]=(piezas[c[0]]||[]).filter(function(id){return inv2[id]>0}).length});
      var lg=LISTA.map(function(d){var v=m[d.m],n=nivelDe(d,v);return{id:d.id,nivel:n,valor:v,sig:n<d.t.length?d.t[n]:null}});
      out.push({m:m,l:lg})}
    return out}
  // Monedas por logro: cada nivel conseguido da monedas una sola vez (se calcula, no se guarda: siempre cuadra entre móviles).
  //  1 nivel: 100 · 2 niveles: 75 y 150 · 3 niveles: 50 (bronce), 100 (plata), 200 (oro). Los de club (4 cromos) también cuentan.
  function premios(d){var n=d.t.length;return n===1?[100]:n===2?[75,150]:[50,100,200].concat(d.t.slice(3).map(function(){return 300}))}
  function monedas(R){var t=0;LISTA.forEach(function(d,i){var o=R.l[i];if(!o)return;var p=premios(d);for(var k=0;k<o.nivel;k++)t+=p[k]||0});return t}
  root.Logros={LISTA:LISTA,CLUBES:CLUBES,NIV:NIV,calcular:calcular,premios:premios,monedas:monedas}
  if(typeof module!=='undefined')module.exports=root.Logros
})(typeof window!=='undefined'?window:this);
