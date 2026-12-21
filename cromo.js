/* Render de cromos. Datos: datos/cromos.json (id,n,eq,c,pos,d,r,t,f). Escudos: escudos/<c>.png */
(function(w){
  // Etiquetas del lateral: Fichajazo manda sobre Promesa y Veterano, que mandan sobre Canterano; Canterano solo sale si no hay ninguna de las dos. Goleador sigue congelado (irá en una colección aparte).
  var SHOW=['Promesa','Veterano'];
  // Fichajazo (fichaje del último mercado de verano) va por encima de Promesa y Veterano: si lo tiene, sale solo.
  var POS={POR:'Portero',DEF:'Defensa',MED:'Medio',DEL:'Delantero'};
  var SIL='<svg viewBox="0 0 100 130" fill="currentColor"><circle cx="50" cy="34" r="22"/><path d="M8 130c0-30 18-50 42-50s42 20 42 50z"/></svg>';
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  w.cromoHTML=function(p,base,lazy){
    base=base||'';
    var rc='r-'+p.r.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    var foto=p.f?'<img src="'+base+esc(p.f)+'" alt="" decoding="async"'+(lazy?' loading="lazy"':'')+'>':SIL;
    var cap=p.t.indexOf('Capitán')>=0;
    var rest=p.t.filter(function(t){return SHOW.indexOf(t)>=0});
    if(p.t.indexOf('Fichajazo')>=0)rest=['Fichajazo'];
    else if(!rest.length&&p.t.indexOf('Canterano')>=0)rest=['Canterano'];
    var tags=rest.length?'<div class="tags">'+rest.map(function(t){return'<span class="tag">'+esc(t)+'</span>'}).join('')+'</div>':'';
    var band=cap?'<div class="cap" title="Capitán"><span>C</span></div>':'';
    return '<div class="cromo '+rc+'" data-id="'+esc(p.id)+'"><div class="ci">'
      +'<div class="ph">'+foto+'</div>'
      +(p.d?'<div class="dor">'+esc(p.d)+'</div>':'')
      +band
      +'<img class="esc" src="'+base+'escudos/'+esc(p.c)+'.png" alt="'+esc(p.eq)+'">'
      +tags
      +'<div class="bar"><div class="nom">'+esc(p.n)+'</div><div class="sub"><b>'+esc(p.r)+'</b> · '+esc(POS[p.pos]||p.pos)+'</div></div>'
      +'</div></div>';
  };
})(window);
