window.Campana=(()=>{
  const M=Motor,P=Aeropuerto,D=DATOS,$=id=>document.getElementById(id);
  function propuesta(s){
    const inicio=Math.ceil(s.t/M.SEM)*M.SEM, base={inicio,racha:0};
    if(s.base==='VLC'||s.etapa>5){
      const puesto=P.libres(s).sort((a,b)=>a.tam-b.tam)[0]?.id;
      const pax=Math.max(500,Math.round((s.historial.at(-1)?.pax||0)*.9));
      return {...base,tipo:'obras',nombre:'Temporada alta',puesto,pax,
        texto:`Un puesto libre quedará en obras desde el lunes. Mantén ${pax} viajeros propios por semana, 80 % de puntualidad y cero desvíos de visitantes.`};
    }
    if(s.base==='SDR')return {...base,tipo:'bahia',nombre:'Una puerta en la bahía',texto:'Cobra a otras compañías, gana dinero en el aeropuerto y mantén el 80 % de puntualidad propia.'};
    if(s.base==='LEN')return {...base,tipo:'region',nombre:'Sin subvención',texto:'Opera tres rutas y consigue un 80 % de puntualidad con beneficio incluso al descontar la ayuda.'};
    const rutas=({p:2,m:4,g:6})[D.BASE.tam]||3;
    const km=Math.round(Math.max(...Object.keys(D.DESTINOS).filter(d=>s.aviones.some(a=>M.puede(a.modelo,d))).map(d=>M.KM[d]),0)*.75);
    return {...base,tipo:'libre',nombre:'Horizonte local',rutas,km,texto:`Opera ${rutas} rutas con beneficio global. Una debe alcanzar ${km} km.`};
  }
  function activar(U){
    const s=U.s(),m=propuesta(s);
    if(m.tipo==='obras'&&!m.puesto)return U.nota('Hace falta un puesto libre para iniciar las obras.');
    if(m.puesto&&!confirm('El puesto quedará fuera de servicio hasta 8 semanas. ¿Aceptar el reto?'))return;
    // Una petición real a la hora de máxima demanda, con las reglas de los demás contratos.
    if(m.tipo==='bahia'&&!s.peticionBN){
      const pico=M.analizar(s).pico;
      for(const [k,r] of Object.entries(s.mundo.rivales)){
        const d=Object.keys(r.rutas).find(d=>!s.apt.contratos.concat(s.apt.ofertas).some(c=>c.rival===k&&c.dest===d));
        if(!d)continue;
        const rival=M.RIVALES[k];
        const q={id:s.apt.nid++,aer:rival.nombre,rival:k,dest:d,ciudad:D.DESTINOS[d].nombre,modelo:rival.modelo,
          hora:Math.max(420,Math.min(1260,30*Math.round((pico.t||540)/30))),
          tarifa:rival.modelo==='A320'?2300:1500,porPax:3.4,semanas:12,acuerdoBN:true};
        s.apt.ofertas.unshift(q);s.peticionBN=q.id;break;
      }
    }
    s.misionBN=m;U.hecho({ok:true},'El reto comienza el lunes.');
    if(m.tipo==='bahia'&&s.peticionBN)negociar(U,s.peticionBN);
  }
  // breve: en Semana solo sale lo que hay que mirar ahora; el diario está en Objetivos
  function portada(U,breve){
    const s=U.s(),m=s.misionBN,n=Math.floor(s.t/M.SEM);
    const ayuda=s.base==='LEN'&&!s.eco?`<span>Ayuda semanal · ${n<26?'16.000 € hasta la semana 26':n<52?'8.000 € hasta la semana 52':'finalizada'}</span>`:'';
    if(M.des().activo(s))return ayuda?`<div class="bn-line">${ayuda}</div>`:'';
    const pide=s.apt.ofertas.some(q=>q.id===s.peticionBN);if(breve&&s.etapa<=5&&!m&&!pide&&!ayuda)return '';
    return `<div class="bn-line">${breve&&s.etapa<=5&&!m?'':U.btn('diarioBN','',s.etapa>5?'Ver victoria y postal':'Diario y misiones')}
      ${s.apt.ofertas.some(q=>q.id===s.peticionBN)?U.btn('negociarBN',s.peticionBN,'Petición en hora punta'):''}
      ${m?`<b>${U.esc(m.nombre)} · ${m.fin?m.exito?'Logrado':'Terminado':m.racha+'/3 semanas'}</b>`:''}${ayuda}
      ${!breve&&s.base==='LEN'&&s.etapa===2?U.btn('regionalBN','',s.regionalBN?'Volver a la meta de flota':'Elegir conectividad regional'):''}
      ${!breve&&(s.base==='SDR'||s.etapa===5)&&!Gestion.tierra(s)?U.btn('saltoBN','','Planificar el salto internacional'):''}</div>`;
  }
  function postal(s,f,esc){
    const L=f.rutas.filter(d=>D.DESTINOS[d]), xy=a=>[((a.lon-D.BASE.lon+540)%360-180)*Math.cos(D.BASE.lat*Math.PI/180),D.BASE.lat-a.lat];
    const coords=L.map(d=>xy(D.DESTINOS[d]));
    const k=Math.min(275/Math.max(.5,...coords.map(q=>Math.abs(q[0]))),99/Math.max(.5,...coords.map(q=>Math.abs(q[1]))));
    const puntos=coords.map(([a,b],i)=>{const x=340+a*k,y=149+b*k;return `<path d="M340 149 Q${(340+x)/2} ${(149+y)/2-22} ${x} ${y}" class="rutaBN" fill="none" stroke="#7ee8d0" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4" fill="white"/><text x="${x+6}" y="${y-6}">${esc(L[i])}</text>`}).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 300" role="img" aria-label="Red de la semana ${f.n}" style="width:100%;display:block" font-family="system-ui,sans-serif" font-size="12" fill="white">
      <rect width="680" height="300" fill="#102c40" rx="14"/><g stroke="#265069" fill="none">${[40,90,140,190,240,290].map(r=>`<circle cx="340" cy="149" r="${r}"/>`).join('')}</g>
      <text x="22" y="30" font-size="18" font-weight="bold">${esc(s.nombre)}</text><text x="650" y="30" text-anchor="end">SEMANA ${f.n}</text>
      ${puntos}<circle cx="340" cy="149" r="7" stroke="white" fill="#bf2760"/>
      <text x="22" y="279" font-size="15">${esc(D.BASE.nombre)} · ${f.rutas.length===1?'1 ruta':f.rutas.length+' rutas'} · ${f.av===1?'1 avión':f.av+' aviones'}</text></svg>`;
  }
  function diario(U){
    const s=U.s(), {btn,esc,eur}=U, j=s.diarioBN||{}, activo=s.misionBN&&!s.misionBN.fin;
    const m=activo?s.misionBN:propuesta(s), L=j.imagenes?.slice()||[];
    const n=Math.floor(s.t/M.SEM);
    if(!L.length||L.at(-1).n!==n)L.push({n,av:s.aviones.length,rutas:Object.keys(s.rutas).filter(d=>M.vuelosRuta(s,d).length),caja:s.caja});
    const mejor=j.mejor;
    U.dialogo(`<h2>${s.etapa>5?'¡Compañía internacional!':'Diario de la compañía'}</h2>
      <div id="postalBN"></div><div class="acc"><button id="crecerBN">Recorrer la red</button><button id="bajarBN">Guardar postal</button>${btn('luego','','Seguir jugando','pri')}</div>
      <p class="gris">Inicio · ${s.eco?'sin aviones, viviendo de otras aerolíneas':'1 avión y '+eur(D.base(s.salida||s.base).caja)}. Hoy · ${s.aviones.length===1?'1 avión':s.aviones.length+' aviones'} y ${eur(s.caja)}. El recorrido conserva hasta 16 cambios de red.</p>
      ${mejor?`<p>Mejor resultado de ruta registrado · ${esc(mejor.d)} · ${eur(mejor.neto)} en la semana ${mejor.n}.</p>`:''}
      ${(j.hitos||[]).map(h=>`<p><b>S${Number(h.n)}</b> · ${esc(h.texto)}</p>`).join('')}
      <article class="ficha"><h3>${activo?'En curso':'Reto opcional'} · ${esc(m.nombre)}</h3><p>${esc(m.texto)}</p>
      <p>Tres semanas seguidas de ocho. Premio · distintivo en tu diario.</p>
      ${activo?`<p>${m.racha}/3 · ${Math.ceil((m.inicio+8*M.SEM-s.t)/M.SEM)} semanas hasta el límite</p>${btn('renunciaBN','','Abandonar reto')}`:s.fin?'':btn('retoBN','','Aceptar reto','pri')}</article>
      ${s.etapa>5?btn('partidas','','Otra base o punto guardado'):''}`);
    $('dlg').classList.add('ancha');const e=$('postalBN');let i=L.length-1,tiempo;
    const ver=()=>{e.innerHTML=postal(s,L[i],esc)};
    ver();
    $('crecerBN').onclick=()=>{
      clearTimeout(tiempo);
      const paso=()=>{if(!e.isConnected||!$('dlg').open)return;i=(i+1)%L.length;ver();
        if(i<L.length-1&&!matchMedia('(prefers-reduced-motion:reduce)').matches)tiempo=setTimeout(paso,950)};
      paso();
    };
    $('bajarBN').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([e.innerHTML],{type:'image/svg+xml'}));a.download='Base-Norte-S'+L[i].n+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  }
  function salto(U){
    const s=U.s(), {eur,btn,esc}=U;
    const G=D.base(s.salida||s.base).metas, rutas=Object.keys(s.rutas).length;
    const lej=Object.keys(D.DESTINOS).filter(d=>D.DESTINOS[d].zona==='lej').sort((a,b)=>M.KM[a]-M.KM[b]);
    const d=lej[0], anual=s.historial.slice(-52).reduce((n,h)=>n+h.result,0);
    const espera=Math.max(0,52-s.historial.length)+Math.max(0,4-(s.etapa===5?s.racha:0)-(s.historial.length<52?1:0));
    const fecha=t=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(M.fecha(t));
    const lineas=['A321','A339','B789'].map(k=>{
      const a=D.MODELOS[k],p=P.TIPOS[a.tam===3?'puestoX':'puestoG'];
      let pista=D.BASE.pista, obras=0, dias=0;
      for(const obra of (D.base(s.base).ampliar||[]).slice(s.apt.pistaN||0)){
        if(pista>=a.pista)break;if(obra.hasta&&obra.hasta<=pista)continue;
        pista=obra.hasta||pista+obra.m;
        if(!dias&&s.apt.obraPista)dias=Math.ceil((s.apt.obraPista.listo-s.t)/M.DIA);
        else{obras+=obra.coste;dias+=28}
      }
      const falta=M.cabe(s,k)?0:p.coste, entrada=M.entrada(k);
      return `<article class="ficha"><h3>${a.corto}</h3>
        <p>${a.pista} m · ${a.alcance} km</p><p>Pista · ${pista<a.pista?'Revisar terreno':eur(obras)} · ${dias} días</p>
        <p>Puesto · ${eur(falta)}<br>Entrada · ${eur(entrada)}<br>Alquiler · ${eur(a.alquiler)}/sem.</p>
        <p>${lej.some(d=>M.KM[d]<=a.alcance)?'Alcance suficiente':'Sin destino lejano al alcance'}</p>
        <b>${pista>=a.pista?'Desde '+eur(obras+falta+entrada):'Pista insuficiente'}</b></article>`;
    }).join('');
    U.dialogo(`<h2>Salto internacional</h2><p>Red actual · ${rutas}/${G.r5} rutas. Resultado acumulado · ${eur(anual)} de ${eur(G.ben)}. La meta exige 52 semanas de historial y cuatro cierres consecutivos cumpliendo los requisitos.</p>
      <p class="bn-line">${s.etapa>5?'Meta superada':'Mínimo por historial y racha · '+espera+' semanas, sin contar etapas anteriores ni obras. Primer cierre posible · '+fecha((Math.floor(s.t/M.SEM)+espera)*M.SEM)}</p>
      <div class="cols bn-salto">${lineas}</div>
      <p>Seguir con la flota actual conserva ${eur(s.caja)}. Compara los costes de añadir un avión antes de comprar. Estimación sin rodaje ni obras auxiliares.</p>
      <div class="acc">${d?btn('lejanoBN',d,'Estudiar '+esc(D.DESTINOS[d].nombre)):''}${btn('luego','','Cerrar')}</div>`);
    $('dlg').classList.add('muyancha');
  }
  function negociar(U,id){
    const s=U.s(),q=s.apt.ofertas.find(o=>o.id===id);if(!q)return;
    const F=M.ops.franjas(s), alt=[];
    const peticion=s.peticionBN===id?
      '<p class="bn-line">Una puerta en la bahía · Petición en hora punta. Si aceptas, el puesto se asignará entre los disponibles al llegar. Tu próximo avión podría tener que esperar.</p>':'';
    for(let h=420;h<=1260;h+=30){
      if(h===q.hora)continue;
      const r=M.ops.hueco(s,h,q.modelo,F,q.dias);if(r.pista&&r.dias)alt.push({h,...r});
    }
    const a=alt.sort((x,y)=>y.dias-x.dias||x.n-y.n||Math.abs(x.h-q.hora)-Math.abs(y.h-q.hora))[0];
    const O={aceptar:{...q},otra:a&&{...q,hora:a.h,tarifa:Math.round(q.tarifa*.8)}};
    U.dialogo(`<h2>${U.esc(q.aer)} · ${U.esc(q.ciudad)}</h2>${peticion}<p>${q.rival?'Competirá desde tu aeropuerto. ':''}Compara las visitas, las colas y el ingreso previsto. Otra franja reduce la tarifa fija un 20 %.</p>
      <div class="acc"><button id="aceptar">${U.hora(q.hora)} · ${U.eur(q.tarifa)}</button>${a?`<button id="otra">${U.hora(a.h)} · ${U.eur(O.otra.tarifa)}</button>`:''}
      <button id="noBN">Rechazar oferta</button>${U.btn('luego','','Cancelar')}</div><div id="ensayoBN"></div>`);
    $('dlg').classList.add('muyancha');
    $('noBN').onclick=()=>{s.apt.ofertas=s.apt.ofertas.filter(x=>x!==q);$('dlg').close();U.hecho({ok:true},'Oferta rechazada.')};
    for(const k of Object.keys(O))if(O[k])$(k).onclick=()=>{
      const c=JSON.parse(JSON.stringify(s)), t=c.apt.ofertas.find(x=>x.id===id);
      Object.assign(t,O[k],{acuerdoBN:true});
      const r=M.firmar(c,id);
      if(!r.ok){$('ensayoBN').textContent=r.msg;return}
      Comparador.comparar(U,s,c,false,()=>{Object.assign(s,c);$('dlg').close();U.hecho({ok:true},'Contrato firmado a las '+U.hora(t.hora))},'Contrato · '+U.hora(t.hora));
    };
  }
  return {portada,diario,activar,salto,negociar};
})();
