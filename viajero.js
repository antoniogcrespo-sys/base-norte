// Ficha, cámara y rastro del viajero. Nunca se guardan en la simulación.
window.Viajero=(()=>{
  const PX=Pasajeros,P=Aeropuerto,D=DATOS,$=id=>document.getElementById(id);
  let sel=null,camara=false,lento=false,ruta=false,pausa=false,globos=true,ultima=0;
  let reloj=-1, anterior=null,inicio=null;
  try{globos=localStorage.getItem('bn-globos')!=='0'}catch{}
  const etiqueta=k=>P.TIPOS[k]?.nombre||({embarque:'Embarque',salida:'Salida'})[k]||'Terminal';
  const actividad=(p,m)=>{
    const lugar=m?etiqueta(m.tipo):'la terminal', en=p.e==='and'&&Plano.foco(p.id)?.en;
    if(en)return ({'escalera+':'Subiendo por la escalera','escalera-':'Bajando por la escalera','ascensor+':'Subiendo en el ascensor','ascensor-':'Bajando en el ascensor'})[en]||'De camino al otro edificio';
    return ({and:'En camino · '+lugar,col:'En cola · '+lugar,srv:'En '+lugar,esp:'En la puerta de embarque',
      bor:'Embarcando',baj:'Desembarcando',reune:'Reuniendo al grupo',per:'Buscando indicaciones'})[p.e]||'En tránsito';
  };
  const boton=(U,a,t,si)=>U.btn(a,'',t,'',si==null?'':'aria-pressed="'+si+'"');
  function panel(U){
    const ensayo=U.rotulo==null&&U.demo||U.s()&&U.s().ron&&!U.s().ron.vivo&&(U.s().ron.ensayo??Semana.anima());
    return `<section class="viajeros25">
      <div class="p25cab"><b>Pasajeros</b>${boton(U,'globos25','Pensamientos',globos)}</div>
      <div class="p25acciones">${boton(U,'elegir25',sel?'Otro viajero':'Ver de cerca') + boton(U,'lento25','Cámara lenta',lento)}
      ${ensayo?boton(U,'pausa25',pausa?'Continuar':'Pausar ensayo',pausa):''}</div>
      <div id="persona25"></div></section><div id="perdidos25"></div>`;
  }
  // Quien no encuentra el camino: qué le falta y cómo se arregla. Se calcula sobre lo que se ve y se arregla en la partida
  let causa=null,revCausa='',tPerdidos=-Infinity;
  const arreglo=(U,q)=>q.pon?U.btn('ponascensor25',[q.pon.x,q.pon.y,q.pon.n].join('|'),'Poner un ascensor por '+U.eur(q.pon.coste),'pri',U.s().caja<q.pon.coste?'disabled':'')
    :q.ver?U.btn('verobj',q.ver,'Verlo en el plano','pri'):q.terreno?U.btn('pest','terreno','Conectar el edificio','pri'):q.tipo?U.btn('necesito',q.tipo,'Elegir dónde ponerlo','pri'):'';
  function ayuda(U,s,p){
    const k=[p.id,p.f,p.x,p.y,p.n,s.apt.rev].join();
    if(k!==revCausa){revCausa=k;causa=P.porque(s,p)}
    return `<div class="fallos"><p>${U.esc(causa.texto)}</p>${causa.nota?'<p class="gris">'+causa.nota+'</p>':''}<div class="acc">${arreglo(U,causa)}</div>${causa.ya?'':'<p class="gris">En cuanto haya camino, seguirá sin que hagas nada más.</p>'}</div>`;
  }
  function perdidos(U,s,t){
    const el=$('perdidos25');if(!el||t-tPerdidos<900&&el.dataset.html!=null)return;tPerdidos=t;
    const L=s.apt.gente.some(p=>p.e==='per')?P.perdidos(s).slice(0,3):[];
    const h=L.length?`<div class="fallos"><h3>${L.reduce((n,q)=>n+q.n,0)===1?'Una persona no encuentra':L.reduce((n,q)=>n+q.n,0)+' personas no encuentran'} el camino</h3>${L.map(q=>`<p>${L.length>1?'<strong>'+q.n+(q.n===1?' persona':' personas')+'.</strong> ':''}${U.esc(q.texto)}${q.nota?' '+q.nota:''}</p><div class="acc">${arreglo(U,q)}${U.btn('cambiar25',q.ids[0],'Ver quién es','')}</div>`).join('')}</div>`:'';
    if(el.dataset.html!==h){el.dataset.html=h;el.innerHTML=h}
  }
  function cerrar(restaurar=false){
    if(restaurar&&inicio)Plano.restaurar(inicio);
    sel=null;inicio=null;camara=false;ruta=false;ultima=-Infinity;
  }
  function reiniciar(){cerrar();lento=pausa=false;anterior=null;reloj=-1}
  function elegir(U,id){
    const s=U.v(),p=s.apt.gente.find(q=>q.id===id);
    if(!p||p.e==='fut')return U.nota('Ya no se encuentra en la terminal.');
    const v=s.apt.vuelos.find(v=>v.id===p.v);
    const q=v&&Motor.panelVuelos(s).salidas.find(q=>q.clave===String(v.pid)||v.key?.startsWith(q.clave+'-'));
    const destino=v?.dest||p.origen;
    const ciudad=D.DESTINOS[destino]?.nombre||destino||D.BASE.nombre;
    const cod=q?.cod||(v?.pid?Motor.siglas(s.nombre)+' '+(100+v.pid%900):v?.aer||'Llegada');
    if(!inicio)inicio=Plano.posicion();
    sel={id,p,v,gr:p.gr,ciudad,cod,doc:PX.identidad(p),rastro:[],real:s===U.s(),inicio:s.t};
    anterior=s.apt;reloj=s.t;camara=!matchMedia('(prefers-reduced-motion:reduce)').matches;
    const z=Plano.ubicacion(id);
    if(z)Plano.restaurar({x:z.x,y:z.y,z:Math.max(52,Plano.posicion().z)});
    ultima=-Infinity;U.pintar();actualizar(U,s,performance.now());
    const cont=$('paero'),card=$('persona25');
    if(card&&cont&&!U.demo)cont.scrollTop+=card.parentElement.getBoundingClientRect().top-cont.getBoundingClientRect().top-14;
  }
  function otro(U,buscar=true){
    const G=U.v().apt.gente;
    const visibles=Plano.visibles();
    const L=G.filter(p=>visibles.has(p.id));
    if(buscar&&!L.length&&U.v()!==U.s()&&!U.demo&&U.adelantar?.()){
      U.nota('Ensayo adelantado hasta la próxima llegada de pasajeros.');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if($('persona25')&&Plano.visibles().size)otro(U,false);
      }));
      return;
    }
    if(!L.length)return U.nota('Aún no hay viajeros en esta planta. Ensaya un día con vuelos o elige otra planta.');
    const i=sel?L.findIndex(p=>p.id===sel.id):-1;
    const p=i>=0?L[(i+1)%L.length]:L.find(p=>p.e==='and'&&p.gr)||L.find(p=>p.e==='and')||L[0];
    elegir(U,p.id);
  }
  function actualizar(U,s,t){
    if(!U.demo)perdidos(U,s,t);
    const el=$('persona25');if(!el)return;
    const A=s.apt;
    if(sel&&(anterior!==A||s.t<reloj))cerrar();
    anterior=A;reloj=s.t;
    if(t-ultima<145&&el.firstChild)return;
    ultima=t;
    if(!sel){
      if(el.dataset.id!=='0'){
        el.dataset.id='0';el.innerHTML='<p class="gris">Pulsa sobre una persona en el plano para conocer su historia y seguirla hasta el embarque.</p>';
      }
      return;
    }
    const {id,doc,v,real}=sel;
    const p=A.gente.find(q=>q.id===id);
    if(p)sel.p=p;
    const z=sel.p,m=P.calc(A).ids.get(z.o),estado=p?actividad(p,m):
      z.e==='bor'||z.huella?.at(-1)?.[0]==='embarque'?'A bordo':z.d==='L'?'Ha salido de la terminal':'No ha embarcado';
    const [icon,frase]=PX.opinion(z,v,s.t,m?.tipo);
    if(el.dataset.id!==String(id)){
      el.dataset.id=id;
      el.innerHTML=`<div class="p25pase">
        <div class="p25perfil"><canvas width="132" height="132" aria-hidden="true"></canvas>
          <div><small>${real?'EN DIRECTO · ':U.rotulo??'ENSAYO · '}${U.esc(sel.cod)}</small><strong>${doc.nombre}</strong>
          <span>${doc.edad} años · ${doc.perfil}${sel.gr?' · '+z.miembros+' en grupo':''}</span></div></div>
        <div id="p25datos"></div>
        <div class="p25acciones">${boton(U,'camara25','Seguir',camara)+boton(U,'ruta25','Recorrido',ruta)}
        ${v&&!U.demo?U.btn('alMapaBN',v.pid||v.key?.split('-')[0]||'','Ver vuelo'):''}
        ${boton(U,'cerrar25','Cerrar')}</div>
        <div id="p25pasos"></div></div>`;
      const ctx=el.querySelector('canvas').getContext('2d');
      const frio=[10,11,0,1,2].includes(Motor.fecha(s.t).getUTCMonth());
      Personas.retrato(ctx,z,Personas.aspecto(z,s.cia.marca.a,frio));
    }
    const n=sel.gr?A.gente.filter(q=>q.gr===sel.gr&&q.id!==id&&q.e!=='fut'): [];
    const acompanantes=n.length?n.slice(0,4).map(q=>U.btn('cambiar25',q.id,PX.identidad(q).nombre.split(' ')[0],'txt')).join(''):'';
    const bolsa=z.b?z.d==='L'?(z.recogida?'Maleta recogida':'Espera equipaje'):z.f>0?'Maleta facturada':'Con maleta':'Equipaje de mano';
    const datos=`<div class="p25linea"><b>${v?'A ':'Desde '}${U.esc(sel.ciudad)}</b>${v?U.hora(v.dep%1440):''}${p.c?' · Viene de otro vuelo':''}</div>
      <p>${estado}${z.ayuda?' · Con asistencia':''}</p>
      <div class="p25linea"><span>${bolsa}</span><b>${(z.gasto||0).toLocaleString('es-ES',{style:'currency',currency:'EUR'})}</b></div>
      <div class="p25linea">Satisfacción <meter max="100" value="${z.h}"></meter> ${Math.round(Math.max(0,Math.min(100,z.h)))}/100</div>
      ${z.cm!=null&&p?'<p class="gris">Espera en un sitio de '+z.cm+' puntos de comodidad'+(z.cm<34?': está deseando irse.':z.cm<60?'.':': está a gusto.')+'</p>':''}
      ${p?.e==='per'&&!U.demo?ayuda(U,s,p):p?' <p class="p25frase">'+icon+' '+frase+'</p>':''}${acompanantes?'<div class="p25grupo">Con '+acompanantes+'</div>':''}`;
    const e=$('p25datos');if(e.dataset.html!==datos){e.innerHTML=datos;e.dataset.html=datos}
    const pasos=ruta?(z.huella||[]).map(([k,t])=>'<div>'+U.hora(t%1440)+' · '+etiqueta(k)+'</div>').join('')||'En tránsito':'';
    if($('p25pasos').innerHTML!==pasos)$('p25pasos').innerHTML=pasos;
    if(!p&&camara){camara=false;el.querySelector('[data-a=camara25]').setAttribute('aria-pressed','false')}
  }
  function despues(){
    if(!sel)return;
    const z=Plano.ubicacion(sel.id);if(!z)return;
    const l=sel.rastro,q=l.at(-1);
    if(!q||z.piso!==q.piso||Math.hypot(z.x-q.x,z.y-q.y)>.19){l.push(z);if(l.length>350)l.shift()}
    if(!camara)return;
    const v=Plano.posicion(),c=$('plano');
    const dx=z.x-v.x,dy=z.y-v.y;
    const k=Math.max(Math.abs(dx)*v.z/c.clientWidth,Math.abs(dy)*v.z/c.clientHeight);
    if(k>.12){
      const f=Math.min(1,(k-.12)*1.8);
      Plano.restaurar({x:v.x+dx*f,y:v.y+dy*f,z:v.z});
    }
  }
  function acciones(U){
    const alternar=(k,si)=>document.querySelector('[data-a='+k+']')?.setAttribute('aria-pressed',String(si));
    return {
      elegir25:()=>otro(U),cambiar25:id=>elegir(U,+id),
      camara25:()=>{camara=!camara;alternar('camara25',camara)},
      cerrar25:()=>{cerrar(true);U.pintar();if($('paero'))$('paero').scrollTop=0},
      ruta25:()=>{ruta=!ruta;alternar('ruta25',ruta);ultima=-Infinity},
      globos25:()=>{globos=!globos;alternar('globos25',globos);try{if(!U.demo)localStorage.setItem('bn-globos',globos?'1':'0')}catch{}},
      lento25:()=>{lento=!lento;alternar('lento25',lento)},
      pausa25:()=>{pausa=!pausa;alternar('pausa25',pausa);
        document.querySelector('[data-a=pausa25]').textContent=pausa?'Continuar':'Pausar ensayo'},
      asistencia25:()=>{const s=U.s();if(s.fin)return;s.apt.asistencia=!s.apt.asistencia;U.hecho({ok:true},s.apt.asistencia?'Servicio activo. Se liquidará al cierre.':'Servicio desactivado.')}
    };
  }
  return {panel,elegir,actualizar,despues,acciones,reiniciar,velocidad:()=>lento?.22:0,pausa:()=>pausa,
    normal:()=>{lento=false;document.querySelector('[data-a=lento25]')?.setAttribute('aria-pressed','false')},
    planta:()=>camara&&sel&&sel.p.e!=='x'?Plano.foco(sel.id)?.piso??sel.p.n??0:null,
    vista:()=>({id:sel?.id,gr:sel?.gr,burbujas:globos,rastro:ruta&&sel?.rastro})};
})();

