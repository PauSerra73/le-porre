/* Render de cromos. Datos: datos/cromos.json (id,n,eq,c,pos,d,r,t,f). Escudos: escudos/<c>.png */
(function(w){
  var CV='?v=20261223f1';  // sube este valor cuando cambies una foto, para que los móviles no usen la copia vieja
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
  // Tema de color del club para escudo/estadio/entrenador: mismo tono, fondo oscuro para que se lea el texto blanco.
  function hsl(hex){var h=String(hex||'#8899aa').replace('#','');if(h.length==3)h=h.replace(/./g,'$&$&');var r=parseInt(h.substr(0,2),16)/255,g=parseInt(h.substr(2,2),16)/255,b=parseInt(h.substr(4,2),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,H=0,S=0;
    if(d){S=d/(1-Math.abs(2*l-1));H=mx==r?((g-b)/d)%6:mx==g?(b-r)/d+2:(r-g)/d+4;H=Math.round(H*60);if(H<0)H+=360}return [H,Math.min(S,.85)*100,l*100]}
  function tema(col){var c=hsl(col),H=c[0],S=c[1];if(S<12)S=0;
    var f=function(l,s){return 'hsl('+H+','+Math.round(s==null?S:s)+'%,'+l+'%)'};
    return '--bg:linear-gradient(160deg,'+f(40)+','+f(29)+' 58%,'+f(14)+');--bd:'+f(70)+';--glow:hsla('+H+','+Math.round(S)+'%,72%,.42);--acc:'+f(86,Math.min(S,70))+';--tx:#fff'}
  // MVP del mes, especiales e ídolos: carta de jugador recortada sobre el color del tema. p.th = tema (mvp granate y negro, oro, rosa); p.m = texto de la barra.
  function especialJug(p,base){
    var foto=p.f?'<img src="'+base+esc_(p.f)+CV+'" alt="" decoding="async">':SIL;  // MVP: jugador recortado; el resto: foto a sangre
    return '<div class="cromo r-'+esc_(p.th||'mvp')+' k-'+p.k+'" data-id="'+esc_(p.id)+'"><div class="ci">'
      +'<div class="ph'+(p.th==='fun'?' full':'')+'">'+foto+'</div>'
      +(p.d?'<div class="dor">'+esc_(p.d)+'</div>':'')
      +'<img class="esc" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="'+esc_(p.eq)+'">'
      +'<div class="bar"><div class="nom">'+esc_(p.n)+'</div><div class="sub"><b>'+esc_(p.m||'Especial')+'</b></div></div>'
      +'</div></div>'}
  function especial(p,base,rc){
    var ent=p.k==='ent',esc=p.k==='esc';
    if(ent)return '<div class="cromo '+rc+' k-ent" style="'+tema(p.col)+'" data-id="'+esc_(p.id)+'"><div class="ci">'
      +'<div class="ph">'+(p.f?'<img src="'+base+esc_(p.f)+CV+'" alt="" decoding="async">':SIL)+'</div>'
      +'<img class="esc" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="'+esc_(p.eq)+'">'
      +'<div class="bar"><div class="nom">'+esc_(p.n)+'</div><div class="sub"><b>Entrenador</b></div></div>'
      +'</div></div>';
    var art=esc?'<img class="big" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="">':p.f?'<img class="draw" src="'+base+esc_(p.f)+CV+'" alt="" decoding="async">':estadio(p.col||'#8899aa');
    return '<div class="cromo '+rc+' k-'+p.k+'" style="'+tema(p.col)+'" data-id="'+esc_(p.id)+'"><div class="ci">'
      +'<div class="ph art">'+art+'</div>'
      +(p.y?'<div class="dor yr">'+esc_(p.y)+'</div>':'')
      +(esc?'':'<img class="esc" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="'+esc_(p.eq)+'">')
      +'<div class="bar"><div class="nom">'+esc_(p.n)+'</div><div class="sub"><b>'+(esc?'Escudo':'Estadio')+'</b>'+(esc?'':' · '+esc_(p.ciu||p.eq))+'</div></div>'
      +'</div></div>'}
  var esc_=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  // Reverso de la carta: ficha con los datos. Mismo color y marco que el frente (misma clase de rareza/tema).
  var POSF={POR:'Portero',DEF:'Defensa',MED:'Centrocampista',DEL:'Delantero'};
  var fmtV=function(v){return v==null?'—':v>=1?String(v).replace('.',',')+' M€':Math.round(v*1000)+' mil €'};
  w.cromoBack=function(p,base){
    base=base||'';
    var rc='r-'+p.r.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),th=p.th?' r-'+p.th:'',st='',rows,k=p.k||'jug',hoy=new Date().getFullYear();
    if(p.col&&(k==='esc'||k==='est'||k==='ent'))st=' style="'+tema(p.col)+'"';
    if(k==='esc')rows=[['Fundado',p.y],['Club',p.eq]];
    else if(k==='est')rows=[['Inaugurado',p.y],['Ciudad',p.ciu],['Club',p.eq]];
    else if(k==='ent')rows=[['Club',p.eq]];
    else rows=[['Nacimiento (edad)',p.b?p.b+' ('+(hoy-p.b)+' años)':null],['País',p.pa],['Posición',p.pe||POSF[p.pos]||p.pos],['Cantera',p.can],['Valor de mercado',p.v!=null?fmtV(p.v):null]];
    var sub=k==='esc'?'Escudo':k==='est'?'Estadio':k==='ent'?'Entrenador':(p.m||p.r);
    return '<div class="cromo rv '+rc+th+(k==='jug'?'':' k-'+k)+'"'+st+'><div class="ci">'
      +'<img class="esc" src="'+base+'escudos/'+esc_(p.c)+'.png" alt="">'
      +'<div class="rvh"><div class="nom">'+esc_(p.n)+'</div><div class="sub"><b>'+esc_(sub)+'</b></div></div>'
      +'<dl class="rvl">'+rows.map(function(r){return '<div><dt>'+r[0]+'</dt><dd>'+(r[1]==null||r[1]===''?'—':esc_(r[1]))+'</dd></div>'}).join('')+'</dl>'
      +'</div></div>'};
  w.cromoHTML=function(p,base,lazy){
    base=base||'';
    if(p.k==='mvp'||p.k==='esp'||p.k==='ido'||p.k==='leg')return especialJug(p,base);
    if(p.k==='esc'||p.k==='est'||p.k==='ent')return especial(p,base,'r-'+p.r.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
    var rc='r-'+p.r.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    var foto=p.f?'<img src="'+base+esc(p.f)+CV+'" alt="" decoding="async"'+(lazy?' loading="lazy"':'')+'>':SIL;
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
