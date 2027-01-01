// Cada área recuerda su última sección. La búsqueda comparte las acciones del taller.
window.Navegacion = (() => {
  const grupos = {
    Semana:['semana','cambios','estadisticas'],
    Red:['mapa','horarios','vuelos','conexiones'],
    Aeropuerto:['aeropuerto','rutas','categoria','hub','slots','venta'],
    Flota:['flota','abordo','investigacion'],
    Compañía:['compania','alianzas','rivales','acciones']
  };
  const nav=document.querySelector('#nav'), secciones=[...nav.children];
  const nombres=Object.fromEntries(secciones.map(e=>[e.dataset.v,e.innerText||e.textContent]));
  const anterior={}, area=document.getElementById('areas');
  let fav=new Set();
  try{fav=new Set(JSON.parse(localStorage.getItem('bn-favoritos')||'[]'))}catch{}
  const iconos=['M4 5h16v16H4zM4 10h16M8 3v4M16 3v4','M4 4l16 8-16 8 4-8zM8 12H20','M2 19h20M6 19V9h12v10M4 9l8-6 8 6M10 19v-5h4v5','M12 2l2 7 8 5-8-1v5l3 3-5-1-5 1 3-3v-5l-8 1 8-5z','M3 20h18M5 16v-5h3v5M11 16V4h3v12M17 16V8h3v8'];
  area.innerHTML=Object.keys(grupos).map((g,i)=>'<button data-a="area" data-v="'+g+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+iconos[i]+'"/></svg>'+g+'</button>').join('')+
    '<button data-a="buscarBN" class="buscarBN">Buscar y favoritos &nbsp; /</button><button data-a="audioBN" id="audioBN">Sonido</button>';
  function pintar(v,s) {
    const grupo=Object.keys(grupos).find(g=>grupos[g].includes(v));
    anterior[grupo]=v;
    for(const e of area.querySelectorAll('[data-a=area]'))e.setAttribute('aria-pressed',e.dataset.v===grupo);
    for(const e of secciones) {
      const k=e.dataset.v;
      e.hidden=!grupos[grupo].includes(k)||(!s.ron&&k==='semana')||((k==='rutas'||k==='categoria'||k==='hub')&&!MisRutas.on(s));
      e.textContent=k==='semana'?'Informe':k==='aeropuerto'?'Terminal':k==='compania'?'Cuentas':k==='flota'?'Aviones':nombres[k];
    }
    const pref=document.getElementById('prefBN');
    pref.innerHTML='<button data-a="fijarBN" data-v="'+v+'" aria-label="Fijar sección" aria-pressed="'+fav.has(v)+'">'+(fav.has(v)?'★':'☆')+'</button>'+
      [...fav].filter(k=>nombres[k]&&!grupos[grupo].includes(k)&&(s.ron||k!=='semana')).map(k=>'<button data-a="ir" data-v="'+k+'">'+nombres[k]+'</button>').join('');
    nav.querySelector('[data-v=semana]').hidden=!s.ron||grupo!=='Semana';
  }
  function toggle(k) {
    if(fav.has(k))fav.delete(k);else fav.add(k);
    try{localStorage.setItem('bn-favoritos',JSON.stringify([...fav]))}catch{}
  }
  function buscar(U,solo=false) {
    const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    U.dialogo('<h2>'+(solo?'Construir':'Buscar y fijar favoritos')+'</h2><input id="busBN" type="search" placeholder="Ej. seguridad, pista, horarios…" aria-label="Buscar"><div id="resultBN"></div><form method="dialog"><button>Cerrar</button></form>');
    const input=document.getElementById('busBN'), lista=document.getElementById('resultBN');
    function mostrar(){
      const L=[...Object.entries(nombres).filter(([k])=>!solo&&(U.s().ron||k!=='semana')),
        ...Object.entries(Aeropuerto.TIPOS).filter(([,t])=>t.grupo!=='oculto'&&(!t.si||DATOS.BASE[t.si])).map(([k,t])=>['+'+k,t.nombre])];
      lista.innerHTML=L.filter(([,t])=>norm(t).includes(norm(input.value))).sort(([a],[b])=>+fav.has(b)-+fav.has(a)).map(([k,t])=>
        '<div><button data-bnf="'+k+'" aria-label="Favorito '+t+'" aria-pressed="'+fav.has(k)+'">'+(fav.has(k)?'★':'☆')+'</button><button data-bngo="'+k+'">'+t+' <small>'+(k[0]==='+'?Secciones.nombre(Secciones.de(k.slice(1))):'Sección')+'</small></button></div>').join('')||'<p>Sin coincidencias.</p>';
    }
    input.oninput=mostrar;input.onkeydown=e=>{if(e.key==='Enter')lista.querySelector('[data-bngo]')?.click()};
    lista.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.bnf){toggle(b.dataset.bnf);mostrar();U.pintar();return}
      const k=b.dataset.bngo;document.getElementById('dlg').close();
      if(k[0]!=='+')return U.ir(k);
      const tipo=k.slice(1),T=Aeropuerto.TIPOS[tipo];
      if(T.lab&&!Aeropuerto.mej(U.s().apt)[T.lab])return Taller.ACC.porlab(tipo);
      Taller.construye(tipo);U.ir('aeropuerto');document.getElementById('paero').scrollTop=0;
    };
    mostrar();input.focus();
  }
  function ir(g,s){const v=anterior[g]||grupos[g][0];return v==='semana'&&!s.ron?'estadisticas':v}
  document.addEventListener('keydown',e=>{
    if(e.target.dataset.a!=='celda'||!e.key.startsWith('Arrow'))return;
    const [d,i]=e.target.dataset.v.split('-').map(Number);
    const a=d+(e.key==='ArrowDown')-(e.key==='ArrowUp'),b=i+(e.key==='ArrowRight')-(e.key==='ArrowLeft');
    e.preventDefault();const n=nav.ownerDocument.querySelector('[data-a=celda][data-v="'+a+'-'+b+'"]');
    if(n){n.click();document.querySelector('[data-a=celda][aria-pressed=true]')?.focus()}
  });
  return {pintar,ir,buscar,toggle};
})();
