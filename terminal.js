window.Terminal=(()=>{
  const M=Motor,P=Aeropuerto,D=DATOS,$=id=>document.getElementById(id);
  const F=Planes.crear(M,D,P);
  let capa='', clave='', muestra=null, reloj=0, borrador=null, origen=null;
  const capas={flujo:'Ocupación',espera:'Esperas',riesgo:'Última llamada'};
  const leyendas={
    flujo:'Azul · tránsito observado. Gris · sin paso observado desde que abriste la capa.',
    espera:'Ámbar · personas en cola. El número indica los minutos de espera en cada fila.',
    riesgo:'Granate · viajeros sin embarcar a menos de 20 min de su salida.'
  };
  function panel(U){
    const s=U.s(),a=M.analizar(s), {btn}=U;
    return `${Viajero.panel(U)}<h3>Operación de hoy</h3>
      <p class="gris">${a.movimientos? 'Pico semanal · '+['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'][a.pico.dia??0]+' '+U.hora(a.pico.t??360)+' · '+Math.round(a.pico.pax)+' viajeros/h de '+Math.round(a.pico.cap):'Programa una salida para ver el flujo de viajeros. <a href="Pasajeros.html" target="_blank" rel="noopener">Ver demo de pasajeros</a>'}</p>
      <div class="fichas">${Object.entries(capas).map(([k,t])=>btn('capaBN',k,t,'',`aria-pressed="${k===capa}"`)).join('')}</div>
      <p class="gris">${leyendas[capa]||'Activa una capa para explorar el movimiento en el plano.'}</p>
      <div id="seguimientoBN"></div>
      <h3>Planificar la terminal</h3><div class="acc">${btn('proyectoBN','','Ensayar obras','pri')}${btn('pest','construir','Construir ahora')}</div>
      <p class="gris">Prueba varios cambios y comprueba el paso a las puertas antes de gastar.</p>`;
  }
  function seguir(id){clave=id||'';muestra=null;reloj=-Infinity}
  function actualizar(s,t,U){
    Viajero.actualizar(U,s,t);
    const el=$('seguimientoBN');if(!el||!el.isConnected||t-reloj<240)return;reloj=t;
    const L=M.panelVuelos(s).salidas.filter(q=>q.propio);
    const q=L.find(q=>q.clave===clave)||L.find(q=>!q.fin)||L[0];
    if(!q){muestra=null;delete el.dataset.html;el.innerHTML='<p class="bn-line">Sin salidas propias hoy.</p>';return}
    const pid=+q.clave,v=s.apt.vuelos.find(z=>z.pid===pid), a=s.aviones.find(z=>z.vuelo?.pid===pid||z.plan.some(p=>p.id===pid));
    const ps=v?s.apt.gente.filter(p=>p.v===v.id&&p.e!=='fut'&&p.e!=='bor'):[];
    const g=ps.filter(p=>p.e==='col'),ctrl=g.filter(p=>P.calc(s.apt).ids.get(p.o)?.tipo==='control');
    const f=a?.vuelo?.pid===pid?a.vuelo:null;
    muestra={v:v?.id,pid,puesto:v?.puesto||a?.puesto,puerta:v?.puerta,viajero:ps.find(p=>p.id===muestra?.viajero)?.id??ps[0]?.id};
    const activo=ps.find(p=>p.id===muestra.viajero);
    const h=`<h3>Seguir un vuelo</h3><select id="vueloBN" aria-label="Salida">${L.map(o=>`<option value="${o.clave}" ${q===o?'selected':''}>${o.cod} · ${U.hora(o.t%1440)} · ${U.esc(o.ciudad)}</option>`).join('')}</select>
      <div class="bn-flight"><b>${U.esc(q.avion)} · ${U.esc(f?({ida:'En vuelo',rodOut:'Rodaje',escala:'En destino',vuelta:'De regreso',rodIn:'Llegada'}[f.fase]||q.estado.texto):q.estado.texto)}</b>
      <p>${q.puerta?'Puerta '+q.puerta+' · ':''}${v?v.emb+' embarcados · '+ps.length+' en terminal':f?f.pax+' a bordo':'Salida '+U.hora(q.t%1440)}</p>
      ${v?`<p>${g.length} en cola · ${ctrl.length} en seguridad · ${Math.max(0,v.dep-s.t)} min hasta salida</p>`:''}
      ${activo?`<p>${Pasajeros.identidad(activo).nombre} · ${({col:'haciendo cola',srv:'atendido',and:'en camino',reune:'esperando al grupo',esp:'esperando'})[activo.e]||'en tránsito'}</p>`:''}</div>
      <div class="acc">${U.btn('focoBN','','Localizar')}${U.btn('alMapaBN',q.clave,'Ver vuelo en mapa')}${a?U.btn('horario',a.id,'Horario'):''}</div>`;
    if(el.dataset.html!==h&&!el.contains(document.activeElement)&&!el.matches(':hover')){el.innerHTML=h;el.dataset.html=h}
    else if(el.dataset.html!==h){
      const nuevo=document.createElement('div');nuevo.innerHTML=h;
      const fila=el.querySelector('.bn-flight');
      if(fila&&el.querySelector('#vueloBN')?.value===String(q.clave))fila.replaceWith(nuevo.querySelector('.bn-flight'));
      else if(!el.contains(document.activeElement)){el.innerHTML=h;el.dataset.html=h}
    }
  }
  document.addEventListener('change',e=>{if(e.target.id==='vueloBN'){seguir(e.target.value);e.target.blur();$('seguimientoBN').replaceChildren()}});
  function enfocar(s){
    if(muestra)clave=String(muestra.pid);
    const id=muestra?.viajero, z=Plano.ubicacion(id);
    if(z){Plano.mirar(z.x-7,z.y-6,14,12);return}
    if(muestra?.puerta)Plano.ver(muestra.puerta);else if(muestra?.puesto)Plano.ver(muestra.puesto);
    else Plano.encuadre();
  }
  function proyecto(U){
    if(origen)return;
    origen=U.s();borrador=F.copia(origen);U.editar(borrador);
    document.body.classList.add('proyecto');Taller.reset();Taller.pestana('construir');U.pintar();
  }
  function terminar(U,ok){
    if(!origen)return;
    const objetivo=ok?borrador:origen;
    origen=borrador=null;document.body.classList.remove('proyecto');
    $('dlg').close();U.editar(objetivo);Taller.reset();U.pintar();U.guardar();
    U.nota(ok?'Obras confirmadas.':'Proyecto descartado. Tu aeropuerto sigue como antes.');
  }
  function revisar(U){
    if(!origen)return;
    const lista=s=>P.problemas(s).filter(q=>/tap|llega|entrada|falta|no lleva|no está conectado|ninguna puerta|no une/i.test(q.texto));
    const actual=F.copia(origen),final=F.copia(borrador);
    for(const c of [actual,final]){
      P.terminarObras(c.apt,Number.MAX_SAFE_INTEGER);
      for(const m of c.apt.objs)m.listo=0;
      c.apt.rev++;
    }
    const antes=lista(actual), L=lista(final).filter(q=>!antes.some(a=>a.id===q.id&&a.texto===q.texto));
    const pico=M.analizar(final).pico;
    U.dialogo(`<h2>Proyecto de terminal</h2><p class="bn-line">Inversión neta · ${U.eur(origen.caja-borrador.caja)}. Las obras reales conservarán sus plazos.</p>
    <p>Ensayo con las obras terminadas. Pico previsto · ${Math.round(pico.pax)} viajeros/h de ${Math.round(pico.cap)}.</p>
    ${L.length?'<p class="mal">Corrige los nuevos problemas antes de confirmar.</p>'+L.map(q=>'<p>'+U.esc(q.texto)+'</p>').join(''):'<p class="bien">Sin nuevas interrupciones de paso detectadas.</p>'}
    <div id="ensayoBN"></div><button data-a="luego">Volver al plano</button>`);
    $('dlg').classList.add('muyancha');
    Comparador.comparar(U,actual,final,true,L.length?null:()=>terminar(U,true),'Con las obras');
  }
  function barra(U){
    if(!origen)return '';
    return `<div class="bn-line"><b>Proyecto · ${U.eur(origen.caja-borrador.caja)}</b>${U.btn('revisarBN','','Revisar y confirmar','pri')}${U.btn('cancelarBN','','Descartar')}</div>`
  }
  return {panel,actualizar,seguir,enfocar,barra,proyecto,revisar,terminar,
    activo:()=>!!origen, vista:()=>({capa,seguir:clave?muestra:null,...Viajero.vista()}), reset:()=>{Viajero.reiniciar();seguir('');capa=''},
    modo:k=>{capa=k===capa?'':k}};
})();
