/* Render de cromos. Datos: datos/cromos.json (id,n,eq,c,pos,d,r,t,f). Escudos: escudos/<c>.png */
(function(w){
  // Etiquetas del lateral: Fichajazo manda sobre Promesa y Veterano, que mandan sobre Canterano; Canterano solo sale si no hay ninguna de las dos. Goleador sigue congelado (irá en una colección aparte).
  var SHOW=['Promesa','Veterano'];
  // Fichajazo (fichaje del último mercado de verano) va por encima de Promesa y Veterano: si lo tiene, sale solo.
  var POS={POR:'Portero',DEF:'Defensa',MED:'Medio',DEL:'Delantero'};
  var SIL='<svg viewBox="0 0 100 130" fill="currentColor"><circle cx="50" cy="34" r="22"/><path d="M8 130c0-30 18-50 42-50s42 20 42 50z"/></svg>';
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  // Estadio dibujado (no hay fotos libres): cuenco con gradas en el color del club, césped y focos.
  function estadio(col){return '<svg viewBox="0 0 200 130" aria-hidden="true"><ellipse cx="100" cy="92" rx="92" ry="30" fill="rgba(0,0,0,.25)"/><ellipse cx="100" cy="76" rx="88" ry="42" fill="'+col+'"/><ellipse cx="100" cy="76" rx="88" ry="42" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>'
    +'<ellipse cx="100" cy="78" rx="72" ry="32" fill="rgba(0,0,0,.28)"/><ellipse cx="100" cy="80" rx="62" ry="25" fill="#2f9a4d"/><ellipse cx="100" cy="80" rx="62" ry="25" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1.4"/>'
    +'<line x1="100" y1="55" x2="100" y2="105" stroke="rgba(255,255,255,.7)" stroke-width="1.2"/><ellipse cx="100" cy="80" rx="11" ry="6" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1.2"/>'
    +[22,178].map(function(x){return '<line x1="'+x+'" y1="46" x2="'+x+'" y2="14" stroke="#e8edf2" stroke-width="3"/><rect x="'+(x-10)+'" y="6" width="20" height="9" rx="2" fill="#fff6b0" stroke="#e8edf2" stroke-width="1.5"/>'}).join('')+'</svg>'}
  function especial(p,base,rc){
    var ent=p.k==='ent',esc=p.k==='esc';
    if(ent)return '<div class="cromo '+rc+' k-ent" data-id="'+esc_(p.id)+'"><div class="ci">'
      +'<div class="ph">'+(p.f?'<img src="'+base+esc_(p.f)+'" alt="" decoding="async">':SIL)+'</div>'
      +'<img class="esc" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="'+esc_(p.eq)+'">'
      +'<div class="bar"><div class="nom">'+esc_(p.n)+'</div><div class="sub"><b>Entrenador</b></div></div>'
      +'</div></div>';
    var art=esc?'<img class="big" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="">':p.f?'<img class="draw" src="'+base+esc_(p.f)+'" alt="" decoding="async">':estadio(p.col||'#8899aa');
    return '<div class="cromo '+rc+' k-'+p.k+'" data-id="'+esc_(p.id)+'"><div class="ci">'
      +'<div class="ph art">'+art+'</div>'
      +(p.y?'<div class="dor yr">'+esc_(p.y)+'</div>':'')
      +(esc?'':'<img class="esc" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="'+esc_(p.eq)+'">')
      +'<div class="bar"><div class="nom">'+esc_(p.n)+'</div><div class="sub"><b>'+(esc?'Escudo':'Estadio')+'</b>'+(esc?'':' · '+esc_(p.ciu||p.eq))+'</div></div>'
      +'</div></div>'}
  var esc_=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  w.cromoHTML=function(p,base,lazy){
    base=base||'';
    if(p.k==='esc'||p.k==='est'||p.k==='ent')return especial(p,base,'r-'+p.r.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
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
