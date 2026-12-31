window.Comparador=(()=>{
  const M=Motor,D=DATOS,P=Aeropuerto,F=Planes.crear(M,D,P),$=i=>document.getElementById(i);
  const fila=(k,v)=>`<dt>${k}</dt><dd>${v}</dd>`;
  async function medir(c,s,n,el){
    const it=F.simular(c,s,n,n===1);
    for(let i=0;;i++){
      if(!el.isConnected||!$('dlg').open){it.return();return null}
      const r=it.next();if(r.done)return r.value;
      el.textContent='Ensayando · día '+(i+1);
      await new Promise(done=>setTimeout(done,0));
    }
  }
  async function comparar(U,s,c,obra,acepta,titulo='Plan alternativo'){
    const {eur,esc}=U;
    const div=$('ensayoBN');div.innerHTML='<p role="status">Calculando…</p>';
    const el=div.firstChild, n=obra?1:4;
    try{
      const a=await medir(s,s,n,el);if(!a)return;
      const b=await medir(c,s,n,el);if(!b)return;
      const tarjeta=(nombre,r,z)=>`<article class="ficha"><h3>${nombre}</h3><dl class="datos">
        ${fila('Coste inmediato',eur(r.inversion))}
        ${fila('Idas y vueltas / semana',z.aviones.reduce((t,v)=>t+v.plan.length,0))}
        ${fila('Primer cierre',eur(r.semanas[0]))}
        ${fila('Puntualidad',r.punt==null?'—':Math.round(100*r.punt)+' %')}
        ${fila('Puestos · máximo observado',r.pico+' / '+r.puestos)}
        ${fila('Espera media en control',r.seg.toFixed(1).replace('.',',')+' min')}
        ${fila('Vuelos que esperaron puesto',r.sinPuesto)}
        ${fila('Reubicaciones en tierra',r.remolques)}
        ${fila('Enlaces perdidos',r.perdidos)}
        ${fila('Ingresos de otras compañías',eur(r.contratos))}
        ${fila('Neto del aeropuerto',eur(r.ingreso))}
        ${fila('<b>Caja al cierre '+r.semanas.length+'</b>',eur(r.caja))}
        </dl>${r.fin?'<p class="mal">Fin anticipado de partida</p>':''}</article>`;
      div.innerHTML=`<div class="cols">${tarjeta('Sin cambios',a,s)}${tarjeta(titulo,b,c)}</div>
        <p class="bn-line"><b>Diferencia de caja · ${eur(b.caja-a.caja)}</b>${(Math.round((b.seg-a.seg)*10)/10).toFixed(1).replace('.',',')} min de diferencia en seguridad</p>
        <p class="gris">${n} cierre${n>1?'s':''} desde ahora. Misma semilla, sin nuevas crisis ni decisiones. ${obra?'Sorteos emparejados de reservas, retrasos y llegadas de viajeros por vuelo. El embarque y el gasto dependen de la terminal.':'El tráfico puede variar con los cambios.'} Los puestos se muestrean cada media hora. Es una estimación.</p>
        ${acepta?'<button class="pri" id="aceptarBN">Aplicar este plan</button>':''}`;
      if(acepta)$('aceptarBN').onclick=acepta;
    } catch(e){div.textContent=e.message}
  }
  function abrir(U,av){
    const s=U.s(), {eur,esc}=U;
    if(s.fin)return U.nota('Esta partida ha terminado.');
    const aviones=s.aviones.filter(a=>!a.reserva&&!M.cam.quieto(s,a));
    if(!aviones.length)return U.nota('Necesitas un avión disponible.');
    const opcion=(id,t,sel=false)=>`<option value="${esc(String(id))}" ${sel?'selected':''}>${esc(t)}</option>`;
    U.dialogo(`<h2>Comparar planes</h2><p>Ensaya cuatro cierres con tu compañía. Nada se cobra hasta que aceptes.</p>
      <form id="planBN"><div class="cols">
      <label>Avión<select name="av">${aviones.map(a=>opcion(a.id,a.nombre,a.id===av)).join('')}</select></label>
      <label>Prioridad<select name="modo"><option value="red">Consolidar rutas</option><option value="caja">Proteger caja</option><option value="puntual">Puntualidad</option></select></label></div>
      <p class="gris" id="criterioBN"></p>
      <div class="cols"><label>Abrir destino<select name="destino"></select></label><label>Otro destino<select name="otro"></select></label></div>
      <label>Máximo de idas y vueltas diarias por destino<select name="frecuencia"><option value="0">Sin límite adicional</option><option value="1">Una</option><option value="2">Dos</option></select></label>
      <small>Los vuelos existentes se conservan salvo que marques «Rehacer».</small>
      <label>Contrato de aeropuerto<select name="oferta">${opcion(0,'Sin nuevo contrato')+s.apt.ofertas.map(q=>opcion(q.id,q.aer+' · '+q.ciudad+' · '+U.hora(q.hora)))}</select></label>
      <label><input type="checkbox" name="rehacer"> Rehacer el horario completo de este avión</label>
      <label><input type="checkbox" name="precios"> Ajustar las tarifas de toda la red a la demanda actual</label>
      <div class="acc"><button class="pri">Ensayar</button><button type="button" data-a="luego">Cancelar</button></div></form>
      <div id="avisoPlan"></div><div id="ensayoBN"></div>`);
    $('dlg').classList.add('muyancha');
    const f=$('planBN'),campos=f.elements;
    function destinos(){
      const a=M.avion(s,+campos.av.value);
      const opts=opcion('','Sin apertura')+Object.keys(D.DESTINOS).filter(d=>!s.rutas[d]&&M.puede(a.modelo,d)).sort((a,b)=>D.DESTINOS[b].demanda-D.DESTINOS[a].demanda).map(d=>opcion(d,D.DESTINOS[d].nombre+' · '+eur(D.DESTINOS[d].apertura))).join('');
      campos.destino.innerHTML=campos.otro.innerHTML=opts;
    }
    function actualizar(){
      $('criterioBN').textContent={red:'Rellena huecos dando margen de crecimiento a las rutas nuevas.',caja:'Descarta frecuencias añadidas que reducen el margen actual.',puntual:'Separa las salidas hasta 40 minutos extra cuando caben. Puede mover vuelos existentes.'}[campos.modo.value];
      $('avisoPlan').innerHTML=$('ensayoBN').innerHTML='';
    }
    destinos();actualizar();campos.av.onchange=destinos;f.onchange=actualizar;
    f.onsubmit=e=>{
      e.preventDefault();actualizar();
      const z={av:+campos.av.value,destinos:[...new Set([campos.destino.value,campos.otro.value].filter(Boolean))],modo:campos.modo.value,frecuencia:+campos.frecuencia.value,oferta:+campos.oferta.value,rehacer:campos.rehacer.checked,precios:campos.precios.checked};
      try{
        const c=F.plan(s,z),a=M.avion(c,z.av);
        const frecuencias=Object.keys(c.rutas).filter(d=>a.plan.some(v=>v.dest===d)).map(d=>D.DESTINOS[d].nombre+' × '+a.plan.filter(v=>v.dest===d).length+' · '+eur(c.rutas[d].precio));
        const irreversible=z.destinos.length||z.oferta;
        $('avisoPlan').innerHTML=`<p class="bn-line">${esc(frecuencias.join(' / ')||'Sin vuelos')} </p>
        <p>Horarios y precios se pueden deshacer. ${irreversible?'<b>Las aperturas y contratos quedan firmes.</b>':''}</p>`;
        comparar(U,s,c,false,()=>{
          if(irreversible&&!confirm('¿Confirmar aperturas y contratos? Coste inmediato: '+eur(s.caja-c.caja)))return;
          if(U.s()!==s)return;
          c.ultimoPlanBN=a.plan.find(p=>z.destinos.includes(p.dest))?.id||a.plan[0]?.id||0;Object.assign(s,c);$('dlg').close();U.hecho({ok:true},'Plan aplicado.');U.ir('horarios');
        });
      }catch(err){$('avisoPlan').textContent=err.message}
      finally{M.situar(s)}
    };
  }
  return {abrir,comparar};
})();
