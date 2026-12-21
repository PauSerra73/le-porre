/* Render de cromos. Datos: datos/cromos.json (id,n,eq,c,pos,d,r,t,f). Escudos: escudos/<c>.png */
(function(w){
  var SIL='<svg viewBox="0 0 100 130" fill="currentColor"><circle cx="50" cy="34" r="22"/><path d="M8 130c0-30 18-50 42-50s42 20 42 50z"/></svg>';
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  w.cromoHTML=function(p,base){
    base=base||'';
    var rc='r-'+p.r.toLowerCase();
    var foto=p.f?'<img src="'+base+esc(p.f)+'" alt="" decoding="async">':SIL;
    var tags=p.t.length?'<div class="tags">'+p.t.map(function(t){return'<span class="tag">'+esc(t)+'</span>'}).join('')+'</div>':'';
    return '<div class="cromo '+rc+'" data-id="'+esc(p.id)+'"><div class="ci">'
      +'<div class="ph">'+foto+'</div>'
      +(p.d?'<div class="dor">'+esc(p.d)+'</div>':'')
      +'<div class="pos">'+esc(p.pos)+'</div>'
      +'<img class="esc" src="'+base+'escudos/'+esc(p.c)+'.png" alt="'+esc(p.eq)+'">'
      +tags
      +'<div class="bar"><div class="nom">'+esc(p.n)+'</div><div class="sub"><b>'+esc(p.r)+'</b> · '+esc(p.eq)+'</div></div>'
      +'</div></div>';
  };
})(window);
